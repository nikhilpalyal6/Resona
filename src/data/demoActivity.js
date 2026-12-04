export const DEMO_ACTIVITY = [
  {
    id: 'act-1',
    title: 'Demo profile loaded: Arjun — Studio Baritone',
    detail: '48 kHz WAV reference sample · Acoustic profile ready',
    timestamp: 'Today, 18:40',
    type: 'profile',
    isDemo: true,
  },
  {
    id: 'act-2',
    title: 'Sample validation check: Simran — Warm Conversational',
    detail: '00:15 FLAC · Acoustic preview buffer verified',
    timestamp: 'Today, 17:15',
    type: 'audio',
    isDemo: true,
  },
  {
    id: 'act-3',
    title: 'Live Converter workspace initialized',
    detail: 'Web Audio input monitor ready · Signal routing active',
    timestamp: 'Yesterday, 21:05',
    type: 'system',
    isDemo: true,
  },
  {
    id: 'act-4',
    title: 'Demo profile loaded: Claire — Documentary Alto',
    detail: '00:24 WAV · English reference template',
    timestamp: 'Nov 28',
    type: 'profile',
    isDemo: true,
  },
]

export const DEFAULT_SETTINGS = {
  inputDeviceId: 'default',
  outputDeviceId: 'default',
  defaultLanguage: 'English',
  sampleRate: '48000',
  audioQuality: 'Studio (24-bit / 48 kHz)',
  noiseSuppressionDefault: true,
  storeLocalRecordings: true,
  aiDisclosureBanner: true,
  requireConsentBeforeSave: true,
}
