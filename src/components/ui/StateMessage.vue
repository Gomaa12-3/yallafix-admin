<script setup lang="ts">
import AppIcon from './AppIcon.vue'

// One component for "empty" and "error" messages, so they look the same everywhere
defineProps<{
  kind: 'empty' | 'error'
  title: string
  body?: string
  actionLabel?: string
}>()
const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <div class="state" :role="kind === 'error' ? 'alert' : undefined">
    <span class="icon" :class="kind">
      <AppIcon :name="kind === 'error' ? 'alert' : 'check'" :size="22" />
    </span>
    <p class="title">{{ title }}</p>
    <p v-if="body" class="body">{{ body }}</p>
    <button v-if="actionLabel" type="button" class="btn" @click="emit('action')">{{ actionLabel }}</button>
  </div>
</template>

<style scoped>
.state {
  display: grid;
  justify-items: center;
  gap: 8px;
  text-align: center;
  padding: 32px 16px;
}
.icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
}
.icon.empty {
  background: var(--success-bg);
  color: var(--success);
}
.icon.error {
  background: var(--danger-bg);
  color: var(--danger);
}
.title {
  margin: 0;
  font-weight: 700;
}
.body {
  margin: 0 0 8px;
  color: var(--text-muted);
  max-width: 36ch;
}
</style>
