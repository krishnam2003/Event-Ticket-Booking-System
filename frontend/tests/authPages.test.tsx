import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { authService } from '../src/services/authService';
import { eventService } from '../src/services/eventService';

jest.mock('../src/services/authService');
jest.mock('../src/services/eventService');
jest.mock('../src/services/bookingService');

const mockedAuthService = authService as jest.Mocked<typeof authService>;
const mockedEventService = eventService as jest.Mocked<typeof eventService>;

function renderAt(initialRoute: string) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Authentication Forms & User Journeys', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    mockedEventService.list.mockResolvedValue({
      events: [],
      meta: { page: 1, limit: 6, total: 0, totalPages: 1 },
    });
  });

  it('validates login form fields and shows error on invalid submission', async () => {
    const user = userEvent.setup();
    renderAt('/login');

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(mockedAuthService.login).not.toHaveBeenCalled();
  });

  it('logs in a user via authService and navigates to dashboard', async () => {
    const user = userEvent.setup();
    mockedAuthService.login.mockResolvedValueOnce({
      token: 'jwt-token-123',
      user: {
        id: 'u1',
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
        createdAt: '2026-12-11T00:00:00.000Z',
        updatedAt: '2026-12-11T00:00:00.000Z',
      },
    });

    const { bookingService } = await import('../src/services/bookingService');
    (bookingService.list as jest.Mock).mockResolvedValueOnce({
      bookings: [],
      meta: { page: 1, limit: 50, total: 0, totalPages: 1 },
    });

    renderAt('/login');

    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass1!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockedAuthService.login).toHaveBeenCalledWith({
        email: 'alice@example.com',
        password: 'StrongPass1!',
      });
    });

    expect(
      await screen.findByRole('heading', { name: /welcome back, alice johnson/i }),
    ).toBeInTheDocument();
  });

  it('validates password strength and matching confirmation on RegisterPage', async () => {
    const user = userEvent.setup();
    renderAt('/register');

    await user.type(screen.getByLabelText(/full name/i), 'Bob Smith');
    await user.type(screen.getByLabelText(/email address/i), 'bob@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'different');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(mockedAuthService.register).not.toHaveBeenCalled();
  });
});
