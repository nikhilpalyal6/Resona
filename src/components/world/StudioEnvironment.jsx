import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'

const PARTICLE_COUNT = 420

/**
 * Shared atmospheric deep-forest studio universe:
 * #101612 background + fog, procedural studio Lightformer reflections,
 * subtle emerald volumetric lighting, reflective floor, and 420 instanced particles.
 */
export function StudioEnvironment({ scrollProgressRef }) {
  const instancedRef = useRef(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const particleSeeds = useMemo(() => {
    const items = []
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const t = i / PARTICLE_COUNT
      const z = 12 - t * 98
      const x = Math.sin(i * 1.73) * 24 + (Math.cos(i * 0.61) - 0.5) * 6
      const y = 0.6 + ((i * 29) % 100) / 14
      const speed = 0.35 + ((i * 17) % 10) * 0.08
      const scale = 0.024 + ((i * 11) % 7) * 0.008
      items.push({ x, y, z, speed, scale, phase: i * 0.42 })
    }
    return items
  }, [])

  useFrame((state) => {
    const mesh = instancedRef.current
    if (!mesh) return
    const time = state.clock.getElapsedTime()
    const scrollP = scrollProgressRef?.current ?? 0

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const p = particleSeeds[i]
      const driftY = Math.sin(time * p.speed + p.phase) * 0.45
      const driftX = Math.cos(time * p.speed * 0.6 + p.phase) * 0.3
      const pulse = p.scale * (1 + 0.35 * Math.sin(time * 1.4 + p.phase + scrollP * 6))

      dummy.position.set(p.x + driftX, p.y + driftY, p.z)
      dummy.scale.setScalar(pulse)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <color attach="background" args={['#101612']} />
      <fog attach="fog" args={['#101612', 14, 54]} />

      {/* Procedural Studio Reflections (zero external HDRI fetch) */}
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#F3F0E6"
          position={[0, 8, 4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[14, 6, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.9}
          color="#A8D5A0"
          position={[-8, 3, -4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={8}
        />
        <Lightformer
          form="circle"
          intensity={1.1}
          color="#D6B978"
          position={[8, 4, -6]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={5}
        />
      </Environment>

      {/* Atmospheric Deep Forest + Warm Ivory Key Lighting */}
      <hemisphereLight args={['#26362B', '#101612', 0.65]} />
      <directionalLight
        position={[12, 18, 12]}
        intensity={1.35}
        color="#F3F0E6"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      {/* Emerald Zone Lights + Subtle Champagne Rim */}
      <pointLight position={[0, 4.5, 2.5]} intensity={16} distance={24} color="#A8D5A0" />
      <pointLight position={[-3.5, 2.5, -2]} intensity={8} distance={16} color="#D6B978" />
      <pointLight position={[16, 5, -16]} intensity={18} distance={24} color="#A8D5A0" />
      <pointLight position={[-18, 5, -34]} intensity={18} distance={26} color="#A8D5A0" />
      <pointLight position={[-14, 3.5, -38]} intensity={8} distance={18} color="#D6B978" />
      <pointLight position={[0, 5, -56]} intensity={19} distance={26} color="#A8D5A0" />
      <pointLight position={[0, 6, -80]} intensity={20} distance={30} color="#C2E5AD" />
      <pointLight position={[3, 3, -84]} intensity={9} distance={18} color="#D6B978" />

      {/* Subtle Atmospheric Emerald Volumetric Cones */}
      {[
        [0, 5.8, 0],
        [16, 5.8, -18],
        [-18, 5.8, -36],
        [0, 5.8, -58],
        [0, 6.4, -82],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <coneGeometry args={[4.5, 11.5, 32, 1, true]} />
          <meshBasicMaterial
            color="#A8D5A0"
            transparent
            opacity={0.034}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Reflective Deep Obsidian-Forest Studio Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, -36]} receiveShadow>
        <planeGeometry args={[140, 150]} />
        <MeshReflectorMaterial
          blur={[240, 80]}
          resolution={512}
          mixBlur={0.95}
          mixStrength={20}
          roughness={0.68}
          depthScale={0.8}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#101612"
          metalness={0.58}
          mirror={0.38}
        />
      </mesh>

      {/* Elegant Unobtrusive Forest Grid Floor */}
      <gridHelper
        args={[130, 65, '#39473B', '#18211B']}
        position={[0, -0.33, -36]}
      />

      {/* Instanced 3D Emerald Particle Field */}
      <instancedMesh ref={instancedRef} args={[null, null, PARTICLE_COUNT]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#A8D5A0" transparent opacity={0.46} />
      </instancedMesh>
    </>
  )
}
