
import { api } from '../lib/api';
import type {
  AuthResponse,
  LoginRequest,
} from '../types/auth';

export type { AuthResponse } from '../types/auth';

export const authService = {
  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/login', data);

    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('VOHUP_token', response.data.token);
      localStorage.setItem('VOHUP_user', JSON.stringify(response.data));
    }

    return response.data;
  },

  async register(
    name: string,
    email: string,
    password: string
  ): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/register', {
      name,
      email,
      password,
    });

    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('VOHUP_token', response.data.token);
      localStorage.setItem('VOHUP_user', JSON.stringify(response.data));
    }

    return response.data;
  },

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('VOHUP_token');
    localStorage.removeItem('VOHUP_user');
  },

  getCurrentUser(): AuthResponse | null {
    const user = localStorage.getItem('VOHUP_user');

    return user ? JSON.parse(user) : null;
  },
};
