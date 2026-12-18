import axios from 'axios'

const SESSION_HEADER = 'X-Session-Id'
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

const TIMEOUT_MS = 30000

// Reads (or creates) a session id stored in the browser.
export function resolveSessionId(storageKey, storage = localStorage) {
    try {
        const stored = storage.getItem(storageKey)
        if (stored) return stored
        const created = crypto.randomUUID()
        storage.setItem(storageKey, created)
        return created
    } catch {
        // storage unavailable (e.g. restricted private mode): id for this tab only
        return crypto.randomUUID()
    }
}

// API client for a single session.
export function createCacheApi(sessionId) {
    const api = axios.create({
        baseURL: BASE_URL,
        timeout: TIMEOUT_MS,
        headers: { [SESSION_HEADER]: sessionId },
    })
    return {
        getItem: (key) => api.get(`/cache/${encodeURIComponent(key)}`),
        putItem: (key, value) => api.put(`/cache/${encodeURIComponent(key)}`, null, { params: { value } }),
        deleteItem: (key) => api.delete(`/cache/${encodeURIComponent(key)}`),
        getState: () => api.get('/cache/state'),
        clearCache: () => api.delete('/cache'),
    }
}

// Visitor session (playground). Kept in localStorage so it survives page reloads.
const visitor = createCacheApi(resolveSessionId('lru-session-id'))

export const { getItem, putItem, deleteItem, getState, clearCache } = visitor
