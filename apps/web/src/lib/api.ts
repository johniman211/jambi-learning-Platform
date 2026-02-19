const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

interface RequestOptions extends RequestInit {
  json?: unknown;
}

/** Lightweight fetch wrapper for API calls */
async function request<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { json, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string>),
  };

  // If sending JSON body
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  // Attach auth token if available
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('jlp_access_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...rest,
    headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });

  // Handle 401 — try refresh
  if (res.status === 401 && typeof window !== 'undefined') {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      // Retry original request with new token
      const newToken = localStorage.getItem('jlp_access_token');
      headers['Authorization'] = `Bearer ${newToken}`;
      const retryRes = await fetch(`${API_BASE}${endpoint}`, {
        ...rest,
        headers,
        body: json !== undefined ? JSON.stringify(json) : rest.body,
      });
      if (!retryRes.ok) {
        const err = await retryRes.json().catch(() => ({}));
        throw new ApiError(retryRes.status, err.message || 'Request failed');
      }
      return retryRes.json() as Promise<T>;
    }
    // Refresh failed — clear tokens and redirect
    clearTokens();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
    throw new ApiError(401, 'Session expired');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new ApiError(res.status, err.message || 'Request failed');
  }

  // Handle empty responses (204, etc.)
  const text = await res.text();
  return text ? JSON.parse(text) : ({} as T);
}

/** Try to refresh the access token */
async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem('jlp_refresh_token');
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) return false;

    const data = await res.json();
    localStorage.setItem('jlp_access_token', data.accessToken);
    localStorage.setItem('jlp_refresh_token', data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

/** Store tokens in localStorage */
export function storeTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem('jlp_access_token', accessToken);
  localStorage.setItem('jlp_refresh_token', refreshToken);
}

/** Clear tokens from localStorage */
export function clearTokens() {
  localStorage.removeItem('jlp_access_token');
  localStorage.removeItem('jlp_refresh_token');
}

/** Check if tokens exist */
export function hasTokens(): boolean {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('jlp_access_token');
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** API methods */
export const api = {
  get: <T = unknown>(endpoint: string) =>
    request<T>(endpoint, { method: 'GET' }),

  post: <T = unknown>(endpoint: string, json?: unknown) =>
    request<T>(endpoint, { method: 'POST', json }),

  put: <T = unknown>(endpoint: string, json?: unknown) =>
    request<T>(endpoint, { method: 'PUT', json }),

  patch: <T = unknown>(endpoint: string, json?: unknown) =>
    request<T>(endpoint, { method: 'PATCH', json }),

  delete: <T = unknown>(endpoint: string) =>
    request<T>(endpoint, { method: 'DELETE' }),
};
