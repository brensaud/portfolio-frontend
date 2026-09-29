import { createBrowserRouter, type RouteObject, Navigate } from 'react-router-dom'
import { RootLayout } from '@/components/layout/root-layout'
import { RootErrorBoundary } from '@/components/layout/error-boundary'
import { HomePage } from '@/pages/home-page'
import { AboutPage } from '@/pages/about-page'
import { ProjectsPage } from '@/pages/projects-page'
import { ProjectDetailPage } from '@/pages/project-detail-page'
import { EngineeringPage } from '@/pages/engineering-page'
import { BlogPage } from '@/pages/blog-page'
import { ResumePage } from '@/pages/resume-page'
import { ContactPage } from '@/pages/contact-page'
import { ArchitecturePage } from '@/pages/architecture-page'
import { ProjectArchitecturePage } from '@/pages/project-architecture-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { ArticleDetailPage } from '@/pages/article-detail-page'
import { AdminLoginPage } from '@/pages/admin/admin-login-page'
import { AdminDashboardPage } from '@/pages/admin/admin-dashboard-page'
import { AdminContactMessagesPage } from '@/pages/admin/admin-contact-messages-page'
import { AdminArticlesPage } from '@/pages/admin/admin-articles-page'
import { AdminProjectsPage } from '@/pages/admin/admin-projects-page'
import { AdminProjectEditorPage } from '@/pages/admin/admin-project-editor-page'
import { AdminAvailabilityPage } from '@/pages/admin/admin-availability-page'
import { AdminSettingsPage } from '@/pages/admin/admin-settings-page'
import { AdminResumePage } from '@/pages/admin/admin-resume-page'
import { AdminCaseStudiesPage } from '@/pages/admin/admin-case-studies-page'
import { AdminAnalyticsPage } from '@/pages/admin/admin-analytics-page'
import AdminNewsletterPage from '@/pages/admin/admin-newsletter-page'
import { AdminLayout } from '@/features/admin/layout/admin-layout'
import { RequireAdmin } from '@/features/admin/shared/require-admin'
import { ADMIN_ROUTES } from '@/constants/routes'

/**
 * Route definitions exported separately so test utilities can create a
 * MemoryRouter with the same route tree (src/test/utils.tsx).
 *
 * Naming convention for child paths: no leading slash (React Router v7 convention
 * for nested routes). The ROUTES constants (which have leading slashes) are used
 * in <Link> and <NavLink> components — not here.
 *
 * errorElement: RootErrorBoundary handles React Router-level errors (loader
 * failures, thrown responses). Render-time component crashes are caught by the
 * <ErrorBoundary> class component wrapped around individual subtrees.
 */
export const routes: RouteObject[] = [
  // ── Public portfolio routes ──────────────────────────────────────────────
  // All wrapped in RootLayout (navbar + footer).
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RootErrorBoundary />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'work', element: <ProjectsPage /> },
      { path: 'work/:slug', element: <ProjectDetailPage /> },
      { path: 'engineering', element: <EngineeringPage /> },
      { path: 'writing', element: <BlogPage /> },
      { path: 'writing/:slug', element: <ArticleDetailPage /> },
      { path: 'resume', element: <ResumePage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'architecture', element: <ArchitecturePage /> },
      { path: 'projects/:slug/architecture', element: <ProjectArchitecturePage /> },
      // Catch-all: handles any path not matched by the routes above
      { path: '*', element: <NotFoundPage /> },
    ],
  },

  // ── Admin routes ─────────────────────────────────────────────────────────
  // Outside RootLayout — no public navbar or footer.
  // /admin/login is public (unauthenticated users must reach it).
  // Everything under /admin/* is guarded by RequireAdmin.
  {
    path: 'admin/login',
    element: <AdminLoginPage />,
  },
  {
    path: 'admin',
    element: (
      <RequireAdmin>
        <AdminLayout />
      </RequireAdmin>
    ),
    children: [
      // /admin → redirect to /admin/dashboard
      { index: true, element: <Navigate to={ADMIN_ROUTES.DASHBOARD} replace /> },
      { path: 'dashboard', element: <AdminDashboardPage /> },
      { path: 'contact-messages', element: <AdminContactMessagesPage /> },
      { path: 'articles', element: <AdminArticlesPage /> },
      { path: 'projects', element: <AdminProjectsPage /> },
      { path: 'projects/new', element: <AdminProjectEditorPage /> },
      { path: 'projects/:projectId/edit', element: <AdminProjectEditorPage /> },
      { path: 'availability', element: <AdminAvailabilityPage /> },
      { path: 'settings', element: <AdminSettingsPage /> },
      { path: 'resume', element: <AdminResumePage /> },
      { path: 'case-studies', element: <AdminCaseStudiesPage /> },
      { path: 'analytics', element: <AdminAnalyticsPage /> },
      { path: 'newsletter', element: <AdminNewsletterPage /> },
      // Catch-all for future /admin/* routes not yet implemented
      { path: '*', element: <Navigate to={ADMIN_ROUTES.DASHBOARD} replace /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
