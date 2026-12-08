// Shared look for every chart: thin marks, quiet grid, readable labels.
// The two series colours were checked for colour-blind safety and contrast
// (blue + terracotta, both pass the palette validator on a white background).
import type { ChartOptions } from 'chart.js'

export const SERIES_1 = '#2f74b5' // blue
export const SERIES_2 = '#d0682a' // terracotta
export const GRID = '#ece9e3'
export const TEXT_MUTED = '#5f5a53'

function fontFamily() {
  return getComputedStyle(document.documentElement).getPropertyValue('--font').trim() || 'system-ui'
}

export function baseOptions(rtl: boolean, locale: string): ChartOptions<'bar' | 'line'> {
  const family = fontFamily()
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
        labels: { boxWidth: 10, boxHeight: 10, useBorderRadius: true, borderRadius: 2, color: TEXT_MUTED, font: { family, size: 12 } },
      },
      tooltip: {
        rtl,
        backgroundColor: '#231f1b',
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
        border: { color: GRID },
        ticks: { color: TEXT_MUTED, font: { family, size: 11 }, maxRotation: 0, autoSkipPadding: 16 },
      },
      y: {
        position: rtl ? 'right' : 'left',
        beginAtZero: true,
        grid: { color: GRID },
        border: { display: false },
        ticks: { color: TEXT_MUTED, font: { family, size: 11 }, precision: 0 },
      },
    },
  }
}
