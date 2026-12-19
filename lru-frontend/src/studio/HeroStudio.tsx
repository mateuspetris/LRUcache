import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Matrix4, Quaternion, Vector3, type Camera } from 'three'
import { Lighting } from '../scene/Stage/Lighting'
import { SculpturalHand } from '../scene/Hand/SculpturalHand'
import type { BuiltHand } from '../scene/Hand/handModel'
import { FINGERS, toPoseState, type HandPose } from '../scene/Hand/handRig'

const OPEN_WIDE: HandPose = {
    wrist: { flex: 0, tilt: 0 },
    fingers: {
        thumb:  { flex: [-0.1, 0.08, 0.06], spread: 0.22 },
        index:  { flex: [0.06, 0.07, 0.04], spread: 0.09 },
        middle: { flex: [0.06, 0.07, 0.04], spread: 0.01 },
        ring:   { flex: [0.08, 0.08, 0.05], spread: -0.08 },
        pinky:  { flex: [0.10, 0.10, 0.06], spread: -0.17 },
    },
}

const UPRIGHT = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3(-1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, -1, 0)),
)

const YAW = 0.32

const FINGER_RADIUS = 0.085

const ENTRANCE_MS = 2600

export interface FingerShape { points: [number, number][]; r: number }
export interface HeroFingers { width: number; height: number; fingers: Record<string, FingerShape> }

declare global {
    interface Window { __heroImage?: string; __heroFingers?: HeroFingers; __heroError?: string }
}

export function HeroStudio() {
    const hand = useRef<BuiltHand>(null)
    /**
     * {@code flat} disables tone mapping so the rendered colors match the CSS palette exactly;
     * {@code preserveDrawingBuffer} keeps the last frame readable for the export.
     */
    return (
        <Canvas
            flat
            dpr={2}
            gl={{ alpha: true, preserveDrawingBuffer: true }}
            camera={{ position: [0, 0.25, 6.5], fov: 30, near: 0.1, far: 50 }}
            onCreated={({ camera, gl }) => { camera.lookAt(0, 0.25, 0); gl.setClearColor(0x000000, 0) }}
        >
            <Lighting />
            <Suspense fallback={null}>
                <SculpturalHand ref={hand} />
            </Suspense>
            <Capture hand={hand} />
        </Canvas>
    )
}

function Capture({ hand }: { hand: React.RefObject<BuiltHand | null> }) {
    const { camera, gl } = useThree()

    useEffect(() => {
        let cancelled = false
        const run = async () => {
            const built = await waitFor(() => hand.current)
            await sleep(ENTRANCE_MS)
            if (cancelled) return
            pose(built)
            await sleep(500)
            if (cancelled) return
            const crop = cropBox(gl.domElement)
            window.__heroFingers = projectFingers(built, camera, gl.domElement, crop)
            window.__heroImage = exportCrop(gl.domElement, crop)
        }
        run().catch(error => { window.__heroError = String(error) })
        return () => { cancelled = true }
    }, [hand, camera, gl])

    return null
}

function pose(hand: BuiltHand) {
    const { rig } = hand
    rig.motion.idle = 0
    rig.root.position.set(0, 0, 0)
    rig.root.quaternion.copy(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), YAW).multiply(UPRIGHT))
    Object.assign(rig.pose, toPoseState(OPEN_WIDE))
}

interface Box { x: number; y: number; w: number; h: number }

function cropBox(source: HTMLCanvasElement): Box {
    const { width, height } = source
    const data = pixels(source)
    let minX = width, minY = height, maxX = 0, maxY = 0
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] > 6) {
                if (x < minX) minX = x
                if (x > maxX) maxX = x
                if (y < minY) minY = y
                if (y > maxY) maxY = y
            }
        }
    }
    const pad = 24
    const x = Math.max(0, minX - pad), y = Math.max(0, minY - pad)
    return { x, y, w: Math.min(width, maxX + pad) - x, h: Math.min(height, maxY + pad) - y }
}

function projectFingers(hand: BuiltHand, camera: Camera, canvas: HTMLCanvasElement, crop: Box): HeroFingers {
    hand.rig.root.updateWorldMatrix(true, true)
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
    const toPx = (world: Vector3): [number, number] => {
        const ndc = world.clone().project(camera)
        return [
            Math.round(((ndc.x + 1) / 2) * canvas.width - crop.x),
            Math.round(((1 - ndc.y) / 2) * canvas.height - crop.y),
        ]
    }
    const fingers: Record<string, FingerShape> = {}
    for (const name of FINGERS) {
        const world = [...hand.rig.joints[name].map(j => j.bone), hand.rig.tips[name]]
            .map(o => o.getWorldPosition(new Vector3()))
        const points = world.map(toPx)
        const [a, b] = [toPx(world[1]), toPx(world[1].clone().addScaledVector(right, FINGER_RADIUS))]
        fingers[name] = { points, r: Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])) }
    }
    return { width: crop.w, height: crop.h, fingers }
}

function exportCrop(source: HTMLCanvasElement, { x, y, w, h }: Box) {
    const out = document.createElement('canvas')
    out.width = w
    out.height = h
    out.getContext('2d')!.drawImage(source, x, y, w, h, 0, 0, w, h)
    return out.toDataURL('image/webp', 0.92)
}

function pixels(source: HTMLCanvasElement) {
    const copy = document.createElement('canvas')
    copy.width = source.width
    copy.height = source.height
    const ctx = copy.getContext('2d')!
    ctx.drawImage(source, 0, 0)
    return ctx.getImageData(0, 0, source.width, source.height).data
}

function waitFor<T>(get: () => T | null | undefined, timeoutMs = 15000): Promise<T> {
    const start = performance.now()
    return new Promise((resolve, reject) => {
        const check = () => {
            const value = get()
            if (value) return resolve(value)
            if (performance.now() - start > timeoutMs) return reject(new Error('tempo esgotado'))
            requestAnimationFrame(check)
        }
        check()
    })
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
