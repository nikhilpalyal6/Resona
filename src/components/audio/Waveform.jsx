import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react'
import WaveSurfer from 'wavesurfer.js'

/**
 * Reusable WaveSurfer.js v7 waveform canvas component.
 */
export const Waveform = forwardRef(function Waveform(
  {
    url,
    height = 68,
    waveColor = '#39473B',
    progressColor = '#A8D5A0',
    cursorColor = '#F3F0E6',
    barWidth = 2,
    barGap = 2,
    onReady,
    onTimeUpdate,
    onPlayStateChange,
    onError,
    className = '',
  },
  ref,
) {
  const containerRef = useRef(null)
  const wsRef = useRef(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const callbacksRef = useRef({ onReady, onTimeUpdate, onPlayStateChange, onError })

  useEffect(() => {
    callbacksRef.current = { onReady, onTimeUpdate, onPlayStateChange, onError }
  })

  useImperativeHandle(
    ref,
    () => ({
      playPause: () => wsRef.current?.playPause(),
      play: () => wsRef.current?.play(),
      pause: () => wsRef.current?.pause(),
      stop: () => wsRef.current?.stop(),
      setMuted: (muted) => wsRef.current?.setMuted(muted),
      isPlaying: () => wsRef.current?.isPlaying() ?? false,
    }),
    [],
  )

  useEffect(() => {
    if (!containerRef.current || !url) {
      setStatus('error')
      return undefined
    }

    let cancelled = false
    setStatus('loading')

    const ws = WaveSurfer.create({
      container: containerRef.current,
      url,
      height,
      waveColor,
      progressColor,
      cursorColor,
      cursorWidth: 1.5,
      barWidth,
      barGap,
      barRadius: 2,
      normalize: true,
      interact: true,
      dragToSeek: true,
    })

    wsRef.current = ws

    ws.on('ready', (duration) => {
      if (cancelled) return
      setStatus('ready')
      callbacksRef.current.onReady?.(duration)
    })

    ws.on('timeupdate', (currentTime) => {
      if (cancelled) return
      callbacksRef.current.onTimeUpdate?.(currentTime)
    })

    ws.on('play', () => {
      if (!cancelled) callbacksRef.current.onPlayStateChange?.(true)
    })

    ws.on('pause', () => {
      if (!cancelled) callbacksRef.current.onPlayStateChange?.(false)
    })

    ws.on('finish', () => {
      if (!cancelled) callbacksRef.current.onPlayStateChange?.(false)
    })

    ws.on('error', (err) => {
      if (cancelled) return
      setStatus('error')
      callbacksRef.current.onError?.(err)
    })

    return () => {
      cancelled = true
      try {
        ws.destroy()
      } catch {
        // Ignore teardown race during quick URL swaps
      }
      if (wsRef.current === ws) {
        wsRef.current = null
      }
    }
  }, [url, height, waveColor, progressColor, cursorColor, barWidth, barGap])

  return (
    <div className={`relative w-full ${className}`}>
      {status === 'loading' && (
        <div
          style={{ height }}
          className="absolute inset-0 flex items-center justify-center gap-1 rounded-[8px] bg-[#0C110E]/75 z-10 pointer-events-none"
        >
          <span className="text-[11px] font-mono-tech text-[#59685B]">Decoding waveform…</span>
        </div>
      )}
      {status === 'error' && (
        <div
          style={{ height }}
          className="flex items-center justify-center rounded-[8px] bg-[#0C110E] border border-[#26362B]"
        >
          <span className="text-xs text-[#59685B]">Audio waveform unavailable for this clip</span>
        </div>
      )}
      <div
        ref={containerRef}
        className={`w-full transition-opacity duration-200 ${status === 'error' ? 'hidden' : 'opacity-100'}`}
      />
    </div>
  )
})
