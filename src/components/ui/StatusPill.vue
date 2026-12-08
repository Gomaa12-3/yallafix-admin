<script setup lang="ts">
import { computed } from 'vue'

// tone picks the colour: danger = red, warning = amber, info = blue, success = green, neutral = grey
const props = defineProps<{ tone: 'danger' | 'warning' | 'info' | 'success' | 'neutral'; label: string }>()

const toneClass = computed(() => `tone-${props.tone}`)
</script>

<template>
  <span class="pill" :class="toneClass">{{ label }}</span>
</template>

<style scoped>
.pill {
  display: inline-block;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 999px;
  white-space: nowrap;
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
.tone-success {
  background: var(--success-bg);
  color: var(--success);
}
.tone-neutral {
  background: var(--surface-muted);
  color: var(--text-muted);
}
</style>
