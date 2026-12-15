async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `请求失败 (${res.status})`);
    err.status = res.status;
    err.code = data.code || '';
    throw err;
  }
  return data;
}

export const api = {
  getMeta: () => request('/api/meta'),
  getItems: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        qs.set(k, String(v));
      }
    });
    const qStr = qs.toString();
    return request(`/api/items${qStr ? `?${qStr}` : ''}`);
  },
  updateItem: (id, payload) =>
    request(`/api/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteItem: (id) =>
    request(`/api/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  fetchItemFullContent: (id, force = false, lang = 'zh') =>
    request(`/api/items/${encodeURIComponent(id)}/fetch-content`, {
      method: 'POST',
      body: JSON.stringify({ force, lang }),
    }),
  getLeaderboard: () => request('/api/leaderboard'),
  recommendSolution: (config) =>
    request('/api/solutions/recommend', {
      method: 'POST',
      body: JSON.stringify(config),
    }),
  getSolutions: () => request('/api/solutions'),
  deleteSolution: (id) =>
    request(`/api/solutions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  getCollectStatus: () => request('/api/collect/status'),
  triggerAutoCollect: () =>
    request('/api/collect/auto', {
      method: 'POST',
    }),
  getAuthMe: () => request('/api/auth/me'),
  loginOAuthLocal: (payload) =>
    request('/api/auth/oauth-local', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  saveOAuthConfig: (payload) =>
    request('/api/auth/oauth-config', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  registerEmail: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  loginEmail: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAuthMe: (payload) =>
    request('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request('/api/auth/logout', {
      method: 'POST',
    }),
  getAdminMembers: () => request('/api/admin/members'),
  updateAdminMember: (id, payload) =>
    request(`/api/admin/members/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
