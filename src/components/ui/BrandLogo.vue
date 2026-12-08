<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{ showAdmin?: boolean; inverse?: boolean }>()
const { t } = useI18n()
</script>

<template>
  <span class="brand" :class="{ inverse }">
    <span class="word" dir="ltr"><span class="yalla">yalla</span><span class="fix">Fix</span></span>
    <span v-if="showAdmin" class="tag">{{ t('app.admin') }}</span>
  </span>
</template>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.word {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.5px;
}
.yalla {
  color: var(--brand-brown);
}
.fix {
  color: var(--brand-blue);
}
.inverse .yalla {
  color: #fff;
}
.inverse .fix {
  color: #a9c6df;
}
.inverse .tag {
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
}
.tag {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--brand-blue-soft);
  color: var(--info);
}
</style>
