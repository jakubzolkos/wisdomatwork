'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCurrentUser } from '@/lib/auth-server'
import { canAdmin } from '@/lib/admin-access'
import {
  ABOUT_BODY_SLOT,
  ABOUT_PAGE_ID,
  ABOUT_SETTINGS_SLOT,
  parseAboutSettings,
  type AboutSettings,
  type LegacyBodyRow,
} from '@/lib/about-page'

/**
 * The About page's header and blocks. admin_page_content is admin-only
 * under RLS, so read this one page with the service role for any
 * signed-in viewer. Only page_id 'about' is ever returned. The old
 * 'body' rows are read too, to convert a page saved before blocks.
 */
export async function loadAboutPage(): Promise<AboutSettings> {
  // Exported from a 'use server' file, so it is callable as an action:
  // never hand the service-role read to a signed-out caller.
  if (!(await getCurrentUser())) return parseAboutSettings(null)

  const { data, error } = await createAdminClient()
    .from('admin_page_content')
    .select('id, slot_name, block_type, title, content, image_url, image_alt, order_index')
    .eq('page_id', ABOUT_PAGE_ID)
    .in('slot_name', [ABOUT_SETTINGS_SLOT, ABOUT_BODY_SLOT])
    .order('order_index', { ascending: true })
  if (error) console.error('[about] Failed to load about page content:', error)

  const rows = data ?? []
  const settingsRow = rows.find((r) => r.slot_name === ABOUT_SETTINGS_SLOT)
  const bodyRows = rows.filter((r) => r.slot_name === ABOUT_BODY_SLOT) as LegacyBodyRow[]
  return parseAboutSettings(settingsRow?.content ?? null, bodyRows)
}

export async function saveAboutSettings(input: AboutSettings): Promise<{ ok: boolean; message: string }> {
  const user = await getCurrentUser()
  if (!user || !canAdmin(user, 'content', 'write')) {
    return { ok: false, message: 'Your admin role can’t change the About page.' }
  }

  // Normalise through the parser so only known fields and blocks are stored.
  const settings = parseAboutSettings(input)
  const content = JSON.stringify(settings)
  if (content.length > 500_000) return { ok: false, message: 'The page is too large to save.' }
  const supabase = await createClient()

  const { data: existing, error: findError } = await supabase
    .from('admin_page_content')
    .select('id')
    .eq('page_id', ABOUT_PAGE_ID)
    .eq('slot_name', ABOUT_SETTINGS_SLOT)
    .limit(1)
    .maybeSingle()
  if (findError) return { ok: false, message: findError.message }

  const { error } = existing
    ? await supabase
        .from('admin_page_content')
        .update({ content, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
    : await supabase.from('admin_page_content').insert({
        page_id: ABOUT_PAGE_ID,
        slot_name: ABOUT_SETTINGS_SLOT,
        block_type: 'text',
        order_index: 0,
        title: 'About page',
        content,
        created_by: user.id,
      })

  if (error) {
    console.error('[about] Failed to save about page:', error)
    return { ok: false, message: error.message }
  }

  revalidatePath('/about')
  revalidatePath('/admin/about')
  return { ok: true, message: 'About page saved' }
}
