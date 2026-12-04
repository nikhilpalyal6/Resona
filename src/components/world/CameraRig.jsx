import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const CAMERA_POINTS = [
  new THREE.Vector3(0, 1.7, 10.6),     // Scene 1: Audio Universe
  new THREE.Vector3(16, 2.4, -9.2),    // Scene 2: Voice Studio
  new THREE.Vector3(-18, 2.9, -25.8),  // Scene 3: Voice Library
  new THREE.Vector3(0, 2.7, -46.8),    // Scene 4: Live Converter
  new THREE.Vector3(0, 3.3, -68.5),    // Scene 5: Final Horizon
]

const LOOK_POINTS = [
  new THREE.Vector3(0, 1.3, 0),        // Scene 1 target
  new THREE.Vector3(16, 1.35, -18),    // Scene 2 target
  new THREE.Vector3(-18, 1.4, -36),    // Scene 3 target
  new THREE.Vector3(0, 1.65, -58),     // Scene 4 target
  new THREE.Vector3(0, 2.1, -82),      // Scene 5 target
]

/**
 * Scroll-driven + mouse-reactive camera rig gliding continuously across all 5 3D scenes.
 */
export function CameraRig({ scrollProgressRef, libraryFocusOffset = [0, 0, 0] }) {
  const { camera } = useThree()

  const curves = useMemo(() => {
    const camCurve = new THREE.CatmullRomCurve3(CAMERA_POINTS, false, 'catmullrom', 0.45)
    const lookCurve = new THREE.CatmullRomCurve3(LOOK_POINTS, false, 'catmullrom', 0.45)
    return { camCurve, lookCurve }
  }, [])

  const targetPos = useRef(new THREE.Vector3(0, 1.7, 10.6))
  const targetLook = useRef(new THREE.Vector3(0, 1.3, 0))
  const currentLook = useRef(new THREE.Vector3(0, 1.3, 0))
  const smoothedProgress = useRef(0)

  useFrame((state, delta) => {
    const rawP = Math.max(0, Math.min(1, scrollProgressRef?.current ?? 0))
    const lerpFactor = 1 - Math.exp(-delta * 6.5)

    smoothedProgress.current += (rawP - smoothedProgress.current) * lerpFactor

    curves.camCurve.getPointAt(smoothedProgress.current, targetPos.current)
    curves.lookCurve.getPointAt(smoothedProgress.current, targetLook.current)

    // Subtle pointer parallax
    const px = state.pointer.x * 0.65
    const py = state.pointer.y * 0.35

    targetPos.current.x += px
    targetPos.current.y += py

    // Subtle focus nudge when inspecting/selecting a voice in Scene 3
    if (smoothedProgress.current > 0.36 && smoothedProgress.current < 0.64) {
      targetLook.current.x += libraryFocusOffset[0] * 0.45
      targetLook.current.y += libraryFocusOffset[1] * 0.25
    }

    camera.position.lerp(targetPos.current, lerpFactor)
    currentLook.current.lerp(targetLook.current, lerpFactor)
    camera.lookAt(currentLook.current)
  })

  return null
}
