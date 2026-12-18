import type { Object3D } from 'three'
import type { CacheEntry } from '../scene/types'
import type { BuiltHand } from '../scene/Hand/handModel'

// What the choreography needs from the scene. The scene implements this interface and
// knows nothing about HTTP or events; the choreography knows nothing about React.
export interface Stage {
    hand(): BuiltHand | null
    block(key: string): Object3D | undefined
    entries(): CacheEntry[]                       // order currently displayed
    setEntries(next: CacheEntry[]): void          // replaces the displayed order (mounts/unmounts blocks)
    waitForBlock(key: string): Promise<Object3D>  // waits for a newly added block to mount
    waitForHand(): Promise<BuiltHand>             // waits for the hand model to load
}
