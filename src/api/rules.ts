// Business rules (UC-A22) and agreement versions (UC-A25)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ADMIN_NAME, agreements, clone, logActivity, ruleHistory, rules } from './mock/db'
import type { AgreementVersion, BusinessRule, RuleChange, RuleVersion } from './types'

// GET /api/admin/rules -> BusinessRule[]
export async function listRules(): Promise<BusinessRule[]> {
  if (USE_MOCK) {
    await delay()
    return clone(rules)
  }
  return (await http.get<BusinessRule[]>('/admin/rules')).data
}

// GET /api/admin/rules/{code}/history -> RuleVersion[] (newest first)
export async function getRuleHistory(code: string): Promise<RuleVersion[]> {
  if (USE_MOCK) {
    await delay(400)
    return clone(ruleHistory[code] ?? []).sort((a, b) => b.version - a.version)
  }
  return (await http.get<RuleVersion[]>(`/admin/rules/${code}/history`)).data
}

// POST /api/admin/rules  { changes: [{ code, key, value, version }], reason, effectiveFrom }
// "version" is the rule version the admin was looking at. If another admin saved that rule
// in the meantime, the server refuses with 409 code "stale" (UC-A22 A2) and nothing is saved.
// Each saved rule becomes a new version; old versions are kept.
export async function saveRules(changes: (RuleChange & { version: number })[], reason: string, effectiveFrom: string): Promise<BusinessRule[]> {
  if (USE_MOCK) {
    await delay(800)
    for (const change of changes) {
      const found = rules.find((item) => item.code === change.code)
      const field = found?.fields.find((item) => item.key === change.key)
      if (!found || !field || found.readOnly) throw new ApiError(422, 'invalid', 'Invalid change')
      if (found.version !== change.version) throw new ApiError(409, 'stale', 'Rules changed by another admin')
      if (change.value < field.min || change.value > field.max) throw new ApiError(422, 'out_of_range', 'Out of range')
    }
    const touched = new Set<string>()
    for (const change of changes) {
      const found = rules.find((item) => item.code === change.code)!
      found.fields.find((item) => item.key === change.key)!.value = change.value
      touched.add(found.code)
    }
    for (const code of touched) {
      const found = rules.find((item) => item.code === code)!
      found.version += 1
      found.effectiveFrom = effectiveFrom
      found.setBy = ADMIN_NAME
      ruleHistory[code]!.push({ version: found.version, values: found.fields.map((f) => ({ key: f.key, value: f.value, unit: f.unit })), effectiveFrom, setBy: ADMIN_NAME, reason })
    }
    logActivity('rules', 'rulesSaved', [...touched].join(', '), reason, { name: 'rules' })
    return clone(rules)
  }
  return (await http.post<BusinessRule[]>('/admin/rules', { changes, reason, effectiveFrom })).data
}

// GET /api/admin/agreements -> AgreementVersion[]
export async function listAgreements(): Promise<AgreementVersion[]> {
  if (USE_MOCK) {
    await delay()
    return clone(agreements)
  }
  return (await http.get<AgreementVersion[]>('/admin/agreements')).data
}

export interface NewAgreement {
  kind: AgreementVersion['kind']
  effectiveFrom: string
  summary: string
  text: string // may be empty when a file is attached
  file: File | null // PDF; size limit is PRM-14, checked by the server
}

// POST /api/admin/agreements  (multipart form: kind, effective_from, summary, text, file)
// 422 code "empty_text" when there is neither text nor a file; "past_date" for a past date (UC-A25 A1).
export async function publishAgreement(input: NewAgreement): Promise<void> {
  if (USE_MOCK) {
    await delay(900)
    if (!input.text.trim() && !input.file) throw new ApiError(422, 'empty_text', 'Empty text')
    const latest = agreements.filter((item) => item.kind === input.kind).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0]
    const next = latest ? Number(latest.version.replace('v', '')) + 1 : 1
    agreements.unshift({
      id: `agr-${Date.now()}`,
      kind: input.kind,
      version: `v${next}`,
      effectiveFrom: input.effectiveFrom,
      publishedAt: new Date().toISOString(),
      summary: input.summary,
      text: input.text.trim() || null,
      fileUrl: input.file ? URL.createObjectURL(input.file) : null,
      publishedBy: ADMIN_NAME,
      signed: 0,
      totalUsers: latest?.totalUsers ?? 0,
    })
    logActivity('agreements', 'agreementPublished', `${input.kind} v${next}`, input.summary, { name: 'rules' })
    return
  }
  const form = new FormData()
  form.append('kind', input.kind)
  form.append('effective_from', input.effectiveFrom) // FormData is not converted, so use the wire name here
  form.append('summary', input.summary)
  form.append('text', input.text)
  if (input.file) form.append('file', input.file)
  await http.post('/admin/agreements', form)
}
