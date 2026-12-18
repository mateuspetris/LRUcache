import { useImperativeHandle, useLayoutEffect, useMemo, type Ref } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { createHandMaterial } from './handMaterial'
import { REST_PLACEMENT } from '../../choreography/placement'
import { placeHand, tickHand } from './handRig'
import { buildHand, type BuiltHand } from './handModel'
import { GRIP_POSE, REST_POSE } from './poses'

const HAND_URL = '/models/hand-right.glb'
export const HAND_LENGTH = 1.5

const material = createHandMaterial()

interface SculpturalHandProps {
    ref?: Ref<BuiltHand>
}

export function SculpturalHand({ ref }: SculpturalHandProps) {
    const { scene } = useGLTF(HAND_URL)
    const hand = useMemo(
        () => buildHand(scene, { length: HAND_LENGTH, material, gripPose: GRIP_POSE }),
        [scene],
    )

    useImperativeHandle(ref, () => hand, [hand])

    useLayoutEffect(() => placeHand(hand.rig, REST_PLACEMENT, REST_POSE), [hand])

    useGSAP(() => {
        gsap.from(hand.rig.root.position, { y: '+=0.35', duration: 2.4, ease: 'power3.out' })
    }, { dependencies: [hand] })

    useFrame(({ clock }) => tickHand(hand.rig, clock.elapsedTime))

    return <primitive object={hand.rig.root} />
}

useGLTF.preload(HAND_URL)
