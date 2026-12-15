import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Role } from '@prisma/client';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as getAdminMediaRoute, POST as postAdminMediaRoute } from '@/app/api/v1/admin/media/route';
import {
  GET as getFoldersRoute,
  POST as postFoldersRoute,
} from '@/app/api/v1/admin/media/folders/route';
import { GET as serveMediaRoute } from '@/app/api/v1/media/[id]/route';
import { listMediaLibrary } from '@/modules/media/dal';
import { MAX_IMAGE_UPLOAD_BYTES } from '@/modules/media/schema';
import {
  createExternalMediaAsset,
  createMediaFolder,
  deleteMediaAsset,
  deleteMediaFolder,
  renameMediaFolder,
  updateMediaAsset,
  uploadMediaAsset,
} from '@/modules/media/service';
import type { StaffSessionUser } from '@/server/auth/guard';
import { ConflictError, PayloadTooLargeError, ValidationError } from '@/server/http/errors';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db';

const db = createTestPrismaClient();
const VALID_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

let originalUploadDir: string | undefined;
let tempUploadDir: string;
let staffActor: StaffSessionUser;

describe('Media Library CRUD, UUID disk storage, nosniff serving, and AuditLog', () => {
  beforeAll(async () => {
    originalUploadDir = process.env.UPLOAD_DIR;
    tempUploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'beyond-ai-media-test-'));
    process.env.UPLOAD_DIR = tempUploadDir;

    await resetTestDatabase(db);
    const user = await db.user.create({
      data: {
        name: 'Media Editor',
        email: 'media-editor@beyondai.edu',
        role: Role.EDITOR,
        isActive: true,
      },
    });
    staffActor = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };
  });

  afterAll(async () => {
    await resetTestDatabase(db);
    await db.$disconnect();
    if (originalUploadDir === undefined) {
      delete process.env.UPLOAD_DIR;
    } else {
      process.env.UPLOAD_DIR = originalUploadDir;
    }
    await fs.rm(tempUploadDir, { recursive: true, force: true });
  });

  it('rejects unauthenticated requests to admin media and folder routes with 401', async () => {
    expect(
      (await getAdminMediaRoute(new NextRequest('http://localhost:3000/api/v1/admin/media'))).status,
    ).toBe(401);

    expect(
      (
        await postAdminMediaRoute(
          new NextRequest('http://localhost:3000/api/v1/admin/media', {
            method: 'POST',
            headers: {
              host: 'localhost:3000',
              origin: 'http://localhost:3000',
              'content-type': 'application/json',
            },
            body: JSON.stringify({
              externalUrl: 'https://example.com/photo.jpg',
              originalName: 'photo.jpg',
              altText: 'Campus photo',
            }),
          }),
        )
      ).status,
    ).toBe(401);

    expect(
      (await getFoldersRoute(new NextRequest('http://localhost:3000/api/v1/admin/media/folders')))
        .status,
    ).toBe(401);

    expect(
      (
        await postFoldersRoute(
          new NextRequest('http://localhost:3000/api/v1/admin/media/folders', {
            method: 'POST',
            headers: {
              host: 'localhost:3000',
              origin: 'http://localhost:3000',
              'content-type': 'application/json',
            },
            body: JSON.stringify({ name: 'Unauthorized Folder' }),
          }),
        )
      ).status,
    ).toBe(401);
  });

  it('uploads verified PNG under UUID, rejects SVG/oversized files, serves with nosniff, and cleans up on delete', async () => {
    // 1. Folder creation + duplicate conflict + rename
    const folder = await createMediaFolder({ name: 'Robotics Lab' }, staffActor);
    expect(folder.slug).toBe('robotics-lab');

    await expect(createMediaFolder({ name: 'Robotics Lab' }, staffActor)).rejects.toBeInstanceOf(
      ConflictError,
    );

    const renamedFolder = await renameMediaFolder(folder.id, { name: 'Robotics Studio' }, staffActor);
    expect(renamedFolder.slug).toBe('robotics-studio');

    // 2. Disguised SVG rejected before touching disk
    const svgBytes = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
    await expect(
      uploadMediaAsset(
        {
          bytes: svgBytes,
          originalFilename: 'fake-badge.png',
          altText: 'Disguised SVG',
          folderId: folder.id,
        },
        staffActor,
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    // 3. Oversized (> 2 MB) PNG rejected with PayloadTooLargeError
    const oversized = new Uint8Array(MAX_IMAGE_UPLOAD_BYTES + 16);
    oversized.set(VALID_PNG, 0);
    await expect(
      uploadMediaAsset(
        {
          bytes: oversized,
          originalFilename: 'huge.png',
          altText: 'Too big',
          folderId: folder.id,
        },
        staffActor,
      ),
    ).rejects.toBeInstanceOf(PayloadTooLargeError);

    expect(await fs.readdir(tempUploadDir)).toHaveLength(0);

    // 4. Valid PNG with path-traversal filename is stored under random UUID
    const uploaded = await uploadMediaAsset(
      {
        bytes: VALID_PNG,
        originalFilename: '../../evil-path/sensor-lab.png',
        altText: 'Kids testing sensors in robotics lab',
        folderId: folder.id,
      },
      staffActor,
    );

    expect(uploaded.originalName).toBe('sensor-lab.png');
    expect(uploaded.mimeType).toBe('image/png');
    expect(uploaded.url).toBe(`/api/v1/media/${uploaded.id}`);
    expect(uploaded.folderId).toBe(folder.id);

    const storedFiles = await fs.readdir(tempUploadDir);
    expect(storedFiles).toHaveLength(1);
    expect(storedFiles[0]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/,
    );

    // 5. Public serving endpoint streams verified Content-Type + X-Content-Type-Options: nosniff + ETag revalidation
    const serveRes = await serveMediaRoute(
      new NextRequest(`http://localhost:3000/api/v1/media/${uploaded.id}`),
      { params: Promise.resolve({ id: uploaded.id }) },
    );
    expect(serveRes.status).toBe(200);
    expect(serveRes.headers.get('content-type')).toBe('image/png');
    expect(serveRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(serveRes.headers.get('cache-control')).toBe('public, no-cache');
    expect(new Uint8Array(await serveRes.arrayBuffer())).toEqual(VALID_PNG);

    // Attach uploaded image to a Program to verify reference cleanup on delete
    const linkedProgram = await db.program.create({
      data: {
        slug: 'linked-robotics-track',
        title: 'Linked Robotics Track',
        ageGroup: 'Ages 11-14',
        summary: 'Program referencing uploaded media asset.',
        bodyMarkdown: 'Hands-on robotics track.',
        imageUrl: uploaded.url,
        imageAlt: uploaded.altText,
        status: 'PUBLISHED',
      },
    });

    // 6. Update altText & verify folder deletion keeps asset intact (SetNull)
    const updated = await updateMediaAsset(
      uploaded.id,
      { altText: 'Updated robotics studio photo' },
      staffActor,
    );
    expect(updated.altText).toBe('Updated robotics studio photo');

    await deleteMediaFolder(folder.id, staffActor);
    const snapshotAfterFolderDelete = await listMediaLibrary();
    const preserved = snapshotAfterFolderDelete.assets.find((a) => a.id === uploaded.id);
    expect(preserved).toBeDefined();
    expect(preserved?.folderId).toBeNull();

    // 7. AuditLog recorded folder + upload events
    const logs = await db.auditLog.findMany({
      where: { entityId: { in: [folder.id, uploaded.id] } },
    });
    const actions = logs.map((l) => l.action);
    expect(actions).toContain('MEDIA_FOLDER_CREATED');
    expect(actions).toContain('MEDIA_UPLOADED');

    // 8. Deleting asset removes DB row, disk file, AND clears dangling references on linked content
    await deleteMediaAsset(uploaded.id, staffActor);
    expect(await fs.readdir(tempUploadDir)).toHaveLength(0);

    const refreshedProgram = await db.program.findUnique({ where: { id: linkedProgram.id } });
    expect(refreshedProgram?.imageUrl).toBeNull();
    expect(refreshedProgram?.imageAlt).toBeNull();

    const missingRes = await serveMediaRoute(
      new NextRequest(`http://localhost:3000/api/v1/media/${uploaded.id}`),
      { params: Promise.resolve({ id: uploaded.id }) },
    );
    expect(missingRes.status).toBe(404);
  });

  it('validates external media URLs and blocks javascript: schemes', async () => {
    await expect(
      createExternalMediaAsset(
        {
          externalUrl: 'javascript:alert(1)',
          originalName: 'bad-link.jpg',
          altText: 'Malicious URL',
        },
        staffActor,
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    const external = await createExternalMediaAsset(
      {
        externalUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158',
        originalName: 'campus-stem-photo.jpg',
        altText: 'Students building electronics projects',
      },
      staffActor,
    );

    expect(external.source).toBe('EXTERNAL_URL');
    expect(external.url).toBe('https://images.unsplash.com/photo-1581091226825-a6a2a5aee158');
  });
});
