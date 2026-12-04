import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'

const STREAM_PARTICLES = 84

/**
 * Scene 4 (0, 0, -58): Live Voice Conversion Chamber
 * Emerald Web-Audio-reactive Input Resonator -> Champagne/Emerald Transducer Bridge -> Deep Forest Standby Output Node.
 */
export function Scene4Converter({
  isMonitoring = false,
  micLevel = 0,
  micBars = [],
}) {
  const inputRef = useRef(null)
  const bridgeRef = useRef(null)
  const outputRef = useRef(null)
  const streamRef = useRef(null)

  const dummy = useMemo(() => new THREE.Object3D(), [])
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.6, 1.55, 0),
        new THREE.Vector3(-1.4, 2.35, -0.4),
        new THREE.Vector3(0, 1.75, 0),
        new THREE.Vector3(1.4, 2.35, 0.4),
        new THREE.Vector3(3.6, 1.55, 0),
      ]),
    [],
  )
  const tempPos = useMemo(() => new THREE.Vector3(), [])
  const smoothedLevel = useRef(0)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    const targetLevel = isMonitoring ? Math.max(0.15, micLevel / 100) : 0.08
    smoothedLevel.current += (targetLevel - smoothedLevel.current) * 0.16

    if (inputRef.current) {
      const s = 1 + smoothedLevel.current * 0.55
      inputRef.current.scale.setScalar(s)
      inputRef.current.rotation.y = t * (isMonitoring ? 1.4 : 0.35)
      inputRef.current.rotation.x = Math.sin(t * 0.9) * 0.25
    }

    if (bridgeRef.current) {
      bridgeRef.current.rotation.z = t * (isMonitoring ? 0.95 : 0.25)
      bridgeRef.current.rotation.y = Math.cos(t * 0.5) * 0.2
    }

    if (outputRef.current) {
      outputRef.current.rotation.y = -t * 0.22
    }

    const mesh = streamRef.current
    if (mesh) {
      const speed = isMonitoring ? 0.38 : 0.12
      for (let i = 0; i < STREAM_PARTICLES; i += 1) {
        const u = (t * speed + i / STREAM_PARTICLES) % 1
        curve.getPointAt(u, tempPos)
        const barBoost =
          isMonitoring && micBars.length > 0
            ? (micBars[i % micBars.length] || 0) * 0.28
            : 0
        const jitterY = Math.sin(t * 3 + i) * (0.06 + smoothedLevel.current * 0.22)

        dummy.position.set(tempPos.x, tempPos.y + jitterY + barBoost, tempPos.z)
        const pScale = 0.032 + (isMonitoring ? smoothedLevel.current * 0.045 : 0)
        dummy.scale.setScalar(pScale)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group position={[0, 0, -58]}>
      {/* Left: Live Web Audio Input Node */}
      <group position={[-3.6, 1.55, 0]}>
        <group ref={inputRef}>
          <mesh castShadow>
            <icosahedronGeometry args={[0.85, 2]} />
            <meshStandardMaterial
              color={isMonitoring ? '#26362B' : '#1D2921'}
              roughness={0.28}
              metalness={0.68}
              envMapIntensity={1.25}
              flatShading
            />
          </mesh>
          <mesh scale={1.06}>
            <icosahedronGeometry args={[0.85, 2]} />
            <meshBasicMaterial
              color={isMonitoring ? '#C2E5AD' : '#A8D5A0'}
              wireframe
              transparent
              opacity={isMonitoring ? 0.78 : 0.36}
            />
          </mesh>
        </group>
      </group>

      {/* Center: Transducer Bridge */}
      <Float speed={1.5} floatIntensity={0.2}>
        <group ref={bridgeRef} position={[0, 1.75, 0]}>
          <mesh>
            <torusGeometry args={[1.05, 0.025, 16, 80]} />
            <meshBasicMaterial color={isMonitoring ? '#C2E5AD' : '#A8D5A0'} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.72, 0.015, 12, 64]} />
            <meshBasicMaterial color="#D6B978" transparent opacity={0.55} />
          </mesh>
        </group>
      </Float>

      {/* Right: Standby Target Output Node */}
      <group position={[3.6, 1.55, 0]}>
        <group ref={outputRef}>
          <mesh>
            <octahedronGeometry args={[0.88, 1]} />
            <meshBasicMaterial color="#59685B" wireframe transparent opacity={0.5} />
          </mesh>
          <mesh scale={0.62}>
            <octahedronGeometry args={[0.88, 0]} />
            <meshStandardMaterial color="#18211B" roughness={0.5} metalness={0.45} envMapIntensity={1.1} />
          </mesh>
        </group>
      </group>

      {/* Travelling Acoustic Particle Stream */}
      <instancedMesh ref={streamRef} args={[null, null, STREAM_PARTICLES]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial
          color={isMonitoring ? '#C2E5AD' : '#59685B'}
          transparent
          opacity={isMonitoring ? 0.88 : 0.45}
        />
      </instancedMesh>
    </group>
  )
}
