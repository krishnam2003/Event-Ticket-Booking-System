import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EventForm } from '../../components/admin/EventForm';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';
import { eventService } from '../../services/eventService';
import { EventItem, EventPayload } from '../../types';
import { toDatetimeLocalValue } from '../../utils/formatters';

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await eventService.getById(id);
      setEvent(data);
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Failed to load event.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  const handleUpdate = async (payload: EventPayload) => {
    if (!id) return;
    setSaveError(null);
    try {
      const updated = await eventService.update(id, payload);
      showToast(`Updated "${updated.title}".`, 'success');
      navigate('/admin/events');
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'Failed to update event.'));
    }
  };

  if (loading) return <LoadingSpinner fullPage label="Loading event editor..." />;

  if (loadError || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <ErrorAlert message={loadError || 'Event not found'} onRetry={() => void loadEvent()} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Edit Event</h1>
      <p className="mt-1 text-sm text-slate-600">
        Updating capacity automatically preserves existing booked seat counts.
      </p>

      {saveError && (
        <div className="mt-6">
          <ErrorAlert message={saveError} />
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <EventForm
          isEdit
          submitLabel="Save Changes"
          defaultValues={{
            title: event.title,
            description: event.description,
            category: event.category,
            venue: event.venue,
            city: event.city,
            eventDate: toDatetimeLocalValue(event.eventDate),
            totalSeats: event.totalSeats,
            ticketPrice: event.ticketPrice,
            imageUrl: event.imageUrl ?? '',
            status: event.status,
          }}
          onSubmit={handleUpdate}
          onCancel={() => navigate('/admin/events')}
        />
      </div>
    </div>
  );
}
