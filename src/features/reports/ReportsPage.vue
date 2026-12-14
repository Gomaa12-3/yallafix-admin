<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { decideFaultClaim, dismissReport, listFaultClaims, listReports, recordFinding, takeAction } from '@/api/reports'
import { getRequest } from '@/api/requests'
import type { CustomerReport, FaultClaim, ReportAction, ReportFinding } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useAutoSelect } from '@/composables/useAutoSelect'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SplitView from '@/components/ui/SplitView.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import PhotoTile from '@/components/ui/PhotoTile.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// Customer reports: investigate and record a finding (UC-A19), then dismiss (UC-A20)
// or take action with a reason for each action (UC-A23). Also provider fault claims (UC-A26).
type Tab = 'reports' | 'claims'
type Show = 'open' | 'closed'
type Dialog = 'dismiss' | 'action' | 'atFault' | 'notAtFault'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const { timeAgo, dateTime, date } = useFormat()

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
const isSafety = (item: CustomerReport | FaultClaim) => item.kind === 'report' && item.safety
// Open cases: safety first, then oldest first (UC-A19 step 1). Closed: newest first.
const visible = computed(() =>
  source.value
    .filter((item) => (show.value === 'open') === isOpen(item))
    .sort((a, b) => (show.value === 'open' ? Number(isSafety(b)) - Number(isSafety(a)) || a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt))),
)
const selected = computed(() => source.value.find((item) => item.id === selectedId.value) ?? null)
useAutoSelect(computed(() => visible.value.map((item) => item.id)), selectedId, select)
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

// ----- The request behind the case: timeline, chat and proof of work, loaded when a case is opened -----
const request = useAsync(() => getRequest(selected.value!.requestId))
watch(
  () => selected.value?.requestId,
  (requestId) => {
    if (requestId) request.run()
  },
  { immediate: true },
)
const requestData = computed(() => (request.data.value && request.data.value.id === selected.value?.requestId ? request.data.value : null))

// ----- Finding (UC-A19 step 3) -----
const finding = reactive({ result: '' as '' | ReportFinding['result'], note: '' })
const findingError = ref('')
const savingFinding = ref(false)
watch(selectedId, () => {
  finding.result = ''
  finding.note = ''
  findingError.value = ''
})

async function saveFinding() {
  const report = selectedReport.value
  if (!report || !finding.result) return
  findingError.value = finding.note.trim().length < 5 ? t('reports.findingNoteRequired') : ''
  if (findingError.value) return
  savingFinding.value = true
  try {
    await recordFinding(report.id, finding.result, finding.note.trim())
    toast.show(t('reports.findingSaved'))
    await reports.run()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    savingFinding.value = false
  }
}

// ----- Decisions -----
const dialog = ref<Dialog | null>(null)
const busy = ref(false)
const actions = ref<ReportAction[]>([])
const actionReasons = reactive<Record<string, string>>({})
const showActionErrors = ref(false)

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
const reasonMissing = (action: ReportAction) => (actionReasons[action] ?? '').trim().length < 5

function open(kind: Dialog) {
  actions.value = []
  for (const key of Object.keys(actionReasons)) delete actionReasons[key]
  showActionErrors.value = false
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
  if (kind === 'action') {
    showActionErrors.value = true
    if (actions.value.length === 0 || actions.value.some(reasonMissing)) return
  }
  busy.value = true
  try {
    if (kind === 'dismiss') {
      await dismissReport(item.id, reason)
      toast.show(t('reports.doneDismissed'))
    } else if (kind === 'action') {
      await takeAction(
        item.id,
        actions.value.map((action) => ({ action, reason: actionReasons[action]!.trim() })),
      )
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
              <span class="icon-dot" :class="isSafety(item) && isOpen(item) ? 'danger' : statusTone(item)">
                <AppIcon :name="item.kind === 'report' ? (item.safety ? 'shield' : 'flag') : 'scale'" :size="18" />
              </span>
              <span class="main">
                <span class="title" dir="auto">{{ item.kind === 'report' ? item.reason : item.description }}</span>
                <span class="meta">{{ item.providerName }} · <span class="num">{{ item.requestRef }}</span></span>
              </span>
              <span class="side">
                <StatusPill v-if="isSafety(item) && isOpen(item)" tone="danger" :label="t('reports.safety')" />
                <StatusPill v-else :tone="statusTone(item)" :label="t(`status.${item.status}`)" />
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
            <div class="pills">
              <StatusPill v-if="isSafety(selected)" tone="danger" :label="t('reports.safety')" />
              <StatusPill :tone="statusTone(selected)" :label="t(`status.${selected.status}`)" />
            </div>
          </header>

          <section class="section">
            <h3><AppIcon name="message" :size="18" />{{ t('reports.customerSays') }}</h3>
            <blockquote class="quote" dir="auto">{{ selected.description }}</blockquote>
            <div v-if="selectedReport && selectedReport.photos.length" class="photos">
              <PhotoTile v-for="(src, index) in selectedReport.photos" :key="src" :src="src" :alt="`${t('reports.photos')} ${index + 1}`" />
            </div>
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

          <!-- UC-A19 step 2: all the facts in one place -->
          <section class="section">
            <h3>
              <AppIcon name="clipboard" :size="18" />{{ t('reports.requestRecord') }} ·
              <RouterLink :to="{ name: 'requestDetail', params: { id: selected.requestId } }" class="num">{{ selected.requestRef }}</RouterLink>
            </h3>
            <p v-if="!requestData && request.loading.value" class="hint">{{ t('reports.loadingRequest') }}</p>
            <p v-else-if="!requestData && request.error.value" class="hint">
              {{ t('common.errorTitle') }}.
              <button type="button" class="link-btn" @click="request.run()">{{ t('common.retry') }}</button>
            </p>
            <template v-else-if="requestData">
              <dl class="kv">
                <div>
                  <dt>{{ t('reports.requestStatus') }}</dt>
                  <dd>{{ t(`status.${requestData.status}`) }}</dd>
                </div>
                <div>
                  <dt>{{ t('reports.proofStatus') }}</dt>
                  <dd>{{ requestData.proofOfWork ? (requestData.proofOfWork.result === 'verified' ? t('requests.proofVerified') : t('requests.proofDiscrepancy')) : t('reports.noProof') }}</dd>
                </div>
              </dl>
              <details class="fold">
                <summary>{{ t('requests.timeline') }} ({{ requestData.timeline.length }})</summary>
                <ol class="timeline">
                  <li v-for="entry in requestData.timeline" :key="entry.at + entry.text">
                    <time :datetime="entry.at">{{ dateTime(entry.at) }} · {{ entry.by }}</time>
                    <span dir="auto">{{ entry.text }}</span>
                  </li>
                </ol>
              </details>
              <details class="fold">
                <summary>{{ t('requests.chat') }} ({{ requestData.chat.length }})</summary>
                <p v-if="requestData.chat.length === 0" class="hint">{{ t('requests.noChat') }}</p>
                <ol v-else class="chat">
                  <li v-for="message in requestData.chat" :key="message.at + message.text" class="bubble" :class="message.from">
                    <span class="who">{{ message.from === 'customer' ? requestData.customerName : message.from === 'provider' ? requestData.providerName : t('requests.system') }}</span>
                    <span dir="auto">{{ message.text }}</span>
                  </li>
                </ol>
              </details>
            </template>
          </section>

          <!-- UC-A19 step 3: the finding comes before the outcome -->
          <section v-if="selectedReport" class="section">
            <h3><AppIcon name="search" :size="18" />{{ t('reports.finding') }}</h3>
            <template v-if="selectedReport.finding">
              <p class="note" :class="selectedReport.finding.result === 'breach' ? 'danger' : 'success'">
                <AppIcon :name="selectedReport.finding.result === 'breach' ? 'alert' : 'check'" :size="18" />
                <span>
                  <strong>{{ selectedReport.finding.result === 'breach' ? t('reports.breach') : t('reports.noBreach') }}</strong>
                  — <span dir="auto">{{ selectedReport.finding.note }}</span>
                </span>
              </p>
              <p class="hint">{{ t('reports.findingBy', { name: selectedReport.finding.by, date: date(selectedReport.finding.at) }) }}</p>
              <p v-if="isOpen(selectedReport)" class="hint next">
                {{ selectedReport.finding.result === 'breach' ? t('reports.nextStepAction') : t('reports.nextStepDismiss') }}
              </p>
            </template>
            <form v-else-if="isOpen(selectedReport)" class="finding-form" novalidate @submit.prevent="saveFinding">
              <p class="hint">{{ t('reports.findingFirst') }}</p>
              <fieldset class="choices">
                <legend class="sr-only">{{ t('reports.finding') }}</legend>
                <label class="choice">
                  <input v-model="finding.result" type="radio" name="finding" value="breach" />
                  <span>
                    {{ t('reports.breach') }}
                    <small>{{ t('reports.breachHint') }}</small>
                  </span>
                </label>
                <label class="choice">
                  <input v-model="finding.result" type="radio" name="finding" value="noBreach" />
                  <span>
                    {{ t('reports.noBreach') }}
                    <small>{{ t('reports.noBreachHint') }}</small>
                  </span>
                </label>
              </fieldset>
              <div class="field">
                <label for="finding-note">{{ t('reports.findingNote') }}</label>
                <textarea id="finding-note" v-model="finding.note" rows="3" :aria-invalid="!!findingError" :aria-describedby="findingError ? 'finding-note-error' : undefined" />
                <p v-if="findingError" id="finding-note-error" class="field-error">{{ findingError }}</p>
              </div>
              <button type="submit" class="btn btn-primary" :disabled="!finding.result || savingFinding" :aria-busy="savingFinding">
                {{ savingFinding ? t('common.saving') : t('reports.saveFinding') }}
              </button>
            </form>
          </section>

          <section v-if="selected.resolution" class="section">
            <h3><AppIcon name="check" :size="18" />{{ t('reports.resolution') }}</h3>
            <ul v-if="selected.resolution.actions?.length" class="applied">
              <li v-for="applied in selected.resolution.actions" :key="applied.action">
                <strong>{{ t(`reports.actions.${applied.action}`) }}</strong>
                <span dir="auto">{{ applied.reason }}</span>
              </li>
            </ul>
            <p v-else class="plain" dir="auto">{{ selected.resolution.note }}</p>
            <p class="hint">{{ t('common.decidedOn', { date: dateTime(selected.resolution.at) }) }}</p>
          </section>

          <div v-if="isOpen(selected) && (selected.kind === 'faultClaim' || selected.finding)" class="action-bar">
            <template v-if="selectedReport">
              <button v-if="selectedReport.finding?.result === 'noBreach'" type="button" class="btn btn-primary" @click="open('dismiss')">{{ t('reports.dismiss') }}</button>
              <button v-if="selectedReport.finding?.result === 'breach'" type="button" class="btn btn-primary" @click="open('action')">{{ t('reports.takeAction') }}</button>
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
      :require-reason="dialog !== 'action'"
      :reason-hint="dialog === 'dismiss' ? t('reports.reasonShown') : undefined"
      :busy="busy"
      @close="dialog = null"
      @confirm="confirm"
    >
      <fieldset v-if="dialog === 'action'" class="choices">
        <legend class="sr-only">{{ t('reports.actionBody') }}</legend>
        <div v-for="action in availableActions" :key="action" class="action-block">
          <label class="choice">
            <input v-model="actions" type="checkbox" :value="action" />
            <span>
              {{ t(`reports.actions.${action}`) }}
              <small>{{ actionHint(action) }}</small>
            </span>
          </label>
          <div v-if="actions.includes(action)" class="field action-reason">
            <label :for="`reason-${action}`">{{ t('reports.reasonFor', { action: t(`reports.actions.${action}`) }) }}</label>
            <p class="field-hint">{{ t('reports.reasonShown') }}</p>
            <textarea
              :id="`reason-${action}`"
              v-model="actionReasons[action]"
              rows="2"
              :aria-invalid="showActionErrors && reasonMissing(action)"
              :aria-describedby="showActionErrors && reasonMissing(action) ? `reason-${action}-error` : undefined"
            />
            <p v-if="showActionErrors && reasonMissing(action)" :id="`reason-${action}-error`" class="field-error">{{ t('common.reasonRequired') }}</p>
          </div>
        </div>
        <p v-if="showActionErrors && actions.length === 0" class="field-error">{{ t('reports.pickOne') }}</p>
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
.pills {
  display: flex;
  gap: 6px;
}
.quote {
  margin: 0;
  padding: 12px 16px;
  border-inline-start: 3px solid var(--border-strong);
  background: var(--page);
}
.plain {
  margin: 0;
}
.hint {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.hint.next {
  font-weight: 600;
  color: var(--text);
}
.link-btn {
  border: 0;
  background: none;
  color: var(--brand-blue);
  font-weight: 700;
  text-decoration: underline;
  padding: 0;
}
.fold summary {
  cursor: pointer;
  font-weight: 600;
  font-size: 14px;
  color: var(--brand-blue);
  width: fit-content;
  margin-bottom: 10px;
}
.chat {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.bubble {
  display: grid;
  gap: 2px;
  max-width: 85%;
  padding: 8px 12px;
  border-radius: 14px;
  background: var(--surface-muted);
  font-size: 14px;
}
.bubble.provider {
  justify-self: end;
  background: var(--brand-blue-soft);
}
.bubble.system {
  justify-self: center;
  background: transparent;
  border: 1px dashed var(--border-strong);
}
.bubble .who {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
}
.finding-form {
  display: grid;
  gap: 12px;
}
.finding-form .btn {
  justify-self: start;
}
.choices {
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.action-block {
  display: grid;
  gap: 8px;
}
.action-reason {
  padding-inline-start: 28px;
}
.applied {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.applied li {
  display: grid;
  gap: 2px;
  padding: 10px 12px;
  border-radius: var(--radius);
  background: var(--page);
}
</style>
