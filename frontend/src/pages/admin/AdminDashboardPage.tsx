import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, DollarSign, Plus, Ticket, Users } from 'lucide-react';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { extractErrorMessage } from '../../services/apiClient';
import { bookingService } from '../../services/bookingService';
import { eventService } from '../../services/eventService';
import { BookingItem, EventItem } from '../../types';
import { formatCurrency, formatShortDate } from '../../utils/formatters';

export function AdminDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventsRes, bookingsRes] = await Promise.all([
        eventService.list({ limit: 100 }),
        bookingService.list({ limit: 100 }),
      ]);
      setEvents(eventsRes.events);
      setBookings(bookingsRes.bookings);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin metrics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMetrics();
  }, []);

  if (loading) return <LoadingSpinner fullPage label="Loading admin overview..." />;

  const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED');
  const grossRevenue = confirmedBookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalCapacity = events.reduce((sum, e) => sum + e.totalSeats, 0);
  const totalAvailable = events.reduce((sum, e) => sum + e.availableSeats, 0);
  const totalSold = totalCapacity - totalAvailable;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor ticket inventory, revenue, events, and customer bookings in real time.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/events"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Manage Events
          </Link>
          <Link
            to="/admin/bookings"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Manage Bookings
          </Link>
          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorAlert message={error} onRetry={() => void loadMetrics()} />
        </div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Total Events</span>
            <Calendar className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{events.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {events.filter((e) => e.status === 'ACTIVE').length} active
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Seats Sold / Capacity</span>
            <Users className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {totalSold}{' '}
            <span className="text-base font-medium text-slate-400">/ {totalCapacity}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">{totalAvailable} seats remaining</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Confirmed Bookings</span>
            <Ticket className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{confirmedBookings.length}</p>
          <p className="mt-1 text-xs text-slate-500">{bookings.length} total records</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Confirmed Revenue</span>
            <DollarSign className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {formatCurrency(grossRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Server-verified totals</p>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Ticket Availability by Event</h2>
            <Link to="/admin/events" className="text-xs font-semibold text-indigo-600">
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-4">
            {events.slice(0, 5).map((ev) => {
              const sold = ev.totalSeats - ev.availableSeats;
              const pct = Math.round((sold / ev.totalSeats) * 100);
              return (
                <div key={ev.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{ev.title}</span>
                    <span className="text-xs font-medium text-slate-600">
                      {sold} / {ev.totalSeats} sold ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {events.length === 0 && (
              <p className="text-sm text-slate-500">No events published yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Bookings</h2>
            <Link to="/admin/bookings" className="text-xs font-semibold text-indigo-600">
              View all
            </Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {bookings.slice(0, 5).map((b) => (
              <div key={b.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{b.event.title}</p>
                  <p className="text-xs text-slate-500">
                    {b.user.name} &bull; {b.bookingReference} &bull; {formatShortDate(b.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">{formatCurrency(b.totalAmount)}</p>
                  <span
                    className={`text-xs font-semibold ${
                      b.status === 'CONFIRMED' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
              </div>
            ))}
            {bookings.length === 0 && (
              <p className="py-4 text-sm text-slate-500">No customer bookings yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
