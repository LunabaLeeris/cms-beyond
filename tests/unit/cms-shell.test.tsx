import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
});

describe('DashboardOverview live metrics rendering', () => {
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
});
