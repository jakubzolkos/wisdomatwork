'use client'

import { useRef, useState, useTransition } from 'react'
import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd'
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  Image as ImageIcon,
  Landmark,
  LayoutPanelLeft,
  Pencil,
  Plus,
  Trash2,
  Type,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  ABOUT_FONTS,
  BLOCK_LABELS,
  IMAGE_ALIGNS,
  IMAGE_SIZES,
  MAX_BLOCKS,
  emptyBlock,
  newBlockId,
  type AboutBlock,
  type AboutBlockType,
  type AboutFont,
  type AboutSettings,
} from '@/lib/about-page'
import { ABOUT_FONT_FAMILIES } from '@/lib/about-fonts'
import { RICH_TEXT_HELP } from '@/lib/about-rich-text'
import { saveAboutSettings } from '@/app/admin/about/actions'
import { cn } from '@/lib/utils'

const BLOCK_ICONS: Record<AboutBlockType, typeof Type> = {
  text: Type,
  image: ImageIcon,
  text_image: LayoutPanelLeft,
  key_dates: CalendarDays,
  funder: Landmark,
}

const BLOCK_HINTS: Record<AboutBlockType, string> = {
  text: 'A heading and formatted text',
  image: 'One image, any size, with caption or link',
  text_image: 'Text beside an image',
  key_dates: "Each viewer's upcoming live sessions",
  funder: 'Grant acknowledgement with logo',
}

/**
 * The /admin/about editor: header, fonts, and the page's blocks in
 * order. Edits are local until "Save page", which writes everything at
 * once (app/admin/about/actions.ts).
 */
export function AboutSettingsForm({ initial }: { initial: AboutSettings }) {
  const [settings, setSettings] = useState<AboutSettings>(initial)
  const [openIds, setOpenIds] = useState<Set<string>>(new Set())
  const [saving, startSaving] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const dirty = JSON.stringify(settings) !== JSON.stringify(initial)

  function set<K extends keyof AboutSettings>(key: K, value: AboutSettings[K]) {
    setSettings((s) => ({ ...s, [key]: value }))
    setMessage(null)
  }

  function setBlocks(update: (blocks: AboutBlock[]) => AboutBlock[]) {
    setSettings((s) => ({ ...s, blocks: update(s.blocks) }))
    setMessage(null)
  }

  function updateBlock(id: string, patch: Partial<AboutBlock>) {
    setBlocks((blocks) => blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as AboutBlock) : b)))
  }

  function toggleOpen(id: string, open?: boolean) {
    setOpenIds((ids) => {
      const next = new Set(ids)
      if (open ?? !next.has(id)) next.add(id)
      else next.delete(id)
      return next
    })
  }

  /** Insert a new block after `afterIndex` (-1 = at the end) and open it. */
  function addBlock(type: AboutBlockType, afterIndex = -1) {
    const block = emptyBlock(type)
    setBlocks((blocks) => {
      const next = [...blocks]
      next.splice(afterIndex < 0 ? next.length : afterIndex + 1, 0, block)
      return next
    })
    toggleOpen(block.id, true)
  }

  function move(from: number, to: number) {
    setBlocks((blocks) => {
      if (to < 0 || to >= blocks.length) return blocks
      const next = [...blocks]
      const [b] = next.splice(from, 1)
      next.splice(to, 0, b)
      return next
    })
  }

  function duplicate(index: number) {
    const copy = { ...settings.blocks[index], id: newBlockId() } as AboutBlock
    setBlocks((blocks) => {
      const next = [...blocks]
      next.splice(index + 1, 0, copy)
      return next
    })
  }

  function onDragEnd(result: DropResult) {
    if (!result.destination) return
    move(result.source.index, result.destination.index)
  }

  function save() {
    startSaving(async () => {
      const res = await saveAboutSettings(settings)
      setMessage({ ok: res.ok, text: res.message })
    })
  }

  const full = settings.blocks.length >= MAX_BLOCKS

  return (
    <div className="space-y-10">
      {/* Header */}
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
          <Textarea id="about-subtitle" rows={2} value={settings.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
        </Field>
      </fieldset>

      {/* Fonts */}
      <fieldset className="grid gap-4">
        <legend className="mb-3 text-sm font-semibold text-foreground">Fonts</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <FontSelect id="about-heading-font" label="Headings" value={settings.headingFont} onChange={(v) => set('headingFont', v)} />
          <FontSelect id="about-body-font" label="Body text" value={settings.bodyFont} onChange={(v) => set('bodyFont', v)} />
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

      {/* Blocks */}
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold text-foreground">Page content</legend>
        <p className="-mt-1 text-sm text-muted-foreground">
          Everything below the header, top to bottom. Drag the handle or use the arrows to reorder.
        </p>

        {settings.blocks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No content yet. Add a block below.
          </p>
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="about-blocks">
              {(provided) => (
                <ol ref={provided.innerRef} {...provided.droppableProps} className="grid gap-2">
                  {settings.blocks.map((block, index) => (
                    <Draggable key={block.id} draggableId={block.id} index={index}>
                      {(drag, snapshot) => (
                        <li
                          ref={drag.innerRef}
                          {...drag.draggableProps}
                          className={cn(
                            'rounded-lg border border-border bg-card',
                            snapshot.isDragging && 'shadow-md ring-1 ring-primary/30',
                          )}
                        >
                          <BlockHeader
                            block={block}
                            index={index}
                            count={settings.blocks.length}
                            open={openIds.has(block.id)}
                            canAdd={!full}
                            dragHandle={drag.dragHandleProps}
                            onToggle={() => toggleOpen(block.id)}
                            onMove={(to) => move(index, to)}
                            onDuplicate={() => duplicate(index)}
                            onDelete={() => setBlocks((bs) => bs.filter((b) => b.id !== block.id))}
                            onInsert={(type) => addBlock(type, index)}
                          />
                          {openIds.has(block.id) && (
                            <div className="border-t border-border p-4">
                              <BlockFields block={block} onChange={(patch) => updateBlock(block.id, patch)} />
                            </div>
                          )}
                        </li>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </ol>
              )}
            </Droppable>
          </DragDropContext>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(Object.keys(BLOCK_LABELS) as AboutBlockType[]).map((type) => {
            const Icon = BLOCK_ICONS[type]
            return (
              <button
                key={type}
                type="button"
                disabled={full}
                title={BLOCK_HINTS[type]}
                onClick={() => addBlock(type)}
                className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-border px-2 py-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary disabled:pointer-events-none disabled:opacity-50"
              >
                <Icon className="h-4 w-4" aria-hidden />
                <span className="flex items-center gap-0.5">
                  <Plus className="h-3 w-3" aria-hidden />
                  {BLOCK_LABELS[type]}
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-wrap items-center justify-end gap-3 rounded-b-xl border-t border-border bg-card/95 px-6 py-4 backdrop-blur">
        {message ? (
          <p role="status" className={`mr-auto text-sm ${message.ok ? 'text-success' : 'text-destructive'}`}>
            {message.text}
          </p>
        ) : dirty ? (
          <p className="mr-auto text-sm text-muted-foreground">Unsaved changes</p>
        ) : null}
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
          Save page
        </Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// One block: collapsed header row + its fields
// ---------------------------------------------------------------------------

function blockSummary(block: AboutBlock): string {
  switch (block.type) {
    case 'text':
    case 'text_image':
      return block.title || block.content.split('\n').find((l) => l.trim())?.trim() || 'Empty'
    case 'image':
      return block.caption || block.alt || (block.url ? block.url.split('/').pop() ?? 'Image' : 'No image yet')
    case 'key_dates':
      return block.title || 'Key Dates'
    case 'funder':
      return block.text ? block.text.slice(0, 80) : 'Logo only'
  }
}

function BlockHeader({
  block,
  index,
  count,
  open,
  canAdd,
  dragHandle,
  onToggle,
  onMove,
  onDuplicate,
  onDelete,
  onInsert,
}: {
  block: AboutBlock
  index: number
  count: number
  open: boolean
  canAdd: boolean
  dragHandle: React.HTMLAttributes<HTMLElement> | null | undefined
  onToggle: () => void
  onMove: (to: number) => void
  onDuplicate: () => void
  onDelete: () => void
  onInsert: (type: AboutBlockType) => void
}) {
  const Icon = BLOCK_ICONS[block.type]
  const thumb = block.type === 'image' || block.type === 'text_image' ? block.url : block.type === 'funder' ? block.logoUrl : ''
  return (
    <div className="flex items-center gap-2 px-2 py-2">
      <span
        {...dragHandle}
        className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground hover:bg-accent"
        aria-label={`Drag to reorder block ${index + 1}`}
      >
        <GripVertical className="h-4 w-4" />
      </span>
      <button type="button" onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open}>
        {thumb ? (
          <img src={thumb} alt="" className="h-9 w-12 shrink-0 rounded border border-border object-cover" />
        ) : (
          <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded border border-border bg-muted/40 text-muted-foreground">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        )}
        <span className="min-w-0">
          <span className="block text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {BLOCK_LABELS[block.type]}
          </span>
          <span className="block truncate text-sm text-foreground">{blockSummary(block)}</span>
        </span>
      </button>
      <div className="flex shrink-0 items-center">
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={onToggle} aria-label={open ? 'Close' : 'Edit'}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={index === 0} onClick={() => onMove(index - 1)} aria-label="Move up">
          <ChevronUp className="h-4 w-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label="Move down">
          <ChevronDown className="h-4 w-4" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={!canAdd} aria-label="Insert a block below">
              <Plus className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(Object.keys(BLOCK_LABELS) as AboutBlockType[]).map((type) => {
              const TypeIcon = BLOCK_ICONS[type]
              return (
                <DropdownMenuItem key={type} onSelect={() => onInsert(type)}>
                  <TypeIcon className="h-4 w-4" />
                  Insert {BLOCK_LABELS[type].toLowerCase()} below
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={!canAdd} onClick={onDuplicate} aria-label="Duplicate">
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-destructive hover:text-destructive"
          onClick={onDelete}
          aria-label="Delete block"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}

function BlockFields({ block, onChange }: { block: AboutBlock; onChange: (patch: Partial<AboutBlock>) => void }) {
  const id = block.id
  switch (block.type) {
    case 'text':
      return (
        <div className="grid gap-4">
          <Field label="Heading (optional)" id={`${id}-title`}>
            <Input id={`${id}-title`} value={block.title} onChange={(e) => onChange({ title: e.target.value })} />
          </Field>
          <Field label="Text" id={`${id}-content`} hint={RICH_TEXT_HELP}>
            <Textarea id={`${id}-content`} rows={6} value={block.content} onChange={(e) => onChange({ content: e.target.value })} />
          </Field>
        </div>
      )

    case 'image':
      return (
        <div className="grid gap-4">
          <ImageField
            id={id}
            value={{ url: block.url, alt: block.alt }}
            onChange={(v) => onChange({ url: v.url, alt: v.alt })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Choice
              id={`${id}-size`}
              label="Size"
              value={block.size}
              options={IMAGE_SIZES}
              onChange={(v) => onChange({ size: v as typeof block.size })}
            />
            <Choice
              id={`${id}-align`}
              label="Position (when not full width)"
              value={block.align}
              options={IMAGE_ALIGNS}
              disabled={block.size === 'full'}
              onChange={(v) => onChange({ align: v as typeof block.align })}
            />
          </div>
          <Field label="Caption (optional)" id={`${id}-caption`}>
            <Input id={`${id}-caption`} value={block.caption} onChange={(e) => onChange({ caption: e.target.value })} />
          </Field>
          <Field label="Link (optional)" id={`${id}-link`} hint="Clicking the image opens this. https://… or /page.">
            <Input id={`${id}-link`} value={block.link} placeholder="https://" onChange={(e) => onChange({ link: e.target.value })} />
          </Field>
        </div>
      )

    case 'text_image':
      return (
        <div className="grid gap-4">
          <Field label="Heading (optional)" id={`${id}-title`}>
            <Input id={`${id}-title`} value={block.title} onChange={(e) => onChange({ title: e.target.value })} />
          </Field>
          <Field label="Text" id={`${id}-content`} hint={RICH_TEXT_HELP}>
            <Textarea id={`${id}-content`} rows={5} value={block.content} onChange={(e) => onChange({ content: e.target.value })} />
          </Field>
          <ImageField id={id} value={{ url: block.url, alt: block.alt }} onChange={(v) => onChange({ url: v.url, alt: v.alt })} />
          <Choice
            id={`${id}-side`}
            label="Image side"
            value={block.imageSide}
            options={{ left: 'Image on the left', right: 'Image on the right' }}
            onChange={(v) => onChange({ imageSide: v as 'left' | 'right' })}
          />
        </div>
      )

    case 'key_dates':
      return (
        <div className="grid gap-2">
          <Field label="Heading" id={`${id}-title`}>
            <Input id={`${id}-title`} value={block.title} placeholder="Key Dates" onChange={(e) => onChange({ title: e.target.value })} />
          </Field>
          <p className="text-xs text-muted-foreground">
            Lists the viewer&apos;s own upcoming live sessions from the curriculum, so each fellow sees their pathway&apos;s
            dates. Hidden when they have none.
          </p>
        </div>
      )

    case 'funder':
      return (
        <div className="grid gap-4">
          <Field label="Text" id={`${id}-text`}>
            <Textarea id={`${id}-text`} rows={3} value={block.text} onChange={(e) => onChange({ text: e.target.value })} />
          </Field>
          <ImageField
            id={id}
            label="Logo"
            value={{ url: block.logoUrl, alt: block.logoAlt }}
            onChange={(v) => onChange({ logoUrl: v.url, logoAlt: v.alt })}
          />
        </div>
      )
  }
}

// ---------------------------------------------------------------------------
// Small fields
// ---------------------------------------------------------------------------

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Choice({
  id,
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: Record<string, string>
  disabled?: boolean
  onChange: (v: string) => void
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(options).map(([k, v]) => (
            <SelectItem key={k} value={k}>
              {v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function FontSelect({ id, label, value, onChange }: { id: string; label: string; value: AboutFont; onChange: (v: AboutFont) => void }) {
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
  id,
  label = 'Image',
  value,
  onChange,
}: {
  id: string
  label?: string
  value: { url: string; alt: string }
  onChange: (v: { url: string; alt: string }) => void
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
    <div className="grid gap-3 sm:grid-cols-[9rem_1fr]">
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
        {value.url ? (
          <img src={value.url} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
            <ImageIcon className="h-5 w-5" aria-hidden />
            No image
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
          {value.url && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...value, url: '' })}>
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          )}
        </div>
        <Input
          id={`${id}-alt`}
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
