<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { fetchTrend } from '@/api/dashboard'
import type { TrendPeriod, TrendPoint } from '@/api/types'
import { useFormat } from '@/composables/useFormat'

// Requests over time: the last 7 days, the last 30 days or the last 12 months.
// A quiet line (no axes, no grid). Screen readers get a one-sentence summary and the numbers as a table.
// In Arabic the line runs right to left, so the newest point is on the left, like the analytics charts.
const props = defineProps<{ week: TrendPoint[] }>()
const { t, locale } = useI18n()
const { number } = useFormat()

const period = ref<TrendPeriod>('week')
const periods: TrendPeriod[] = ['week', 'month', 'year']

// Month and year are loaded the first time they are chosen, then kept
const cache = ref<Partial<Record<TrendPeriod, TrendPoint[]>>>({})
const loading = ref(false)
const failed = ref(false)
let ask = 0

async function load(which: TrendPeriod) {
  if (which === 'week' || cache.value[which]) return
  const id = ++ask
  loading.value = true
  failed.value = false
  try {
    const points = await fetchTrend(which)
    cache.value = { ...cache.value, [which]: points }
  } catch {
    if (id === ask) failed.value = true
  } finally {
    if (id === ask) loading.value = false
  }
}
watch(period, (which) => {
  failed.value = false
  load(which)
})

const points = computed<TrendPoint[]>(() => (period.value === 'week' ? props.week : (cache.value[period.value] ?? [])))

const W = 600
const H = 90
const PAD_X = 10
const PAD_Y = 12
const rtl = computed(() => locale.value === 'ar')
const fmtLocale = computed(() => (locale.value === 'ar' ? 'ar-EG' : 'en-GB'))

const values = computed(() => points.value.map((p) => p.requests))
const xs = computed(() => {
  const n = values.value.length
  return values.value.map((_, index) => {
    const step = n > 1 ? (W - PAD_X * 2) / (n - 1) : 0
    const x = PAD_X + index * step
    return rtl.value ? W - x : x
  })
})
const ys = computed(() => {
  const list = values.value
  const max = Math.max(...list)
  const min = Math.min(...list)
  const span = max - min || 1
  return list.map((value) => PAD_Y + (1 - (value - min) / span) * (H - PAD_Y * 2))
})
const line = computed(() => xs.value.map((x, i) => `${Math.round(x)},${Math.round(ys.value[i]!)}`).join(' '))
const lastIndex = computed(() => values.value.length - 1)
const latest = computed(() => values.value[lastIndex.value] ?? 0)
const total = computed(() => values.value.reduce((sum, v) => sum + v, 0))

function label(iso: string, index: number) {
  const date = new Date(`${iso}T12:00:00`)
  if (period.value === 'year') return index === lastIndex.value ? t('dashboard.trend.thisMonth') : new Intl.DateTimeFormat(fmtLocale.value, { month: 'short' }).format(date)
  if (index === lastIndex.value) return t('dashboard.trend.today')
  if (period.value === 'week') return new Intl.DateTimeFormat(fmtLocale.value, { weekday: 'short' }).format(date)
  return new Intl.DateTimeFormat(fmtLocale.value, { day: 'numeric', month: 'short' }).format(date)
}
const fullLabel = (iso: string) =>
  new Intl.DateTimeFormat(fmtLocale.value, period.value === 'year' ? { month: 'long', year: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${iso}T12:00:00`))

// Which points get a label under the line, so they never crowd: all 7 days, every week of the month, every other month
const shown = computed(() => {
  const n = values.value.length
  if (period.value === 'week') return points.value.map((_, i) => i)
  const every = period.value === 'month' ? 7 : 2
  const list: number[] = []
  for (let i = n - 1; i >= 0; i -= every) list.unshift(i)
  return list
})

const title = computed(() => t(`dashboard.trend.titles.${period.value}`))
const latestText = computed(() => t(period.value === 'year' ? 'dashboard.trend.monthSoFar' : 'dashboard.trend.todaySoFar', { n: number(latest.value) }))
const summary = computed(() =>
  values.value.length
    ? t('dashboard.trend.summary', { title: title.value, min: number(Math.min(...values.value)), max: number(Math.max(...values.value)), total: number(total.value) })
    : title.value,
)
</script>

<template>
  <section class="card trend" aria-labelledby="trend-title">
    <div class="trend-head">
      <h2 id="trend-title">{{ title }}</h2>
      <div class="switch" role="radiogroup" :aria-label="t('dashboard.trend.periodLabel')">
        <label v-for="p in periods" :key="p" :class="{ on: period === p }">
          <input v-model="period" type="radio" name="trend-period" :value="p" class="sr-only" />
          {{ t(`dashboard.trend.periods.${p}`) }}
        </label>
      </div>
    </div>

    <div v-if="failed" class="state">
      {{ t('dashboard.trend.failed') }}
      <button type="button" class="link-btn" @click="load(period)">{{ t('dashboard.retry') }}</button>
    </div>
    <div v-else-if="loading && points.length === 0" class="skeleton chart-skeleton" aria-hidden="true" />
    <p v-else-if="points.length < 2" class="state">{{ t('dashboard.trend.empty') }}</p>

    <template v-else>
      <p class="numbers">
        <span>{{ latestText }}</span>
        <span>{{ t('dashboard.trend.total', { n: number(total) }) }}</span>
      </p>
      <div class="plot">
        <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" class="chart" role="img" :aria-label="summary">
          <line :x1="PAD_X" :x2="W - PAD_X" :y1="H - 2" :y2="H - 2" class="base" vector-effect="non-scaling-stroke" />
          <polyline :points="line" class="line" vector-effect="non-scaling-stroke" />
        </svg>
        <!-- The newest dot is drawn outside the stretched SVG so it stays round -->
        <span class="end" :style="{ left: `${(xs[lastIndex]! / W) * 100}%`, top: `${(ys[lastIndex]! / H) * 100}%` }" aria-hidden="true" />
      </div>
      <div class="labels" aria-hidden="true">
        <span v-for="i in shown" :key="points[i]!.date" :class="{ now: i === lastIndex, first: i === 0 && !rtl, last: i === lastIndex && !rtl, 'first-rtl': i === 0 && rtl, 'last-rtl': i === lastIndex && rtl }" :style="{ left: `${(xs[i]! / W) * 100}%` }">
          {{ label(points[i]!.date, i) }}
        </span>
      </div>
      <table class="sr-only">
        <caption>{{ title }}</caption>
        <tbody>
          <tr v-for="point in points" :key="point.date">
            <th scope="row">{{ fullLabel(point.date) }}</th>
            <td>{{ number(point.requests) }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </section>
</template>

<style scoped>
.trend {
  display: grid;
  gap: 8px;
  padding: 16px 18px 12px;
}
.trend-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}
h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
}
.switch {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface-muted);
}
.switch label {
  min-height: 32px;
  display: inline-flex;
  align-items: center;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}
.switch label:hover {
  color: var(--text);
}
.switch label.on {
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.switch label:has(:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}
.numbers {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 12px;
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.plot {
  position: relative;
}
.chart {
  display: block;
  width: 100%;
  height: 90px;
  overflow: visible;
}
.chart-skeleton {
  height: 128px;
  border-radius: var(--radius);
}
.base {
  stroke: var(--chart-grid);
  stroke-width: 1;
}
.line {
  fill: none;
  stroke: var(--chart-1);
  stroke-width: 2.5;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.end {
  position: absolute;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 50%;
  background: var(--chart-1);
  box-shadow: 0 0 0 2px var(--surface);
}
.labels {
  position: relative;
  height: 18px;
  font-size: 12px;
  color: var(--text-faint);
}
.labels span {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  white-space: nowrap;
}
.labels .first,
.labels .last-rtl {
  transform: translateX(-10px);
}
.labels .last,
.labels .first-rtl {
  transform: translateX(calc(-100% + 10px));
}
.labels .now {
  color: var(--text);
  font-weight: 600;
}
.state {
  margin: 0;
  padding: 28px 0;
  text-align: center;
  font-size: 14px;
  color: var(--text-muted);
}
.link-btn {
  border: 0;
  background: none;
  color: var(--select);
  font-weight: 700;
  text-decoration: underline;
  padding: 0;
  margin-inline-start: 6px;
}
</style>
