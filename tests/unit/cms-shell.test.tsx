import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CmsShell } from '@/modules/admin/components/cms-shell';
import { CmsSidebar } from '@/modules/admin/components/cms-sidebar';
import { CmsTopbar } from '@/modules/admin/components/cms-topbar';
import { DashboardOverview } from '@/modules/admin/components/dashboard-overview';
import type { AdminDashboardDataDTO } from '@/modules/admin/dal';
import type { StaffSessionUser } from '@/server/auth/guard';

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin',
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const adminUser: StaffSessionUser = {
  id: 'u-admin',
  name: 'Dr. Elena Reyes',
  email: 'admin@beyondai.edu',
  role: 'ADMIN',
  isActive: true,
};

const editorUser: StaffSessionUser = {
  id: 'u-editor',
  name: 'Marcus Chen',
  email: 'editor@beyondai.edu',
  role: 'EDITOR',
  isActive: true,
};

const sampleDashboard: AdminDashboardDataDTO = {
  kpis: {
    publishedPrograms: 4,
    draftPrograms: 1,
    publishedNews: 3,
    draftNews: 2,
    visibleSections: 5,
    totalSections: 6,
    mediaAssets: 8,
    mediaBytes: 2_500_000,
  },
  recentAudit: [
    {
      id: 'a-1',
      action: 'LOGIN_SUCCESS',
      summary: 'Staff user admin@beyondai.edu signed in',
      actorEmail: 'admin@beyondai.edu',
      actorRole: 'ADMIN',
      createdAt: '2026-02-10T10:00:00.000Z',
    },
  ],
  sections: [
    { key: 'ANNOUNCEMENT', label: 'Announcement Banner', isVisible: true, sortOrder: 0 },
    { key: 'HERO', label: 'Hero Banner', isVisible: true, sortOrder: 1 },
    { key: 'STATS', label: 'Campus Metrics Strip', isVisible: false, sortOrder: 2 },
  ],
};

describe('CMS Shell role-aware navigation & topbar', () => {
  it('shows ADMIN ONLY navigation links for ADMIN users', () => {
    render(<CmsSidebar user={adminUser} />);

    expect(screen.getByText('ADMIN ONLY')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /staff users/i })).toHaveAttribute('href', '/admin/users');
    expect(screen.getByRole('link', { name: /audit log/i })).toHaveAttribute('href', '/admin/audit');
    expect(screen.getByText('Dr. Elena Reyes')).toBeInTheDocument();
  });

  it('hides ADMIN ONLY navigation links for EDITOR users', () => {
    render(<CmsSidebar user={editorUser} />);

    expect(screen.queryByText('ADMIN ONLY')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /staff users/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /audit log/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /programs/i })).toBeInTheDocument();
  });

  it('renders View Public Site link in topbar', () => {
    render(<CmsTopbar />);

    const link = screen.getByRole('link', { name: /view public site/i });
    expect(link).toHaveAttribute('href', '/');
  });

  it('immediately switches topbar title and renders loading skeleton when a new sidebar tab is clicked', async () => {
    const user = userEvent.setup();
    render(
      <CmsShell user={adminUser}>
        <div>Dashboard Body Content</div>
      </CmsShell>,
    );

    expect(screen.getByText('Dashboard Body Content')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /programs/i }));

    expect(screen.getByRole('heading', { name: 'Programs' })).toBeInTheDocument();
    const loadingEl = screen.getByLabelText('Loading page');
    expect(loadingEl).toBeInTheDocument();
    expect(loadingEl).toHaveAttribute('data-skeleton-variant', 'table');

    await user.click(screen.getByRole('link', { name: /media library/i }));
    expect(screen.getByLabelText('Loading page')).toHaveAttribute('data-skeleton-variant', 'media');
  });
});

describe('DashboardOverview live metrics rendering', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders live KPI counts, quick actions, audit entries, and landing section statuses', () => {
    render(<DashboardOverview data={sampleDashboard} user={adminUser} />);

    expect(screen.getByText('Published Programs')).toBeInTheDocument();
    expect(screen.getByText('1 Draft pending')).toBeInTheDocument();
    expect(screen.getByText('5 / 6')).toBeInTheDocument();
    expect(screen.getByText('2.4 MB uploaded')).toBeInTheDocument();
    expect(screen.getByText('Staff user admin@beyondai.edu signed in')).toBeInTheDocument();
    expect(screen.getByText('1. Announcement Banner')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view all/i })).toHaveAttribute('href', '/admin/audit');
  });

  it('hides View All audit link for EDITOR users', () => {
    render(<DashboardOverview data={sampleDashboard} user={editorUser} />);

    expect(screen.queryByRole('link', { name: /view all/i })).not.toBeInTheDocument();
  });

  it('stages dashboard section toggles locally and only persists when Save Changes is clicked', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          sections: [
            { key: 'ANNOUNCEMENT', label: 'Announcement Banner', isVisible: true, sortOrder: 0 },
            { key: 'HERO', label: 'Hero Banner', isVisible: false, sortOrder: 1 },
            { key: 'STATS', label: 'Campus Metrics Strip', isVisible: false, sortOrder: 2 },
          ],
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    render(<DashboardOverview data={sampleDashboard} user={adminUser} />);

    const heroSwitch = screen.getByRole('switch', { name: /toggle hero banner visibility/i });
    expect(heroSwitch).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByRole('button', { name: /save changes/i })).not.toBeInTheDocument();

    // Toggling does not immediately fire PATCH
    await user.click(heroSwitch);
    expect(heroSwitch).toHaveAttribute('aria-checked', 'false');
    expect(fetchSpy).not.toHaveBeenCalled();

    // Clicking Save Changes sends PATCH
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/v1/admin/sections',
        expect.objectContaining({ method: 'PATCH' }),
      );
    });
    expect(screen.getByRole('status')).toHaveTextContent(/section visibility saved/i);
  });
});
