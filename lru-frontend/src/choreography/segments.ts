import type { Object3D } from 'three'
import { toPoseState } from '../scene/Hand/pose'
import type { BuiltHand } from '../scene/Hand/handModel'
import { GRIP_POSE, OPEN_POSE, REST_POSE } from '../scene/Hand/poses'
import { HEIGHTS, REST_PLACEMENT } from './placement'

// Reusable motion segments. Each function appends tweens to the end of the
// given timeline, so sequences are built by chaining segments.

type Vec3 = [number, number, number]
type Timeline = gsap.core.Timeline

// the block follows the hand: the hand's origin is the grip point
export const follower = (hand: BuiltHand, block: Object3D) => () => { block.position.copy(hand.rig.root.position) }

// 1–3. Approach, position the fingers and close around the block at `at`.
export function approachAndGrip(tl: Timeline, hand: BuiltHand, at: Vec3) {
    const { rig } = hand
    const { root } = rig
    const yaw = nearestAngle(root.rotation.y, hand.gripYaw)

    tl.addLabel('approach')
        .to(rig.motion, { idle: 0, duration: 0.5, ease: 'sine.out' }, 'approach')
        .to(root.position, { x: at[0], y: at[1] + HEIGHTS.hover, z: at[2], duration: 1.0, ease: 'power2.inOut' }, 'approach')
        .to(root.rotation, { x: 0, y: yaw, duration: 1.0, ease: 'power2.inOut' }, 'approach')
        .to(rig.pose, { ...toPoseState(OPEN_POSE), duration: 0.8, ease: 'sine.inOut' }, 'approach+=0.2')
        .addLabel('position')
        .to(root.position, { y: at[1], duration: 0.55, ease: 'power2.out' }, 'position')
        .addLabel('grip', '-=0.08')
        .to(rig.pose, { ...toPoseState(GRIP_POSE), duration: 0.32, ease: 'power1.inOut' }, 'grip')
    return tl
}

// 4. Lift the gripped block.
export function lift(tl: Timeline, hand: BuiltHand, block: Object3D, height = HEIGHTS.lift) {
    const root = hand.rig.root
    return tl.addLabel('lift', '+=0.06')
        .to(root.position, { y: `+=${height}`, duration: 0.5, ease: 'power2.out', onUpdate: follower(hand, block) }, 'lift')
}

// 5. Carry in an arc to above `to` (keeping the current carry height).
export function carry(tl: Timeline, hand: BuiltHand, block: Object3D, to: Vec3, duration: number) {
    const root = hand.rig.root
    const follow = follower(hand, block)
    const carryY = to[1] + HEIGHTS.lift
    return tl.addLabel('transport')
        .to(root.position, { x: to[0], z: to[2], duration, ease: 'power2.inOut', onUpdate: follow }, 'transport')
        .to(root.position, { y: to[1] + HEIGHTS.arc, duration: duration / 2, ease: 'sine.out', onUpdate: follow }, 'transport')
        .to(root.position, { y: carryY, duration: duration / 2, ease: 'sine.in', onUpdate: follow }, `transport+=${duration / 2}`)
}

// 6. Lower to `at` and release the block there.
export function lowerAndRelease(tl: Timeline, hand: BuiltHand, block: Object3D, at: Vec3) {
    const { rig } = hand
    return tl.addLabel('lower')
        .to(rig.root.position, { y: at[1], duration: 0.5, ease: 'power2.inOut', onUpdate: follower(hand, block) }, 'lower')
        .addLabel('release')
        .set(block.position, { x: at[0], y: at[1], z: at[2] }, 'release')
        .to(rig.pose, { ...toPoseState(OPEN_POSE), duration: 0.3, ease: 'power1.out' }, 'release')
}

// Open the hand where it is (without lowering).
export function open(tl: Timeline, hand: BuiltHand) {
    return tl.to(hand.rig.pose, { ...toPoseState(OPEN_POSE), duration: 0.3, ease: 'power1.out' })
}

// 7. Rise a little and return to rest, resuming the idle motion.
export function returnHome(tl: Timeline, hand: BuiltHand) {
    const { rig } = hand
    const { root } = rig
    const [rx, ry, rz] = REST_PLACEMENT.position
    return tl.addLabel('retreat', '+=0.05')
        .to(root.position, { y: `+=${HEIGHTS.hover * 0.8}`, duration: 0.45, ease: 'power2.out' }, 'retreat')
        .addLabel('home')
        .to(root.position, { x: rx, y: ry, z: rz, duration: 1.1, ease: 'power3.inOut' }, 'home')
        .to(root.rotation, {
            x: REST_PLACEMENT.pitch,
            y: () => nearestAngle(root.rotation.y, REST_PLACEMENT.yaw),
            duration: 1.1, ease: 'power3.inOut',
        }, 'home')
        .to(rig.pose, { ...toPoseState(REST_POSE), duration: 0.9, ease: 'sine.inOut' }, 'home')
        .to(rig.motion, { idle: 1, duration: 0.8, ease: 'sine.in' }, 'home+=0.6')
}

// Carry duration proportional to the distance.
export const carryDuration = (distance: number) => 0.6 + 0.16 * distance

// The same angle, picked closest to `from` — keeps the hand from spinning a full turn.
export function nearestAngle(from: number, target: number) {
    const turn = Math.PI * 2
    return target + Math.round((from - target) / turn) * turn
}
