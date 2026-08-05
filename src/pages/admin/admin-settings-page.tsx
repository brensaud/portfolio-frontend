import { useEffect, useState } from 'react'
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { usePageTitle } from '@/hooks/use-page-title'
import {
  useAdminProfile,
  useChangePassword,
  useUpdateProfile,
} from '@/features/admin/settings/use-admin-settings'
import { type AdminProfileOut, type ProfileUpdatePayload } from '@/lib/admin-api'

// ─── Profile form ─────────────────────────────────────────────────────────────

function ProfileForm({
  initial,
  onSave,
  isSaving,
}: {
  initial: AdminProfileOut
  onSave: (payload: ProfileUpdatePayload) => void
  isSaving: boolean
}) {
  const [name,           setName]           = useState(initial.name)
  const [role,           setRole]           = useState(initial.role)
  const [tagline,        setTagline]        = useState(initial.tagline)
  const [bio,            setBio]            = useState(initial.bio ?? '')
  const [github,         setGithub]         = useState(initial.github ?? '')
  const [linkedin,       setLinkedin]       = useState(initial.linkedin ?? '')
  const [email,          setEmail]          = useState(initial.email ?? '')
  const [twitterHandle,  setTwitterHandle]  = useState(initial.twitter_handle ?? '')

  useEffect(() => {
    setName(initial.name)
    setRole(initial.role)
    setTagline(initial.tagline)
    setBio(initial.bio ?? '')
    setGithub(initial.github ?? '')
    setLinkedin(initial.linkedin ?? '')
    setEmail(initial.email ?? '')
    setTwitterHandle(initial.twitter_handle ?? '')
  }, [initial])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSave({
      name,
      role,
      tagline,
      bio:            bio || null,
      github:         github || null,
      linkedin:       linkedin || null,
      email:          email || null,
      twitter_handle: twitterHandle || null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="sf-name">
            Name <span className="text-error">*</span>
          </label>
          <Input
            id="sf-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={200}
            placeholder="Bren Saud"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="sf-role">
            Role <span className="text-error">*</span>
          </label>
          <Input
            id="sf-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
            maxLength={200}
            placeholder="Python Backend Engineer"
          />
        </div>

        <div className="col-span-full space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="sf-tagline">
            Tagline <span className="text-error">*</span>
          </label>
          <Input
            id="sf-tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            required
            maxLength={500}
            placeholder="Building production-grade backend systems and AI products."
          />
        </div>

        <div className="col-span-full space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="sf-bio">
            Bio <span className="font-normal text-text-tertiary">(optional)</span>
          </label>
          <Textarea
            id="sf-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="2–4 sentences about you shown on the About page."
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="sf-github">
            GitHub URL
          </label>
          <Input
            id="sf-github"
            type="url"
            value={github}
            onChange={(e) => setGithub(e.target.value)}
            maxLength={300}
            placeholder="https://github.com/brensaud"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="sf-linkedin">
            LinkedIn URL
          </label>
          <Input
            id="sf-linkedin"
            type="url"
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
            maxLength={300}
            placeholder="https://linkedin.com/in/brensaud"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="sf-email">
            Email
          </label>
          <Input
            id="sf-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={300}
            placeholder="hello@example.com"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="sf-twitter">
            X / Twitter handle
          </label>
          <Input
            id="sf-twitter"
            value={twitterHandle}
            onChange={(e) => setTwitterHandle(e.target.value)}
            maxLength={100}
            placeholder="@brensaud"
          />
        </div>
      </div>

      <Button type="submit" variant="primary" disabled={isSaving}>
        {isSaving && <Loader2 size={14} className="animate-spin" aria-hidden />}
        Save profile
      </Button>
    </form>
  )
}

// ─── Password form ────────────────────────────────────────────────────────────

function PasswordForm() {
  const changePassword = useChangePassword()
  const [current,  setCurrent]  = useState('')
  const [next,     setNext]     = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [showPw,   setShowPw]   = useState(false)

  const mismatch = next !== '' && confirm !== '' && next !== confirm
  const tooShort = next.length > 0 && next.length < 12

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (mismatch || tooShort) return
    changePassword.mutate(
      { current_password: current, new_password: next },
      {
        onSuccess: () => {
          setCurrent('')
          setNext('')
          setConfirm('')
        },
      },
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-5">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="pw-current">
            Current password
          </label>
          <div className="relative">
            <Input
              id="pw-current"
              type={showPw ? 'text' : 'password'}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute inset-y-0 right-3 flex items-center text-text-tertiary hover:text-text-primary"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="pw-new">
            New password <span className="font-normal text-text-tertiary">(min 12 chars)</span>
          </label>
          <Input
            id="pw-new"
            type={showPw ? 'text' : 'password'}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            required
            minLength={12}
            autoComplete="new-password"
            aria-invalid={tooShort}
          />
          {tooShort && (
            <p className="text-xs text-error">Must be at least 12 characters.</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="pw-confirm">
            Confirm new password
          </label>
          <Input
            id="pw-confirm"
            type={showPw ? 'text' : 'password'}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            autoComplete="new-password"
            aria-invalid={mismatch}
          />
          {mismatch && (
            <p className="text-xs text-error">Passwords do not match.</p>
          )}
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        disabled={changePassword.isPending || mismatch || tooShort}
      >
        {changePassword.isPending && (
          <Loader2 size={14} className="animate-spin" aria-hidden />
        )}
        Change password
      </Button>
    </form>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function AdminSettingsPage() {
  usePageTitle('Settings')

  const { data, isLoading, isError } = useAdminProfile()
  const update = useUpdateProfile()

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <div className="mb-10">
        <p className="text-xs font-medium uppercase tracking-widest text-text-tertiary">Admin</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">Settings</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Manage your public profile and account security.
        </p>
      </div>

      {/* Profile section */}
      <section aria-labelledby="profile-heading" className="mb-12">
        <h2
          id="profile-heading"
          className="mb-6 text-base font-semibold text-text-primary"
        >
          Profile
        </h2>

        {isLoading && (
          <div className="space-y-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} variant="rect" className="h-10 w-full" />
            ))}
          </div>
        )}

        {isError && (
          <div className="flex items-center gap-3 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
            <AlertCircle size={16} aria-hidden />
            Failed to load profile settings.
          </div>
        )}

        {data && (
          <ProfileForm
            initial={data}
            onSave={(payload) => update.mutate(payload)}
            isSaving={update.isPending}
          />
        )}
      </section>

      <hr className="border-border" />

      {/* Password section */}
      <section aria-labelledby="password-heading" className="mt-12">
        <h2
          id="password-heading"
          className="mb-2 text-base font-semibold text-text-primary"
        >
          Change password
        </h2>
        <p className="mb-6 text-sm text-text-secondary">
          Changing your password revokes all active sessions — you will be signed out everywhere.
        </p>
        <PasswordForm />
      </section>
    </div>
  )
}
