import { useEffect, useState } from 'react'

/**
 * Fixed shortcuts on the left edge: a house icon for the top and a bar per section.
 * Each one is a plain anchor (smooth scrolling comes from CSS); the active bar is
 * the section currently crossing the middle of the viewport.
 */
const SECTIONS = [
    { id: 'inicio', label: 'início' },
    { id: 'intro', label: 'introdução' },
    { id: 'demonstracao', label: 'demonstração' },
    { id: 'experimente', label: 'experimente' },
    { id: 'estrutura', label: 'estrutura interna' },
] as const

export function SectionNav() {
    const [active, setActive] = useState<string | null>(null)

    useEffect(() => {
        const elements = SECTIONS
            .map(s => document.getElementById(s.id))
            .filter((el): el is HTMLElement => el !== null)

        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) setActive(entry.target.id)
                else setActive(current => (current === entry.target.id ? null : current))
            }
        }, { rootMargin: '-50% 0px -50% 0px' })

        elements.forEach(el => observer.observe(el))
        return () => observer.disconnect()
    }, [])

    return (
        <nav className="section-nav" aria-label="seções">
            {SECTIONS.map(s => (
                <a
                    key={s.id}
                    href={`#${s.id}`}
                    className={s.id === active ? 'is-active' : undefined}
                    aria-current={s.id === active ? 'true' : undefined}
                >
                    {s.id === 'inicio' ? <HomeIcon /> : <span className="section-nav-bar" aria-hidden="true" />}
                    <span className="section-nav-label">{s.label}</span>
                </a>
            ))}
        </nav>
    )
}

function HomeIcon() {
    return (
        <svg className="section-nav-home" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2.5 7.5 8 3l5.5 4.5M4 6.5V13h8V6.5" />
        </svg>
    )
}
