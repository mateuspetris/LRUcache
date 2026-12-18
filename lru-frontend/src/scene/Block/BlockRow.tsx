import type { Group } from 'three'
import type { CacheEntry } from '../types'
import { slotPosition } from '../layout'
import { Block } from './Block'

interface BlockRowProps {
    entries: CacheEntry[]
    registry: Map<string, Group>
}

// Lays out the entries on the platform by the `position` that came from the data.
export function BlockRow({ entries, registry }: BlockRowProps) {
    return (
        <>
            {entries.map(entry => (
                <Block
                    key={entry.key}
                    ref={(group: Group | null) => {
                        if (group) registry.set(entry.key, group)
                        else registry.delete(entry.key)
                    }}
                    entryKey={entry.key}
                    value={entry.value}
                    position={slotPosition(entry.position)}
                    hidden={entry.incoming}
                />
            ))}
        </>
    )
}
