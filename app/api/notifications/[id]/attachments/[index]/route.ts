import { NextResponse, type NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth-server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { STORED_FILES_BUCKET, SIGNED_URL_TTL_SECONDS } from '@/lib/stored-files'
import { parseAttachments } from '@/lib/notifications/attachments'

export const dynamic = 'force-dynamic'

/**
 * GET /api/notifications/<notification id>/attachments/<n>
 *
 * Opens one of a notification's attached files. The notification is
 * read with the viewer's own client, so RLS decides: a fellow or
 * facilitator only gets it once it is sent and they are in its
 * audience; admins can open any (the admin list links here too). Then
 * redirects to a short-lived signed URL from the private bucket, named
 * after the original file. Every refusal is a plain 404.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; index: string }> },
) {
  const { id, index } = await params
  const n = Number(index)
  if (!/^[0-9a-f-]{36}$/i.test(id) || !Number.isInteger(n) || n < 0) return notFound()

  const user = await getCurrentUser()
  if (!user) return notFound()

  const supabase = await createClient()
  const { data: row } = await supabase.from('notifications').select('*').eq('id', id).maybeSingle()
  if (!row) return notFound()

  const file = parseAttachments((row as { attachments?: unknown }).attachments)[n]
  if (!file) return notFound()

  const { data, error } = await createAdminClient()
    .storage.from(STORED_FILES_BUCKET)
    .createSignedUrl(file.path, SIGNED_URL_TTL_SECONDS, { download: file.name })
  if (error || !data?.signedUrl) {
    console.error('[notifications] could not sign attachment', { path: file.path, error: error?.message })
    return notFound()
  }

  const response = NextResponse.redirect(data.signedUrl, 302)
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

function notFound() {
  return new NextResponse('Not found', {
    status: 404,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
