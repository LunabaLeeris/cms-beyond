'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Pencil,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { FormErrorSummary } from '@/components/shared/form-error-summary';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { StaffDTO, StaffListSnapshot } from '../dal';
import type { StaffRoleValue } from '../schema';

export interface StaffUsersManagerProps {
  initialSnapshot: StaffListSnapshot;
  currentUserId: string;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function StaffUsersManager({
  initialSnapshot,
  currentUserId,
}: StaffUsersManagerProps) {
  const router = useRouter();
  const [users, setUsers] = React.useState<StaffDTO[]>(initialSnapshot.users);
  const [activeAdminCount, setActiveAdminCount] = React.useState<number>(
    initialSnapshot.activeAdminCount,
  );
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Add Staff Modal state
  const [addOpen, setAddOpen] = React.useState(false);
  const [addName, setAddName] = React.useState('');
  const [addEmail, setAddEmail] = React.useState('');
  const [addRole, setAddRole] = React.useState<StaffRoleValue>('EDITOR');
  const [addPassword, setAddPassword] = React.useState('');
  const [addErrorMessage, setAddErrorMessage] = React.useState<string | null>(null);
  const [addFieldErrors, setAddFieldErrors] = React.useState<Record<string, string>>({});
  const [isCreating, setIsCreating] = React.useState(false);

  // Edit Staff Modal state
  const [editTarget, setEditTarget] = React.useState<StaffDTO | null>(null);
  const [editName, setEditName] = React.useState('');
  const [editRole, setEditRole] = React.useState<StaffRoleValue>('EDITOR');
  const [editIsActive, setEditIsActive] = React.useState(true);
  const [editPassword, setEditPassword] = React.useState('');
  const [editErrorMessage, setEditErrorMessage] = React.useState<string | null>(null);
  const [editFieldErrors, setEditFieldErrors] = React.useState<Record<string, string>>({});
  const [isUpdating, setIsUpdating] = React.useState(false);

  async function refreshUsers() {
    const res = await fetch('/api/v1/admin/users', { cache: 'no-store' });
    if (!res.ok) return;
    const data = (await res.json()) as StaffListSnapshot;
    setUsers(data.users);
    setActiveAdminCount(data.activeAdminCount);
    router.refresh();
  }

  function openAddModal() {
    setAddName('');
    setAddEmail('');
    setAddRole('EDITOR');
    setAddPassword('');
    setAddErrorMessage(null);
    setAddFieldErrors({});
    setAddOpen(true);
  }

  function openEditModal(user: StaffDTO) {
    setEditTarget(user);
    setEditName(user.name);
    setEditRole(user.role as StaffRoleValue);
    setEditIsActive(user.isActive);
    setEditPassword('');
    setEditErrorMessage(null);
    setEditFieldErrors({});
  }

  async function handleCreateSubmit(event: React.FormEvent) {
    event.preventDefault();
    setAddErrorMessage(null);
    setAddFieldErrors({});
    setFeedback(null);
    setIsCreating(true);

    try {
      const res = await fetch('/api/v1/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addName.trim(),
          email: addEmail.trim(),
          role: addRole,
          password: addPassword,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        user?: StaffDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!res.ok || !payload?.user) {
        const nextErrors: Record<string, string> = {};
        for (const d of payload?.error?.details ?? []) {
          nextErrors[d.field] = d.message;
        }
        setAddFieldErrors(nextErrors);
        setAddErrorMessage(payload?.error?.message ?? 'Failed to create staff account.');
        return;
      }

      setAddOpen(false);
      await refreshUsers();
      setFeedback({
        type: 'success',
        text: `Created ${payload.user.role} staff account for ${payload.user.email}.`,
      });
    } catch {
      setAddErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      setIsCreating(false);
    }
  }

  async function handleEditSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!editTarget) return;
    setEditErrorMessage(null);
    setEditFieldErrors({});
    setFeedback(null);
    setIsUpdating(true);

    try {
      const body: Record<string, unknown> = {
        name: editName.trim(),
        role: editRole,
        isActive: editIsActive,
      };
      if (editPassword.length > 0) {
        body.password = editPassword;
      }

      const res = await fetch(`/api/v1/admin/users/${editTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const payload = (await res.json().catch(() => null)) as {
        user?: StaffDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!res.ok || !payload?.user) {
        const nextErrors: Record<string, string> = {};
        for (const d of payload?.error?.details ?? []) {
          nextErrors[d.field] = d.message;
        }
        setEditFieldErrors(nextErrors);
        setEditErrorMessage(payload?.error?.message ?? 'Failed to update staff account.');
        return;
      }

      setEditTarget(null);
      await refreshUsers();
      setFeedback({
        type: 'success',
        text: `Saved account changes for ${payload.user.email}.`,
      });
    } catch {
      setEditErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  }

  const editIsLastActiveAdmin = Boolean(
    editTarget && editTarget.role === 'ADMIN' && editTarget.isActive && activeAdminCount <= 1,
  );
  const editIsSelf = Boolean(editTarget && editTarget.id === currentUserId);

  const editIsDirty = Boolean(
    editTarget &&
      (editName.trim() !== editTarget.name ||
        editRole !== editTarget.role ||
        editIsActive !== editTarget.isActive ||
        editPassword.length > 0),
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="default">ADMIN ONLY</Badge>
          <p className="text-sm text-zinc-600">
            Manage staff roles, access status, and password resets • Active Admins:{' '}
            <strong className="text-zinc-900">{activeAdminCount}</strong>
          </p>
        </div>

        <Button type="button" onClick={openAddModal}>
          <UserPlus className="h-4 w-4" />+ Add Staff Account
        </Button>
      </div>

      {/* RBAC & Lockout Safeguard Info */}
      <div className="grid gap-3 rounded-xl border border-zinc-300 bg-zinc-100 p-4 text-xs text-zinc-700 md:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
          <div>
            <p className="font-semibold text-zinc-900">Role Permissions (RBAC)</p>
            <p className="mt-0.5 text-zinc-600">
              <strong>ADMIN</strong>: Full access including Site Settings, Staff Users, and Audit
              Log. <strong>EDITOR</strong>: Programs, News &amp; Events, Landing Sections, and Media
              Library.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
          <div>
            <p className="font-semibold text-zinc-900">Last-Admin Lockout Protection</p>
            <p className="mt-0.5 text-zinc-600">
              At least one active administrator account must remain enabled. Deactivating an account
              or resetting its password revokes active sessions immediately.
            </p>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm',
            feedback.type === 'success'
              ? 'border-zinc-400 bg-zinc-50 text-zinc-900'
              : 'border-red-300 bg-red-50 text-red-900',
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedback(null)}
            className="rounded p-1 hover:bg-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Staff Accounts Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-300 bg-zinc-100 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const isLastActiveAdmin =
                  user.role === 'ADMIN' && user.isActive && activeAdminCount <= 1;

                return (
                  <tr
                    key={user.id}
                    className={cn(!user.isActive && 'bg-zinc-50 text-zinc-500')}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-zinc-900">{user.name}</span>
                        {isSelf ? (
                          <Badge variant="outline" className="text-[10px]">
                            You
                          </Badge>
                        ) : null}
                        {isLastActiveAdmin ? (
                          <Badge variant="secondary" className="text-[10px]">
                            Last Active Admin
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-zinc-500">{user.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={user.role === 'ADMIN' ? 'default' : 'outline'}>
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={user.isActive ? 'secondary' : 'outline'}
                        className={!user.isActive ? 'border-zinc-400 text-zinc-500' : undefined}
                      >
                        {user.isActive ? 'Active' : 'Disabled'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-600">
                      {formatDateTime(user.lastLoginAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 bg-white text-xs"
                        onClick={() => openEditModal(user)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Manage
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-100 px-4 py-2.5 text-[11px] text-zinc-500">
          <span>
            {users.length} total staff account{users.length === 1 ? '' : 's'} • Credentials and
            session tokens are never exposed in API responses
          </span>
          <span>All changes are recorded in the Audit Log</span>
        </div>
      </div>

      {/* Add Staff Account Modal */}
      {addOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Staff Account"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-zinc-600 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-zinc-900">Add Staff Account</h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setAddOpen(false)}
                className="rounded border border-zinc-300 bg-white p-1.5 text-zinc-700 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="add-staff-name" className="text-xs font-semibold">
                  Full Name
                </Label>
                <Input
                  id="add-staff-name"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="Jordan Cruz"
                  className={cn(addFieldErrors.name && 'border-red-500')}
                  disabled={isCreating}
                />
                {addFieldErrors.name ? (
                  <p className="text-xs font-medium text-red-700">{addFieldErrors.name}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="add-staff-email" className="text-xs font-semibold">
                  Work Email
                </Label>
                <Input
                  id="add-staff-email"
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="jordan@beyondai.edu"
                  className={cn(addFieldErrors.email && 'border-red-500')}
                  disabled={isCreating}
                />
                {addFieldErrors.email ? (
                  <p className="text-xs font-medium text-red-700">{addFieldErrors.email}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="add-staff-role" className="text-xs font-semibold">
                  Role (RBAC)
                </Label>
                <select
                  id="add-staff-role"
                  value={addRole}
                  onChange={(e) => setAddRole(e.target.value as StaffRoleValue)}
                  disabled={isCreating}
                  className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900"
                >
                  <option value="EDITOR">EDITOR — Programs, News &amp; Media Only</option>
                  <option value="ADMIN">ADMIN — Full Governance &amp; Site Settings</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="add-staff-password" className="text-xs font-semibold">
                  Temporary Password (Min 12 chars • Hashed)
                </Label>
                <Input
                  id="add-staff-password"
                  type="password"
                  autoComplete="new-password"
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={cn(addFieldErrors.password && 'border-red-500')}
                  disabled={isCreating}
                />
                {addFieldErrors.password ? (
                  <p className="text-xs font-medium text-red-700">{addFieldErrors.password}</p>
                ) : null}
              </div>
            </div>

            <div className="rounded-lg border border-zinc-300 bg-zinc-100 px-3 py-2.5 text-[11px] text-zinc-600">
              Password is hashed with scrypt before storage and never logged. New accounts can sign
              in immediately at <code>/admin/login</code>.
            </div>

            <FormErrorSummary
              message={addErrorMessage}
              fieldErrors={addFieldErrors}
              fieldLabels={{
                name: 'Full Name',
                email: 'Work Email',
                role: 'Role',
                password: 'Temporary Password',
              }}
            />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isCreating}
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? 'Creating...' : 'Create Account'}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Edit Staff Account Modal */}
      {editTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manage Staff Account"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4"
        >
          <form
            onSubmit={handleEditSubmit}
            className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-zinc-600 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-zinc-900">Manage Staff Account</h2>
                <p className="text-xs text-zinc-500">{editTarget.email}</p>
              </div>
              <button
                type="button"
                aria-label="Close edit modal"
                onClick={() => setEditTarget(null)}
                className="rounded border border-zinc-300 bg-white p-1.5 text-zinc-700 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="edit-staff-name" className="text-xs font-semibold">
                  Full Name
                </Label>
                <Input
                  id="edit-staff-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={cn(editFieldErrors.name && 'border-red-500')}
                  disabled={isUpdating}
                />
                {editFieldErrors.name ? (
                  <p className="text-xs font-medium text-red-700">{editFieldErrors.name}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="edit-staff-role" className="text-xs font-semibold">
                  Role (RBAC)
                </Label>
                <select
                  id="edit-staff-role"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as StaffRoleValue)}
                  disabled={isUpdating || editIsLastActiveAdmin}
                  className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 disabled:bg-zinc-100 disabled:text-zinc-500"
                >
                  <option value="EDITOR">EDITOR — Programs, News &amp; Media Only</option>
                  <option value="ADMIN">ADMIN — Full Governance &amp; Site Settings</option>
                </select>
                {editIsLastActiveAdmin ? (
                  <p className="text-[11px] text-zinc-600">
                    Protected: Create or promote another active ADMIN before demoting this account.
                  </p>
                ) : null}
              </div>

              <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-3">
                <label className="flex items-center gap-2.5 text-xs font-semibold text-zinc-900">
                  <input
                    type="checkbox"
                    checked={editIsActive}
                    onChange={(e) => setEditIsActive(e.target.checked)}
                    disabled={isUpdating || editIsLastActiveAdmin || editIsSelf}
                    className="h-4 w-4 rounded border-zinc-400"
                  />
                  Account Active (can sign in to Staff CMS)
                </label>
                {editIsSelf ? (
                  <p className="mt-1 text-[11px] text-zinc-500">
                    You cannot deactivate your own active session.
                  </p>
                ) : editIsLastActiveAdmin ? (
                  <p className="mt-1 text-[11px] text-zinc-500">
                    The last active administrator account cannot be deactivated.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-zinc-500">
                    Unchecking disables sign-in and immediately revokes all active sessions.
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="edit-staff-password" className="text-xs font-semibold">
                  Reset Password (Optional • Min 12 chars)
                </Label>
                <Input
                  id="edit-staff-password"
                  type="password"
                  autoComplete="new-password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Leave blank to keep current password"
                  className={cn(editFieldErrors.password && 'border-red-500')}
                  disabled={isUpdating}
                />
                {editFieldErrors.password ? (
                  <p className="text-xs font-medium text-red-700">{editFieldErrors.password}</p>
                ) : null}
              </div>
            </div>

            <FormErrorSummary
              message={editErrorMessage}
              fieldErrors={editFieldErrors}
              fieldLabels={{
                name: 'Full Name',
                role: 'Role',
                isActive: 'Account Status',
                password: 'New Password',
              }}
            />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isUpdating}
                onClick={() => setEditTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isUpdating || !editIsDirty}>
                {isUpdating ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
