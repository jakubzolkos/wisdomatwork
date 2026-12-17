import { Lora, Merriweather, Playfair_Display } from 'next/font/google'
import type { AboutFont } from '@/lib/about-page'

/*
 * Extra font faces for the About page. next/font self-hosts them and
 * only ships the files on routes that import this module (the About
 * page and its admin editor), so the rest of the app is unaffected.
 * Inter and Source Serif are already loaded globally in app/layout.tsx.
 */
const lora = Lora({ subsets: ['latin'], display: 'swap' })
const merriweather = Merriweather({ subsets: ['latin'], weight: ['400', '700'], display: 'swap' })
const playfair = Playfair_Display({ subsets: ['latin'], display: 'swap' })

/** null = keep the app's own fonts (no override). */
export const ABOUT_FONT_FAMILIES: Record<AboutFont, string | null> = {
  default: null,
  'source-serif': 'var(--font-source-serif), ui-serif, Georgia, serif',
  inter: 'var(--font-inter), ui-sans-serif, system-ui, sans-serif',
  lora: lora.style.fontFamily,
  merriweather: merriweather.style.fontFamily,
  playfair: playfair.style.fontFamily,
  georgia: 'Georgia, "Times New Roman", serif',
}
