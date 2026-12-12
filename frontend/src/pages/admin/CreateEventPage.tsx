import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EventForm } from '../../components/admin/EventForm';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';
import { eventService } from '../../services/eventService';
import { EventPayload } from '../../types';

export function CreateEventPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (payload: EventPayload) => {
    setError(null);
    try {
      const created = await eventService.create(payload);
      showToast(`Event "${created.title}" published!`, 'success');
      navigate('/admin/events');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create event.'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Create New Event</h1>
      <p className="mt-1 text-sm text-slate-600">
        Publish a live event with capacity limits and ticket pricing.
      </p>

      {error && (
        <div className="mt-6">
          <ErrorAlert message={error} />
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <EventForm
          submitLabel="Publish Event"
          onSubmit={handleCreate}
          onCancel={() => navigate('/admin/events')}
        />
      </div>
    </div>
  );
}
