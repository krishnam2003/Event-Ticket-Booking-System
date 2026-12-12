import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EventCard } from '../components/common/EventCard';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { extractErrorMessage } from '../services/apiClient';
import { eventService } from '../services/eventService';
import { EventItem, PaginationMeta } from '../types';

const CATEGORIES = ['All', 'Technology', 'Music', 'Design', 'Sports', 'Food & Drink', 'Comedy'];

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? 'All');
  const [sortBy, setSortBy] = useState<'eventDate' | 'ticketPrice' | 'availableSeats'>(
    (searchParams.get('sortBy') as 'eventDate' | 'ticketPrice' | 'availableSeats') || 'eventDate',
  );
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(
    (searchParams.get('sortOrder') as 'asc' | 'desc') || 'asc',
  );
  const [page, setPage] = useState<number>(Number(searchParams.get('page') || 1));

  const [events, setEvents] = useState<EventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await eventService.list({
        page,
        limit: 9,
        search: searchParams.get('search') ?? undefined,
        category: category !== 'All' ? category : undefined,
        status: 'ACTIVE',
        sortBy,
        sortOrder,
      });
      setEvents(result.events);
      setMeta(result.meta);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  }, [category, page, searchParams, sortBy, sortOrder]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) {
      next.set('search', searchInput.trim());
    } else {
      next.delete('search');
    }
    next.set('page', '1');
    setPage(1);
    setSearchParams(next);
  };

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (nextCategory === 'All') {
      next.delete('category');
    } else {
      next.set('category', nextCategory);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setCategory('All');
    setSortBy('eventDate');
    setSortOrder('asc');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Explore Events</h1>
        <p className="text-sm text-slate-600">
          Search across upcoming conferences, concerts, sports, and community experiences.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by event title, venue, or city..."
              aria-label="Search events"
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-500" />
              <select
                aria-label="Sort events by"
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [nextSortBy, nextSortOrder] = e.target.value.split(':') as [
                    'eventDate' | 'ticketPrice' | 'availableSeats',
                    'asc' | 'desc',
                  ];
                  setSortBy(nextSortBy);
                  setSortOrder(nextSortOrder);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="eventDate:asc">Date: Soonest First</option>
                <option value="eventDate:desc">Date: Latest First</option>
                <option value="ticketPrice:asc">Price: Low to High</option>
                <option value="ticketPrice:desc">Price: High to Low</option>
                <option value="availableSeats:desc">Availability: Most Seats</option>
              </select>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Search
            </button>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = category.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Searching events..." />
        ) : error ? (
          <ErrorAlert message={error} onRetry={() => void fetchEvents()} />
        ) : events.length === 0 ? (
          <EmptyState
            title="No matching events found"
            description="Try adjusting your search query or clearing active category filters."
            action={
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-600">
              Showing <span className="font-semibold text-slate-900">{events.length}</span> of{' '}
              <span className="font-semibold text-slate-900">{meta.total}</span> active events
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {meta.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <span className="text-sm font-medium text-slate-700">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
