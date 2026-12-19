/**
 * Types for the store, which is written in JavaScript, so the TypeScript
 * components can consume it with type checking.
 */

export interface HistoryEntry {
    operation: string
    detail: string
    type: 'hit' | 'miss' | 'eviction' | 'error' | 'default'
    time: string
}

export const KEY_MAX_LENGTH = 12
export const VALUE_MAX_LENGTH = 9
