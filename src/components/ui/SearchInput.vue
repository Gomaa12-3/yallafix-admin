<script setup lang="ts">
import AppIcon from './AppIcon.vue'

defineProps<{ label: string; placeholder?: string }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <div class="search">
    <label class="sr-only" for="page-search">{{ label }}</label>
    <span class="icon"><AppIcon name="search" :size="18" /></span>
    <input id="page-search" v-model="model" type="search" :placeholder="placeholder ?? label" autocomplete="off" />
  </div>
</template>

<style scoped>
.search {
  position: relative;
  flex: 1;
  min-width: 200px;
  max-width: 420px;
}
.icon {
  position: absolute;
  inset-inline-start: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-faint);
  display: flex;
}
input {
  width: 100%;
  min-height: 44px;
  padding-inline: 40px 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  background: var(--surface);
}
input:focus-visible {
  border-color: var(--brand-blue);
}
</style>
