import { useCallback, useEffect, useRef, useState } from 'react'
import type { Director } from '../../choreography/director'
import { LiveScene } from '../LiveScene'
import { Reveal } from '../Reveal'
import { useInView } from '../useInView'
import { runDemo, type Caption } from '../demo/demoScript'

/**
 * Self-running demonstration: a scripted sequence of real backend calls (on a
 * separate demo session) animated in its own scene, with a caption per step.
 */
export function DemoSection() {
    const section = useRef<HTMLElement>(null)
    const visible = useInView(section, { threshold: 0.45 })

    const visibleRef = useRef(visible)
    useEffect(() => { visibleRef.current = visible }, [visible])
    const [caption, setCaption] = useState<Caption | null>(null)

    const onReady = useCallback((director: Director) =>
        runDemo({ director, isVisible: () => visibleRef.current, onCaption: setCaption }), [])

    return (
        <section id="demonstracao" ref={section} className="section demo">
            <Reveal>
                <p className="label">demonstração</p>
            </Reveal>
            <LiveScene className="demo-scene" onReady={onReady} />
            <p className="caption" aria-live="polite">
                {caption && <><span className="caption-title">{caption.title}</span>{caption.detail}</>}
            </p>
        </section>
    )
}
