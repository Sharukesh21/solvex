import { useAuthStore } from '@/store/authStore';

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || '';
export const API_BASE_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;
export const SERVER_ORIGIN = rawApiUrl.replace(/\/api\/?$/, '');

export function getWsUrl(path: string): string {
  const base =
    SERVER_ORIGIN ||
    (typeof window !== 'undefined'
      ? `${window.location.protocol}//${window.location.host}`
      : 'http://localhost:8000');
  const wsBase = base.replace(/^http/, 'ws').replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${wsBase}${cleanPath}`;
}

class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
    this.name = 'ApiError';
  }
}

async function handleResponse(response: Response) {
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message = data?.detail || data?.message || response.statusText;
    
    // Auto logout on 401
    if (response.status === 401) {
      useAuthStore.getState().logout();
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
         window.location.href = '/login';
      }
    }
    
    throw new ApiError(response.status, message, data);
  }

  return data;
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export async function fetchClient(
  endpoint: string,
  { method = 'GET', body, headers, ...customConfig }: RequestInit = {}
) {
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const upperMethod = method.toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(upperMethod)) {
    const csrfToken = getCookie('csrf_token');
    if (csrfToken) {
      defaultHeaders['X-CSRF-Token'] = csrfToken;
    }
  }

  const config: RequestInit = {
    method,
    headers: {
      ...defaultHeaders,
      ...headers,
    },
    credentials: 'include',
    ...customConfig,
  };

  if (body && typeof body === 'object' && !(body instanceof FormData) && !(body instanceof URLSearchParams)) {
    config.body = JSON.stringify(body);
  } else if (body) {
    config.body = body as BodyInit;
    // Let browser set content-type for FormData
    if (body instanceof FormData) {
       delete (config.headers as Record<string, string>)['Content-Type'];
    }
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    return await handleResponse(response);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new Error(error instanceof Error ? error.message : 'Network error');
  }
}

export const api = {
  get: <T = unknown>(endpoint: string, config?: RequestInit): Promise<T> => fetchClient(endpoint, { ...config, method: 'GET' }),
  post: <T = unknown>(endpoint: string, body?: unknown, config?: RequestInit): Promise<T> => fetchClient(endpoint, { ...config, method: 'POST', body: body as BodyInit | undefined }),
  put: <T = unknown>(endpoint: string, body?: unknown, config?: RequestInit): Promise<T> => fetchClient(endpoint, { ...config, method: 'PUT', body: body as BodyInit | undefined }),
  patch: <T = unknown>(endpoint: string, body?: unknown, config?: RequestInit): Promise<T> => fetchClient(endpoint, { ...config, method: 'PATCH', body: body as BodyInit | undefined }),
  delete: <T = unknown>(endpoint: string, config?: RequestInit): Promise<T> => fetchClient(endpoint, { ...config, method: 'DELETE' }),
};
