import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Thay đổi IP này thành IP máy tính của bạn
const API_URL = 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export interface User {
  _id: string;
  username: string;
  email: string;
  image?: string;
}

export interface LoginData {
  username: string;
  password: string;
}

export interface UsersResponse {
  data: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetUsersParams {
  page?: number;
  limit?: number;
  keyword?: string;
}

export const userAPI = {
  login: async (data: LoginData) => {
    try {
      const response = await api.post('/users/login', data);
      if (response.data.token) {
        await SecureStore.setItemAsync('token', response.data.token);
        await SecureStore.setItemAsync('user', JSON.stringify(response.data.user));
      }
      return response.data;
    } catch (error: any) {
      console.error('Login error:', error.response?.data || error.message);
      throw error;
    }
  },

  logout: async () => {
    try {
      await SecureStore.deleteItemAsync('token');
      await SecureStore.deleteItemAsync('user');
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  register: async (data: FormData) => {
    try {
      const response = await api.post('/users/register', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      console.error('Register error:', error.response?.data || error.message);
      throw error;
    }
  },

  getAllUsers: async (params?: GetUsersParams): Promise<UsersResponse> => {
    try {
      const response = await api.get('/users', { params });
      return response.data;
    } catch (error: any) {
      console.error('Get all users error:', error.response?.data || error.message);
      throw error;
    }
  },

  updateUser: async (id: string, data: FormData) => {
    try {
      const response = await api.put(`/users/${id}`, data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      console.error('Update user error:', error.response?.data || error.message);
      throw error;
    }
  },

  deleteUser: async (id: string) => {
    try {
      const response = await api.delete(`/users/${id}`);
      return response.data;
    } catch (error: any) {
      console.error('Delete user error:', error.response?.data || error.message);
      throw error;
    }
  },

  getCurrentUser: async (): Promise<User | null> => {
    try {
      const userStr = await SecureStore.getItemAsync('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  },
};

export default api;
