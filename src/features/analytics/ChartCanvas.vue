<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartConfiguration,
} from 'chart.js'

// Only the Chart.js parts we use are loaded, to keep the app small
Chart.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler)

// One chart. The page builds the config; this component draws it and redraws when it changes.
// "label" is read by screen readers instead of the picture.
const props = defineProps<{ config: ChartConfiguration; label: string; height?: number }>()
const canvas = ref<HTMLCanvasElement | null>(null)
let chart: Chart | null = null

function draw() {
  if (!canvas.value) return
  chart?.destroy()
  chart = new Chart(canvas.value, props.config)
}

onMounted(draw)
watch(() => props.config, draw)
onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <div class="chart" :style="{ height: `${height ?? 260}px` }">
    <canvas ref="canvas" role="img" :aria-label="label" />
  </div>
</template>

<style scoped>
.chart {
  position: relative;
  width: 100%;
}
</style>
