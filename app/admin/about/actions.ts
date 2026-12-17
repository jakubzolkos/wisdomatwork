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
} from '@/lib/about-page'

export type AboutBlock = {
  id: string
  block_type: 'text' | 'image' | 'text_image'
  title: string | null
  content: string
  image_url: string | null
  image_alt: string | null
}

/**
 * Everything the About page shows. admin_page_content is admin-only
 * under RLS, so fellows used to get an empty body here; read this one
 * page with the service role instead, for any signed-in viewer (the
 * caller checks sign-in). Only page_id 'about' is ever returned.
 */
export async function loadAboutPage(): Promise<{ settings: AboutSettings; blocks: AboutBlock[] }> {
  // Exported from a 'use server' file, so it is callable as an action:
  // never hand the service-role read to a signed-out caller.
  if (!(await getCurrentUser())) return { settings: parseAboutSettings(null), blocks: [] }
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('admin_page_content')
    .select('id, slot_name, block_type, title, content, image_url, image_alt, order_index')
    .eq('page_id', ABOUT_PAGE_ID)
    .in('slot_name', [ABOUT_SETTINGS_SLOT, ABOUT_BODY_SLOT])
    .order('order_index', { ascending: true })

  if (error) console.error('[about] Failed to load about page content:', error)
  const rows = data ?? []
  const settingsRow = rows.find((r) => r.slot_name === ABOUT_SETTINGS_SLOT)
  return {
    settings: parseAboutSettings(settingsRow?.content ?? null),
    blocks: rows
      .filter((r) => r.slot_name === ABOUT_BODY_SLOT)
      .map((r) => ({
        id: r.id,
        block_type: r.block_type,
        title: r.title,
        content: r.content,
        image_url: r.image_url,
        image_alt: r.image_alt,
      })),
  }
}

export async function saveAboutSettings(input: AboutSettings): Promise<{ ok: boolean; message: string }> {
  const user = await getCurrentUser()
  if (!user || !canAdmin(user, 'content', 'write')) {
    return { ok: false, message: 'Your admin role can’t change the About page.' }
  }

  // Normalise through the parser so only known fields/fonts are stored.
  const settings = parseAboutSettings(input)
  const content = JSON.stringify(settings)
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
        title: 'About page settings',
        content,
        created_by: user.id,
      })

  if (error) {
    console.error('[about] Failed to save about settings:', error)
    return { ok: false, message: error.message }
  }

  revalidatePath('/about')
  revalidatePath('/admin/about')
  return { ok: true, message: 'About page saved' }
}
