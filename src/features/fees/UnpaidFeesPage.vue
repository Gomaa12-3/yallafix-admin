<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { decideUnpaidFee, listUnpaidFees, type FeeDecision } from '@/api/fees'
import type { UnpaidFeeCase } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SplitView from '@/components/ui/SplitView.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// Unpaid final fees (UC-A24): close as Paid, Rejected or Covered.
// The cover amount comes from the server (PRM-19 of the category); nothing is calculated here.
type Show = 'open' | 'closed'
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const { money, timeAgo, dateTime } = useFormat()

const fees = useAsync(listUnpaidFees)
onMounted(fees.run)

const show = ref<Show>('open')
const selectedId = computed(() => (typeof route.query.id === 'string' ? route.query.id : null))
function select(id: string | null) {
  router.replace({ query: { id: id ?? undefined } })
}
watch(show, () => select(null))

const all = computed(() => fees.data.value ?? [])
const visible = computed(() => all.value.filter((c) => (show.value === 'open') === (c.status === 'open')))
const selected = computed(() => all.value.find((c) => c.id === selectedId.value) ?? null)
const tabs = computed(() => [
  { value: 'open' as const, label: t('common.open'), count: fees.data.value ? all.value.filter((c) => c.status === 'open').length : undefined },
  { value: 'closed' as const, label: t('common.closed') },
])
const tone = (status: UnpaidFeeCase['status']) => (status === 'open' ? 'warning' : status === 'covered' ? 'info' : status === 'paid' ? 'success' : 'neutral')

const dialog = ref<FeeDecision | null>(null)
const busy = ref(false)
const reachesLimit = computed(() => !!selected.value && selected.value.customerWarnings + 1 >= selected.value.customerWarningLimit)

async function confirm(reason: string) {
  const item = selected.value
  const decision = dialog.value
  if (!item || !decision) return
  busy.value = true
  try {
    await decideUnpaidFee(item.id, decision, reason)
    dialog.value = null
    toast.show(t('fees.done'))
    await fees.run()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <PageHeader :title="t('fees.title')" :subtitle="t('fees.subtitle')" />
    <TabBar v-model="show" :tabs="tabs" :label="t('fees.tabsLabel')" />

    <div v-if="fees.error.value && !fees.data.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="fees.run()" />
    </div>

    <SplitView v-else :has-selection="!!selected" :list-label="t('fees.title')" @back="select(null)">
      <template #list>
        <LoadingRows v-if="!fees.data.value" :rows="3" />
        <StateMessage v-else-if="visible.length === 0" kind="empty" :title="t('fees.emptyTitle')" :body="t('fees.emptyBody')" />
        <ul v-else class="list-items">
          <li v-for="(item, index) in visible" :key="item.id" class="rise" :style="{ '--i': index }">
            <button type="button" class="list-item" :class="{ selected: item.id === selectedId }" :aria-current="item.id === selectedId ? 'true' : undefined" @click="select(item.id)">
              <span class="avatar" aria-hidden="true"><AppIcon name="cash" :size="18" /></span>
              <span class="main">
                <span class="title">{{ money(item.amount) }} · {{ item.category }}</span>
                <span class="meta">{{ item.customerName }} · <span class="num">{{ item.requestRef }}</span></span>
              </span>
              <span class="side">
                <StatusPill :tone="tone(item.status)" :label="t(`status.${item.status}`)" />
                {{ timeAgo(item.reportedAt) }}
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
              <h2>{{ money(selected.amount) }}</h2>
              <p class="meta">
                <RouterLink :to="{ name: 'requestDetail', params: { id: selected.requestId } }" class="num">{{ selected.requestRef }}</RouterLink>
                · {{ selected.category }} · {{ dateTime(selected.reportedAt) }}
              </p>
            </div>
            <StatusPill :tone="tone(selected.status)" :label="t(`status.${selected.status}`)" />
          </header>

          <section class="section">
            <h3><AppIcon name="check" :size="18" />{{ t('fees.paymentCheck') }}</h3>
            <dl class="kv">
              <div>
                <dt>{{ t('fees.deposit') }}</dt>
                <dd>{{ t(`fees.paymentStates.${selected.payments.deposit}`) }}</dd>
              </div>
              <div>
                <dt>{{ t('fees.finalFee') }}</dt>
                <dd :class="{ bad: selected.payments.finalFee === 'unpaid' }">{{ t(`fees.paymentStates.${selected.payments.finalFee}`) }}</dd>
              </div>
              <div>
                <dt>{{ t('fees.cover') }}</dt>
                <dd>{{ t('fees.coverValue', { amount: money(selected.coverAmount), percent: selected.coverPercent }) }}</dd>
              </div>
            </dl>
          </section>

          <section class="section">
            <h3><AppIcon name="users" :size="18" />{{ t('requests.people') }}</h3>
            <dl class="kv">
              <div>
                <dt>{{ t('requests.customer') }}</dt>
                <dd>{{ selected.customerName }}</dd>
              </div>
              <div>
                <dt>{{ t('fees.customerWarnings') }}</dt>
                <dd class="tnum">{{ t('providers.warningsCount', { n: selected.customerWarnings, max: selected.customerWarningLimit }) }}</dd>
              </div>
              <div>
                <dt>{{ t('requests.provider') }}</dt>
                <dd>{{ selected.providerName }}</dd>
              </div>
            </dl>
          </section>

          <section class="section">
            <h3><AppIcon name="message" :size="18" />{{ t('fees.providerNote') }}</h3>
            <blockquote class="quote" dir="auto">{{ selected.providerNote }}</blockquote>
          </section>

          <section v-if="selected.resolution" class="section">
            <h3><AppIcon name="check" :size="18" />{{ t('reports.resolution') }}</h3>
            <p class="plain" dir="auto">{{ selected.resolution.note }}</p>
            <p class="plain muted">{{ t('common.decidedOn', { date: dateTime(selected.resolution.at) }) }}</p>
          </section>

          <div v-if="selected.status === 'open'" class="action-bar">
            <button type="button" class="btn" @click="dialog = 'rejected'">{{ t('fees.reject') }}</button>
            <button type="button" class="btn" @click="dialog = 'paid'">{{ t('fees.markPaid') }}</button>
            <button type="button" class="btn btn-primary" @click="dialog = 'covered'">{{ t('fees.approveCover') }}</button>
          </div>
        </article>
      </template>
    </SplitView>

    <ConfirmDialog
      v-if="selected"
      :open="dialog !== null"
      :title="dialog === 'covered' ? t('fees.coverTitle', { amount: money(selected.coverAmount) }) : dialog === 'paid' ? t('fees.paidTitle') : t('fees.rejectTitle')"
      :message="dialog === 'covered' ? t('fees.coverBody') : dialog === 'paid' ? t('fees.paidBody') : t('fees.rejectBody')"
      :confirm-label="dialog === 'covered' ? t('fees.approveCover') : dialog === 'paid' ? t('fees.markPaid') : t('fees.reject')"
      :tone="dialog === 'rejected' ? 'danger' : 'primary'"
      :require-reason="true"
      :busy="busy"
      @close="dialog = null"
      @confirm="confirm"
    >
      <p v-if="dialog === 'covered' && reachesLimit" class="note warning">
        <AppIcon name="alert" :size="18" />
        {{ t('fees.coverLimit', { n: selected.customerWarnings + 1, max: selected.customerWarningLimit }) }}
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
.plain {
  margin: 0;
}
.muted {
  color: var(--text-muted);
  font-size: 13px;
}
.bad {
  color: var(--danger);
}
</style>
