// Guards the colour roles: if someone changes a colour in base.css and text becomes hard to read,
// this test fails. Checks WCAG contrast in light and dark mode.
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Tests run from the project folder (npm test)
const css = readFileSync(resolve(process.cwd(), 'src/styles/base.css'), 'utf8')
function tokens(selector: string) {
  const start = css.indexOf(selector)
  const block = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]))
}
const light = tokens(':root {')
const dark = { ...light, ...tokens(":root[data-theme='dark'] {") }

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x! + 0.05) / (y! + 0.05)
}

// [foreground, background, minimum]: 4.5 for text, 3 for control edges and focus rings (WCAG 1.4.3, 1.4.11)
const pairs: [string, string, number][] = [
  ['text', 'page', 4.5],
  ['text-muted', 'surface', 4.5],
  ['text-muted', 'surface-muted', 4.5],
  ['text-faint', 'page', 4.5],
  ['text-faint', 'surface-muted', 4.5],
  ['danger', 'danger-bg', 4.5],
  ['warning', 'warning-bg', 4.5],
  ['success', 'success-bg', 4.5],
  ['info', 'info-bg', 4.5],
  ['on-action', 'action', 4.5],
  ['on-select', 'select', 4.5],
  ['select', 'surface', 4.5],
  ['select', 'select-soft', 4.5],
  ['on-hero', 'hero', 4.5],
  ['on-inverse', 'inverse', 4.5],
  ['inverse-ok', 'inverse', 4.5],
  ['control-border', 'surface', 3],
  ['focus-ring', 'page', 3],
  ['focus-ring', 'surface', 3],
]

describe.each([
  ['light', light],
  ['dark', dark],
] as const)('%s mode colours', (_name, theme) => {
  it.each(pairs)('%s on %s is readable', (fg, bg, min) => {
    expect(theme[fg], `missing --${fg}`).toBeDefined()
    expect(contrast(theme[fg]!, theme[bg]!)).toBeGreaterThanOrEqual(min)
  })
})
