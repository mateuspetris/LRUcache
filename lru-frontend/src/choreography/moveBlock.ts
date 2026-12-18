import gsap from 'gsap'
import type { Object3D } from 'three'
import { slotPosition } from '../scene/layout'
import type { BuiltHand } from '../scene/Hand/handModel'
import { approachAndGrip, carry, carryDuration, lift, lowerAndRelease, returnHome } from './segments'
import { slideShifts } from './gestures'

export interface MoveBlockParams {
    hand: BuiltHand
    block: Object3D
    from: number
    to: number
    shifts?: { block: Object3D; to: number }[]
    onLifted?: () => void
}

export function moveBlockTimeline({ hand, block, from, to, shifts = [], onLifted }: MoveBlockParams) {
    const start = slotPosition(from)
    const end = slotPosition(to)
    const tl = gsap.timeline()

    approachAndGrip(tl, hand, start)
    lift(tl, hand, block)
    if (onLifted) tl.call(onLifted)
    carry(tl, hand, block, end, carryDuration(Math.abs(to - from)))

    slideShifts(tl, shifts, 'transport+=0.12')
    lowerAndRelease(tl, hand, block, end)
    returnHome(tl, hand)
    return tl
}
