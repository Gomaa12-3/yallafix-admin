<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useToastStore } from '@/stores/toast'
import AppIcon from './AppIcon.vue'

const toastStore = useToastStore()
const { t } = useI18n()
</script>

<template>
  <div class="stack" aria-live="polite" role="status">
    <TransitionGroup name="toast">
      <div v-for="toast in toastStore.toasts" :key="toast.id" class="toast" :class="toast.tone">
        <AppIcon :name="toast.tone === 'error' ? 'alert' : 'check'" :size="18" />
        <span>{{ toast.text }}</span>
        <button type="button" class="close" :aria-label="t('common.close')" @click="toastStore.dismiss(toast.id)">
          <AppIcon name="close" :size="16" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.stack {
  position: fixed;
  z-index: 60;
  inset-inline: 16px;
  bottom: 16px;
  display: grid;
  justify-items: center;
  gap: 8px;
  pointer-events: none;
}
.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 440px;
  width: 100%;
  padding: 12px 12px 12px 16px;
  border-radius: var(--radius);
  background: var(--inverse);
  color: var(--on-inverse);
  box-shadow: 0 12px 32px -12px rgba(0, 0, 0, 0.4);
  font-size: 14px;
}
.toast span {
  flex: 1;
}
.toast.success :first-child {
  color: var(--inverse-ok);
}
.toast.error {
  background: var(--danger-solid);
  color: #ffffff;
}
.close {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
}
.close:hover {
  background: color-mix(in srgb, currentColor 14%, transparent);
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity var(--dur-base) var(--ease-out),
    transform var(--dur-base) var(--ease-out);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
@media (min-width: 960px) {
  .stack {
    inset-inline-start: auto;
    inset-inline-end: 24px;
    bottom: 24px;
    justify-items: end;
    width: 420px;
  }
}
</style>
