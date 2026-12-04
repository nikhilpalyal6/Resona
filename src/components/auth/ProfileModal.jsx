import { useState } from 'react'
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react'
import { Badge } from '../ui/Badge.jsx'
import { Button } from '../ui/Button.jsx'
import { Modal } from '../ui/Modal.jsx'
import { useAuth } from '../../context/useAuth.js'

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'RS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatDateLabel(value) {
  if (!value) return 'TODAY'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10)
  return date.toISOString().slice(0, 10)
}

export function ProfileModal({ open, onClose, user, userVoiceCount }) {
  if (!open || !user) return null
  return (
    <ProfileModalSession
      key={user.id}
      onClose={onClose}
      user={user}
      userVoiceCount={userVoiceCount}
    />
  )
}

function ProfileModalSession({ onClose, user, userVoiceCount }) {
  const { updateProfile } = useAuth()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [profileImageUrl, setProfileImageUrl] = useState(user?.profile_image_url || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }

    const trimmedUrl = profileImageUrl.trim()
    if (trimmedUrl && !/^https?:\/\//i.test(trimmedUrl)) {
      setError('Profile image URL must start with http:// or https://.')
      return
    }

    setSaving(true)
    try {
      await updateProfile({
        full_name: fullName.trim(),
        profile_image_url: trimmedUrl || null,
      })
      setSuccess('Profile details updated.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Studio Profile"
      description="Authenticated Resona identity synced with Firebase Auth and MongoDB Atlas."
      maxWidth="max-w-lg"
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4 p-4 rounded-[12px] bg-[#18211B] border border-[#39473B]">
          <div className="flex items-center gap-3.5 min-w-0">
            {user.profile_image_url ? (
              <img
                src={user.profile_image_url}
                alt={user.full_name}
                className="h-12 w-12 rounded-full object-cover border border-[#D6B978]/70 shrink-0"
              />
            ) : (
              <div className="h-12 w-12 rounded-full bg-[#26362B] border border-[#D6B978]/70 flex items-center justify-center font-display text-base font-semibold text-[#F3F0E6] shrink-0">
                {getInitials(user.full_name)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F3F0E6] truncate">{user.full_name}</p>
              <p className="text-xs text-[#A8B2A4] truncate">{user.email}</p>
              <p className="font-mono-tech text-[10px] text-[#59685B] mt-1">
                MEMBER SINCE {formatDateLabel(user.created_at)}
              </p>
            </div>
          </div>

          <Badge tone="gold" dot>
            {userVoiceCount} Profiles
          </Badge>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-[10px] bg-[rgba(212,132,106,0.12)] border border-[rgba(212,132,106,0.34)] text-xs text-[#F3F0E6]">
            <AlertCircle className="h-4 w-4 text-[#D4846A] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 p-3 rounded-[10px] bg-[rgba(168,213,160,0.12)] border border-[rgba(168,213,160,0.34)] text-xs text-[#F3F0E6]">
            <CheckCircle2 className="h-4 w-4 text-[#A8D5A0] shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label htmlFor="profile-fullname" className="block text-xs font-medium text-[#A8B2A4] mb-1.5">
              Display Name
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3.5 rounded-[10px] bg-[#101612] border border-[#39473B] text-sm text-[#F3F0E6] focus:border-[#A8D5A0] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-image-url" className="block text-xs font-medium text-[#A8B2A4] mb-1.5">
              Profile Image URL (Optional)
            </label>
            <input
              id="profile-image-url"
              type="url"
              value={profileImageUrl}
              onChange={(e) => setProfileImageUrl(e.target.value)}
              placeholder="https://example.com/avatar.png"
              className="w-full h-10 px-3.5 rounded-[10px] bg-[#101612] border border-[#39473B] text-sm text-[#F3F0E6] placeholder:text-[#59685B] focus:border-[#A8D5A0] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A8B2A4]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#A8D5A0]" />
              Firebase Auth Verified
            </span>
            <Button type="submit" variant="primary" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  )
}
