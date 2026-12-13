<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { listCustomers } from '@/api/customers'
import type { CustomerStatus } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'

// Customer list: warnings, money owed and status. Each row opens the customer page.
type Tab = CustomerStatus | 'all'
const { t } = useI18n()
const { money } = useFormat()
const customers = useAsync(listCustomers)
onMounted(customers.run)

const tab = ref<Tab>('suspended')
const search = ref('')
const all = computed(() => customers.data.value ?? [])
const count = (status: CustomerStatus) => (customers.data.value ? all.value.filter((c) => c.status === status).length : undefined)
const tabs = computed(() => [
  { value: 'suspended' as const, label: t('status.suspended'), count: count('suspended') },
  { value: 'active' as const, label: t('status.active'), count: count('active') },
  { value: 'all' as const, label: t('common.all') },
])

const query = computed(() => search.value.trim().toLowerCase())
const visible = computed(() =>
  all.value
    .filter((c) => tab.value === 'all' || c.status === tab.value)
    .filter((c) => !query.value || `${c.name} ${c.city}`.toLowerCase().includes(query.value))
    // People who owe money or are close to the limit first
    .sort((a, b) => b.outstandingBalance - a.outstandingBalance || b.warnings - a.warnings),
)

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
    <TabBar v-model="tab" :tabs="tabs" :label="t('customers.tabsLabel')" />
    <div class="toolbar">
      <SearchInput v-model="search" :label="t('customers.searchLabel')" />
    </div>

    <section class="card list" :aria-busy="customers.loading.value">
      <StateMessage v-if="customers.error.value && !customers.data.value" kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="customers.run()" />
      <LoadingRows v-else-if="!customers.data.value" :rows="6" />
      <StateMessage v-else-if="visible.length === 0 && query" kind="empty" :title="t('common.noMatches', { q: search })" :action-label="t('common.clearSearch')" @action="search = ''" />
      <StateMessage v-else-if="visible.length === 0" kind="empty" :title="t('customers.emptyTitle')" :body="t('customers.emptyBody')" />
      <ul v-else class="list-items">
        <li v-for="(c, index) in visible" :key="c.id" class="rise" :style="{ '--i': index }">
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
