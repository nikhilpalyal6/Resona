import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'

/**
 * Scene 5 (0, 0, -82): Final Experience / Acoustic Horizon
 */
export function Scene5Horizon() {
  const monolithRef = useRef(null)
  const arcRef = useRef(null)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (monolithRef.current) {
      monolithRef.current.rotation.y = t * 0.14
    }
    if (arcRef.current) {
      arcRef.current.rotation.z = t * 0.1
    }
  })

  return (
    <group position={[0, 0, -82]}>
      <Float speed={1.1} floatIntensity={0.22}>
        <group ref={monolithRef} position={[0, 2.2, 0]}>
          <mesh castShadow>
            <octahedronGeometry args={[1.45, 0]} />
            <meshStandardMaterial
              color="#1D2921"
              roughness={0.24}
              metalness={0.78}
              envMapIntensity={1.35}
              flatShading
            />
          </mesh>
          <mesh scale={1.08}>
            <octahedronGeometry args={[1.45, 0]} />
            <meshBasicMaterial color="#C2E5AD" wireframe transparent opacity={0.42} />
          </mesh>
        </group>
      </Float>

      <mesh ref={arcRef} position={[0, 2.2, -0.5]}>
        <torusGeometry args={[3.4, 0.016, 12, 120]} />
        <meshBasicMaterial color="#D6B978" transparent opacity={0.48} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.31, 0]}>
        <ringGeometry args={[3.2, 3.35, 80]} />
        <meshBasicMaterial color="#39473B" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
