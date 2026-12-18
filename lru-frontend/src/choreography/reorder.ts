// Moves an entry from one position to another, shifting the ones in between.
// Only rearranges data for the visual demo — this is not cache logic.
export function reorder<T extends { position: number }>(entries: T[], from: number, to: number): T[] {
    const ordered = [...entries].sort((a, b) => a.position - b.position)
    const [moved] = ordered.splice(from, 1)
    ordered.splice(to, 0, moved)
    return ordered.map((entry, position) => ({ ...entry, position }))
}
