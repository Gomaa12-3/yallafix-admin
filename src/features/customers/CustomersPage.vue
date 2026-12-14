<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { listCustomers, type CustomerFilters, type CustomerSort } from '@/api/customers'
import { useMediaQuery } from '@/composables/useMediaQuery'
import SortHeader from '@/components/ui/SortHeader.vue'
import type { CustomerStatus } from '@/api/types'
import { usePagedList } from '@/composables/usePagedList'
import LoadMore from '@/components/ui/LoadMore.vue'
import { useFormat } from '@/composables/useFormat'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'

// Customer list: warnings, money owed and status. Each row opens the customer page.
// The server filters, sorts (money owed first) and sends 20 at a time.
const { t } = useI18n()
const { money, number } = useFormat()
const filters = reactive<CustomerFilters>({ status: 'suspended', search: '', sort: 'balance', dir: 'desc' })
const customers = usePagedList(listCustomers, filters, { searchKey: 'search' })
onMounted(customers.reload)

const count = (status: CustomerStatus) => (customers.loaded.value ? (customers.counts.value[status] ?? 0) : undefined)
const tabs = computed(() => [
  { value: 'suspended' as const, label: t('status.suspended'), count: count('suspended') },
  { value: 'active' as const, label: t('status.active'), count: count('active') },
  { value: 'all' as const, label: t('common.all') },
])

const query = computed(() => filters.search.trim())
const visible = computed(() => customers.items.value)

// Big screens: a table you can sort by clicking a column heading. Phones: the cards below.
const wide = useMediaQuery('(min-width: 900px)')
function sortBy(column: CustomerSort) {
  if (filters.sort === column) filters.dir = filters.dir === 'asc' ? 'desc' : 'asc'
  else {
    filters.sort = column
    filters.dir = column === 'name' ? 'asc' : 'desc'
  }
}
const ariaSort = (column: CustomerSort) => (filters.sort === column ? (filters.dir === 'asc' ? 'ascending' : 'descending') : undefined)

const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
</script>

<template>
  <div class="page">
    <PageHeader :title="t('customers.title')" :subtitle="t('customers.subtitle')" />
    <TabBar v-model="filters.status" :tabs="tabs" :label="t('customers.tabsLabel')" />
    <div class="toolbar">
      <SearchInput v-model="filters.search" :label="t('customers.searchLabel')" />
    </div>

    <section class="card list" :class="{ stale: customers.loading.value && customers.loaded.value }" :aria-busy="customers.loading.value">
      <StateMessage v-if="customers.error.value" kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="customers.reload()" />
      <!-- First load: placeholders. Later loads (sort, tab, search): keep the list, dimmed, so nothing jumps -->
      <LoadingRows v-else-if="customers.loading.value && !customers.loaded.value" :rows="6" />
      <StateMessage v-else-if="visible.length === 0 && query" kind="empty" :title="t('common.noMatches', { q: query })" :action-label="t('common.clearSearch')" @action="filters.search = ''" />
      <StateMessage v-else-if="visible.length === 0" kind="empty" :title="t('customers.emptyTitle')" :body="t('customers.emptyBody')" />
      <table v-else-if="wide" class="data-table">
        <caption class="sr-only">{{ t('customers.title') }}</caption>
        <thead>
          <tr>
            <th scope="col" :aria-sort="ariaSort('name')"><SortHeader :label="t('table.name')" :active="filters.sort === 'name'" :dir="filters.dir" @sort="sortBy('name')" /></th>
            <th scope="col" class="end" :aria-sort="ariaSort('requests')"><SortHeader :label="t('table.requests')" :active="filters.sort === 'requests'" :dir="filters.dir" align="end" @sort="sortBy('requests')" /></th>
            <th scope="col" class="end" :aria-sort="ariaSort('warnings')"><SortHeader :label="t('customers.warnings')" :active="filters.sort === 'warnings'" :dir="filters.dir" align="end" @sort="sortBy('warnings')" /></th>
            <th scope="col" class="end" :aria-sort="ariaSort('balance')"><SortHeader :label="t('table.owes')" :active="filters.sort === 'balance'" :dir="filters.dir" align="end" @sort="sortBy('balance')" /></th>
            <th scope="col" class="end">{{ t('table.status') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in visible" :key="c.id">
            <td>
              <span class="who-cell">
                <span class="avatar" aria-hidden="true">{{ initials(c.name) }}</span>
                <span>
                  <RouterLink :to="{ name: 'customerDetail', params: { id: c.id } }" class="row-link">{{ c.name }}</RouterLink>
                  <span class="sub">{{ c.city }}</span>
                </span>
              </span>
            </td>
            <td class="end num">{{ number(c.requestsCount) }}</td>
            <td class="end tnum" :class="{ warn: c.warnings >= c.warningLimit - 1 && c.warnings > 0 }">{{ t('providers.warningsCount', { n: number(c.warnings), max: number(c.warningLimit) }) }}</td>
            <td class="end">
              <span v-if="c.outstandingBalance > 0" class="owes">{{ money(c.outstandingBalance) }}</span>
              <span v-else class="none">–</span>
            </td>
            <td class="end"><StatusPill :tone="c.status === 'active' ? 'success' : 'warning'" :label="t(`status.${c.status}`)" /></td>
          </tr>
        </tbody>
      </table>
      <ul v-else class="list-items">
        <li v-for="(c, index) in visible" :key="c.id" class="rise" :style="{ '--i': index % 20 }">
          <RouterLink :to="{ name: 'customerDetail', params: { id: c.id } }" class="list-item row">
            <span class="avatar" aria-hidden="true">{{ initials(c.name) }}</span>
            <span class="main">
              <span class="title">{{ c.name }}</span>
              <span class="meta">{{ c.city }} · {{ t('customers.requestsCount', { n: c.requestsCount }) }}</span>
            </span>
            <span class="stats">
              <span :class="{ warn: c.warnings >= c.warningLimit - 1 && c.warnings > 0 }">
                {{ t('customers.warnings') }}: <span class="tnum">{{ t('providers.warningsCount', { n: c.warnings, max: c.warningLimit }) }}</span>
              </span>
              <span v-if="c.outstandingBalance > 0" class="owes">{{ t('customers.owes', { amount: money(c.outstandingBalance) }) }}</span>
            </span>
            <StatusPill :tone="c.status === 'active' ? 'success' : 'warning'" :label="t(`status.${c.status}`)" />
          </RouterLink>
        </li>
      </ul>
      <LoadMore v-if="!customers.error.value && visible.length" :has-more="!!customers.nextCursor.value" :busy="customers.loadingMore.value" :failed="customers.moreError.value" :shown="visible.length" @more="customers.loadMore" />
    </section>
  </div>
</template>

<style scoped>
.stale {
  opacity: 0.6;
  transition: opacity var(--dur-fast) ease;
}
.list {
  overflow: hidden;
}
.row {
  grid-template-columns: auto minmax(0, 1fr) auto;
}
.stats {
  display: none;
}
@media (min-width: 760px) {
  .row {
    grid-template-columns: auto minmax(0, 1fr) auto auto;
  }
  .stats {
    display: flex;
    gap: 18px;
    font-size: 14px;
    white-space: nowrap;
  }
}
.warn {
  color: var(--warning);
  font-weight: 600;
}
.none {
  color: var(--text-faint);
}
.owes {
  color: var(--danger);
  font-weight: 600;
}
</style>
