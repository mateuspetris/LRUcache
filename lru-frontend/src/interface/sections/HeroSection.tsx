import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import handFingers from '../heroHandFingers.json'


const HAND_SRC = '/images/hero-hand-open.webp'

/**
 * Image point that must sit in the gap between the words: the middle finger at its
 * first joint, where the fingers are clearly apart. Passed to CSS as ratios of the
 * image size so the placement holds at any rendered size.
 */
const { width, height, fingers } = handFingers
const middle = fingers.middle.points
const handPlacement = {
    '--hand-ratio': width / height,
    '--hand-cx': middle[1][0] / width,
    '--hand-cy': middle[1][1] / height,
} as CSSProperties

export function HeroSection() {
    const hero = useRef<HTMLElement>(null)
    const gap = useRef<HTMLSpanElement>(null)
    useEffect(() => (hero.current ? followPointer(hero.current) : undefined), [])

    useLayoutEffect(() => (hero.current && gap.current ? anchorToGap(hero.current, gap.current) : undefined), [])

    return (
        <section ref={hero} id="inicio" className="hero" style={handPlacement}>
            <div className="hero-hand" aria-hidden="true">
                <img src={HAND_SRC} alt="" width={width} height={height} decoding="async" />
            </div>

            <header className="hero-title">
                <div className="hero-lockup">
                    <h1>LRU<span ref={gap} className="hero-gap"> </span><em>Cache</em></h1>
                    <p className="hero-note">least recently used</p>
                </div>
            </header>

            <span className="scroll-cue" aria-hidden="true">↓</span>
        </section>
    )
}

/**
 * Writes the center of the gap between the words into --hand-anchor-x (px, relative
 * to the hero). Recomputed on resize and once the web font finishes loading, since
 * the fallback font has different word widths.
 */
function anchorToGap(hero: HTMLElement, gap: HTMLElement) {
    const update = () => {
        const g = gap.getBoundingClientRect()
        const h = hero.getBoundingClientRect()
        hero.style.setProperty('--hand-anchor-x', `${(g.left + g.width / 2 - h.left).toFixed(1)}px`)
    }
    update()
    document.fonts.ready.then(update)
    const observer = new ResizeObserver(update)
    observer.observe(hero)
    return () => observer.disconnect()
}

const SHIFT = 12

/**
 * Parallax: writes the pointer position (-1 to 1, scaled by SHIFT) into CSS variables,
 * and CSS moves the hand. Updates are batched per animation frame, and the effect is
 * skipped entirely for visitors who prefer reduced motion. Returns the effect cleanup.
 */
function followPointer(hero: HTMLElement) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    let frame = 0
    const onMove = (e: PointerEvent) => {
        const box = hero.getBoundingClientRect()
        const x = ((e.clientX - box.left) / box.width) * 2 - 1
        const y = ((e.clientY - box.top) / box.height) * 2 - 1
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
            hero.style.setProperty('--hand-x', `${(x * SHIFT).toFixed(1)}px`)
            hero.style.setProperty('--hand-y', `${(y * SHIFT).toFixed(1)}px`)
        })
    }
    const onLeave = () => {
        hero.style.setProperty('--hand-x', '0px')
        hero.style.setProperty('--hand-y', '0px')
    }

    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerleave', onLeave)
    return () => {
        hero.removeEventListener('pointermove', onMove)
        hero.removeEventListener('pointerleave', onLeave)
        cancelAnimationFrame(frame)
    }
}
