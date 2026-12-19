import { useEffect, useId, useRef, useState } from 'react'
import { KEY_MAX_LENGTH, VALUE_MAX_LENGTH } from '../store/types'

const COMMANDS = [
    ['put', 'guarda um valor em uma chave. Se a chave já existe, troca o valor.'],
    ['get', 'lê uma chave e a torna a mais recente.'],
    ['delete', 'remove uma chave.'],
    ['clear', 'esvazia o cache.'],
] as const

export function PlaygroundHelp() {
    const [open, setOpen] = useState(false)
    const root = useRef<HTMLDivElement>(null)
    const button = useRef<HTMLButtonElement>(null)
    const panelId = useId()

    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return
            setOpen(false)
            button.current?.focus()
        }
        const onPointer = (e: PointerEvent) => {
            if (!root.current?.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener('keydown', onKey)
        document.addEventListener('pointerdown', onPointer)
        return () => {
            document.removeEventListener('keydown', onKey)
            document.removeEventListener('pointerdown', onPointer)
        }
    }, [open])

    return (
        <div ref={root} className="help">
            <button
                ref={button}
                type="button"
                className="help-toggle"
                aria-label="como usar"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen(o => !o)}
            >
                i
            </button>
            <div id={panelId} className="help-panel" role="region" aria-label="como usar" hidden={!open}>
                <dl>
                    {COMMANDS.map(([name, text]) => (
                        <div key={name}>
                            <dt>{name}</dt>
                            <dd>{text}</dd>
                        </div>
                    ))}
                </dl>
                <p>Chaves só com letras (até {KEY_MAX_LENGTH}). Valores só com números (até {VALUE_MAX_LENGTH} dígitos).</p>
                <p>Cabem 5 entradas. Quando chega a sexta, a menos recente sai.</p>
            </div>
        </div>
    )
}
