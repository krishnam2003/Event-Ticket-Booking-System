import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, DollarSign, Ticket, TicketCheck } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../services/apiClient';
import { bookingService } from '../services/bookingService';
import { BookingItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export function DashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await bookingService.list({ limit: 50 });
      setBookings(result.bookings);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
  const totalTickets = confirmed.reduce((sum, b) => sum + b.quantity, 0);
  const totalSpent = confirmed.reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Overview of your active reservations and ticket history.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          Browse Events
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Confirmed Bookings</span>
            <TicketCheck className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{confirmed.length}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Active Tickets</span>
            <Ticket className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{totalTickets}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Confirmed Spend</span>
            <DollarSign className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {formatCurrency(totalSpent)}
          </p>
        </div>
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Recent Reservations</h2>
          <Link
            to="/bookings"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Manage all bookings
          </Link>
        </div>

        <div className="mt-4">
          {loading ? (
            <LoadingSpinner label="Loading your bookings..." />
          ) : error ? (
            <ErrorAlert message={error} onRetry={() => void loadBookings()} />
          ) : bookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Find an upcoming event and reserve your tickets in seconds."
              action={
                <Link
                  to="/events"
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Discover Events
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {bookings.slice(0, 5).map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-700">
                        {booking.bookingReference}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          booking.status === 'CONFIRMED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {booking.event.title}
                    </h3>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatEventDate(booking.event.eventDate)} &bull; {booking.event.venue},{' '}
                      {booking.event.city}
                    </p>
                  </div>

                  <div className="flex items-center gap-5">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">{booking.quantity} ticket(s)</p>
                      <p className="text-base font-bold text-slate-900">
                        {formatCurrency(booking.totalAmount)}
                      </p>
                    </div>
                    <Link
                      to={`/bookings/${booking.id}/confirmation`}
                      className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Pass
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
