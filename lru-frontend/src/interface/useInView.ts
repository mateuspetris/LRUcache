import { useEffect, useState, type RefObject } from 'react'

/**
 * Returns true while the element intersects the viewport (tunable with rootMargin
 * and threshold). With {@code once}, it stays true after the first intersection and stops
 * observing, which suits one-time reveal animations.
 */
export function useInView(
    ref: RefObject<Element | null>,
    { rootMargin = '0px', threshold = 0, once = false }: { rootMargin?: string; threshold?: number; once?: boolean } = {},
) {
    const [inView, setInView] = useState(false)

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const observer = new IntersectionObserver(([entry]) => {
            setInView(entry.isIntersecting)
            if (entry.isIntersecting && once) observer.disconnect()
        }, { rootMargin, threshold })
        observer.observe(el)
        return () => observer.disconnect()
    }, [ref, rootMargin, threshold, once])

    return inView
}
