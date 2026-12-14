import { describe, expect, it } from 'vitest'
import { camelizeKeys, snakeKeys } from './caseConvert'

describe('snake_case <-> camelCase', () => {
  it('converts nested keys but never values', () => {
    const wire = { request_ref: '#1028', no_show: { charge: { amount: 150 }, appeal_id: 'apl-3' }, counts: { active: 5 }, changes: [{ code: 'PRM-02', key: 'value' }] }
    expect(camelizeKeys(wire)).toEqual({ requestRef: '#1028', noShow: { charge: { amount: 150 }, appealId: 'apl-3' }, counts: { active: 5 }, changes: [{ code: 'PRM-02', key: 'value' }] })
  })

  it('goes back to the same snake_case', () => {
    const app = { repairBy: '2026-12-20', effectiveFrom: '2026-12-15', changes: [{ code: 'PRM-11', value: 30 }], providerId: 'prv-3' }
    expect(snakeKeys(app)).toEqual({ repair_by: '2026-12-20', effective_from: '2026-12-15', changes: [{ code: 'PRM-11', value: 30 }], provider_id: 'prv-3' })
    expect(camelizeKeys(snakeKeys(app))).toEqual(app)
  })

  it('handles digits and leaves FormData alone', () => {
    expect(camelizeKeys({ address_line_2: 'x' })).toEqual({ addressLine2: 'x' })
    const form = new FormData()
    expect(snakeKeys(form)).toBe(form)
  })
})
