import { describe, expect, it } from 'vitest'
import NoShowAppealDetail from '../NoShowAppealDetail.vue'
import { mountWithApp, settle } from '@/test/helpers'
import type { NoShowAppeal } from '@/api/types'

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString()
function appeal(evidence: Partial<NoShowAppeal['evidence']> = {}): NoShowAppeal {
  return {
    kind: 'noShow',
    id: 'apl-x',
    requestId: 'r-1028',
    requestRef: '#1028',
    category: 'Electrical',
    customerId: 'cus-9',
    customerName: 'Sherif Kamal',
    providerId: 'prv-3',
    providerName: 'Karim Adel',
    appealedAt: minutesAgo(60),
    status: 'open',
    customerStatement: 'I was home.',
    evidence: {
      visitStart: minutesAgo(200),
      visitEnd: minutesAgo(80),
      arrivedAt: minutesAgo(195),
      location: { check: 'inRange', distanceM: 120, limitM: 300 },
      whatsapp: { sentAt: minutesAgo(194), answer: null, answeredAt: null },
      calls: [],
      waitedMinutes: 18,
      requiredWaitMinutes: 15,
      markedAt: minutesAgo(176),
      doorPhoto: null,
      providerNote: null,
      ...evidence,
    },
    charge: { amount: 150, status: 'unpaid' },
    customerWarnings: 1,
    customerWarningLimit: 4,
    decision: null,
  }
}
const tones = (w: Awaited<ReturnType<typeof mountWithApp>>['wrapper']) => w.findAll('.steps li').map((li) => li.classes().find((c) => c === 'ok' || c === 'bad' || c === 'neutral'))

describe('NoShowAppealDetail', () => {
  it('marks each fact as supporting the provider or the customer', async () => {
    const { wrapper } = await mountWithApp(NoShowAppealDetail, { props: { appeal: appeal() } })
    // visit, arrived (in range), WhatsApp (no answer), calls (none), waited enough, marked
    expect(tones(wrapper)).toEqual(['neutral', 'ok', 'neutral', 'neutral', 'ok', 'neutral'])
  })

  it('"I\'m coming" and leaving too early support the customer', async () => {
    const { wrapper } = await mountWithApp(NoShowAppealDetail, {
      props: { appeal: appeal({ location: { check: 'outOfRange', distanceM: 900, limitM: 300 }, whatsapp: { sentAt: minutesAgo(194), answer: 'coming', answeredAt: minutesAgo(190) }, waitedMinutes: 6 }) },
    })
    expect(tones(wrapper)).toEqual(['neutral', 'bad', 'bad', 'neutral', 'bad', 'neutral'])
  })

  it('"I\'m not home" allows marking before the waiting time', async () => {
    const { wrapper } = await mountWithApp(NoShowAppealDetail, { props: { appeal: appeal({ whatsapp: { sentAt: minutesAgo(194), answer: 'notHome', answeredAt: minutesAgo(192) }, waitedMinutes: 3 }) } })
    expect(tones(wrapper)[4]).toBe('ok')
  })

  it('a decision needs a reason', async () => {
    const { wrapper } = await mountWithApp(NoShowAppealDetail, { props: { appeal: appeal() } })
    await wrapper.find('.action-bar .btn-primary').trigger('click')
    await wrapper.find('dialog footer .btn-primary').trigger('click')
    await settle()
    expect(wrapper.find('dialog .field-error').exists()).toBe(true)
    expect(wrapper.emitted('decided')).toBeUndefined()
  })
})
