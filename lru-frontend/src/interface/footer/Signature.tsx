import { useId, useRef, type CSSProperties } from 'react'
import { useInView } from '../useInView'
import { SIGNATURE } from './signaturePaths'

export function Signature({ label }: { label: string }) {
    const ref = useRef<SVGSVGElement>(null)
    const drawn = useInView(ref, { once: true, threshold: 0.6 })
    const maskId = `signature-${useId().replace(/:/g, '')}`
    const { width, height, paths } = SIGNATURE

    return (
        <svg
            ref={ref}
            className={`signature${drawn ? ' is-drawn' : ''}`}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={label}
        >
            <defs>
                <mask id={maskId} maskUnits="userSpaceOnUse">
                    {paths.map((d, i) => (
                        <path key={i} d={d} pathLength={1} className="signature-pen" style={{ '--i': i } as CSSProperties} />
                    ))}
                </mask>
            </defs>
            <g mask={`url(#${maskId})`}>
                {paths.map((d, i) => <path key={i} d={d} className="signature-ink" />)}
            </g>
        </svg>
    )
}
