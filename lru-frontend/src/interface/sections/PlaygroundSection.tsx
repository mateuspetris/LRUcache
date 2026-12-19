import { useCallback } from 'react'
import type { Director } from '../../choreography/director'
import { EventType } from '../../events/eventTypes.js'
import { useCacheStore } from '../../store/cacheStore.js'
import { CommandLine } from '../CommandLine'
import { Ledger } from '../Ledger'
import { LiveScene } from '../LiveScene'
import { PlaygroundHelp } from '../PlaygroundHelp'
import { Reveal } from '../Reveal'

/**
 * Interactive section: the visitor's own commands, their animated result and the history.
 */
export function PlaygroundSection() {
    /**
     * Every backend response (via the store) becomes a batch of events animated in
     * the scene. On (re)mount, the scene first jumps to a snapshot of the current
     * state; lastId then skips batches that the snapshot already reflects.
     */
    const onReady = useCallback((director: Director) => {
        const initial = useCacheStore.getState()
        let lastId = initial.lastBatch?.id ?? 0
        if (initial.state) {
            director.enqueue({ id: lastId, events: [{ type: EventType.SNAPSHOT }] }, initial.state)
        }
        return useCacheStore.subscribe(({ lastBatch, state }) => {
            if (!lastBatch || lastBatch.id <= lastId) return
            lastId = lastBatch.id
            director.enqueue(lastBatch, state)
        })
    }, [])

    return (
        <section id="experimente" className="section playground">
            <Reveal>
                <div className="label-row">
                    <p className="label">experimente</p>
                    <PlaygroundHelp />
                </div>
                <p className="body narrow">
                    Chaves com letras, valores com números.
                </p>
            </Reveal>
            <LiveScene className="playground-scene" onReady={onReady} />
            <CommandLine />
            <Ledger />
        </section>
    )
}
