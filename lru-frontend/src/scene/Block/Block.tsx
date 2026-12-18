import { useEffect, useMemo, useState, type Ref } from 'react'
import type { Group } from 'three'
import { BLOCK_SIZE } from '../layout'
import { blockEdges, blockGeometry, blockMaterial, edgeMaterial } from './blockResources'
import { createLabelTexture, loadLabelFonts } from './labelTexture'

interface BlockProps {
    entryKey: string
    value: string
    position: [number, number, number]
    hidden?: boolean
    ref?: Ref<Group>
}

const FACE_Z = BLOCK_SIZE / 2 + 0.0015
const LABEL_SIZE = BLOCK_SIZE * 0.92

export function Block({ entryKey, value, position, hidden = false, ref }: BlockProps) {
    const fontsReady = useLabelFonts()

    return (
        <group ref={ref} position={position} scale={hidden ? 0 : 1}>
            <mesh geometry={blockGeometry} material={blockMaterial} />
            <lineSegments geometry={blockEdges} material={edgeMaterial} />
            {fontsReady && <BlockLabel entryKey={entryKey} value={value} />}
        </group>
    )
}

function useLabelFonts() {
    const [ready, setReady] = useState(false)
    useEffect(() => {
        let alive = true
        loadLabelFonts().then(() => { if (alive) setReady(true) })
        return () => { alive = false }
    }, [])
    return ready
}

function BlockLabel({ entryKey, value }: { entryKey: string; value: string }) {
    const texture = useMemo(() => createLabelTexture(entryKey, value), [entryKey, value])
    useEffect(() => () => texture.dispose(), [texture])

    return (
        <mesh position={[0, 0, FACE_Z]}>
            <planeGeometry args={[LABEL_SIZE, LABEL_SIZE]} />
            <meshBasicMaterial
                map={texture}
                transparent
                polygonOffset
                polygonOffsetFactor={-1}
            />
        </mesh>
    )
}
