<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { decideAddedService, decideApplication, listAddedServices, listApplications, type Decision } from '@/api/applications'
import type { ChangeItem } from '@/api/types'
import { ApiError } from '@/api/http'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useAutoSelect } from '@/composables/useAutoSelect'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import SplitView from '@/components/ui/SplitView.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import ApplicationDetail from './ApplicationDetail.vue'
import ServiceDetail from './ServiceDetail.vue'

// UC-A02 to UC-A07 (new providers) and UC-A28 (services added later).
// The selected item is kept in the address (?id=...) so it can be shared or reloaded.
type Tab = 'providers' | 'services'
type Kind = 'approve' | 'reject' | 'changes'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const { timeAgo } = useFormat()

const tab = ref<Tab>(route.query.tab === 'services' ? 'services' : 'providers')
const search = ref('')
const apps = useAsync(listApplications)
const services = useAsync(listAddedServices)
onMounted(() => {
  apps.run()
  services.run()
})

const selectedId = computed(() => (typeof route.query.id === 'string' ? route.query.id : null))
function select(id: string | null) {
  router.replace({ query: { ...route.query, tab: tab.value, id: id ?? undefined } })
}
watch(tab, () => select(null))

const query = computed(() => search.value.trim().toLowerCase())
const appList = computed(() =>
  (apps.data.value ?? []).filter((a) => !query.value || `${a.providerName} ${a.services.map((s) => s.category).join(' ')} ${a.city}`.toLowerCase().includes(query.value)),
)
const serviceList = computed(() => (services.data.value ?? []).filter((s) => !query.value || `${s.providerName} ${s.category}`.toLowerCase().includes(query.value)))

const selectedApp = computed(() => (tab.value === 'providers' ? (apps.data.value ?? []).find((a) => a.id === selectedId.value) ?? null : null))
const selectedService = computed(() => (tab.value === 'services' ? (services.data.value ?? []).find((s) => s.id === selectedId.value) ?? null : null))
const current = computed(() => (tab.value === 'providers' ? apps : services))
const visibleCount = computed(() => (tab.value === 'providers' ? appList.value.length : serviceList.value.length))
useAutoSelect(computed(() => (tab.value === 'providers' ? appList.value : serviceList.value).map((item) => item.id)), selectedId, select)

const tabs = computed(() => [
  { value: 'providers' as const, label: t('applications.tabProviders'), count: apps.data.value?.length },
  { value: 'services' as const, label: t('applications.tabServices'), count: services.data.value?.length },
])

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
}

// ----- Decisions -----
const dialog = ref<Kind | null>(null)
const busy = ref(false)
const changeItems = ref<ChangeItem[]>([])
const allChangeItems: ChangeItem[] = ['idDocument', 'portfolio', 'priceRange', 'serviceAreas', 'description']
// UC-A03 comes before the decision: approve only after the ID is verified
const approveBlocked = computed(() => {
  const verification = selectedApp.value?.idDocument.verification
  if (!selectedApp.value) return ''
  if (!verification) return t('applications.approveNeedsId')
  if (verification.result === 'refused') return t('applications.approveIdRefused')
  return ''
})
const selectedName = computed(() => selectedApp.value?.providerName ?? selectedService.value?.providerName ?? '')

function openDialog(kind: Kind) {
  changeItems.value = []
  dialog.value = kind
}

const dialogTitle = computed(() => {
  const name = selectedName.value
  if (dialog.value === 'approve') return tab.value === 'providers' ? t('applications.approveTitle', { name }) : t('applications.approveServiceTitle')
  if (dialog.value === 'reject') return tab.value === 'providers' ? t('applications.rejectTitle', { name }) : t('applications.rejectServiceTitle')
  return t('applications.changesTitle', { name })
})
const dialogMessage = computed(() => {
  if (dialog.value === 'approve') return tab.value === 'providers' ? t('applications.approveBody') : t('applications.approveServiceBody', { name: selectedName.value, category: selectedService.value?.category ?? '' })
  if (dialog.value === 'reject') return t('applications.rejectBody')
  return t('applications.changesBody')
})

async function confirm(reason: string) {
  const id = selectedId.value
  const kind = dialog.value
  if (!id || !kind) return
  const name = selectedName.value
  const body: Decision = kind === 'approve' ? { decision: 'approve' } : kind === 'reject' ? { decision: 'reject', reason } : { decision: 'changes', items: changeItems.value, reason }
  busy.value = true
  try {
    if (tab.value === 'providers') await decideApplication(id, body)
    else await decideAddedService(id, body)
    dialog.value = null
    toast.show(kind === 'approve' ? t('applications.doneApproved', { name }) : kind === 'reject' ? t('applications.doneRejected', { name }) : t('applications.doneChanges', { name }))
    await current.value.run()
    if (kind !== 'changes') select(null)
  } catch (error) {
    toast.show(error instanceof ApiError && error.code === 'id_not_verified' ? t('applications.idNotVerifiedError') : t('common.actionFailed'), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <PageHeader :title="t('applications.title')" :subtitle="t('applications.subtitle')" />

    <TabBar v-model="tab" :tabs="tabs" :label="t('applications.tabsLabel')" />

    <div v-if="current.error.value && !current.data.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="current.run()" />
    </div>

    <SplitView v-else :has-selection="!!selectedId" :list-label="tab === 'providers' ? t('applications.tabProviders') : t('applications.tabServices')" @back="select(null)">
      <template #list>
        <div class="list-tools">
          <SearchInput v-model="search" :label="t('applications.searchLabel')" />
        </div>
        <LoadingRows v-if="current.loading.value && !current.data.value" />
        <StateMessage
          v-else-if="visibleCount === 0 && !query"
          kind="empty"
          :title="tab === 'providers' ? t('applications.emptyTitle') : t('applications.emptyServicesTitle')"
          :body="tab === 'providers' ? t('applications.emptyBody') : t('applications.emptyServicesBody')"
        />
        <StateMessage v-else-if="visibleCount === 0" kind="empty" :title="t('common.noMatches', { q: search })" :action-label="t('common.clearSearch')" @action="search = ''" />
        <ul v-else-if="tab === 'providers'" class="list-items">
          <li v-for="(app, index) in appList" :key="app.id" class="rise" :style="{ '--i': index }">
            <button type="button" class="list-item" :class="{ selected: app.id === selectedId }" :aria-current="app.id === selectedId ? 'true' : undefined" @click="select(app.id)">
              <span class="avatar" aria-hidden="true">{{ initials(app.providerName) }}</span>
              <span class="main">
                <span class="title">{{ app.providerName }}</span>
                <span class="meta">{{ app.services.map((s) => s.category).join(', ') }} · {{ app.city }}</span>
              </span>
              <span class="side">
                <StatusPill :tone="app.status === 'pendingReview' ? 'warning' : 'neutral'" :label="t(`status.${app.status}`)" />
                {{ timeAgo(app.submittedAt) }}
              </span>
            </button>
          </li>
        </ul>
        <ul v-else class="list-items">
          <li v-for="(svc, index) in serviceList" :key="svc.id" class="rise" :style="{ '--i': index }">
            <button type="button" class="list-item" :class="{ selected: svc.id === selectedId }" :aria-current="svc.id === selectedId ? 'true' : undefined" @click="select(svc.id)">
              <span class="avatar" aria-hidden="true">{{ initials(svc.providerName) }}</span>
              <span class="main">
                <span class="title">{{ svc.category }}</span>
                <span class="meta">{{ svc.providerName }}</span>
              </span>
              <span class="side">{{ timeAgo(svc.submittedAt) }}</span>
            </button>
          </li>
        </ul>
      </template>

      <template #detail>
        <ApplicationDetail v-if="selectedApp" :app="selectedApp" @changed="apps.run()" />
        <ServiceDetail v-else-if="selectedService" :service="selectedService" />
        <p v-else class="empty-detail">{{ t('common.selectPrompt') }}</p>

        <div v-if="selectedApp || selectedService" class="action-bar">
          <p v-if="approveBlocked" id="approve-blocked" class="blocked">{{ approveBlocked }}</p>
          <button type="button" class="btn" @click="openDialog('reject')">{{ t('applications.reject') }}</button>
          <button type="button" class="btn" @click="openDialog('changes')">{{ t('applications.askChanges') }}</button>
          <button type="button" class="btn btn-primary" :disabled="!!approveBlocked" :aria-describedby="approveBlocked ? 'approve-blocked' : undefined" @click="openDialog('approve')">
            {{ t('applications.approve') }}
          </button>
        </div>
      </template>
    </SplitView>

    <ConfirmDialog
      :open="dialog !== null"
      :title="dialogTitle"
      :message="dialogMessage"
      :confirm-label="dialog === 'approve' ? t('applications.approve') : dialog === 'reject' ? t('applications.reject') : t('applications.askChanges')"
      :tone="dialog === 'reject' ? 'danger' : 'primary'"
      :require-reason="dialog !== 'approve'"
      :reason-hint="t('applications.reasonShown')"
      :busy="busy"
      :can-confirm="dialog !== 'changes' || changeItems.length > 0"
      @close="dialog = null"
      @confirm="confirm"
    >
      <fieldset v-if="dialog === 'changes'" class="choices">
        <legend>{{ t('applications.whatToFix') }}</legend>
        <label v-for="item in allChangeItems" :key="item" class="choice">
          <input v-model="changeItems" type="checkbox" :value="item" />
          <span>{{ t(`applications.changeItems.${item}`) }}</span>
        </label>
        <p v-if="changeItems.length === 0" class="field-hint">{{ t('applications.changesPickOne') }}</p>
      </fieldset>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.list-tools {
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
}
.list-tools :deep(.search) {
  max-width: none;
}
.blocked {
  margin: 0 auto 0 0;
  align-self: center;
  font-size: 13px;
  color: var(--text-muted);
}
[dir='rtl'] .blocked {
  margin: 0 0 0 auto;
}
.choices {
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.choices legend {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 8px;
}
</style>
