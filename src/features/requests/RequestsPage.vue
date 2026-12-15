<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { listRequests, type RequestFilters } from '@/api/requests'
import { listProviderOptions } from '@/api/providers'
import type { EndReason, RequestStatus, RequestSummary } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import PageHeader from '@/components/ui/PageHeader.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// Quality control board (UC-A16): one column per status.
// On phones the columns scroll sideways, one column at a time.
const { t } = useI18n()
const { timeAgo, timeLeft } = useFormat()
const route = useRoute()
const router = useRouter()

// Provider, customer and dates are filtered by the server and kept in the address,
// so a filtered view can be bookmarked or shared with another admin.
// Reasons that point to a problem stand out; ordinary endings stay grey
const reasonTone = (reason: EndReason) =>
  reason === 'providerNoShow' || reason === 'providerStoppedWork' || reason === 'providerAtFault' ? 'danger' : reason === 'customerNoShow' ? 'warning' : 'neutral'

const q = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const serverFilters = reactive<RequestFilters>({ providerId: q('provider'), customer: q('customer'), from: q('from'), to: q('to') })
const dateError = computed(() => !!serverFilters.from && !!serverFilters.to && serverFilters.from > serverFilters.to)

const requests = useAsync(() => listRequests({ ...serverFilters }))
const providers = useAsync(listProviderOptions)
onMounted(() => {
  requests.run()
  providers.run()
})

let customerTimer: number | undefined
watch(
  () => ({ ...serverFilters }),
  (now, before) => {
    router.replace({ query: { provider: now.providerId || undefined, customer: now.customer || undefined, from: now.from || undefined, to: now.to || undefined } })
    if (dateError.value) return
    // Wait a moment after typing a name, so we don't call the server on every key
    window.clearTimeout(customerTimer)
    if (now.customer !== before.customer) customerTimer = window.setTimeout(requests.run, 300)
    else requests.run()
  },
)
const activeServerFilters = computed(() => [serverFilters.providerId, serverFilters.customer, serverFilters.from, serverFilters.to].filter(Boolean).length)
function clearServerFilters() {
  serverFilters.providerId = ''
  serverFilters.customer = ''
  serverFilters.from = ''
  serverFilters.to = ''
}

const search = ref('')
const category = ref('')
// The dashboard links here with ?needsProof=1 to show only requests waiting for a proof-of-work record
const needsProofOnly = ref(useRoute().query.needsProof === '1')
const showEnded = ref(false)

const all = computed(() => requests.data.value ?? [])
const categories = computed(() => [...new Set(all.value.map((r) => r.category))].sort())
const query = computed(() => search.value.trim().toLowerCase())
const filtered = computed(() =>
  all.value.filter(
    (r) =>
      (!query.value || `${r.ref} ${r.customerName} ${r.providerName}`.toLowerCase().includes(query.value)) &&
      (!category.value || r.category === category.value) &&
      (!needsProofOnly.value || r.needsProof),
  ),
)

type Column = { key: string; label: string; statuses: RequestStatus[] }
const columns = computed<Column[]>(() => {
  const list: Column[] = (['pending', 'accepted', 'traveling', 'inProgress', 'completed'] as RequestStatus[]).map((status) => ({ key: status, label: t(`status.${status}`), statuses: [status] }))
  if (showEnded.value) list.push({ key: 'ended', label: t('requests.ended'), statuses: ['cancelled', 'rejected', 'expired'] })
  return list
})
const inColumn = (column: Column) =>
  filtered.value
    .filter((r) => column.statuses.includes(r.status))
    // Closest deadline first, then newest
    .sort((a, b) => (a.deadlineAt ?? '9').localeCompare(b.deadlineAt ?? '9') || b.createdAt.localeCompare(a.createdAt))

const soon = (r: RequestSummary) => !!r.deadlineAt && new Date(r.deadlineAt).getTime() - Date.now() < 30 * 60_000
const endedTone = (status: RequestStatus) => (status === 'cancelled' ? 'danger' : 'neutral')
</script>

<template>
  <div class="page">
    <PageHeader :title="t('requests.title')" :subtitle="t('requests.subtitle')" />

    <div class="toolbar">
      <SearchInput v-model="search" :label="t('requests.searchLabel')" />
      <label class="sr-only" for="req-category">{{ t('requests.category') }}</label>
      <select id="req-category" v-model="category" class="select narrow">
        <option value="">{{ t('requests.allCategories') }}</option>
        <option v-for="name in categories" :key="name" :value="name">{{ name }}</option>
      </select>
      <label class="toggle">
        <input v-model="needsProofOnly" type="checkbox" />
        {{ t('requests.needsProofOnly') }}
      </label>
      <label class="toggle">
        <input v-model="showEnded" type="checkbox" />
        {{ t('requests.showEnded') }}
      </label>
    </div>

    <fieldset class="filters">
      <legend class="sr-only">{{ t('requests.filtersLabel') }}</legend>
      <div class="field">
        <label for="req-provider">{{ t('requests.provider') }}</label>
        <select id="req-provider" v-model="serverFilters.providerId">
          <option value="">{{ t('requests.allProviders') }}</option>
          <option v-for="p in providers.data.value ?? []" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
      <div class="field">
        <label for="req-customer">{{ t('requests.customerFilter') }}</label>
        <input id="req-customer" v-model="serverFilters.customer" type="search" :placeholder="t('requests.customerPlaceholder')" autocomplete="off" />
      </div>
      <div class="field">
        <label for="req-from">{{ t('requests.from') }}</label>
        <input id="req-from" v-model="serverFilters.from" type="date" :aria-invalid="dateError" :aria-describedby="dateError ? 'req-date-error' : undefined" />
      </div>
      <div class="field">
        <label for="req-to">{{ t('requests.to') }}</label>
        <input id="req-to" v-model="serverFilters.to" type="date" :aria-invalid="dateError" :aria-describedby="dateError ? 'req-date-error' : undefined" />
      </div>
      <button v-if="activeServerFilters" type="button" class="btn btn-ghost clear" @click="clearServerFilters">
        {{ t('requests.clearFilters') }}
      </button>
      <p v-if="dateError" id="req-date-error" class="field-error date-error">{{ t('requests.dateOrder') }}</p>
    </fieldset>

    <div v-if="requests.error.value && !requests.data.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="requests.run()" />
    </div>

    <div v-else class="board" :aria-busy="requests.loading.value">
      <section v-for="column in columns" :key="column.key" class="column" :aria-labelledby="`col-${column.key}`">
        <h2 :id="`col-${column.key}`" class="col-head">
          {{ column.label }}
          <span v-if="requests.data.value" class="count num">{{ inColumn(column).length }}</span>
        </h2>
        <div v-if="!requests.data.value" class="cards" aria-hidden="true">
          <div v-for="n in 2" :key="n" class="skeleton card-skeleton" />
        </div>
        <ul v-else class="cards">
          <li v-for="(r, index) in inColumn(column)" :key="r.id" class="rise" :style="{ '--i': index }">
            <RouterLink :to="{ name: 'requestDetail', params: { id: r.id } }" class="req" :class="{ urgent: soon(r) }">
              <span class="req-top">
                <span class="ref num">{{ r.ref }}</span>
                <StatusPill v-if="column.key === 'ended'" :tone="endedTone(r.status)" :label="t(`status.${r.status}`)" />
                <span v-else class="ago">{{ timeAgo(r.createdAt) }}</span>
              </span>
              <span class="cat">{{ r.category }}</span>
              <span class="people">
                <bdi>{{ r.customerName }}</bdi>
                <AppIcon name="chevron" :size="14" class="arrow" />
                <bdi>{{ r.providerName }}</bdi>
              </span>
              <span v-if="r.deadlineAt" class="deadline" :class="{ soon: soon(r) }">
                <AppIcon name="clock" :size="14" />
                {{ t('requests.ends', { time: timeLeft(r.deadlineAt) }) }}
              </span>
              <span v-if="r.flags.length || r.needsProof || r.endReason || (r.status === 'completed' && !r.reviewed)" class="tags">
                <StatusPill v-if="r.endReason" :tone="reasonTone(r.endReason)" :label="t(`requests.endReasons.${r.endReason}`)" />
                <StatusPill v-for="flag in r.flags" :key="flag" :tone="flag === 'materialsUnconfirmed' ? 'warning' : 'danger'" :label="t(`requests.flags.${flag}`)" />
                <StatusPill v-if="r.needsProof" tone="info" :label="t('requests.needsProof')" />
                <StatusPill v-else-if="r.status === 'completed' && !r.reviewed" tone="neutral" :label="t('requests.notChecked')" />
              </span>
            </RouterLink>
          </li>
          <li v-if="inColumn(column).length === 0" class="none">{{ t('requests.none') }}</li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.filters {
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 12px;
  align-items: end;
}
@media (min-width: 900px) {
  .filters {
    grid-template-columns: minmax(160px, 1.2fr) minmax(160px, 1.2fr) minmax(140px, 1fr) minmax(140px, 1fr) auto;
  }
}
.filters .field label {
  font-size: 13px;
}
.filters select,
.filters input {
  width: 100%;
}
.clear {
  justify-self: start;
}
.date-error {
  grid-column: 1 / -1;
}
.narrow {
  width: auto;
  min-width: 170px;
}
.toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.toggle input {
  width: 18px;
  height: 18px;
  accent-color: var(--action);
}

/* Columns side by side; on narrow screens they scroll sideways */
.board {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(205px, 1fr);
  gap: 12px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding-bottom: 8px;
}
.column {
  scroll-snap-align: start;
  display: grid;
  align-content: start;
  gap: 10px;
  padding: 12px;
  border-radius: var(--radius-lg);
  background: var(--surface-muted);
  min-width: 0;
}
.col-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 650;
}
.count {
  font-size: 12px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-muted);
}
.cards {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.card-skeleton {
  height: 110px;
  border-radius: var(--radius);
}
.req {
  display: grid;
  gap: 4px;
  padding: 12px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text);
  text-decoration: none;
  transition:
    border-color var(--dur-fast) ease,
    transform var(--dur-fast) var(--ease-out);
}
.req:hover {
  border-color: var(--border-strong);
}
.req:active {
  transform: scale(0.99);
}
.req.urgent {
  border-color: var(--warning);
  box-shadow: inset 3px 0 0 var(--warning);
}
[dir='rtl'] .req.urgent {
  box-shadow: inset -3px 0 0 var(--warning);
}
.req-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.ref {
  font-weight: 700;
}
.ago {
  font-size: 12px;
  color: var(--text-muted);
}
.cat {
  font-weight: 600;
}
.people {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-muted);
}
.arrow {
  color: var(--text-faint);
}
[dir='rtl'] .arrow {
  transform: scaleX(-1);
}
.deadline {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-muted);
}
.deadline.soon {
  color: var(--warning);
  font-weight: 700;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}
.none {
  padding: 10px 4px;
  font-size: 13px;
  color: var(--text-faint);
}
@media (max-width: 700px) {
  .board {
    grid-auto-columns: 85%;
  }
}
</style>
