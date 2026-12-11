import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  window.sessionStorage.clear();
});

describe('API seam', () => {
  it('exports the live client', async () => {
    const { api } = await import('../../src/api/index.js');
    expect(api).toBeDefined();
    expect(api.getHealth).toBeTypeOf('function');
    expect(api.listAgents).toBeTypeOf('function');
  });
});

describe('live API client', () => {
  it('uses the same-origin API paths in production when no separate API origin is configured', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ access_token: 'same-origin-token', user: { id: 'u3' } }), { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    vi.stubEnv('PROD', true);
    vi.stubEnv('VITE_API_BASE_URL', '');
    const { liveClient } = await import('../../src/api/liveClient.js');

    await liveClient.createAccount({ name: 'Reporter', email: 'reporter@example.com', password: 'password' });

    expect(fetch).toHaveBeenCalledWith('/api/v1/auth/register', expect.objectContaining({ method: 'POST' }));
  });

  it('sends incident filters to the approved API route', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [], total: 0 }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const { liveClient } = await import('../../src/api/liveClient.js');

    await liveClient.listIncidents({ status: 'In review', priority: 'High' });

    expect(fetch).toHaveBeenCalledWith('/api/v1/incidents?status=In+review&priority=High', expect.objectContaining({ headers: expect.any(Headers) }));
  });

  it('uses the approved login and AI agent routes', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ user: { id: 'u1' }, session: { accessToken: 'demo-token' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ agents: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const { liveClient } = await import('../../src/api/liveClient.js');

    await liveClient.login({ email: 'operator@example.com', password: 'password' });
    await liveClient.listAgents();

    expect(fetch.mock.calls[0][0]).toBe('/api/v1/auth/login');
    expect(fetch.mock.calls[1][0]).toBe('/api/v1/ai/agents');
    expect(fetch.mock.calls[1][1].headers.get('Authorization')).toBe('Bearer demo-token');
  });

  it('stores the registration token and sends it to the current-user route', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'registered-token', user: { id: 'u2' } }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'u2' }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const { liveClient } = await import('../../src/api/liveClient.js');

    await liveClient.createAccount({ name: 'Reporter', email: 'reporter@example.com', password: 'password' });
    await liveClient.getCurrentUser();

    expect(fetch.mock.calls[1][0]).toBe('/api/v1/auth/me');
    expect(fetch.mock.calls[1][1].headers.get('Authorization')).toBe('Bearer registered-token');
  });

  it('does not expose routes missing from the approved contract', async () => {
    const { liveClient } = await import('../../src/api/liveClient.js');

    expect(liveClient.getBriefings).toBeUndefined();
    expect(liveClient.listReferenceData).toBeUndefined();
    expect(liveClient.listCitizenReports).toBeUndefined();
  });
});