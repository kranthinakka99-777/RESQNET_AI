const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
let sessionToken = window.sessionStorage.getItem('resqnetAccessToken');

function ensureProductionApiConfigured() {
  if (import.meta.env.PROD && !apiBaseUrl) {
    throw new Error('The production API URL is not configured. Set VITE_API_BASE_URL in Vercel to your deployed FastAPI origin, then redeploy.');
  }
}

function saveSessionToken(token) {
  sessionToken = typeof token === 'string' && token ? token : null;
  if (sessionToken) window.sessionStorage.setItem('resqnetAccessToken', sessionToken);
  else window.sessionStorage.removeItem('resqnetAccessToken');
}

async function request(path, options = {}) {
  ensureProductionApiConfigured();
  const headers = new Headers(options.headers);
  if (sessionToken && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${sessionToken}`);
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 204) return undefined;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload && typeof payload === 'object'
      ? payload.error?.message || payload.detail || payload.message
      : null;
    if (response.status === 404 && import.meta.env.PROD && (!message || message === 'Not Found')) {
      throw new Error(`The production host could not find ${path}. Set VITE_API_BASE_URL in Vercel to the deployed FastAPI origin, not the frontend URL, then redeploy.`);
    }
    throw new Error(message || `Request failed (${response.status} ${response.statusText}).`);
  }
  return payload;
}

/** @type {import('./types').ApiClient} */
export const liveClient = {
  getHealth: () => request('/api/health'),
  listIncidents: (filters = {}) => {
    const query = new URLSearchParams();
    if (filters.status) query.set('status', filters.status);
    if (filters.priority) query.set('priority', filters.priority);
    const suffix = query.size ? `?${query}` : '';
    return request(`/api/v1/incidents${suffix}`);
  },
  createIncident: (input) => request('/api/v1/incidents', { method: 'POST', body: input }),
  updateIncident: (incidentId, input) => request(`/api/v1/incidents/${encodeURIComponent(incidentId)}`, { method: 'PATCH', body: input }),
  listResources: () => request('/api/v1/resources'),
  updateResource: (unitId, input) => request(`/api/v1/resources/${encodeURIComponent(unitId)}`, { method: 'PATCH', body: input }),
  getRouteRecommendations: (incidentId) => {
    const query = incidentId ? `?incidentId=${encodeURIComponent(incidentId)}` : '';
    return request(`/api/v1/routes/recommendations${query}`);
  },
  listAgents: () => request('/api/v1/ai/agents'),
  runAgent: (agentId, input) => request(`/api/v1/ai/agents/${encodeURIComponent(agentId)}/run`, { method: 'POST', body: input }),
  getAnalyticsSummary: (from, to) => {
    const query = new URLSearchParams();
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    const suffix = query.size ? `?${query}` : '';
    return request(`/api/v1/analytics/summary${suffix}`);
  },
  getCurrentUser: async () => {
    const response = await request('/api/v1/auth/me', { headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {} });
    return response.user ?? response;
  },
  login: async (credentials) => {
    const response = await request('/api/v1/auth/login', { method: 'POST', body: credentials });
    saveSessionToken(response.access_token || response.session?.accessToken || response.session);
    return response.user;
  },
  logout: async () => { saveSessionToken(null); },
  createAccount: async (input) => {
    const response = await request('/api/v1/auth/register', { method: 'POST', body: input });
    saveSessionToken(response.access_token || response.session?.accessToken || response.session);
    return response.user ?? response;
  },
};