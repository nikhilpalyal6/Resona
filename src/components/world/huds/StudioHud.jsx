import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Mic,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react'
import { AudioPlayer } from '../../audio/AudioPlayer.jsx'
import { Badge } from '../../ui/Badge.jsx'
import { Button } from '../../ui/Button.jsx'
import { Dropdown } from '../../ui/Dropdown.jsx'
import { Magnetic } from '../../ui/Magnetic.jsx'
import { VoiceUpload } from '../../voice/VoiceUpload.jsx'
import { voicesApi } from '../../../utils/api.js'
import {
  formatDuration,
  formatFileSize,
  readAudioDuration,
} from '../../../utils/audioUtils.js'

const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Punjabi', label: 'Punjabi' },
  { value: 'Hindi / English', label: 'Hindi / English' },
  { value: 'Punjabi / Hindi', label: 'Punjabi / Hindi' },
]

export function StudioHud({
  user,
  onOpenAuth,
  recorder,
  defaultLanguage = 'English',
  noiseDefault = true,
  onCreateProfile,
  onJumpToLibrary,
  onAudioPresenceChange,
}) {
  const [captureTab, setCaptureTab] = useState('upload')
  const [uploadedAudio, setUploadedAudio] = useState(null)
  const [uploadError, setUploadError] = useState(null)
  const [expanded, setExpanded] = useState(true)

  const [profileName, setProfileName] = useState('')
  const [language, setLanguage] = useState(defaultLanguage)
  const [noiseToggle, setNoiseToggle] = useState(noiseDefault)
  const [consentConfirmed, setConsentConfirmed] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveNotice, setSaveNotice] = useState(null)

  const activeAudio = captureTab === 'upload' ? uploadedAudio : recorder.recordedAudio

  useEffect(() => {
    onAudioPresenceChange?.(Boolean(activeAudio))
  }, [activeAudio, onAudioPresenceChange])

  useEffect(
    () => () => {
      if (uploadedAudio?.url) URL.revokeObjectURL(uploadedAudio.url)
    },
    [uploadedAudio],
  )

  const handleFileSelected = async (file, format) => {
    const objectUrl = URL.createObjectURL(file)
    const duration = await readAudioDuration(objectUrl)
    setUploadedAudio((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url)
      return { file, url: objectUrl, name: file.name, size: file.size, format, duration }
    })
    if (!profileName.trim()) {
      setProfileName(file.name.replace(/\.[^/.]+$/, '').replaceAll('_', ' ').slice(0, 42))
    }
    setSaveNotice(null)
  }

  const handleClearUpload = () => {
    setUploadedAudio((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url)
      return null
    })
    setUploadError(null)
  }

  const handleCreateProfile = async (e) => {
    e.preventDefault()
    if (!user) {
      onOpenAuth?.('login')
      return
    }
    if (!activeAudio || !profileName.trim() || !consentConfirmed) return

    setIsSaving(true)
    setSaveNotice(null)
    setUploadError(null)

    try {
      const sourceBlob = activeAudio.file || activeAudio.blob
      const formData = new FormData()
      formData.append('file', sourceBlob, activeAudio.name || 'voice.wav')
      formData.append('name', profileName.trim())
      formData.append('language', language)
      formData.append('duration', String(Math.max(1, Math.round(activeAudio.duration || 1))))
      formData.append('format', activeAudio.format || 'WAV')
      formData.append('noise_reduction_planned', String(noiseToggle))
      formData.append('consent_verified', String(consentConfirmed))

      const data = await voicesApi.create(formData)
      onCreateProfile(data.voice)
      setSaveNotice(`Saved "${data.voice.name}" to your protected Voice Library.`)
      setProfileName('')
      setConsentConfirmed(false)
    } catch (err) {
      setUploadError(err?.message || 'Unable to save voice profile.')
    } finally {
      setIsSaving(false)
    }
  }

  const canCreate = Boolean(
    user && activeAudio && profileName.trim().length >= 2 && consentConfirmed && !isSaving,
  )

  return (
    <div className="w-full max-w-[1280px] mx-auto pointer-events-auto rounded-[16px] bg-[#101612]/88 backdrop-blur-md border border-[#39473B] shadow-[0_24px_60px_rgba(0,0,0,0.62)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3 border-b border-[#39473B] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Badge tone={recorder.isRecording ? 'rec' : 'accent'} dot pulse={recorder.isRecording}>
            {recorder.isRecording ? `REC ${formatDuration(recorder.elapsedSeconds)}` : '02 · Voice Studio'}
          </Badge>
          <span className="text-xs text-[#A8B2A4] truncate hidden sm:inline">
            Upload WAV, MP3, or FLAC or click the 3D microphone to record
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-0.5 rounded-full bg-[#18211B] border border-[#39473B]">
            <button
              type="button"
              onClick={() => setCaptureTab('upload')}
              className={`px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer inline-flex items-center gap-1 transition-colors ${
                captureTab === 'upload'
                  ? 'bg-[#A8D5A0] text-[#101612]'
                  : 'text-[#A8B2A4] hover:text-[#F3F0E6]'
              }`}
            >
              <Upload className="h-3 w-3" />
              Upload
            </button>
            <button
              type="button"
              onClick={() => setCaptureTab('record')}
              className={`px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer inline-flex items-center gap-1 transition-colors ${
                captureTab === 'record'
                  ? 'bg-[#A8D5A0] text-[#101612]'
                  : 'text-[#A8B2A4] hover:text-[#F3F0E6]'
              }`}
            >
              <Mic className="h-3 w-3" />
              Record
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? 'Collapse studio dock' : 'Expand studio dock'}
            className="h-7 w-7 rounded-full bg-[#18211B] border border-[#39473B] flex items-center justify-center text-[#A8B2A4] hover:text-[#F3F0E6] cursor-pointer"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 max-h-[54vh] overflow-y-auto">
          <div className="lg:col-span-7 space-y-3">
            {captureTab === 'upload' ? (
              <VoiceUpload
                selectedFile={uploadedAudio}
                onFileSelected={handleFileSelected}
                onClear={handleClearUpload}
                error={uploadError}
                onError={setUploadError}
              />
            ) : (
              <div className="rounded-[12px] bg-[#18211B] border border-[#39473B] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#F3F0E6]">
                    {recorder.isRecording
                      ? 'Capturing Live Microphone'
                      : recorder.recordedAudio
                        ? `Captured ${formatDuration(recorder.recordedAudio.duration)}`
                        : 'Click Start or tap the 3D microphone capsule'}
                  </p>
                  {recorder.permissionError && (
                    <p className="text-[11px] text-[#D4846A] mt-1">{recorder.permissionError}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {!recorder.isRecording ? (
                    <Button size="sm" variant="primary" icon={Mic} onClick={recorder.startRecording}>
                      {recorder.recordedAudio ? 'Retake' : 'Start Recording'}
                    </Button>
                  ) : (
                    <Button size="sm" variant="danger" icon={Square} onClick={recorder.stopRecording}>
                      Stop
                    </Button>
                  )}
                  {recorder.recordedAudio && !recorder.isRecording && (
                    <Button size="sm" variant="ghost" onClick={recorder.clearRecording}>
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )}

            {activeAudio && (
              <AudioPlayer
                url={activeAudio.url}
                title={activeAudio.name}
                subtitle={`${activeAudio.format} · ${formatFileSize(activeAudio.size)}`}
                height={56}
                compact
              />
            )}
          </div>

          <form onSubmit={handleCreateProfile} className="lg:col-span-5 space-y-3">
            {!user && (
              <div className="rounded-[10px] bg-[#18211B] border border-[#D6B978]/45 px-3 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#F3F0E6]">
                  <Lock className="h-3.5 w-3.5 text-[#D6B978] shrink-0" />
                  <span>Sign in to save private voice profiles to your account.</span>
                </div>
                <Button size="sm" variant="secondary" onClick={() => onOpenAuth?.('login')}>
                  Login
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Profile name (e.g. Studio Mic)"
                aria-label="Voice profile name"
                maxLength={60}
                className="h-10 px-3 rounded-[10px] bg-[#18211B] border border-[#39473B] text-xs text-[#F3F0E6] placeholder:text-[#59685B] focus:border-[#A8D5A0] focus:outline-none"
              />
              <Dropdown value={language} options={LANGUAGE_OPTIONS} onChange={setLanguage} />
            </div>

            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[#18211B] border border-[#39473B] text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#A8B2A4]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#A8D5A0]" />
                Noise reduction
              </span>
              <input
                type="checkbox"
                checked={noiseToggle}
                onChange={(e) => setNoiseToggle(e.target.checked)}
                aria-label="Toggle noise reduction"
                className="h-4 w-4 accent-[#A8D5A0] cursor-pointer"
              />
            </div>

            <label className="flex items-start gap-2.5 px-3 py-2 rounded-[10px] bg-[#0C110E] border border-[#26362B] text-[11px] text-[#A8B2A4] cursor-pointer">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 accent-[#A8D5A0] cursor-pointer"
              />
              <span>
                <strong className="text-[#F3F0E6] inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-[#A8D5A0]" /> Consent confirmed:
                </strong>{' '}
                I have explicit speaker permission for this recording.
              </span>
            </label>

            <div className="flex items-center gap-2">
              <Magnetic className="flex-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  icon={Sparkles}
                  loading={isSaving}
                  disabled={!canCreate}
                  className="w-full"
                >
                  Create Voice Profile
                </Button>
              </Magnetic>
              {saveNotice && (
                <Button size="md" variant="secondary" onClick={onJumpToLibrary}>
                  View in 3D Library
                </Button>
              )}
            </div>

            {saveNotice && (
              <p className="text-[11px] text-[#C2E5AD] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{saveNotice}</span>
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  )
}
