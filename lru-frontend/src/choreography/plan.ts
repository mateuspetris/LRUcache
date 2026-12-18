import { EventType } from '../events/eventTypes.js'


export type Step =
    | { kind: 'snapshot' }
    | { kind: 'refuse' }
    | { kind: 'search' }
    | { kind: 'pick'; key: string; toFront: boolean; newValue?: string }
    | { kind: 'evict'; key: string }
    | { kind: 'insert'; key: string; value: string }
    | { kind: 'remove'; key: string }
    | { kind: 'sweep' }

export interface SceneEvent {
    type: string
    key?: string
    value?: string
    to?: unknown
    [extra: string]: unknown
}

export function planBatch(events: SceneEvent[]): Step[] {
    const steps: Step[] = []
    const has = (type: string, key?: string) => events.some(e => e.type === type && (key === undefined || e.key === key))
    const find = (type: string) => events.find(e => e.type === type)

    for (const event of events) {
        switch (event.type) {
            case EventType.SNAPSHOT:
                steps.push({ kind: 'snapshot' })
                break
            case EventType.REFUSE:
                steps.push({ kind: 'refuse' })
                break
            case EventType.SEARCH_EMPTY:
                steps.push({ kind: 'search' })
                break
            case EventType.TOUCH: {
                const update = find(EventType.UPDATE_VALUE)
                steps.push({
                    kind: 'pick',
                    key: event.key!,
                    toFront: has(EventType.MOVE_TO_FRONT, event.key),
                    ...(update && update.key === event.key ? { newValue: String(update.to) } : {}),
                })
                break
            }
            case EventType.EVICT:
                steps.push({ kind: 'evict', key: event.key! })
                break
            case EventType.INSERT_FRONT:
                steps.push({ kind: 'insert', key: event.key!, value: String(event.value) })
                break
            case EventType.REMOVE:
                steps.push({ kind: 'remove', key: event.key! })
                break
            case EventType.SWEEP_ALL:
                steps.push({ kind: 'sweep' })
                break
            // MOVE_TO_FRONT, UPDATE_VALUE: absorbed by TOUCH
            // SHIFT, RECONCILE: covered by the final settle
        }
    }
    return steps
}
