<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { PAGE_SIZE } from '@/api/paging'
import { useFormat } from '@/composables/useFormat'

// Footer under a long list: "Load more", or a quiet note at the end.
// Hidden when the whole list fit on the first page, so short lists stay clean.
defineProps<{ hasMore: boolean; busy: boolean; failed?: boolean; shown: number }>()
const emit = defineEmits<{ more: [] }>()
const { t } = useI18n()
const { number } = useFormat()
</script>

<template>
  <div v-if="hasMore || shown > PAGE_SIZE || failed" class="load-more">
    <p class="shown" aria-live="polite">{{ t('common.shown', { n: number(shown) }) }}</p>
    <button v-if="hasMore" type="button" class="btn" :disabled="busy" :aria-busy="busy" @click="emit('more')">
      {{ busy ? t('common.loadingMore') : t('common.loadMore') }}
    </button>
    <p v-else class="end">{{ t('common.endOfList') }}</p>
    <p v-if="failed" class="field-error" role="alert">{{ t('common.loadMoreFailed') }}</p>
  </div>
</template>

<style scoped>
.load-more {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 16px;
  border-top: 1px solid var(--border);
}
.shown,
.end {
  margin: 0;
  font-size: 13px;
  color: var(--text-faint);
}
.shown {
  color: var(--text-muted);
}
</style>
