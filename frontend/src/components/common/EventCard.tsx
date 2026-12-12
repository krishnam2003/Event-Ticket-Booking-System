import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventItem } from '../../types';
import { DEFAULT_EVENT_IMAGE, formatCurrency, formatEventDate } from '../../utils/formatters';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const isSoldOut = event.availableSeats === 0;
  const isCancelled = event.status === 'CANCELLED';
  const isLowSeats = event.availableSeats > 0 && event.availableSeats / event.totalSeats <= 0.2;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative h-48 overflow-hidden bg-slate-200">
        <img
          src={event.imageUrl || DEFAULT_EVENT_IMAGE}
          alt={event.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {event.category}
          </span>
        </div>
        <div className="absolute right-3 top-3">
          {isCancelled ? (
            <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
              Cancelled
            </span>
          ) : isSoldOut ? (
            <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
              Sold Out
            </span>
          ) : isLowSeats ? (
            <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white">
              {event.availableSeats} left
            </span>
          ) : (
            <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
              {event.availableSeats} seats
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-lg font-bold text-slate-900 group-hover:text-indigo-600">
          <Link to={`/events/${event.id}`}>{event.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-slate-600">{event.description}</p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>{formatEventDate(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <span className="block text-xs text-slate-500">From</span>
            <span className="text-lg font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <Ticket className="h-4 w-4" />
            View Tickets
          </Link>
        </div>
      </div>
    </article>
  );
}
