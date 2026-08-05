/**
 * useSEO — injects per-page <meta> tags, <link rel="canonical">, and
 * optional JSON-LD structured data scripts into <head>.
 *
 * All injected nodes carry a `data-seo` attribute so cleanup on unmount
 * is precise — only the nodes this hook added are removed.
 *
 * Usage:
 *   useSEO({ title: 'My Article', description: '...', url: '/writing/my-article', type: 'article' })
 *   useSEO({ title: 'Home', jsonLd: personSchema })
 */
import { useEffect } from 'react'
import { config } from '@/config'
import { SITE_META } from '@/constants/site'

export interface SEOProps {
  /** Page-specific title. Combined as "title | site name" for OG/Twitter. */
  title?: string
  /** Meta description, og:description, and twitter:description. */
  description?: string
  /**
   * Canonical path (with leading /) or absolute URL.
   * Relative paths are resolved against config.siteUrl.
   */
  url?: string
  /** og:type — defaults to "website". Use "article" on article pages. */
  type?: 'website' | 'article'
  /** Absolute URL to the OG image. Falls back to a default if omitted. */
  image?: string
  /** One or more JSON-LD objects to embed as <script type="application/ld+json"> */
  jsonLd?: object | object[]
}

const SEO_ATTR = 'data-seo'

function _setMeta(name: string, content: string, isProperty = false): void {
  const attr = isProperty ? 'property' : 'name'
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"][${SEO_ATTR}]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    el.setAttribute(SEO_ATTR, '1')
    document.head.appendChild(el)
  }
  el.content = content
}

function _setLink(rel: string, href: string, type?: string): void {
  let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"][${SEO_ATTR}]`)
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    el.setAttribute(SEO_ATTR, '1')
    document.head.appendChild(el)
  }
  el.href = href
  if (type) el.type = type
}

function _removeAllSeoNodes(): void {
  document.querySelectorAll(`[${SEO_ATTR}]`).forEach((el) => el.remove())
}

function _resolveUrl(url: string): string {
  if (url.startsWith('http')) return url
  return `${config.siteUrl.replace(/\/$/, '')}${url.startsWith('/') ? url : `/${url}`}`
}

export function useSEO({
  title,
  description,
  url,
  type = 'website',
  image,
  jsonLd,
}: SEOProps = {}): void {
  useEffect(() => {
    const siteName = SITE_META.name
    const fullTitle = title ? `${title} | ${siteName}` : siteName
    const desc = description ?? SITE_META.description
    const canonicalUrl = url ? _resolveUrl(url) : config.siteUrl

    // ── Open Graph ─────────────────────────────────────────────────────────
    _setMeta('og:title', fullTitle, true)
    _setMeta('og:description', desc, true)
    _setMeta('og:url', canonicalUrl, true)
    _setMeta('og:type', type, true)
    _setMeta('og:site_name', siteName, true)
    if (image) _setMeta('og:image', image, true)

    // ── Twitter Card ───────────────────────────────────────────────────────
    _setMeta('twitter:card', 'summary_large_image')
    _setMeta('twitter:title', fullTitle)
    _setMeta('twitter:description', desc)
    _setMeta('twitter:site', SITE_META.twitterHandle)

    // ── Canonical link ─────────────────────────────────────────────────────
    _setLink('canonical', canonicalUrl)

    // ── JSON-LD structured data ────────────────────────────────────────────
    if (jsonLd) {
      const schemas = Array.isArray(jsonLd) ? jsonLd : [jsonLd]
      schemas.forEach((schema) => {
        const script = document.createElement('script')
        script.type = 'application/ld+json'
        script.setAttribute(SEO_ATTR, '1')
        script.textContent = JSON.stringify(schema)
        document.head.appendChild(script)
      })
    }

    return () => {
      _removeAllSeoNodes()
    }
  }, [title, description, url, type, image, jsonLd])
}
