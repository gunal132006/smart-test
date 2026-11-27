// API Bridge between React Frontend and Spring Boot Backend
// Web Dashboard -> Application Layer (Spring Boot REST) -> Relational DB (PostgreSQL / H2)

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1').replace(/\/+$/, '');
export const BACKEND_BASE_URL = rawBaseUrl.endsWith('/api/v1') ? rawBaseUrl : `${rawBaseUrl}/api/v1`;

async function request(path, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${BACKEND_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      let message = `HTTP ${res.status}`;
      try {
        const errBody = await res.json();
        if (errBody?.message) message = errBody.message;
      } catch {
        // ignore JSON parse error on error response
      }
      throw new Error(message);
    }
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth() {
  try {
    const data = await request('/health', { method: 'GET' }, 10000);
    return { connected: true, data };
  } catch (err) {
    return {
      connected: false,
      error: err?.name === 'AbortError'
        ? 'Backend request timed out (server may be waking up)'
        : 'Backend offline (using local storage database)',
    };
  }
}

export async function fetchAllDataFromBackend() {
  try {
    return await request('/sync', { method: 'GET' }, 15000);
  } catch (e) {
    console.debug('Backend not reachable, operating in standalone persistent mode.', e);
    return null;
  }
}

export function apiPost(path, body) {
  return request(path, {
    method: 'POST',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export function apiPut(path, body) {
  return request(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function apiDelete(path) {
  return request(path, { method: 'DELETE' });
}
