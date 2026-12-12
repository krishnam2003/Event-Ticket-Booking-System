import {
  ApiSuccessResponse,
  EventFilters,
  EventItem,
  EventPayload,
  PaginationMeta,
} from '../types';
import { apiClient } from './apiClient';

export interface PaginatedEvents {
  events: EventItem[];
  meta: PaginationMeta;
}

export const eventService = {
  async list(filters: EventFilters = {}): Promise<PaginatedEvents> {
    const params: Record<string, string | number> = {};
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;
    if (filters.search?.trim()) params.search = filters.search.trim();
    if (filters.category?.trim()) params.category = filters.category.trim();
    if (filters.city?.trim()) params.city = filters.city.trim();
    if (filters.status) params.status = filters.status;
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;

    const res = await apiClient.get<ApiSuccessResponse<EventItem[]>>('/events', { params });
    return {
      events: res.data.data,
      meta: res.data.meta ?? {
        page: 1,
        limit: res.data.data.length || 12,
        total: res.data.data.length,
        totalPages: 1,
      },
    };
  },

  async getById(id: string): Promise<EventItem> {
    const res = await apiClient.get<ApiSuccessResponse<EventItem>>(`/events/${id}`);
    return res.data.data;
  },

  async create(payload: EventPayload): Promise<EventItem> {
    const res = await apiClient.post<ApiSuccessResponse<EventItem>>('/events', payload);
    return res.data.data;
  },

  async update(id: string, payload: Partial<EventPayload>): Promise<EventItem> {
    const res = await apiClient.put<ApiSuccessResponse<EventItem>>(`/events/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/events/${id}`);
  },
};
