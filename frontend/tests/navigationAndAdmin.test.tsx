import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { TOKEN_STORAGE_KEY } from '../src/services/apiClient';
import { authService } from '../src/services/authService';
import { bookingService } from '../src/services/bookingService';
import { eventService } from '../src/services/eventService';

jest.mock('../src/services/authService');
jest.mock('../src/services/eventService');
jest.mock('../src/services/bookingService');

const mockedAuthService = authService as jest.Mocked<typeof authService>;
const mockedEventService = eventService as jest.Mocked<typeof eventService>;
const mockedBookingService = bookingService as jest.Mocked<typeof bookingService>;

describe('Route Protection & Admin Console Access', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('redirects unauthenticated user from /bookings to /login', async () => {
    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/sign in to eventpulse/i)).toBeInTheDocument();
  });

  it('redirects regular USER away from /admin to /dashboard', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'user-jwt');
    mockedAuthService.getMe.mockResolvedValueOnce({
      id: 'u1',
      name: 'Regular User',
      email: 'user@example.com',
      role: 'USER',
      createdAt: '2026-12-11T00:00:00.000Z',
      updatedAt: '2026-12-11T00:00:00.000Z',
    });
    mockedBookingService.list.mockResolvedValueOnce({
      bookings: [],
      meta: { page: 1, limit: 50, total: 0, totalPages: 1 },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/welcome back, regular user/i)).toBeInTheDocument();
  });

  it('allows ADMIN into /admin and renders live event & booking statistics', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-jwt');
    mockedAuthService.getMe.mockResolvedValueOnce({
      id: 'a1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
      createdAt: '2026-12-11T00:00:00.000Z',
      updatedAt: '2026-12-11T00:00:00.000Z',
    });
    mockedEventService.list.mockResolvedValueOnce({
      events: [
        {
          id: 'e1',
          title: 'Admin Summit',
          description: 'Summit description',
          category: 'Technology',
          venue: 'Main Hall',
          city: 'Austin',
          eventDate: new Date(Date.now() + 86400000).toISOString(),
          totalSeats: 100,
          availableSeats: 80,
          ticketPrice: 50,
          imageUrl: null,
          status: 'ACTIVE',
          createdAt: '2026-12-11T00:00:00.000Z',
          updatedAt: '2026-12-11T00:00:00.000Z',
        },
      ],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
    mockedBookingService.list.mockResolvedValueOnce({
      bookings: [],
      meta: { page: 1, limit: 100, total: 0, totalPages: 1 },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/admin console/i)).toBeInTheDocument();
    expect(screen.getByText('Admin Summit')).toBeInTheDocument();
  });
});
