<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { WarningRecord } from '@/api/types'
import { useFormat } from '@/composables/useFormat'
import AppIcon from '@/components/ui/AppIcon.vue'

// Every warning of one person, newest first, with its kind and points (warnings + warning_kinds).
// The total and the limit come from the server (view user_warning_points, PRM-06 / PRM-20); nothing is added up here.
const props = defineProps<{ warnings: WarningRecord[]; total: number; limit: number }>()

const { t } = useI18n()
const { dateTime } = useFormat()

const atLimit = computed(() => props.total >= props.limit)
</script>

<template>
  <div class="section">
    <h3>
      <AppIcon name="alert" :size="18" />
      {{ t('warnings.title') }}
      <span class="total tnum" :class="{ limit: atLimit }">{{ t('warnings.points', { n: total, max: limit }) }}</span>
    </h3>
    <p class="muted plain small">{{ t('warnings.neverReset') }}</p>
    <p v-if="warnings.length === 0" class="muted plain">{{ t('warnings.none') }}</p>
    <ol v-else class="list">
      <li v-for="w in warnings" :key="w.id">
        <div class="line">
          <strong>{{ t(`warnings.kinds.${w.kind}`) }}</strong>
          <span class="pts tnum">{{ t('warnings.plus', { n: w.points }, w.points) }}</span>
        </div>
        <p v-if="w.reason" class="reason" dir="auto">{{ w.reason }}</p>
        <p class="meta">
          <time :datetime="w.at">{{ dateTime(w.at) }}</time>
          <template v-if="w.requestRef">
            ·
            <RouterLink v-if="w.requestId" :to="{ name: 'requestDetail', params: { id: w.requestId } }" class="num">{{ w.requestRef }}</RouterLink>
          </template>
          · {{ w.issuedBy ? t('warnings.byAdmin', { name: w.issuedBy }) : t('warnings.bySystem') }}
        </p>
      </li>
    </ol>
  </div>
</template>

<style scoped>
h3 {
  flex-wrap: wrap;
}
.total {
  margin-inline-start: auto;
  font-size: 13px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--text-muted);
}
.total.limit {
  background: var(--warning-bg);
  color: var(--warning);
}
.muted {
  color: var(--text-muted);
}
.plain {
  margin: 0;
}
.small {
  font-size: 13px;
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.list li {
  display: grid;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.line {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.pts {
  font-weight: 600;
  color: var(--warning);
  white-space: nowrap;
}
.reason {
  margin: 0;
  font-size: 14px;
}
.meta {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
</style>
