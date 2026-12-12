import { useForm } from 'react-hook-form';
import { EventPayload, EventStatus } from '../../types';

export interface EventFormValues {
  title: string;
  description: string;
  category: string;
  venue: string;
  city: string;
  eventDate: string;
  totalSeats: number;
  ticketPrice: number;
  imageUrl: string;
  status: EventStatus;
}

interface EventFormProps {
  defaultValues?: Partial<EventFormValues>;
  submitLabel: string;
  isEdit?: boolean;
  onSubmit: (payload: EventPayload) => Promise<void>;
  onCancel: () => void;
}

const CATEGORY_OPTIONS = ['Technology', 'Music', 'Design', 'Sports', 'Food & Drink', 'Comedy'];

export function EventForm({
  defaultValues,
  submitLabel,
  isEdit = false,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    defaultValues: {
      title: '',
      description: '',
      category: 'Technology',
      venue: '',
      city: '',
      eventDate: '',
      totalSeats: 100,
      ticketPrice: 49.99,
      imageUrl: '',
      status: 'ACTIVE',
      ...defaultValues,
    },
  });

  const handleFormSubmit = async (values: EventFormValues) => {
    await onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      venue: values.venue.trim(),
      city: values.city.trim(),
      eventDate: new Date(values.eventDate).toISOString(),
      totalSeats: Number(values.totalSeats),
      ticketPrice: Number(values.ticketPrice),
      imageUrl: values.imageUrl.trim() ? values.imageUrl.trim() : null,
      status: values.status,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5" noValidate>
      <div>
        <label htmlFor="title" className="block text-sm font-semibold text-slate-700">
          Event Title
        </label>
        <input
          id="title"
          type="text"
          {...register('title', {
            required: 'Event title is required',
            minLength: { value: 3, message: 'Title must be at least 3 characters' },
          })}
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        {errors.title && (
          <p className="mt-1 text-xs font-medium text-rose-600">{errors.title.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-semibold text-slate-700">
          Description
        </label>
        <textarea
          id="description"
          rows={4}
          {...register('description', {
            required: 'Description is required',
            minLength: { value: 10, message: 'Description must be at least 10 characters' },
          })}
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        {errors.description && (
          <p className="mt-1 text-xs font-medium text-rose-600">{errors.description.message}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="block text-sm font-semibold text-slate-700">
            Category
          </label>
          <select
            id="category"
            {...register('category', { required: 'Category is required' })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="eventDate" className="block text-sm font-semibold text-slate-700">
            Event Date &amp; Time
          </label>
          <input
            id="eventDate"
            type="datetime-local"
            {...register('eventDate', {
              required: 'Event date is required',
              validate: (val) => {
                if (isEdit) return true;
                return new Date(val).getTime() > Date.now() || 'Event date must be in the future';
              },
            })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          {errors.eventDate && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.eventDate.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="venue" className="block text-sm font-semibold text-slate-700">
            Venue
          </label>
          <input
            id="venue"
            type="text"
            {...register('venue', { required: 'Venue is required' })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          {errors.venue && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.venue.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="city" className="block text-sm font-semibold text-slate-700">
            City
          </label>
          <input
            id="city"
            type="text"
            {...register('city', { required: 'City is required' })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          {errors.city && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.city.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="totalSeats" className="block text-sm font-semibold text-slate-700">
            Total Seats
          </label>
          <input
            id="totalSeats"
            type="number"
            min={1}
            {...register('totalSeats', {
              required: 'Total seats is required',
              valueAsNumber: true,
              min: { value: 1, message: 'Must have at least 1 seat' },
            })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          {errors.totalSeats && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.totalSeats.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="ticketPrice" className="block text-sm font-semibold text-slate-700">
            Ticket Price (USD)
          </label>
          <input
            id="ticketPrice"
            type="number"
            step="0.01"
            min={0}
            {...register('ticketPrice', {
              required: 'Ticket price is required',
              valueAsNumber: true,
              min: { value: 0, message: 'Price cannot be negative' },
            })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          {errors.ticketPrice && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.ticketPrice.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-semibold text-slate-700">
            Status
          </label>
          <select
            id="status"
            {...register('status')}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="ACTIVE">ACTIVE</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="imageUrl" className="block text-sm font-semibold text-slate-700">
          Cover Image URL (optional)
        </label>
        <input
          id="imageUrl"
          type="url"
          placeholder="https://images.unsplash.com/..."
          {...register('imageUrl', {
            validate: (val) => {
              if (!val.trim()) return true;
              try {
                new URL(val);
                return true;
              } catch {
                return 'Please provide a valid URL';
              }
            },
          })}
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
        />
        {errors.imageUrl && (
          <p className="mt-1 text-xs font-medium text-rose-600">{errors.imageUrl.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
