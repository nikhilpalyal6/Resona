import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'

const FOREST_SHADES = ['#18211B', '#1D2921', '#26362B', '#1D2921']

function VoiceSculpture({
  voice,
  index,
  position,
  isSelected,
  isHovered,
  onHover,
  onSelect,
}) {
  const groupRef = useRef(null)
  const ringRef = useRef(null)
  const scaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    const targetScale = isSelected ? 1.28 : isHovered ? 1.15 : 1
    if (groupRef.current) {
      groupRef.current.rotation.y = t * (0.32 + (index % 3) * 0.1)
      groupRef.current.scale.lerp(scaleVec.setScalar(targetScale), 0.12)
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = -t * 0.45
    }
  })

  const shapeType = index % 4
  const bodyColor = isSelected ? '#26362B' : FOREST_SHADES[index % FOREST_SHADES.length]
  const wireColor = isSelected
    ? '#C2E5AD'
    : isHovered
      ? '#C2E5AD'
      : voice.isDemo
        ? '#59685B'
        : '#A8D5A0'
  // Subtle champagne gold highlight specifically on the selected profile's orbital halo
  const haloColor = isSelected ? '#D6B978' : isHovered ? '#C2E5AD' : voice.isDemo ? '#39473B' : '#A8D5A0'

  return (
    <Float speed={1.3 + (index % 3) * 0.2} floatIntensity={0.22} rotationIntensity={0.05}>
      <group
        ref={groupRef}
        position={position}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(voice, position)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover(voice, position)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          onHover(null, null)
          document.body.style.cursor = 'auto'
        }}
      >
        <mesh castShadow>
          {shapeType === 0 && <icosahedronGeometry args={[0.68, 1]} />}
          {shapeType === 1 && <octahedronGeometry args={[0.72, 1]} />}
          {shapeType === 2 && <dodecahedronGeometry args={[0.66, 0]} />}
          {shapeType === 3 && <torusKnotGeometry args={[0.45, 0.14, 72, 12]} />}
          <meshStandardMaterial
            color={bodyColor}
            roughness={isSelected ? 0.24 : 0.34}
            metalness={isSelected ? 0.78 : 0.62}
            envMapIntensity={isSelected ? 1.45 : 1.1}
            flatShading={shapeType !== 3}
          />
        </mesh>

        <mesh scale={1.06}>
          {shapeType === 0 && <icosahedronGeometry args={[0.68, 1]} />}
          {shapeType === 1 && <octahedronGeometry args={[0.72, 1]} />}
          {shapeType === 2 && <dodecahedronGeometry args={[0.66, 0]} />}
          {shapeType === 3 && <torusKnotGeometry args={[0.45, 0.14, 48, 8]} />}
          <meshBasicMaterial
            color={wireColor}
            wireframe
            transparent
            opacity={isSelected ? 0.75 : isHovered ? 0.55 : 0.32}
          />
        </mesh>

        <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.3, 0]}>
          <torusGeometry args={[1.08, isSelected ? 0.026 : 0.012, 10, 64]} />
          <meshBasicMaterial color={haloColor} transparent opacity={isSelected ? 0.92 : 0.45} />
        </mesh>
      </group>
    </Float>
  )
}

/**
 * Scene 3 (-18, 0, -36): Voice Library Gallery
 */
export function Scene3Library({
  voices,
  selectedVoice,
  onSelectVoice,
  onFocusOffset,
  onHoverVoice,
}) {
  const [hoveredId, setHoveredId] = useState(null)
  const visibleVoices = useMemo(() => voices.slice(0, 8), [voices])

  const positions = useMemo(() => {
    const count = visibleVoices.length
    return visibleVoices.map((_, idx) => {
      const spread = count > 1 ? (idx / (count - 1)) - 0.5 : 0
      const angle = spread * Math.PI * 0.62
      const radius = 5.4
      return [
        Math.sin(angle) * radius,
        1.4 + (idx % 2 === 0 ? 0.25 : -0.1),
        -Math.cos(angle) * radius + 3.2,
      ]
    })
  }, [visibleVoices])

  const handleHover = (voice, pos) => {
    setHoveredId(voice?.id || null)
    onHoverVoice?.(voice || null)
    if (pos) {
      onFocusOffset?.([pos[0] * 0.45, pos[1] * 0.2, 0])
    } else {
      onFocusOffset?.([0, 0, 0])
    }
  }

  return (
    <group position={[-18, 0, -36]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.31, 0.5]}>
        <ringGeometry args={[4.8, 4.92, 72]} />
        <meshBasicMaterial color="#39473B" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>

      {visibleVoices.map((voice, idx) => (
        <VoiceSculpture
          key={voice.id}
          voice={voice}
          index={idx}
          position={positions[idx]}
          isSelected={selectedVoice?.id === voice.id}
          isHovered={hoveredId === voice.id}
          onHover={handleHover}
          onSelect={(v, pos) => {
            onSelectVoice?.(v)
            onFocusOffset?.([pos[0] * 0.5, pos[1] * 0.2, 0])
          }}
        />
      ))}
    </group>
  )
}
