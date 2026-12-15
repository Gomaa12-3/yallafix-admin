<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormat } from '@/composables/useFormat'

// A small, quiet line of requests per day for the last 7 days (no axes, no grid).
// Screen readers get a one-sentence summary and the numbers as a table.
// In Arabic the line runs right to left, so "today" is on the left, like the analytics charts.
const props = defineProps<{ days: { date: string; requests: number }[] }>()
const { t, locale } = useI18n()
const { number } = useFormat()

const W = 600
const H = 90
const PAD_X = 10
const PAD_Y = 12
const rtl = computed(() => locale.value === 'ar')

const values = computed(() => props.days.map((d) => d.requests))
const points = computed(() => {
  const list = values.value
  const max = Math.max(...list)
  const min = Math.min(...list)
  const span = max - min || 1
  return list.map((value, index) => {
    const step = list.length > 1 ? (W - PAD_X * 2) / (list.length - 1) : 0
    const x = PAD_X + index * step
    return { x: rtl.value ? W - x : x, y: PAD_Y + (1 - (value - min) / span) * (H - PAD_Y * 2) }
  })
})
const line = computed(() => points.value.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(' '))
const last = computed(() => points.value[points.value.length - 1])
const today = computed(() => values.value[values.value.length - 1] ?? 0)

const dayName = (iso: string, index: number) =>
  index === props.days.length - 1 ? t('dashboard.trend.today') : new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short' }).format(new Date(`${iso}T12:00:00`))
const labels = computed(() => props.days.map((d, i) => dayName(d.date, i)))
const summary = computed(() =>
  t('dashboard.trend.summary', { min: number(Math.min(...values.value)), max: number(Math.max(...values.value)), today: number(today.value) }),
)
</script>

<template>
  <section class="card trend" aria-labelledby="trend-title">
    <div class="trend-head">
      <h2 id="trend-title">{{ t('dashboard.trend.title') }}</h2>
      <span class="today">{{ t('dashboard.trend.todaySoFar', { n: number(today) }) }}</span>
    </div>
    <div class="plot">
      <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" class="chart" role="img" :aria-label="summary">
        <line :x1="PAD_X" :x2="W - PAD_X" :y1="H - 2" :y2="H - 2" class="base" vector-effect="non-scaling-stroke" />
        <polyline :points="line" class="line" vector-effect="non-scaling-stroke" />
      </svg>
      <!-- Today's dot is drawn outside the stretched SVG so it stays round -->
      <span v-if="last" class="end" :style="{ left: `${(last.x / W) * 100}%`, top: `${(last.y / H) * 100}%` }" aria-hidden="true" />
    </div>
    <ol class="days" aria-hidden="true">
      <li v-for="(label, index) in labels" :key="days[index]!.date" :class="{ now: index === labels.length - 1 }">{{ label }}</li>
    </ol>
    <table class="sr-only">
      <caption>{{ t('dashboard.trend.title') }}</caption>
      <tbody>
        <tr v-for="(day, index) in days" :key="day.date">
          <th scope="row">{{ labels[index] }}</th>
          <td>{{ number(day.requests) }}</td>
        </tr>
      </tbody>
    </table>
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
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
}
.today {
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
.days {
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding: 0 2px;
  list-style: none;
  font-size: 12px;
  color: var(--text-faint);
}
.days .now {
  color: var(--text);
  font-weight: 600;
}
</style>
