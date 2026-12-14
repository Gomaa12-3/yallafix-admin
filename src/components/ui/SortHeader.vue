<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppIcon from './AppIcon.vue'

// A table column heading that sorts the list. The <th> around it gets aria-sort from the page;
// the button says what a click will do, for screen readers.
const props = defineProps<{ label: string; active: boolean; dir: 'asc' | 'desc'; align?: 'start' | 'end' }>()
const emit = defineEmits<{ sort: [] }>()
const { t } = useI18n()
const icon = computed(() => (!props.active ? 'sort' : props.dir === 'asc' ? 'sortAsc' : 'sortDesc'))
</script>

<template>
  <button type="button" class="sort" :class="[{ active }, align === 'end' ? 'end' : '']" @click="emit('sort')">
    <span>{{ label }}</span>
    <AppIcon :name="icon" :size="14" />
    <span class="sr-only">{{ active ? (dir === 'asc' ? t('table.sortedAsc') : t('table.sortedDesc')) : t('table.sortBy') }}</span>
  </button>
</template>

<style scoped>
.sort {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 32px;
  padding: 0 4px;
  margin-inline: -4px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.sort.end {
  flex-direction: row-reverse;
}
.sort:hover {
  color: var(--text);
  background: var(--surface-muted);
}
.sort .app-icon {
  opacity: 0.45;
}
.sort.active {
  color: var(--text);
}
.sort.active .app-icon {
  opacity: 1;
}
</style>
