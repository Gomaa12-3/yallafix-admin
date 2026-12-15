<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RouteLocationRaw } from 'vue-router'

// One number on the dashboard. If "to" is set, the tile opens that section.
// size "hero" = the large main tile of the grid.
const props = defineProps<{
  label: string
  value: number
  tone?: 'default' | 'warning' | 'danger'
  to?: RouteLocationRaw
  size?: 'hero' | 'small'
}>()

const { locale } = useI18n()
const formatted = computed(() => new Intl.NumberFormat(locale.value === 'ar' ? 'ar-EG' : 'en-US').format(props.value))
</script>

<template>
  <component :is="to ? 'RouterLink' : 'div'" :to="to" class="stat" :class="[`tone-${tone ?? 'default'}`, `size-${size ?? 'small'}`, { link: !!to }]">
    <span class="label">{{ label }}</span>
    <span class="value num">{{ formatted }}</span>
    <slot />
  </component>
</template>

<style scoped>
.stat {
  display: grid;
  align-content: start;
  gap: 4px;
  padding: 16px;
  border-radius: var(--radius-lg);
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text);
  text-decoration: none;
  transition:
    border-color var(--dur-fast) ease,
    transform var(--dur-fast) var(--ease-out);
}
.stat.link:hover {
  border-color: var(--border-strong);
}
.stat.link:active {
  transform: scale(0.98);
}
.label {
  font-size: 13px;
  color: var(--text-muted);
}
.value {
  font-size: 28px;
  font-weight: 600;
  line-height: 1.1;
}
.size-hero {
  align-content: space-between;
  padding: 20px;
  background: var(--hero);
  border-color: var(--hero);
  color: var(--on-hero);
}
.size-hero .label {
  color: rgba(255, 255, 255, 0.78);
  font-size: 14px;
}
.size-hero .value {
  font-size: 56px;
  line-height: 1.05;
}
.size-hero.link:hover {
  border-color: var(--hero-hover);
  background: var(--hero-hover);
}
.tone-warning .value {
  color: var(--warning);
}
.tone-danger .value {
  color: var(--danger);
}
</style>
