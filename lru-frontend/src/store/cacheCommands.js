import { clearCache, deleteItem, getItem, getState, putItem } from '../api/cacheApi.js'
import { toApiError } from '../api/apiError.js'
import { createRequestQueue } from '../api/requestQueue.js'
import { Command } from '../events/eventTypes.js'
import { useCacheStore } from './cacheStore.js'

const enqueue = createRequestQueue()

/**
 * Sends a command through the queue and applies the response (or the error) to the store.
 * The pending counter is incremented before queueing so the UI shows "waiting" immediately.
 * Always resolves with { ok: true, state } or { ok: false, error } and never rejects,
 * so callers can branch on the result without try/catch.
 */
function run(command, request) {
    const store = useCacheStore.getState()
    store.beginRequest()

    return enqueue(async () => {
        try {
            const response = await request()
            useCacheStore.getState().applyResponse(command, response.data)
            return { ok: true, state: response.data }
        } catch (e) {
            const error = toApiError(e)
            useCacheStore.getState().applyError(command, error)
            return { ok: false, error }
        } finally {
            useCacheStore.getState().endRequest()
        }
    })
}

export const cacheCommands = {
    load: () => run({ type: Command.LOAD }, getState),
    get: (key) => run({ type: Command.GET, key }, () => getItem(key)),
    put: (key, value) => run({ type: Command.PUT, key, value }, () => putItem(key, value)),
    remove: (key) => run({ type: Command.DELETE, key }, () => deleteItem(key)),
    clear: () => run({ type: Command.CLEAR }, clearCache),
}
