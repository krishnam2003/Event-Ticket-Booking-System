import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Lock, Sparkles, TicketCheck } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EventCard } from '../components/common/EventCard';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { extractErrorMessage } from '../services/apiClient';
import { eventService } from '../services/eventService';
import { EventItem } from '../types';

const FEATURED_CATEGORIES = ['Technology', 'Music', 'Design', 'Sports', 'Food & Drink'];

export function HomePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeaturedEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await eventService.list({
        status: 'ACTIVE',
        sortBy: 'eventDate',
        sortOrder: 'asc',
        limit: 6,
        page: 1,
      });
      setEvents(result.events);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load upcoming events right now.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeaturedEvents();
  }, []);

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
              <Sparkles className="h-3.5 w-3.5" />
              Live Seat Inventory &amp; Instant Confirmation
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Discover &amp; Book Unforgettable Live Events
            </h1>
            <p className="mt-5 text-lg text-indigo-100/90">
              From global tech summits and symphony nights to championship finals — reserve verified
              seats with real-time availability and instant booking references.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-indigo-400"
              >
                Explore All Events
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                Create Free Account
              </Link>
            </div>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <Lock className="h-6 w-6 text-indigo-300" />
              <h2 className="mt-3 text-base font-semibold">Race-Safe Reservations</h2>
              <p className="mt-1 text-sm text-indigo-100/75">
                Transactional seat locking guarantees your tickets are never double-booked.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <TicketCheck className="h-6 w-6 text-indigo-300" />
              <h2 className="mt-3 text-base font-semibold">Instant Ticket References</h2>
              <p className="mt-1 text-sm text-indigo-100/75">
                Receive verified booking codes immediately with full order history access.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <CalendarCheck className="h-6 w-6 text-indigo-300" />
              <h2 className="mt-3 text-base font-semibold">Flexible Cancellations</h2>
              <p className="mt-1 text-sm text-indigo-100/75">
                Cancel eligible bookings anytime and automatically release seats back to fans.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Browse by Category</h2>
            <p className="mt-1 text-sm text-slate-600">Jump straight into events you love.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {FEATURED_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/events?category=${encodeURIComponent(category)}`}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-12 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Upcoming Events</h2>
            <p className="mt-1 text-sm text-slate-600">Live inventory pulled from our catalog.</p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingSpinner label="Loading featured events..." />
          ) : error ? (
            <ErrorAlert message={error} onRetry={() => void loadFeaturedEvents()} />
          ) : events.length === 0 ? (
            <EmptyState
              title="No upcoming events yet"
              description="Check back soon or ask an administrator to publish new events."
              action={
                <Link
                  to="/events"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Open Events Directory
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
