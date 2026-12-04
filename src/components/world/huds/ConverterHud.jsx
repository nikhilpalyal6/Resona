import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  Mic,
  MicOff,
  Radio,
  ShieldAlert,
  Square,
} from 'lucide-react'
import { AudioMeter } from '../../audio/AudioMeter.jsx'
import { Badge } from '../../ui/Badge.jsx'
import { Button } from '../../ui/Button.jsx'
import { Dropdown } from '../../ui/Dropdown.jsx'
import { Magnetic } from '../../ui/Magnetic.jsx'

const LANGUAGES = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Punjabi', label: 'Punjabi' },
  { value: 'Auto-Detect', label: 'Auto-Detect' },
]

export function ConverterHud({
  mic,
  voices,
  selectedVoice,
  onSelectVoice,
  defaultLanguage = 'English',
}) {
  const [language, setLanguage] = useState(defaultLanguage)
  const [expanded, setExpanded] = useState(true)
  const [offlineNotice, setOfflineNotice] = useState(false)

  const voiceOptions = voices.map((v) => ({
    value: v.id,
    label: v.name,
    hint: `${v.isDemo ? 'Demo' : 'User'} · ${v.language}`,
  }))

  const micOptions =
    mic.devices.length > 0
      ? mic.devices.map((d, idx) => ({
          value: d.deviceId || `mic-${idx}`,
          label: d.label || `Microphone ${idx + 1}`,
        }))
      : [{ value: 'default', label: 'System Default Microphone' }]

  return (
    <div className="w-full max-w-[1280px] mx-auto pointer-events-auto rounded-[16px] bg-[#101612]/88 backdrop-blur-md border border-[#39473B] shadow-[0_24px_60px_rgba(0,0,0,0.62)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3 border-b border-[#39473B] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Badge tone={mic.isMonitoring ? 'accent' : 'neutral'} dot pulse={mic.isMonitoring}>
            {mic.isMonitoring ? 'Web Audio Input Active' : '04 · Live Converter'}
          </Badge>
          <span className="font-mono-tech text-[11px] text-[#D6B978]">
            {mic.isMonitoring ? 'Input Monitoring' : 'Standby'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!mic.isMonitoring ? (
            <Button size="sm" variant="secondary" icon={Mic} onClick={() => mic.startMonitoring()}>
              Start Input Monitor
            </Button>
          ) : (
            <Button size="sm" variant="danger" icon={Square} onClick={mic.stopMonitoring}>
              Stop Monitor
            </Button>
          )}

          <Magnetic>
            <Button
              size="sm"
              variant="primary"
              icon={Radio}
              onClick={() => setOfflineNotice((prev) => !prev)}
            >
              Start AI Conversion
            </Button>
          </Magnetic>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? 'Collapse converter console' : 'Expand converter console'}
            className="h-8 w-8 rounded-full bg-[#18211B] border border-[#39473B] flex items-center justify-center text-[#A8B2A4] hover:text-[#F3F0E6] cursor-pointer"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {offlineNotice && (
        <div className="mx-4 mt-3 rounded-[10px] bg-[rgba(214,185,120,0.1)] border border-[rgba(214,185,120,0.34)] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#F3F0E6]">
            <ShieldAlert className="h-4 w-4 text-[#D6B978] shrink-0" />
            <span>
              <strong>Voice conversion engine not connected:</strong> Use{' '}
              <strong>Start Input Monitor</strong> to test real-time microphone reactivity in the 3D
              world.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOfflineNotice(false)}
            className="text-[#A8B2A4] hover:text-[#F3F0E6] shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {mic.error && (
        <div
          role="alert"
          className="mx-4 mt-3 rounded-[10px] bg-[rgba(212,132,106,0.1)] border border-[rgba(212,132,106,0.34)] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#F3F0E6]"
        >
          <MicOff className="h-4 w-4 text-[#D4846A] shrink-0" />
          <span>{mic.error}</span>
        </div>
      )}

      {expanded && (
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <Dropdown
              label="Target Voice"
              value={selectedVoice?.id}
              options={voiceOptions}
              onChange={(id) => {
                const found = voices.find((v) => v.id === id)
                if (found) onSelectVoice(found)
              }}
            />
          </div>

          <div className="md:col-span-3">
            <Dropdown
              label="Microphone Device"
              value={mic.selectedDeviceId}
              options={micOptions}
              onChange={async (id) => {
                mic.setSelectedDeviceId(id)
                if (mic.isMonitoring) await mic.startMonitoring(id)
              }}
            />
          </div>

          <div className="md:col-span-2">
            <Dropdown label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
          </div>

          <div className="md:col-span-4 space-y-2">
            <AudioMeter
              level={mic.level}
              peakDb={mic.peakDb}
              label="Live Input Signal"
              active={mic.isMonitoring}
            />
            <div className="flex items-center justify-between gap-3 text-[11px] text-[#A8B2A4]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mic.passthroughEnabled}
                  onChange={(e) => mic.setPassthroughEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#A8D5A0]"
                />
                <Headphones className="h-3 w-3 text-[#A8D5A0]" />
                <span>Raw Headphone Monitor</span>
              </label>

              <span className="font-mono-tech text-[#59685B]">
                Gain {mic.inputGain.toFixed(1)}x
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
