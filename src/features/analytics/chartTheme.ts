// Shared look for every chart: thin marks, quiet grid, readable labels.
// Colours come from the CSS colour roles (--chart-1, --chart-2, …), so charts follow light and dark mode.
// Both pairs were checked for colour-blind safety and contrast with the palette validator:
// light #2f74b5 + #d0682a on white, dark #5591d6 + #d87436 on #1d1a17.
import type { ChartOptions } from 'chart.js'

function cssVar(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

// Read these when building a chart (not once at start), so a theme change is picked up
export const chartColors = () => ({
  series1: cssVar('--chart-1', '#2f74b5'),
  series2: cssVar('--chart-2', '#d0682a'),
  grid: cssVar('--chart-grid', '#ece9e3'),
  text: cssVar('--text-muted', '#5f5a53'),
  tooltip: cssVar('--chart-tooltip', '#231f1b'),
})

export function baseOptions(rtl: boolean, locale: string): ChartOptions<'bar' | 'line'> {
  const family = cssVar('--font', 'system-ui')
  const c = chartColors()
  return {
    responsive: true,
    maintainAspectRatio: false,
    locale,
    animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 400 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: false,
        rtl,
        align: 'start',
        labels: { boxWidth: 10, boxHeight: 10, useBorderRadius: true, borderRadius: 2, color: c.text, font: { family, size: 12 } },
      },
      tooltip: {
        rtl,
        backgroundColor: c.tooltip,
        padding: 10,
        cornerRadius: 8,
        titleFont: { family, size: 12, weight: 'bold' },
        bodyFont: { family, size: 12 },
        boxPadding: 4,
        usePointStyle: true,
      },
    },
    scales: {
      x: {
        reverse: rtl,
        grid: { display: false },
        border: { color: c.grid },
        ticks: { color: c.text, font: { family, size: 11 }, maxRotation: 0, autoSkipPadding: 16 },
      },
      y: {
        position: rtl ? 'right' : 'left',
        beginAtZero: true,
        grid: { color: c.grid },
        border: { display: false },
        ticks: { color: c.text, font: { family, size: 11 }, precision: 0 },
      },
    },
  }
}
