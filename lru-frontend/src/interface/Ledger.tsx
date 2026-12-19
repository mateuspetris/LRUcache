import { useCacheStore } from '../store/cacheStore.js'
import type { HistoryEntry } from '../store/types'

const SHOWN = 6

export function Ledger() {
    const history = useCacheStore(s => s.history) as HistoryEntry[]
    if (history.length === 0) return null

    const recent = history.slice(-SHOWN).reverse()
    return (
        <ol className="ledger" aria-label="últimas operações">
            {recent.map((entry, i) => (
                <li key={history.length - i} className={entry.type}>
                    <span className="ledger-op">{entry.operation.toLowerCase()}</span>
                    <span className="ledger-detail">{entry.detail}</span>
                    <time>{entry.time}</time>
                </li>
            ))}
        </ol>
    )
}
