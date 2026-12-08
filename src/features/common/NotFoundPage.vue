<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <section class="nf card">
    <h1>{{ t('notFound.title') }}</h1>
    <p>{{ t('notFound.body') }}</p>
    <RouterLink :to="{ name: 'dashboard' }" class="btn">{{ t('notFound.back') }}</RouterLink>
  </section>
</template>

<style scoped>
.nf {
  padding: 32px 24px;
  display: grid;
  gap: 12px;
  justify-items: start;
}
.nf p {
  margin: 0;
  color: var(--text-muted);
}
</style>
