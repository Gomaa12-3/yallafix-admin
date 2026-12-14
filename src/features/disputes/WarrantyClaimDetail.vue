<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { decideWarranty } from '@/api/disputes'
import type { WarrantyClaim } from '@/api/types'
import { ApiError } from '@/api/http'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import { localDateInput } from '@/utils/dates'
import StatusPill from '@/components/ui/StatusPill.vue'
import PhotoTile from '@/components/ui/PhotoTile.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// Warranty refusal (OI-16): the customer asked for a free repair under warranty and the provider refused.
// The admin compares the warranty terms, the customer's photos and the original job, then decides:
// the provider must repair by a date, or the refusal is fair (not covered).
const props = defineProps<{ claim: WarrantyClaim }>()
const emit = defineEmits<{ decided: [] }>()
const { t } = useI18n()
const toast = useToastStore()
const { date, dateTime, timeAgo, number } = useFormat()

const c = computed(() => props.claim)
const dayOfWarranty = computed(() => Math.max(1, Math.ceil((new Date(c.value.claimedAt).getTime() - new Date(c.value.completedAt).getTime()) / 86_400_000)))
const withinWarranty = computed(() => c.value.claimedAt <= c.value.warranty.endsAt)
const isOpen = computed(() => c.value.status === 'open')
const tone = computed(() => (c.value.status === 'open' ? 'warning' : c.value.status === 'repairOrdered' ? 'info' : 'neutral'))

const dialog = ref<'repairOrdered' | 'refusalAccepted' | null>(null)
const busy = ref(false)
const today = localDateInput()
const form = reactive({ repairBy: localDateInput(3), error: '' })
function open(kind: 'repairOrdered' | 'refusalAccepted') {
  form.repairBy = localDateInput(3)
  form.error = ''
  dialog.value = kind
}

async function confirm(reason: string) {
  if (!dialog.value) return
  if (dialog.value === 'repairOrdered' && (!form.repairBy || form.repairBy < today)) {
    form.error = t('disputes.warranty.dateInvalid')
    return
  }
  busy.value = true
  try {
    await decideWarranty(c.value.id, dialog.value === 'repairOrdered' ? { result: 'repairOrdered', reason, repairBy: form.repairBy } : { result: 'refusalAccepted', reason })
    toast.show(dialog.value === 'repairOrdered' ? t('disputes.warranty.orderedToast', { name: c.value.providerName, date: date(`${form.repairBy}T12:00:00`) }) : t('disputes.warranty.acceptedToast'))
    dialog.value = null
    emit('decided')
  } catch (error) {
    if (error instanceof ApiError && error.code === 'already_decided') {
      dialog.value = null
      toast.show(t('disputes.alreadyDecided'), 'error')
      emit('decided')
    } else if (error instanceof ApiError && error.code === 'invalid_date') {
      form.error = t('disputes.warranty.dateInvalid')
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
        <h2>{{ t('disputes.warranty.title') }} · <span class="num">{{ c.requestRef }}</span></h2>
        <p class="meta">
          {{ c.category }} · {{ t('disputes.claimed', { time: timeAgo(c.claimedAt) }) }} ·
          <RouterLink :to="{ name: 'requestDetail', params: { id: c.requestId } }">{{ t('common.openRequest') }}</RouterLink>
        </p>
      </div>
      <StatusPill :tone="tone" :label="t(`status.${c.status}`)" />
    </header>

    <section class="section">
      <h3><AppIcon name="shield" :size="18" />{{ t('disputes.warranty.warrantyTitle') }}</h3>
      <dl class="kv">
        <div>
          <dt>{{ t('disputes.warranty.period') }}</dt>
          <dd>{{ t('disputes.warranty.periodValue', { n: number(c.warranty.days), date: date(c.warranty.endsAt) }) }}</dd>
        </div>
        <div>
          <dt>{{ t('disputes.warranty.claimedOn') }}</dt>
          <dd :class="withinWarranty ? 'ok' : 'bad'">{{ withinWarranty ? t('disputes.warranty.dayOf', { n: number(dayOfWarranty), total: number(c.warranty.days) }) : t('disputes.warranty.afterEnd') }}</dd>
        </div>
      </dl>
      <p class="label">{{ t('disputes.warranty.covers') }}</p>
      <blockquote class="quote" dir="auto">{{ c.warranty.terms }}</blockquote>
    </section>

    <section class="section">
      <h3><AppIcon name="message" :size="18" />{{ t('disputes.customerSays') }}</h3>
      <p class="who">
        <RouterLink :to="{ name: 'customerDetail', params: { id: c.customerId } }">{{ c.customerName }}</RouterLink>
      </p>
      <blockquote class="quote" dir="auto">{{ c.problem }}</blockquote>
      <div v-if="c.photos.length" class="photos">
        <PhotoTile v-for="(src, index) in c.photos" :key="src" :src="src" :alt="t('disputes.warranty.problemPhoto', { n: index + 1 })" />
      </div>
    </section>

    <section class="section">
      <h3><AppIcon name="users" :size="18" />{{ t('disputes.warranty.providerSays') }}</h3>
      <p class="who">
        <RouterLink :to="{ name: 'providerDetail', params: { id: c.providerId } }">{{ c.providerName }}</RouterLink>
        <span class="record tnum">
          · {{ t('providers.warnings') }}: {{ t('providers.warningsCount', { n: c.providerRecord.warnings, max: c.providerRecord.warningLimit }) }} ·
          {{ t('disputes.warranty.earlierRefusals', { n: c.providerRecord.earlierRefusals }) }}
        </span>
      </p>
      <blockquote class="quote" dir="auto">{{ c.providerRefusal.reason }}</blockquote>
      <p class="hint">{{ dateTime(c.providerRefusal.at) }}</p>
    </section>

    <section class="section">
      <h3><AppIcon name="camera" :size="18" />{{ t('disputes.warranty.originalJob', { date: date(c.completedAt) }) }}</h3>
      <div class="photos">
        <PhotoTile v-for="(src, index) in c.workPhotos.before" :key="src" :src="src" :alt="t('requests.photoAlt', { kind: t('requests.before'), n: index + 1 })" />
        <PhotoTile v-for="(src, index) in c.workPhotos.after" :key="src" :src="src" :alt="t('requests.photoAlt', { kind: t('requests.after'), n: index + 1 })" />
      </div>
    </section>

    <section v-if="c.decision" class="section">
      <h3><AppIcon name="check" :size="18" />{{ t('disputes.decisionTitle') }}</h3>
      <p class="result">
        {{ c.decision.result === 'repairOrdered' ? t('disputes.warranty.result.repairOrdered', { date: date(`${c.decision.repairBy}T12:00:00`) }) : t('disputes.warranty.result.refusalAccepted') }}
      </p>
      <blockquote class="quote" dir="auto">{{ c.decision.reason }}</blockquote>
      <p class="hint">{{ t('disputes.decidedBy', { name: c.decision.by, date: dateTime(c.decision.at) }) }}</p>
    </section>

    <div v-if="isOpen" class="action-bar">
      <button type="button" class="btn" @click="open('refusalAccepted')">{{ t('disputes.warranty.accept') }}</button>
      <button type="button" class="btn btn-primary" @click="open('repairOrdered')">{{ t('disputes.warranty.order') }}</button>
    </div>

    <ConfirmDialog
      :open="dialog !== null"
      :title="dialog === 'repairOrdered' ? t('disputes.warranty.orderTitle', { name: c.providerName }) : t('disputes.warranty.acceptTitle')"
      :message="dialog === 'repairOrdered' ? t('disputes.warranty.orderBody') : t('disputes.warranty.acceptBody', { name: c.customerName })"
      :confirm-label="dialog === 'repairOrdered' ? t('disputes.warranty.order') : t('disputes.warranty.accept')"
      :require-reason="true"
      :reason-label="t('disputes.reasonLabel')"
      :reason-hint="t('disputes.reasonHint')"
      :busy="busy"
      @close="dialog = null"
      @confirm="confirm"
    >
      <div v-if="dialog === 'repairOrdered'" class="field">
        <label for="repair-by">{{ t('disputes.warranty.repairBy') }}</label>
        <p id="repair-by-hint" class="field-hint">{{ t('disputes.warranty.repairByHint') }}</p>
        <input id="repair-by" v-model="form.repairBy" type="date" :min="today" :aria-invalid="!!form.error" :aria-describedby="form.error ? 'repair-by-error' : 'repair-by-hint'" />
        <p v-if="form.error" id="repair-by-error" class="field-error">{{ form.error }}</p>
      </div>
      <p v-if="dialog === 'repairOrdered' && c.providerRecord.warnings >= c.providerRecord.warningLimit - 1" class="note warning">
        <AppIcon name="alert" :size="18" />
        {{ t('disputes.warranty.nearLimit', { n: c.providerRecord.warnings, max: c.providerRecord.warningLimit }) }}
      </p>
    </ConfirmDialog>
  </article>
</template>

<style scoped>
.who {
  margin: 0;
  font-weight: 600;
}
.record {
  font-weight: 400;
  font-size: 14px;
  color: var(--text-muted);
}
.quote {
  margin: 0;
  padding: 12px 16px;
  border-inline-start: 3px solid var(--border-strong);
  background: var(--page);
}
.hint,
.label {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.result {
  margin: 0;
  font-weight: 600;
}
.ok {
  color: var(--success);
  font-weight: 600;
}
.bad {
  color: var(--danger);
  font-weight: 600;
}
input[type='date'] {
  max-width: 220px;
}
</style>
