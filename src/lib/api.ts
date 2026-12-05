// Access token is kept strictly in JS memory (never localStorage or sessionStorage).
let memoryAccessToken: string | null = null;
let tokenProvider: (() => Promise<string | null>) | null = null;

export function setMemoryAccessToken(token: string | null): void {
  memoryAccessToken = token;
}

export function setDynamicTokenProvider(fn: (() => Promise<string | null>) | null): void {
  tokenProvider = fn;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function resolveBearerToken(): Promise<string | null> {
  if (memoryAccessToken) return memoryAccessToken;
  if (tokenProvider) {
    try {
      return await tokenProvider();
    } catch {
      return null;
    }
  }
  return null;
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    retryOnUnauthorized?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, retryOnUnauthorized = true } = options;
  const headers: Record<string, string> = {
    'X-Requested-With': 'BoardMate',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token = await resolveBearerToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && retryOnUnauthorized && !path.startsWith('/api/auth/')) {
    const refreshRes = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'BoardMate' },
    });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json()) as { accessToken?: string };
      if (refreshData.accessToken) {
        setMemoryAccessToken(refreshData.accessToken);
      }
      return apiFetch<T>(path, { method, body, retryOnUnauthorized: false });
    }
  }

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      // Non-JSON response
    }
  }

  if (!res.ok) {
    throw new ApiError(
      (typeof json.error === 'string' && json.error) || `Request failed (${res.status})`,
      res.status
    );
  }

  return json as T;
}

export async function downloadIcsFromApi(examId?: string): Promise<string> {
  const token = await resolveBearerToken();
  const headers: Record<string, string> = { 'X-Requested-With': 'BoardMate' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const url = examId
    ? `/api/calendar/export/ics?examId=${encodeURIComponent(examId)}`
    : '/api/calendar/export/ics';
  const res = await fetch(url, { credentials: 'include', headers });
  if (!res.ok) throw new ApiError('Failed to export ICS file.', res.status);
  return res.text();
}
