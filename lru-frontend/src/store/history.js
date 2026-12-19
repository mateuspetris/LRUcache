/**
 * Builds history entries, shown by the Ledger and the command-line status.
 */
export function describeState(state) {
    const operation = state.lastOperation
    return {
        operation,
        detail: state.lastEvicted
            ? `evictado: ${state.lastEvicted}`
            : `tamanho: ${state.size}/${state.capacity}`,
        type: operation === 'GET HIT' ? 'hit'
            : operation === 'GET MISS' || operation === 'KEY NOT FOUND' ? 'miss'
                : state.lastEvicted ? 'eviction'
                    : 'default',
        time: now(),
    }
}

export function describeError(command, error) {
    return {
        operation: command.key ? `${command.type} ${command.key}` : command.type,
        detail: error.message,
        type: 'error',
        time: now(),
    }
}

const now = () => new Date().toLocaleTimeString()
