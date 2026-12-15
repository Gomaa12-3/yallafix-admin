<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/ui/AppIcon.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatCard from './components/StatCard.vue'
import WeekTrend from './components/WeekTrend.vue'
import { useDashboard } from './useDashboard'
import { useFormat } from '@/composables/useFormat'

// Home page (UC-A01): a calm view of the platform right now.
// What waits for an admin is shown by the numbers in the menu, so this page only shows the state of things.
const { t, locale } = useI18n()
const auth = useAuthStore()
const { data, loading, refreshing, error, reload, liveState } = useDashboard()
const { number } = useFormat()

// What the small dot and line under the numbers say about freshness
const liveLabel = computed(() => (liveState.value === 'connected' ? t('dashboard.live') : liveState.value === 'lost' ? t('dashboard.liveLost') : t('dashboard.autoRefresh')))

// The short list beside the big number. Rows with work behind them open that section.
const rows = computed(() => {
  const c = data.value?.counts
  if (!c) return []
  return [
    { key: 'completed', label: t('dashboard.stats.completedToday'), value: c.completedToday, to: null },
    { key: 'reports', label: t('dashboard.stats.openReports'), value: c.openReports, to: { name: 'reports' } },
    { key: 'applications', label: t('dashboard.stats.pendingApplications'), value: c.pendingApplications, to: { name: 'applications' } },
    { key: 'proof', label: t('dashboard.stats.awaitingProof'), value: c.awaitingProof, to: { name: 'requests', query: { needsProof: '1' } } },
  ]
})

const updatedAt = computed(() => {
  if (!data.value) return ''
  const time = new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(data.value.generatedAt))
  return t('dashboard.lastUpdated', { time })
})
</script>

<template>
  <div class="dashboard">
    <header class="head">
      <div>
        <p v-if="auth.user" class="greet">{{ t('dashboard.greeting', { name: auth.user.name }) }}</p>
        <h1>{{ t('dashboard.title') }}</h1>
      </div>
      <div class="head-actions">
        <p v-if="updatedAt" class="live" aria-live="polite">
          <span class="dot" :class="{ off: error, lost: liveState === 'lost', live: liveState === 'connected' }" aria-hidden="true" />
          <span>{{ refreshing ? t('dashboard.refreshing') : updatedAt }}</span>
        </p>
        <button type="button" class="btn" :disabled="loading || refreshing" @click="reload">
          <AppIcon name="refresh" :size="18" :class="{ spinning: refreshing }" />
          {{ t('dashboard.refresh') }}
        </button>
      </div>
    </header>

    <!-- Error with nothing to show -->
    <div v-if="error && !data" class="card">
      <StateMessage kind="error" :title="t('dashboard.errorTitle')" :body="t('dashboard.errorBody')" :action-label="t('dashboard.retry')" @action="reload" />
    </div>

    <template v-else>
      <!-- Loading: placeholders the same shape as the page -->
      <div v-if="loading" class="top" aria-hidden="true">
        <div class="skeleton hero-skeleton" />
        <div class="skeleton list-skeleton" />
      </div>

      <template v-else-if="data">
        <!-- One big number, and a short list beside it -->
        <section class="top" :aria-label="t('dashboard.statsTitle')">
          <StatCard class="rise" style="--i: 0" size="hero" :label="t('dashboard.stats.activeRequests')" :value="data.counts.activeRequests" :to="{ name: 'requests' }">
            <span v-if="data.counts.stuckRequests > 0" class="hero-warning">
              <AppIcon name="alert" :size="16" />
              {{ t('dashboard.closeToLimit', { n: number(data.counts.stuckRequests) }, data.counts.stuckRequests) }}
            </span>
          </StatCard>

          <ul class="card list rise" style="--i: 1">
            <li v-for="row in rows" :key="row.key">
              <RouterLink v-if="row.to" :to="row.to" class="row">
                <span>{{ row.label }}</span>
                <span class="row-end">
                  <span class="num">{{ number(row.value) }}</span>
                  <AppIcon name="chevron" :size="16" class="chev" />
                </span>
              </RouterLink>
              <span v-else class="row">
                <span>{{ row.label }}</span>
                <span class="num">{{ number(row.value) }}</span>
              </span>
            </li>
          </ul>
        </section>

        <WeekTrend v-if="data.last7Days.length > 1" class="rise" style="--i: 2" :days="data.last7Days" />

        <!-- Who is on the platform -->
        <section class="people rise" style="--i: 3" aria-labelledby="people-title">
          <h2 id="people-title" class="sr-only">{{ t('dashboard.usersTitle') }}</h2>
          <RouterLink :to="{ name: 'customers' }" class="person">
            {{ t('dashboard.stats.customers') }} <span class="num">{{ number(data.counts.customers) }}</span>
          </RouterLink>
          <RouterLink :to="{ name: 'providers' }" class="person">
            {{ t('dashboard.stats.providers') }} <span class="num">{{ number(data.counts.providers) }}</span>
          </RouterLink>
          <span class="person">
            {{ t('dashboard.stats.admins') }} <span class="num">{{ number(data.counts.admins) }}</span>
          </span>
        </section>
      </template>

      <p v-if="error && data" class="soft-error" role="alert">
        {{ t('dashboard.errorTitle') }}.
        <button type="button" class="link-btn" @click="reload">{{ t('dashboard.retry') }}</button>
      </p>
      <p class="live-note" :class="{ warn: liveState === 'lost' }" role="status">{{ liveLabel }}</p>
    </template>
  </div>
</template>

<style scoped>
.dashboard {
  display: grid;
  gap: 24px;
}
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 16px;
}
.greet {
  margin: 0 0 2px;
  color: var(--text-muted);
  font-size: 14px;
}
h1 {
  font-size: 28px;
  font-weight: 650;
}
.head-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

/* "Updated 22:45" with a breathing dot while auto-refresh works */
.live {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.dot {
  position: relative;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--success);
}
.dot::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--success);
  animation: breathe 2.4s ease-out infinite;
}
.dot.lost,
.dot.lost::after {
  background: var(--warning);
}
.dot.off,
.dot.off::after {
  background: var(--text-faint);
  animation: none;
}
@keyframes breathe {
  from {
    transform: scale(1);
    opacity: 0.55;
  }
  to {
    transform: scale(2.6);
    opacity: 0;
  }
}
.spinning {
  animation: spin 0.9s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.top {
  display: grid;
  gap: 16px;
}
@media (min-width: 900px) {
  .top {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
  }
}
.top :deep(.stat.size-hero) {
  min-height: 190px;
}
.hero-skeleton,
.list-skeleton {
  height: 200px;
  border-radius: var(--radius-lg);
}
.list {
  margin: 0;
  padding: 4px 18px;
  list-style: none;
}
.list li + li {
  border-top: 1px solid var(--border);
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 46px;
  color: var(--text);
  text-decoration: none;
  font-size: 15px;
}
.row .num {
  font-weight: 600;
  font-size: 17px;
}
a.row:hover {
  color: var(--select);
}
.row-end {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.chev {
  color: var(--text-faint);
}
[dir='rtl'] .chev {
  transform: scaleX(-1);
}
.people {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  padding: 0 4px;
  font-size: 14px;
  color: var(--text-muted);
}
.person {
  color: var(--text-muted);
  text-decoration: none;
}
.person .num {
  margin-inline-start: 4px;
  color: var(--text);
  font-weight: 600;
}
a.person:hover {
  color: var(--select);
}
.hero-warning {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-self: start;
  margin-top: 10px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: #ffd99a;
  font-size: 13px;
  font-weight: 600;
}
.live-note.warn {
  color: var(--warning);
  font-weight: 600;
}
.live-note {
  margin: 0;
  font-size: 12px;
  color: var(--text-faint);
}

.soft-error {
  margin: 0;
  padding: 10px 18px;
  font-size: 14px;
  color: var(--danger);
  background: var(--danger-bg);
}
.link-btn {
  border: 0;
  background: none;
  color: inherit;
  font-weight: 700;
  text-decoration: underline;
  padding: 0;
}

/* Phones and tablets: numbers first (short), then the list. Big screens: list left, numbers right. */
</style>
