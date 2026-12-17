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
import { AboutBlocks } from '@/components/about/about-blocks'

// Skip prerendering since this page requires authentication
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'WaW Fellowship | Wisdom at Work',
  description:
    'Welcome to the Wisdom at Work Fellowship Portal - your dashboard for the WAW Syllabus, Toolkit, Calendar, and Additional Resources.',
}

export default async function AboutPage() {
  const user = await requireUser()
  const isAdmin = canAdmin(user, 'content', 'write')

  // Header, fonts and the ordered blocks, all edited at /admin/about.
  const settings = await loadAboutPage()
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

        <AboutBlocks blocks={settings.blocks} />
      </article>
    </StandalonePageTemplate>
  )
}
