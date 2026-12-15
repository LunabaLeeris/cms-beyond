// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaPickerModal } from '@/modules/media/components/media-picker-modal';
import type { MediaLibrarySnapshot } from '@/modules/media/dal';

const MOCK_SNAPSHOT: MediaLibrarySnapshot = {
  folders: [
    {
      id: 'fld-1',
      name: 'Programs',
      slug: 'programs',
      assetCount: 1,
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-15T10:00:00.000Z',
    },
  ],
  assets: [
    {
      id: 'asset-1',
      source: 'UPLOAD',
      originalName: 'robotics-studio.png',
      mimeType: 'image/png',
      sizeBytes: 655360,
      altText: 'Kids testing robotics sensors in studio',
      url: '/api/v1/media/asset-1',
      externalUrl: null,
      folderId: 'fld-1',
      folderName: 'Programs',
      uploadedByName: 'Alex Rivera',
      uploadedByRole: 'ADMIN',
      usageCount: 1,
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-15T10:00:00.000Z',
    },
  ],
  totalAssetCount: 1,
  totalBytes: 655360,
  quotaBytes: 100 * 1024 * 1024,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('MediaPickerModal 3-mode image selector', () => {
  it('loads Media Library assets, selects an asset, and supports switching to Upload and External URL tabs', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(MOCK_SNAPSHOT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const onSelect = vi.fn();
    const onClose = vi.fn();

    render(
      <MediaPickerModal
        open
        onClose={onClose}
        onSelect={onSelect}
        defaultFolderSlug="programs"
      />,
    );

    // Library asset renders
    await waitFor(() => {
      expect(screen.getByText('robotics-studio.png')).toBeInTheDocument();
    });

    // Switch to Upload tab and External URL tab to verify all 3 modes exist
    fireEvent.click(screen.getByRole('tab', { name: /upload image/i }));
    expect(screen.getByText(/drop a jpeg, png, webp, or avif image here/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /external url/i }));
    expect(screen.getByLabelText(/external image url/i)).toBeInTheDocument();

    // Switch back to Media Library and confirm selection
    fireEvent.click(screen.getByRole('tab', { name: /media library/i }));
    fireEvent.click(screen.getByRole('button', { name: /use selected image/i }));

    expect(onSelect).toHaveBeenCalledWith({
      url: '/api/v1/media/asset-1',
      altText: 'Kids testing robotics sensors in studio',
    });
    expect(onClose).toHaveBeenCalled();
  });
});
