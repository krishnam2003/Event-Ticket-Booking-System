import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { extractErrorMessage } from '../services/apiClient';
import { bookingService } from '../services/bookingService';
import { BookingItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export function BookingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBooking = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await bookingService.getById(id);
      setBooking(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load booking confirmation.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  if (loading) return <LoadingSpinner fullPage label="Loading booking confirmation..." />;

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorAlert message={error || 'Booking not found'} onRetry={() => void loadBooking()} />
        <Link
          to="/bookings"
          className="mt-6 inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Go to My Bookings
        </Link>
      </div>
    );
  }

  const isConfirmed = booking.status === 'CONFIRMED';

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <div
          className={`px-6 py-8 text-center text-white ${
            isConfirmed
              ? 'bg-gradient-to-r from-indigo-600 to-emerald-600'
              : 'bg-gradient-to-r from-slate-700 to-rose-700'
          }`}
        >
          {isConfirmed ? (
            <CheckCircle2 className="mx-auto h-12 w-12" />
          ) : (
            <XCircle className="mx-auto h-12 w-12" />
          )}
          <h1 className="mt-3 text-2xl font-extrabold">
            {isConfirmed ? 'Booking Confirmed!' : 'Booking Cancelled'}
          </h1>
          <p className="mt-1 text-sm text-white/90">
            Reference Code:{' '}
            <span className="rounded bg-white/20 px-2 py-0.5 font-mono font-bold">
              {booking.bookingReference}
            </span>
          </p>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Event</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{booking.event.title}</h2>
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-600" />
                {formatEventDate(booking.event.eventDate)}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-600" />
                {booking.event.venue}, {booking.event.city}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Tickets</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                <Ticket className="h-4 w-4 text-indigo-600" />
                {booking.quantity}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Amount</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatCurrency(booking.totalAmount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <p className="mt-1 text-base font-bold text-slate-900">{booking.status}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/bookings"
              className="flex-1 rounded-xl bg-indigo-600 px-5 py-3 text-center text-sm font-semibold text-white hover:bg-indigo-700"
            >
              View All My Bookings
            </Link>
            <Link
              to="/events"
              className="flex-1 rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse More Events
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
