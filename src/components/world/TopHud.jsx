import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  Lock,
  LogOut,
  Menu,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react'
import logoImg from '../../assets/logo.png'

const SCENE_WAYPOINTS = [
  { id: 0, label: 'Universe', index: '01', progress: 0 },
  { id: 1, label: 'Voice Studio', index: '02', progress: 0.25 },
  { id: 2, label: 'Voice Library', index: '03', progress: 0.5 },
  { id: 3, label: 'Live Converter', index: '04', progress: 0.75 },
  { id: 4, label: 'Horizon', index: '05', progress: 1.0 },
]

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'RS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function TopHud({
  activeScene,
  onJumpScene,
  selectedVoice,
  user,
  authReady,
  onOpenAuth,
  onOpenProfile,
  onOpenSettings,
  onLogout,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 px-3 sm:px-6 lg:px-8 pt-3 pointer-events-none">
        <div className="max-w-[1440px] mx-auto h-13 px-3.5 sm:px-4 rounded-full bg-[#101612]/88 backdrop-blur-md border border-[#39473B] flex items-center justify-between gap-3 pointer-events-auto">
          {/* Brand + Mobile Trigger */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open scene navigation"
              className="lg:hidden h-8 w-8 shrink-0 rounded-full bg-[#18211B] border border-[#39473B] flex items-center justify-center text-[#F3F0E6] hover:border-[#A8D5A0] cursor-pointer"
            >
              <Menu className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onJumpScene(0)}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <div className="h-8 w-8 rounded-full bg-[#090E0B] border border-[#39473B] flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                <img src={logoImg} alt="Resona" className="h-full w-full object-contain" />
              </div>
              <span className="font-display text-sm font-semibold tracking-[-0.02em] text-[#F3F0E6] whitespace-nowrap">
                Resona
              </span>
            </button>
          </div>

          {/* Spatial Scene Waypoints */}
          <nav aria-label="3D Scene Waypoints" className="hidden lg:flex items-center gap-1">
            {SCENE_WAYPOINTS.map((wp) => {
              const isActive = activeScene === wp.id
              const isLocked = !user && wp.id > 0
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => (isLocked ? onOpenAuth('login') : onJumpScene(wp.progress))}
                  aria-current={isActive ? 'location' : undefined}
                  title={isLocked ? `Sign in to unlock ${wp.label}` : wp.label}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#A8D5A0] text-[#101612] shadow-sm'
                      : isLocked
                        ? 'text-[#59685B] hover:text-[#D6B978] hover:bg-[#18211B]'
                        : 'text-[#A8B2A4] hover:text-[#F3F0E6] hover:bg-[#1D2921]'
                  }`}
                >
                  <span
                    className={`font-mono-tech text-[10px] ${
                      isActive ? 'text-[#101612]/75' : 'text-[#59685B]'
                    }`}
                  >
                    {wp.index}
                  </span>
                  <span>{wp.label}</span>
                  {isLocked && <Lock className="h-3 w-3 text-[#D6B978]/75" />}
                </button>
              )
            })}
          </nav>

          {/* Right Target Chip + Auth Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => onJumpScene(0.5)}
                title="Jump to Voice Library"
                className="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-[#18211B] border border-[#39473B] hover:border-[#D6B978]/65 transition-colors text-[11px] cursor-pointer max-w-[175px]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#D6B978] shrink-0" />
                <span className="text-[#F3F0E6] truncate">
                  {selectedVoice?.name?.split('—')[0]?.trim() || 'No Target'}
                </span>
              </button>
            )}

            {authReady && !user && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="h-8 px-3 rounded-full bg-[#18211B] border border-[#39473B] hover:border-[#A8D5A0] text-xs font-medium text-[#F3F0E6] transition-colors cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="h-8 px-3.5 rounded-full bg-[#A8D5A0] hover:bg-[#C2E5AD] text-xs font-medium text-[#101612] transition-colors cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            )}

            {user && (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-label="Open account menu"
                  className="h-8 pl-1 pr-2.5 rounded-full bg-[#18211B] border border-[#D6B978]/60 hover:border-[#D6B978] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span className="h-6 w-6 rounded-full bg-[#26362B] border border-[#D6B978]/65 flex items-center justify-center font-display text-[10px] font-semibold text-[#F3F0E6] overflow-hidden">
                    {user.profile_image_url ? (
                      <img
                        src={user.profile_image_url}
                        alt={user.full_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(user.full_name)
                    )}
                  </span>
                  <span className="hidden sm:inline text-xs font-medium text-[#F3F0E6] max-w-[110px] truncate">
                    {user.full_name.split(' ')[0]}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#A8B2A4] transition-transform duration-150 ${
                      menuOpen ? 'rotate-180 text-[#D6B978]' : ''
                    }`}
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="animate-dropdown absolute right-0 mt-2 w-60 rounded-[14px] bg-[#1D2921] border border-[#39473B] shadow-[0_20px_48px_rgba(0,0,0,0.6)] overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-[#39473B] bg-[#18211B]">
                      <p className="text-xs font-semibold text-[#F3F0E6] truncate">
                        {user.full_name}
                      </p>
                      <p className="text-[11px] text-[#A8B2A4] truncate">{user.email}</p>
                    </div>

                    <div className="p-1.5 space-y-0.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false)
                          onOpenProfile()
                        }}
                        className="w-full px-3 py-2 rounded-[9px] text-left text-xs text-[#F3F0E6] hover:bg-[#26362B] flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <User className="h-3.5 w-3.5 text-[#A8D5A0]" />
                        <span>Profile</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false)
                          onOpenSettings()
                        }}
                        className="w-full px-3 py-2 rounded-[9px] text-left text-xs text-[#F3F0E6] hover:bg-[#26362B] flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-[#A8D5A0]" />
                        <span>Account Settings</span>
                      </button>

                      <div className="my-1 border-t border-[#39473B]" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false)
                          onLogout()
                        }}
                        className="w-full px-3 py-2 rounded-[9px] text-left text-xs text-[#D4846A] hover:bg-[rgba(212,132,106,0.12)] flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!user && (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                aria-label="Workspace locked — Login to unlock"
                title="Login to unlock settings"
                className="h-8 w-8 rounded-full bg-[#18211B] border border-[#39473B] hover:border-[#D6B978] flex items-center justify-center text-[#D6B978] transition-colors cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="animate-backdrop fixed inset-0 bg-black/75"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full bg-[#101612] border-r border-[#39473B] p-5 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#39473B]">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-[#090E0B] border border-[#39473B] flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                    <img src={logoImg} alt="Resona" className="h-full w-full object-contain" />
                  </div>
                  <span className="font-display text-sm font-semibold text-[#F3F0E6]">
                    Resona
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close scene menu"
                  className="h-8 w-8 rounded-full flex items-center justify-center text-[#A8B2A4] hover:text-[#F3F0E6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                {SCENE_WAYPOINTS.map((wp) => {
                  const isActive = activeScene === wp.id
                  const isLocked = !user && wp.id > 0
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => {
                        setMobileOpen(false)
                        if (isLocked) onOpenAuth('login')
                        else onJumpScene(wp.progress)
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-[10px] text-sm font-medium cursor-pointer ${
                        isActive
                          ? 'bg-[#A8D5A0] text-[#101612]'
                          : isLocked
                            ? 'text-[#59685B] hover:text-[#D6B978] hover:bg-[#18211B]'
                            : 'text-[#A8B2A4] hover:text-[#F3F0E6] hover:bg-[#1D2921]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{wp.label}</span>
                        {isLocked && <Lock className="h-3.5 w-3.5 text-[#D6B978]/75" />}
                      </span>
                      <span className="font-mono-tech text-[11px] opacity-75">{wp.index}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              {user ? (
                <>
                  <div className="px-3.5 py-2.5 rounded-[10px] bg-[#18211B] border border-[#39473B]">
                    <p className="text-xs font-semibold text-[#F3F0E6] truncate">{user.full_name}</p>
                    <p className="text-[11px] text-[#A8B2A4] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      onOpenProfile()
                    }}
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[#18211B] border border-[#39473B] text-xs font-medium text-[#F3F0E6] flex items-center justify-between cursor-pointer"
                  >
                    <span>Profile</span>
                    <User className="h-3.5 w-3.5 text-[#A8D5A0]" />
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      onOpenAuth('login')
                    }}
                    className="py-2 rounded-[10px] bg-[#18211B] border border-[#39473B] text-xs font-medium text-[#F3F0E6] cursor-pointer"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      onOpenAuth('signup')
                    }}
                    className="py-2 rounded-[10px] bg-[#A8D5A0] text-xs font-medium text-[#101612] cursor-pointer"
                  >
                    Sign Up
                  </button>
                </div>
              )}

              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenSettings()
                  }}
                  className="w-full px-3.5 py-2.5 rounded-[10px] bg-[#18211B] border border-[#39473B] text-xs font-medium text-[#F3F0E6] flex items-center justify-between cursor-pointer"
                >
                  <span>Account Settings</span>
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#A8D5A0]" />
                </button>
              )}

              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onLogout()
                  }}
                  className="w-full px-3.5 py-2.5 rounded-[10px] bg-[rgba(212,132,106,0.1)] border border-[rgba(212,132,106,0.3)] text-xs font-medium text-[#D4846A] flex items-center justify-between cursor-pointer"
                >
                  <span>Logout</span>
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
