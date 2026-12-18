import { CanvasTexture, SRGBColorSpace } from 'three'
import { fonts, palette } from '../theme'

const SERIF_FAMILY = 'LRU Serif'
const MONO_FAMILY = 'LRU Mono'
const SIZE = 512

let fontsReady: Promise<void> | null = null

export function loadLabelFonts(): Promise<void> {
    fontsReady ??= Promise.all([
        new FontFace(SERIF_FAMILY, `url(${fonts.serif})`).load(),
        new FontFace(MONO_FAMILY, `url(${fonts.mono})`).load(),
    ]).then(faces => {
        faces.forEach(face => document.fonts.add(face))
    })
    return fontsReady
}

export function createLabelTexture(key: string, value: string): CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = SIZE
    canvas.height = SIZE
    const ctx = canvas.getContext('2d')!

    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'

    ctx.fillStyle = palette.ink
    ctx.font = `${fitSize(ctx, key, 260, SERIF_FAMILY)}px "${SERIF_FAMILY}"`
    ctx.fillText(key, SIZE / 2, SIZE * 0.6)

    ctx.fillStyle = palette.inkSoft
    ctx.letterSpacing = '6px'
    ctx.font = `${fitSize(ctx, value, 68, MONO_FAMILY)}px "${MONO_FAMILY}"`
    ctx.fillText(value, SIZE / 2, SIZE * 0.86)

    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    return texture
}

function fitSize(ctx: CanvasRenderingContext2D, text: string, max: number, family: string) {
    ctx.font = `${max}px "${family}"`
    const width = ctx.measureText(text).width
    const room = SIZE * 0.86
    return width > room ? Math.floor(max * room / width) : max
}
