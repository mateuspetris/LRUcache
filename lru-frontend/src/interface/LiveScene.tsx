import { lazy, Suspense, useCallback, useEffect, useRef } from 'react'
import type { Stage } from '../choreography/stage'
import { createDirector, type Director } from '../choreography/director'
import { useInView } from './useInView'

/**
 * Lazy import: three.js and the scene code are downloaded only when the first
 * scene is about to mount, keeping them out of the initial page bundle.
 */
const CacheScene = lazy(() => import('../scene/CacheScene'))

interface LiveSceneProps {
    /**
     * Called when the scene mounts, with a new director bound to it.
     * May return a cleanup function, called when the scene unmounts.
     */
    onReady: (director: Director) => (() => void) | void
    className?: string
}

/**
 * A 3D scene that only exists while it is near the viewport: it mounts as it
 * approaches, unmounts (freeing the GPU) when it moves away, and renders frames
 * only while actually visible. Every mount gets a fresh director.
 */
export function LiveScene({ onReady, className = '' }: LiveSceneProps) {
    const box = useRef<HTMLDivElement>(null)
    const near = useInView(box, { rootMargin: '60% 0px' })
    const visible = useInView(box)
    const stage = useRef<Stage | null>(null)
    const director = useRef<Director | null>(null)
    const cleanup = useRef<(() => void) | void>(undefined)
    const ready = useRef(onReady)
    useEffect(() => { ready.current = onReady }, [onReady])

    const release = useCallback(() => {
        cleanup.current?.()
        cleanup.current = undefined
        director.current?.dispose()
        director.current = null
    }, [])

    /**
     * Ref callback from CacheScene: receives the stage when the scene mounts and
     * null when it unmounts. Any previous director is released first.
     */
    const bind = useCallback((next: Stage | null) => {
        release()
        stage.current = next
        if (next) {
            director.current = createDirector(() => stage.current)
            cleanup.current = ready.current(director.current)
        }
    }, [release])

    useEffect(() => release, [release])

    return (
        <div ref={box} className={`live-scene ${className}`}>
            {near && (
                <Suspense fallback={<div className="scene-loading">carregando</div>}>
                    <CacheScene ref={bind} active={visible} />
                </Suspense>
            )}
        </div>
    )
}
