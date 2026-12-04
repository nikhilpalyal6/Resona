import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown, ArrowUp, Clock, Lock, LogIn, Mic, Radio, SlidersHorizontal, UserPlus } from 'lucide-react'
import { AuthModal } from './components/auth/AuthModal.jsx'
import { ProfileModal } from './components/auth/ProfileModal.jsx'
import { Badge } from './components/ui/Badge.jsx'
import { Button } from './components/ui/Button.jsx'
import { Magnetic } from './components/ui/Magnetic.jsx'
import { Modal } from './components/ui/Modal.jsx'
import { SettingsModal } from './components/world/SettingsModal.jsx'
import { TopHud } from './components/world/TopHud.jsx'
import { WorldCanvas } from './components/world/WorldCanvas.jsx'
import { ConverterHud } from './components/world/huds/ConverterHud.jsx'
import { LibraryHud } from './components/world/huds/LibraryHud.jsx'
import { StudioHud } from './components/world/huds/StudioHud.jsx'
import { DEFAULT_SETTINGS, DEMO_ACTIVITY } from './data/demoActivity.js'
import { DEMO_VOICES } from './data/demoVoices.js'
import { useAudioRecorder } from './hooks/useAudioRecorder.js'
import { useLenisScroll } from './hooks/useLenisScroll.js'
import { useMicrophone } from './hooks/useMicrophone.js'
import { useAuth } from './context/useAuth.js'
import { voicesApi } from './utils/api.js'
import { createDemoReferenceWavUrl } from './utils/audioUtils.js'

gsap.registerPlugin(ScrollTrigger)

const STORAGE_KEYS = {
  selectedId: 'resona_selected_voice_v1',
  settings: 'resona_settings_v1',
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors
  }
}

const SCENE_CHAPTERS = [
  {
    id: 0,
    label: '01 · Audio Universe',
    eyebrow: '01 // ACOUSTIC UNIVERSE',
    title: 'RESONA',
    subtitle: 'Interactive 3D voice cloning & acoustic environment',
  },
  {
    id: 1,
    label: '02 · Voice Studio',
    eyebrow: '02 // VOICE STUDIO CHAMBER',
    title: 'CAPTURE & INSPECT',
    subtitle: 'Click the 3D condenser mic capsule or upload WAV, MP3, or FLAC',
  },
  {
    id: 2,
    label: '03 · Voice Library',
    eyebrow: '03 // VOICE IDENTITY GALLERY',
    title: 'SPEAKER SCULPTURES',
    subtitle: 'Hover or click any 3D voice sculpture to arm it as your target',
  },
  {
    id: 3,
    label: '04 · Live Converter',
    eyebrow: '04 // LIVE CONVERSION CHAMBER',
    title: 'REAL-TIME SIGNAL BUS',
    subtitle: 'Live Web Audio microphone reactivity and voice routing',
  },
  {
    id: 4,
    label: '05 · Horizon',
    eyebrow: '05 // CONSENT-FIRST VOICE INTELLIGENCE',
    title: 'YOUR WORDS. A DIFFERENT VOICE.',
    subtitle: 'Authorized speaker profiles with explicit consent safeguards',
  },
]

export default function App() {
  const scrollTrackRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const { scrollToProgress } = useLenisScroll()

  const [activeScene, setActiveScene] = useState(0)
  const [hoveredVoice, setHoveredVoice] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [activityOpen, setActivityOpen] = useState(false)
  const [studioHasAudio, setStudioHasAudio] = useState(false)

  // Authentication state from Firebase AuthContext
  const { user, setUser, authReady, logout } = useAuth()
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' })
  const [profileOpen, setProfileOpen] = useState(false)

  const recorder = useAudioRecorder()
  const mic = useMicrophone()

  const demoVoices = useMemo(() => {
    return DEMO_VOICES.map((voice) => ({
      ...voice,
      previewUrl: createDemoReferenceWavUrl({
        baseFreq: voice.baseFreq,
        harmonics: voice.harmonics,
      }),
    }))
  }, [])

  const [userVoices, setUserVoices] = useState([])
  const [userActivity, setUserActivity] = useState([])
  const [selectedVoiceId, setSelectedVoiceId] = useState(() =>
    loadJson(STORAGE_KEYS.selectedId, DEMO_VOICES[0].id),
  )
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson(STORAGE_KEYS.settings, {}),
  }))

  const voices = useMemo(
    () => [...(user ? userVoices : []), ...demoVoices],
    [user, userVoices, demoVoices],
  )
  const activity = useMemo(
    () => [...(user ? userActivity : []), ...DEMO_ACTIVITY],
    [user, userActivity],
  )

  const loadProtectedWorkspace = useCallback(async () => {
    try {
      const [voicesRes, activityRes] = await Promise.all([
        voicesApi.list(),
        voicesApi.activity(),
      ])
      setUserVoices(voicesRes.voices || [])
      setUserActivity(activityRes.activity || [])
    } catch {
      setUserVoices([])
      setUserActivity([])
    }
  }, [])

  // Sync protected workspace whenever authenticated Firebase/MongoDB user changes
  useEffect(() => {
    if (!user) return undefined
    let active = true
    Promise.all([voicesApi.list(), voicesApi.activity()])
      .then(([voicesRes, activityRes]) => {
        if (!active) return
        setUserVoices(voicesRes.voices || [])
        setUserActivity(activityRes.activity || [])
      })
      .catch(() => {
        if (!active) return
        setUserVoices([])
        setUserActivity([])
      })
    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    saveJson(STORAGE_KEYS.selectedId, selectedVoiceId)
  }, [selectedVoiceId])

  useEffect(() => {
    saveJson(STORAGE_KEYS.settings, settings)
  }, [settings])

  useEffect(() => {
    if (!scrollTrackRef.current) return undefined

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: scrollTrackRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress
          const nextScene = Math.min(4, Math.floor(self.progress * 4.5 + 0.12))
          setActiveScene((prev) => (prev === nextScene ? prev : nextScene))
        },
      })
    }, scrollTrackRef)

    return () => ctx.revert()
  }, [])

  const selectedVoice = useMemo(
    () => voices.find((v) => v.id === selectedVoiceId) || voices[0] || null,
    [voices, selectedVoiceId],
  )

  const handleAuthenticated = async (authedUser) => {
    if (authedUser) setUser(authedUser)
    await loadProtectedWorkspace()
  }

  const handleLogout = async () => {
    if (mic.isMonitoring) mic.stopMonitoring()
    if (recorder.isRecording) recorder.stopRecording()
    await logout()
    setUserVoices([])
    setUserActivity([])
    setProfileOpen(false)
    setSettingsOpen(false)
    setActivityOpen(false)
    setSelectedVoiceId((prev) =>
      DEMO_VOICES.some((d) => d.id === prev) ? prev : DEMO_VOICES[0].id,
    )
    scrollToProgress(0)
  }

  const handleCreateProfile = async (newVoice) => {
    setUserVoices((prev) => [newVoice, ...prev])
    setSelectedVoiceId(newVoice.id)
    try {
      const activityRes = await voicesApi.activity()
      setUserActivity(activityRes.activity || [])
    } catch {
      // Non-blocking activity refresh
    }
  }

  const handleSelectVoice = (voice) => {
    if (!user) {
      setAuthModal({ open: true, mode: 'login' })
      return
    }
    setSelectedVoiceId(voice.id)
  }

  const handleRenameVoice = async (id, nextName) => {
    const res = await voicesApi.rename(id, nextName)
    setUserVoices((prev) => prev.map((v) => (v.id === id ? res.voice : v)))
    const activityRes = await voicesApi.activity()
    setUserActivity(activityRes.activity || [])
  }

  const handleDeleteVoice = async (id) => {
    await voicesApi.remove(id)
    setUserVoices((prev) => prev.filter((v) => v.id !== id))
    if (selectedVoiceId === id) {
      setSelectedVoiceId(DEMO_VOICES[0].id)
    }
    const activityRes = await voicesApi.activity()
    setUserActivity(activityRes.activity || [])
  }

  const handleClearUserVoices = async () => {
    if (!user) return
    await voicesApi.clearAll()
    setUserVoices([])
    setSelectedVoiceId(DEMO_VOICES[0].id)
    const activityRes = await voicesApi.activity()
    setUserActivity(activityRes.activity || [])
  }

  const handleResetWorkspace = () => {
    setSelectedVoiceId(DEMO_VOICES[0].id)
    setSettings(DEFAULT_SETTINGS)
  }

  const handleToggleStudioRecord = () => {
    if (!user) {
      setAuthModal({ open: true, mode: 'login' })
      return
    }
    if (recorder.isRecording) recorder.stopRecording()
    else recorder.startRecording()
  }

  return (
    <div className="relative bg-[#101612] text-[#F3F0E6] min-h-screen">
      <div className="studio-grain fixed inset-0 pointer-events-none z-10" aria-hidden="true" />

      <WorldCanvas
        scrollProgressRef={scrollProgressRef}
        voices={voices}
        selectedVoice={selectedVoice}
        onSelectVoice={handleSelectVoice}
        onHoverVoice={setHoveredVoice}
        studioState={{
          isRecording: recorder.isRecording,
          meterLevel: recorder.meterLevel,
          hasAudio: studioHasAudio,
          onToggleRecord: handleToggleStudioRecord,
        }}
        converterState={{
          isMonitoring: mic.isMonitoring,
          level: mic.level,
          bars: mic.bars,
        }}
      />

      <TopHud
        activeScene={activeScene}
        onJumpScene={scrollToProgress}
        selectedVoice={selectedVoice}
        user={user}
        authReady={authReady}
        onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onLogout={handleLogout}
      />

      {/* Spatial Chapter Title */}
      <div className="fixed top-20 left-0 right-0 z-20 px-4 pointer-events-none">
        <div
          key={activeScene}
          className="animate-page-enter max-w-xl mx-auto text-center select-none"
        >
          <div className="font-mono-tech text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-[#A8D5A0]">
            {SCENE_CHAPTERS[activeScene]?.eyebrow}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F3F0E6] mt-1">
            {SCENE_CHAPTERS[activeScene]?.title}
          </h1>
          <p className="text-[11px] sm:text-xs text-[#A8B2A4] mt-1 px-2">
            {SCENE_CHAPTERS[activeScene]?.subtitle}
          </p>
        </div>
      </div>

      {/* Right-Edge Minimal Depth Progress Rail */}
      <aside
        aria-label="Scroll depth progress"
        className="fixed right-4 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col items-end gap-2.5 pointer-events-auto"
      >
        {SCENE_CHAPTERS.map((ch, idx) => {
          const active = activeScene === ch.id
          const isLocked = !user && ch.id > 0
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() =>
                isLocked ? setAuthModal({ open: true, mode: 'login' }) : scrollToProgress(idx * 0.25)
              }
              title={isLocked ? `Login to unlock ${ch.label}` : ch.label}
              className="group flex items-center gap-2 cursor-pointer"
            >
              <span
                className={`font-mono-tech text-[10px] tracking-wider transition-opacity duration-200 inline-flex items-center gap-1 ${
                  active
                    ? 'opacity-100 text-[#C2E5AD]'
                    : isLocked
                      ? 'opacity-0 group-hover:opacity-100 text-[#D6B978]'
                      : 'opacity-0 group-hover:opacity-100 text-[#A8B2A4]'
                }`}
              >
                {isLocked && <Lock className="h-2.5 w-2.5" />}
                {ch.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  active
                    ? 'w-3 h-3 bg-[#A8D5A0] ring-2 ring-[#D6B978]/40'
                    : isLocked
                      ? 'w-2 h-2 bg-[#39473B] group-hover:bg-[#D6B978]'
                      : 'w-2 h-2 bg-[#39473B] group-hover:bg-[#A8B2A4]'
                }`}
              />
            </button>
          )
        })}
      </aside>

      {/* 500vh Continuous Spatial Scroll Track */}
      <div ref={scrollTrackRef} className="relative z-10 pointer-events-none">
        {SCENE_CHAPTERS.map((ch) => (
          <section key={ch.id} aria-label={ch.label} className="h-screen w-full" />
        ))}
      </div>

      {/* Active Scene Floating Minimal Interface Layer */}
      <div className="fixed bottom-4 left-0 right-0 z-30 px-3 sm:px-6 lg:px-8 pointer-events-none">
        {!authReady ? (
          <div className="max-w-md mx-auto pointer-events-auto rounded-full bg-[#101612]/88 backdrop-blur-md border border-[#39473B] px-5 py-2.5 text-center font-mono-tech text-[11px] text-[#A8B2A4]">
            VERIFYING STUDIO SESSION...
          </div>
        ) : !user ? (
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-page-enter">
            <div className="pointer-events-auto max-w-lg space-y-3 p-5 rounded-[16px] bg-[#101612]/88 backdrop-blur-md border border-[#D6B978]/40 shadow-[0_24px_60px_rgba(0,0,0,0.62)]">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge tone="gold" dot>
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3 w-3" />
                    {activeScene === 0 ? 'Sections Locked' : `${SCENE_CHAPTERS[activeScene]?.label} Locked`}
                  </span>
                </Badge>
                <span className="font-mono-tech text-[10px] text-[#A8B2A4]">
                  AUTHENTICATION REQUIRED
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#A8B2A4] leading-relaxed">
                Login or create a Resona account to unlock <strong className="text-[#F3F0E6]">Voice Studio</strong>,{' '}
                <strong className="text-[#F3F0E6]">Voice Library</strong>, <strong className="text-[#F3F0E6]">Live Converter</strong>, and{' '}
                <strong className="text-[#F3F0E6]">Horizon</strong>.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Magnetic>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={LogIn}
                    onClick={() => setAuthModal({ open: true, mode: 'login' })}
                  >
                    Login to Unlock
                  </Button>
                </Magnetic>
                <Magnetic>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={UserPlus}
                    onClick={() => setAuthModal({ open: true, mode: 'signup' })}
                  >
                    Sign Up
                  </Button>
                </Magnetic>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAuthModal({ open: true, mode: 'login' })}
              className="pointer-events-auto self-center sm:self-end inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#101612]/85 border border-[#D6B978]/45 hover:border-[#D6B978] text-[11px] font-mono-tech text-[#D6B978] hover:text-[#F3F0E6] transition-colors cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>SIGN IN TO EXPLORE SECTIONS</span>
            </button>
          </div>
        ) : (
          <>
            {activeScene === 0 && (
              <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-page-enter">
                <div className="pointer-events-auto max-w-md space-y-2.5 p-4 rounded-[14px] bg-[#101612]/80 backdrop-blur-md border border-[#39473B]">
                  <div className="flex items-center gap-2">
                    <Badge tone="accent" dot>
                      Interactive 3D Audio World
                    </Badge>
                    <span className="font-mono-tech text-[10px] text-[#D6B978]">
                      {voices.length} PROFILES
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#A8B2A4] leading-relaxed">
                    Scroll continuously through five acoustic chambers—from voice capture and WaveSurfer
                    inspection to real-time Web Audio reactivity.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Magnetic>
                      <Button
                        size="sm"
                        variant="primary"
                        icon={Mic}
                        onClick={() => scrollToProgress(0.25)}
                      >
                        Enter Voice Studio
                      </Button>
                    </Magnetic>
                    <Magnetic>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Radio}
                        onClick={() => scrollToProgress(0.75)}
                      >
                        Live Converter
                      </Button>
                    </Magnetic>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => scrollToProgress(0.25)}
                  className="pointer-events-auto self-center sm:self-end inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#101612]/85 border border-[#39473B] hover:border-[#A8D5A0] text-[11px] font-mono-tech text-[#A8B2A4] hover:text-[#F3F0E6] transition-colors cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5 text-[#A8D5A0]" />
                  <span>SCROLL TO EXPLORE</span>
                </button>
              </div>
            )}

            {activeScene === 1 && (
              <div className="animate-page-enter">
                <StudioHud
                  user={user}
                  onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
                  recorder={recorder}
                  defaultLanguage={settings.defaultLanguage}
                  noiseDefault={settings.noiseSuppressionDefault}
                  onCreateProfile={handleCreateProfile}
                  onJumpToLibrary={() => scrollToProgress(0.5)}
                  onAudioPresenceChange={setStudioHasAudio}
                />
              </div>
            )}

            {activeScene === 2 && (
              <div className="animate-page-enter">
                <LibraryHud
                  user={user}
                  onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
                  voices={voices}
                  selectedVoice={selectedVoice}
                  hoveredVoice={hoveredVoice}
                  onSelectVoice={handleSelectVoice}
                  onRenameVoice={handleRenameVoice}
                  onDeleteVoice={handleDeleteVoice}
                />
              </div>
            )}

            {activeScene === 3 && (
              <div className="animate-page-enter">
                <ConverterHud
                  mic={mic}
                  voices={voices}
                  selectedVoice={selectedVoice}
                  onSelectVoice={handleSelectVoice}
                  defaultLanguage={settings.defaultLanguage}
                />
              </div>
            )}

            {activeScene === 4 && (
              <div className="max-w-[1100px] mx-auto pointer-events-auto rounded-full bg-[#101612]/88 backdrop-blur-md border border-[#39473B] px-5 py-3 flex flex-wrap items-center justify-between gap-3 animate-page-enter shadow-[0_24px_60px_rgba(0,0,0,0.62)]">
                <div className="flex items-center gap-3">
                  <Badge tone="gold" dot>
                    Consent-First Voice Tech
                  </Badge>
                  <span className="text-xs text-[#A8B2A4] hidden sm:inline">
                    Authorized speaker profiles with explicit consent safeguards
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Clock}
                    onClick={() => setActivityOpen(true)}
                  >
                    Session Log
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={SlidersHorizontal}
                    onClick={() => setSettingsOpen(true)}
                  >
                    Settings
                  </Button>
                  <Magnetic>
                    <Button
                      size="sm"
                      variant="primary"
                      icon={ArrowUp}
                      onClick={() => scrollToProgress(0)}
                    >
                      Back to Universe
                    </Button>
                  </Magnetic>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Auth Modal (Login / Sign Up / Forgot Password) */}
      <AuthModal
        open={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onAuthenticated={handleAuthenticated}
      />

      {/* Profile Modal */}
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user}
        userVoiceCount={userVoices.length}
        onUserUpdated={setUser}
      />

      {/* Session Activity Modal */}
      <Modal
        open={Boolean(user) && activityOpen}
        onClose={() => setActivityOpen(false)}
        title="Session Audio Activity"
        description="Chronological log of demo samples and account actions."
        maxWidth="max-w-lg"
      >
        <div className="divide-y divide-[#39473B] max-h-72 overflow-y-auto">
          {activity.map((item) => (
            <div key={item.id} className="py-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-medium text-[#F3F0E6] truncate">{item.title}</p>
                  {item.isDemo && (
                    <span className="font-mono-tech text-[10px] text-[#59685B]">DEMO</span>
                  )}
                </div>
                <p className="text-[11px] text-[#59685B] truncate mt-0.5">{item.detail}</p>
              </div>
              <span className="font-mono-tech text-[11px] text-[#59685B] shrink-0">
                {item.timestamp}
              </span>
            </div>
          ))}
        </div>
      </Modal>

      {/* Studio Settings Modal */}
      <SettingsModal
        open={Boolean(user) && settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        devices={mic.devices}
        outputDevices={mic.outputDevices}
        userVoiceCount={userVoices.length}
        onClearUserVoices={handleClearUserVoices}
        onResetWorkspace={handleResetWorkspace}
      />
    </div>
  )
}
