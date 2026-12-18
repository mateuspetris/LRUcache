import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute, LineBasicMaterial } from 'three'
import { PLATFORM } from '../layout'
import { palette } from '../theme'

// Instead of a table: just the line the blocks rest on (y = 0),
// like the baseline of the page's diagram.
export function Baseline() {
    const geometry = useMemo(() => {
        const half = PLATFORM.width / 2
        const g = new BufferGeometry()
        g.setAttribute('position', new Float32BufferAttribute([-half, 0, 0, half, 0, 0], 3))
        return g
    }, [])
    const material = useMemo(() => new LineBasicMaterial({ color: palette.line, transparent: true, opacity: 0.5 }), [])

    return <lineSegments geometry={geometry} material={material} position={[0, 0, 0.12]} />
}
