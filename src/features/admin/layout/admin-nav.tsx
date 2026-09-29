/**
 * AdminNav — top bar for the admin shell.
 *
 * Sprint 1 scope: brand + logout button.
 * Sprint 2: added Contact Messages navigation link.
 */

import {
  LogOut,
  Mail,
  PenLine,
  Settings,
  Shield,
  Briefcase,
  Signal,
  FileText,
  BookOpen,
  BarChart2,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAdminAuth } from '@/features/admin/auth/admin-auth-context'
import { Button } from '@/components/ui/button'
import { ADMIN_ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

export function AdminNav() {
  const { admin, logout } = useAdminAuth()

  async function handleLogout() {
    await logout()
  }

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center border-b border-border bg-surface px-4 sm:px-6">
      {/* Brand */}
      <div className="flex shrink-0 items-center gap-2 text-sm font-semibold text-text-primary">
        <Shield size={16} className="text-accent" aria-hidden="true" />
        Admin
      </div>

      {/* Nav links */}
      <nav
        className="mx-3 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:mx-6 [&>a]:shrink-0 [&>a]:whitespace-nowrap"
        aria-label="Admin navigation"
      >
        <NavLink
          to={ADMIN_ROUTES.CONTACT_MESSAGES}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <Mail size={14} aria-hidden="true" />
          Messages
        </NavLink>
        <NavLink
          to={ADMIN_ROUTES.ARTICLES}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <PenLine size={14} aria-hidden="true" />
          Articles
        </NavLink>
        <NavLink
          to={ADMIN_ROUTES.PROJECTS}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <Briefcase size={14} aria-hidden="true" />
          Projects
        </NavLink>
        <NavLink
          to={ADMIN_ROUTES.AVAILABILITY}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <Signal size={14} aria-hidden="true" />
          Availability
        </NavLink>
        <NavLink
          to={ADMIN_ROUTES.SETTINGS}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <Settings size={14} aria-hidden="true" />
          Settings
        </NavLink>
        <NavLink
          to={ADMIN_ROUTES.RESUME}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <FileText size={14} aria-hidden="true" />
          Resume
        </NavLink>
        <NavLink
          to={ADMIN_ROUTES.CASE_STUDIES}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <BookOpen size={14} aria-hidden="true" />
          Case Studies
        </NavLink>
        <NavLink
          to={ADMIN_ROUTES.ANALYTICS}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <BarChart2 size={14} aria-hidden="true" />
          Analytics
        </NavLink>
        <NavLink
          to={ADMIN_ROUTES.NEWSLETTER}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-surface-raised text-text-primary'
                : 'text-text-secondary hover:text-text-primary',
            )
          }
        >
          <Mail size={14} aria-hidden="true" />
          Newsletter
        </NavLink>
      </nav>

      {/* Session info + logout */}
      <div className="flex shrink-0 items-center gap-4">
        {admin && <span className="hidden text-xs text-text-tertiary sm:block">{admin.email}</span>}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            void handleLogout()
          }}
          aria-label="Sign out of the admin panel"
        >
          <LogOut size={14} aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </header>
  )
}
