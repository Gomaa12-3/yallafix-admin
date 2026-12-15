<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { listActivity, listAdminNames } from '@/api/activity'
import type { ActivityArea, ActivityEntry, ActivityFilters } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { localDateInput } from '@/utils/dates'
import PageHeader from '@/components/ui/PageHeader.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// Activity log: who did what, when and why (BR-R29, POL-NEU-04). Read-only.
// Newest first, loaded 20 at a time with "Load more" so long histories stay fast.
const { t, locale } = useI18n()
const { dateTime } = useFormat()

const areas: ActivityArea[] = ['applications', 'providers', 'customers', 'requests', 'reports', 'disputes', 'fees', 'cancellations', 'payouts', 'categories', 'reviews', 'rules', 'agreements']
const filters = reactive<ActivityFilters>({ area: '', admin: '', search: '', from: '', to: '' })
const today = localDateInput()
// Only ask the server once the dates make sense
const dateError = computed(() => (filters.from && filters.to && filters.from > filters.to ? t('activity.dateOrder') : ''))
const admins = useAsync(listAdminNames)

const items = ref<ActivityEntry[]>([])
const nextCursor = ref<string | null>(null)
const loading = ref(false) // first page
const loadingMore = ref(false)
const error = ref(false)
let requestId = 0

async function loadFirst() {
  const id = ++requestId
  loading.value = true
  error.value = false
  try {
    const page = await listActivity({ ...filters }, null)
    if (id !== requestId) return
    items.value = page.items
    nextCursor.value = page.nextCursor
  } catch {
    if (id === requestId) error.value = true
  } finally {
    if (id === requestId) loading.value = false
  }
}

async function loadMore() {
  if (!nextCursor.value || loadingMore.value) return
  const id = requestId
  loadingMore.value = true
  try {
    const page = await listActivity({ ...filters }, nextCursor.value)
    if (id !== requestId) return // filters changed meanwhile
    items.value = [...items.value, ...page.items]
    nextCursor.value = page.nextCursor
  } catch {
    error.value = true
  } finally {
    loadingMore.value = false
  }
}

onMounted(() => {
  admins.run()
  loadFirst()
})

// Wait a moment after typing before searching, so we don't call the server on every key
let searchTimer: number | undefined
watch(
  () => filters.search,
  () => {
    window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(loadFirst, 300)
  },
)
watch(
  () => [filters.area, filters.admin, filters.from, filters.to],
  () => {
    if (!dateError.value) loadFirst()
  },
)

const hasFilters = computed(() => !!(filters.area || filters.admin || filters.search || filters.from || filters.to))
function clearFilters() {
  filters.area = ''
  filters.admin = ''
  filters.search = ''
  filters.from = ''
  filters.to = ''
}

// Group entries under a heading per day
const groups = computed(() => {
  const fmt = new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const out: { day: string; entries: ActivityEntry[] }[] = []
  for (const entry of items.value) {
    const day = fmt.format(new Date(entry.at))
    const last = out[out.length - 1]
    if (last && last.day === day) last.entries.push(entry)
    else out.push({ day, entries: [entry] })
  }
  return out
})

const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
const time = (iso: string) => new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
</script>

<template>
  <div class="page">
    <PageHeader :title="t('activity.title')" :subtitle="t('activity.subtitle')" />

    <div class="toolbar">
      <SearchInput v-model="filters.search" :label="t('activity.searchLabel')" />
      <label class="sr-only" for="act-area">{{ t('activity.area') }}</label>
      <select id="act-area" v-model="filters.area" class="select narrow">
        <option value="">{{ t('activity.allAreas') }}</option>
        <option v-for="area in areas" :key="area" :value="area">{{ t(`activity.areas.${area}`) }}</option>
      </select>
      <label class="sr-only" for="act-admin">{{ t('activity.admin') }}</label>
      <select id="act-admin" v-model="filters.admin" class="select narrow">
        <option value="">{{ t('activity.allAdmins') }}</option>
        <option v-for="name in admins.data.value ?? []" :key="name" :value="name">{{ name }}</option>
      </select>
      <!-- Date range: from / to, both days included -->
      <span class="dates" role="group" :aria-label="t('activity.dateRange')">
        <label class="date-field">
          <span>{{ t('activity.from') }}</span>
          <input v-model="filters.from" type="date" :max="filters.to || today" :aria-invalid="!!dateError" :aria-describedby="dateError ? 'act-date-error' : undefined" />
        </label>
        <label class="date-field">
          <span>{{ t('activity.to') }}</span>
          <input v-model="filters.to" type="date" :min="filters.from || undefined" :max="today" :aria-invalid="!!dateError" :aria-describedby="dateError ? 'act-date-error' : undefined" />
        </label>
      </span>
      <button v-if="hasFilters" type="button" class="btn btn-ghost" @click="clearFilters">{{ t('activity.clearFilters') }}</button>
    </div>
    <p v-if="dateError" id="act-date-error" class="field-error" role="alert">{{ dateError }}</p>

    <section class="card log" :aria-busy="loading">
      <StateMessage v-if="error && items.length === 0" kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="loadFirst" />
      <LoadingRows v-else-if="loading && items.length === 0" :rows="6" />
      <StateMessage v-else-if="items.length === 0 && hasFilters" kind="empty" :title="t('activity.noMatches')" :action-label="t('activity.clearFilters')" @action="clearFilters" />
      <StateMessage v-else-if="items.length === 0" kind="empty" :title="t('activity.emptyTitle')" :body="t('activity.emptyBody')" />

      <template v-else>
        <div v-for="group in groups" :key="group.day" class="day">
          <h2 class="day-title">{{ group.day }}</h2>
          <ol class="entries">
            <li v-for="entry in group.entries" :key="entry.id" class="entry">
              <span class="avatar" aria-hidden="true">{{ initials(entry.adminName) }}</span>
              <div class="body">
                <p class="line">
                  <strong>{{ entry.adminName }}</strong>
                  {{ t(`activity.actions.${entry.action}`) }}
                  · <bdi class="target">{{ entry.target }}</bdi>
                </p>
                <p v-if="entry.detail" class="detail" dir="auto">{{ entry.detail }}</p>
                <p class="meta">
                  <time :datetime="entry.at" :title="dateTime(entry.at)">{{ time(entry.at) }}</time>
                  <StatusPill tone="neutral" :label="t(`activity.areas.${entry.area}`)" />
                </p>
              </div>
              <RouterLink v-if="entry.link" :to="{ name: entry.link.name, params: entry.link.params, query: entry.link.query }" class="btn btn-sm btn-ghost open">
                {{ t('activity.open') }}
                <span class="sr-only">: {{ t(`activity.actions.${entry.action}`) }} {{ entry.target }}</span>
                <AppIcon name="chevron" :size="14" class="chev" />
              </RouterLink>
            </li>
          </ol>
        </div>

        <div class="more">
          <button v-if="nextCursor" type="button" class="btn" :disabled="loadingMore" :aria-busy="loadingMore" @click="loadMore">
            {{ loadingMore ? t('activity.loadingMore') : t('activity.loadMore') }}
          </button>
          <p v-else class="end">{{ t('activity.end') }}</p>
          <p v-if="error && items.length" class="field-error" role="alert">{{ t('common.actionFailed') }}</p>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.narrow {
  width: auto;
  min-width: 170px;
}
.dates {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 10px;
}
.date-field {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-muted);
}
.date-field input {
  min-height: 44px;
  padding: 0 10px;
  border: 1px solid var(--control-border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font: inherit;
}
.date-field input:hover {
  border-color: var(--text-faint);
}
.date-field input[aria-invalid='true'] {
  border-color: var(--danger);
}
.log {
  overflow: hidden;
}
.day + .day {
  border-top: 1px solid var(--border);
}
.day-title {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 10px 18px;
  font-size: 13px;
  font-weight: 650;
  color: var(--text-muted);
  background: var(--page);
  border-bottom: 1px solid var(--border);
}
.entries {
  list-style: none;
  margin: 0;
  padding: 0;
}
.entry {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: start;
  padding: 14px 18px;
}
.entry + .entry {
  border-top: 1px solid var(--border);
}
.body {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.line,
.detail,
.meta {
  margin: 0;
}
.line {
  font-size: 15px;
}
.target {
  font-weight: 600;
}
.detail {
  font-size: 14px;
  color: var(--text-muted);
  overflow-wrap: anywhere;
}
.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-muted);
}
.open {
  align-self: center;
}
[dir='rtl'] .chev {
  transform: scaleX(-1);
}
.more {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 16px;
  border-top: 1px solid var(--border);
}
.end {
  margin: 0;
  font-size: 13px;
  color: var(--text-faint);
}
@media (max-width: 560px) {
  .entry {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .open {
    grid-column: 2;
    justify-self: start;
  }
}
</style>
