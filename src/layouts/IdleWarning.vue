<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import AppDialog from '@/components/ui/AppDialog.vue'

// "Are you still there?" shown for the last minute before inactivity logout.
defineProps<{ open: boolean; seconds: number }>()
const emit = defineEmits<{ stay: []; logout: [] }>()
const { t } = useI18n()
</script>

<template>
  <!-- Escape or clicking outside also counts as "I'm still here" -->
  <AppDialog :open="open" :title="t('session.stillThereTitle')" @close="emit('stay')">
    <p class="body" role="timer" aria-live="off">{{ t('session.stillThereBody', { s: seconds }) }}</p>
    <template #footer>
      <button type="button" class="btn" @click="emit('logout')">{{ t('session.logoutNow') }}</button>
      <button type="button" class="btn btn-primary" autofocus @click="emit('stay')">{{ t('session.stay') }}</button>
    </template>
  </AppDialog>
</template>

<style scoped>
.body {
  margin: 0;
  font-variant-numeric: tabular-nums;
}
</style>
