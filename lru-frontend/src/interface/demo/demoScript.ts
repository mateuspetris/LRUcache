import { createCacheApi, resolveSessionId } from '../../api/cacheApi.js'
import { toApiError } from '../../api/apiError.js'
import { diffState } from '../../events/diffState.js'
import { EventType } from '../../events/eventTypes.js'
import type { Director, BackendState } from '../../choreography/director'

/**
 * Full CacheStateDTO as returned by the backend; the director only needs the items.
 */
interface DtoState extends BackendState {
    lastEvicted: string | null
    lastOperation: string
}

export interface Caption {
    title: string
    detail: string
}

interface DemoOptions {
    director: Director
    isVisible: () => boolean
    onCaption: (caption: Caption) => void
}

/**
 * Pool of candidate keys for new inserts.
 */
const KEYS = 'abcdefghijklmnopqrstuvwxyz'
/**
 * Keys used to fill the cache to capacity before each cycle.
 */
const SEED = ['a', 'b', 'c', 'd', 'e']
/**
 * Pause between steps, so each animation and caption can be followed.
 */
const PAUSE_MS = 1400
/**
 * Wait before retrying after a backend failure (e.g. the server is waking up).
 */
const RETRY_MS = 6000

/**
 * The cycle needs a full cache, so that the insert step triggers an eviction.
 */
const full = (state: DtoState) => state.items.length >= SEED.length

/**
 * Runs the demonstration in a loop: fill the cache, then repeat a cycle of
 * access (GET), update (PUT on an existing key) and insert with eviction (PUT on a new key).
 * It uses its own session id in sessionStorage, so it never touches the visitor's
 * playground cache. Returns a function that stops the loop.
 */
export function runDemo({ director, isVisible, onCaption }: DemoOptions): () => void {
    const api = createCacheApi(resolveSessionId('lru-demo-session-id', sessionStorage))
    let stopped = false
    let prev: DtoState | null = null
    let batch = 0

    /**
     * Sends one request, turns the difference from the previous state into events
     * and waits for the director to finish animating them.
     */
    const perform = async (request: () => Promise<{ data: DtoState }>, key?: string) => {
        const { data } = await request()
        if (stopped) return data
        const events = diffState(prev, data, { key })
        prev = data
        await director.enqueue({ id: ++batch, events }, data)
        return data
    }

    /**
     * Holds the script while the section is off screen, so no step is missed.
     */
    const waitVisible = async () => {
        while (!stopped && !isVisible()) await sleep(300)
    }

    /**
     * Resets the demo session to the five seed entries and shows them as a snapshot,
     * without animating each insert.
     */
    const prepare = async () => {
        await api.clearCache()
        for (const [i, key] of SEED.entries()) {
            if (stopped) return
            await api.putItem(key, String(i + 1))
        }
        const { data } = await api.getState()
        if (stopped) return
        prev = data
        await director.enqueue({ id: ++batch, events: [{ type: EventType.SNAPSHOT }] }, data)
        onCaption({ title: 'cinco entradas', detail: 'da mais recente à menos recente' })
    }

    /**
     * One cycle of three steps. After each step it re-checks that the cache is
     * still full, because a failed or concurrent request could have changed it.
     */
    const cycle = async (state: DtoState) => {
        const read = state.items[2].key
        onCaption({ title: 'acesso', detail: `${read} volta para o início` })
        state = await perform(() => api.getItem(read), read)

        await waitVisible(); await sleep(PAUSE_MS)
        if (stopped || !full(state)) return

        const updated = state.items[3].key
        const value = String(Math.floor(Math.random() * 90) + 10)
        onCaption({ title: 'atualização', detail: `${updated} recebe ${value} e volta para o início` })
        state = await perform(() => api.putItem(updated, value), updated)

        await waitVisible(); await sleep(PAUSE_MS)
        if (stopped || !full(state)) return

        const present = new Set(state.items.map(i => i.key))
        const fresh = [...KEYS].find(k => !present.has(k))!
        const oldest = state.items.at(-1)!.key
        onCaption({ title: 'inserção', detail: `${fresh} entra, ${oldest} sai` })
        await perform(() => api.putItem(fresh, String(Math.floor(Math.random() * 9) + 1)), fresh)
    }

    /**
     * Main loop. Any error pauses the demo with a caption, forgets the known state
     * and retries later, starting again from prepare().
     */
    const run = async () => {
        while (!stopped) {
            try {
                if (!prev || !full(prev)) await prepare()

                await waitVisible(); await sleep(PAUSE_MS)
                if (stopped) break
                if (prev && full(prev)) await cycle(prev)
                await sleep(PAUSE_MS * 1.5)
            } catch (error) {
                if (stopped) break
                onCaption({ title: 'demonstração pausada', detail: `${toApiError(error).message}. tentando de novo` })
                prev = null
                await sleep(RETRY_MS)
            }
        }
    }
    run()
    return () => { stopped = true }
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
