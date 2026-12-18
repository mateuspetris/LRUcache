// Simple lighting, no studio reflections or cast shadows: volume comes from
// slightly lighter or darker faces, and the hand's outline comes from its own material.
export function Lighting() {
    return (
        <>
            <ambientLight intensity={1.6} />
            <directionalLight position={[-3, 5, 4]} intensity={1.2} />
        </>
    )
}
