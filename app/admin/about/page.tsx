import Link from 'next/link'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page-header'
import { requireAdminPage } from '@/lib/admin-access-server'
import { AboutSettingsForm } from '@/components/admin/about-settings-form'
import { loadAboutPage } from './actions'

export default async function AdminAboutPage() {
  await requireAdminPage('content')
  const settings = await loadAboutPage()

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
          description="Edit the About page: its header, fonts, and every block below it, in any order."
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

      <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <AboutSettingsForm initial={settings} />
      </section>
    </div>
  )
}
