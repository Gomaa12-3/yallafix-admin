<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { listMoneyProblems, retryPayout, retryRefund } from '@/api/payouts'
import { ApiError } from '@/api/http'
import type { MoneyProblem } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import { useNavCountsStore } from '@/stores/navCounts'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// Money that could not go out (UC-S07 A2 payouts, UC-S06 A2 refunds).
// Retry asks the server for a new attempt; amounts are never changed here.
type Show = 'action' | 'done'
const { t } = useI18n()
const toast = useToastStore()
const navCounts = useNavCountsStore()
const { money, dateTime, timeAgo } = useFormat()

const problems = useAsync(listMoneyProblems)
onMounted(problems.run)

const show = ref<Show>('action')
const all = computed(() => problems.data.value ?? [])
const needsAction = (m: MoneyProblem) => m.status === 'failed' || m.status === 'refused'
const visible = computed(() => all.value.filter((m) => needsAction(m) === (show.value === 'action')))
const tabs = computed(() => [
  { value: 'action' as const, label: t('payouts.needsAction'), count: problems.data.value ? all.value.filter(needsAction).length : undefined },
  { value: 'done' as const, label: t('payouts.retried') },
])

const tone = (m: MoneyProblem) => (needsAction(m) ? 'danger' : m.status === 'sent' ? 'success' : 'info')
const canRetry = (m: MoneyProblem) => needsAction(m) && (m.kind === 'refund' || !!m.accountUpdatedAt)

const busyId = ref<string | null>(null)
async function retry(item: MoneyProblem) {
  busyId.value = item.id
  try {
    if (item.kind === 'payout') await retryPayout(item.id)
    else await retryRefund(item.id)
    toast.show(t(item.kind === 'payout' ? 'payouts.payoutRetried' : 'payouts.refundRetried'))
    await problems.run()
    navCounts.refresh()
  } catch (error) {
    const code = error instanceof ApiError ? error.code : null
    if (code === 'account_not_updated') toast.show(t('payouts.accountNotUpdated'), 'error')
    else if (code === 'already_retrying') {
      toast.show(t('payouts.alreadyRetrying'), 'error')
      await problems.run()
    } else toast.show(t('common.actionFailed'), 'error')
  } finally {
    busyId.value = null
  }
}
</script>

<template>
  <div class="page">
    <PageHeader :title="t('payouts.title')" :subtitle="t('payouts.subtitle')" />
    <TabBar v-model="show" :tabs="tabs" :label="t('payouts.tabsLabel')" />

    <div v-if="problems.error.value && !problems.data.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="problems.run()" />
    </div>
    <div v-else-if="!problems.data.value" class="card"><LoadingRows :rows="3" /></div>
    <div v-else-if="visible.length === 0" class="card">
      <StateMessage kind="empty" :title="show === 'action' ? t('payouts.emptyTitle') : t('payouts.emptyDoneTitle')" :body="show === 'action' ? t('payouts.emptyBody') : undefined" />
    </div>

    <ul v-else class="items">
      <li v-for="(item, index) in visible" :key="item.id" class="card item rise" :style="{ '--i': index }">
        <div class="top">
          <span class="avatar" aria-hidden="true"><AppIcon :name="item.kind === 'payout' ? 'wallet' : 'refresh'" :size="18" /></span>
          <div class="main">
            <h2>
              {{ t(`payouts.kinds.${item.kind}`) }} · <span class="num">{{ money(item.amount) }}</span>
            </h2>
            <p class="meta">
              <RouterLink v-if="item.kind === 'payout'" :to="{ name: 'providerDetail', params: { id: item.providerId } }">{{ item.providerName }}</RouterLink>
              <RouterLink v-else :to="{ name: 'customerDetail', params: { id: item.customerId } }">{{ item.customerName }}</RouterLink>
              ·
              <RouterLink :to="{ name: 'requestDetail', params: { id: item.requestId } }" class="num">{{ item.requestRef }}</RouterLink>
            </p>
          </div>
          <StatusPill :tone="tone(item)" :label="t(`payouts.statuses.${item.status}`)" />
        </div>

        <dl class="kv">
          <div>
            <dt>{{ t('payouts.reason') }}</dt>
            <dd>{{ t(`payouts.reasons.${item.reason}`) }}</dd>
          </div>
          <div>
            <dt>{{ t('payouts.failedAt') }}</dt>
            <dd><time :datetime="item.failedAt" :title="dateTime(item.failedAt)">{{ timeAgo(item.failedAt) }}</time></dd>
          </div>
          <div>
            <dt>{{ t('payouts.attempts') }}</dt>
            <dd class="tnum">{{ item.attempts }}</dd>
          </div>
          <div v-if="item.kind === 'payout'">
            <dt>{{ t('payouts.account') }}</dt>
            <dd>{{ item.accountUpdatedAt ? t('payouts.accountUpdated', { date: dateTime(item.accountUpdatedAt) }) : t('payouts.accountNotChanged') }}</dd>
          </div>
        </dl>

        <div v-if="needsAction(item)" class="actions">
          <p v-if="!canRetry(item)" :id="`why-${item.id}`" class="note warning">
            <AppIcon name="alert" :size="18" />
            {{ t('payouts.waitForAccount') }}
          </p>
          <p v-else class="muted plain small">{{ item.kind === 'payout' ? t('payouts.retryPayoutHint') : t('payouts.retryRefundHint') }}</p>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!canRetry(item) || busyId === item.id"
            :aria-busy="busyId === item.id"
            :aria-describedby="!canRetry(item) ? `why-${item.id}` : undefined"
            @click="retry(item)"
          >
            <AppIcon name="refresh" :size="18" />
            {{ busyId === item.id ? t('common.saving') : t('payouts.retry') }}
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 12px;
}
.item {
  display: grid;
  gap: 14px;
  padding: 18px 20px;
}
.top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--text-muted);
}
.main {
  flex: 1;
  min-width: 0;
}
h2 {
  font-size: 17px;
  font-weight: 650;
}
.meta {
  margin: 2px 0 0;
  color: var(--text-muted);
  font-size: 14px;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.actions .note {
  margin: 0;
  flex: 1 1 260px;
}
.muted {
  color: var(--text-muted);
}
.plain {
  margin: 0;
}
.small {
  font-size: 13px;
  flex: 1 1 260px;
}
</style>
