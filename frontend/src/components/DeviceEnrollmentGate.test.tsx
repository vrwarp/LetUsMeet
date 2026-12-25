import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/renderWithProviders';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DeviceEnrollmentGate from './DeviceEnrollmentGate';
import { useAuth } from '@/hooks/useAuth';

// The gate renders a react-router <Link> when shown, so a Router context is
// required for the rendered tree.
const render = (ui: ReactElement) =>
  renderWithProviders(<MemoryRouter>{ui}</MemoryRouter>);

vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

describe('DeviceEnrollmentGate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders children if not logged in', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      loading: false,
      isDeviceRegistered: false,
      enrollDevice: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);

    render(
      <DeviceEnrollmentGate>
        <div data-testid="child-element">Child Content</div>
      </DeviceEnrollmentGate>
    );

    expect(screen.getByTestId('child-element')).toBeInTheDocument();
    expect(screen.queryByText(/Secure your account/i)).not.toBeInTheDocument();
  });

  it('renders children if user is anonymous', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { isAnonymous: true },
      loading: false,
      isDeviceRegistered: false,
      enrollDevice: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);

    render(
      <DeviceEnrollmentGate>
        <div data-testid="child-element">Child Content</div>
      </DeviceEnrollmentGate>
    );

    expect(screen.getByTestId('child-element')).toBeInTheDocument();
    expect(screen.queryByText(/Secure your account/i)).not.toBeInTheDocument();
  });

  it('renders children if device is registered', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { isAnonymous: false, uid: '123' },
      loading: false,
      isDeviceRegistered: true,
      enrollDevice: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);

    render(
      <DeviceEnrollmentGate>
        <div data-testid="child-element">Child Content</div>
      </DeviceEnrollmentGate>
    );

    expect(screen.getByTestId('child-element')).toBeInTheDocument();
    expect(screen.queryByText(/Secure your account/i)).not.toBeInTheDocument();
  });

  it('renders interstitial if logged in and not registered', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { isAnonymous: false, uid: '123' },
      loading: false,
      isDeviceRegistered: false,
      enrollDevice: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);

    render(
      <DeviceEnrollmentGate>
        <div data-testid="child-element">Child Content</div>
      </DeviceEnrollmentGate>
    );

    expect(screen.getByTestId('child-element')).toBeInTheDocument();
    expect(screen.getByText('Secure your account')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Set up my passkey' })).toBeInTheDocument();
  });

  it('displays error on enrollment NotAllowedError', async () => {
    const user = userEvent.setup();
    const enrollMock = vi.fn().mockRejectedValue(new DOMException('Canceled', 'NotAllowedError'));

    vi.mocked(useAuth).mockReturnValue({
      user: { isAnonymous: false, uid: '123' },
      loading: false,
      isDeviceRegistered: false,
      enrollDevice: enrollMock,
    } as unknown as ReturnType<typeof useAuth>);

    render(
      <DeviceEnrollmentGate>
        <div data-testid="child-element">Child Content</div>
      </DeviceEnrollmentGate>
    );

    await user.click(screen.getByRole('button', { name: 'Set up my passkey' }));

    expect(enrollMock).toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent("Passkey setup was canceled. You'll need one to keep your polls encrypted. Try again when you're ready.");
  });

  it('renders children if there is a key mismatch error', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { isAnonymous: false, uid: '123' },
      loading: false,
      isDeviceRegistered: false,
      keyMismatchError: 'UNRECOGNIZED_DEVICE: Device not authorized.',
      enrollDevice: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);

    render(
      <DeviceEnrollmentGate>
        <div data-testid="child-element">Child Content</div>
      </DeviceEnrollmentGate>
    );

    expect(screen.getByTestId('child-element')).toBeInTheDocument();
    expect(screen.queryByText(/Secure your account/i)).not.toBeInTheDocument();
  });
});
