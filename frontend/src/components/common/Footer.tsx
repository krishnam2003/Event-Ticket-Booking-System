import { Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-semibold text-slate-800">
          <Ticket className="h-4 w-4 text-indigo-600" />
          <span>EventPulse</span>
        </div>
        <p>Atomic, race-safe ticket reservations powered by PostgreSQL &amp; Prisma.</p>
        <div className="flex items-center gap-5">
          <Link to="/events" className="hover:text-slate-900">
            Events
          </Link>
          <Link to="/bookings" className="hover:text-slate-900">
            My Bookings
          </Link>
        </div>
      </div>
    </footer>
  );
}
