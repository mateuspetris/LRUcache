import { Color, MeshLambertMaterial } from 'three'
import { palette } from '../theme'

const RIM_POWER = 2.6
const RIM_STRENGTH = 0.95

export function createHandMaterial() {
    const material = new MeshLambertMaterial({ color: palette.handFill })
    const rimColor = new Color(palette.handRim)

    material.onBeforeCompile = shader => {
        shader.uniforms.rimColor = { value: rimColor }
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;')
            .replace(
                '#include <opaque_fragment>',
                `float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
                float rim = pow(1.0 - facing, ${RIM_POWER.toFixed(2)}) * ${RIM_STRENGTH.toFixed(2)};
                outgoingLight = mix(outgoingLight, rimColor, clamp(rim, 0.0, 1.0));
                #include <opaque_fragment>`,
            )
    }
    return material
}
