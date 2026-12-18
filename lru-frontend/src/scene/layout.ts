// Stage geometry
export const CAPACITY = 5

export const BLOCK_SIZE = 0.48
export const BLOCK_GAP = 0.2

export const PLATFORM = {
    width: CAPACITY * BLOCK_SIZE + (CAPACITY - 1) * BLOCK_GAP + 0.6,
    depth: 1.1,
    height: 0.1,
} as const

const SLOT_STEP = BLOCK_SIZE + BLOCK_GAP

export function slotPosition(position: number): [number, number, number] {
    const x = (position - (CAPACITY - 1) / 2) * SLOT_STEP
    return [x, BLOCK_SIZE / 2, 0]
}

export const CAMERA = {
    position: [0, 2.5, 6.2] as [number, number, number],
    target: [0, 0.5, 0] as [number, number, number],
    fov: 30,

    halfWidth: PLATFORM.width / 2 + 0.9,
}

export function cameraDistance(aspect: number): number {
    const [px, py, pz] = CAMERA.position
    const [tx, ty, tz] = CAMERA.target
    const base = Math.hypot(px - tx, py - ty, pz - tz)
    const halfFovX = Math.atan(Math.tan((CAMERA.fov * Math.PI) / 360) * aspect)
    return Math.max(base, CAMERA.halfWidth / Math.tan(halfFovX))
}
