import { useRef, useState } from 'react'
import { AlertCircle, FileAudio, Upload, X } from 'lucide-react'
import { Button } from '../ui/Button.jsx'
import { formatDuration, formatFileSize, validateAudioFile } from '../../utils/audioUtils.js'

export function VoiceUpload({ selectedFile, onFileSelected, onClear, error, onError }) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleFile = (file) => {
    const check = validateAudioFile(file)
    if (!check.valid) {
      onError?.(check.error)
      return
    }
    onError?.(null)
    onFileSelected?.(file, check.format)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer?.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={`rounded-[12px] border border-dashed p-5 text-center transition-colors ${
          isDragging
            ? 'border-[#C2E5AD] bg-[rgba(168,213,160,0.08)]'
            : 'border-[#39473B] bg-[#18211B] hover:border-[#59685B]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".wav,.mp3,.flac,audio/wav,audio/mpeg,audio/flac"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
            e.target.value = ''
          }}
        />

        <div className="mx-auto h-10 w-10 rounded-[12px] bg-[#1D2921] border border-[#39473B] flex items-center justify-center mb-2.5">
          <Upload className="h-4 w-4 text-[#A8D5A0]" strokeWidth={1.75} />
        </div>

        <p className="text-sm font-medium text-[#F3F0E6]">
          Drag and drop an authorized voice recording
        </p>
        <p className="mt-1 text-xs text-[#A8B2A4]">
          Supports WAV, MP3, and FLAC up to 50 MB · Recommended 10s–60s clean speech
        </p>

        <div className="mt-3.5">
          <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
            Browse Audio Files
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3 rounded-[10px] bg-[rgba(212,132,106,0.1)] border border-[rgba(212,132,106,0.32)] text-xs text-[#F3F0E6]"
        >
          <AlertCircle className="h-4 w-4 text-[#D4846A] shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {selectedFile && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[10px] bg-[#0C110E] border border-[#26362B]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-[8px] bg-[rgba(168,213,160,0.12)] border border-[rgba(168,213,160,0.32)] flex items-center justify-center shrink-0">
              <FileAudio className="h-4 w-4 text-[#A8D5A0]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F3F0E6] truncate">{selectedFile.name}</p>
              <p className="font-mono-tech text-[11px] text-[#59685B]">
                {selectedFile.format} · {formatFileSize(selectedFile.size)} ·{' '}
                {formatDuration(selectedFile.duration)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClear}
            aria-label="Remove selected audio"
            className="h-7 w-7 rounded-[6px] flex items-center justify-center text-[#59685B] hover:text-[#F3F0E6] hover:bg-[#1D2921] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
