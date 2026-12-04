import { useState } from 'react'
import { RotateCcw, ShieldCheck, Sliders, Trash2, Volume2 } from 'lucide-react'
import { Badge } from '../ui/Badge.jsx'
import { Button } from '../ui/Button.jsx'
import { Dropdown } from '../ui/Dropdown.jsx'
import { Modal } from '../ui/Modal.jsx'

const LANGUAGE_DEFAULTS = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Punjabi', label: 'Punjabi' },
]

const QUALITY_PRESETS = [
  { value: 'Standard (16-bit / 44.1 kHz)', label: 'Standard (16-bit / 44.1 kHz)' },
  { value: 'Studio (24-bit / 48 kHz)', label: 'Studio (24-bit / 48 kHz)' },
  { value: 'Low-Latency Live (16-bit / 48 kHz)', label: 'Low-Latency Live (16-bit / 48 kHz)' },
]

const SAMPLE_RATE_OPTIONS = [
  { value: '44100', label: '44.1 kHz (CD / General)' },
  { value: '48000', label: '48.0 kHz (Studio / RNNoise Native)' },
]

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  devices = [],
  outputDevices = [],
  userVoiceCount,
  onClearUserVoices,
  onResetWorkspace,
}) {
  const [savedToast, setSavedToast] = useState(false)
  const [confirmAction, setConfirmAction] = useState(null)

  const handleClose = () => {
    setConfirmAction(null)
    onClose?.()
  }

  const inputOptions = [
    { value: 'default', label: 'System Default Microphone' },
    ...devices
      .filter((d) => d.deviceId && d.deviceId !== 'default')
      .map((d, i) => ({
        value: d.deviceId,
        label: d.label || `Audio Input ${i + 1}`,
      })),
  ]

  const outputOptions = [
    { value: 'default', label: 'System Default Speakers / Headphones' },
    ...outputDevices
      .filter((d) => d.deviceId && d.deviceId !== 'default')
      .map((d, i) => ({
        value: d.deviceId,
        label: d.label || `Audio Output ${i + 1}`,
      })),
  ]

  const updateField = (key, value) => {
    onUpdateSettings({ ...settings, [key]: value })
    setSavedToast(true)
    setTimeout(() => setSavedToast(false), 1600)
  }

  return (
    <>
      <Modal
        open={open}
        onClose={handleClose}
        title="Studio Hardware & Governance"
        description="Audio routing, language defaults, and consent preferences persist locally in your browser."
        maxWidth="max-w-2xl"
        footer={
          <div className="w-full flex items-center justify-between gap-3">
            <div>
              {savedToast && (
                <Badge tone="accent" dot>
                  Preferences Saved
                </Badge>
              )}
            </div>
            <Button variant="primary" onClick={handleClose}>
              Done
            </Button>
          </div>
        }
      >
        <div className="space-y-6 max-h-[65vh] overflow-y-auto pr-1">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A8D5A0]">
              <Volume2 className="h-3.5 w-3.5" />
              <span>Audio Hardware & Format</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Dropdown
                label="Input Device"
                value={settings.inputDeviceId}
                options={inputOptions}
                onChange={(val) => updateField('inputDeviceId', val)}
              />
              <Dropdown
                label="Output Device"
                value={settings.outputDeviceId}
                options={outputOptions}
                onChange={(val) => updateField('outputDeviceId', val)}
              />
              <Dropdown
                label="Quality Preset"
                value={settings.audioQuality}
                options={QUALITY_PRESETS}
                onChange={(val) => updateField('audioQuality', val)}
              />
              <Dropdown
                label="Sample Rate"
                value={settings.sampleRate}
                options={SAMPLE_RATE_OPTIONS}
                onChange={(val) => updateField('sampleRate', val)}
              />
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#39473B]">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A8D5A0]">
              <Sliders className="h-3.5 w-3.5" />
              <span>Language & Studio Defaults</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <Dropdown
                label="Default Language"
                value={settings.defaultLanguage}
                options={LANGUAGE_DEFAULTS}
                onChange={(val) => updateField('defaultLanguage', val)}
              />

              <label className="rounded-[10px] bg-[#18211B] border border-[#39473B] p-3 flex items-center justify-between gap-3 cursor-pointer sm:mt-5">
                <span className="text-xs text-[#F3F0E6]">Noise suppression flag default</span>
                <input
                  type="checkbox"
                  checked={settings.noiseSuppressionDefault}
                  onChange={(e) => updateField('noiseSuppressionDefault', e.target.checked)}
                  className="h-4 w-4 accent-[#A8D5A0] cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#39473B]">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A8D5A0]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Privacy & Consent Policy</span>
            </div>
            <label className="rounded-[10px] bg-[#18211B] border border-[#39473B] p-3 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#F3F0E6]">
                Require explicit voice-owner consent confirmation before saving
              </span>
              <input
                type="checkbox"
                checked={settings.requireConsentBeforeSave}
                onChange={(e) => updateField('requireConsentBeforeSave', e.target.checked)}
                className="h-4 w-4 accent-[#A8D5A0] cursor-pointer"
              />
            </label>
            <label className="rounded-[10px] bg-[#18211B] border border-[#39473B] p-3 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#F3F0E6]">
                Display AI-generated audio disclosure indicator
              </span>
              <input
                type="checkbox"
                checked={settings.aiDisclosureBanner}
                onChange={(e) => updateField('aiDisclosureBanner', e.target.checked)}
                className="h-4 w-4 accent-[#A8D5A0] cursor-pointer"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-[#39473B] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#59685B]">Workspace Data</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="danger"
                icon={Trash2}
                disabled={userVoiceCount === 0}
                onClick={() => setConfirmAction('clear-user')}
              >
                Delete User Voices ({userVoiceCount})
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={RotateCcw}
                onClick={() => setConfirmAction('reset-all')}
              >
                Restore Demo Data
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction === 'clear-user'
            ? 'Delete User Voice Profiles?'
            : 'Restore Default Demo Data?'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              variant={confirmAction === 'clear-user' ? 'danger' : 'primary'}
              onClick={() => {
                if (confirmAction === 'clear-user') onClearUserVoices()
                else onResetWorkspace()
                setConfirmAction(null)
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#A8B2A4] leading-relaxed">
          {confirmAction === 'clear-user'
            ? `This deletes ${userVoiceCount} user-created profile(s) from browser localStorage while keeping sample demo voices.`
            : 'This restores all default sample voices, session activity logs, and settings.'}
        </p>
      </Modal>
    </>
  )
}
