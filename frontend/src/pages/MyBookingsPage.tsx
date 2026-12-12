import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';
import { bookingService } from '../services/bookingService';
import { BookingItem, BookingStatus } from '../types';
import { formatCurrency, formatEventDate, formatShortDate } from '../utils/formatters';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await bookingService.list({
        limit: 50,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      setBookings(result.bookings);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load your bookings.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await bookingService.cancel(cancelTarget.id);
      showToast(
        `Booking ${cancelTarget.bookingReference} cancelled and ${cancelTarget.quantity} seat(s) restored.`,
        'success',
      );
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to cancel booking.'), 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            View ticket passes, booking references, and cancel eligible reservations.
          </p>
        </div>

        <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-1">
          {(['ALL', 'CONFIRMED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Loading booking history..." />
        ) : error ? (
          <ErrorAlert message={error} onRetry={() => void loadBookings()} />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings found"
            description="You have no reservations matching this filter yet."
            action={
              <Link
                to="/events"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Browse Events
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const canCancel = booking.status === 'CONFIRMED';
              return (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700">
                          {booking.bookingReference}
                        </span>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                            booking.status === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {booking.status}
                        </span>
                        <span className="text-xs text-slate-400">
                          Booked on {formatShortDate(booking.createdAt)}
                        </span>
                      </div>

                      <h2 className="mt-2 text-lg font-bold text-slate-900">
                        <Link to={`/events/${booking.event.id}`} className="hover:text-indigo-600">
                          {booking.event.title}
                        </Link>
                      </h2>

                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                          {formatEventDate(booking.event.eventDate)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                          {booking.event.venue}, {booking.event.city}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Ticket className="h-3.5 w-3.5 text-indigo-500" />
                          {booking.quantity} ticket(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-3">
                      <div className="text-right">
                        <span className="block text-xs text-slate-500">Total Paid</span>
                        <span className="text-xl font-extrabold text-slate-900">
                          {formatCurrency(booking.totalAmount)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          to={`/bookings/${booking.id}/confirmation`}
                          className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          View Details
                        </Link>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(booking)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel Booking
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `Are you sure you want to cancel ${cancelTarget.quantity} ticket(s) for "${cancelTarget.event.title}" (Ref: ${cancelTarget.bookingReference})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        isProcessing={isCancelling}
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
