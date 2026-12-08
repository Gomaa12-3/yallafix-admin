<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ChartConfiguration } from 'chart.js'
import { fetchAnalytics } from '@/api/analytics'
import { listCategories } from '@/api/categories'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import PageHeader from '@/components/ui/PageHeader.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import ChartCanvas from './ChartCanvas.vue'
import { baseOptions, SERIES_1, SERIES_2 } from './chartTheme'

// Analytics (UC-A21): pick a period and a category, read the trends.
// Every number comes from the server; the page only draws it.
const { t, locale } = useI18n()
const { number, money } = useFormat()

const days = ref<7 | 30 | 90>(30)
const categoryId = ref('')
const categories = useAsync(listCategories)
const analytics = useAsync(() => fetchAnalytics(days.value, categoryId.value || null))
onMounted(() => {
  categories.run()
  analytics.run()
})
watch([days, categoryId], () => analytics.run())

const d = computed(() => analytics.data.value)
const rtl = computed(() => locale.value === 'ar')
const intlTag = computed(() => (locale.value === 'ar' ? 'ar-EG' : 'en-GB'))
const short = (iso: string) => new Intl.DateTimeFormat(intlTag.value, { day: 'numeric', month: 'short' }).format(new Date(iso))
const isEmpty = computed(() => !!d.value && d.value.totals.requests === 0)
const completionRate = computed(() => (d.value && d.value.totals.requests ? Math.round((d.value.totals.completed / d.value.totals.requests) * 100) : 0))

// ----- Chart configs -----
const lineConfig = computed<ChartConfiguration | null>(() => {
  if (!d.value) return null
  const options = baseOptions(rtl.value, intlTag.value)
  options.plugins!.legend!.display = true
  return {
    type: 'line',
    data: {
      labels: d.value.daily.map((p) => short(p.date)),
      datasets: [
        { label: t('analytics.series.requests'), data: d.value.daily.map((p) => p.requests), borderColor: SERIES_1, backgroundColor: SERIES_1, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: 0.3 },
        { label: t('analytics.series.completed'), data: d.value.daily.map((p) => p.completed), borderColor: SERIES_2, backgroundColor: SERIES_2, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: 0.3 },
      ],
    },
    options,
  } as ChartConfiguration
})

function horizontalBars(labels: string[], values: number[]): ChartConfiguration {
  const options = baseOptions(rtl.value, intlTag.value)
  const x = options.scales!.x!
  const y = options.scales!.y!
  // Swap the axes: numbers along the bottom, names down the side
  options.scales = {
    x: { ...y, position: 'bottom', reverse: rtl.value },
    y: { ...x, position: rtl.value ? 'right' : 'left', reverse: false, grid: { display: false } },
  } as typeof options.scales
  return {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: SERIES_1, borderRadius: 4, borderSkipped: 'start', barThickness: 18 }] },
    options: { ...options, indexAxis: 'y', interaction: { mode: 'nearest', axis: 'y', intersect: false } },
  } as ChartConfiguration
}

// The newest week may not be finished yet: say so, so a short bar isn't read as a drop
function weekLabel(index: number) {
  const weeks = d.value?.moneyByWeek ?? []
  const label = short(weeks[index]!.weekStart)
  const partial = index === weeks.length - 1 && (d.value?.daily.length ?? 0) % 7 !== 0
  return partial ? t('analytics.soFar', { date: label }) : label
}

function weeklyBars(values: number[], color: string, label: string): ChartConfiguration {
  const options = baseOptions(rtl.value, intlTag.value)
  return {
    type: 'bar',
    data: {
      labels: (d.value?.moneyByWeek ?? []).map((_, index) => weekLabel(index)),
      datasets: [{ label, data: values, backgroundColor: color, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 28 }],
    },
    options,
  } as ChartConfiguration
}

const cancellations = computed(() => {
  if (!d.value) return null
  const parties = ['customer', 'provider', 'system'] as const
  const rows = parties.map((p) => ({ label: t(`analytics.parties.${p}`), value: d.value!.cancellationsByParty[p] }))
  return { rows, config: horizontalBars(rows.map((r) => r.label), rows.map((r) => r.value)) }
})
const rejections = computed(() => {
  if (!d.value) return null
  const rows = d.value.rejectionsByReason.map((r) => ({ label: t(`analytics.reasons.${r.reason}`), value: r.count }))
  return { rows, config: horizontalBars(rows.map((r) => r.label), rows.map((r) => r.value)) }
})
const proof = computed(() => {
  if (!d.value) return null
  const keys = ['verified', 'discrepancy', 'notRecorded'] as const
  const rows = keys.map((k) => ({ label: t(`analytics.proof.${k}`), value: d.value!.proofOfWork[k] }))
  return { rows, config: horizontalBars(rows.map((r) => r.label), rows.map((r) => r.value)) }
})
const deposits = computed(() => (d.value ? weeklyBars(d.value.moneyByWeek.map((w) => w.deposits), SERIES_1, t('analytics.series.deposits')) : null))
const fees = computed(() => (d.value ? weeklyBars(d.value.moneyByWeek.map((w) => w.fees), SERIES_2, t('analytics.series.fees')) : null))

// Text summary for screen readers
const summarize = (title: string, rows: { label: string; value: number }[]) => t('analytics.chartSummary', { title, values: rows.map((r) => `${r.label} ${number(r.value)}`).join(', ') })
</script>

<template>
  <div class="page">
    <PageHeader :title="t('analytics.title')" :subtitle="t('analytics.subtitle')" />

    <div class="toolbar">
      <div class="field inline">
        <label for="range">{{ t('analytics.range') }}</label>
        <select id="range" v-model.number="days" class="select">
          <option v-for="n in [7, 30, 90]" :key="n" :value="n">{{ t(`analytics.ranges.${n}`) }}</option>
        </select>
      </div>
      <div class="field inline">
        <label for="category">{{ t('analytics.category') }}</label>
        <select id="category" v-model="categoryId" class="select">
          <option value="">{{ t('analytics.allCategories') }}</option>
          <option v-for="c in categories.data.value ?? []" :key="c.id" :value="c.id">{{ locale === 'ar' ? c.nameAr : c.nameEn }}</option>
        </select>
      </div>
    </div>

    <div v-if="analytics.error.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="analytics.run()" />
    </div>

    <div v-else-if="!d || analytics.loading.value" class="loading" aria-busy="true">
      <div class="kpis">
        <div v-for="n in 5" :key="n" class="skeleton kpi-skeleton" />
      </div>
      <div class="skeleton chart-skeleton" />
      <div class="charts">
        <div v-for="n in 2" :key="n" class="skeleton chart-skeleton" />
      </div>
    </div>

    <div v-else-if="isEmpty" class="card">
      <StateMessage kind="empty" :title="t('analytics.emptyTitle')" :body="t('analytics.emptyBody')" />
    </div>

    <template v-else>
      <section class="kpis" :aria-label="t('analytics.title')">
        <div class="kpi rise" style="--i: 0">
          <span class="label">{{ t('analytics.totals.requests') }}</span>
          <span class="value num">{{ number(d.totals.requests) }}</span>
        </div>
        <div class="kpi rise" style="--i: 1">
          <span class="label">{{ t('analytics.totals.completed') }}</span>
          <span class="value num">{{ number(d.totals.completed) }}</span>
          <span class="sub">{{ t('analytics.completionRate', { n: number(completionRate) }) }}</span>
        </div>
        <div class="kpi rise" style="--i: 2">
          <span class="label">{{ t('analytics.totals.cancelled') }}</span>
          <span class="value num">{{ number(d.totals.cancelled) }}</span>
        </div>
        <div class="kpi rise" style="--i: 3">
          <span class="label">{{ t('analytics.totals.deposits') }}</span>
          <span class="value num">{{ money(d.totals.depositsEgp) }}</span>
        </div>
        <div class="kpi rise" style="--i: 4">
          <span class="label">{{ t('analytics.totals.fees') }}</span>
          <span class="value num">{{ money(d.totals.feesEgp) }}</span>
        </div>
      </section>

      <section class="card chart-card">
        <h2>{{ t('analytics.requestsChart') }}</h2>
        <ChartCanvas v-if="lineConfig" :config="lineConfig" :label="t('analytics.requestsChart')" :height="280" />
        <details>
          <summary>{{ t('analytics.showTable') }}</summary>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">{{ t('analytics.colDate') }}</th>
                  <th scope="col">{{ t('analytics.series.requests') }}</th>
                  <th scope="col">{{ t('analytics.series.completed') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in d.daily" :key="row.date">
                  <th scope="row">{{ short(row.date) }}</th>
                  <td class="tnum">{{ number(row.requests) }}</td>
                  <td class="tnum">{{ number(row.completed) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <div class="charts">
        <section v-for="item in [
          { key: 'cancel', title: t('analytics.cancellationsChart'), data: cancellations },
          { key: 'reject', title: t('analytics.rejectionsChart'), data: rejections },
          { key: 'proof', title: t('analytics.proofChart'), data: proof },
        ]" :key="item.key" class="card chart-card">
          <h2>{{ item.title }}</h2>
          <template v-if="item.data">
            <ChartCanvas :config="item.data.config" :label="summarize(item.title, item.data.rows)" :height="180" />
            <details>
              <summary>{{ t('analytics.showTable') }}</summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{{ t('analytics.colItem') }}</th>
                    <th scope="col">{{ t('analytics.colCount') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in item.data.rows" :key="row.label">
                    <th scope="row">{{ row.label }}</th>
                    <td class="tnum">{{ number(row.value) }}</td>
                  </tr>
                </tbody>
              </table>
            </details>
          </template>
        </section>

        <section v-for="item in [
          { key: 'deposits', title: t('analytics.depositsChart'), config: deposits, values: d.moneyByWeek.map((w) => w.deposits) },
          { key: 'fees', title: t('analytics.feesChart'), config: fees, values: d.moneyByWeek.map((w) => w.fees) },
        ]" :key="item.key" class="card chart-card">
          <h2>{{ item.title }}</h2>
          <template v-if="item.config">
            <ChartCanvas :config="item.config" :label="item.title" :height="200" />
            <details>
              <summary>{{ t('analytics.showTable') }}</summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{{ t('analytics.colWeek') }}</th>
                    <th scope="col">EGP</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(value, index) in item.values" :key="index">
                    <th scope="row">{{ weekLabel(index) }}</th>
                    <td class="tnum">{{ money(value) }}</td>
                  </tr>
                </tbody>
              </table>
            </details>
          </template>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.inline {
  display: flex;
  align-items: center;
  gap: 8px;
}
.inline label {
  white-space: nowrap;
}
.inline .select {
  width: auto;
  min-width: 170px;
}
.loading {
  display: grid;
  gap: 16px;
}
.kpis {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
@media (min-width: 900px) {
  .kpis {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}
.kpi-skeleton {
  height: 86px;
  border-radius: var(--radius-lg);
}
.chart-skeleton {
  height: 300px;
  border-radius: var(--radius-lg);
}
.kpi {
  display: grid;
  gap: 2px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  background: var(--surface);
  border: 1px solid var(--border);
}
.kpi .label {
  font-size: 13px;
  color: var(--text-muted);
}
.kpi .value {
  font-size: 24px;
  font-weight: 600;
}
.kpi .sub {
  font-size: 12px;
  color: var(--text-muted);
}
.charts {
  display: grid;
  gap: 16px;
}
@media (min-width: 1000px) {
  .charts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.chart-card {
  display: grid;
  gap: 12px;
  padding: 18px 20px;
  min-width: 0;
}
.chart-card h2 {
  font-size: 15px;
  font-weight: 650;
}
details summary {
  font-size: 13px;
  font-weight: 600;
  color: var(--brand-blue);
  cursor: pointer;
  width: fit-content;
}
.table-wrap {
  max-height: 260px;
  overflow-y: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 8px;
  font-size: 13px;
}
th,
td {
  text-align: start;
  padding: 6px 8px;
  border-bottom: 1px solid var(--border);
}
thead th {
  color: var(--text-muted);
  font-weight: 600;
}
tbody th {
  font-weight: 500;
}
</style>
