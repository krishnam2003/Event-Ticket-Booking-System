import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { TOKEN_STORAGE_KEY } from '../src/services/apiClient';
import { authService } from '../src/services/authService';
import { bookingService } from '../src/services/bookingService';
import { eventService } from '../src/services/eventService';
import { BookingItem, EventItem, User } from '../src/types';

jest.mock('../src/services/authService');
jest.mock('../src/services/eventService');
jest.mock('../src/services/bookingService');

const mockedAuthService = authService as jest.Mocked<typeof authService>;
const mockedEventService = eventService as jest.Mocked<typeof eventService>;
const mockedBookingService = bookingService as jest.Mocked<typeof bookingService>;

const sampleUser: User = {
  id: 'user-1',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  role: 'USER',
  createdAt: '2026-12-11T00:00:00.000Z',
  updatedAt: '2026-12-11T00:00:00.000Z',
};

const sampleEvent: EventItem = {
  id: 'event-1',
  title: 'Global Tech & AI Summit',
  description: 'Deep dive into distributed systems and modern web engineering.',
  category: 'Technology',
  venue: 'Moscone West',
  city: 'San Francisco',
  eventDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  totalSeats: 100,
  availableSeats: 25,
  ticketPrice: 120,
  imageUrl: null,
  status: 'ACTIVE',
  createdAt: '2026-12-11T00:00:00.000Z',
  updatedAt: '2026-12-11T00:00:00.000Z',
};

const sampleBooking: BookingItem = {
  id: 'booking-1',
  userId: 'user-1',
  eventId: 'event-1',
  quantity: 2,
  totalAmount: 240,
  status: 'CONFIRMED',
  bookingReference: 'EVT-20261211-ABC123',
  createdAt: '2026-12-11T00:00:00.000Z',
  updatedAt: '2026-12-11T00:00:00.000Z',
  event: {
    id: sampleEvent.id,
    title: sampleEvent.title,
    venue: sampleEvent.venue,
    city: sampleEvent.city,
    eventDate: sampleEvent.eventDate,
    ticketPrice: sampleEvent.ticketPrice,
    status: sampleEvent.status,
  },
  user: {
    id: sampleUser.id,
    name: sampleUser.name,
    email: sampleUser.email,
    role: sampleUser.role,
  },
};

function renderWithAuth(initialRoute: string) {
  localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-jwt');
  mockedAuthService.getMe.mockResolvedValue(sampleUser);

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

describe('Events Browsing, Booking & Cancellation Flows', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('fetches events, filters by category, and searches via EventsPage', async () => {
    const user = userEvent.setup();
    mockedEventService.list.mockResolvedValue({
      events: [sampleEvent],
      meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    render(
      <MemoryRouter initialEntries={['/events']}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Global Tech & AI Summit')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Music' }));
    await waitFor(() => {
      expect(mockedEventService.list).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'Music' }),
      );
    });

    await user.type(screen.getByLabelText(/search events/i), 'Summit');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    await waitFor(() => {
      expect(mockedEventService.list).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Summit' }),
      );
    });
  });

  it('books tickets from EventDetailsPage and navigates to BookingConfirmationPage', async () => {
    const user = userEvent.setup();
    mockedEventService.getById.mockResolvedValueOnce(sampleEvent);
    mockedBookingService.create.mockResolvedValueOnce(sampleBooking);
    mockedBookingService.getById.mockResolvedValueOnce(sampleBooking);

    renderWithAuth('/events/event-1');

    expect(await screen.findByText('Global Tech & AI Summit')).toBeInTheDocument();

    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /book tickets now/i }));

    await waitFor(() => {
      expect(mockedBookingService.create).toHaveBeenCalledWith('event-1', 2);
    });

    expect(await screen.findByText(/booking confirmed!/i)).toBeInTheDocument();
    expect(screen.getByText('EVT-20261211-ABC123')).toBeInTheDocument();
  });

  it('opens confirmation dialog and cancels a booking on MyBookingsPage', async () => {
    const user = userEvent.setup();
    mockedBookingService.list
      .mockResolvedValueOnce({
        bookings: [sampleBooking],
        meta: { page: 1, limit: 50, total: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        bookings: [{ ...sampleBooking, status: 'CANCELLED' }],
        meta: { page: 1, limit: 50, total: 1, totalPages: 1 },
      });
    mockedBookingService.cancel.mockResolvedValueOnce({ ...sampleBooking, status: 'CANCELLED' });

    renderWithAuth('/bookings');

    expect(await screen.findByText('EVT-20261211-ABC123')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(mockedBookingService.cancel).toHaveBeenCalledWith('booking-1');
    });
  });
});
