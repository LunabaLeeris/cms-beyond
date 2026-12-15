// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuditLogViewer } from '@/modules/audit/components/audit-log-viewer';
import type { AuditLogListResult } from '@/modules/audit/dal';
import { StaffUsersManager } from '@/modules/users/components/staff-users-manager';
import type { StaffListSnapshot } from '@/modules/users/dal';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const MOCK_STAFF: StaffListSnapshot = {
  activeAdminCount: 1,
  users: [
    {
      id: 'usr-admin-1',
      name: 'Alex Rivera',
      email: 'admin@beyondai.edu',
      role: 'ADMIN',
      isActive: true,
      lastLoginAt: '2026-12-15T10:00:00.000Z',
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-15T10:00:00.000Z',
    },
    {
      id: 'usr-editor-1',
      name: 'Maya Chen',
      email: 'editor@beyondai.edu',
      role: 'EDITOR',
      isActive: true,
      lastLoginAt: null,
      createdAt: '2026-12-02T08:00:00.000Z',
      updatedAt: '2026-12-02T08:00:00.000Z',
    },
  ],
};

const MOCK_AUDIT: AuditLogListResult = {
  totalCount: 2,
  page: 1,
  pageSize: 25,
  totalPages: 1,
  logs: [
    {
      id: 'log-1',
      actorEmail: 'admin@beyondai.edu',
      actorRole: 'ADMIN',
      actorName: 'Alex Rivera',
      action: 'ROLE_CHANGE',
      entityType: 'User',
      entityId: 'usr-editor-1',
      summary: 'Changed role for editor@beyondai.edu from EDITOR to ADMIN',
      createdAt: '2026-12-15T14:00:00.000Z',
    },
    {
      id: 'log-2',
      actorEmail: 'unknown@test.example',
      actorRole: null,
      actorName: null,
      action: 'LOGIN_FAILED',
      entityType: 'Auth',
      entityId: null,
      summary: 'Failed login attempt (1/5 rate-limit window)',
      createdAt: '2026-12-15T13:55:00.000Z',
    },
  ],
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('StaffUsersManager & AuditLogViewer governance UIs', () => {
  it('protects the last active ADMIN in Manage modal and displays 422 errors in Add Staff modal', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid staff account details',
            details: [{ field: 'password', message: 'Password must be at least 12 characters' }],
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<StaffUsersManager initialSnapshot={MOCK_STAFF} currentUserId="usr-admin-1" />);

    expect(screen.getByText('Last Active Admin')).toBeInTheDocument();

    // Open Manage modal on the sole active ADMIN
    const manageButtons = screen.getAllByRole('button', { name: /manage/i });
    fireEvent.click(manageButtons[0]!);

    expect(screen.getByLabelText(/role \(rbac\)/i)).toBeDisabled();
    expect(screen.getByText(/create or promote another active admin/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    // Open Add Staff Account modal and submit short password -> surfaces 422 clearly
    fireEvent.click(screen.getByRole('button', { name: /\+ add staff account/i }));
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Sam Lee' } });
    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: 'sam@beyondai.edu' },
    });
    fireEvent.change(screen.getByLabelText(/temporary password/i), {
      target: { value: 'short' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/password must be at least 12 characters/i);
    });
  });

  it('renders read-only audit events and updates the Export CSV URL when filtering', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ...MOCK_AUDIT,
          totalCount: 1,
          logs: [MOCK_AUDIT.logs[1]],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<AuditLogViewer initialData={MOCK_AUDIT} />);

    expect(screen.getByText('ROLE_CHANGE')).toBeInTheDocument();
    expect(screen.getByText('LOGIN_FAILED')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Auth' }));

    await waitFor(() => {
      const exportLink = screen.getByRole('link', { name: /export csv/i });
      expect(exportLink).toHaveAttribute('href', '/api/v1/admin/audit?format=csv&category=auth');
    });
  });
});
