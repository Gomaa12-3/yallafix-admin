<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { RouteLocationRaw } from 'vue-router'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import type { QueueItem, QueueItemStatus, QueueItemType } from '@/api/types'

// The "Needs your action" list. Each row opens the section where the admin decides.
defineProps<{ items: QueueItem[] }>()
const { t } = useI18n()

const icons: Record<QueueItemType, IconName> = {
  application: 'userCheck',
  report: 'flag',
  unpaidFee: 'cash',
  proofOfWork: 'camera',
  review: 'star',
  faultClaim: 'scale',
  cancellationCharge: 'receipt',
  noShowAppeal: 'map',
  warrantyClaim: 'shield',
}

// Where each kind of item is handled
const targets: Record<QueueItemType, RouteLocationRaw> = {
  application: { name: 'applications' },
  report: { name: 'reports' },
  unpaidFee: { name: 'unpaidFees' },
  proofOfWork: { name: 'requests' },
  review: { name: 'reviews' },
  faultClaim: { name: 'reports', query: { tab: 'claims' } },
  cancellationCharge: { name: 'cancellations' },
  noShowAppeal: { name: 'disputes', query: { tab: 'noShow' } },
  warrantyClaim: { name: 'disputes', query: { tab: 'warranty' } },
}

const tones: Record<QueueItemStatus, 'danger' | 'warning' | 'info' | 'neutral'> = {
  urgent: 'danger',
  open: 'danger',
  pendingReview: 'warning',
  flagged: 'warning',
  toRecord: 'info',
  waiting: 'neutral',
}

function timeAgo(iso: string): string {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (minutes < 60) return t('dashboard.ago.minutes', { n: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('dashboard.ago.hours', { n: hours })
  return t('dashboard.ago.days', { n: Math.round(hours / 24) })
}
</script>

<template>
  <ul class="queue">
    <li v-for="(item, index) in items" :key="item.id" class="rise" :style="{ '--i': index }">
      <RouterLink :to="targets[item.type]" class="row">
        <span class="icon" :class="`tone-${tones[item.status]}`">
          <AppIcon :name="icons[item.type]" :size="18" />
        </span>
        <span class="text">
          <span class="type">{{ t(`dashboard.types.${item.type}`) }}<template v-if="item.reference"> · <bdi>{{ item.reference }}</bdi></template></span>
          <span class="title"><bdi>{{ item.title }}</bdi></span>
        </span>
        <span class="meta">
          <StatusPill :tone="tones[item.status]" :label="t(`dashboard.status.${item.status}`)" />
          <span class="time">{{ timeAgo(item.createdAt) }}</span>
        </span>
        <AppIcon name="chevron" :size="16" class="chev" />
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
.queue {
  list-style: none;
  margin: 0;
  padding: 0;
}
.queue li + li {
  border-top: 1px solid var(--border);
}
.row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  min-height: 68px;
  color: var(--text);
  text-decoration: none;
  transition: background-color var(--dur-fast) ease;
}
.row:hover {
  background: var(--surface-muted);
}
.row:hover .chev {
  transform: translateX(2px);
}
[dir='rtl'] .row:hover .chev {
  transform: scaleX(-1) translateX(2px);
}
.icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
}
.tone-danger {
  background: var(--danger-bg);
  color: var(--danger);
}
.tone-warning {
  background: var(--warning-bg);
  color: var(--warning);
}
.tone-info {
  background: var(--info-bg);
  color: var(--info);
}
.tone-neutral {
  background: var(--surface-muted);
  color: var(--text-muted);
}
.text {
  display: grid;
  min-width: 0;
}
.type {
  font-size: 13px;
  color: var(--text-muted);
}
.title {
  font-weight: 600;
  /* Phones: up to two lines, then "…" */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.meta {
  display: grid;
  justify-items: end;
  gap: 4px;
}
.time {
  font-size: 12px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.chev {
  display: none;
  color: var(--text-faint);
  transition: transform var(--dur-base) var(--ease-out);
}
@media (min-width: 640px) {
  .row {
    grid-template-columns: auto 1fr auto auto;
  }
  .chev {
    display: block;
  }
}
</style>
