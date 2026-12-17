-- 068_notification_attachments.sql
-- Files attached to a notification (New notification -> Attachments).
--
-- The files themselves go in the existing private `course-files`
-- bucket under notifications/<uuid>/<name> (058: staff-only storage
-- policy, no fellow access). Fellows open them through
-- /api/notifications/<id>/attachments/<n>, which checks they can see
-- the notification and redirects to a short-lived signed URL; email
-- recipients get them as real attachments.
--
-- Each element: { "path": text, "name": text, "size": int, "type": text }.
-- Additive and idempotent: safe to run more than once.

alter table public.notifications
  add column if not exists attachments jsonb not null default '[]'::jsonb;

comment on column public.notifications.attachments is
  'Files in the course-files bucket (notifications/<uuid>/<name>): [{path, name, size, type}]. Emailed as attachments and linked from the feed.';
