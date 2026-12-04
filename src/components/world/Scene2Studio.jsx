import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'

const BAR_COUNT = 40

/**
 * Scene 2 (16, 0, -18): Voice Studio
 * Deep forest & emerald condenser microphone with subtle champagne trim + instanced waveform bars.
 */
export function Scene2Studio({
  isRecording = false,
  meterLevel = 0,
  hasAudio = false,
  onToggleRecord,
}) {
  const micRef = useRef(null)
  const barsRef = useRef(null)
  const baffleRef = useRef(null)
  const [hovered, setHovered] = useState(false)

  const dummy = useMemo(() => new THREE.Object3D(), [])
  const barSeeds = useMemo(
    () =>
      Array.from({ length: BAR_COUNT }).map((_, i) => {
        const angle = ((i / (BAR_COUNT - 1)) - 0.5) * Math.PI * 0.95
        const radius = 4.2
        return {
          x: Math.sin(angle) * radius,
          z: -Math.cos(angle) * radius + 1.4,
          rotY: -angle,
          phase: i * 0.38,
        }
      }),
    [],
  )

  const smoothedEnergy = useRef(0)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    const targetEnergy = isRecording
      ? Math.max(0.18, meterLevel / 100)
      : hasAudio
        ? 0.28 + 0.14 * Math.sin(t * 2.2)
        : 0.12

    smoothedEnergy.current += (targetEnergy - smoothedEnergy.current) * 0.16

    const mesh = barsRef.current
    if (mesh) {
      for (let i = 0; i < BAR_COUNT; i += 1) {
        const b = barSeeds[i]
        const wave =
          0.5 +
          0.5 *
            Math.sin(t * (isRecording ? 7.2 : 2.6) + b.phase) *
            Math.cos(t * 1.4 - b.phase * 0.5)
        const h = 0.35 + wave * (0.85 + smoothedEnergy.current * 2.6)

        dummy.position.set(b.x, 0.25 + h * 0.5, b.z)
        dummy.rotation.set(0, b.rotY, 0)
        dummy.scale.set(0.09, h, 0.09)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }

    if (micRef.current) {
      const targetScale = hovered ? 1.06 : 1
      micRef.current.scale.lerp(dummy.scale.set(targetScale, targetScale, targetScale), 0.12)
    }

    if (baffleRef.current) {
      baffleRef.current.rotation.z = t * 0.22
    }
  })

  const statusColor = isRecording ? '#D4846A' : hovered ? '#C2E5AD' : '#A8D5A0'

  return (
    <group position={[16, 0, -18]}>
      {/* Subtle Champagne-Gold Studio Pedestal Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.31, 0]}>
        <ringGeometry args={[2.1, 2.22, 64]} />
        <meshBasicMaterial
          color={isRecording ? '#D4846A' : '#D6B978'}
          transparent
          opacity={0.42}
          side={THREE.DoubleSide}
        />
      </mesh>

      <Float speed={1.5} rotationIntensity={0.05} floatIntensity={0.18}>
        <group
          ref={micRef}
          position={[0, 1.45, 0.4]}
          onClick={(e) => {
            e.stopPropagation()
            onToggleRecord?.()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(true)
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            setHovered(false)
            document.body.style.cursor = 'auto'
          }}
        >
          <mesh position={[0, -1.05, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 1.15, 24]} />
            <meshStandardMaterial color="#1D2921" metalness={0.8} roughness={0.25} envMapIntensity={1.2} />
          </mesh>
          <mesh position={[0, -1.62, 0]} castShadow>
            <cylinderGeometry args={[0.55, 0.62, 0.08, 36]} />
            <meshStandardMaterial color="#18211B" metalness={0.72} roughness={0.32} envMapIntensity={1.2} />
          </mesh>

          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
            <torusGeometry args={[0.56, 0.025, 14, 48]} />
            <meshStandardMaterial color="#39473B" metalness={0.75} roughness={0.28} />
          </mesh>

          <mesh position={[0, -0.05, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.25, 1.05, 32]} />
            <meshStandardMaterial color="#26362B" metalness={0.68} roughness={0.28} envMapIntensity={1.25} />
          </mesh>

          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.295, 0.295, 0.055, 32]} />
            <meshBasicMaterial color={statusColor} />
          </mesh>

          <mesh position={[0, 0.84, 0]} castShadow>
            <capsuleGeometry args={[0.27, 0.36, 16, 24]} />
            <meshStandardMaterial color="#1D2921" metalness={0.62} roughness={0.36} envMapIntensity={1.2} />
          </mesh>
          <mesh position={[0, 0.84, 0]} scale={1.03}>
            <capsuleGeometry args={[0.27, 0.36, 8, 16]} />
            <meshBasicMaterial color={statusColor} wireframe transparent opacity={0.34} />
          </mesh>
        </group>
      </Float>

      <mesh ref={baffleRef} position={[0, 1.65, -1.4]}>
        <torusGeometry args={[2.8, 0.015, 12, 80]} />
        <meshBasicMaterial color="#39473B" transparent opacity={0.55} />
      </mesh>

      <instancedMesh ref={barsRef} args={[null, null, BAR_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color={isRecording ? '#D4846A' : '#A8D5A0'}
          roughness={0.3}
          metalness={0.48}
          envMapIntensity={1.1}
        />
      </instancedMesh>
    </group>
  )
}
