// Semantic animation events.
export const EventType = Object.freeze({
    SNAPSHOT: 'SNAPSHOT',
    TOUCH: 'TOUCH',
    MOVE_TO_FRONT: 'MOVE_TO_FRONT',
    SEARCH_EMPTY: 'SEARCH_EMPTY',
    EVICT: 'EVICT',
    INSERT_FRONT: 'INSERT_FRONT',
    UPDATE_VALUE: 'UPDATE_VALUE',
    REMOVE: 'REMOVE',
    SWEEP_ALL: 'SWEEP_ALL',
    SHIFT: 'SHIFT',
    REFUSE: 'REFUSE',
    RECONCILE: 'RECONCILE',
})

// Operations sent by the user
export const Command = Object.freeze({
    LOAD: 'LOAD',
    GET: 'GET',
    PUT: 'PUT',
    DELETE: 'DELETE',
    CLEAR: 'CLEAR',
})
