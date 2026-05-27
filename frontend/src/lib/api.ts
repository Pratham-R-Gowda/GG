import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true, // send httpOnly cookies (refresh token)
});

// Request interceptor — attach access token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Track whether a refresh is in progress to avoid loops
let isRefreshing = false;
let failedQueue: Array<{ resolve: (v: unknown) => void; reject: (e: unknown) => void }> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
}

// Response interceptor — handle errors and token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (!error.response) {
      toast.error('Network error. Please check your connection.');
      return Promise.reject(error);
    }

    const { status, data } = error.response as { status: number; data: any };

    // Attempt token refresh on 401 (once)
    if (status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshResponse = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const newToken = refreshResponse.data.token;
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth_token', newToken);
        }
        api.defaults.headers.common.Authorization = `Bearer ${newToken}`;
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    switch (status) {
      case 400:
        if (data?.details && Array.isArray(data.details)) {
          const firstError = data.details[0];
          toast.error(firstError.msg || firstError.message || 'Invalid input');
        } else {
          toast.error(data?.error || 'Invalid request');
        }
        break;
      case 401:
        toast.error('Your session has expired. Please log in again.');
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
        break;
      case 403:
        toast.error("You don't have permission to perform this action.");
        if (typeof window !== 'undefined' && window.location.pathname !== '/unauthorized') {
          window.location.href = '/unauthorized';
        }
        break;
      case 404:
        toast.error(data?.error || 'Resource not found');
        break;
      case 429:
        toast.error('Too many requests. Please wait a moment and try again.');
        break;
      case 500:
      case 502:
      case 503:
      case 504:
        toast.error('Server error. Please try again later.');
        break;
      default:
        toast.error(data?.error || 'An unexpected error occurred');
    }

    return Promise.reject(error);
  }
);

export default api;
