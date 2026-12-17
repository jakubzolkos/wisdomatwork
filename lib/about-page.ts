/**
 * The About page: an editable header plus one ordered list of blocks.
 *
 * Everything is stored as one JSON row in admin_page_content
 * (page_id 'about', slot_name 'settings'), so a save is atomic and no
 * migration is needed. Pages saved before blocks existed (fixed top
 * and curriculum images, the old 'body' rows, Key dates, funder box)
 * are converted by `legacyBlocks`, in the order they used to appear,
 * so the page looks the same until someone edits it.
 */

export const ABOUT_PAGE_ID = 'about'
export const ABOUT_SETTINGS_SLOT = 'settings'
/** Pre-block body rows; only read to convert old pages. */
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

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

export const IMAGE_SIZES = { full: 'Full width', medium: 'Medium', small: 'Small' } as const
export type ImageSize = keyof typeof IMAGE_SIZES
export const IMAGE_ALIGNS = { left: 'Left', center: 'Centre', right: 'Right' } as const
export type ImageAlign = keyof typeof IMAGE_ALIGNS

export type TextBlock = { id: string; type: 'text'; title: string; content: string }
export type ImageBlock = {
  id: string
  type: 'image'
  url: string
  alt: string
  caption: string
  /** Optional: clicking the image opens this. */
  link: string
  size: ImageSize
  align: ImageAlign
}
export type TextImageBlock = {
  id: string
  type: 'text_image'
  title: string
  content: string
  url: string
  alt: string
  imageSide: 'left' | 'right'
}
/** The viewer's own scheduled sessions (components/about/key-dates.tsx). */
export type KeyDatesBlock = { id: string; type: 'key_dates'; title: string }
export type FunderBlock = { id: string; type: 'funder'; text: string; logoUrl: string; logoAlt: string }

export type AboutBlock = TextBlock | ImageBlock | TextImageBlock | KeyDatesBlock | FunderBlock
export type AboutBlockType = AboutBlock['type']

export const BLOCK_LABELS: Record<AboutBlockType, string> = {
  text: 'Text',
  image: 'Image',
  text_image: 'Text + image',
  key_dates: 'Key dates',
  funder: 'Funder acknowledgement',
}

export const MAX_BLOCKS = 60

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
  blocks: AboutBlock[]
}

export const DEFAULT_HEADER = {
  eyebrow: 'About the Fellowship',
  title: "Welcome to the Wisdom at Work Fellows' Portal",
  intro: 'Congratulations and welcome to the Wisdom at Work Fellowship!',
  introLinkUrl: '',
  subtitle: 'This site is your dashboard for the WAW Syllabus, Toolkit, Calendar, and Additional Resources.',
  headingFont: 'default' as AboutFont,
  bodyFont: 'default' as AboutFont,
}

/** What the page showed before it was editable. */
const LEGACY = {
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

export function newBlockId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** A fresh, empty block of `type`, for the editor's "Add block". */
export function emptyBlock(type: AboutBlockType): AboutBlock {
  const id = newBlockId()
  switch (type) {
    case 'text':
      return { id, type, title: '', content: '' }
    case 'image':
      return { id, type, url: '', alt: '', caption: '', link: '', size: 'full', align: 'center' }
    case 'text_image':
      return { id, type, title: '', content: '', url: '', alt: '', imageSide: 'right' }
    case 'key_dates':
      return { id, type, title: '' }
    case 'funder':
      return { id, type, text: LEGACY.foundationText, logoUrl: LEGACY.foundationLogo.url, logoAlt: LEGACY.foundationLogo.alt }
  }
}

// ---------------------------------------------------------------------------
// Parsing (never throws: stored JSON is cleaned into complete settings)
// ---------------------------------------------------------------------------

function str(value: unknown, fallback = '', max = 20000): string {
  return typeof value === 'string' ? value.slice(0, max) : fallback
}

function pick<T extends string>(value: unknown, allowed: Record<T, string>, fallback: T): T {
  return typeof value === 'string' && value in allowed ? (value as T) : fallback
}

function parseBlock(raw: unknown): AboutBlock | null {
  if (!raw || typeof raw !== 'object') return null
  const v = raw as Record<string, unknown>
  const id = typeof v.id === 'string' && v.id ? v.id.slice(0, 64) : newBlockId()
  switch (v.type) {
    case 'text':
      return { id, type: 'text', title: str(v.title, '', 300), content: str(v.content) }
    case 'image':
      return {
        id,
        type: 'image',
        url: str(v.url, '', 2000).trim(),
        alt: str(v.alt, '', 500),
        caption: str(v.caption, '', 1000),
        link: str(v.link, '', 2000).trim(),
        size: pick(v.size, IMAGE_SIZES, 'full'),
        align: pick(v.align, IMAGE_ALIGNS, 'center'),
      }
    case 'text_image':
      return {
        id,
        type: 'text_image',
        title: str(v.title, '', 300),
        content: str(v.content),
        url: str(v.url, '', 2000).trim(),
        alt: str(v.alt, '', 500),
        imageSide: v.imageSide === 'left' ? 'left' : 'right',
      }
    case 'key_dates':
      return { id, type: 'key_dates', title: str(v.title, '', 300) }
    case 'funder':
      return {
        id,
        type: 'funder',
        text: str(v.text, '', 3000),
        logoUrl: str(v.logoUrl, '', 2000).trim(),
        logoAlt: str(v.logoAlt, '', 500),
      }
    default:
      return null
  }
}

/** An old 'body' row (text / image / text_image) from admin_page_content. */
export type LegacyBodyRow = {
  id: string
  block_type: string | null
  title: string | null
  content: string | null
  image_url: string | null
  image_alt: string | null
}

function legacyImage(raw: unknown, fallback: { url: string; alt: string }) {
  if (!raw || typeof raw !== 'object') return fallback
  const v = raw as Record<string, unknown>
  return { url: str(v.url, fallback.url).trim(), alt: str(v.alt, fallback.alt) }
}

/**
 * The block list for a page saved before blocks existed: top image,
 * the old body rows, curriculum image, Key dates, funder box. Images
 * someone had hidden (empty URL) are left out.
 */
export function legacyBlocks(stored: Record<string, unknown>, bodyRows: LegacyBodyRow[]): AboutBlock[] {
  const hero = legacyImage(stored.heroImage, LEGACY.heroImage)
  const curriculum = legacyImage(stored.curriculumImage, LEGACY.curriculumImage)
  const logo = legacyImage(stored.foundationLogo, LEGACY.foundationLogo)
  // Fixed ids, so the converted page is identical on every load until saved.
  const image = (img: { url: string; alt: string }, id: string): ImageBlock => ({
    id,
    type: 'image',
    url: img.url,
    alt: img.alt,
    caption: '',
    link: '',
    size: 'full',
    align: 'center',
  })

  const blocks: AboutBlock[] = []
  if (hero.url) blocks.push(image(hero, 'legacy-top-image'))
  for (const row of bodyRows) {
    const title = row.title ?? ''
    const content = row.content ?? ''
    if (row.block_type === 'image') {
      if (row.image_url) blocks.push(image({ url: row.image_url, alt: row.image_alt ?? '' }, row.id))
    } else if (row.block_type === 'text_image') {
      blocks.push({
        id: row.id,
        type: 'text_image',
        title,
        content,
        url: row.image_url ?? '',
        alt: row.image_alt ?? '',
        imageSide: 'right',
      })
    } else {
      blocks.push({ id: row.id, type: 'text', title, content })
    }
  }
  if (curriculum.url) blocks.push(image(curriculum, 'legacy-curriculum-image'))
  blocks.push({ id: 'legacy-key-dates', type: 'key_dates', title: '' })
  const text = str(stored.foundationText, LEGACY.foundationText)
  if (text || logo.url) {
    blocks.push({ id: 'legacy-funder', type: 'funder', text, logoUrl: logo.url, logoAlt: logo.alt })
  }
  return blocks
}

/**
 * Parse stored JSON (or anything) into complete settings. When the
 * stored value has no `blocks` list yet, it is built from the old
 * layout and `legacyBodyRows`.
 */
export function parseAboutSettings(raw: unknown, legacyBodyRows: LegacyBodyRow[] = []): AboutSettings {
  let data: unknown = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch {
      data = null
    }
  }
  const v = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>
  const d = DEFAULT_HEADER
  const blocks = Array.isArray(v.blocks)
    ? v.blocks
        .map(parseBlock)
        .filter((b): b is AboutBlock => b !== null)
        .slice(0, MAX_BLOCKS)
    : legacyBlocks(v, legacyBodyRows)

  // Ids must be unique for React keys and the editor.
  const seen = new Set<string>()
  for (const b of blocks) {
    if (seen.has(b.id)) b.id = newBlockId()
    seen.add(b.id)
  }

  return {
    eyebrow: str(v.eyebrow, d.eyebrow, 300),
    title: str(v.title, d.title, 300),
    intro: str(v.intro, d.intro, 500),
    introLinkUrl: str(v.introLinkUrl, d.introLinkUrl, 2000).trim(),
    subtitle: str(v.subtitle, d.subtitle, 2000),
    headingFont: isAboutFont(v.headingFont) ? v.headingFont : d.headingFont,
    bodyFont: isAboutFont(v.bodyFont) ? v.bodyFont : d.bodyFont,
    blocks,
  }
}

/** Only http(s) and site-relative links are rendered. */
export function safeHref(url: string): string | null {
  const u = url.trim()
  if (!u) return null
  if (u.startsWith('/') && !u.startsWith('//')) return u
  return /^https?:\/\//i.test(u) ? u : null
}
