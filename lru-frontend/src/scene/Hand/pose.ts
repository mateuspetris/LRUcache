// Hand pose as plain numbers, without depending on three.js
export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const
export type FingerName = (typeof FINGERS)[number]

export interface FingerPose { flex: [number, number, number]; spread: number }

export interface HandPose {
    wrist: { flex: number; tilt: number }
    fingers: Record<FingerName, FingerPose>
}

export type PoseState = Record<string, number>

export function toPoseState(pose: HandPose): PoseState {
    const state: PoseState = { wristFlex: pose.wrist.flex, wristTilt: pose.wrist.tilt }
    for (const name of FINGERS) {
        const f = pose.fingers[name]
        state[`${name}0`] = f.flex[0]
        state[`${name}1`] = f.flex[1]
        state[`${name}2`] = f.flex[2]
        state[`${name}Spread`] = f.spread
    }
    return state
}
