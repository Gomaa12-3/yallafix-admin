<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { listCustomers, type CustomerFilters } from '@/api/customers'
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
const { money } = useFormat()
const filters = reactive<CustomerFilters>({ status: 'suspended', search: '' })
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

    <section class="card list" :aria-busy="customers.loading.value">
      <StateMessage v-if="customers.error.value" kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="customers.reload()" />
      <LoadingRows v-else-if="customers.loading.value" :rows="6" />
      <StateMessage v-else-if="visible.length === 0 && query" kind="empty" :title="t('common.noMatches', { q: query })" :action-label="t('common.clearSearch')" @action="filters.search = ''" />
      <StateMessage v-else-if="visible.length === 0" kind="empty" :title="t('customers.emptyTitle')" :body="t('customers.emptyBody')" />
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
      <LoadMore v-if="!customers.loading.value && !customers.error.value && visible.length" :has-more="!!customers.nextCursor.value" :busy="customers.loadingMore.value" :failed="customers.moreError.value" :shown="visible.length" @more="customers.loadMore" />
    </section>
  </div>
</template>

<style scoped>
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
.owes {
  color: var(--danger);
  font-weight: 600;
}
</style>
