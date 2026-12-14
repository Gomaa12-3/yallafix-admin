<script setup lang="ts" generic="T extends string">
// Row of tabs, e.g. "Open (4) | Closed". Arrow keys move between tabs.
defineProps<{ tabs: { value: T; label: string; count?: number }[]; label: string }>()
const model = defineModel<T>({ required: true })

function onKey(event: KeyboardEvent) {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
  if (!keys.includes(event.key)) return
  const buttons = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]'))
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
  const rtl = document.documentElement.dir === 'rtl'
  let next = index
  if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = buttons.length - 1
  else {
    const forward = (event.key === 'ArrowRight') !== rtl
    next = (index + (forward ? 1 : -1) + buttons.length) % buttons.length
  }
  buttons[next]?.focus()
  buttons[next]?.click()
  event.preventDefault()
}
</script>

<template>
  <div class="tabs" role="tablist" :aria-label="label" @keydown="onKey">
    <button
      v-for="tab in tabs"
      :key="tab.value"
      type="button"
      role="tab"
      class="tab"
      :class="{ active: model === tab.value }"
      :aria-selected="model === tab.value"
      :tabindex="model === tab.value ? 0 : -1"
      @click="model = tab.value"
    >
      {{ tab.label }}
      <span v-if="tab.count !== undefined" class="count num">{{ tab.count }}</span>
    </button>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid var(--border);
}
.tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font-weight: 600;
  white-space: nowrap;
}
.tab:hover {
  color: var(--text);
}
.tab.active {
  color: var(--text);
}
.tab.active::after {
  content: '';
  position: absolute;
  inset-inline: 8px;
  bottom: -1px;
  height: 2px;
  border-radius: 2px;
  background: var(--select);
}
.count {
  font-size: 12px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--text-muted);
}
.tab.active .count {
  background: var(--select);
  color: var(--on-select);
}
</style>
