import type React from 'react'
import Link from 'next/link'
import { Pencil } from 'lucide-react'
import { requireUser } from '@/lib/auth-server'
import { StandalonePageTemplate } from '@/components/custom-pages/standalone-page-template'
import { loadAboutPage } from '@/app/admin/about/actions'
import { canAdmin } from '@/lib/admin-access'
import { safeHref } from '@/lib/about-page'
import { ABOUT_FONT_FAMILIES } from '@/lib/about-fonts'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page-header'
import { KeyDates } from '@/components/about/key-dates'

// Skip prerendering since this page requires authentication
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'WaW Fellowship | Wisdom at Work',
  description:
    'Welcome to the Wisdom at Work Fellowship Portal - your dashboard for the WAW Syllabus, Toolkit, Calendar, and Additional Resources.',
}

interface ContentBlock {
  id: string
  block_type: 'text' | 'image' | 'text_image'
  title: string | null
  content: string
  image_url: string | null
  image_alt: string | null
}

function renderContentBlock(block: ContentBlock) {
  switch (block.block_type) {
    case 'text':
      return (
        <div key={block.id} className="rich-text">
          {block.title && <h3>{block.title}</h3>}
          <p>{block.content}</p>
        </div>
      )
    case 'image':
      return (
        <figure key={block.id}>
          <img
            src={block.image_url || ''}
            alt={block.image_alt || 'Content image'}
            className="w-full rounded-xl border border-border shadow-xs"
          />
        </figure>
      )
    case 'text_image':
      return (
        <div key={block.id} className="grid items-center gap-6 md:grid-cols-2">
          <div className="rich-text">
            {block.title && <h3>{block.title}</h3>}
            <p>{block.content}</p>
          </div>
          <img
            src={block.image_url || ''}
            alt={block.image_alt || 'Content image'}
            className="w-full rounded-xl border border-border shadow-xs"
          />
        </div>
      )
    default:
      return null
  }
}

export default async function AboutPage() {
  const user = await requireUser()
  const isAdmin = canAdmin(user, 'content', 'write')

  // Header, images, fonts (slot 'settings') and body blocks (slot 'body'),
  // all edited at /admin/about.
  const { settings, blocks } = await loadAboutPage()
  const introHref = safeHref(settings.introLinkUrl)

  // Font overrides only when one was picked; 'App default' leaves the
  // page exactly as styled by globals.css.
  const headingFont = ABOUT_FONT_FAMILIES[settings.headingFont]
  const bodyFont = ABOUT_FONT_FAMILIES[settings.bodyFont]
  const fontVars = {
    ...(headingFont ? { '--about-heading-font': headingFont } : {}),
    ...(bodyFont ? { '--about-body-font': bodyFont } : {}),
  } as React.CSSProperties

  return (
    <StandalonePageTemplate>
      <article
        className="about-page mx-auto w-full max-w-3xl space-y-10 px-4 pb-16 pt-10 sm:pt-14"
        style={fontVars}
        data-heading-font={headingFont ? '' : undefined}
        data-body-font={bodyFont ? '' : undefined}
      >
        {/* Welcome header section */}
        <PageHeader
          className="mb-0"
          eyebrow={settings.eyebrow || undefined}
          title={settings.title}
          description={
            settings.intro || settings.subtitle ? (
              <>
                {settings.intro && (
                  <span className="block text-lg font-medium text-foreground">
                    {introHref ? (
                      <Link
                        href={introHref}
                        className="text-primary underline decoration-primary/30 underline-offset-[3px] hover:decoration-primary"
                      >
                        {settings.intro}
                      </Link>
                    ) : (
                      settings.intro
                    )}
                  </span>
                )}
                {settings.subtitle && <span className="mt-2 block">{settings.subtitle}</span>}
              </>
            ) : undefined
          }
          actions={
            /* Edit link - only show to admins who can edit content */
            isAdmin ? (
              <Button asChild variant="outline" size="sm">
                <a href="/admin/about">
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Page
                </a>
              </Button>
            ) : undefined
          }
        />

        {settings.heroImage.url && (
          <figure>
            <img
              src={settings.heroImage.url}
              alt={settings.heroImage.alt}
              className="w-full rounded-xl border border-border shadow-xs"
            />
          </figure>
        )}

        {/* Editable body content blocks */}
        {blocks.length > 0 && (
          <section className="space-y-10">
            {blocks.map(block => renderContentBlock(block))}
          </section>
        )}

        {settings.curriculumImage.url && (
          <figure>
            <img
              src={settings.curriculumImage.url}
              alt={settings.curriculumImage.alt}
              className="w-full rounded-xl border border-border shadow-xs"
            />
          </figure>
        )}

        {/* Key dates: the viewer's own scheduled sessions, from the curriculum. */}
        <KeyDates />

        {/* Foundation attribution section */}
        {(settings.foundationText || settings.foundationLogo.url) && (
          <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
              {settings.foundationText && (
                <p className="text-sm italic leading-relaxed text-muted-foreground sm:flex-1">
                  {settings.foundationText}
                </p>
              )}
              {settings.foundationLogo.url && (
                <div className="text-center sm:flex-1">
                  <img
                    src={settings.foundationLogo.url}
                    alt={settings.foundationLogo.alt}
                    className="inline-block h-32 w-auto sm:h-40"
                  />
                </div>
              )}
            </div>
          </section>
        )}
      </article>
    </StandalonePageTemplate>
  )
}
