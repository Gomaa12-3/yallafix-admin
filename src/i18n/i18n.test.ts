import { describe, expect, it } from 'vitest'
import en from './en'
import ar from './ar'

// Every English text has an Arabic text with the same placeholders, and the other way round.
type Messages = { [key: string]: string | string[] | Messages }
function flatten(messages: Messages, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(messages)) {
    if (typeof value === 'string') out[prefix + key] = value
    else if (Array.isArray(value)) value.forEach((item, index) => (out[`${prefix}${key}.${index}`] = item))
    else Object.assign(out, flatten(value, `${prefix}${key}.`))
  }
  return out
}
// Plural texts ("a | b | c") may drop {n} in one form (Arabic "تغيير واحد" = "one change"), so compare the set
const placeholders = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort()
// Texts that are empty on purpose (a count needs no unit word after it)
const EMPTY_ON_PURPOSE = ['rules.units.count']

const enFlat = flatten(en as unknown as Messages)
const arFlat = flatten(ar as unknown as Messages)

describe('translations', () => {
  it('English and Arabic have the same keys', () => {
    expect(Object.keys(arFlat).sort()).toEqual(Object.keys(enFlat).sort())
  })

  it('every text uses the same placeholders in both languages', () => {
    const different = Object.keys(enFlat).filter((key) => JSON.stringify(placeholders(enFlat[key]!)) !== JSON.stringify(placeholders(arFlat[key] ?? '')))
    expect(different).toEqual([])
  })

  it("no text has a bare @ (vue-i18n needs {'@'})", () => {
    const bad = Object.entries({ ...enFlat, ...arFlat })
      .filter(([, text]) => /@/.test(text.replace(/\{'@'\}/g, '')))
      .map(([key]) => key)
    expect(bad).toEqual([])
  })

  it('no text is empty', () => {
    const empty = Object.entries({ ...enFlat, ...arFlat }).filter(([key, text]) => text.trim() === '' && !EMPTY_ON_PURPOSE.includes(key)).map(([key]) => key)
    expect(empty).toEqual([])
  })
})
