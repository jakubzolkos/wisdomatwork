import { Fragment, type ReactNode } from 'react'
import { safeHref } from '@/lib/about-page'

/**
 * The small formatting the About page's text blocks understand:
 *
 *   blank line        new paragraph
 *   line break        line break
 *   - item / * item   bullet list (every line of the paragraph)
 *   **bold**  *italic*  [link text](https://… or /path)
 *
 * Builds React elements (never HTML strings), so nothing typed can
 * inject markup; links that aren't http(s) or a site path stay text.
 */

export const RICH_TEXT_HELP = 'Blank line = new paragraph · **bold** · *italic* · [link text](https://…) · start lines with "- " for a list'

const INLINE = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\s]+\))/g

function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const match of text.matchAll(INLINE)) {
    const token = match[0]
    const start = match.index ?? 0
    if (start > last) out.push(text.slice(last, start))
    const key = `${keyPrefix}-${i++}`
    if (token.startsWith('**')) {
      out.push(<strong key={key}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('[')) {
      const [, label, url] = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token) ?? []
      const href = url ? safeHref(url) : null
      out.push(
        href ? (
          <a
            key={key}
            href={href}
            {...(/^https?:/i.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {label}
          </a>
        ) : (
          token
        ),
      )
    } else {
      out.push(<em key={key}>{token.slice(1, -1)}</em>)
    }
    last = start + token.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const BULLET = /^\s*[-*]\s+/

export function renderRichText(source: string): ReactNode {
  const paragraphs = source
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/^\n+|\n+$/g, ''))
    .filter((p) => p.trim() !== '')

  return paragraphs.map((para, pi) => {
    const lines = para.split('\n')
    if (lines.every((l) => BULLET.test(l))) {
      return (
        <ul key={pi}>
          {lines.map((l, li) => (
            <li key={li}>{inline(l.replace(BULLET, ''), `${pi}-${li}`)}</li>
          ))}
        </ul>
      )
    }
    return (
      <p key={pi}>
        {lines.map((l, li) => (
          <Fragment key={li}>
            {li > 0 && <br />}
            {inline(l, `${pi}-${li}`)}
          </Fragment>
        ))}
      </p>
    )
  })
}
