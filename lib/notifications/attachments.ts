/**
 * Files attached to a notification (migration 068).
 *
 * The files live in the private `course-files` bucket under
 * notifications/<uuid>/<name>. Admins upload them straight from the
 * browser with a one-time signed upload URL (so big files never pass
 * through a server action), the notification row keeps the list in
 * `attachments` (jsonb), the dispatcher attaches them to each email,
 * and the in-portal feed links to /api/notifications/<id>/attachments/<n>,
 * which only signs a URL for someone who can see the notification.
 */

export interface NotificationAttachment {
  /** Object key in the course-files bucket. */
  path: string
  /** Original file name, shown to people and used in the email. */
  name: string
  size: number
  type: string
}

/** Per file, and for all of a notification's files together (emails get big fast). */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
export const MAX_TOTAL_ATTACHMENT_BYTES = 15 * 1024 * 1024
export const MAX_ATTACHMENTS = 5

const PATH_RE = /^notifications\/[0-9a-f-]{36}\/[^/]{1,200}$/i

export function isAttachmentPath(path: unknown): path is string {
  return typeof path === 'string' && PATH_RE.test(path)
}

/** File name made safe for a storage key; keeps the extension. */
export function safeFileName(name: string): string {
  const cleaned = name
    .normalize('NFKD')
    .replace(/[^\w.\- ]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/^[.-]+/, '')
    .slice(-120)
  return cleaned || 'file'
}

/** Reads the jsonb column (or anything) into a clean list. Never throws. */
export function parseAttachments(raw: unknown): NotificationAttachment[] {
  let data = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(data)) return []
  const out: NotificationAttachment[] = []
  for (const item of data) {
    if (!item || typeof item !== 'object') continue
    const v = item as Record<string, unknown>
    if (!isAttachmentPath(v.path)) continue
    out.push({
      path: v.path,
      name: typeof v.name === 'string' && v.name.trim() ? v.name.trim().slice(0, 200) : v.path.split('/').pop()!,
      size: typeof v.size === 'number' && v.size >= 0 ? v.size : 0,
      type: typeof v.type === 'string' && v.type ? v.type.slice(0, 120) : 'application/octet-stream',
    })
  }
  return out
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Feed links for a notification's files (served by the access-checked route). */
export function attachmentLinks(notificationId: string, raw: unknown): { name: string; href: string }[] {
  return parseAttachments(raw).map((a, i) => ({
    name: a.name,
    href: `/api/notifications/${notificationId}/attachments/${i}`,
  }))
}
