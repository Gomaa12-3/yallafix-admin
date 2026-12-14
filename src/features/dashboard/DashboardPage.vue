<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/ui/AppIcon.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatCard from './components/StatCard.vue'
import ActionQueue from './components/ActionQueue.vue'
import { useDashboard } from './useDashboard'
import { useFormat } from '@/composables/useFormat'

// Home page (UC-A01): what needs the admin's action first, live numbers beside it.
const { t, locale } = useI18n()
const auth = useAuthStore()
const { data, loading, refreshing, error, reload, liveState } = useDashboard()
const { number } = useFormat()

// What the small dot and line under the numbers say about freshness
const liveLabel = computed(() => (liveState.value === 'connected' ? t('dashboard.live') : liveState.value === 'lost' ? t('dashboard.liveLost') : t('dashboard.autoRefresh')))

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

    <div v-else class="grid">
      <!-- Needs your action -->
      <section class="card queue-card" aria-labelledby="queue-title" :aria-busy="loading">
        <div class="section-head">
          <h2 id="queue-title">
            {{ t('dashboard.queueTitle') }}
            <span v-if="data" class="count num">{{ data.queueTotal }}</span>
          </h2>
        </div>

        <div v-if="loading" class="skeleton-list" aria-hidden="true">
          <div v-for="n in 5" :key="n" class="skeleton-row">
            <span class="skeleton circle" />
            <span class="lines">
              <span class="skeleton line short" />
              <span class="skeleton line" />
            </span>
          </div>
        </div>
        <StateMessage v-else-if="data && data.queue.length === 0" kind="empty" :title="t('dashboard.emptyTitle')" :body="t('dashboard.emptyBody')" />
        <ActionQueue v-else-if="data" :items="data.queue" />

        <p v-if="error && data" class="soft-error" role="alert">
          {{ t('dashboard.errorTitle') }}.
          <button type="button" class="link-btn" @click="reload">{{ t('dashboard.retry') }}</button>
        </p>
      </section>

      <!-- Live numbers: one large tile, then four small ones -->
      <section class="stats" aria-labelledby="stats-title" :aria-busy="loading">
        <h2 id="stats-title" class="stats-title">{{ t('dashboard.statsTitle') }}</h2>
        <div v-if="loading" class="bento" aria-hidden="true">
          <div class="skeleton hero-skeleton" />
          <div v-for="n in 4" :key="n" class="skeleton stat-skeleton" />
        </div>
        <div v-else-if="data" class="bento">
          <StatCard class="rise" style="--i: 0" size="hero" :label="t('dashboard.stats.activeRequests')" :value="data.counts.activeRequests" :to="{ name: 'requests' }">
            <span v-if="data.counts.stuckRequests > 0" class="hero-warning">
              <AppIcon name="alert" :size="16" />
              {{ t('dashboard.closeToLimit', { n: data.counts.stuckRequests }) }}
            </span>
          </StatCard>
          <StatCard class="rise" style="--i: 1" :label="t('dashboard.stats.openReports')" :value="data.counts.openReports" :tone="data.counts.openReports > 0 ? 'danger' : 'default'" :to="{ name: 'reports' }" />
          <StatCard class="rise" style="--i: 2" :label="t('dashboard.stats.pendingApplications')" :value="data.counts.pendingApplications" :tone="data.counts.pendingApplications > 0 ? 'warning' : 'default'" :to="{ name: 'applications' }" />
          <StatCard class="rise" style="--i: 3" :label="t('dashboard.stats.awaitingProof')" :value="data.counts.awaitingProof" :to="{ name: 'requests' }" />
          <StatCard class="rise" style="--i: 4" :label="t('dashboard.stats.completedToday')" :value="data.counts.completedToday" />
        </div>
        <div v-if="data" class="roles rise" style="--i: 5">
          <h3 class="roles-title">{{ t('dashboard.usersTitle') }}</h3>
          <ul class="roles-list">
            <li>
              <RouterLink :to="{ name: 'customers' }" class="role">
                <span class="r-label">{{ t('dashboard.stats.customers') }}</span>
                <span class="r-val num">{{ number(data.counts.customers) }}</span>
              </RouterLink>
            </li>
            <li>
              <RouterLink :to="{ name: 'providers' }" class="role">
                <span class="r-label">{{ t('dashboard.stats.providers') }}</span>
                <span class="r-val num">{{ number(data.counts.providers) }}</span>
              </RouterLink>
            </li>
            <li class="role">
              <span class="r-label">{{ t('dashboard.stats.admins') }}</span>
              <span class="r-val num">{{ number(data.counts.admins) }}</span>
            </li>
          </ul>
        </div>
        <p class="live-note" :class="{ warn: liveState === 'lost' }" role="status">{{ liveLabel }}</p>
      </section>
    </div>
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

.grid {
  display: grid;
  gap: 24px;
}
.queue-card {
  overflow: hidden;
}
.section-head {
  padding: 16px 18px;
  border-bottom: 1px solid var(--border);
}
h2 {
  font-size: 17px;
  font-weight: 650;
  display: flex;
  align-items: center;
  gap: 10px;
}
.count {
  font-size: 13px;
  font-weight: 600;
  padding: 1px 9px;
  border-radius: 999px;
  background: var(--action);
  color: var(--on-action);
}

.skeleton-list {
  padding: 4px 18px;
}
.skeleton-row {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 68px;
}
.skeleton.circle {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
}
.lines {
  flex: 1;
  display: grid;
  gap: 8px;
}
.skeleton.line {
  height: 14px;
}
.skeleton.line.short {
  width: 40%;
  height: 11px;
}

.stats {
  display: grid;
  gap: 12px;
  align-content: start;
}
.stats-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
}
.bento {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.hero-skeleton {
  grid-column: 1 / -1;
  height: 128px;
  border-radius: var(--radius-lg);
}
.stat-skeleton {
  height: 84px;
  border-radius: var(--radius-lg);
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
.roles {
  display: grid;
  gap: 8px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  background: var(--surface);
  border: 1px solid var(--border);
}
.roles-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
}
.roles-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.role {
  display: grid;
  gap: 2px;
  color: var(--text);
  text-decoration: none;
  border-radius: var(--radius);
}
a.role:hover .r-val {
  color: var(--select);
}
.r-label {
  font-size: 12px;
  color: var(--text-muted);
}
.r-val {
  font-size: 20px;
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
@media (max-width: 1099px) {
  .stats {
    order: -1;
  }
}
@media (min-width: 1100px) {
  .grid {
    grid-template-columns: minmax(0, 1.7fr) minmax(300px, 1fr);
    align-items: start;
  }
}
</style>
