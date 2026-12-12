export type UserRole = 'USER' | 'ADMIN';
export type EventStatus = 'ACTIVE' | 'CANCELLED' | 'COMPLETED';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: string;
  venue: string;
  city: string;
  eventDate: string;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: number;
  imageUrl: string | null;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  quantity: number;
  totalAmount: number;
  status: BookingStatus;
  bookingReference: string;
  createdAt: string;
  updatedAt: string;
  event: {
    id: string;
    title: string;
    venue: string;
    city: string;
    eventDate: string;
    ticketPrice: number;
    status: EventStatus;
  };
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  code: string;
  message: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface EventFilters {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  city?: string;
  status?: EventStatus;
  sortBy?: 'eventDate' | 'ticketPrice' | 'createdAt' | 'availableSeats';
  sortOrder?: 'asc' | 'desc';
}

export interface EventPayload {
  title: string;
  description: string;
  category: string;
  venue: string;
  city: string;
  eventDate: string;
  totalSeats: number;
  ticketPrice: number;
  imageUrl?: string | null;
  status?: EventStatus;
}

export interface BookingFilters {
  page?: number;
  limit?: number;
  status?: BookingStatus;
  eventId?: string;
  userId?: string;
}
