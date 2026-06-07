// YASS-SHOP API Client
// Communicates with the Node.js backend server

const BASE = window.location.origin + '/api';

let isOnline = true;

export function getIsOnline() {
  return isOnline;
}

async function request<T = any>(method: string, path: string, body?: any): Promise<T> {
  const opts: RequestInit = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE}${path}`, opts);
  if (!res.ok) throw new Error(`API ${res.status}`);
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('API returned non-JSON response');
  }
  return res.json();
}

export const api = {
  // Get all data at once (fast initial load)
  sync: () => request<Record<string, any[]>>('GET', '/sync'),

  // Push entire state to server (for seeding / full sync)
  pushAll: (data: Record<string, any[]>) => request('POST', '/sync', data),

  // Individual resource CRUD
  get: <T = any>(resource: string) => request<T[]>('GET', `/${resource}`),
  getById: <T = any>(resource: string, id: string) => request<T>('GET', `/${resource}/${id}`),
  post: <T = any>(resource: string, data: any) => request<T>('POST', `/${resource}`, data),
  put: <T = any>(resource: string, id: string, data: any) => request<T>('PUT', `/${resource}/${id}`, data),
  del: (resource: string, id: string) => request('DELETE', `/${resource}/${id}`),

  // Check if server is reachable
  health: async (): Promise<boolean> => {
    try {
      await request('GET', '/health');
      isOnline = true;
      return true;
    } catch (e) {
      isOnline = false;
      return false;
    }
  },
};
