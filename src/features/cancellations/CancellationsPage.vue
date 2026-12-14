<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { listCancellations, setCancellationCharge } from '@/api/cancellations'
import type { CancellationChargeStatus } from '@/api/types'
import { ApiError } from '@/api/http'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useAutoSelect } from '@/composables/useAutoSelect'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SplitView from '@/components/ui/SplitView.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import PhotoTile from '@/components/ui/PhotoTile.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// UC-A27: a customer cancelled while the work was In Progress.
// The admin reads both sides, then enters a fair charge for the work done so far plus materials.
// The admin types the amount; the server checks it and creates the invoice (the app never calculates it).
type Tab = 'waiting' | 'done'
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const { money, timeAgo, dateTime } = useFormat()

const cases = useAsync(listCancellations)
onMounted(cases.run)

const tab = ref<Tab>('waiting')
const selectedId = computed(() => (typeof route.query.id === 'string' ? route.query.id : null))
function select(id: string | null) {
  router.replace({ query: { id: id ?? undefined } })
}
watch(tab, () => select(null))

const all = computed(() => cases.data.value ?? [])
const isWaiting = (status: CancellationChargeStatus) => status === 'awaitingAdmin'
// Oldest first: the customer and provider have waited longest
const visible = computed(() =>
  all.value.filter((c) => (tab.value === 'waiting') === isWaiting(c.status)).sort((a, b) => (tab.value === 'waiting' ? a.cancelledAt.localeCompare(b.cancelledAt) : b.cancelledAt.localeCompare(a.cancelledAt))),
)
const selected = computed(() => all.value.find((c) => c.id === selectedId.value) ?? null)
useAutoSelect(computed(() => visible.value.map((c) => c.id)), selectedId, select)
const tabs = computed(() => [
  { value: 'waiting' as const, label: t('cancellations.tabWaiting'), count: cases.data.value ? all.value.filter((c) => isWaiting(c.status)).length : undefined },
  { value: 'done' as const, label: t('cancellations.tabDone') },
])
const tone = (status: CancellationChargeStatus) => (status === 'awaitingAdmin' ? 'warning' : status === 'paid' ? 'success' : status === 'unpaid' ? 'danger' : 'info')

// ----- Charge form -----
const form = reactive({ amount: '' as number | '', note: '' })
const errors = reactive({ amount: '', note: '' })
watch(selectedId, () => {
  form.amount = ''
  form.note = ''
  errors.amount = ''
  errors.note = ''
})

function validate() {
  const amount = form.amount
  errors.amount = amount === '' || !Number.isInteger(amount) || amount < 0 ? t('cancellations.amountInvalid') : ''
  errors.note = form.note.trim().length < 5 ? t('cancellations.noteRequired') : ''
  return !errors.amount && !errors.note
}

const confirmOpen = ref(false)
const busy = ref(false)
function review() {
  if (validate()) confirmOpen.value = true
}

const amountValue = computed(() => (form.amount === '' ? 0 : form.amount))
const nextWarning = computed(() => (selected.value ? selected.value.customerWarnings + 1 : 0))
const reachesLimit = computed(() => !!selected.value && nextWarning.value >= selected.value.customerWarningLimit)

async function send() {
  const item = selected.value
  if (!item) return
  busy.value = true
  try {
    await setCancellationCharge(item.id, amountValue.value, form.note.trim())
    confirmOpen.value = false
    toast.show(amountValue.value > 0 ? t('cancellations.sent', { name: item.customerName }) : t('cancellations.closed'))
    await cases.run()
  } catch (error) {
    if (error instanceof ApiError && error.code === 'already_invoiced') {
      confirmOpen.value = false
      toast.show(t('cancellations.alreadyDone'), 'error')
      await cases.run()
    } else if (error instanceof ApiError && error.code === 'invalid_amount') {
      confirmOpen.value = false
      errors.amount = t('cancellations.amountInvalid')
    } else {
      toast.show(t('common.actionFailed'), 'error')
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <PageHeader :title="t('cancellations.title')" :subtitle="t('cancellations.subtitle')" />
    <TabBar v-model="tab" :tabs="tabs" :label="t('cancellations.tabsLabel')" />

    <div v-if="cases.error.value && !cases.data.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="cases.run()" />
    </div>

    <SplitView v-else :has-selection="!!selected" :list-label="t('cancellations.title')" @back="select(null)">
      <template #list>
        <LoadingRows v-if="!cases.data.value" :rows="3" />
        <StateMessage v-else-if="visible.length === 0" kind="empty" :title="t('cancellations.emptyTitle')" :body="t('cancellations.emptyBody')" />
        <ul v-else class="list-items">
          <li v-for="(item, index) in visible" :key="item.id" class="rise" :style="{ '--i': index }">
            <button type="button" class="list-item" :class="{ selected: item.id === selectedId }" :aria-current="item.id === selectedId ? 'true' : undefined" @click="select(item.id)">
              <span class="avatar" aria-hidden="true"><AppIcon name="receipt" :size="18" /></span>
              <span class="main">
                <span class="title">{{ item.category }} · <span class="num">{{ item.requestRef }}</span></span>
                <span class="meta">{{ item.customerName }} · {{ item.providerName }}</span>
              </span>
              <span class="side">
                <StatusPill :tone="tone(item.status)" :label="t(`status.${item.status}`)" />
                {{ timeAgo(item.cancelledAt) }}
              </span>
            </button>
          </li>
        </ul>
      </template>

      <template #detail>
        <p v-if="!selected" class="empty-detail">{{ t('common.selectPrompt') }}</p>
        <article v-else>
          <header class="detail-head">
            <div>
              <h2>{{ selected.category }} · <span class="num">{{ selected.requestRef }}</span></h2>
              <p class="meta">
                {{ t('cancellations.cancelled', { time: timeAgo(selected.cancelledAt) }) }} ·
                <RouterLink :to="{ name: 'requestDetail', params: { id: selected.requestId } }">{{ t('common.openRequest') }}</RouterLink>
              </p>
            </div>
            <StatusPill :tone="tone(selected.status)" :label="t(`status.${selected.status}`)" />
          </header>

          <section class="section">
            <h3><AppIcon name="message" :size="18" />{{ t('cancellations.customerSays') }}</h3>
            <p class="who">
              <RouterLink :to="{ name: 'customerDetail', params: { id: selected.customerId } }">{{ selected.customerName }}</RouterLink>
            </p>
            <blockquote class="quote" dir="auto">{{ selected.customerReason }}</blockquote>
          </section>

          <section class="section">
            <h3><AppIcon name="users" :size="18" />{{ t('cancellations.providerSays') }}</h3>
            <p class="who">
              <RouterLink :to="{ name: 'providerDetail', params: { id: selected.providerId } }">{{ selected.providerName }}</RouterLink>
            </p>
            <blockquote v-if="selected.providerStatement" class="quote" dir="auto">{{ selected.providerStatement }}</blockquote>
            <p v-else class="note warning">
              <AppIcon name="alert" :size="18" />
              {{ t('cancellations.noStatement') }}
            </p>
          </section>

          <section class="section">
            <h3><AppIcon name="tool" :size="18" />{{ t('cancellations.workDone') }}</h3>
            <dl class="kv">
              <div>
                <dt>{{ t('cancellations.workStarted') }}</dt>
                <dd>{{ dateTime(selected.workStartedAt) }}</dd>
              </div>
              <div>
                <dt>{{ t('cancellations.priceRange') }}</dt>
                <dd>{{ t('applications.range', { from: money(selected.priceRange.from), to: money(selected.priceRange.to) }) }}</dd>
              </div>
              <div>
                <dt>{{ t('cancellations.deposit') }}</dt>
                <dd>{{ t('cancellations.depositKept', { amount: money(selected.depositKept) }) }}</dd>
              </div>
              <div>
                <dt>{{ t('cancellations.customerWarnings') }}</dt>
                <dd class="tnum">{{ t('providers.warningsCount', { n: selected.customerWarnings, max: selected.customerWarningLimit }) }}</dd>
              </div>
            </dl>
            <p class="hint">{{ t('cancellations.priceRangeHint') }}</p>
            <div v-if="selected.beforePhotos.length" class="photos">
              <PhotoTile v-for="(src, index) in selected.beforePhotos" :key="src" :src="src" :alt="t('requests.photoAlt', { kind: t('requests.before'), n: index + 1 })" />
            </div>
          </section>

          <section class="section">
            <h3><AppIcon name="cash" :size="18" />{{ t('cancellations.materials') }}</h3>
            <p v-if="selected.materialsUsed.length === 0" class="hint">{{ t('requests.noMaterials') }}</p>
            <ul v-else class="materials">
              <li v-for="m in selected.materialsUsed" :key="m.name">
                <span dir="auto">{{ m.name }}</span>
                <span class="mat-side">
                  {{ money(m.price) }}
                  <StatusPill :tone="m.whatsappConfirmed ? 'success' : 'danger'" :label="m.whatsappConfirmed ? t('requests.confirmed') : t('requests.notConfirmed')" />
                </span>
              </li>
            </ul>
          </section>

          <section v-if="selected.charge" class="section">
            <h3><AppIcon name="receipt" :size="18" />{{ t('cancellations.invoice') }}</h3>
            <p class="amount num">{{ money(selected.charge.amount) }}</p>
            <p class="plain" dir="auto">{{ selected.charge.note }}</p>
            <p class="hint">{{ t('cancellations.invoicedBy', { name: selected.charge.by, date: dateTime(selected.charge.invoicedAt) }) }}</p>
          </section>

          <form v-else class="section charge-form" novalidate @submit.prevent="review">
            <h3><AppIcon name="receipt" :size="18" />{{ t('cancellations.setCharge') }}</h3>
            <div class="field amount-field">
              <label for="charge-amount">{{ t('cancellations.amountLabel') }}</label>
              <p id="charge-amount-hint" class="field-hint">{{ t('cancellations.amountHint') }}</p>
              <input
                id="charge-amount"
                v-model.number="form.amount"
                type="number"
                inputmode="numeric"
                min="0"
                step="1"
                :aria-invalid="!!errors.amount"
                :aria-describedby="errors.amount ? 'charge-amount-error' : 'charge-amount-hint'"
              />
              <p v-if="errors.amount" id="charge-amount-error" class="field-error">{{ errors.amount }}</p>
            </div>
            <div class="field">
              <label for="charge-note">{{ t('cancellations.noteLabel') }}</label>
              <p id="charge-note-hint" class="field-hint">{{ t('cancellations.noteHint') }}</p>
              <textarea id="charge-note" v-model="form.note" rows="3" :aria-invalid="!!errors.note" :aria-describedby="errors.note ? 'charge-note-error' : 'charge-note-hint'" />
              <p v-if="errors.note" id="charge-note-error" class="field-error">{{ errors.note }}</p>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary">{{ t('cancellations.reviewCharge') }}</button>
            </div>
          </form>
        </article>
      </template>
    </SplitView>

    <ConfirmDialog
      v-if="selected"
      :open="confirmOpen"
      :title="amountValue > 0 ? t('cancellations.confirmTitle', { amount: money(amountValue) }) : t('cancellations.confirmZeroTitle')"
      :message="amountValue > 0 ? t('cancellations.confirmBody') : t('cancellations.confirmZeroBody')"
      :confirm-label="amountValue > 0 ? t('cancellations.send') : t('cancellations.closeNoCharge')"
      :busy="busy"
      @close="confirmOpen = false"
      @confirm="send"
    >
      <blockquote class="quote" dir="auto">{{ form.note }}</blockquote>
      <p class="note">
        <AppIcon name="cash" :size="18" />
        {{ t('cancellations.depositKept', { amount: money(selected.depositKept) }) }}
      </p>
      <p v-if="amountValue > 0" class="note" :class="{ warning: reachesLimit }">
        <AppIcon name="alert" :size="18" />
        {{ reachesLimit ? t('cancellations.limitNote', { n: nextWarning, max: selected.customerWarningLimit }) : t('cancellations.warningNote', { n: nextWarning, max: selected.customerWarningLimit }) }}
      </p>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.quote {
  margin: 0;
  padding: 12px 16px;
  border-inline-start: 3px solid var(--border-strong);
  background: var(--page);
}
.who {
  margin: 0;
  font-weight: 600;
}
.hint {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.plain {
  margin: 0;
}
.amount {
  margin: 0;
  font-size: 28px;
  font-weight: 600;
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
.charge-form {
  background: var(--page);
}
.amount-field input {
  max-width: 200px;
  font-variant-numeric: tabular-nums;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
