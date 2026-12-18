import { Quaternion, type Bone, type Object3D, type Vector3 } from 'three'
import { FINGERS, toPoseState, type FingerName, type HandPose, type PoseState } from './pose'

// Hand reference frame
export { FINGERS, toPoseState, type FingerName, type FingerPose, type HandPose, type PoseState } from './pose'

// Joints
export interface Joint {
    bone: Bone
    bind: Quaternion
    flexAxis: Vector3
    spreadAxis: Vector3
}

export interface HandRig {
    root: Object3D
    idle: Object3D
    wrist: Object3D
    joints: Record<FingerName, [Joint, Joint, Joint]>
    pose: PoseState
    motion: { idle: number }
    tips: Record<FingerName, Object3D>
}

// Called every frame: applies the current pose and the idle motion
export function tickHand(rig: HandRig, time: number) {
    applyPose(rig)
    const k = rig.motion.idle
    rig.idle.position.y = Math.sin(time * 0.8) * 0.012 * k
    rig.idle.rotation.z = Math.sin(time * 0.5) * 0.008 * k
}

// Puts the hand in the rest position and pose, without animation
export function placeHand(
    rig: HandRig,
    placement: { position: [number, number, number]; pitch: number; yaw: number },
    pose: HandPose,
) {
    rig.root.position.set(...placement.position)
    rig.root.rotation.set(placement.pitch, placement.yaw, 0)
    Object.assign(rig.pose, toPoseState(pose))
}

const qFlex = new Quaternion()
const qSpread = new Quaternion()

export function applyPose(rig: HandRig) {
    const p = rig.pose
    rig.wrist.rotation.set(-p.wristFlex, 0, p.wristTilt)

    for (const name of FINGERS) {
        const chain = rig.joints[name]
        for (let i = 0; i < 3; i++) {
            const joint = chain[i]
            qFlex.setFromAxisAngle(joint.flexAxis, p[`${name}${i}`])
            joint.bone.quaternion.copy(joint.bind)
            if (i === 0) {
                qSpread.setFromAxisAngle(joint.spreadAxis, p[`${name}Spread`])
                joint.bone.quaternion.multiply(qSpread)
            }
            joint.bone.quaternion.multiply(qFlex)
        }
    }
}
