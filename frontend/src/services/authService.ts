import { ApiSuccessResponse, User } from '../types';
import { apiClient } from './apiClient';

export interface AuthPayload {
  user: User;
  token: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthPayload> {
    const res = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/register', payload);
    return res.data.data;
  },

  async login(payload: LoginPayload): Promise<AuthPayload> {
    const res = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/login', payload);
    return res.data.data;
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get<ApiSuccessResponse<{ user: User }>>('/auth/me');
    return res.data.data.user;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },
};
