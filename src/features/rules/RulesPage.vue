<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { listRules, saveRules } from '@/api/rules'
import type { BusinessRule, RuleChange, RuleGroup } from '@/api/types'
import { ApiError } from '@/api/http'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { localDateInput } from '@/utils/dates'
import AgreementsPanel from './AgreementsPanel.vue'
import RuleHistoryDialog from './RuleHistoryDialog.vue'

// Business rules (UC-A22): every amount, time limit and threshold, PRM-01 to PRM-21.
// Edits are collected first, then saved together with one reason and an effective date.
type Tab = 'rules' | 'agreements'
const { t, locale } = useI18n()
const toast = useToastStore()
const { date, number } = useFormat()

const tab = ref<Tab>('rules')
const tabs = computed(() => [
  { value: 'rules' as const, label: t('rules.tabRules') },
  { value: 'agreements' as const, label: t('rules.tabAgreements') },
])

const rules = useAsync(listRules)
onMounted(rules.run)

const groups: RuleGroup[] = ['payments', 'timing', 'discipline', 'quality', 'security', 'uploads']
const byGroup = (group: RuleGroup) => (rules.data.value ?? []).filter((rule) => rule.group === group).sort((a, b) => a.code.localeCompare(b.code))

// Edited values, keyed "PRM-01.value"
const edits = reactive<Record<string, number | ''>>({})
const keyOf = (rule: BusinessRule, fieldKey: string) => `${rule.code}.${fieldKey}`
const valueOf = (rule: BusinessRule, fieldKey: string) => {
  const key = keyOf(rule, fieldKey)
  return key in edits ? edits[key] : rule.fields.find((f) => f.key === fieldKey)!.value
}
function setValue(rule: BusinessRule, fieldKey: string, raw: string) {
  const original = rule.fields.find((f) => f.key === fieldKey)!.value
  const value = raw === '' ? '' : Number(raw)
  const key = keyOf(rule, fieldKey)
  if (value === original) delete edits[key]
  else edits[key] = value
}
function errorOf(rule: BusinessRule, fieldKey: string) {
  const field = rule.fields.find((f) => f.key === fieldKey)!
  const value = valueOf(rule, fieldKey)
  if (value === '' || !Number.isFinite(value) || value < field.min || value > field.max) return t('rules.outOfRange', { min: number(field.min), max: number(field.max) })
  return ''
}

const changes = computed<(RuleChange & { version: number })[]>(() =>
  Object.entries(edits).map(([key, value]) => {
    const [code, fieldKey] = key.split('.') as [string, string]
    // The version the admin was looking at, so the server can refuse a stale save (UC-A22 A2)
    const version = rules.data.value?.find((rule) => rule.code === code)?.version ?? 0
    return { code, key: fieldKey, value: Number(value), version }
  }),
)
const hasErrors = computed(() => (rules.data.value ?? []).some((rule) => rule.fields.some((f) => errorOf(rule, f.key))))
const isChanged = (rule: BusinessRule) => rule.fields.some((f) => keyOf(rule, f.key) in edits)

function discard() {
  for (const key of Object.keys(edits)) delete edits[key]
}

// Warn before leaving the page with unsaved changes, in the app's own window
const leaveOpen = ref(false)
let leaveAnswer: ((leave: boolean) => void) | null = null
onBeforeRouteLeave(() => {
  if (changes.value.length === 0) return true
  leaveOpen.value = true
  return new Promise<boolean>((resolve) => {
    leaveAnswer = resolve
  })
})
function answerLeave(leave: boolean) {
  leaveOpen.value = false
  leaveAnswer?.(leave)
  leaveAnswer = null
}
// Closing the tab or reloading can only use the browser's own warning
function onBeforeUnload(event: BeforeUnloadEvent) {
  if (changes.value.length === 0) return
  event.preventDefault()
  event.returnValue = ''
}
onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

const unitLabel = (unit: string) => t(`rules.units.${unit}`)
const fieldLabel = (rule: BusinessRule, fieldKey: string) => (fieldKey === 'value' ? t(`rules.params.${rule.code}`) : t(`rules.fields.${fieldKey}`))

// ----- History -----
const historyCode = ref<string | null>(null)

// ----- Save -----
const saveOpen = ref(false)
const saving = ref(false)
const today = () => localDateInput()
const effectiveFrom = ref(today())
function openSave() {
  if (hasErrors.value) {
    toast.show(t('rules.fixErrors'), 'error')
    return
  }
  effectiveFrom.value = today()
  saveOpen.value = true
}
async function confirmSave(reason: string) {
  saving.value = true
  try {
    await saveRules(changes.value, reason, new Date(effectiveFrom.value).toISOString())
    discard()
    saveOpen.value = false
    toast.show(t('rules.saved'))
    await rules.run()
  } catch (error) {
    if (error instanceof ApiError && error.code === 'stale') {
      // Another admin saved first: load the latest values, keep this admin's edits so they can re-check them
      saveOpen.value = false
      toast.show(t('rules.stale'), 'error')
      await rules.run()
    } else {
      toast.show(error instanceof ApiError && error.code === 'out_of_range' ? t('rules.fixErrors') : t('common.actionFailed'), 'error')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page" :class="{ 'has-bar': changes.length > 0 }">
    <PageHeader :title="t('rules.title')" :subtitle="t('rules.subtitle')" />
    <TabBar v-model="tab" :tabs="tabs" :label="t('rules.tabsLabel')" />

    <AgreementsPanel v-if="tab === 'agreements'" />

    <template v-else>
      <div v-if="rules.error.value && !rules.data.value" class="card">
        <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="rules.run()" />
      </div>
      <div v-else-if="!rules.data.value" class="groups" aria-busy="true">
        <div v-for="n in 3" :key="n" class="skeleton group-skeleton" />
      </div>
      <div v-else class="groups">
        <section v-for="group in groups" :key="group" class="card group" :aria-labelledby="`group-${group}`">
          <h2 :id="`group-${group}`">{{ t(`rules.groups.${group}`) }}</h2>
          <ul class="rules">
            <li v-for="rule in byGroup(group)" :key="rule.code" class="rule" :class="{ changed: isChanged(rule) }">
              <div class="rule-info">
                <p class="rule-name">
                  {{ t(`rules.params.${rule.code}`) }}
                  <span class="code num">{{ rule.code }}</span>
                  <span v-if="rule.proposed" class="proposed-tag" :title="t('rules.proposedHint')">{{ t('rules.proposed') }}</span>
                  <span v-if="isChanged(rule)" class="changed-tag">{{ t('rules.changed') }}</span>
                </p>
                <p class="rule-meta">
                  {{ t('rules.inForce', { date: date(rule.effectiveFrom), name: rule.setBy }) }} ·
                  {{ t('rules.usedIn', { list: rule.usedIn.join(', ') }) }} ·
                  <button type="button" class="link-btn" @click="historyCode = rule.code">
                    {{ t('rules.showHistory') }}<span class="sr-only">: {{ t(`rules.params.${rule.code}`) }}</span>
                  </button>
                </p>
              </div>

              <div v-if="rule.readOnly" class="readonly">
                <AppIcon name="lock" :size="16" />
                <span>{{ t('rules.readOnly') }}</span>
                <RouterLink :to="{ name: 'categories' }">{{ t('rules.openCategories') }}</RouterLink>
              </div>
              <div v-else class="fields">
                <div v-for="field in rule.fields" :key="field.key" class="field rule-field">
                  <label :for="keyOf(rule, field.key)" :class="{ 'sr-only': field.key === 'value' }">{{ fieldLabel(rule, field.key) }}</label>
                  <div class="with-unit">
                    <input
                      :id="keyOf(rule, field.key)"
                      type="number"
                      inputmode="decimal"
                      :min="field.min"
                      :max="field.max"
                      :step="field.step ?? 1"
                      :value="valueOf(rule, field.key)"
                      :aria-invalid="!!errorOf(rule, field.key)"
                      :aria-describedby="`${keyOf(rule, field.key)}-help`"
                      :lang="locale"
                      @input="setValue(rule, field.key, ($event.target as HTMLInputElement).value)"
                    />
                    <span v-if="unitLabel(field.unit)" class="unit">{{ unitLabel(field.unit) }}</span>
                  </div>
                  <p :id="`${keyOf(rule, field.key)}-help`" :class="errorOf(rule, field.key) ? 'field-error' : 'field-hint'">
                    {{ errorOf(rule, field.key) || t('rules.range', { min: number(field.min), max: number(field.max) }) }}
                  </p>
                </div>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <Transition name="bar">
        <div v-if="changes.length > 0" class="save-bar" role="region" :aria-label="t('rules.review')">
          <span class="pending">{{ t('rules.pending', changes.length) }}</span>
          <div class="save-actions">
            <button type="button" class="btn" @click="discard">{{ t('rules.discard') }}</button>
            <button type="button" class="btn btn-primary" @click="openSave">{{ t('rules.review') }}</button>
          </div>
        </div>
      </Transition>
    </template>

    <RuleHistoryDialog :code="historyCode" @close="historyCode = null" />

    <ConfirmDialog
      :open="leaveOpen"
      :title="t('session.leaveTitle')"
      :message="`${t('rules.pending', changes.length)}. ${t('session.leaveBody')}`"
      :confirm-label="t('session.leave')"
      :cancel-label="t('session.keepEditing')"
      tone="danger"
      @close="answerLeave(false)"
      @confirm="answerLeave(true)"
    />

    <ConfirmDialog
      :open="saveOpen"
      :title="t('rules.saveTitle', { n: changes.length })"
      :message="t('rules.saveBody')"
      :confirm-label="t('common.save')"
      :require-reason="true"
      :reason-label="t('rules.reasonLabel')"
      :busy="saving"
      :can-confirm="effectiveFrom >= today()"
      @close="saveOpen = false"
      @confirm="confirmSave"
    >
      <ul class="change-list">
        <li v-for="change in changes" :key="change.code + change.key">
          <span>{{ t(`rules.params.${change.code}`) }}<template v-if="change.key !== 'value'"> · {{ t(`rules.fields.${change.key}`) }}</template></span>
          <strong class="tnum">{{ number(change.value) }}</strong>
        </li>
      </ul>
      <div class="field">
        <label for="effective">{{ t('rules.effectiveFrom') }}</label>
        <p class="field-hint">{{ t('rules.effectiveHint') }}</p>
        <input id="effective" v-model="effectiveFrom" type="date" :min="today()" />
      </div>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.page.has-bar {
  padding-bottom: 80px;
}
.groups {
  display: grid;
  gap: 16px;
}
.group-skeleton {
  height: 220px;
  border-radius: var(--radius-lg);
}
.group {
  overflow: hidden;
}
.group h2 {
  padding: 16px 20px;
  font-size: 17px;
  font-weight: 650;
  border-bottom: 1px solid var(--border);
}
.rules {
  list-style: none;
  margin: 0;
  padding: 0;
}
.rule {
  display: grid;
  gap: 12px;
  padding: 16px 20px;
}
.rule + .rule {
  border-top: 1px solid var(--border);
}
.rule.changed {
  background: var(--highlight-bg);
  box-shadow: inset 3px 0 0 var(--action);
}
[dir='rtl'] .rule.changed {
  box-shadow: inset -3px 0 0 var(--action);
}
@media (min-width: 900px) {
  .rule {
    grid-template-columns: minmax(0, 1fr) minmax(260px, auto);
    align-items: start;
  }
}
.rule-name {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}
.code {
  font-size: 11px;
  padding: 1px 7px;
  border-radius: 6px;
  background: var(--surface-muted);
  color: var(--text-muted);
  font-weight: 500;
}
.changed-tag {
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--action);
  color: var(--on-action);
}
.proposed-tag {
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  border: 1px dashed var(--warning);
  color: var(--warning);
}
.rule-meta {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--text-muted);
}
.fields {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.rule-field {
  gap: 4px;
}
.rule-field label {
  font-size: 13px;
}
.with-unit {
  display: flex;
  align-items: center;
  gap: 8px;
}
.with-unit input {
  width: 120px;
  font-variant-numeric: tabular-nums;
}
.unit {
  font-size: 14px;
  color: var(--text-muted);
  white-space: nowrap;
}
.rule-field .field-hint,
.rule-field .field-error {
  margin: 0;
  font-size: 12px;
}
.readonly {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-muted);
}
.save-bar {
  position: fixed;
  z-index: 25;
  bottom: 16px;
  inset-inline: 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: var(--radius-lg);
  background: var(--inverse);
  color: var(--on-inverse);
  box-shadow: 0 16px 40px -16px rgba(0, 0, 0, 0.45);
}
@media (min-width: 1024px) {
  .save-bar {
    inset-inline-start: calc(264px + 32px);
    inset-inline-end: 32px;
    max-width: 1216px;
  }
}
.pending {
  font-weight: 600;
}
.save-actions {
  display: flex;
  gap: 8px;
}
.save-actions .btn:not(.btn-primary) {
  background: transparent;
  color: var(--on-inverse);
  border-color: color-mix(in srgb, var(--on-inverse) 35%, transparent);
}
.save-actions .btn-primary {
  background: var(--on-inverse);
  color: var(--inverse);
  border-color: var(--on-inverse);
}
.bar-enter-active,
.bar-leave-active {
  transition:
    opacity var(--dur-base) var(--ease-out),
    transform var(--dur-base) var(--ease-out);
}
.bar-enter-from,
.bar-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
.link-btn {
  border: 0;
  background: none;
  padding: 0;
  color: var(--select);
  font-size: inherit;
  font-weight: 600;
  text-decoration: underline;
}
.change-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}
.change-list li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border-radius: var(--radius);
  background: var(--page);
  font-size: 14px;
}
</style>
