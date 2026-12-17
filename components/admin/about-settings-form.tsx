'use client'

import { useRef, useState, useTransition } from 'react'
import { ImageIcon, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  ABOUT_FONTS,
  DEFAULT_ABOUT_SETTINGS,
  type AboutFont,
  type AboutImage,
  type AboutSettings,
} from '@/lib/about-page'
import { ABOUT_FONT_FAMILIES } from '@/lib/about-fonts'
import { saveAboutSettings } from '@/app/admin/about/actions'

type ImageKey = 'heroImage' | 'curriculumImage' | 'foundationLogo'

export function AboutSettingsForm({ initial }: { initial: AboutSettings }) {
  const [settings, setSettings] = useState<AboutSettings>(initial)
  const [saving, startSaving] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const dirty = JSON.stringify(settings) !== JSON.stringify(initial)

  function set<K extends keyof AboutSettings>(key: K, value: AboutSettings[K]) {
    setSettings((s) => ({ ...s, [key]: value }))
    setMessage(null)
  }

  function save() {
    startSaving(async () => {
      const res = await saveAboutSettings(settings)
      setMessage({ ok: res.ok, text: res.message })
    })
  }

  return (
    <div className="space-y-8">
      <fieldset className="grid gap-4">
        <legend className="mb-3 text-sm font-semibold text-foreground">Header</legend>
        <Field label="Eyebrow (small label above the title)" id="about-eyebrow">
          <Input id="about-eyebrow" value={settings.eyebrow} onChange={(e) => set('eyebrow', e.target.value)} />
        </Field>
        <Field label="Title" id="about-title">
          <Input id="about-title" value={settings.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Intro line (bold)" id="about-intro">
            <Input id="about-intro" value={settings.intro} onChange={(e) => set('intro', e.target.value)} />
          </Field>
          <Field label="Intro link (optional)" id="about-intro-link" hint="https://… or /page. Leave empty for plain text.">
            <Input
              id="about-intro-link"
              value={settings.introLinkUrl}
              placeholder="https://"
              onChange={(e) => set('introLinkUrl', e.target.value)}
            />
          </Field>
        </div>
        <Field label="Subtitle" id="about-subtitle">
          <Textarea
            id="about-subtitle"
            rows={2}
            value={settings.subtitle}
            onChange={(e) => set('subtitle', e.target.value)}
          />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-3 text-sm font-semibold text-foreground">Fonts</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <FontSelect
            id="about-heading-font"
            label="Headings"
            value={settings.headingFont}
            onChange={(v) => set('headingFont', v)}
          />
          <FontSelect
            id="about-body-font"
            label="Body text"
            value={settings.bodyFont}
            onChange={(v) => set('bodyFont', v)}
          />
        </div>
        <div className="rounded-lg border border-dashed border-border p-4">
          <p className="eyebrow mb-2">Preview</p>
          <p
            className="text-2xl font-semibold leading-tight"
            style={{ fontFamily: ABOUT_FONT_FAMILIES[settings.headingFont] ?? 'var(--font-source-serif), serif' }}
          >
            {settings.title || 'Title'}
          </p>
          <p
            className="mt-2 text-[15px] leading-relaxed text-muted-foreground"
            style={{ fontFamily: ABOUT_FONT_FAMILIES[settings.bodyFont] ?? undefined }}
          >
            {settings.subtitle || 'Body text'}
          </p>
        </div>
      </fieldset>

      <fieldset className="grid gap-6">
        <legend className="mb-3 text-sm font-semibold text-foreground">Images</legend>
        <ImageField
          label="Top image"
          value={settings.heroImage}
          fallback={DEFAULT_ABOUT_SETTINGS.heroImage}
          onChange={(v) => set('heroImage', v)}
        />
        <ImageField
          label="Curriculum image (below the content blocks)"
          value={settings.curriculumImage}
          fallback={DEFAULT_ABOUT_SETTINGS.curriculumImage}
          onChange={(v) => set('curriculumImage', v)}
        />
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-3 text-sm font-semibold text-foreground">Funder acknowledgement</legend>
        <Field label="Text" id="about-foundation-text">
          <Textarea
            id="about-foundation-text"
            rows={3}
            value={settings.foundationText}
            onChange={(e) => set('foundationText', e.target.value)}
          />
        </Field>
        <ImageField
          label="Logo"
          value={settings.foundationLogo}
          fallback={DEFAULT_ABOUT_SETTINGS.foundationLogo}
          onChange={(v) => set('foundationLogo', v)}
        />
      </fieldset>

      <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-wrap items-center justify-end gap-3 rounded-b-xl border-t border-border bg-card/95 px-6 py-4 backdrop-blur">
        {message && (
          <p role="status" className={`mr-auto text-sm ${message.ok ? 'text-success' : 'text-destructive'}`}>
            {message.text}
          </p>
        )}
        <Button
          type="button"
          variant="ghost"
          disabled={saving || !dirty}
          onClick={() => {
            setSettings(initial)
            setMessage(null)
          }}
        >
          Discard changes
        </Button>
        <Button type="button" onClick={save} disabled={saving || !dirty}>
          {saving && <Spinner className="h-4 w-4" />}
          Save header, fonts &amp; images
        </Button>
      </div>
    </div>
  )
}

function Field({
  label,
  id,
  hint,
  children,
}: {
  label: string
  id: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function FontSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: AboutFont
  onChange: (v: AboutFont) => void
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as AboutFont)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(ABOUT_FONTS) as AboutFont[]).map((f) => (
            <SelectItem key={f} value={f}>
              <span style={{ fontFamily: ABOUT_FONT_FAMILIES[f] ?? undefined }}>{ABOUT_FONTS[f]}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function ImageField({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string
  value: AboutImage
  fallback: AboutImage
  onChange: (v: AboutImage) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function upload(file: File) {
    setError(null)
    setUploading(true)
    try {
      // Same Supabase Storage bucket as custom-page images (public URLs).
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/admin/custom-pages/images/upload', { method: 'POST', body: fd })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.url) throw new Error(json.error || 'Upload failed')
      onChange({ ...value, url: json.url })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
        {value.url ? (
          <img src={value.url} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
            Hidden
          </span>
        )}
      </div>
      <div className="grid content-start gap-2">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void upload(f)
            }}
          />
          <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => inputRef.current?.click()}>
            {uploading ? <Spinner className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
            {value.url ? 'Replace image' : 'Upload image'}
          </Button>
          {value.url ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...value, url: '' })}>
              <Trash2 className="h-3.5 w-3.5" />
              Hide
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(fallback)}>
              Restore original
            </Button>
          )}
        </div>
        <Input
          aria-label={`${label} alt text`}
          placeholder="Alt text (describes the image for screen readers)"
          value={value.alt}
          onChange={(e) => onChange({ ...value, alt: e.target.value })}
        />
        <p className="text-xs text-muted-foreground">JPEG, PNG, WebP or GIF, up to 5 MB.</p>
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
