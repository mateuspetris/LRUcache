import { Bone, Group, Matrix4, Object3D, Quaternion, Vector3, type Material, type SkinnedMesh } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { applyPose, FINGERS, toPoseState, type FingerName, type HandPose, type HandRig, type Joint } from './handRig'

// Bone names following the WebXR Hand standard.
const BONE_NAMES: Record<FingerName, string[]> = {
    thumb:  ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'],
    index:  ['index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip'],
    middle: ['middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip'],
    ring:   ['ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip'],
    pinky:  ['pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'],
}

// Which bones of each chain flex. The thumb bends from the metacarpal
const FLEX_FROM: Record<FingerName, number> = { thumb: 0, index: 1, middle: 1, ring: 1, pinky: 1 }

export interface BuildOptions {
    length: number
    material: Material
    gripPose: HandPose
}

export interface BuiltHand {
    rig: HandRig
    gripYaw: number
    gripSpan: number
}

export function buildHand(source: Object3D, options: BuildOptions): BuiltHand {
    const model = cloneSkinned(source)

    model.traverse(obj => {
        const mesh = obj as SkinnedMesh
        if (mesh.isSkinnedMesh) {
            mesh.material = options.material
            mesh.frustumCulled = false
        }
    })

    const bone = (name: string) => {
        const found = model.getObjectByName(name)
        if (!(found instanceof Bone)) throw new Error(`osso ausente no modelo da mão: ${name}`)
        return found
    }

    // model axes, derived from the bone positions
    model.updateMatrixWorld(true)
    const at = (name: string) => bone(name).getWorldPosition(new Vector3())

    const wristPos = at('wrist')
    const forward = at('middle-finger-tip').sub(wristPos).normalize()
    const thumbSide = at('index-finger-phalanx-proximal')
        .sub(at('pinky-finger-phalanx-proximal')).normalize()
    const palmNormal = new Vector3().crossVectors(thumbSide, forward).normalize()
    thumbSide.crossVectors(forward, palmNormal).normalize()

    const modelBasis = new Matrix4().makeBasis(thumbSide, palmNormal, forward)
    const targetBasis = new Matrix4().makeBasis(new Vector3(-1, 0, 0), new Vector3(0, -1, 0), new Vector3(0, 0, -1))
    const align = new Quaternion().setFromRotationMatrix(targetBasis.multiply(modelBasis.transpose()))

    const handLength = at('middle-finger-tip').distanceTo(wristPos)
    const scale = options.length / handLength

    const normalized = new Group()
    normalized.name = 'hand-normalized'
    normalized.quaternion.copy(align)
    normalized.scale.setScalar(scale)
    normalized.position.copy(wristPos).applyQuaternion(align).multiplyScalar(-scale)
    normalized.add(model)

    const wrist = new Group()
    wrist.name = 'hand-wrist'
    wrist.add(normalized)

    const gripOffset = new Group()
    gripOffset.name = 'hand-grip-offset'
    gripOffset.add(wrist)

    const idle = new Group()
    idle.name = 'hand-idle'
    idle.add(gripOffset)

    const root = new Group()
    root.name = 'hand-root'
    root.rotation.order = 'YXZ'
    root.add(idle)
    root.updateMatrixWorld(true)

    // hierarchy: each bone becomes a child of the previous one
    const wristBone = bone('wrist')
    for (const name of FINGERS) {
        let parent: Object3D = wristBone
        for (const boneName of BONE_NAMES[name]) {
            const b = bone(boneName)
            parent.attach(b)
            parent = b
        }
    }
    root.updateMatrixWorld(true)

    // axes of each joint
    const towardPinky = new Vector3(1, 0, 0)
    const palmDown = new Vector3(0, -1, 0)
    const towardThumb = new Vector3(-1, 0, 0)
    const thumbBend = palmDown.clone().multiplyScalar(0.55).add(towardPinky.clone().multiplyScalar(0.85)).normalize()

    const joints = {} as HandRig['joints']
    const tips = {} as HandRig['tips']

    for (const name of FINGERS) {
        const names = BONE_NAMES[name]
        const first = FLEX_FROM[name]
        const bend = name === 'thumb' ? thumbBend : palmDown

        const chain = [0, 1, 2].map(i => {
            const b = bone(names[first + i])
            const next = bone(names[first + i + 1])
            const dir = next.getWorldPosition(new Vector3()).sub(b.getWorldPosition(new Vector3())).normalize()

            const toLocal = b.getWorldQuaternion(new Quaternion()).invert()
            const flexAxis = new Vector3().crossVectors(dir, bend).normalize().applyQuaternion(toLocal)
            const spreadAxis = new Vector3().crossVectors(dir, towardThumb).normalize().applyQuaternion(toLocal)

            return { bone: b, bind: b.quaternion.clone(), flexAxis, spreadAxis } satisfies Joint
        }) as [Joint, Joint, Joint]

        joints[name] = chain
        tips[name] = bone(names[names.length - 1])
    }

    const rig: HandRig = {
        root,
        idle,
        wrist,
        joints,
        tips,
        pose: toPoseState(options.gripPose),
        motion: { idle: 1 },
    }

    // grip point: halfway between the thumb and the fingers, in the GRIP pose
    applyPose(rig)
    root.updateMatrixWorld(true)
    const inOffsetSpace = (o: Object3D) => gripOffset.worldToLocal(o.getWorldPosition(new Vector3()))

    const thumbTip = inOffsetSpace(tips.thumb)
    const fingerTips = inOffsetSpace(tips.index).add(inOffsetSpace(tips.middle)).multiplyScalar(0.5)
    const grip = thumbTip.clone().add(fingerTips).multiplyScalar(0.5)
    gripOffset.position.copy(grip).multiplyScalar(-1)

    const pinch = fingerTips.clone().sub(thumbTip)
    const gripYaw = Math.PI - Math.atan2(pinch.x, pinch.z)

    return { rig, gripYaw, gripSpan: thumbTip.distanceTo(fingerTips) }
}
