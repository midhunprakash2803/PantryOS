const TOKEN_KEY = 'pantryos_token';

export const getStoredToken = () => {
    try {
        return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
        return '';
    }
};

export const setStoredToken = (token) => {
    try {
        if (token) localStorage.setItem(TOKEN_KEY, token);
        else localStorage.removeItem(TOKEN_KEY);
    } catch {
        // ignore storage errors
    }
};

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
    onUnauthorized = fn;
};

async function request(url, options = {}) {
    const token = getStoredToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url, {
        ...options,
        headers,
    });

    const payload = await res.json().catch(() => ({}));
    if (res.status === 401 && onUnauthorized && !url.includes('/api/auth/login') && !url.includes('/api/auth/register')) {
        onUnauthorized();
    }
    if (!res.ok) {
        throw new Error(payload.message || `Request failed (${res.status})`);
    }
    return payload;
}

const buildQuery = (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '' && value !== 'All' && value !== false) {
            qs.set(key, String(value));
        }
    });
    const str = qs.toString();
    return str ? `?${str}` : '';
};

export const pantryApi = {
    getHealth: async () => {
        const res = await fetch('/api/health');
        const payload = await res.json().catch(() => ({}));
        return { ok: res.ok, ...payload };
    },
    reconnectDb: () => request('/api/health/reconnect', { method: 'POST' }),

    // Auth
    register: (data) =>
        request('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data) =>
        request('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    getMe: () => request('/api/auth/me'),
    updateProfile: (data) =>
        request('/api/auth/profile', { method: 'PATCH', body: JSON.stringify(data) }),

    // Pantry
    getItems: (params) => request(`/api/items${buildQuery(params)}`),
    getShoppingList: () => request('/api/items/shopping-list'),
    getAnalytics: () => request('/api/items/analytics'),
    getTransactions: (params) =>
        request(`/api/items/transactions${buildQuery(params)}`),
    getItemBatches: (id) => request(`/api/items/${id}/batches`),
    getItemTransactions: (id) => request(`/api/items/${id}/transactions`),
    createItem: (data) =>
        request('/api/items', { method: 'POST', body: JSON.stringify(data) }),
    updateItem: (id, data) =>
        request(`/api/items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    consumeItem: (id, quantity = 1, note = '') =>
        request(`/api/items/${id}/consume`, {
            method: 'POST',
            body: JSON.stringify({ quantity, note }),
        }),
    restockItem: (id, data) =>
        request(`/api/items/${id}/restock`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),
    discardBatch: (itemId, batchId, note = '') =>
        request(`/api/items/${itemId}/batches/${batchId}/discard`, {
            method: 'POST',
            body: JSON.stringify({ note }),
        }),
    toggleCart: (id, inCart) =>
        request(`/api/items/${id}/cart`, {
            method: 'PATCH',
            body: JSON.stringify({ inCart }),
        }),
    bulkAction: (action, ids) =>
        request('/api/items/bulk', {
            method: 'POST',
            body: JSON.stringify({ action, ids }),
        }),
    deleteItem: (id) => request(`/api/items/${id}`, { method: 'DELETE' }),
    seedSample: () => request('/api/items/seed', { method: 'POST' }),
};
