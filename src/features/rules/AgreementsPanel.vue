<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { listAgreements, publishAgreement } from '@/api/rules'
import type { AgreementVersion } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import StateMessage from '@/components/ui/StateMessage.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { localDateInput } from '@/utils/dates'

// Agreement versions (UC-A25). A new version must be e-signed by every user at their next login.
type Kind = AgreementVersion['kind']
const { t } = useI18n()
const toast = useToastStore()
const { date, number } = useFormat()

const agreements = useAsync(listAgreements)
onMounted(agreements.run)

const kinds: Kind[] = ['provider', 'customer']
const versionsOf = (kind: Kind) => (agreements.data.value ?? []).filter((a) => a.kind === kind).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
const signedPercent = (a: AgreementVersion) => (a.totalUsers ? Math.round((a.signed / a.totalUsers) * 100) : 0)

const open = ref(false)
const busy = ref(false)
const kind = ref<Kind>('provider')
const effective = ref('')
const tomorrow = () => localDateInput(1)
const dateOk = computed(() => !!effective.value && effective.value >= tomorrow())
const showDateError = ref(false)

function start(k: Kind) {
  kind.value = k
  effective.value = tomorrow()
  showDateError.value = false
  open.value = true
}

async function confirm(summary: string) {
  if (!dateOk.value) {
    showDateError.value = true
    return
  }
  busy.value = true
  try {
    await publishAgreement(kind.value, new Date(effective.value).toISOString(), summary)
    open.value = false
    toast.show(t('rules.published'))
    await agreements.run()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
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
            <time :datetime="version.effectiveFrom">{{ version.version }} · {{ t('rules.effective', { date: date(version.effectiveFrom) }) }}</time>
            {{ version.summary }}
          </li>
        </ol>
      </template>
    </section>
  </div>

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
      <input id="agr-date" v-model="effective" type="date" :min="tomorrow()" :aria-invalid="showDateError && !dateOk" />
      <p v-if="showDateError && !dateOk" class="field-error">{{ t('rules.dateRequired') }}</p>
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
</style>
