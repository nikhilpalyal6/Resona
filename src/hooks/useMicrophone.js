import { useCallback, useEffect, useRef, useState } from 'react'

const BAR_COUNT = 32

/**
 * Manages real browser microphone device enumeration, permission handling,
 * live Web Audio API input level/spectrum analysis, and optional passthrough monitoring.
 * Clearly strictly input monitoring — no AI voice conversion is performed.
 */
export function useMicrophone() {
  const [devices, setDevices] = useState([])
  const [outputDevices, setOutputDevices] = useState([])
  const [selectedDeviceId, setSelectedDeviceId] = useState('default')
  const [permissionState, setPermissionState] = useState(() =>
    typeof navigator !== 'undefined' && !navigator.mediaDevices ? 'unavailable' : 'idle',
  ) // idle | requesting | granted | denied | unavailable
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [passthroughEnabled, setPassthroughEnabled] = useState(false)
  const [inputGain, setInputGain] = useState(1)
  const [level, setLevel] = useState(0)
  const [peakDb, setPeakDb] = useState(-60)
  const [bars, setBars] = useState(() => Array(BAR_COUNT).fill(0.06))
  const [error, setError] = useState(null)

  const streamRef = useRef(null)
  const audioCtxRef = useRef(null)
  const analyserRef = useRef(null)
  const gainNodeRef = useRef(null)
  const monitorGainRef = useRef(null)
  const rafRef = useRef(null)

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return
    try {
      const list = await navigator.mediaDevices.enumerateDevices()
      const inputs = list.filter((d) => d.kind === 'audioinput')
      const outputs = list.filter((d) => d.kind === 'audiooutput')
      setDevices(inputs)
      setOutputDevices(outputs)
    } catch {
      // Ignore enumeration errors before permission
    }
  }, [])

  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return undefined
    let active = true
    const syncDevices = async () => {
      try {
        const list = await navigator.mediaDevices.enumerateDevices()
        if (!active) return
        setDevices(list.filter((d) => d.kind === 'audioinput'))
        setOutputDevices(list.filter((d) => d.kind === 'audiooutput'))
      } catch {
        // Ignore enumeration errors before permission
      }
    }
    syncDevices()
    navigator.mediaDevices.addEventListener?.('devicechange', syncDevices)
    return () => {
      active = false
      navigator.mediaDevices.removeEventListener?.('devicechange', syncDevices)
    }
  }, [])

  const stopMonitoring = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    analyserRef.current = null
    gainNodeRef.current = null
    monitorGainRef.current = null
    setIsMonitoring(false)
    setLevel(0)
    setPeakDb(-60)
    setBars(Array(BAR_COUNT).fill(0.06))
  }, [])

  const startMonitoring = useCallback(
    async (deviceIdOverride) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setPermissionState('unavailable')
        setError('Web Audio microphone capture is unavailable in this browser.')
        return false
      }

      stopMonitoring()
      setError(null)
      setPermissionState('requesting')

      const targetDevice = deviceIdOverride ?? selectedDeviceId

      try {
        const audioConstraints =
          targetDevice && targetDevice !== 'default'
            ? { deviceId: { exact: targetDevice }, echoCancellation: true, noiseSuppression: false }
            : { echoCancellation: true, noiseSuppression: false }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints })
        streamRef.current = stream
        setPermissionState('granted')
        await refreshDevices()

        const AudioCtx = window.AudioContext || window.webkitAudioContext
        const ctx = new AudioCtx()
        audioCtxRef.current = ctx

        const source = ctx.createMediaStreamSource(stream)
        const inputGainNode = ctx.createGain()
        inputGainNode.gain.value = inputGain
        gainNodeRef.current = inputGainNode

        const analyser = ctx.createAnalyser()
        analyser.fftSize = 256
        analyser.smoothingTimeConstant = 0.76
        analyserRef.current = analyser

        const monitorGain = ctx.createGain()
        monitorGain.gain.value = passthroughEnabled ? 0.8 : 0
        monitorGainRef.current = monitorGain

        source.connect(inputGainNode)
        inputGainNode.connect(analyser)
        inputGainNode.connect(monitorGain)
        monitorGain.connect(ctx.destination)

        const freqData = new Uint8Array(analyser.frequencyBinCount)
        const timeData = new Uint8Array(analyser.fftSize)

        const tick = () => {
          if (!analyserRef.current) return
          analyserRef.current.getByteTimeDomainData(timeData)
          analyserRef.current.getByteFrequencyData(freqData)

          let sumSquares = 0
          for (let i = 0; i < timeData.length; i += 1) {
            const norm = (timeData[i] - 128) / 128
            sumSquares += norm * norm
          }
          const rms = Math.sqrt(sumSquares / timeData.length)
          const db = rms > 0.0001 ? Math.max(-60, Math.min(0, 20 * Math.log10(rms))) : -60
          const normalizedLevel = Math.min(100, Math.round(rms * 280))

          const nextBars = []
          const step = Math.max(1, Math.floor((freqData.length * 0.65) / BAR_COUNT))
          for (let i = 0; i < BAR_COUNT; i += 1) {
            const idx = Math.min(freqData.length - 1, i * step)
            const val = freqData[idx] / 255
            nextBars.push(Math.max(0.06, Math.min(1, val * 1.15)))
          }

          setLevel(normalizedLevel)
          setPeakDb(Math.round(db))
          setBars(nextBars)
          rafRef.current = requestAnimationFrame(tick)
        }

        setIsMonitoring(true)
        rafRef.current = requestAnimationFrame(tick)
        return true
      } catch (err) {
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setPermissionState('denied')
          setError('Microphone permission was denied. Allow mic access in your browser settings to test input monitoring.')
        } else if (err?.name === 'NotFoundError') {
          setPermissionState('unavailable')
          setError('No active microphone input device was found.')
        } else {
          setPermissionState('denied')
          setError(err?.message || 'Unable to access microphone device.')
        }
        return false
      }
    },
    [inputGain, passthroughEnabled, refreshDevices, selectedDeviceId, stopMonitoring],
  )

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = inputGain
    }
  }, [inputGain])

  useEffect(() => {
    if (monitorGainRef.current) {
      monitorGainRef.current.gain.value = passthroughEnabled ? 0.8 : 0
    }
  }, [passthroughEnabled])

  useEffect(() => () => stopMonitoring(), [stopMonitoring])

  return {
    devices,
    outputDevices,
    selectedDeviceId,
    setSelectedDeviceId,
    permissionState,
    isMonitoring,
    passthroughEnabled,
    setPassthroughEnabled,
    inputGain,
    setInputGain,
    level,
    peakDb,
    bars,
    error,
    startMonitoring,
    stopMonitoring,
    refreshDevices,
  }
}
