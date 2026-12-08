<script setup lang="ts">
import { watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

const route = useRoute()
const { t } = useI18n()

// Browser tab title follows the page and the language
watchEffect(() => {
  const page = route.meta.titleKey ? t(route.meta.titleKey) : ''
  document.title = page ? `${page} · ${t('app.name')} ${t('app.admin')}` : `${t('app.name')} ${t('app.admin')}`
})
</script>

<template>
  <RouterView />
</template>
