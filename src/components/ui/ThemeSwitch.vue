<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { setTheme, themeChoice, type ThemeChoice } from '@/theme'
import AppIcon from './AppIcon.vue'

// One button that goes Auto -> Light -> Dark. It says the current choice, and what a click does.
const { t } = useI18n()
const order: ThemeChoice[] = ['auto', 'light', 'dark']
const next = computed(() => order[(order.indexOf(themeChoice.value) + 1) % order.length]!)
const icon = computed(() => (themeChoice.value === 'light' ? 'sun' : themeChoice.value === 'dark' ? 'moon' : 'monitor'))
</script>

<template>
  <button
    type="button"
    class="btn btn-ghost theme"
    :aria-label="t('theme.label', { current: t(`theme.${themeChoice}`), next: t(`theme.${next}`) })"
    :title="t('theme.label', { current: t(`theme.${themeChoice}`), next: t(`theme.${next}`) })"
    @click="setTheme(next)"
  >
    <AppIcon :name="icon" :size="18" />
    <span>{{ t(`theme.${themeChoice}`) }}</span>
  </button>
</template>

<style scoped>
.theme {
  min-height: 40px;
  padding: 0 10px;
  font-weight: 600;
}
</style>
