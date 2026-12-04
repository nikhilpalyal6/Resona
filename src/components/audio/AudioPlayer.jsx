import { useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { Waveform } from './Waveform.jsx'
import { formatDuration } from '../../utils/audioUtils.js'

function AudioPlayerSession({
  url,
  title,
  subtitle,
  height = 64,
  compact = false,
  className = '',
}) {
  const waveRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [hasError, setHasError] = useState(false)

  const togglePlay = () => {
    if (hasError) return
    waveRef.current?.playPause()
  }

  const toggleMute = () => {
    const next = !isMuted
    setIsMuted(next)
    waveRef.current?.setMuted(next)
  }

  return (
    <div
      className={`rounded-[12px] bg-[#0C110E] border border-[#26362B] ${
        compact ? 'p-3' : 'p-4'
      } ${className}`}
    >
      {(title || subtitle) && (
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            {title && <p className="text-xs font-medium text-[#F3F0E6] truncate">{title}</p>}
            {subtitle && <p className="text-[11px] text-[#59685B] truncate">{subtitle}</p>}
          </div>
          <span className="font-mono-tech text-[11px] text-[#A8B2A4] shrink-0">
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          disabled={hasError || !url}
          aria-label={isPlaying ? 'Pause audio preview' : 'Play audio preview'}
          className={`shrink-0 flex items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            compact ? 'h-9 w-9' : 'h-10 w-10'
          } ${
            isPlaying
              ? 'bg-[#A8D5A0] text-[#101612] border-[#A8D5A0]'
              : 'bg-[#1D2921] text-[#F3F0E6] border-[#39473B] hover:border-[#C2E5AD]'
          }`}
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" strokeWidth={2} />
          ) : (
            <Play className="h-4 w-4 translate-x-[1px]" strokeWidth={2} />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <Waveform
            ref={waveRef}
            url={url}
            height={height}
            onReady={(dur) => setDuration(dur)}
            onTimeUpdate={(time) => setCurrentTime(time)}
            onPlayStateChange={(playing) => setIsPlaying(playing)}
            onError={() => setHasError(true)}
          />
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute playback' : 'Mute playback'}
          className="h-8 w-8 shrink-0 rounded-[8px] flex items-center justify-center text-[#A8B2A4] hover:text-[#F3F0E6] hover:bg-[#1D2921] transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {!title && !subtitle && (
        <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tech text-[#59685B]">
          <span>Click or drag waveform to scrub</span>
          <span>
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
        </div>
      )}
    </div>
  )
}

export function AudioPlayer(props) {
  return <AudioPlayerSession key={props.url || 'empty'} {...props} />
}
