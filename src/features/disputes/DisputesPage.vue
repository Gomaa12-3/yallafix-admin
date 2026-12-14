<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { listDisputes } from '@/api/disputes'
import type { Dispute } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useAutoSelect } from '@/composables/useAutoSelect'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SplitView from '@/components/ui/SplitView.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import NoShowAppealDetail from './NoShowAppealDetail.vue'
import WarrantyClaimDetail from './WarrantyClaimDetail.vue'

// Disputes the admin decides between a customer and a provider:
// "Customer not here" appeals (OI-21) and warranty refusals (OI-16).
// Tab and selected case live in the address, so a link from the dashboard opens the right one.
type Tab = 'noShow' | 'warranty' | 'closed'
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { timeAgo } = useFormat()

const disputes = useAsync(listDisputes)
onMounted(disputes.run)

const tab = computed<Tab>({
  get: () => (route.query.tab === 'warranty' || route.query.tab === 'closed' ? route.query.tab : 'noShow'),
  set: (value) => router.replace({ query: { tab: value } }),
})
const selectedId = computed(() => (typeof route.query.id === 'string' ? route.query.id : null))
function select(id: string | null) {
  router.replace({ query: { tab: tab.value, id: id ?? undefined } })
}

const all = computed(() => disputes.data.value ?? [])
const isOpen = (d: Dispute) => d.status === 'open'
const startedAt = (d: Dispute) => (d.kind === 'noShow' ? d.appealedAt : d.claimedAt)
const visible = computed(() => {
  const list = tab.value === 'closed' ? all.value.filter((d) => !isOpen(d)) : all.value.filter((d) => d.kind === tab.value && isOpen(d))
  // Open: oldest first, they have waited longest. Closed: newest first.
  return [...list].sort((a, b) => (tab.value === 'closed' ? startedAt(b).localeCompare(startedAt(a)) : startedAt(a).localeCompare(startedAt(b))))
})
const selected = computed(() => all.value.find((d) => d.id === selectedId.value) ?? null)
useAutoSelect(computed(() => visible.value.map((d) => d.id)), selectedId, select)
const openCount = (kind: Dispute['kind']) => (disputes.data.value ? all.value.filter((d) => d.kind === kind && isOpen(d)).length : undefined)
const tabs = computed(() => [
  { value: 'noShow' as const, label: t('disputes.tabNoShow'), count: openCount('noShow') },
  { value: 'warranty' as const, label: t('disputes.tabWarranty'), count: openCount('warranty') },
  { value: 'closed' as const, label: t('common.closed') },
])
const tone = (d: Dispute) => (isOpen(d) ? 'warning' : d.status === 'overturned' || d.status === 'repairOrdered' ? 'info' : 'neutral')

async function onDecided() {
  await disputes.run()
}
</script>

<template>
  <div class="page">
    <PageHeader :title="t('disputes.title')" :subtitle="t('disputes.subtitle')" />
    <TabBar v-model="tab" :tabs="tabs" :label="t('disputes.tabsLabel')" />

    <div v-if="disputes.error.value && !disputes.data.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="disputes.run()" />
    </div>

    <SplitView v-else :has-selection="!!selected" :list-label="t('disputes.title')" @back="select(null)">
      <template #list>
        <LoadingRows v-if="!disputes.data.value" :rows="3" />
        <StateMessage v-else-if="visible.length === 0" kind="empty" :title="t(`disputes.empty.${tab}.title`)" :body="t(`disputes.empty.${tab}.body`)" />
        <ul v-else class="list-items">
          <li v-for="(item, index) in visible" :key="item.id" class="rise" :style="{ '--i': index }">
            <button type="button" class="list-item" :class="{ selected: item.id === selectedId }" :aria-current="item.id === selectedId ? 'true' : undefined" @click="select(item.id)">
              <span class="avatar" aria-hidden="true"><AppIcon :name="item.kind === 'noShow' ? 'map' : 'shield'" :size="18" /></span>
              <span class="main">
                <span class="title">{{ item.kind === 'noShow' ? t('disputes.noShow.title') : t('disputes.warranty.title') }} · <span class="num">{{ item.requestRef }}</span></span>
                <span class="meta">{{ item.customerName }} · {{ item.providerName }}</span>
              </span>
              <span class="side">
                <StatusPill :tone="tone(item)" :label="t(`status.${item.status}`)" />
                {{ timeAgo(startedAt(item)) }}
              </span>
            </button>
          </li>
        </ul>
      </template>

      <template #detail>
        <p v-if="!selected" class="empty-detail">{{ t('common.selectPrompt') }}</p>
        <NoShowAppealDetail v-else-if="selected.kind === 'noShow'" :key="selected.id" :appeal="selected" @decided="onDecided" />
        <WarrantyClaimDetail v-else :key="selected.id" :claim="selected" @decided="onDecided" />
      </template>
    </SplitView>
  </div>
</template>
