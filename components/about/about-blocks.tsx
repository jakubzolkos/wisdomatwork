import { KeyDates } from '@/components/about/key-dates'
import { renderRichText } from '@/lib/about-rich-text'
import { safeHref, type AboutBlock, type ImageBlock } from '@/lib/about-page'
import { cn } from '@/lib/utils'

/** The About page body: the blocks edited at /admin/about, in order. */
export function AboutBlocks({ blocks }: { blocks: AboutBlock[] }) {
  return (
    <>
      {blocks.map((block) => (
        <AboutBlockView key={block.id} block={block} />
      ))}
    </>
  )
}

const IMAGE_WIDTH: Record<ImageBlock['size'], string> = {
  full: 'w-full',
  medium: 'w-full sm:w-2/3',
  small: 'w-full sm:w-1/3',
}
const IMAGE_ALIGN: Record<ImageBlock['align'], string> = {
  left: 'mr-auto',
  center: 'mx-auto',
  right: 'ml-auto',
}

function AboutBlockView({ block }: { block: AboutBlock }) {
  switch (block.type) {
    case 'text':
      if (!block.title && !block.content.trim()) return null
      return (
        <section className="rich-text">
          {block.title && <h3>{block.title}</h3>}
          {renderRichText(block.content)}
        </section>
      )

    case 'image': {
      if (!block.url) return null
      const href = safeHref(block.link)
      const img = (
        <img src={block.url} alt={block.alt} className="w-full rounded-xl border border-border shadow-xs" />
      )
      return (
        <figure className={cn(IMAGE_WIDTH[block.size], block.size !== 'full' && IMAGE_ALIGN[block.align])}>
          {href ? (
            <a
              href={href}
              className="block"
              {...(/^https?:/i.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {img}
            </a>
          ) : (
            img
          )}
          {block.caption && (
            <figcaption className="mt-2 text-center text-sm text-muted-foreground">{block.caption}</figcaption>
          )}
        </figure>
      )
    }

    case 'text_image': {
      const text = (
        <div className="rich-text">
          {block.title && <h3>{block.title}</h3>}
          {renderRichText(block.content)}
        </div>
      )
      if (!block.url) return text
      return (
        <section className="grid items-center gap-6 md:grid-cols-2">
          {block.imageSide === 'left' ? (
            <>
              <img src={block.url} alt={block.alt} className="w-full rounded-xl border border-border shadow-xs" />
              {text}
            </>
          ) : (
            <>
              {text}
              <img src={block.url} alt={block.alt} className="w-full rounded-xl border border-border shadow-xs" />
            </>
          )}
        </section>
      )
    }

    case 'key_dates':
      return <KeyDates title={block.title} />

    case 'funder':
      if (!block.text && !block.logoUrl) return null
      return (
        <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
            {block.text && (
              <p className="text-sm italic leading-relaxed text-muted-foreground sm:flex-1">{block.text}</p>
            )}
            {block.logoUrl && (
              <div className="text-center sm:flex-1">
                <img src={block.logoUrl} alt={block.logoAlt} className="inline-block h-32 w-auto sm:h-40" />
              </div>
            )}
          </div>
        </section>
      )
  }
}
