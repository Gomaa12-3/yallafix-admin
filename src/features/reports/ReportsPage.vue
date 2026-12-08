<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { decideFaultClaim, dismissReport, listFaultClaims, listReports, takeAction } from '@/api/reports'
import type { CustomerReport, FaultClaim, ReportAction } from '@/api/types'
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

// Customer reports (UC-A19 investigate, UC-A20 dismiss, UC-A23 take action)
// and provider fault claims (UC-A26)
type Tab = 'reports' | 'claims'
type Show = 'open' | 'closed'
type Dialog = 'dismiss' | 'action' | 'atFault' | 'notAtFault'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const { timeAgo, dateTime } = useFormat()

const reports = useAsync(listReports)
const claims = useAsync(listFaultClaims)
onMounted(() => {
  reports.run()
  claims.run()
})

const tab = ref<Tab>(route.query.tab === 'claims' ? 'claims' : 'reports')
const show = ref<Show>('open')
const selectedId = computed(() => (typeof route.query.id === 'string' ? route.query.id : null))
function select(id: string | null) {
  router.replace({ query: { tab: tab.value, id: id ?? undefined } })
}
watch([tab, show], () => select(null))

const isOpen = (item: CustomerReport | FaultClaim) => (item.kind === 'report' ? item.status === 'underReview' : item.status === 'open')
const source = computed<(CustomerReport | FaultClaim)[]>(() => (tab.value === 'reports' ? reports.data.value ?? [] : claims.data.value ?? []))
const current = computed(() => (tab.value === 'reports' ? reports : claims))
const visible = computed(() => source.value.filter((item) => (show.value === 'open') === isOpen(item)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
const selected = computed(() => source.value.find((item) => item.id === selectedId.value) ?? null)
const selectedReport = computed(() => (selected.value?.kind === 'report' ? selected.value : null))

const tabs = computed(() => [
  { value: 'reports' as const, label: t('reports.tabReports'), count: reports.data.value?.filter(isOpen).length },
  { value: 'claims' as const, label: t('reports.tabClaims'), count: claims.data.value?.filter(isOpen).length },
])
const showTabs = computed(() => [
  { value: 'open' as const, label: t('common.open') },
  { value: 'closed' as const, label: t('common.closed') },
])

const statusTone = (item: CustomerReport | FaultClaim) => {
  if (isOpen(item)) return 'warning'
  if (item.status === 'actionTaken' || item.status === 'atFault') return 'danger'
  return 'neutral'
}

// ----- Decisions -----
const dialog = ref<Dialog | null>(null)
const busy = ref(false)
const actions = ref<ReportAction[]>([])
const availableActions = computed<ReportAction[]>(() => {
  const report = selectedReport.value
  if (!report) return []
  const list: ReportAction[] = []
  if (report.providerRecord.status !== 'removed') list.push('warning')
  if (report.providerRecord.status === 'active') list.push('suspend')
  if (report.providerRecord.status !== 'removed') list.push('remove')
  if (report.hasReview) list.push('removeReview')
  return list
})
function actionHint(action: ReportAction) {
  const record = selectedReport.value?.providerRecord
  if (action === 'warning' && record) return t('reports.warningHint', { n: record.warnings, max: record.warningLimit })
  if (action === 'suspend') return t('reports.suspendHint')
  if (action === 'remove') return t('reports.removeHint')
  return t('reports.removeReviewHint')
}

function open(kind: Dialog) {
  actions.value = []
  dialog.value = kind
}

const dialogTitle = computed(() => {
  if (dialog.value === 'dismiss') return t('reports.dismissTitle')
  if (dialog.value === 'action') return t('reports.actionTitle', { name: selected.value?.providerName ?? '' })
  if (dialog.value === 'atFault') return t('reports.atFaultTitle')
  return t('reports.notAtFaultTitle')
})
const dialogMessage = computed(() => (dialog.value === 'dismiss' ? t('reports.dismissBody') : dialog.value === 'action' ? t('reports.actionBody') : t('reports.claimBody')))
const confirmLabel = computed(() => (dialog.value === 'dismiss' ? t('reports.dismiss') : dialog.value === 'action' ? t('reports.takeAction') : dialog.value === 'atFault' ? t('reports.atFault') : t('reports.notAtFault')))

async function confirm(reason: string) {
  const item = selected.value
  const kind = dialog.value
  if (!item || !kind) return
  busy.value = true
  try {
    if (kind === 'dismiss') {
      await dismissReport(item.id, reason)
      toast.show(t('reports.doneDismissed'))
    } else if (kind === 'action') {
      await takeAction(item.id, actions.value, reason)
      toast.show(t('reports.doneAction', { name: item.providerName }))
    } else {
      await decideFaultClaim(item.id, kind === 'atFault', reason)
      toast.show(t('reports.doneClaim'))
    }
    dialog.value = null
    await current.value.run()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <PageHeader :title="t('reports.title')" :subtitle="t('reports.subtitle')" />
    <TabBar v-model="tab" :tabs="tabs" :label="t('reports.tabsLabel')" />

    <div v-if="current.error.value && !current.data.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="current.run()" />
    </div>

    <SplitView v-else :has-selection="!!selected" :list-label="tab === 'reports' ? t('reports.tabReports') : t('reports.tabClaims')" @back="select(null)">
      <template #list>
        <div class="list-tools">
          <TabBar v-model="show" :tabs="showTabs" :label="t('reports.showLabel')" class="mini-tabs" />
        </div>
        <LoadingRows v-if="!current.data.value" />
        <StateMessage
          v-else-if="visible.length === 0"
          kind="empty"
          :title="tab === 'reports' ? t('reports.emptyTitle') : t('reports.emptyClaimsTitle')"
          :body="tab === 'reports' ? t('reports.emptyBody') : t('reports.emptyClaimsBody')"
        />
        <ul v-else class="list-items">
          <li v-for="(item, index) in visible" :key="item.id" class="rise" :style="{ '--i': index }">
            <button type="button" class="list-item" :class="{ selected: item.id === selectedId }" :aria-current="item.id === selectedId ? 'true' : undefined" @click="select(item.id)">
              <span class="icon-dot" :class="statusTone(item)">
                <AppIcon :name="item.kind === 'report' ? 'flag' : 'scale'" :size="18" />
              </span>
              <span class="main">
                <span class="title" dir="auto">{{ item.kind === 'report' ? item.reason : item.description }}</span>
                <span class="meta">{{ item.providerName }} · <span class="num">{{ item.requestRef }}</span></span>
              </span>
              <span class="side">
                <StatusPill :tone="statusTone(item)" :label="t(`status.${item.status}`)" />
                {{ timeAgo(item.createdAt) }}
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
              <h2 dir="auto">{{ selected.kind === 'report' ? selected.reason : t('reports.tabClaims') }}</h2>
              <p class="meta">{{ selected.customerName }} · {{ dateTime(selected.createdAt) }}</p>
            </div>
            <StatusPill :tone="statusTone(selected)" :label="t(`status.${selected.status}`)" />
          </header>

          <section class="section">
            <h3><AppIcon name="message" :size="18" />{{ t('reports.customerSays') }}</h3>
            <blockquote class="quote" dir="auto">{{ selected.description }}</blockquote>
            <p class="plain">
              {{ t('reports.request') }}:
              <RouterLink :to="{ name: 'requestDetail', params: { id: selected.requestId } }" class="num">{{ selected.requestRef }}</RouterLink>
            </p>
          </section>

          <section class="section">
            <h3><AppIcon name="users" :size="18" />{{ t('reports.providerRecord') }}</h3>
            <dl class="kv">
              <div>
                <dt>{{ t('requests.provider') }}</dt>
                <dd>
                  <RouterLink :to="{ name: 'providerDetail', params: { id: selected.providerId } }">{{ selected.providerName }}</RouterLink>
                </dd>
              </div>
              <div>
                <dt>{{ t('reports.warnings') }}</dt>
                <dd class="tnum">{{ t('providers.warningsCount', { n: selected.providerRecord.warnings, max: selected.providerRecord.warningLimit }) }}</dd>
              </div>
              <div>
                <dt>{{ t('reports.earlierReports') }}</dt>
                <dd class="tnum">{{ selected.providerRecord.earlierReports }}</dd>
              </div>
              <div>
                <dt>{{ t('reports.accountStatus') }}</dt>
                <dd>{{ t(`status.${selected.providerRecord.status}`) }}</dd>
              </div>
            </dl>
          </section>

          <section v-if="selected.resolution" class="section">
            <h3><AppIcon name="check" :size="18" />{{ t('reports.resolution') }}</h3>
            <p class="plain" dir="auto">{{ selected.resolution.note }}</p>
            <p v-if="selected.resolution.actions?.length" class="plain">
              {{ t('reports.actionsApplied') }}: {{ selected.resolution.actions.map((a) => t(`reports.actions.${a}`)).join(', ') }}
            </p>
            <p class="plain muted">{{ t('common.decidedOn', { date: dateTime(selected.resolution.at) }) }}</p>
          </section>

          <div v-if="isOpen(selected)" class="action-bar">
            <template v-if="selected.kind === 'report'">
              <button type="button" class="btn" @click="open('dismiss')">{{ t('reports.dismiss') }}</button>
              <button type="button" class="btn btn-primary" @click="open('action')">{{ t('reports.takeAction') }}</button>
            </template>
            <template v-else>
              <button type="button" class="btn" @click="open('notAtFault')">{{ t('reports.notAtFault') }}</button>
              <button type="button" class="btn btn-primary" @click="open('atFault')">{{ t('reports.atFault') }}</button>
            </template>
          </div>
        </article>
      </template>
    </SplitView>

    <ConfirmDialog
      :open="dialog !== null"
      :title="dialogTitle"
      :message="dialogMessage"
      :confirm-label="confirmLabel"
      :tone="dialog === 'action' && (actions.includes('remove') || actions.includes('suspend')) ? 'danger' : 'primary'"
      :require-reason="true"
      :reason-hint="dialog === 'action' || dialog === 'dismiss' ? t('reports.reasonShown') : undefined"
      :busy="busy"
      :can-confirm="dialog !== 'action' || actions.length > 0"
      @close="dialog = null"
      @confirm="confirm"
    >
      <fieldset v-if="dialog === 'action'" class="choices">
        <legend class="sr-only">{{ t('reports.actionBody') }}</legend>
        <label v-for="action in availableActions" :key="action" class="choice">
          <input v-model="actions" type="checkbox" :value="action" />
          <span>
            {{ t(`reports.actions.${action}`) }}
            <small>{{ actionHint(action) }}</small>
          </span>
        </label>
        <p v-if="actions.length === 0" class="field-hint">{{ t('reports.pickOne') }}</p>
      </fieldset>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.list-tools {
  padding: 4px 12px 0;
}
.mini-tabs {
  border-bottom: 0;
}
.icon-dot {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--surface-muted);
  color: var(--text-muted);
}
.icon-dot.warning {
  background: var(--warning-bg);
  color: var(--warning);
}
.icon-dot.danger {
  background: var(--danger-bg);
  color: var(--danger);
}
.quote {
  margin: 0;
  padding: 12px 16px;
  border-inline-start: 3px solid var(--border-strong);
  background: var(--page);
  border-radius: 0;
}
.plain {
  margin: 0;
}
.muted {
  color: var(--text-muted);
  font-size: 13px;
}
.choices {
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
</style>
