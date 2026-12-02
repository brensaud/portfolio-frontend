/**
 * AdminResumePage — admin editor for all resume sections at /admin/resume.
 *
 * Tabs: PDF Versions | Profile | Experience | Skills | Education | Certifications
 * Each tab shows a list of items with inline edit and delete actions,
 * plus an "Add" form to create new entries.
 */

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { ResumeVersionsPanel } from '@/features/admin/resume/resume-versions-panel'
import { Loader2, Plus, Trash2, Pencil, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { usePageTitle } from '@/hooks/use-page-title'
import {
  useAdminResume,
  useUpdateResumeProfile,
  useCreateExperience,
  useUpdateExperience,
  useDeleteExperience,
  useCreateSkillGroup,
  useUpdateSkillGroup,
  useDeleteSkillGroup,
  useCreateEducation,
  useUpdateEducation,
  useDeleteEducation,
  useCreateCertification,
  useUpdateCertification,
  useDeleteCertification,
} from '@/features/admin/resume/use-admin-resume'
import type {
  AdminResumeExperienceOut,
  AdminResumeSkillGroupOut,
  AdminResumeEducationOut,
  AdminResumeCertificationOut,
  CredentialStatus,
} from '@/lib/admin-api'

type Tab = 'versions' | 'profile' | 'experience' | 'skills' | 'education' | 'certifications'

const TABS: { id: Tab; label: string }[] = [
  { id: 'versions', label: 'PDF versions' },
  { id: 'profile', label: 'Profile' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'education', label: 'Education' },
  { id: 'certifications', label: 'Certifications' },
]

const STATUS_OPTIONS: CredentialStatus[] = ['Completed', 'In progress', 'Planned', 'Self-directed']

// ─── Profile tab ──────────────────────────────────────────────────────────────

function ProfileTab() {
  const { data } = useAdminResume()
  const update = useUpdateResumeProfile()

  const [headline, setHeadline] = useState('')
  const [paragraphs, setParagraphs] = useState('')
  const [pdfUrl, setPdfUrl] = useState('')
  const [loaded, setLoaded] = useState(false)

  // Populate fields once data arrives
  if (data && !loaded) {
    setHeadline(data.profile.headline)
    setParagraphs(data.profile.summary_paragraphs.join('\n\n'))
    setPdfUrl(data.profile.pdf_url ?? '')
    setLoaded(true)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    update.mutate({
      headline,
      summary_paragraphs: paragraphs
        .split('\n\n')
        .map((p) => p.trim())
        .filter(Boolean),
      pdf_url: pdfUrl || null,
    })
  }

  if (!data) return <Skeleton className="h-40 w-full" />

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-5">
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-text-primary" htmlFor="rp-headline">
          Headline <span className="text-error">*</span>
        </label>
        <Input
          id="rp-headline"
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          required
          maxLength={300}
          placeholder="Python backend engineer focused on…"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-text-primary" htmlFor="rp-paragraphs">
          Summary paragraphs
          <span className="ml-2 text-xs font-normal text-text-tertiary">
            (separate paragraphs with a blank line)
          </span>
        </label>
        <Textarea
          id="rp-paragraphs"
          value={paragraphs}
          onChange={(e) => setParagraphs(e.target.value)}
          rows={10}
          placeholder="Para 1…&#10;&#10;Para 2…"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-text-primary" htmlFor="rp-pdf">
          PDF URL
          <span className="ml-2 text-xs font-normal text-text-tertiary">(e.g. /resume.pdf)</span>
        </label>
        <Input
          id="rp-pdf"
          disabled={data.profile.pdf_managed}
          aria-describedby="resume-legacy-help"
          value={pdfUrl}
          onChange={(e) => setPdfUrl(e.target.value)}
          maxLength={500}
          placeholder="/resume.pdf"
        />
        <p id="resume-legacy-help" className="text-xs text-text-secondary">
          {data.profile.pdf_managed
            ? 'The PDF Versions tab controls the public download.'
            : 'Legacy download link. Activate a version in PDF Versions to manage uploaded PDFs.'}
        </p>
      </div>

      <Button type="submit" variant="primary" disabled={update.isPending}>
        {update.isPending && <Loader2 size={14} className="mr-2 animate-spin" aria-hidden />}
        Save profile
      </Button>
    </form>
  )
}

// ─── Experience tab ───────────────────────────────────────────────────────────

function ExperienceRow({ item }: { item: AdminResumeExperienceOut }) {
  const update = useUpdateExperience()
  const remove = useDeleteExperience()
  const [editing, setEditing] = useState(false)
  const [role, setRole] = useState(item.role)
  const [context, setContext] = useState(item.context)
  const [period, setPeriod] = useState(item.period)
  const [highlights, setHighlights] = useState(item.highlights.join('\n'))

  function save() {
    update.mutate(
      {
        id: item.id,
        payload: {
          role,
          context,
          period,
          highlights: highlights
            .split('\n')
            .map((h) => h.trim())
            .filter(Boolean),
        },
      },
      { onSuccess: () => setEditing(false) },
    )
  }

  if (!editing) {
    return (
      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium text-text-primary">{item.role}</p>
            <p className="text-sm text-text-secondary">
              {item.context} · {item.period}
            </p>
            <ul className="mt-2 space-y-1">
              {item.highlights.map((h, i) => (
                <li key={i} className="text-xs text-text-tertiary">
                  • {h}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label="Edit">
              <Pencil size={14} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => remove.mutate(item.id)}
              disabled={remove.isPending}
              aria-label="Delete"
              className="text-error hover:text-error"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 rounded-lg border border-accent bg-surface p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Role</label>
          <Input value={role} onChange={(e) => setRole(e.target.value)} maxLength={200} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Context</label>
          <Input value={context} onChange={(e) => setContext(e.target.value)} maxLength={200} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Period</label>
          <Input value={period} onChange={(e) => setPeriod(e.target.value)} maxLength={100} />
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-text-tertiary">Highlights (one per line)</label>
        <Textarea value={highlights} onChange={(e) => setHighlights(e.target.value)} rows={4} />
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="primary" onClick={save} disabled={update.isPending}>
          {update.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
          <span className="ml-1">Save</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
          <X size={12} />
          <span className="ml-1">Cancel</span>
        </Button>
      </div>
    </div>
  )
}

function ExperienceTab() {
  const { data } = useAdminResume()
  const create = useCreateExperience()
  const [adding, setAdding] = useState(false)
  const [role, setRole] = useState('')
  const [context, setContext] = useState('')
  const [period, setPeriod] = useState('')
  const [highlights, setHighlights] = useState('')

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    create.mutate(
      {
        role,
        context,
        period,
        highlights: highlights
          .split('\n')
          .map((h) => h.trim())
          .filter(Boolean),
      },
      {
        onSuccess: () => {
          setAdding(false)
          setRole('')
          setContext('')
          setPeriod('')
          setHighlights('')
        },
      },
    )
  }

  if (!data) return <Skeleton className="h-40 w-full" />

  return (
    <div className="space-y-4">
      {data.experience.map((item) => (
        <ExperienceRow key={item.id} item={item} />
      ))}

      {adding ? (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-lg border border-dashed border-border p-4"
        >
          <p className="text-sm font-medium text-text-primary">New experience entry</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Role *</label>
              <Input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
                maxLength={200}
                placeholder="Backend Engineer"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Context *</label>
              <Input
                value={context}
                onChange={(e) => setContext(e.target.value)}
                required
                maxLength={200}
                placeholder="Company / Independent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Period *</label>
              <Input
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                required
                maxLength={100}
                placeholder="2024 – present"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-tertiary">
              Highlights (one per line)
            </label>
            <Textarea
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              rows={4}
              placeholder="Built API…"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" variant="primary" disabled={create.isPending}>
              {create.isPending && <Loader2 size={12} className="mr-1 animate-spin" />}
              Add entry
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
          <Plus size={14} className="mr-1" />
          Add experience
        </Button>
      )}
    </div>
  )
}

// ─── Skills tab ───────────────────────────────────────────────────────────────

function SkillGroupRow({ item }: { item: AdminResumeSkillGroupOut }) {
  const update = useUpdateSkillGroup()
  const remove = useDeleteSkillGroup()
  const [editing, setEditing] = useState(false)
  const [groupName, setGroupName] = useState(item.group_name)
  const [skills, setSkills] = useState(item.skills.join(', '))

  function save() {
    update.mutate(
      {
        id: item.id,
        payload: {
          group_name: groupName,
          skills: skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      },
      { onSuccess: () => setEditing(false) },
    )
  }

  if (!editing) {
    return (
      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium text-text-primary">{item.group_name}</p>
            <p className="mt-1 text-sm text-text-secondary">{item.skills.join(' · ')}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label="Edit">
              <Pencil size={14} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => remove.mutate(item.id)}
              disabled={remove.isPending}
              aria-label="Delete"
              className="text-error hover:text-error"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 rounded-lg border border-accent bg-surface p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Group name</label>
          <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} maxLength={100} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Skills (comma-separated)</label>
          <Input
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="Python, FastAPI, …"
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="primary" onClick={save} disabled={update.isPending}>
          {update.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
          <span className="ml-1">Save</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
          <X size={12} />
          <span className="ml-1">Cancel</span>
        </Button>
      </div>
    </div>
  )
}

function SkillsTab() {
  const { data } = useAdminResume()
  const create = useCreateSkillGroup()
  const [adding, setAdding] = useState(false)
  const [groupName, setGroupName] = useState('')
  const [skills, setSkills] = useState('')

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    create.mutate(
      {
        group_name: groupName,
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      },
      {
        onSuccess: () => {
          setAdding(false)
          setGroupName('')
          setSkills('')
        },
      },
    )
  }

  if (!data) return <Skeleton className="h-40 w-full" />

  return (
    <div className="space-y-4">
      {data.skill_groups.map((item) => (
        <SkillGroupRow key={item.id} item={item} />
      ))}

      {adding ? (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-lg border border-dashed border-border p-4"
        >
          <p className="text-sm font-medium text-text-primary">New skill group</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Group name *</label>
              <Input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                required
                maxLength={100}
                placeholder="Backend"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">
                Skills (comma-separated)
              </label>
              <Input
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="Python, FastAPI, …"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" variant="primary" disabled={create.isPending}>
              {create.isPending && <Loader2 size={12} className="mr-1 animate-spin" />}Add group
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
          <Plus size={14} className="mr-1" />
          Add skill group
        </Button>
      )}
    </div>
  )
}

// ─── Education tab ────────────────────────────────────────────────────────────

function EducationRow({ item }: { item: AdminResumeEducationOut }) {
  const update = useUpdateEducation()
  const remove = useDeleteEducation()
  const [editing, setEditing] = useState(false)
  const [institution, setInstitution] = useState(item.institution)
  const [degree, setDegree] = useState(item.degree)
  const [status, setStatus] = useState<CredentialStatus>(item.status as CredentialStatus)
  const [notes, setNotes] = useState(item.notes ?? '')

  function save() {
    update.mutate(
      { id: item.id, payload: { institution, degree, status, notes: notes || null } },
      { onSuccess: () => setEditing(false) },
    )
  }

  if (!editing) {
    return (
      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium text-text-primary">{item.institution}</p>
            <p className="text-sm text-text-secondary">
              {item.degree} · {item.status}
            </p>
            {item.notes && <p className="mt-1 text-xs text-text-tertiary">{item.notes}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label="Edit">
              <Pencil size={14} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => remove.mutate(item.id)}
              disabled={remove.isPending}
              aria-label="Delete"
              className="text-error hover:text-error"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 rounded-lg border border-accent bg-surface p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Institution</label>
          <Input
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            maxLength={200}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Degree / Program</label>
          <Input value={degree} onChange={(e) => setDegree(e.target.value)} maxLength={200} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as CredentialStatus)}
            className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-text-primary"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-text-tertiary">Notes</label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="primary" onClick={save} disabled={update.isPending}>
          {update.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
          <span className="ml-1">Save</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
          <X size={12} />
          <span className="ml-1">Cancel</span>
        </Button>
      </div>
    </div>
  )
}

function EducationTab() {
  const { data } = useAdminResume()
  const create = useCreateEducation()
  const [adding, setAdding] = useState(false)
  const [institution, setInstitution] = useState('')
  const [degree, setDegree] = useState('')
  const [status, setStatus] = useState<CredentialStatus>('In progress')
  const [notes, setNotes] = useState('')

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    create.mutate(
      { institution, degree, status, notes: notes || null },
      {
        onSuccess: () => {
          setAdding(false)
          setInstitution('')
          setDegree('')
          setStatus('In progress')
          setNotes('')
        },
      },
    )
  }

  if (!data) return <Skeleton className="h-40 w-full" />

  return (
    <div className="space-y-4">
      {data.education.map((item) => (
        <EducationRow key={item.id} item={item} />
      ))}

      {adding ? (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-lg border border-dashed border-border p-4"
        >
          <p className="text-sm font-medium text-text-primary">New education entry</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Institution *</label>
              <Input
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                required
                maxLength={200}
                placeholder="MIT"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Degree *</label>
              <Input
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                required
                maxLength={200}
                placeholder="Computer Science"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CredentialStatus)}
                className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-text-primary"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-tertiary">Notes</label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" variant="primary" disabled={create.isPending}>
              {create.isPending && <Loader2 size={12} className="mr-1 animate-spin" />}Add entry
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
          <Plus size={14} className="mr-1" />
          Add education
        </Button>
      )}
    </div>
  )
}

// ─── Certifications tab ───────────────────────────────────────────────────────

function CertificationRow({ item }: { item: AdminResumeCertificationOut }) {
  const update = useUpdateCertification()
  const remove = useDeleteCertification()
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(item.title)
  const [provider, setProvider] = useState(item.provider)
  const [status, setStatus] = useState<CredentialStatus>(item.status as CredentialStatus)

  function save() {
    update.mutate(
      { id: item.id, payload: { title, provider, status } },
      { onSuccess: () => setEditing(false) },
    )
  }

  if (!editing) {
    return (
      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium text-text-primary">{item.title}</p>
            <p className="text-sm text-text-secondary">
              {item.provider} · {item.status}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label="Edit">
              <Pencil size={14} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => remove.mutate(item.id)}
              disabled={remove.isPending}
              aria-label="Delete"
              className="text-error hover:text-error"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 rounded-lg border border-accent bg-surface p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Title</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Provider</label>
          <Input value={provider} onChange={(e) => setProvider(e.target.value)} maxLength={200} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-text-tertiary">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as CredentialStatus)}
            className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-text-primary"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="primary" onClick={save} disabled={update.isPending}>
          {update.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
          <span className="ml-1">Save</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
          <X size={12} />
          <span className="ml-1">Cancel</span>
        </Button>
      </div>
    </div>
  )
}

function CertificationsTab() {
  const { data } = useAdminResume()
  const create = useCreateCertification()
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [provider, setProvider] = useState('')
  const [status, setStatus] = useState<CredentialStatus>('Planned')

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    create.mutate(
      { title, provider, status },
      {
        onSuccess: () => {
          setAdding(false)
          setTitle('')
          setProvider('')
          setStatus('Planned')
        },
      },
    )
  }

  if (!data) return <Skeleton className="h-40 w-full" />

  return (
    <div className="space-y-4">
      {data.certifications.map((item) => (
        <CertificationRow key={item.id} item={item} />
      ))}

      {adding ? (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-lg border border-dashed border-border p-4"
        >
          <p className="text-sm font-medium text-text-primary">New certification / learning item</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Title *</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={200}
                placeholder="AWS Solutions Architect"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Provider *</label>
              <Input
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                required
                maxLength={200}
                placeholder="AWS Training"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-tertiary">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CredentialStatus)}
                className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-text-primary"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" variant="primary" disabled={create.isPending}>
              {create.isPending && <Loader2 size={12} className="mr-1 animate-spin" />}Add item
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
          <Plus size={14} className="mr-1" />
          Add certification
        </Button>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function AdminResumePage() {
  usePageTitle('Resume Management — Admin')
  const [params, setParams] = useSearchParams()
  const activeTab = TABS.find((tab) => tab.id === params.get('tab'))?.id ?? 'versions'

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">Resume Management</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Manage your public PDF and resume content. Uploads stay inactive until you activate them.
        </p>
      </div>

      <Tabs
        activationMode="manual"
        value={activeTab}
        onValueChange={(value) =>
          setParams((current) => {
            const next = new URLSearchParams(current)
            next.set('tab', value)
            return next
          })
        }
      >
        <div className="max-w-full overflow-x-auto pb-2">
          <TabsList aria-label="Resume sections">
            {TABS.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="versions" forceMount className="data-[state=inactive]:hidden">
          <ResumeVersionsPanel />
        </TabsContent>
        <TabsContent value="profile">
          <ProfileTab />
        </TabsContent>
        <TabsContent value="experience">
          <ExperienceTab />
        </TabsContent>
        <TabsContent value="skills">
          <SkillsTab />
        </TabsContent>
        <TabsContent value="education">
          <EducationTab />
        </TabsContent>
        <TabsContent value="certifications">
          <CertificationsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
