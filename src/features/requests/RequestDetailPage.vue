<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getRequest, markReviewed, recordProofOfWork } from '@/api/requests'
import { ApiError } from '@/api/http'
import type { RequestStatus } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import PhotoTile from '@/components/ui/PhotoTile.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import NoShowCard from './NoShowCard.vue'

// One request, read-only (UC-A16), with its chat (UC-A17) and the proof-of-work record (UC-A18)
const { t } = useI18n()
const route = useRoute()
const toast = useToastStore()
const { money, dateTime, date } = useFormat()

const id = computed(() => String(route.params.id))
const request = useAsync(() => getRequest(id.value))
watch(id, request.run, { immediate: true })
const r = computed(() => request.data.value)

const tone = (status: RequestStatus) =>
  status === 'completed' ? 'success' : status === 'cancelled' ? 'danger' : status === 'rejected' || status === 'expired' ? 'neutral' : status === 'pending' ? 'warning' : 'info'

const unconfirmed = computed(() => (r.value?.materials ?? []).some((m) => !m.whatsappConfirmed))

// ----- Proof of work -----
// A record can be made for a Completed job, or for a job the provider stopped In Progress (UC-A18 A4)
const stopped = computed(() => r.value?.stoppedWork ?? null)
const canRecordProof = computed(() => r.value?.status === 'completed' || !!stopped.value)
const photoKinds = computed(() => (stopped.value || r.value?.photos.stop.length ? (['before', 'stop'] as const) : (['before', 'after'] as const)))
const hasPhotos = computed(() => !!r.value && photoKinds.value.some((kind) => r.value!.photos[kind].length > 0))

const proof = reactive({ result: '' as '' | 'verified' | 'discrepancy', note: '', partialPayment: '0' })
const proofErrors = reactive({ result: '', note: '', partialPayment: '' })
const savingProof = ref(false)

// The amount is the admin's decision; the server checks it against stoppedWork.maxPartialPayment and pays it (UC-S07)
function partialAmount(): number | null {
  if (!stopped.value) return null
  const text = proof.partialPayment.trim()
  if (!/^\d+$/.test(text)) return NaN
  return Number(text)
}

async function saveProof() {
  proofErrors.result = proof.result ? '' : t('requests.proofExplain')
  proofErrors.note = proof.result === 'discrepancy' && proof.note.trim().length < 5 ? t('requests.proofNoteRequired') : ''
  const amount = partialAmount()
  proofErrors.partialPayment = ''
  if (stopped.value) {
    if (amount === null || Number.isNaN(amount)) proofErrors.partialPayment = t('requests.partialWhole')
    else if (amount > stopped.value.maxPartialPayment) proofErrors.partialPayment = t('requests.partialTooHigh', { max: money(stopped.value.maxPartialPayment) })
  }
  if (proofErrors.result || proofErrors.note || proofErrors.partialPayment || !r.value) return
  savingProof.value = true
  try {
    await recordProofOfWork(r.value.id, proof.result as 'verified' | 'discrepancy', proof.note.trim(), amount)
    toast.show(t('requests.proofSaved'))
    await request.run()
  } catch (error) {
    if (error instanceof ApiError && error.fieldErrors.partialPayment && stopped.value) proofErrors.partialPayment = t('requests.partialTooHigh', { max: money(stopped.value.maxPartialPayment) })
    else toast.show(t('common.actionFailed'), 'error')
  } finally {
    savingProof.value = false
  }
}

// ----- Mark as checked -----
const checkOpen = ref(false)
const finding = ref('')
const checking = ref(false)
async function confirmChecked() {
  if (!r.value) return
  checking.value = true
  try {
    await markReviewed(r.value.id, finding.value.trim())
    checkOpen.value = false
    finding.value = ''
    toast.show(t('requests.checkedDone'))
    await request.run()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    checking.value = false
  }
}
</script>

<template>
  <div class="page">
    <RouterLink :to="{ name: 'requests' }" class="back">
      <AppIcon name="chevron" :size="16" class="back-icon" />
      {{ t('requests.back') }}
    </RouterLink>

    <div v-if="request.error.value && !r" class="card">
      <StateMessage v-if="request.errorStatus.value === 404" kind="error" :title="t('requests.notFound')" />
      <StateMessage v-else kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="request.run()" />
    </div>

    <div v-else-if="!r" class="card loading" aria-busy="true">
      <div class="skeleton" style="height: 28px; width: 30%" />
      <div class="skeleton" style="height: 120px" />
      <div class="skeleton" style="height: 200px" />
    </div>

    <template v-else>
      <header class="card head">
        <div>
          <h1>
            <span class="num">{{ r.ref }}</span> · {{ r.category }}
          </h1>
          <p class="meta">{{ dateTime(r.createdAt) }}</p>
          <p v-if="r.endReason" class="meta reason">
            {{ t('requests.endedBecause') }} <strong>{{ t(`requests.endReasons.${r.endReason}`) }}</strong>
          </p>
        </div>
        <div class="head-side">
          <StatusPill v-if="r.reviewed" tone="success" :label="t('requests.checked')" />
          <StatusPill :tone="tone(r.status)" :label="t(`status.${r.status}`)" />
          <button v-if="!r.reviewed" type="button" class="btn" @click="checkOpen = true">
            <AppIcon name="check" :size="18" />
            {{ t('requests.markChecked') }}
          </button>
        </div>
      </header>

      <NoShowCard v-if="r.noShow" :record="r.noShow" :provider-name="r.providerName" :customer-name="r.customerName" />

      <p class="note">
        <AppIcon name="lock" :size="18" />
        {{ t('requests.readOnly') }}
      </p>

      <div class="cols">
        <div class="col">
          <section class="card">
            <div class="section">
              <h3><AppIcon name="users" :size="18" />{{ t('requests.people') }}</h3>
              <dl class="kv">
                <div>
                  <dt>{{ t('requests.customer') }}</dt>
                  <dd>{{ r.customerName }}</dd>
                </div>
                <div>
                  <dt>{{ t('requests.provider') }}</dt>
                  <dd>
                    <RouterLink :to="{ name: 'providerDetail', params: { id: r.providerId } }">{{ r.providerName }}</RouterLink>
                  </dd>
                </div>
                <div>
                  <dt>{{ t('requests.area') }}</dt>
                  <dd>{{ r.area }}</dd>
                </div>
                <div>
                  <dt>{{ t('requests.scheduled') }}</dt>
                  <dd>{{ dateTime(r.scheduledFor) }}</dd>
                </div>
              </dl>
            </div>

            <div class="section">
              <h3><AppIcon name="cash" :size="18" />{{ t('requests.payments') }}</h3>
              <dl class="kv">
                <div>
                  <dt>{{ t('requests.deposit') }}</dt>
                  <dd>{{ money(r.payments.deposit) }} <span class="muted">({{ t(`requests.depositStatus.${r.payments.depositStatus}`) }})</span></dd>
                </div>
                <div>
                  <dt>{{ t('requests.finalFee') }}</dt>
                  <dd>{{ r.payments.finalFee !== null ? money(r.payments.finalFee) : t('common.notYet') }}</dd>
                </div>
                <div>
                  <dt>{{ t('requests.commission') }}</dt>
                  <dd>{{ r.payments.commission !== null ? money(r.payments.commission) : t('common.notYet') }}</dd>
                </div>
                <div v-if="r.payments.cancellationCharge !== null">
                  <dt>{{ t('requests.cancellationCharge') }}</dt>
                  <dd>{{ money(r.payments.cancellationCharge) }}</dd>
                </div>
                <div v-if="r.warrantyDays !== null">
                  <dt>{{ t('requests.warranty') }}</dt>
                  <dd>{{ t('requests.warrantyDays', { n: r.warrantyDays }) }}</dd>
                </div>
              </dl>
            </div>

            <div class="section">
              <h3><AppIcon name="tool" :size="18" />{{ t('requests.materials') }}</h3>
              <p v-if="unconfirmed" class="note danger">
                <AppIcon name="alert" :size="18" />
                {{ t('requests.unconfirmedWarning') }}
              </p>
              <p v-if="r.materials.length === 0" class="muted plain">{{ t('requests.noMaterials') }}</p>
              <ul v-else class="materials">
                <li v-for="item in r.materials" :key="item.name">
                  <span>{{ item.name }}</span>
                  <span class="mat-side">
                    {{ money(item.price) }}
                    <StatusPill :tone="item.whatsappConfirmed ? 'success' : 'danger'" :label="item.whatsappConfirmed ? t('requests.confirmed') : t('requests.notConfirmed')" />
                  </span>
                </li>
              </ul>
            </div>

            <div class="section">
              <h3><AppIcon name="photo" :size="18" />{{ t('requests.photos') }}</h3>
              <p v-if="!hasPhotos" class="muted plain">{{ t('requests.noPhotos') }}</p>
              <template v-else>
                <div v-for="kind in photoKinds" :key="kind" class="photo-group">
                  <p class="group-label">{{ t(`requests.${kind}`) }}</p>
                  <div v-if="r.photos[kind].length" class="photos">
                    <PhotoTile v-for="(src, index) in r.photos[kind]" :key="src" :src="src" :alt="t('requests.photoAlt', { kind: t(`requests.${kind}`), n: index + 1 })" />
                  </div>
                  <p v-else class="muted plain">{{ t('requests.noPhotos') }}</p>
                </div>
              </template>
            </div>
          </section>

          <section class="card proof">
            <div class="section">
              <h3><AppIcon name="shield" :size="18" />{{ t('requests.proof') }}</h3>
              <template v-if="r.proofOfWork">
                <p class="note" :class="r.proofOfWork.result === 'verified' ? 'success' : 'danger'">
                  <AppIcon :name="r.proofOfWork.result === 'verified' ? 'check' : 'alert'" :size="18" />
                  <span>
                    <strong>{{ r.proofOfWork.result === 'verified' ? t('requests.proofVerified') : t('requests.proofDiscrepancy') }}</strong>
                    <template v-if="r.proofOfWork.note"> — {{ r.proofOfWork.note }}</template>
                  </span>
                </p>
                <p v-if="r.proofOfWork.partialPayment !== null" class="plain">
                  {{ t('requests.partialDecided') }} <strong class="num">{{ money(r.proofOfWork.partialPayment) }}</strong>
                </p>
                <p class="muted plain small">
                  <AppIcon name="lock" :size="14" />
                  {{ t('requests.proofRecorded', { name: r.proofOfWork.recordedBy, date: date(r.proofOfWork.recordedAt) }) }}
                </p>
              </template>
              <p v-else-if="!canRecordProof" class="muted plain">{{ t('requests.proofNotYet') }}</p>
              <form v-else class="proof-form" novalidate @submit.prevent="saveProof">
                <p v-if="stopped" class="note warning">
                  <AppIcon name="alert" :size="18" />
                  {{ t('requests.stoppedExplain') }}
                </p>
                <p class="muted plain">{{ stopped ? t('requests.proofExplainStopped') : t('requests.proofExplain') }}</p>
                <fieldset class="choices" :aria-invalid="!!proofErrors.result">
                  <legend class="sr-only">{{ t('requests.proof') }}</legend>
                  <label class="choice">
                    <input v-model="proof.result" type="radio" value="verified" name="proof" />
                    <span>
                      {{ t('requests.proofVerified') }}
                      <small>{{ t('requests.proofVerifiedHint') }}</small>
                    </span>
                  </label>
                  <label class="choice">
                    <input v-model="proof.result" type="radio" value="discrepancy" name="proof" />
                    <span>
                      {{ t('requests.proofDiscrepancy') }}
                      <small>{{ t('requests.proofDiscrepancyHint') }}</small>
                    </span>
                  </label>
                </fieldset>
                <div v-if="stopped" class="field">
                  <label for="partial-pay">{{ t('requests.partialLabel') }}</label>
                  <div class="money-input">
                    <input
                      id="partial-pay"
                      v-model="proof.partialPayment"
                      inputmode="numeric"
                      autocomplete="off"
                      :aria-invalid="!!proofErrors.partialPayment"
                      :aria-describedby="proofErrors.partialPayment ? 'partial-pay-error partial-pay-hint' : 'partial-pay-hint'"
                    />
                  </div>
                  <p id="partial-pay-hint" class="hint">{{ t('requests.partialHint', { max: money(stopped.maxPartialPayment) }) }}</p>
                  <p v-if="proofErrors.partialPayment" id="partial-pay-error" class="field-error">{{ proofErrors.partialPayment }}</p>
                </div>
                <div class="field">
                  <label for="proof-note">{{ t('requests.proofNote') }}</label>
                  <textarea id="proof-note" v-model="proof.note" rows="3" :aria-invalid="!!proofErrors.note" :aria-describedby="proofErrors.note ? 'proof-note-error' : undefined" />
                  <p v-if="proofErrors.note" id="proof-note-error" class="field-error">{{ proofErrors.note }}</p>
                </div>
                <button type="submit" class="btn btn-primary" :disabled="savingProof || !proof.result" :aria-busy="savingProof">
                  {{ savingProof ? t('common.saving') : t('requests.proofSave') }}
                </button>
              </form>
            </div>
          </section>
        </div>

        <div class="col">
          <section class="card">
            <div class="section">
              <h3><AppIcon name="clock" :size="18" />{{ t('requests.timeline') }}</h3>
              <ol class="timeline">
                <li v-for="entry in r.timeline" :key="entry.at + entry.text">
                  <time :datetime="entry.at">{{ dateTime(entry.at) }} · {{ entry.by }}</time>
                  {{ entry.text }}
                </li>
              </ol>
            </div>
          </section>

          <section class="card">
            <div class="section">
              <h3><AppIcon name="message" :size="18" />{{ t('requests.chat') }}</h3>
              <p class="muted plain small">
                <AppIcon name="lock" :size="14" />
                {{ t('requests.chatReadOnly') }}
              </p>
              <p v-if="r.chat.length === 0" class="muted plain">{{ t('requests.noChat') }}</p>
              <ol v-else class="chat">
                <li v-for="message in r.chat" :key="message.at + message.text" class="bubble" :class="message.from">
                  <span class="who">{{ message.from === 'customer' ? r.customerName : message.from === 'provider' ? r.providerName : t('requests.system') }}</span>
                  <span class="text" dir="auto">{{ message.text }}</span>
                  <time :datetime="message.at">{{ dateTime(message.at) }}</time>
                </li>
              </ol>
            </div>
          </section>
        </div>
      </div>
    </template>

    <AppDialog :open="checkOpen" :title="t('requests.checkedTitle', { ref: r?.ref.replace('#', '') ?? '' })" @close="checkOpen = false">
      <p class="muted plain">{{ t('requests.checkedBody') }}</p>
      <div class="field">
        <label for="finding">{{ t('requests.findingLabel') }}</label>
        <textarea id="finding" v-model="finding" rows="3" />
      </div>
      <template #footer>
        <button type="button" class="btn" @click="checkOpen = false">{{ t('common.cancel') }}</button>
        <button type="button" class="btn btn-primary" :disabled="checking" @click="confirmChecked">
          {{ checking ? t('common.saving') : t('requests.markChecked') }}
        </button>
      </template>
    </AppDialog>
  </div>
</template>

<style scoped>
.back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-self: start;
  min-height: 40px;
  font-weight: 600;
  text-decoration: none;
}
.back-icon {
  transform: scaleX(-1);
}
[dir='rtl'] .back-icon {
  transform: none;
}
.loading {
  display: grid;
  gap: 16px;
  padding: 20px;
}
.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 20px;
}
h1 {
  font-size: 24px;
  font-weight: 650;
}
.meta {
  margin: 4px 0 0;
  color: var(--text-muted);
}
.meta.reason strong {
  color: var(--text);
}
.money-input {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 220px;
}
.hint {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.head-side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.cols {
  display: grid;
  gap: 16px;
  align-items: start;
}
.col {
  display: grid;
  gap: 16px;
  min-width: 0;
}
@media (min-width: 1100px) {
  .cols {
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  }
}
.muted {
  color: var(--text-muted);
}
.plain {
  margin: 0;
}
.small {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.materials {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.materials li {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.mat-side {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}
.photo-group {
  display: grid;
  gap: 6px;
}
.group-label {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
}
.proof-form {
  display: grid;
  gap: 12px;
}
.proof-form .btn {
  justify-self: start;
}
.choices {
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.chat {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}
.bubble {
  display: grid;
  gap: 2px;
  max-width: 85%;
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--surface-muted);
  font-size: 14px;
}
.bubble.provider {
  justify-self: end;
  background: var(--select-soft);
}
.bubble.system {
  justify-self: center;
  max-width: 100%;
  background: transparent;
  border: 1px dashed var(--border-strong);
  text-align: center;
}
.bubble .who {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
}
.bubble time {
  font-size: 11px;
  color: var(--text-faint);
}
</style>
