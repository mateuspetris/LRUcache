// Runs async tasks one at a time, in the order they arrived.
export function createRequestQueue() {
    let tail = Promise.resolve()

    return function enqueue(task) {
        const run = tail.then(() => task())
        tail = run.catch(() => {})
        return run
    }
}
