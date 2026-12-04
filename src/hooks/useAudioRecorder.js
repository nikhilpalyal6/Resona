import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Browser MediaRecorder hook for capturing live microphone clips in Voice Studio.
 */
export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [meterLevel, setMeterLevel] = useState(0)
  const [recordedAudio, setRecordedAudio] = useState(null)
  const [permissionError, setPermissionError] = useState(null)

  const mediaRecorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const audioCtxRef = useRef(null)
  const rafRef = useRef(null)
  const startTimeRef = useRef(0)

  const cleanupStreams = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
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
    setMeterLevel(0)
  }, [])

  const startRecording = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setPermissionError('Microphone recording is not supported in this browser.')
      return false
    }

    setPermissionError(null)
    chunksRef.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const AudioCtx = window.AudioContext || window.webkitAudioContext
      const ctx = new AudioCtx()
      audioCtxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 128
      source.connect(analyser)
      const data = new Uint8Array(analyser.fftSize)

      const updateMeter = () => {
        analyser.getByteTimeDomainData(data)
        let sum = 0
        for (let i = 0; i < data.length; i += 1) {
          const norm = (data[i] - 128) / 128
          sum += norm * norm
        }
        const rms = Math.sqrt(sum / data.length)
        setMeterLevel(Math.min(100, Math.round(rms * 280)))
        rafRef.current = requestAnimationFrame(updateMeter)
      }
      rafRef.current = requestAnimationFrame(updateMeter)

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : ''

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onstop = () => {
        const blobType = recorder.mimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: blobType })
        const url = URL.createObjectURL(blob)
        const duration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))

        setRecordedAudio((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url)
          return {
            blob,
            url,
            duration,
            size: blob.size,
            format: blobType.includes('webm') ? 'WEBM' : 'AUDIO',
            name: `Studio_Capture_${new Date().toTimeString().slice(0, 8).replaceAll(':', '-')}.webm`,
          }
        })
        cleanupStreams()
        setIsRecording(false)
      }

      startTimeRef.current = Date.now()
      setElapsedSeconds(0)
      timerRef.current = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000))
      }, 250)

      recorder.start(150)
      setIsRecording(true)
      return true
    } catch (err) {
      cleanupStreams()
      setIsRecording(false)
      setPermissionError(
        err?.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Please grant mic access to record a voice sample.'
          : err?.message || 'Unable to start microphone recording.',
      )
      return false
    }
  }, [cleanupStreams])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    } else {
      cleanupStreams()
      setIsRecording(false)
    }
  }, [cleanupStreams])

  const clearRecording = useCallback(() => {
    setRecordedAudio((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url)
      return null
    })
    setElapsedSeconds(0)
    setPermissionError(null)
  }, [])

  useEffect(() => () => cleanupStreams(), [cleanupStreams])

  return {
    isRecording,
    elapsedSeconds,
    meterLevel,
    recordedAudio,
    permissionError,
    startRecording,
    stopRecording,
    clearRecording,
  }
}
