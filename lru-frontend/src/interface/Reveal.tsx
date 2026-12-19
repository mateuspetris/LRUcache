import { useRef, type ReactNode } from 'react'
import { useInView } from './useInView'

/**
 * Fades its content in the first time it enters the viewport, and keeps it shown
 * afterwards. Purely visual: the content is in the DOM from the start and scrolling
 * is never blocked.
 */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null)
    const shown = useInView(ref, { threshold: 0.2, once: true })
    return (
        <div ref={ref} className={`reveal ${shown ? 'is-shown' : ''} ${className}`}>
            {children}
        </div>
    )
}
