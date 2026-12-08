<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { applyLocale } from '@/i18n'
import AppIcon from './AppIcon.vue'

const { t, locale } = useI18n()

function toggle() {
  applyLocale(locale.value === 'ar' ? 'en' : 'ar')
}
</script>

<template>
  <button type="button" class="btn btn-ghost lang" :aria-label="t('app.languageLabel')" @click="toggle">
    <AppIcon name="globe" :size="18" />
    <span :lang="locale === 'ar' ? 'en' : 'ar'">{{ t('app.language') }}</span>
  </button>
</template>

<style scoped>
.lang {
  min-height: 40px;
  padding: 0 10px;
  font-weight: 600;
}
</style>
