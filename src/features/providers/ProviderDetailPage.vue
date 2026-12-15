<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getProvider, setProviderStatus } from '@/api/providers'
import type { ProviderStatus } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import WarningList from '@/features/common/WarningList.vue'

// One provider: record, services and the three admin actions (UC-A08, UC-A09, UC-A10)
type Action = 'suspend' | 'reinstate' | 'remove'

const { t } = useI18n()
const route = useRoute()
const toast = useToastStore()
const { number, money, date, dateTime } = useFormat()

const id = computed(() => String(route.params.id))
const provider = useAsync(() => getProvider(id.value))
watch(id, provider.run, { immediate: true })

const p = computed(() => provider.data.value)
const notFound = computed(() => provider.errorStatus.value === 404)

const payoutTone = (status: 'open' | 'sent' | 'failed') => (status === 'sent' ? 'success' : status === 'failed' ? 'danger' : 'info')
const dayRange = (range: { from: string; to: string }) => (range.from === range.to ? date(range.from) : t('providers.dayRange', { from: date(range.from), to: date(range.to) }))

const tone = (status: ProviderStatus) => (status === 'active' ? 'success' : status === 'suspended' ? 'warning' : 'neutral')

const action = ref<Action | null>(null)
const busy = ref(false)
const dialogTitle = computed(() => {
  const name = p.value?.name ?? ''
  if (action.value === 'suspend') return t('providers.suspendTitle', { name })
  if (action.value === 'reinstate') return t('providers.reinstateTitle', { name })
  return t('providers.removeTitle', { name })
})
const dialogMessage = computed(() => (action.value === 'suspend' ? t('providers.suspendBody') : action.value === 'reinstate' ? t('providers.reinstateBody') : t('providers.removeBody')))

async function confirm(reason: string) {
  const current = p.value
  const kind = action.value
  if (!current || !kind) return
  const status: ProviderStatus = kind === 'suspend' ? 'suspended' : kind === 'reinstate' ? 'active' : 'removed'
  busy.value = true
  try {
    await setProviderStatus(current.id, status, reason)
    action.value = null
    toast.show(t(kind === 'suspend' ? 'providers.doneSuspended' : kind === 'reinstate' ? 'providers.doneReinstated' : 'providers.doneRemoved', { name: current.name }))
    await provider.run()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <RouterLink :to="{ name: 'providers' }" class="back">
      <AppIcon name="chevron" :size="16" class="back-icon" />
      {{ t('providers.back') }}
    </RouterLink>

    <div v-if="provider.error.value && !p" class="card">
      <StateMessage v-if="notFound" kind="error" :title="t('providers.notFound')" />
      <StateMessage v-else kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="provider.run()" />
    </div>

    <div v-else-if="!p" class="card loading" aria-busy="true">
      <div class="skeleton" style="height: 28px; width: 40%" />
      <div class="skeleton" style="height: 90px" />
      <div class="skeleton" style="height: 160px" />
    </div>

    <template v-else>
      <header class="card head">
        <div class="who">
          <h1>{{ p.name }}</h1>
          <p class="meta">{{ p.categories.join(', ') }} · {{ p.city }}</p>
        </div>
        <div class="head-side">
          <StatusPill v-if="p.paused && p.status === 'active'" tone="neutral" :label="t('providers.paused')" />
          <StatusPill :tone="tone(p.status)" :label="t(`status.${p.status}`)" />
          <div v-if="p.status !== 'removed'" class="buttons">
            <button v-if="p.status === 'active'" type="button" class="btn" @click="action = 'suspend'">{{ t('providers.suspend') }}</button>
            <button v-if="p.status === 'suspended'" type="button" class="btn btn-primary" @click="action = 'reinstate'">{{ t('providers.reinstate') }}</button>
            <button type="button" class="btn btn-ghost danger-text" @click="action = 'remove'">
              <AppIcon name="trash" :size="18" />
              {{ t('providers.remove') }}
            </button>
          </div>
        </div>
      </header>

      <section class="tiles">
        <div class="tile">
          <span class="label">{{ t('providers.rating') }}</span>
          <span class="value num">{{ number(p.rating) }}<small>/5</small></span>
        </div>
        <div class="tile">
          <span class="label">{{ t('providers.completedJobs') }}</span>
          <span class="value num">{{ number(p.completedJobs) }}</span>
        </div>
        <div class="tile" :class="{ warn: p.warnings > 0 }">
          <span class="label">{{ t('providers.warnings') }}</span>
          <span class="value tnum">{{ t('providers.warningsCount', { n: p.warnings, max: p.warningLimit }) }}</span>
        </div>
        <div class="tile">
          <span class="label">{{ t('providers.responseRate') }}</span>
          <span class="value num">{{ number(p.responseRate) }}%</span>
        </div>
        <div class="tile">
          <span class="label">{{ t('providers.openRequests') }}</span>
          <span class="value num">{{ number(p.openRequests) }}</span>
        </div>
        <div class="tile">
          <span class="label">{{ t('providers.reports') }}</span>
          <span class="value num">{{ number(p.reportsCount) }}</span>
        </div>
        <div class="tile" :class="{ warn: p.missedVisits > 0 }">
          <span class="label">{{ t('providers.missedVisits') }}</span>
          <span class="value num">{{ number(p.missedVisits) }}</span>
        </div>
      </section>

      <div class="cols">
        <section class="card">
          <div class="section">
            <h3><AppIcon name="cash" :size="18" />{{ t('providers.services') }}</h3>
            <dl v-for="service in p.services" :key="service.category" class="kv">
              <div>
                <dt>{{ t('applications.category') }}</dt>
                <dd>{{ service.category }}</dd>
              </div>
              <div>
                <dt>{{ t('applications.priceRange') }}</dt>
                <dd>{{ t('applications.range', { from: money(service.priceFrom), to: money(service.priceTo) }) }}</dd>
              </div>
              <div>
                <dt>{{ t('applications.deposit') }}</dt>
                <dd>{{ money(service.deposit) }}</dd>
              </div>
            </dl>
          </div>
          <div class="section">
            <h3><AppIcon name="phone" :size="18" />{{ t('applications.contact') }}</h3>
            <dl class="kv">
              <div>
                <dt>{{ t('providers.phone') }}</dt>
                <dd dir="ltr" class="ltr">{{ p.phone }}</dd>
              </div>
              <div>
                <dt>{{ t('providers.joined') }}</dt>
                <dd>{{ date(p.joinedAt) }}</dd>
              </div>
            </dl>
          </div>
          <div class="section">
            <h3><AppIcon name="calendar" :size="18" />{{ t('providers.availability') }}</h3>
            <p v-if="p.paused" class="note">
              <AppIcon name="clock" :size="18" />
              {{ t('providers.pausedNote') }}
            </p>
            <p v-if="p.daysOff.length === 0" class="muted plain">{{ t('providers.noDaysOff') }}</p>
            <ul v-else class="rows">
              <li v-for="range in p.daysOff" :key="range.from">
                <span>{{ t('providers.dayOff') }}</span>
                <strong>{{ dayRange(range) }}</strong>
              </li>
            </ul>
          </div>
          <div class="section">
            <h3><AppIcon name="wallet" :size="18" />{{ t('providers.payouts') }}</h3>
            <p v-if="p.payouts.length === 0" class="muted plain">{{ t('providers.noPayouts') }}</p>
            <div v-else class="table-wrap">
              <table class="mini">
                <caption class="sr-only">{{ t('providers.payouts') }}</caption>
                <thead>
                  <tr>
                    <th scope="col">{{ t('providers.payoutRequest') }}</th>
                    <th scope="col" class="end">{{ t('providers.customerPaid') }}</th>
                    <th scope="col" class="end">{{ t('providers.commission') }}</th>
                    <th scope="col" class="end">{{ t('providers.deducted') }}</th>
                    <th scope="col" class="end">{{ t('providers.payoutAmount') }}</th>
                    <th scope="col">{{ t('providers.payoutStatus') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in p.payouts" :key="row.id">
                    <td>
                      <RouterLink :to="{ name: 'requestDetail', params: { id: row.requestId } }" class="num">{{ row.requestRef }}</RouterLink>
                      <small class="muted block">{{ date(row.at) }}</small>
                    </td>
                    <td class="end num">{{ money(row.customerPayment) }}</td>
                    <td class="end num">{{ money(row.commission) }}</td>
                    <td class="end num">{{ row.deductions ? money(row.deductions) : '—' }}</td>
                    <td class="end num"><strong>{{ money(row.amount) }}</strong></td>
                    <td><StatusPill :tone="payoutTone(row.status)" :label="t(`providers.payoutStatuses.${row.status}`)" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <RouterLink v-if="p.payouts.some((row) => row.status === 'failed')" :to="{ name: 'payouts' }" class="link-row">{{ t('providers.seeFailed') }}</RouterLink>
          </div>
          <div class="section">
            <h3><AppIcon name="receipt" :size="18" />{{ t('providers.owes') }}</h3>
            <p v-if="p.owes.length === 0" class="muted plain">{{ t('providers.owesNothing') }}</p>
            <template v-else>
              <p class="muted plain small">{{ t('providers.owesNote') }}</p>
              <ul class="rows">
                <li v-for="o in p.owes" :key="o.id">
                  <span>
                    {{ t(`providers.owedKinds.${o.kind}`) }} ·
                    <RouterLink :to="{ name: 'requestDetail', params: { id: o.requestId } }" class="num">{{ o.requestRef }}</RouterLink>
                    <small class="muted block">{{ t('providers.recovered', { done: money(o.recovered), total: money(o.amount) }) }}</small>
                  </span>
                  <strong class="num">{{ money(o.amount - o.recovered) }}</strong>
                </li>
              </ul>
            </template>
          </div>
        </section>

        <section class="card">
          <WarningList :warnings="p.warningList" :total="p.warnings" :limit="p.warningLimit" />
          <div class="section">
            <h3><AppIcon name="clipboard" :size="18" />{{ t('providers.history') }}</h3>
            <ol class="timeline">
              <li v-for="entry in [...p.history].reverse()" :key="entry.at + entry.text">
                <time :datetime="entry.at">{{ dateTime(entry.at) }}</time>
                {{ entry.text }}
              </li>
            </ol>
          </div>
        </section>
      </div>
    </template>

    <ConfirmDialog
      v-if="p"
      :open="action !== null"
      :title="dialogTitle"
      :message="dialogMessage"
      :confirm-label="action === 'suspend' ? t('providers.suspend') : action === 'reinstate' ? t('providers.reinstate') : t('providers.remove')"
      :tone="action === 'reinstate' ? 'primary' : 'danger'"
      :require-reason="true"
      :reason-hint="t('applications.reasonShown')"
      :type-to-confirm="action === 'remove' ? p.name : undefined"
      :busy="busy"
      @close="action = null"
      @confirm="confirm"
    >
      <p v-if="action !== 'reinstate' && p.openRequests > 0" class="note warning">
        <AppIcon name="alert" :size="18" />
        {{ t('providers.openRequestsNote', { n: p.openRequests }) }}
      </p>
    </ConfirmDialog>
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
  gap: 16px;
  padding: 20px;
}
h1 {
  font-size: 26px;
  font-weight: 650;
}
.meta {
  margin: 4px 0 0;
  color: var(--text-muted);
}
.head-side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.danger-text {
  color: var(--danger);
}
.tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
@media (min-width: 760px) {
  .tiles {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  }
}
.tile {
  display: grid;
  gap: 2px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  background: var(--surface);
  border: 1px solid var(--border);
}
.tile .label {
  font-size: 13px;
  color: var(--text-muted);
}
.tile .value {
  font-size: 24px;
  font-weight: 600;
}
.tile small {
  font-size: 14px;
  color: var(--text-muted);
}
.tile.warn .value {
  color: var(--warning);
}
.cols {
  display: grid;
  gap: 16px;
  align-items: start;
}
@media (min-width: 1100px) {
  .cols {
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  }
}
.ltr {
  unicode-bidi: plaintext;
  text-align: start;
}
.muted {
  color: var(--text-muted);
}
.plain {
  margin: 0;
}
.small {
  font-size: 13px;
}
.block {
  display: block;
}
.rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.rows li {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.table-wrap {
  overflow-x: auto;
}
.mini {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.mini th,
.mini td {
  padding: 8px;
  text-align: start;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}
.mini th {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
}
.mini .end {
  text-align: end;
}
.link-row {
  justify-self: start;
  font-weight: 600;
  font-size: 14px;
}
</style>
