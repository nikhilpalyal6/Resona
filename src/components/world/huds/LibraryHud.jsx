import { useEffect, useMemo, useRef, useState } from 'react'
import { Eye, Lock, Pencil, Play, Search, Square, Trash2 } from 'lucide-react'
import { AudioPlayer } from '../../audio/AudioPlayer.jsx'
import { Badge } from '../../ui/Badge.jsx'
import { Button } from '../../ui/Button.jsx'
import { Modal } from '../../ui/Modal.jsx'
import { AcousticCrest } from '../../voice/AcousticCrest.jsx'
import { formatDuration } from '../../../utils/audioUtils.js'

export function LibraryHud({
  user,
  onOpenAuth,
  voices,
  selectedVoice,
  hoveredVoice,
  onSelectVoice,
  onRenameVoice,
  onDeleteVoice,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [previewingId, setPreviewingId] = useState(null)
  const audioRef = useRef(null)

  const [inspectTarget, setInspectTarget] = useState(null)
  const [renameTarget, setRenameTarget] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [actionError, setActionError] = useState('')

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    setPreviewingId(null)
  }

  useEffect(() => () => stopPreview(), [])

  const togglePreview = (voice) => {
    if (!voice?.previewUrl) return
    if (previewingId === voice.id) {
      stopPreview()
      return
    }
    stopPreview()
    const audio = new Audio(voice.previewUrl)
    audioRef.current = audio
    setPreviewingId(voice.id)
    audio.onended = () => setPreviewingId(null)
    audio.onerror = () => setPreviewingId(null)
    audio.play().catch(() => setPreviewingId(null))
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return voices.filter((v) => {
      if (filterType === 'user' && v.isDemo) return false
      if (filterType === 'demo' && !v.isDemo) return false
      if (!q) return true
      return (
        v.name.toLowerCase().includes(q) ||
        v.language.toLowerCase().includes(q) ||
        v.format.toLowerCase().includes(q)
      )
    })
  }, [voices, searchQuery, filterType])

  const userCount = voices.filter((v) => !v.isDemo).length
  const demoCount = voices.filter((v) => v.isDemo).length
  const canModifySelected = Boolean(selectedVoice && !selectedVoice.isDemo && user)

  return (
    <>
      <div className="w-full max-w-[1280px] mx-auto pointer-events-auto rounded-[16px] bg-[#101612]/88 backdrop-blur-md border border-[#39473B] shadow-[0_24px_60px_rgba(0,0,0,0.62)] p-4 space-y-3.5">
        {hoveredVoice && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-full bg-[#18211B] border border-[#D6B978]/45 text-[11px]">
            <span className="text-[#D6B978] font-mono-tech">3D SCULPTURE HOVER</span>
            <span className="text-[#F3F0E6] font-medium truncate">{hoveredVoice.name}</span>
            <span className="text-[#A8B2A4] font-mono-tech hidden sm:inline">
              {hoveredVoice.language} · {hoveredVoice.isDemo ? 'SAMPLE DEMO' : 'USER'}
            </span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-[#59685B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 3D voice profiles…"
                aria-label="Search voice profiles"
                className="w-full h-9 pl-9 pr-3 rounded-full bg-[#18211B] border border-[#39473B] text-xs text-[#F3F0E6] placeholder:text-[#59685B] focus:border-[#A8D5A0] focus:outline-none"
              />
            </div>

            <div className="inline-flex p-0.5 rounded-full bg-[#18211B] border border-[#39473B] self-start">
              {[
                { id: 'all', label: `All (${voices.length})` },
                { id: 'user', label: `User (${userCount})` },
                { id: 'demo', label: `Demo (${demoCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                    filterType === tab.id
                      ? 'bg-[#A8D5A0] text-[#101612]'
                      : 'text-[#A8B2A4] hover:text-[#F3F0E6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {selectedVoice && (
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                variant="secondary"
                icon={previewingId === selectedVoice.id ? Square : Play}
                onClick={() => togglePreview(selectedVoice)}
              >
                {previewingId === selectedVoice.id ? 'Stop' : 'Preview'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Eye}
                onClick={() => {
                  stopPreview()
                  setInspectTarget(selectedVoice)
                }}
              >
                Waveform
              </Button>
              {canModifySelected && (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Pencil}
                    onClick={() => {
                      setActionError('')
                      setRenameTarget(selectedVoice)
                      setRenameValue(selectedVoice.name)
                    }}
                  >
                    Rename
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    icon={Trash2}
                    onClick={() => {
                      setActionError('')
                      setDeleteTarget(selectedVoice)
                    }}
                  >
                    Delete
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        {filterType === 'user' && !user ? (
          <div className="py-3 px-4 rounded-[12px] bg-[#18211B] border border-[#D6B978]/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#F3F0E6]">
              <Lock className="h-3.5 w-3.5 text-[#D6B978]" />
              <span>Sign in to access your private saved voice profiles.</span>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => onOpenAuth?.('login')}>
                Login
              </Button>
              <Button size="sm" variant="primary" onClick={() => onOpenAuth?.('signup')}>
                Sign Up
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {filtered.length === 0 ? (
              <span className="text-xs text-[#59685B] py-2">
                No voice profiles match your current filter.
              </span>
            ) : (
              filtered.map((voice) => {
                const active = selectedVoice?.id === voice.id
                return (
                  <button
                    key={voice.id}
                    type="button"
                    onClick={() => onSelectVoice(voice)}
                    className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-[12px] border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#26362B] border-[#D6B978] shadow-[0_0_0_1px_rgba(214,185,120,0.22)]'
                        : 'bg-[#18211B] border-[#39473B] hover:border-[#A8D5A0]/55 hover:bg-[#1D2921]'
                    }`}
                  >
                    <AcousticCrest voice={voice} active={active} size={32} />
                    <div className="min-w-0 max-w-[185px]">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium text-[#F3F0E6] truncate">{voice.name}</p>
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#D6B978] shrink-0" />
                        )}
                      </div>
                      <p className="font-mono-tech text-[10px] text-[#A8B2A4] truncate">
                        {voice.isDemo ? 'DEMO' : 'USER'} · {formatDuration(voice.duration)}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(inspectTarget)}
        onClose={() => setInspectTarget(null)}
        title={inspectTarget?.name || 'Voice Profile'}
        description="Interactive WaveSurfer waveform inspection and acoustic metadata."
        maxWidth="max-w-lg"
      >
        {inspectTarget && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <AcousticCrest voice={inspectTarget} active size={46} />
              <div>
                <Badge tone={inspectTarget.isDemo ? 'demo' : 'user'} dot>
                  {inspectTarget.isDemo ? 'Sample Demo' : 'User Profile'}
                </Badge>
                <p className="text-xs text-[#A8B2A4] mt-1">
                  {inspectTarget.language} · {inspectTarget.format} · {inspectTarget.sampleRate}
                </p>
              </div>
            </div>
            {inspectTarget.previewUrl && (
              <AudioPlayer
                url={inspectTarget.previewUrl}
                title={
                  inspectTarget.isDemo
                    ? 'Demo Acoustic Reference Tone'
                    : 'User Recorded / Uploaded Audio'
                }
                height={72}
                compact
              />
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Voice Profile"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!renameValue.trim()}
              onClick={async () => {
                try {
                  await onRenameVoice(renameTarget.id, renameValue.trim())
                  setRenameTarget(null)
                } catch (err) {
                  setActionError(err.message)
                }
              }}
            >
              Save Name
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {actionError && <p className="text-xs text-[#D4846A]">{actionError}</p>}
          <input
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            maxLength={60}
            className="w-full h-10 px-3.5 rounded-[10px] bg-[#18211B] border border-[#39473B] text-sm text-[#F3F0E6] focus:border-[#A8D5A0] focus:outline-none"
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Voice Profile"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              onClick={async () => {
                try {
                  if (previewingId === deleteTarget.id) stopPreview()
                  await onDeleteVoice(deleteTarget.id)
                  setDeleteTarget(null)
                } catch (err) {
                  setActionError(err.message)
                }
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          {actionError && <p className="text-xs text-[#D4846A]">{actionError}</p>}
          <p className="text-sm text-[#A8B2A4]">
            Remove <strong className="text-[#F3F0E6]">{deleteTarget?.name}</strong> from your
            account library?
          </p>
        </div>
      </Modal>
    </>
  )
}
