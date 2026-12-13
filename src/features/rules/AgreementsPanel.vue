<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { listAgreements, publishAgreement } from '@/api/rules'
import type { AgreementVersion } from '@/api/types'
import { ApiError } from '@/api/http'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import StateMessage from '@/components/ui/StateMessage.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { localDateInput } from '@/utils/dates'

// Agreement versions (UC-A25). The admin uploads the new text (or a PDF) with an effective date.
// Every user of that type must e-sign it at their next login. Old versions stay as evidence.
type Kind = AgreementVersion['kind']
const { t } = useI18n()
const toast = useToastStore()
const { date, number } = useFormat()

const agreements = useAsync(listAgreements)
onMounted(agreements.run)

const kinds: Kind[] = ['provider', 'customer']
const versionsOf = (kind: Kind) => (agreements.data.value ?? []).filter((a) => a.kind === kind).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
const signedPercent = (a: AgreementVersion) => (a.totalUsers ? Math.round((a.signed / a.totalUsers) * 100) : 0)

// ----- Read a version -----
const reading = ref<AgreementVersion | null>(null)

// ----- Publish -----
const open = ref(false)
const busy = ref(false)
const kind = ref<Kind>('provider')
const effective = ref('')
const text = ref('')
const file = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const showErrors = ref(false)
const fileError = ref('')

const tomorrow = () => localDateInput(1)
const dateOk = computed(() => !!effective.value && effective.value >= tomorrow())
const contentOk = computed(() => text.value.trim().length > 0 || !!file.value)

function start(k: Kind) {
  kind.value = k
  effective.value = tomorrow()
  text.value = ''
  file.value = null
  fileError.value = ''
  showErrors.value = false
  open.value = true
}

function onFile(event: Event) {
  const picked = (event.target as HTMLInputElement).files?.[0] ?? null
  fileError.value = ''
  if (picked && picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
    fileError.value = t('rules.fileWrongType')
    file.value = null
    if (fileInput.value) fileInput.value.value = ''
    return
  }
  file.value = picked
}

function clearFile() {
  file.value = null
  if (fileInput.value) fileInput.value.value = ''
}

async function confirm(summary: string) {
  showErrors.value = true
  if (!dateOk.value || !contentOk.value) return
  busy.value = true
  try {
    await publishAgreement({ kind: kind.value, effectiveFrom: new Date(effective.value).toISOString(), summary, text: text.value, file: file.value })
    open.value = false
    toast.show(t('rules.published'))
    await agreements.run()
  } catch (error) {
    if (error instanceof ApiError && error.status === 422 && error.code !== 'empty_text' && error.code !== 'past_date') fileError.value = error.message
    toast.show(error instanceof ApiError && error.code === 'empty_text' ? t('rules.textRequired') : t('common.actionFailed'), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div v-if="agreements.error.value && !agreements.data.value" class="card">
    <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="agreements.run()" />
  </div>
  <div v-else-if="!agreements.data.value" class="grid" aria-busy="true">
    <div v-for="n in 2" :key="n" class="skeleton" style="height: 280px; border-radius: var(--radius-lg)" />
  </div>
  <div v-else class="grid">
    <section v-for="k in kinds" :key="k" class="card agreement" :aria-labelledby="`agr-${k}`">
      <header class="agr-head">
        <h2 :id="`agr-${k}`"><AppIcon name="file" :size="20" />{{ t(`rules.agreementKinds.${k}`) }}</h2>
        <button type="button" class="btn btn-sm" @click="start(k)">
          <AppIcon name="plus" :size="16" />
          {{ t('rules.publish') }}
        </button>
      </header>

      <template v-if="versionsOf(k)[0]">
        <div class="current">
          <p class="label">{{ t('rules.current') }}</p>
          <p class="version num">{{ versionsOf(k)[0]!.version }}</p>
          <p class="meta">{{ t('rules.effective', { date: date(versionsOf(k)[0]!.effectiveFrom) }) }}</p>
          <div class="progress" role="progressbar" :aria-valuenow="signedPercent(versionsOf(k)[0]!)" aria-valuemin="0" aria-valuemax="100" :aria-label="t('rules.signedCount', { signed: number(versionsOf(k)[0]!.signed), total: number(versionsOf(k)[0]!.totalUsers) })">
            <span :style="{ width: `${signedPercent(versionsOf(k)[0]!)}%` }" />
          </div>
          <p class="meta">{{ t('rules.signedCount', { signed: number(versionsOf(k)[0]!.signed), total: number(versionsOf(k)[0]!.totalUsers) }) }}</p>
        </div>

        <h3 class="history-title">{{ t('rules.history') }}</h3>
        <ol class="timeline">
          <li v-for="version in versionsOf(k)" :key="version.id">
            <time :datetime="version.effectiveFrom">
              {{ version.version }} · {{ t('rules.effective', { date: date(version.effectiveFrom) }) }} · {{ t('rules.publishedBy', { name: version.publishedBy }) }}
            </time>
            <span dir="auto">{{ version.summary }}</span>
            <span class="links">
              <button v-if="version.text" type="button" class="link-btn" @click="reading = version">
                {{ t('rules.readText') }}<span class="sr-only"> {{ version.version }}</span>
              </button>
              <a v-if="version.fileUrl" :href="version.fileUrl" target="_blank" rel="noopener" class="link-btn">
                {{ t('rules.openFile') }}<span class="sr-only"> {{ version.version }}</span>
              </a>
            </span>
          </li>
        </ol>
      </template>
    </section>
  </div>

  <AppDialog :open="!!reading" :title="reading ? `${t(`rules.agreementKinds.${reading.kind}`)} ${reading.version}` : ''" wide @close="reading = null">
    <pre v-if="reading" class="agreement-text" dir="auto">{{ reading.text }}</pre>
  </AppDialog>

  <ConfirmDialog
    :open="open"
    :title="t('rules.publishTitle')"
    :message="t('rules.publishBody')"
    :confirm-label="t('rules.publish')"
    :require-reason="true"
    :reason-label="t('rules.summary')"
    :busy="busy"
    @close="open = false"
    @confirm="confirm"
  >
    <div class="field">
      <label for="agr-kind">{{ t('rules.kind') }}</label>
      <select id="agr-kind" v-model="kind">
        <option v-for="k in kinds" :key="k" :value="k">{{ t(`rules.agreementKinds.${k}`) }}</option>
      </select>
    </div>
    <div class="field">
      <label for="agr-date">{{ t('rules.effectiveFrom') }}</label>
      <input id="agr-date" v-model="effective" type="date" :min="tomorrow()" :aria-invalid="showErrors && !dateOk" />
      <p v-if="showErrors && !dateOk" class="field-error">{{ t('rules.dateRequired') }}</p>
    </div>
    <div class="field">
      <label for="agr-text">{{ t('rules.textLabel') }}</label>
      <p class="field-hint">{{ t('rules.textHint') }}</p>
      <textarea id="agr-text" v-model="text" rows="7" dir="auto" :aria-invalid="showErrors && !contentOk" :aria-describedby="showErrors && !contentOk ? 'agr-text-error' : undefined" />
      <p v-if="showErrors && !contentOk" id="agr-text-error" class="field-error">{{ t('rules.textRequired') }}</p>
    </div>
    <div class="field">
      <label for="agr-file">{{ t('rules.fileLabel') }}</label>
      <p class="field-hint">{{ t('rules.fileHint') }}</p>
      <input id="agr-file" ref="fileInput" type="file" accept="application/pdf,.pdf" class="file-input" :aria-invalid="!!fileError" @change="onFile" />
      <p v-if="file" class="file-chosen">
        <AppIcon name="file" :size="16" />
        <span dir="auto">{{ file.name }}</span>
        <button type="button" class="link-btn" @click="clearFile">{{ t('rules.removeFile') }}</button>
      </p>
      <p v-if="fileError" class="field-error">{{ fileError }}</p>
    </div>
  </ConfirmDialog>
</template>

<style scoped>
.grid {
  display: grid;
  gap: 16px;
  align-items: start;
}
@media (min-width: 1000px) {
  .grid {
    grid-template-columns: 1fr 1fr;
  }
}
.agreement {
  display: grid;
  gap: 16px;
  padding: 20px;
}
.agr-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.agr-head h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  font-weight: 650;
}
.current {
  display: grid;
  gap: 4px;
  padding: 16px;
  border-radius: var(--radius);
  background: var(--page);
}
.label {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.version {
  margin: 0;
  font-size: 30px;
  font-weight: 600;
}
.meta {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.progress {
  height: 8px;
  margin: 8px 0 2px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}
.progress span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--success);
}
.history-title {
  font-size: 14px;
  font-weight: 650;
}
.links {
  display: flex;
  gap: 12px;
  margin-top: 2px;
}
.link-btn {
  border: 0;
  background: none;
  padding: 0;
  color: var(--brand-blue);
  font-size: 13px;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
.agreement-text {
  margin: 0;
  white-space: pre-wrap;
  font-family: var(--font);
  font-size: 15px;
  line-height: 1.7;
}
.file-input {
  min-height: 0;
  padding: 8px 0;
  border: 0;
}
.file-chosen {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 14px;
}
</style>
