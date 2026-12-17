import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { parseAboutSettings } from '@/lib/about-page'
import { renderRichText } from '@/lib/about-rich-text'

const html = (src: string) => renderToStaticMarkup(<>{renderRichText(src)}</>)

describe('About page rich text', () => {
  test('paragraphs, line breaks, bold, italic', () => {
    expect(html('One **bold** and *it*\nnext line\n\nTwo')).toBe(
      '<p>One <strong>bold</strong> and <em>it</em><br/>next line</p><p>Two</p>',
    )
  })

  test('bullet lists', () => {
    expect(html('- a\n- b')).toBe('<ul><li>a</li><li>b</li></ul>')
  })

  test('only safe links become links; markup is escaped', () => {
    expect(html('[site](https://x.org) [p](/profile)')).toBe(
      '<p><a href="https://x.org" target="_blank" rel="noopener noreferrer">site</a> <a href="/profile">p</a></p>',
    )
    expect(html('[bad](javascript:alert(1))')).not.toContain('href')
    expect(html('<script>x</script>')).toBe('<p>&lt;script&gt;x&lt;/script&gt;</p>')
  })
})

describe('About page settings', () => {
  test('a page saved before blocks keeps its layout, in order', () => {
    const s = parseAboutSettings(JSON.stringify({ title: 'T', heroImage: { url: '', alt: '' } }), [
      { id: 'r1', block_type: 'text', title: 'Hi', content: 'Body', image_url: null, image_alt: null },
    ])
    expect(s.title).toBe('T')
    // Hidden top image is dropped; old body row, curriculum image, key dates, funder follow.
    expect(s.blocks.map((b) => b.type)).toEqual(['text', 'image', 'key_dates', 'funder'])
    expect(s.blocks[0]).toMatchObject({ id: 'r1', title: 'Hi', content: 'Body' })
  })

  test('nothing stored gives the original page', () => {
    expect(parseAboutSettings(null).blocks.map((b) => b.type)).toEqual(['image', 'image', 'key_dates', 'funder'])
  })

  test('stored blocks are cleaned: unknown types dropped, bad options defaulted, ids unique', () => {
    const s = parseAboutSettings({
      blocks: [
        { id: 'a', type: 'image', url: 'https://x/y.png', size: 'huge' },
        { id: 'a', type: 'text', content: 'x' },
        { type: 'video' },
      ],
    })
    expect(s.blocks).toHaveLength(2)
    expect(s.blocks[0]).toMatchObject({ type: 'image', size: 'full', align: 'center' })
    expect(s.blocks[1].id).not.toBe('a')
  })
})
