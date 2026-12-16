import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminDashboardErrorPage from '@/app/admin/(dashboard)/error';
import AppErrorPage from '@/app/error';
import { LoginForm } from '@/app/admin/login/login-form';
import {
  classifyRuntimeError,
  ErrorStateView,
  type ErrorStateVariant,
} from '@/components/shared/error-state-view';
import { NetworkOfflineOverlay } from '@/components/shared/network-offline-overlay';

const pushMock = vi.fn();
const backMock = vi.fn();
const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    back: backMock,
    refresh: refreshMock,
  }),
}));

describe('ErrorStateView (Public & Staff CMS)', () => {
  beforeEach(() => {
    pushMock.mockReset();
    backMock.mockReset();
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  const cases: Array<{ variant: ErrorStateVariant; code: string; heading: RegExp }> = [
    { variant: '404', code: '404', heading: /drifted out of orbit/i },
    { variant: '504', code: '504', heading: /signal took too long/i },
    { variant: '500', code: '500', heading: /something went wrong/i },
    { variant: '403', code: '403', heading: /don't have access/i },
    { variant: '429', code: '429', heading: /slow down for a moment/i },
    { variant: 'offline', code: 'OFF', heading: /currently offline/i },
  ];

  it.each(cases)(
    'renders the $variant screen with status code $code and public header',
    ({ variant, code, heading }) => {
      render(<ErrorStateView variant={variant} />);

      expect(screen.getByRole('banner')).toBeInTheDocument();
      expect(screen.getByText(code)).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    },
  );

  it('omits PublicHeader and adapts CTAs to /admin when embedded inside Staff CMS', () => {
    render(<ErrorStateView variant="404" embedded />);

    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    const cmsLink = screen.getByRole('link', { name: /go to cms overview/i });
    expect(cmsLink).toHaveAttribute('href', '/admin');
  });

  it('classifies runtime errors safely without exposing raw error text', () => {
    expect(classifyRuntimeError(Object.assign(new Error('Request timed out'), { name: 'TimeoutError' }))).toBe(
      '504',
    );
    expect(classifyRuntimeError(Object.assign(new Error('Too many requests'), { status: 429 }))).toBe(
      '429',
    );
    expect(classifyRuntimeError(Object.assign(new Error('Forbidden'), { status: 403 }))).toBe('403');
    expect(classifyRuntimeError(new Error('Prisma P2021 secret_table failed'))).toBe('500');
  });

  it('wires AppErrorPage and AdminDashboardErrorPage retry buttons to reset() with safe digest', async () => {
    const user = userEvent.setup();
    const resetPublic = vi.fn();
    const err = Object.assign(new Error('Sensitive DB stack detail'), { digest: 'ERR-2026-4F9A' });

    const { unmount } = render(<AppErrorPage error={err} reset={resetPublic} />);
    expect(screen.getByText(/Reference ID: ERR-2026-4F9A/i)).toBeInTheDocument();
    expect(screen.queryByText(/Sensitive DB stack detail/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reload page/i }));
    expect(resetPublic).toHaveBeenCalledTimes(1);
    unmount();

    const resetAdmin = vi.fn();
    const timeoutErr = Object.assign(new Error('Gateway timeout'), { status: 504 });
    render(<AdminDashboardErrorPage error={timeoutErr} reset={resetAdmin} />);

    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go to cms overview/i })).toHaveAttribute('href', '/admin');
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(resetAdmin).toHaveBeenCalledTimes(1);
  });

  it('shows 429 Rate Limited screen from Staff LoginForm when API returns 429', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'Too many attempts' } }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '120' },
      }),
    );

    render(<LoginForm />);
    await user.type(screen.getByLabelText(/staff email/i), 'admin@beyondai.edu');
    await user.type(screen.getByLabelText(/password/i), 'wrong-pass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /slow down for a moment/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /retry in 02:00/i })).toBeDisabled();
  });

  it('displays NetworkOfflineOverlay on browser offline event and dismisses when healthy', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );

    render(<NetworkOfflineOverlay />);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: false,
    });
    fireEvent(window, new Event('offline'));

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /currently offline/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /check connection/i }));

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });
});
