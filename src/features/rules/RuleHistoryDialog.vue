<script setup lang="ts">
import { watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getRuleHistory } from '@/api/rules'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import AppDialog from '@/components/ui/AppDialog.vue'
import StateMessage from '@/components/ui/StateMessage.vue'

// Every saved version of one rule, newest first (UC-A22: old versions are kept,
// so past requests can show the values that applied at the time).
const props = defineProps<{ code: string | null }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
const { date, number } = useFormat()

const history = useAsync(() => getRuleHistory(props.code!))
watch(
  () => props.code,
  (code) => {
    if (code) history.run()
  },
)

const fieldName = (key: string) => (key === 'value' ? '' : `${t(`rules.fields.${key}`)}: `)
</script>

<template>
  <AppDialog :open="!!code" :title="code ? t('rules.historyTitle', { name: t(`rules.params.${code}`) }) : ''" @close="emit('close')">
    <StateMessage v-if="history.error.value" kind="error" :title="t('common.errorTitle')" :action-label="t('common.retry')" @action="history.run()" />
    <div v-else-if="history.loading.value || !history.data.value" class="loading" aria-busy="true">
      <div v-for="n in 3" :key="n" class="skeleton" style="height: 64px" />
    </div>
    <p v-else-if="history.data.value.length === 0" class="muted">{{ t('rules.historyEmpty') }}</p>
    <ol v-else class="versions">
      <li v-for="(v, index) in history.data.value" :key="v.version" :class="{ current: index === 0 }">
        <div class="top">
          <strong>{{ t('rules.versionLabel', { n: v.version }) }}</strong>
          <span class="muted">{{ t('rules.inForce', { date: date(v.effectiveFrom), name: v.setBy }) }}</span>
        </div>
        <p class="values">
          <span v-for="val in v.values" :key="val.key" class="value">
            {{ fieldName(val.key) }}<span class="tnum">{{ number(val.value) }}</span> {{ t(`rules.units.${val.unit}`) }}
          </span>
        </p>
        <p class="reason" dir="auto">{{ v.reason }}</p>
      </li>
    </ol>
  </AppDialog>
</template>

<style scoped>
.loading {
  display: grid;
  gap: 8px;
}
.muted {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.versions {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.versions li {
  display: grid;
  gap: 4px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.versions li.current {
  border-color: var(--brand-brown);
  box-shadow: inset 3px 0 0 var(--brand-brown);
}
[dir='rtl'] .versions li.current {
  box-shadow: inset -3px 0 0 var(--brand-brown);
}
.top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
}
.values {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 18px;
  font-weight: 600;
}
.reason {
  margin: 0;
  font-size: 14px;
  color: var(--text-muted);
}
</style>
