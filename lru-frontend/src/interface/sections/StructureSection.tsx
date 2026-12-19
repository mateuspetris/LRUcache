import { useCacheStore } from '../../store/cacheStore.js'
import { Reveal } from '../Reveal'

interface Item { key: string; value: string; position: number }

const W = 1000
const STEP = 128
const CELL = { w: 96, h: 40, y: 56 }
const NODE = { w: 96, h: 56, y: 236 }

const centered = (count: number) => (i: number) => W / 2 + (i - (count - 1) / 2) * STEP - CELL.w / 2

/**
 * HashMap + doubly linked list, drawn from the state the Java backend returned for
 * the playground session. The list order is the order of {@code items} (MRU → LRU), so
 * every playground command updates this diagram too.
 */
export function StructureSection() {
    const items = (useCacheStore(s => s.state?.items) ?? []) as Item[]
    const listX = centered(items.length + 2)
    const nodeX = new Map(items.map((item, i) => [item.key, listX(i + 1)]))
    const keys = items.map(i => i.key).sort()
    const mapX = centered(Math.max(keys.length, 1))

    return (
        <section id="estrutura" className="section structure">
            <Reveal>
                <p className="label">estrutura interna</p>
                <p className="body narrow">
                    Duas estruturas, cada uma fazendo o que faz melhor. O <em>HashMap</em> encontra
                    qualquer entrada direto pela chave. A <em>lista duplamente encadeada</em> guarda
                    a ordem de uso, e mover ou remover um nó é só trocar dois ponteiros.
                </p>
            </Reveal>

            <Reveal className="diagram-wrap">
                <svg className="diagram" viewBox={`0 0 ${W} 360`} role="img"
                    aria-label={`HashMap com ${items.length} chaves apontando para os nós da lista, do mais recente ao menos recente: ${items.map(i => i.key).join(', ') || 'vazia'}`}>
                    <defs>
                        <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                            <path d="M0,1 L7,4 L0,7" className="arrow-head" />
                        </marker>
                    </defs>

                    <text x={40} y={CELL.y - 18} className="diagram-label">hashmap</text>
                    <text x={40} y={NODE.y - 18} className="diagram-label">lista duplamente encadeada</text>

                    {keys.map((key, i) => {
                        const x1 = mapX(i) + CELL.w / 2
                        const x2 = nodeX.get(key)! + NODE.w / 2
                        const y1 = CELL.y + CELL.h
                        const y2 = NODE.y
                        const d = `M ${x1} ${y1} C ${x1} ${y1 + 70}, ${x2} ${y2 - 70}, ${x2} ${y2 - 4}`
                        return <path key={`ref-${key}`} className="ref" style={{ d: `path("${d}")` }} markerEnd="url(#arrow)" />
                    })}

                    {keys.length === 0 && (
                        <text x={W / 2} y={CELL.y + 26} className="diagram-empty">vazio</text>
                    )}
                    {keys.map((key, i) => (
                        <g key={`cell-${key}`} className="moves" style={{ transform: `translate(${mapX(i)}px, ${CELL.y}px)` }}>
                            <rect width={CELL.w} height={CELL.h} className="cell" />
                            <text x={CELL.w / 2} y={26} className="cell-key">{key}</text>
                        </g>
                    ))}

                    {Array.from({ length: items.length + 1 }, (_, i) => {
                        const a = listX(i) + NODE.w
                        const b = listX(i + 1)
                        return (
                            <g key={`link-${i}`} className="links">
                                <line x1={a + 4} y1={NODE.y + 20} x2={b - 4} y2={NODE.y + 20} markerEnd="url(#arrow)" />
                                <line x1={b - 4} y1={NODE.y + 36} x2={a + 4} y2={NODE.y + 36} markerEnd="url(#arrow)" />
                            </g>
                        )
                    })}

                    {[['head', 0], ['tail', items.length + 1]].map(([name, i]) => (
                        <g key={name as string} className="moves" style={{ transform: `translate(${listX(i as number)}px, ${NODE.y}px)` }}>
                            <rect width={NODE.w} height={NODE.h} className="sentinel" />
                            <text x={NODE.w / 2} y={33} className="sentinel-text">{(name as string).toUpperCase()}</text>
                        </g>
                    ))}

                    {items.map(item => (
                        <g key={`node-${item.key}`} className="moves" style={{ transform: `translate(${nodeX.get(item.key)}px, ${NODE.y}px)` }}>
                            <rect width={NODE.w} height={NODE.h} className="node" />
                            <text x={NODE.w / 2} y={28} className="node-key">{item.key}</text>
                            <text x={NODE.w / 2} y={45} className="node-value">{item.value}</text>
                        </g>
                    ))}

                    {items.length > 0 && <>
                        <text x={listX(1) + NODE.w / 2} y={NODE.y + NODE.h + 30} className="end-label">mais recente</text>
                        {items.length > 1 && (
                            <text x={listX(items.length) + NODE.w / 2} y={NODE.y + NODE.h + 30} className="end-label">menos recente</text>
                        )}
                    </>}
                </svg>
            </Reveal>

            <p className="footnote">
                Os comandos do playground mudam este diagrama.
            </p>
        </section>
    )
}
