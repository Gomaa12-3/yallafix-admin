<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import AppIcon from './AppIcon.vue'

// List on one side, details on the other (big screens).
// On phones the list shows first; picking an item shows its details with a Back button.
defineProps<{ hasSelection: boolean; listLabel: string }>()
const emit = defineEmits<{ back: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="split" :class="{ selected: hasSelection }">
    <section class="list card" :aria-label="listLabel">
      <slot name="list" />
    </section>
    <section class="detail card">
      <button v-if="hasSelection" type="button" class="btn btn-ghost back" @click="emit('back')">
        <AppIcon name="chevron" :size="16" class="back-icon" />
        {{ t('common.backToList') }}
      </button>
      <slot name="detail" />
    </section>
  </div>
</template>

<style scoped>
.split {
  display: grid;
  gap: 16px;
}
.list,
.detail {
  overflow: hidden;
  min-width: 0;
}
.detail {
  display: none;
}
.split.selected .list {
  display: none;
}
.split.selected .detail {
  display: block;
}
.back {
  margin: 8px 8px 0;
  min-height: 40px;
  padding: 0 10px;
}
.back-icon {
  transform: scaleX(-1);
}
[dir='rtl'] .back-icon {
  transform: none;
}
@media (min-width: 1024px) {
  .split {
    grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
    align-items: start;
  }
  .list,
  .split.selected .list {
    display: block;
    position: sticky;
    top: 24px;
    max-height: calc(100dvh - 48px);
    overflow-y: auto;
  }
  .detail {
    display: block;
  }
  .back {
    display: none;
  }
}
</style>
