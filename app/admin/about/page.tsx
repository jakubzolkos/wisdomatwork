import Link from 'next/link'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page-header'
import { getAdminPageContent } from '@/app/admin/actions'
import { AdminAboutClient } from '@/components/admin/admin-about-client'
import { requireAdminPage } from '@/lib/admin-access-server'
import { AboutSettingsForm } from '@/components/admin/about-settings-form'
import { loadAboutPage } from './actions'

export default async function AdminAboutPage() {
  await requireAdminPage('content')
  
  const [bodyContent, { settings }] = await Promise.all([
    getAdminPageContent('about', 'body'),
    loadAboutPage(),
  ])

  return (
    <div className="flex flex-col gap-6">
      {/* Header with back button */}
      <div className="flex flex-col gap-4">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <Link href="/admin" aria-label="Back to admin">
              <ArrowLeft className="h-4 w-4" />
              Admin
            </Link>
          </Button>
        </div>
        <PageHeader
          className="mb-2"
          eyebrow="Admin console"
          title="About Page"
          description="Edit the About page's title, subtitle, images, fonts and content blocks."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/about" target="_blank">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                View page
              </Link>
            </Button>
          }
        />
      </div>

      {/* Header text, fonts and the page's fixed images */}
      <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <h2 className="mb-1">Header, fonts &amp; images</h2>
        <p className="mb-6 text-sm text-muted-foreground">
          The title and subtitle at the top of the page, the fonts it uses, and its images. Changes show on the
          About page once you save.
        </p>
        <AboutSettingsForm initial={settings} />
      </section>

      {/* Main content section with flexible editor */}
      <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <h2 className="mb-1">Page Content</h2>
        <p className="mb-6 text-sm text-muted-foreground">
          Add, edit, and reorder content blocks (text, images, or both) that appear in the main body of the about page. Drag blocks to rearrange them.
        </p>
        <AdminAboutClient
          pageId="about"
          slotName="body"
          initialItems={bodyContent.ok ? bodyContent.data : []}
        />
      </section>
    </div>
  )
}
