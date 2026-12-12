import { useCallback, useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';
import { bookingService } from '../../services/bookingService';
import { BookingItem, BookingStatus } from '../../types';
import { formatCurrency, formatShortDate } from '../../utils/formatters';

export function AdminBookingsPage() {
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
        limit: 100,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      setBookings(result.bookings);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleAdminCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await bookingService.cancel(cancelTarget.id);
      showToast(
        `Cancelled booking ${cancelTarget.bookingReference} and restored ${cancelTarget.quantity} seat(s).`,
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Manage Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor all customer reservations and perform administrative cancellations.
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
          <LoadingSpinner label="Loading all bookings..." />
        ) : error ? (
          <ErrorAlert message={error} onRetry={() => void loadBookings()} />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings found"
            description="Customer reservations will appear here once tickets are booked."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Qty</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-indigo-700">
                      {b.bookingReference}
                      <div className="font-sans font-normal text-slate-400">
                        {formatShortDate(b.createdAt)}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{b.user.name}</p>
                      <p className="text-xs text-slate-500">{b.user.email}</p>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-800">{b.event.title}</td>
                    <td className="px-5 py-4 font-semibold text-slate-900">{b.quantity}</td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {formatCurrency(b.totalAmount)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          b.status === 'CONFIRMED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {b.status === 'CONFIRMED' ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Cancelled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel customer booking?"
        description={
          cancelTarget
            ? `Cancel booking ${cancelTarget.bookingReference} for ${cancelTarget.user.email} (${cancelTarget.quantity} ticket(s)) and restore seats?`
            : ''
        }
        confirmLabel="Cancel Booking"
        isProcessing={isCancelling}
        onConfirm={() => void handleAdminCancel()}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
