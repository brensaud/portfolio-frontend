import { expect, test } from '@playwright/test'

// Avoid smooth-scroll animations racing automated taps on mobile viewports.
test.use({ reducedMotion: 'reduce' })

// Exercise the real router and responsive UI with an isolated API fixture.
// No real project or admin session is changed by these tests.
test('admin creates, edits and publishes a project', async ({ page }) => {
  test.setTimeout(60_000)
  let project: Record<string, unknown> | null = null
  await page.route('**/admin/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/admin/api/auth/me') {
      await route.fulfill({
        json: { email: 'admin@example.com', expires_at: '2099-01-01T00:00:00Z' },
      })
    } else if (path === '/admin/api/projects' && request.method() === 'GET') {
      await route.fulfill({
        json: {
          items: project ? [project] : [],
          total: project ? 1 : 0,
          page: 1,
          page_size: 20,
          pages: project ? 1 : 0,
        },
      })
    } else if (path === '/admin/api/projects' && request.method() === 'POST') {
      project = {
        ...request.postDataJSON(),
        id: 'project-1',
        slug: 'browser-project',
        status: 'draft',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      }
      await route.fulfill({ status: 201, json: project })
    } else if (path === '/admin/api/projects/project-1' && request.method() === 'PUT') {
      project = { ...project, ...request.postDataJSON() }
      await route.fulfill({ json: project })
    } else if (path === '/admin/api/projects/project-1/publish') {
      project = { ...project, status: 'published' }
      await route.fulfill({ json: project })
    } else if (path === '/admin/api/projects/project-1') {
      await route.fulfill({ json: project })
    } else {
      await route.fulfill({ status: 404, json: { detail: 'Not in this test fixture' } })
    }
  })
  await page.goto('/admin/projects')
  await expect(page.getByText('No projects found.')).toBeVisible()
  await page.getByRole('link', { name: 'New project' }).click()
  // Navigation must not expand the mobile layout viewport or hide sign-out.
  expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize()!.width)
  await expect(page.getByRole('button', { name: 'Sign out of the admin panel' })).toBeInViewport()
  const navigation = await page.getByRole('navigation', { name: 'Admin navigation' }).boundingBox()
  expect(navigation!.width).toBeGreaterThan(0)
  await page.getByLabel('Title', { exact: true }).fill('Browser project')
  await page.getByLabel('Description', { exact: true }).fill('Created through the project editor.')
  await page.getByLabel('Category', { exact: true }).fill('Backend')
  await page.getByRole('button', { name: 'Create draft' }).click()
  await expect(page).toHaveURL(/\/admin\/projects\/project-1\/edit$/)
  await expect(page.getByText('URL: /work/browser-project')).toBeVisible()
  await page.getByLabel('Title', { exact: true }).fill('Edited project')
  await page.getByRole('button', { name: 'Back to projects' }).click()
  await expect(page.getByRole('dialog', { name: 'Leave this project?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Keep editing' })).toBeFocused()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'All changes saved' })).toBeVisible()
  // The form stays within the viewport on desktop and mobile.
  const form = await page.locator('form').boundingBox()
  expect(form).not.toBeNull()
  expect(form!.x + form!.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  await page.getByRole('button', { name: 'Back to projects' }).click()
  await page.getByRole('button', { name: 'Publish Edited project', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Unpublish Edited project', exact: true }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Edited project', exact: true }).click()
  await page.getByLabel('Title', { exact: true }).fill('Unsaved browser navigation')
  await page.goBack()
  await expect(page.getByRole('dialog', { name: 'Leave this project?' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Unsaved browser navigation')
  await page.goBack()
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(page).toHaveURL(/\/admin\/projects$/)
  await page.goForward()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Edited project')
})

test('project editor redirects unauthenticated visitors to login', async ({ page }) => {
  await page.route('**/admin/api/auth/me', (route) =>
    route.fulfill({ status: 401, json: { detail: 'Authentication required.' } }),
  )
  await page.goto('/admin/projects/new')
  await expect(page).toHaveURL(/\/admin\/login$/)
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible()
})
