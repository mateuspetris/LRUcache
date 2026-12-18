import { Suspense, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
import type { CacheEntry } from './types'
import { palette } from './theme'
import { CAMERA, cameraDistance } from './layout'
import { Lighting } from './Stage/Lighting'
import { Baseline } from './Stage/Baseline'
import { BlockRow } from './Block/BlockRow'
import { SculpturalHand } from './Hand/SculpturalHand'
import type { BuiltHand } from './Hand/handModel'
import type { Stage } from '../choreography/stage'

interface CacheSceneProps {
    ref?: Ref<Stage>
    active?: boolean
}

export default function CacheScene({ ref, active = true }: CacheSceneProps) {
    const hand = useRef<BuiltHand>(null)
    const [blocks] = useState(() => new Map<string, Group>())
    const [entries, setEntries] = useState<CacheEntry[]>([])
    const shown = useRef<CacheEntry[]>([])

    useImperativeHandle(ref, () => ({
        hand: () => hand.current,
        block: key => blocks.get(key),
        entries: () => shown.current,
        setEntries: next => {
            shown.current = next
            setEntries(next)
        },
        waitForBlock: key => waitUntil(() => blocks.get(key), `bloco ${key}`),
        waitForHand: () => waitUntil(() => hand.current, 'modelo da mão'),
    }), [blocks])

    return (
        <Canvas
            flat
            dpr={[1, 2]}
            frameloop={active ? 'always' : 'never'}
            camera={{ position: CAMERA.position, fov: CAMERA.fov, near: 0.1, far: 60 }}
        >
            <FitCamera />
            <color attach="background" args={[palette.background]} />

            <Lighting />
            <Baseline />

            <BlockRow entries={entries} registry={blocks} />

            <Suspense fallback={null}>
                <SculpturalHand ref={hand} />
            </Suspense>
        </Canvas>
    )
}

function FitCamera() {
    const camera = useThree(s => s.camera)
    const aspect = useThree(s => s.size.width / Math.max(1, s.size.height))
    useLayoutEffect(() => placeCamera(camera, aspect), [camera, aspect])
    return null
}

function placeCamera(camera: { position: Vector3; lookAt(v: Vector3): void }, aspect: number) {
    const target = new Vector3(...CAMERA.target)
    const direction = new Vector3(...CAMERA.position).sub(target).normalize()
    camera.position.copy(target).addScaledVector(direction, cameraDistance(aspect))
    camera.lookAt(target)
}

function waitUntil<T>(get: () => T | null | undefined, what: string, timeoutMs = 10000): Promise<T> {
    const start = performance.now()
    return new Promise((resolve, reject) => {
        const check = () => {
            const value = get()
            if (value) return resolve(value)
            if (performance.now() - start > timeoutMs) return reject(new Error(`tempo esgotado esperando ${what}`))
            requestAnimationFrame(check)
        }
        check()
    })
}
