<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { decideAppeal, type AppealDecision } from '@/api/disputes'
import type { NoShowAppeal } from '@/api/types'
import { ApiError } from '@/api/http'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import StatusPill from '@/components/ui/StatusPill.vue'
import PhotoTile from '@/components/ui/PhotoTile.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'

// "Customer not here" appeal (OI-21). The admin reads what happened at the door, step by step,
// then keeps the charge and warning or removes both. The server applies the money and the warning.
const props = defineProps<{ appeal: NoShowAppeal }>()
const emit = defineEmits<{ decided: [] }>()
const { t } = useI18n()
const toast = useToastStore()
const { money, time, date, dateTime, timeAgo, number } = useFormat()

type Step = { icon: IconName; tone: 'ok' | 'bad' | 'neutral'; title: string; detail?: string }
const ev = computed(() => props.appeal.evidence)

// The door, step by step. Each line says plainly whether it supports the provider or the customer.
const steps = computed<Step[]>(() => {
  const e = ev.value
  const list: Step[] = [{ icon: 'calendar', tone: 'neutral', title: t('disputes.noShow.visit', { date: date(e.visitStart), from: time(e.visitStart), to: time(e.visitEnd) }) }]

  const location =
    e.location.check === 'inRange'
      ? { tone: 'ok' as const, detail: t('disputes.noShow.inRange', { m: number(e.location.distanceM ?? 0), limit: number(e.location.limitM) }) }
      : e.location.check === 'outOfRange'
        ? { tone: 'bad' as const, detail: t('disputes.noShow.outOfRange', { m: number(e.location.distanceM ?? 0), limit: number(e.location.limitM) }) }
        : { tone: 'neutral' as const, detail: t('disputes.noShow.noLocation') }
  list.push({ icon: 'map', title: t('disputes.noShow.arrived', { time: time(e.arrivedAt) }), ...location })

  const w = e.whatsapp
  list.push(
    w.answer === 'coming'
      ? { icon: 'message', tone: 'bad', title: t('disputes.noShow.whatsappSent', { time: time(w.sentAt) }), detail: t('disputes.noShow.answeredComing', { time: time(w.answeredAt!) }) }
      : w.answer === 'notHome'
        ? { icon: 'message', tone: 'ok', title: t('disputes.noShow.whatsappSent', { time: time(w.sentAt) }), detail: t('disputes.noShow.answeredNotHome', { time: time(w.answeredAt!) }) }
        : { icon: 'message', tone: 'neutral', title: t('disputes.noShow.whatsappSent', { time: time(w.sentAt) }), detail: t('disputes.noShow.noAnswer') },
  )

  const missed = e.calls.filter((c) => !c.answered).length
  list.push(
    e.calls.length === 0
      ? { icon: 'phone', tone: 'neutral', title: t('disputes.noShow.noCalls') }
      : { icon: 'phone', tone: missed === e.calls.length ? 'ok' : 'neutral', title: t('disputes.noShow.calls', { n: number(e.calls.length) }, e.calls.length), detail: e.calls.map((c) => `${time(c.at)} ${c.answered ? t('disputes.noShow.callAnswered') : t('disputes.noShow.callMissed')}`).join(' · ') },
  )

  // He may mark at once when the customer answered "I'm not home"; otherwise he must wait PRM-23
  const waitedEnough = e.waitedMinutes >= e.requiredWaitMinutes || w.answer === 'notHome'
  list.push({
    icon: 'clock',
    tone: waitedEnough ? 'ok' : 'bad',
    title: t('disputes.noShow.waited', { n: number(e.waitedMinutes) }),
    detail: t('disputes.noShow.waitRule', { n: number(e.requiredWaitMinutes) }),
  })
  list.push({ icon: 'flag', tone: 'neutral', title: t('disputes.noShow.marked', { time: time(e.markedAt) }) })
  return list
})

const isOpen = computed(() => props.appeal.status === 'open')
const tone = computed(() => (props.appeal.status === 'open' ? 'warning' : props.appeal.status === 'overturned' ? 'success' : 'neutral'))

const dialog = ref<AppealDecision | null>(null)
const busy = ref(false)
async function confirm(reason: string) {
  if (!dialog.value) return
  busy.value = true
  try {
    await decideAppeal(props.appeal.id, dialog.value, reason)
    toast.show(dialog.value === 'overturned' ? t('disputes.noShow.overturnedToast', { name: props.appeal.customerName }) : t('disputes.noShow.upheldToast'))
    dialog.value = null
    emit('decided')
  } catch (error) {
    if (error instanceof ApiError && error.code === 'already_decided') {
      dialog.value = null
      toast.show(t('disputes.alreadyDecided'), 'error')
      emit('decided')
    } else {
      toast.show(t('common.actionFailed'), 'error')
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <article>
    <header class="detail-head">
      <div>
        <h2>{{ t('disputes.noShow.title') }} · <span class="num">{{ appeal.requestRef }}</span></h2>
        <p class="meta">
          {{ appeal.category }} · {{ t('disputes.appealed', { time: timeAgo(appeal.appealedAt) }) }} ·
          <RouterLink :to="{ name: 'requestDetail', params: { id: appeal.requestId } }">{{ t('common.openRequest') }}</RouterLink>
        </p>
      </div>
      <StatusPill :tone="tone" :label="t(`status.${appeal.status}`)" />
    </header>

    <section class="section">
      <h3><AppIcon name="message" :size="18" />{{ t('disputes.customerSays') }}</h3>
      <p class="who">
        <RouterLink :to="{ name: 'customerDetail', params: { id: appeal.customerId } }">{{ appeal.customerName }}</RouterLink>
      </p>
      <blockquote class="quote" dir="auto">{{ appeal.customerStatement }}</blockquote>
    </section>

    <section class="section">
      <h3><AppIcon name="map" :size="18" />{{ t('disputes.noShow.atTheDoor') }}</h3>
      <p class="who">
        <RouterLink :to="{ name: 'providerDetail', params: { id: appeal.providerId } }">{{ appeal.providerName }}</RouterLink>
      </p>
      <ol class="steps">
        <li v-for="(step, index) in steps" :key="index" :class="step.tone">
          <span class="dot" aria-hidden="true"><AppIcon :name="step.tone === 'ok' ? 'check' : step.tone === 'bad' ? 'alert' : step.icon" :size="15" /></span>
          <span class="text">
            <span class="step-title">{{ step.title }}</span>
            <span v-if="step.detail" class="step-detail">{{ step.detail }}</span>
          </span>
          <span class="sr-only">{{ step.tone === 'ok' ? t('disputes.noShow.supportsProvider') : step.tone === 'bad' ? t('disputes.noShow.supportsCustomer') : '' }}</span>
        </li>
      </ol>
      <p class="legend">
        <span class="ok"><AppIcon name="check" :size="14" />{{ t('disputes.noShow.supportsProvider') }}</span>
        <span class="bad"><AppIcon name="alert" :size="14" />{{ t('disputes.noShow.supportsCustomer') }}</span>
      </p>
      <blockquote v-if="ev.providerNote" class="quote" dir="auto">{{ ev.providerNote }}</blockquote>
      <div v-if="ev.doorPhoto" class="photos">
        <PhotoTile :src="ev.doorPhoto" :alt="t('disputes.noShow.doorPhoto')" />
      </div>
      <p v-else class="hint">{{ t('disputes.noShow.noDoorPhoto') }}</p>
    </section>

    <section class="section">
      <h3><AppIcon name="cash" :size="18" />{{ t('disputes.noShow.chargeTitle') }}</h3>
      <dl class="kv">
        <div>
          <dt>{{ t('disputes.noShow.charge') }}</dt>
          <dd>{{ money(appeal.charge.amount) }} · {{ t(`status.${appeal.charge.status}`) }}</dd>
        </div>
        <div>
          <dt>{{ t('disputes.noShow.warnings') }}</dt>
          <dd class="tnum">{{ t('providers.warningsCount', { n: appeal.customerWarnings, max: appeal.customerWarningLimit }) }}</dd>
        </div>
      </dl>
    </section>

    <section v-if="appeal.decision" class="section">
      <h3><AppIcon name="check" :size="18" />{{ t('disputes.decisionTitle') }}</h3>
      <p class="result">{{ t(`disputes.noShow.result.${appeal.decision.result}`) }}</p>
      <blockquote class="quote" dir="auto">{{ appeal.decision.reason }}</blockquote>
      <p class="hint">{{ t('disputes.decidedBy', { name: appeal.decision.by, date: dateTime(appeal.decision.at) }) }}</p>
    </section>

    <div v-if="isOpen" class="action-bar">
      <button type="button" class="btn" @click="dialog = 'upheld'">{{ t('disputes.noShow.keep') }}</button>
      <button type="button" class="btn btn-primary" @click="dialog = 'overturned'">{{ t('disputes.noShow.remove') }}</button>
    </div>

    <ConfirmDialog
      :open="dialog !== null"
      :title="dialog === 'overturned' ? t('disputes.noShow.removeTitle', { amount: money(appeal.charge.amount) }) : t('disputes.noShow.keepTitle', { amount: money(appeal.charge.amount) })"
      :message="dialog === 'overturned' ? t('disputes.noShow.removeBody', { name: appeal.customerName }) : t('disputes.noShow.keepBody', { name: appeal.customerName })"
      :confirm-label="dialog === 'overturned' ? t('disputes.noShow.remove') : t('disputes.noShow.keep')"
      :require-reason="true"
      :reason-label="t('disputes.reasonLabel')"
      :reason-hint="t('disputes.reasonHint')"
      :busy="busy"
      @close="dialog = null"
      @confirm="confirm"
    >
      <p v-if="dialog === 'overturned' && appeal.charge.status === 'paid'" class="note">
        <AppIcon name="cash" :size="18" />
        {{ t('disputes.noShow.refundNote', { amount: money(appeal.charge.amount) }) }}
      </p>
    </ConfirmDialog>
  </article>
</template>

<style scoped>
.who {
  margin: 0;
  font-weight: 600;
}
.quote {
  margin: 0;
  padding: 12px 16px;
  border-inline-start: 3px solid var(--border-strong);
  background: var(--page);
}
.hint,
.legend {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.result {
  margin: 0;
  font-weight: 600;
}
.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0;
}
.steps li {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 12px;
  padding-block: 8px;
}
/* The line joining the dots */
.steps li:not(:last-child)::before {
  content: '';
  position: absolute;
  inset-inline-start: 13px;
  top: 36px;
  bottom: -8px;
  width: 2px;
  background: var(--border);
}
.dot {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--page);
  border: 1px solid var(--border);
  color: var(--text-muted);
}
.ok .dot {
  background: var(--success-bg);
  border-color: transparent;
  color: var(--success);
}
.bad .dot {
  background: var(--danger-bg);
  border-color: transparent;
  color: var(--danger);
}
.text {
  display: grid;
  gap: 2px;
  padding-top: 3px;
}
.step-title {
  font-weight: 600;
}
.step-detail {
  font-size: 14px;
  color: var(--text-muted);
}
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.legend .ok {
  color: var(--success);
}
.legend .bad {
  color: var(--danger);
}
</style>
