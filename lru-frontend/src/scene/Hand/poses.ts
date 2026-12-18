import type { HandPose } from './pose'

export const REST_POSE: HandPose = {
    wrist: { flex: 0.15, tilt: 0 },
    fingers: {
        thumb:  { flex: [0.05, 0.15, 0.12], spread: 0 },
        index:  { flex: [0.20, 0.28, 0.18], spread: 0.03 },
        middle: { flex: [0.24, 0.32, 0.20], spread: 0 },
        ring:   { flex: [0.29, 0.36, 0.22], spread: -0.03 },
        pinky:  { flex: [0.34, 0.40, 0.24], spread: -0.07 },
    },
}

export const OPEN_POSE: HandPose = {
    wrist: { flex: 0.1, tilt: 0 },
    fingers: {
        thumb:  { flex: [-0.15, 0.0, 0.0], spread: 0.1 },
        index:  { flex: [0.10, 0.10, 0.05], spread: 0.08 },
        middle: { flex: [0.10, 0.10, 0.05], spread: 0 },
        ring:   { flex: [0.12, 0.12, 0.06], spread: -0.08 },
        pinky:  { flex: [0.14, 0.14, 0.08], spread: -0.16 },
    },
}

export const GRIP_POSE: HandPose = {
    wrist: { flex: 0.1, tilt: 0 },
    fingers: {
        thumb:  { flex: [0.25, 0.25, 0.2], spread: 0.05 },
        index:  { flex: [0.85, 0.55, 0.30], spread: 0.04 },
        middle: { flex: [0.90, 0.55, 0.30], spread: 0 },
        ring:   { flex: [0.95, 0.60, 0.32], spread: -0.04 },
        pinky:  { flex: [1.00, 0.65, 0.35], spread: -0.08 },
    },
}
