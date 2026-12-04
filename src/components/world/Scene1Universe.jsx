import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'

/**
 * Scene 1 (0, 0, 0): Welcome / Audio Universe
 * Deep forest metallic core, crisp emerald harmonic lattice,
 * champagne-gold secondary orbital ring, and expanding floor ripples.
 */
export function Scene1Universe({ scrollProgressRef }) {
  const groupRef = useRef(null)
  const coreGeoRef = useRef(null)
  const wireMeshRef = useRef(null)
  const wireMatRef = useRef(null)
  const ring1Ref = useRef(null)
  const ring2Ref = useRef(null)
  const ring3Ref = useRef(null)
  const pulseRing1Ref = useRef(null)
  const pulseRing2Ref = useRef(null)
  const basePositionsRef = useRef(null)

  useEffect(() => {
    const geo = coreGeoRef.current
    if (!geo) return
    basePositionsRef.current = new Float32Array(geo.attributes.position.array)
    if (wireMeshRef.current) {
      wireMeshRef.current.geometry = geo
    }
  }, [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    const scrollP = scrollProgressRef?.current ?? 0
    const geo = coreGeoRef.current
    const basePositions = basePositionsRef.current

    if (geo && basePositions) {
      const posAttr = geo.attributes.position
      const arr = posAttr.array
      const amp = 0.12 + 0.06 * Math.sin(t * 1.3) + Math.min(0.25, scrollP * 0.4)

      for (let i = 0; i < arr.length; i += 3) {
        const bx = basePositions[i]
        const by = basePositions[i + 1]
        const bz = basePositions[i + 2]
        const len = Math.sqrt(bx * bx + by * by + bz * bz) || 1
        const nx = bx / len
        const ny = by / len
        const nz = bz / len

        const wave =
          Math.sin(nx * 3.4 + t * 1.7) *
          Math.cos(ny * 2.9 - t * 1.25) *
          Math.sin(nz * 2.6 + t * 0.95)
        const disp = 1 + wave * amp
        arr[i] = bx * disp
        arr[i + 1] = by * disp
        arr[i + 2] = bz * disp
      }
      posAttr.needsUpdate = true
      geo.computeVertexNormals()
    }

    if (groupRef.current) {
      groupRef.current.rotation.y = t * 0.2 + scrollP * 2.2
      groupRef.current.rotation.x = Math.sin(t * 0.4) * 0.08 + scrollP * 0.35
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.32
      ring1Ref.current.rotation.x = 0.72 + scrollP * 0.5
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 0.24
      ring2Ref.current.rotation.y = 0.65 - scrollP * 0.4
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x = -0.45 + Math.sin(t * 0.5) * 0.12
      ring3Ref.current.rotation.z = t * 0.16
    }

    if (wireMatRef.current) {
      wireMatRef.current.opacity = 0.4 + 0.16 * Math.sin(t * 1.8)
    }

    const p1 = (t * 0.35) % 1
    const p2 = (t * 0.35 + 0.5) % 1
    if (pulseRing1Ref.current) {
      const s = 1 + p1 * 5.2
      pulseRing1Ref.current.scale.set(s, s, 1)
      pulseRing1Ref.current.material.opacity = (1 - p1) * 0.38
    }
    if (pulseRing2Ref.current) {
      const s = 1 + p2 * 5.2
      pulseRing2Ref.current.scale.set(s, s, 1)
      pulseRing2Ref.current.material.opacity = (1 - p2) * 0.38
    }
  })

  return (
    <group position={[0, 0, 0]}>
      <Float speed={1.4} rotationIntensity={0.08} floatIntensity={0.28}>
        <group ref={groupRef} position={[0, 1.65, 0]}>
          {/* Deep Forest Reflective Core */}
          <mesh castShadow>
            <icosahedronGeometry ref={coreGeoRef} args={[1.65, 4]} />
            <meshStandardMaterial
              color="#1D2921"
              roughness={0.28}
              metalness={0.72}
              envMapIntensity={1.3}
              flatShading
            />
          </mesh>

          {/* High-Contrast Bright Emerald Wireframe Lattice */}
          <mesh ref={wireMeshRef} scale={1.018}>
            <meshBasicMaterial
              ref={wireMatRef}
              color="#C2E5AD"
              wireframe
              transparent
              opacity={0.44}
            />
          </mesh>

          {/* Primary Emerald Orbital Ring */}
          <mesh ref={ring1Ref}>
            <torusGeometry args={[2.35, 0.016, 12, 110]} />
            <meshBasicMaterial color="#A8D5A0" transparent opacity={0.68} />
          </mesh>

          {/* Subtle Champagne-Gold Accent Halo */}
          <mesh ref={ring2Ref}>
            <torusGeometry args={[2.82, 0.012, 12, 110]} />
            <meshBasicMaterial color="#D6B978" transparent opacity={0.44} />
          </mesh>

          {/* Muted Forest Outer Ring */}
          <mesh ref={ring3Ref}>
            <torusGeometry args={[3.32, 0.01, 12, 110]} />
            <meshBasicMaterial color="#59685B" transparent opacity={0.38} />
          </mesh>
        </group>
      </Float>

      <mesh ref={pulseRing1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.31, 0]}>
        <ringGeometry args={[0.92, 1.0, 64]} />
        <meshBasicMaterial color="#A8D5A0" transparent opacity={0.34} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={pulseRing2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.31, 0]}>
        <ringGeometry args={[0.92, 1.0, 64]} />
        <meshBasicMaterial color="#A8D5A0" transparent opacity={0.34} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
