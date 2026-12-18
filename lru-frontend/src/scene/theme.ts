const palettes = {
    paper: {
        background: '#efece6',
        face: '#f6f3ee',
        line: '#3b3731',
        handFill: '#e2ddd4',
        handRim: '#3b3731',
        ink: '#3b3731',
        inkSoft: '#7b746a',
    },
    graphite: {
        background: '#141414',
        face: '#202020',
        line: '#a3a3a3',
        handFill: '#262626',
        handRim: '#e5e2da',
        ink: '#f5f5f2',
        inkSoft: '#a3a3a3',
    },
} as const

type ThemeName = keyof typeof palettes

const current = (typeof document !== 'undefined' ? document.documentElement.dataset.theme : undefined) as ThemeName | undefined

export const palette = palettes[current && current in palettes ? current : 'paper']

export const fonts = {
    serif: '/fonts/InstrumentSerif-Regular.ttf',
    mono: '/fonts/IBMPlexMono-Regular.ttf',
} as const
