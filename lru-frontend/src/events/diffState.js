import { EventType } from './eventTypes.js'

// Translates a response from the Java backend into animation events.
export function diffState(prev, next, command = {}) {
    if (!prev) {
        return [{ type: EventType.SNAPSHOT, items: next.items }]
    }

    const before = indexByKey(prev.items)
    const after = indexByKey(next.items)
    const key = command.key

    const events = []
    const explained = {
        added: new Set(),
        removed: new Set(),
        changed: new Set(),
        moved: new Set(),
    }

    const moveToFront = (k) => {
        explained.moved.add(k)
        const from = before.get(k).position
        if (from !== 0 && after.get(k)?.position === 0) {
            events.push({ type: EventType.MOVE_TO_FRONT, key: k, from, to: 0 })
        }
    }

    switch (next.lastOperation) {
        case 'GET HIT':
            if (before.has(key) && after.has(key)) {
                events.push({ type: EventType.TOUCH, key })
                moveToFront(key)
            }
            break

        case 'GET MISS':
        case 'KEY NOT FOUND':
            events.push({ type: EventType.SEARCH_EMPTY, key })
            break

        case 'PUT': {
            const evicted = next.lastEvicted
            if (evicted && before.has(evicted) && !after.has(evicted)) {
                events.push({ type: EventType.EVICT, key: evicted, from: before.get(evicted).position })
                explained.removed.add(evicted)
            }

            if (before.has(key) && after.has(key)) {
                events.push({ type: EventType.TOUCH, key })
                const oldValue = before.get(key).value
                const newValue = after.get(key).value
                if (oldValue !== newValue) {
                    events.push({ type: EventType.UPDATE_VALUE, key, from: oldValue, to: newValue })
                    explained.changed.add(key)
                }
                moveToFront(key)
            } else if (after.has(key)) {
                events.push({ type: EventType.INSERT_FRONT, key, value: after.get(key).value, to: after.get(key).position })
                explained.added.add(key)
            }
            break
        }

        case 'DELETE':
            if (before.has(key) && !after.has(key)) {
                events.push({ type: EventType.REMOVE, key, from: before.get(key).position })
                explained.removed.add(key)
            }
            break

        case 'CLEAR':
            if (prev.items.length > 0) {
                events.push({ type: EventType.SWEEP_ALL, keys: prev.items.map(item => item.key) })
                prev.items.forEach(item => explained.removed.add(item.key))
            }
            break

        default:
            break
    }

    const moves = []
    for (const [k, now] of after) {
        if (!before.has(k) || explained.moved.has(k)) continue
        const from = before.get(k).position
        if (from !== now.position) moves.push({ key: k, from, to: now.position })
    }
    if (moves.length > 0) {
        events.push({ type: EventType.SHIFT, moves })
    }

    const added = [...after.keys()].filter(k => !before.has(k) && !explained.added.has(k))
    const removed = [...before.keys()].filter(k => !after.has(k) && !explained.removed.has(k))
    const changed = [...after.keys()].filter(k =>
        before.has(k) && !explained.changed.has(k) && before.get(k).value !== after.get(k).value)

    if (added.length || removed.length || changed.length) {
        events.push({ type: EventType.RECONCILE, added, removed, changed })
    }

    return events
}

function indexByKey(items) {
    const map = new Map()
    items.forEach((item, index) => {
        map.set(item.key, { value: item.value, position: item.position ?? index })
    })
    return map
}
