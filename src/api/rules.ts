// Business rules (UC-A22) and agreement versions (UC-A25)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { ADMIN_NAME, agreements, clone, rules } from './mock/db'
import type { AgreementVersion, BusinessRule, RuleChange } from './types'

// GET /api/admin/rules -> BusinessRule[]
export async function listRules(): Promise<BusinessRule[]> {
  if (USE_MOCK) {
    await delay()
    return clone(rules)
  }
  return (await http.get<BusinessRule[]>('/admin/rules')).data
}

// POST /api/admin/rules  { changes: RuleChange[], reason, effectiveFrom }
// The server checks each value and saves it as a new version (old versions are kept).
export async function saveRules(changes: RuleChange[], reason: string, effectiveFrom: string): Promise<BusinessRule[]> {
  if (USE_MOCK) {
    await delay(800)
    for (const change of changes) {
      const found = rules.find((item) => item.code === change.code)
      const field = found?.fields.find((item) => item.key === change.key)
      if (!found || !field || found.readOnly) throw new ApiError(422, 'invalid', 'Invalid change')
      if (change.value < field.min || change.value > field.max) throw new ApiError(422, 'out_of_range', 'Out of range')
      field.value = change.value
      found.effectiveFrom = effectiveFrom
      found.setBy = ADMIN_NAME
    }
    void reason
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

// POST /api/admin/agreements  { kind, effectiveFrom, summary }
export async function publishAgreement(kind: AgreementVersion['kind'], effectiveFrom: string, summary: string): Promise<void> {
  if (USE_MOCK) {
    await delay(800)
    const latest = agreements.filter((item) => item.kind === kind).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0]
    const next = latest ? Number(latest.version.replace('v', '')) + 1 : 1
    agreements.unshift({ id: `agr-${Date.now()}`, kind, version: `v${next}`, effectiveFrom, publishedAt: new Date().toISOString(), summary, signed: 0, totalUsers: latest?.totalUsers ?? 0 })
    return
  }
  await http.post('/admin/agreements', { kind, effectiveFrom, summary })
}
