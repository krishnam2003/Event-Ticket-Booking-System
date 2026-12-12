import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, MapPin, ShieldCheck, Users } from 'lucide-react';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import { EventItem } from '../types';
import { DEFAULT_EVENT_IMAGE, formatCurrency, formatEventDate } from '../utils/formatters';

interface BookingFormValues {
  quantity: number;
}

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    defaultValues: { quantity: 1 },
  });

  const selectedQuantity = Number(watch('quantity') || 1);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await eventService.getById(id);
      setEvent(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load event details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  const onSubmit = async (values: BookingFormValues) => {
    if (!event) return;
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setBookingError(null);
    try {
      const booking = await bookingService.create(event.id, Number(values.quantity));
      showToast(
        `Confirmed ${booking.quantity} ticket(s)! Ref: ${booking.bookingReference}`,
        'success',
      );
      navigate(`/bookings/${booking.id}/confirmation`);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not complete your booking.');
      setBookingError(msg);
      showToast(msg, 'error');
      void loadEvent();
    }
  };

  if (loading) return <LoadingSpinner fullPage label="Loading event details..." />;

  if (error || !event) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <ErrorAlert message={error || 'Event not found'} onRetry={() => void loadEvent()} />
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const isBookable =
    event.status === 'ACTIVE' &&
    event.availableSeats > 0 &&
    new Date(event.eventDate).getTime() > Date.now();
  const availabilityPercent = Math.round((event.availableSeats / event.totalSeats) * 100);
  const estimatedTotal =
    Number.isFinite(selectedQuantity) && selectedQuantity > 0
      ? selectedQuantity * event.ticketPrice
      : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <img
              src={event.imageUrl || DEFAULT_EVENT_IMAGE}
              alt={event.title}
              className="h-72 w-full object-cover sm:h-96"
            />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {event.category}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    event.status === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {event.status}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
                {event.title}
              </h1>

              <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Date &amp; Time
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {formatEventDate(event.eventDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Location
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {event.venue}, {event.city}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="text-lg font-bold text-slate-900">About This Event</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {event.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-500">Ticket Price</span>
              <span className="text-3xl font-extrabold text-slate-900">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Users className="h-4 w-4 text-indigo-600" />
                  Seat Availability
                </span>
                <span className="font-bold text-slate-900">
                  {event.availableSeats} / {event.totalSeats}
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all ${
                    event.availableSeats === 0
                      ? 'bg-rose-500'
                      : availabilityPercent <= 20
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${availabilityPercent}%` }}
                />
              </div>
            </div>

            {bookingError && (
              <div className="mt-4">
                <ErrorAlert message={bookingError} />
              </div>
            )}

            {!isBookable ? (
              <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-sm font-semibold text-rose-800">
                {event.status !== 'ACTIVE'
                  ? 'This event is no longer active.'
                  : event.availableSeats === 0
                    ? 'Sold Out — No seats remaining.'
                    : 'This event has already taken place.'}
              </div>
            ) : !isAuthenticated ? (
              <div className="mt-6 space-y-3">
                <p className="text-sm text-slate-600">
                  Sign in to reserve your seats and receive an instant booking confirmation.
                </p>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="block w-full rounded-xl bg-indigo-600 py-3 text-center text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Sign In to Book Tickets
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="quantity" className="block text-sm font-semibold text-slate-700">
                    Number of Tickets
                  </label>
                  <input
                    id="quantity"
                    type="number"
                    min={1}
                    max={event.availableSeats}
                    {...register('quantity', {
                      required: 'Please enter ticket quantity',
                      valueAsNumber: true,
                      min: { value: 1, message: 'Minimum 1 ticket required' },
                      max: {
                        value: event.availableSeats,
                        message: `Only ${event.availableSeats} seat(s) available`,
                      },
                      validate: (val) => Number.isInteger(val) || 'Quantity must be a whole number',
                    })}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {errors.quantity && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {errors.quantity.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
                  <span className="font-medium text-slate-600">Total Amount</span>
                  <span className="text-xl font-bold text-slate-900">
                    {formatCurrency(estimatedTotal)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-60"
                >
                  {isSubmitting ? 'Reserving Seats...' : 'Book Tickets Now'}
                </button>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Atomic reservation — server verifies seat count &amp; price.</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>Free cancellation available from My Bookings.</span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
