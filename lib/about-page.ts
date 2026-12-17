/**
 * The About page's editable header, images and fonts.
 *
 * Stored as one JSON row in admin_page_content
 * (page_id 'about', slot_name 'settings'), next to the page's body
 * blocks (slot 'body'), so no migration is needed. Any field that is
 * missing falls back to the defaults below, which are what the page
 * showed before it was editable.
 */

export const ABOUT_PAGE_ID = 'about'
export const ABOUT_SETTINGS_SLOT = 'settings'
export const ABOUT_BODY_SLOT = 'body'

export const ABOUT_FONTS = {
  default: 'App default',
  'source-serif': 'Source Serif',
  inter: 'Inter (sans-serif)',
  lora: 'Lora',
  merriweather: 'Merriweather',
  playfair: 'Playfair Display',
  georgia: 'Georgia',
} as const

export type AboutFont = keyof typeof ABOUT_FONTS

export function isAboutFont(value: unknown): value is AboutFont {
  return typeof value === 'string' && value in ABOUT_FONTS
}

export type AboutImage = {
  /** Empty hides the image. */
  url: string
  alt: string
}

export type AboutSettings = {
  eyebrow: string
  title: string
  /** Bold first line under the title. */
  intro: string
  /** Optional link for the intro line; empty = plain text. */
  introLinkUrl: string
  subtitle: string
  headingFont: AboutFont
  bodyFont: AboutFont
  heroImage: AboutImage
  curriculumImage: AboutImage
  foundationText: string
  foundationLogo: AboutImage
}

export const DEFAULT_ABOUT_SETTINGS: AboutSettings = {
  eyebrow: 'About the Fellowship',
  title: "Welcome to the Wisdom at Work Fellows' Portal",
  intro: 'Congratulations and welcome to the Wisdom at Work Fellowship!',
  introLinkUrl: '',
  subtitle: 'This site is your dashboard for the WAW Syllabus, Toolkit, Calendar, and Additional Resources.',
  headingFont: 'default',
  bodyFont: 'default',
  heroImage: {
    url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-f3pmyp3Y4Su3IunOJebJvDjlTXdzRP.png',
    alt: 'Wisdom at Work Fellows in collaborative discussion',
  },
  curriculumImage: {
    url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-b8MnjRcwfx4lrP2uHyE4GYgMWOaAas.png',
    alt: 'Wisdom at Work Three-Year Curriculum Structure',
  },
  foundationText:
    'This project was made possible through the support of Grant 63617 from the John Templeton Foundation. The opinions expressed in this project are those of the grantee and do not necessarily reflect the views of the John Templeton Foundation.',
  foundationLogo: {
    url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-kCoiFTogFnqrrOloeNsvOSi9SOMEDN.png',
    alt: 'John Templeton Foundation',
  },
}

function str(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}

function image(value: unknown, fallback: AboutImage): AboutImage {
  if (!value || typeof value !== 'object') return fallback
  const v = value as Record<string, unknown>
  return { url: str(v.url, fallback.url).trim(), alt: str(v.alt, fallback.alt) }
}

/** Parse stored JSON (or anything) into complete settings. Never throws. */
export function parseAboutSettings(raw: unknown): AboutSettings {
  let data: unknown = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch {
      data = null
    }
  }
  const d = DEFAULT_ABOUT_SETTINGS
  if (!data || typeof data !== 'object') return d
  const v = data as Record<string, unknown>
  return {
    eyebrow: str(v.eyebrow, d.eyebrow),
    title: str(v.title, d.title),
    intro: str(v.intro, d.intro),
    introLinkUrl: str(v.introLinkUrl, d.introLinkUrl).trim(),
    subtitle: str(v.subtitle, d.subtitle),
    headingFont: isAboutFont(v.headingFont) ? v.headingFont : d.headingFont,
    bodyFont: isAboutFont(v.bodyFont) ? v.bodyFont : d.bodyFont,
    heroImage: image(v.heroImage, d.heroImage),
    curriculumImage: image(v.curriculumImage, d.curriculumImage),
    foundationText: str(v.foundationText, d.foundationText),
    foundationLogo: image(v.foundationLogo, d.foundationLogo),
  }
}

/** Only http(s) and site-relative links are rendered. */
export function safeHref(url: string): string | null {
  const u = url.trim()
  if (!u) return null
  if (u.startsWith('/') && !u.startsWith('//')) return u
  return /^https?:\/\//i.test(u) ? u : null
}
