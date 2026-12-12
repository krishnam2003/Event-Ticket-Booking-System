import { ApiSuccessResponse, BookingFilters, BookingItem, PaginationMeta } from '../types';
import { apiClient } from './apiClient';

export interface PaginatedBookings {
  bookings: BookingItem[];
  meta: PaginationMeta;
}

export const bookingService = {
  async create(eventId: string, quantity: number): Promise<BookingItem> {
    const res = await apiClient.post<ApiSuccessResponse<BookingItem>>('/bookings', {
      eventId,
      quantity,
    });
    return res.data.data;
  },

  async list(filters: BookingFilters = {}): Promise<PaginatedBookings> {
    const params: Record<string, string | number> = {};
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;
    if (filters.status) params.status = filters.status;
    if (filters.eventId) params.eventId = filters.eventId;
    if (filters.userId) params.userId = filters.userId;

    const res = await apiClient.get<ApiSuccessResponse<BookingItem[]>>('/bookings', { params });
    return {
      bookings: res.data.data,
      meta: res.data.meta ?? {
        page: 1,
        limit: res.data.data.length || 20,
        total: res.data.data.length,
        totalPages: 1,
      },
    };
  },

  async getById(id: string): Promise<BookingItem> {
    const res = await apiClient.get<ApiSuccessResponse<BookingItem>>(`/bookings/${id}`);
    return res.data.data;
  },

  async cancel(id: string): Promise<BookingItem> {
    const res = await apiClient.patch<ApiSuccessResponse<BookingItem>>(`/bookings/${id}/cancel`);
    return res.data.data;
  },
};
