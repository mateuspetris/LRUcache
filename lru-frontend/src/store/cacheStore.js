import { create } from 'zustand'
import { diffState } from '../events/diffState.js'
import { Command, EventType } from '../events/eventTypes.js'
import { describeError, describeState } from './history.js'

export const useCacheStore = create((set, get) => ({
    state: null,
    lastBatch: null,
    history: [],
    pending: 0,

    beginRequest: () => set(s => ({ pending: s.pending + 1 })),
    endRequest: () => set(s => ({ pending: Math.max(0, s.pending - 1) })),

    applyResponse: (command, next) => {
        const events = diffState(get().state, next, command)
        set(s => ({
            state: next,
            lastBatch: { id: (s.lastBatch?.id ?? 0) + 1, command, events },
            history: command.type === Command.LOAD
                ? s.history
                : [...s.history, describeState(next)],
        }))
    },

    applyError: (command, error) => {
        const events = [{ type: EventType.REFUSE, key: command.key, message: error.message }]
        set(s => ({
            lastBatch: { id: (s.lastBatch?.id ?? 0) + 1, command, events },
            history: [...s.history, describeError(command, error)],
        }))
    },
}))
