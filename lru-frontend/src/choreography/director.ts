import gsap from 'gsap'
import type { Object3D } from 'three'
import type { CacheEntry } from '../scene/types'
import { createRequestQueue } from '../api/requestQueue'
import type { Stage } from './stage'
import { planBatch, type SceneEvent, type Step } from './plan'
import { reorder } from './reorder'
import { moveBlockTimeline } from './moveBlock'
import {
    discardGesture, insertGesture, refuseGesture, searchGesture, settleTimeline, sweepGesture,
} from './gestures'

export interface BackendState {
    items: { key: string; value: string; position: number }[]
}

export interface Batch {
    id: number
    events: SceneEvent[]
}

export interface Director {
    enqueue(batch: Batch, state: BackendState | null): Promise<void>
    dispose(): void
}

export function createDirector(getStage: () => Stage | null): Director {
    const enqueueTask = createRequestQueue()
    let pending = 0
    let disposed = false
    const running = new Map<gsap.core.Timeline, () => void>()

    const play = (tl: gsap.core.Timeline) => new Promise<void>(resolve => {
        if (disposed) { tl.kill(); resolve(); return }
        if (prefersReducedMotion()) { tl.progress(1).kill(); resolve(); return }
        tl.timeScale(Math.min(1 + 0.6 * Math.max(0, pending - 1), 3))
        running.set(tl, resolve)
        tl.eventCallback('onComplete', () => { running.delete(tl); resolve() })
    })

    const schedule = (task: (stage: Stage) => Promise<void>) => {
        pending++
        const run = enqueueTask(async () => {
            const stage = await waitFor(getStage, () => disposed)
            if (stage && !disposed) await task(stage)
        })
        return run
            .catch(error => console.warn('[director]', error))
            .finally(() => { pending-- })
    }

    return {
        enqueue: (batch, state) => schedule(async stage => {
            const target = state ? toEntries(state) : stage.entries()
            try {
                for (const step of planBatch(batch.events)) {
                    await playStep(stage, step, target, play)
                }
            } finally {
                if (!disposed) await settle(stage, target, play)
            }
        }),

        dispose: () => {
            disposed = true
            running.forEach((resolve, tl) => { tl.kill(); resolve() })
            running.clear()
        },
    }
}

type Play = (tl: gsap.core.Timeline) => Promise<void>

async function playStep(stage: Stage, step: Step, target: CacheEntry[], play: Play) {
    if (step.kind === 'snapshot') {
        stage.setEntries(target)
        return
    }

    const hand = await stage.waitForHand()
    const shown = sorted(stage.entries())
    const indexOf = (key: string) => shown.findIndex(e => e.key === key)

    switch (step.kind) {
        case 'refuse':
            await play(refuseGesture(hand))
            return

        case 'search':
            await play(searchGesture(hand, shown.length))
            return

        case 'pick': {
            const from = indexOf(step.key)
            if (from < 0) return
            const to = step.toFront ? 0 : from
            const after = reorder(shown, from, to).map(e =>
                e.key === step.key && step.newValue !== undefined ? { ...e, value: step.newValue } : e)
            await play(moveBlockTimeline({
                hand,
                block: blockOf(stage, step.key),
                from, to,
                shifts: shiftsFor(stage, shown, after, step.key),
                onLifted: step.newValue === undefined ? undefined : () => {
                    stage.setEntries(stage.entries().map(e => e.key === step.key ? { ...e, value: step.newValue! } : e))
                },
            }))
            stage.setEntries(after)
            return
        }

        case 'evict':
        case 'remove': {
            const from = indexOf(step.key)
            if (from < 0) return
            await play(discardGesture(hand, blockOf(stage, step.key), from, step.kind === 'evict' ? 'right' : 'back'))
            stage.setEntries(shown.filter(e => e.key !== step.key))
            return
        }

        case 'insert': {
            if (indexOf(step.key) >= 0) return
            const incoming: CacheEntry = { key: step.key, value: step.value, position: 0, incoming: true }
            stage.setEntries([...shown, incoming])
            const block = await stage.waitForBlock(step.key)
            const after = [incoming, ...shown].map((e, position) => ({ ...e, position, incoming: false }))
            await play(insertGesture(hand, block, shiftsFor(stage, shown, after, step.key)))
            stage.setEntries(after)
            return
        }

        case 'sweep': {
            const blocks = shown.map(e => stage.block(e.key)).filter((b): b is Object3D => !!b)
            await play(sweepGesture(hand, blocks))
            stage.setEntries([])
            return
        }
    }
}

async function settle(stage: Stage, target: CacheEntry[], play: Play) {
    const targetKeys = new Set(target.map(e => e.key))
    const shown = stage.entries()

    const extra = shown.filter(e => !targetKeys.has(e.key)).map(e => stage.block(e.key)).filter((b): b is Object3D => !!b)
    if (extra.length) {
        await play(gsap.timeline().to(extra.map(b => b.scale), { x: 0, y: 0, z: 0, duration: 0.35, ease: 'power2.in' }))
    }

    const shownKeys = new Set(shown.map(e => e.key))
    const missing = target.filter(e => !shownKeys.has(e.key))
    if (missing.length || extra.length) {
        stage.setEntries([
            ...shown.filter(e => targetKeys.has(e.key)),
            ...missing.map(e => ({ ...e, incoming: true })),
        ])
        await Promise.all(missing.map(e => stage.waitForBlock(e.key)))
    }

    const targets = target
        .map(e => ({ block: stage.block(e.key), position: e.position }))
        .filter((t): t is { block: Object3D; position: number } => !!t.block)
    const tl = settleTimeline(targets)
    if (tl.getChildren().length) await play(tl)

    stage.setEntries(target)
}

function shiftsFor(stage: Stage, before: CacheEntry[], after: CacheEntry[], moving: string) {
    return after
        .filter(e => {
            if (e.key === moving) return false
            const was = before.findIndex(b => b.key === e.key)
            return was >= 0 && was !== e.position   // existed before and changed place
        })
        .map(e => ({ block: blockOf(stage, e.key), to: e.position }))
}

function blockOf(stage: Stage, key: string) {
    const block = stage.block(key)
    if (!block) throw new Error(`bloco não encontrado na cena: ${key}`)
    return block
}

const sorted = (entries: CacheEntry[]) => [...entries].sort((a, b) => a.position - b.position)

const toEntries = (state: BackendState): CacheEntry[] =>
    state.items.map(item => ({ key: item.key, value: item.value, position: item.position }))

// Created once; .matches keeps reflecting changes to the system setting.
const reducedMotion = typeof matchMedia !== 'undefined'
    ? matchMedia('(prefers-reduced-motion: reduce)')
    : null
const prefersReducedMotion = () => reducedMotion?.matches ?? false

function waitFor<T>(get: () => T | null, cancelled: () => boolean): Promise<T | null> {
    return new Promise(resolve => {
        const check = () => {
            if (cancelled()) return resolve(null)
            const value = get()
            if (value) return resolve(value)
            requestAnimationFrame(check)
        }
        check()
    })
}
