export const SUPPORTED_EXTENSIONS = ['wav', 'mp3', 'flac']

const EXTENSION_MIME_MAP = {
  wav: ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave'],
  mp3: ['audio/mpeg', 'audio/mp3'],
  flac: ['audio/flac', 'audio/x-flac'],
}

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024 // 50 MB frontend validation cap

export function getFileExtension(filename = '') {
  const parts = filename.toLowerCase().split('.')
  return parts.length > 1 ? parts.pop() : ''
}

export function validateAudioFile(file) {
  if (!file) {
    return { valid: false, error: 'No audio file was selected.' }
  }

  const ext = getFileExtension(file.name)
  const hasValidExt = SUPPORTED_EXTENSIONS.includes(ext)
  const allSupportedMimes = Object.values(EXTENSION_MIME_MAP).flat()
  const hasValidMime = !file.type || allSupportedMimes.includes(file.type.toLowerCase())

  if (!hasValidExt) {
    return {
      valid: false,
      error: `Unsupported file format ".${ext || 'unknown'}". Please upload a WAV, MP3, or FLAC recording.`,
    }
  }

  if (!hasValidMime && !file.type.startsWith('audio/')) {
    return {
      valid: false,
      error: `Invalid MIME type (${file.type}). Expected WAV, MP3, or FLAC audio.`,
    }
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected file is empty (0 bytes).',
    }
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds the 50 MB studio upload limit (${formatFileSize(file.size)}).`,
    }
  }

  return {
    valid: true,
    error: null,
    format: ext.toUpperCase(),
  }
}

export function formatDuration(seconds) {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds < 0) {
    return '00:00'
  }
  const totalSec = Math.floor(seconds)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / Math.pow(1024, idx)
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`
}

export function readAudioDuration(url) {
  return new Promise((resolve) => {
    const audio = new Audio()
    audio.preload = 'metadata'
    const cleanup = () => {
      audio.removeEventListener('loadedmetadata', onLoaded)
      audio.removeEventListener('error', onError)
    }
    const onLoaded = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0
      cleanup()
      resolve(duration)
    }
    const onError = () => {
      cleanup()
      resolve(0)
    }
    audio.addEventListener('loadedmetadata', onLoaded)
    audio.addEventListener('error', onError)
    audio.src = url
  })
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Failed to read audio data.'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Generates a clean in-memory 16-bit PCM WAV data URL for demo profile previews.
 * Using a data URL prevents React StrictMode double-mount blob revocation issues.
 */
export function createDemoReferenceWavUrl({ baseFreq = 165, durationSec = 2.6, harmonics = [1, 0.45, 0.22, 0.1] } = {}) {
  const sampleRate = 16000
  const numSamples = Math.floor(sampleRate * durationSec)
  const buffer = new ArrayBuffer(44 + numSamples * 2)
  const view = new DataView(buffer)

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + numSamples * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, numSamples * 2, true)

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate
    const envA = Math.sin(Math.PI * Math.min(1, Math.max(0, t / 1.15)))
    const envB = t > 1.3 ? Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 1.3) / 1.25))) : 0
    const envelope = Math.max(envA, envB) * 0.42
    const contour = 1 + 0.06 * Math.sin(2 * Math.PI * 0.8 * t) + 0.015 * Math.sin(2 * Math.PI * 4.5 * t)
    const freq = baseFreq * contour

    let sample = 0
    harmonics.forEach((amp, idx) => {
      sample += amp * Math.sin(2 * Math.PI * freq * (idx + 1) * t)
    })

    const clamped = Math.max(-1, Math.min(1, sample * envelope * 0.55))
    view.setInt16(44 + i * 2, clamped * 0x7fff, true)
  }

  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return `data:audio/wav;base64,${btoa(binary)}`
}
