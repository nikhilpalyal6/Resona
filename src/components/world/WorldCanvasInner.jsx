import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { CameraRig } from './CameraRig.jsx'
import { Scene1Universe } from './Scene1Universe.jsx'
import { Scene2Studio } from './Scene2Studio.jsx'
import { Scene3Library } from './Scene3Library.jsx'
import { Scene4Converter } from './Scene4Converter.jsx'
import { Scene5Horizon } from './Scene5Horizon.jsx'
import { StudioEnvironment } from './StudioEnvironment.jsx'

export default function WorldCanvasInner({
  scrollProgressRef,
  voices,
  selectedVoice,
  onSelectVoice,
  onHoverVoice,
  studioState,
  converterState,
}) {
  const [libraryFocusOffset, setLibraryFocusOffset] = useState([0, 0, 0])

  return (
    <div className="fixed inset-0 z-0">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 44, near: 0.1, far: 160, position: [0, 1.7, 10.6] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <CameraRig
          scrollProgressRef={scrollProgressRef}
          libraryFocusOffset={libraryFocusOffset}
        />
        <StudioEnvironment scrollProgressRef={scrollProgressRef} />

        <Scene1Universe scrollProgressRef={scrollProgressRef} />

        <Scene2Studio
          isRecording={studioState.isRecording}
          meterLevel={studioState.meterLevel}
          hasAudio={studioState.hasAudio}
          onToggleRecord={studioState.onToggleRecord}
        />

        <Scene3Library
          voices={voices}
          selectedVoice={selectedVoice}
          onSelectVoice={onSelectVoice}
          onFocusOffset={setLibraryFocusOffset}
          onHoverVoice={onHoverVoice}
        />

        <Scene4Converter
          isMonitoring={converterState.isMonitoring}
          micLevel={converterState.level}
          micBars={converterState.bars}
        />

        <Scene5Horizon />
      </Canvas>
    </div>
  )
}
