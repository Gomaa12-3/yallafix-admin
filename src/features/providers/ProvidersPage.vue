<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { listProviders, type ProviderFilters } from '@/api/providers'
import type { ProviderStatus } from '@/api/types'
import { usePagedList } from '@/composables/usePagedList'
import LoadMore from '@/components/ui/LoadMore.vue'
import { useFormat } from '@/composables/useFormat'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// List of providers with search and status tabs. Each row opens the provider page.
// The server filters and sends 20 at a time; "Load more" fetches the next 20.
const { t } = useI18n()
const { number } = useFormat()
const filters = reactive<ProviderFilters>({ status: 'active', search: '' })
const providers = usePagedList(listProviders, filters, { searchKey: 'search' })
onMounted(providers.reload)

const count = (status: ProviderStatus) => (providers.loaded.value ? (providers.counts.value[status] ?? 0) : undefined)
const tabs = computed(() => [
  { value: 'active' as const, label: t('status.active'), count: count('active') },
  { value: 'suspended' as const, label: t('status.suspended'), count: count('suspended') },
  { value: 'removed' as const, label: t('status.removed'), count: count('removed') },
  { value: 'all' as const, label: t('common.all') },
])
const visible = computed(() => providers.items.value)
const query = computed(() => filters.search.trim())

const tone = (status: ProviderStatus) => (status === 'active' ? 'success' : status === 'suspended' ? 'warning' : 'neutral')
const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
</script>

<template>
  <div class="page">
    <PageHeader :title="t('providers.title')" :subtitle="t('providers.subtitle')" />
    <TabBar v-model="filters.status" :tabs="tabs" :label="t('providers.tabsLabel')" />
    <div class="toolbar">
      <SearchInput v-model="filters.search" :label="t('providers.searchLabel')" />
    </div>

    <section class="card list" :aria-busy="providers.loading.value">
      <StateMessage v-if="providers.error.value" kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="providers.reload()" />
      <LoadingRows v-else-if="providers.loading.value" :rows="6" />
      <StateMessage v-else-if="visible.length === 0 && query" kind="empty" :title="t('common.noMatches', { q: query })" :action-label="t('common.clearSearch')" @action="filters.search = ''" />
      <StateMessage v-else-if="visible.length === 0" kind="empty" :title="t('providers.emptyTitle')" :body="t('providers.emptyBody')" />
      <ul v-else class="list-items">
        <li v-for="(provider, index) in visible" :key="provider.id" class="rise" :style="{ '--i': index % 20 }">
          <RouterLink :to="{ name: 'providerDetail', params: { id: provider.id } }" class="list-item row">
            <span class="avatar" aria-hidden="true">{{ initials(provider.name) }}</span>
            <span class="main">
              <span class="title">{{ provider.name }}</span>
              <span class="meta">{{ provider.categories.join(', ') }} · {{ provider.city }}</span>
            </span>
            <span class="stats">
              <span class="stat">
                <AppIcon name="star" :size="15" />
                <span class="num">{{ number(provider.rating) }}</span>
                <span class="sr-only">{{ t('providers.rating') }}</span>
              </span>
              <span class="stat muted">{{ t('providers.jobs', { n: number(provider.completedJobs) }) }}</span>
              <span class="stat" :class="{ warn: provider.warnings >= provider.warningLimit - 1 && provider.warnings > 0 }">
                {{ t('providers.warnings') }}: <span class="tnum">{{ t('providers.warningsCount', { n: provider.warnings, max: provider.warningLimit }) }}</span>
              </span>
            </span>
            <StatusPill :tone="tone(provider.status)" :label="t(`status.${provider.status}`)" />
          </RouterLink>
        </li>
      </ul>
      <LoadMore v-if="!providers.loading.value && !providers.error.value && visible.length" :has-more="!!providers.nextCursor.value" :busy="providers.loadingMore.value" :failed="providers.moreError.value" :shown="visible.length" @more="providers.loadMore" />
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
  }
}
.stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}
.stat .app-icon {
  color: #b7791f;
}
.muted {
  color: var(--text-muted);
}
.warn {
  color: var(--warning);
  font-weight: 600;
}
</style>
