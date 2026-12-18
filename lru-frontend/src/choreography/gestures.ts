import gsap from 'gsap'
import type { Object3D } from 'three'
import { CAPACITY, PLATFORM, slotPosition } from '../scene/layout'
import { toPoseState } from '../scene/Hand/pose'
import type { BuiltHand } from '../scene/Hand/handModel'
import { GRIP_POSE, OPEN_POSE } from '../scene/Hand/poses'
import { HEIGHTS } from './placement'
import { approachAndGrip, carry, carryDuration, follower, lift, nearestAngle, open, returnHome } from './segments'

type Shift = { block: Object3D; to: number }

export function slideShifts(tl: gsap.core.Timeline, shifts: Shift[], at: string | number) {
    for (const shift of shifts) {
        const [x, , z] = slotPosition(shift.to)
        tl.to(shift.block.position, { x, z, duration: 0.55, ease: 'power2.inOut' }, at)
    }
}

export function insertGesture(hand: BuiltHand, block: Object3D, shifts: Shift[]) {
    const { rig } = hand
    const { root } = rig
    const front = slotPosition(0)
    const follow = follower(hand, block)
    const tl = gsap.timeline()

    block.scale.setScalar(0)
    follow()

    tl.addLabel('bring')
        .to(rig.motion, { idle: 0, duration: 0.5 }, 'bring')
        .to(rig.pose, { ...toPoseState(GRIP_POSE), duration: 0.4, ease: 'sine.inOut' }, 'bring')
        .to(root.rotation, { x: 0, y: nearestAngle(root.rotation.y, hand.gripYaw), duration: 1.0, ease: 'power2.inOut' }, 'bring')
        .to(root.position, {
            x: front[0], y: front[1] + HEIGHTS.lift, z: front[2],
            duration: 1.1, ease: 'power2.inOut', onUpdate: follow,
        }, 'bring')
        .to(block.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'power2.out' }, 'bring+=0.3')

    slideShifts(tl, shifts, 'bring+=0.4')

    tl.addLabel('lower')
        .to(root.position, { y: front[1], duration: 0.5, ease: 'power2.inOut', onUpdate: follow }, 'lower')
        .set(block.position, { x: front[0], y: front[1], z: front[2] })
    open(tl, hand)
    returnHome(tl, hand)
    return tl
}


export function discardGesture(hand: BuiltHand, block: Object3D, from: number, toward: 'right' | 'back') {
    const start = slotPosition(from)
    const exit: [number, number, number] = toward === 'right'
        ? [PLATFORM.width / 2 + 0.7, start[1], start[2] + 0.2]
        : [start[0] + 0.3, start[1], -PLATFORM.depth / 2 - 0.9]

    const tl = gsap.timeline()
    approachAndGrip(tl, hand, start)
    lift(tl, hand, block)
    carry(tl, hand, block, exit, carryDuration(toward === 'right' ? CAPACITY - from : 1.5))
    open(tl, hand)
    tl.addLabel('drop', '<')
        .to(block.position, { y: -1.4, duration: 0.6, ease: 'power2.in' }, 'drop')
        .to(block.rotation, { x: 0.5, z: toward === 'right' ? -0.6 : 0.3, duration: 0.6, ease: 'power1.in' }, 'drop')
        .to(block.scale, { x: 0, y: 0, z: 0, duration: 0.35, ease: 'power2.in' }, 'drop+=0.25')
    returnHome(tl, hand)
    return tl
}


export function searchGesture(hand: BuiltHand, count: number) {
    const { rig } = hand
    const { root } = rig
    const first = slotPosition(0)
    const last = slotPosition(Math.max(count, 1) - 1)
    const y = first[1] + HEIGHTS.hover + 0.15
    const tl = gsap.timeline()

    tl.addLabel('approach')
        .to(rig.motion, { idle: 0, duration: 0.5 }, 'approach')
        .to(rig.pose, { ...toPoseState(OPEN_POSE), duration: 0.6, ease: 'sine.inOut' }, 'approach')
        .to(root.rotation, { x: 0.05, y: nearestAngle(root.rotation.y, hand.gripYaw), duration: 0.9, ease: 'power2.inOut' }, 'approach')
        .to(root.position, { x: last[0] + 0.2, y, z: first[2], duration: 0.9, ease: 'power2.inOut' }, 'approach')
        .addLabel('scan')
        .to(root.position, { x: first[0] - 0.2, duration: 0.45 + 0.25 * count, ease: 'sine.inOut' }, 'scan')
        .to(rig.pose, { wristTilt: 0.25, duration: 0.35, ease: 'sine.out' })
        .to(rig.pose, { wristTilt: 0, duration: 0.35, ease: 'sine.in' }, '+=0.15')
    returnHome(tl, hand)
    return tl
}

export function refuseGesture(hand: BuiltHand) {
    return gsap.timeline().to(hand.rig.pose, {
        keyframes: { wristTilt: [0, 0.2, -0.2, 0.12, -0.06, 0] },
        duration: 1.0,
        ease: 'sine.inOut',
    })
}

export function sweepGesture(hand: BuiltHand, blocks: Object3D[]) {
    const { rig } = hand
    const { root } = rig
    const right = slotPosition(CAPACITY - 1)[0] + 0.6
    const left = slotPosition(0)[0] - 0.6
    const y = slotPosition(0)[1] + HEIGHTS.hover - 0.1
    const sweep = 1.6
    const tl = gsap.timeline()

    tl.addLabel('approach')
        .to(rig.motion, { idle: 0, duration: 0.5 }, 'approach')
        .to(rig.pose, { ...toPoseState(OPEN_POSE), duration: 0.6 }, 'approach')
        .to(root.rotation, { x: 0, y: nearestAngle(root.rotation.y, hand.gripYaw), duration: 0.9, ease: 'power2.inOut' }, 'approach')
        .to(root.position, { x: right, y, z: 0, duration: 0.9, ease: 'power2.inOut' }, 'approach')
        .addLabel('sweep')
        .to(root.position, { x: left, duration: sweep, ease: 'none' }, 'sweep')

    for (const block of blocks) {
        const reach = (right - block.position.x) / (right - left) * sweep
        tl.to(block.position, { y: '+=0.25', duration: 0.25, ease: 'power2.out' }, `sweep+=${reach}`)
            .to(block.scale, { x: 0, y: 0, z: 0, duration: 0.35, ease: 'power2.in' }, `sweep+=${reach + 0.1}`)
    }
    returnHome(tl, hand)
    return tl
}

export function settleTimeline(targets: { block: Object3D; position: number }[]) {
    const tl = gsap.timeline()
    for (const { block, position } of targets) {
        const [x, y, z] = slotPosition(position)
        const p = block.position
        const done = Math.abs(p.x - x) + Math.abs(p.y - y) + Math.abs(p.z - z) < 1e-3
            && block.scale.x === 1 && block.rotation.x === 0 && block.rotation.z === 0
        if (done) continue
        tl.to(block.position, { x, y, z, duration: 0.45, ease: 'power2.inOut' }, 0)
            .to(block.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'power2.out' }, 0)
            .to(block.rotation, { x: 0, y: 0, z: 0, duration: 0.45 }, 0)
    }
    return tl
}
