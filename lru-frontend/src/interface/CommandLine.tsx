import { useState, type FormEvent } from 'react'
import { cacheCommands } from '../store/cacheCommands.js'
import { useCacheStore } from '../store/cacheStore.js'
import { KEY_MAX_LENGTH, VALUE_MAX_LENGTH, type HistoryEntry } from '../store/types'

/**
 * Playground command line. Buttons only send requests to the backend; the scene
 * is updated by the response (store → director), never directly by the click,
 * so what is animated is always what the backend actually did.
 */
export function CommandLine() {
    const [key, setKey] = useState('')
    const [value, setValue] = useState('')
    const last = useCacheStore(s => s.history.at(-1) as HistoryEntry | undefined)
    const pending = useCacheStore(s => s.pending)
    const submit = (e: FormEvent) => e.preventDefault()
    const put = async () => {
        const result = await cacheCommands.put(key, value)
        if (result.ok) setValue('')
    }

    return (
        <form className="command-line" onSubmit={submit}>
            <div className="command-fields">
                <input aria-label="chave" placeholder="chave" value={key} maxLength={KEY_MAX_LENGTH}
                    autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={e => setKey(e.target.value)} />
                <input aria-label="valor" placeholder="valor" value={value} maxLength={VALUE_MAX_LENGTH}
                    inputMode="numeric" autoComplete="off" onChange={e => setValue(e.target.value)} />
            </div>
            <div className="command-actions">
                <button type="button" disabled={!key} onClick={() => cacheCommands.get(key)}>get</button>
                <button type="button" disabled={!key || !value} onClick={put}>put</button>
                <button type="button" disabled={!key} onClick={() => cacheCommands.remove(key)}>delete</button>
                <button type="button" onClick={() => cacheCommands.clear()}>clear</button>
            </div>
            <p className={`command-status ${last?.type ?? ''}`} aria-live="polite">
                {pending > 0 ? null : last ? describe(last) : ' '}
                {pending > 0 && <span className="command-pending">aguardando</span>}
            </p>
        </form>
    )
}

/**
 * Shows only the outcome of the last operation; the operation name itself
 * is already listed in the history right below.
 */
function describe(entry: HistoryEntry) {
    if (entry.type === 'miss') return 'não encontrada'
    return entry.detail
}
