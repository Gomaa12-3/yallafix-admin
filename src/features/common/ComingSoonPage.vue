<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

// Placeholder for sections we haven't built yet
const route = useRoute()
const { t } = useI18n()
const title = computed(() => (route.meta.titleKey ? t(route.meta.titleKey) : ''))
</script>

<template>
  <section class="soon">
    <h1>{{ title }}</h1>
    <div class="card box">
      <p>{{ t('comingSoon.body') }}</p>
      <RouterLink :to="{ name: 'dashboard' }" class="btn">{{ t('comingSoon.back') }}</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.soon {
  display: grid;
  gap: 16px;
}
h1 {
  font-size: 26px;
}
.box {
  padding: 24px;
  display: grid;
  gap: 16px;
  justify-items: start;
}
.box p {
  margin: 0;
  color: var(--text-muted);
}
</style>
