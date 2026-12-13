<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppDialog from './AppDialog.vue'

// A photo thumbnail. Tap or press Enter to see it full size; Escape closes it.
// Shows a grey box with its label if the image can't load.
defineProps<{ src: string; alt: string; caption?: string }>()
const { t } = useI18n()
const failed = ref(false)
const open = ref(false)
</script>

<template>
  <figure class="photo">
    <button type="button" class="thumb" :aria-label="t('common.enlargePhoto', { alt })" :disabled="failed" @click="open = true">
      <img v-if="!failed" :src="src" :alt="alt" loading="lazy" @error="failed = true" />
      <span v-else class="fallback" role="img" :aria-label="alt">{{ alt }}</span>
    </button>
    <figcaption v-if="caption">{{ caption }}</figcaption>

    <AppDialog :open="open" :title="caption || alt || t('common.photoViewer')" wide @close="open = false">
      <img class="full" :src="src" :alt="alt" />
    </AppDialog>
  </figure>
</template>

<style scoped>
.photo {
  margin: 0;
  display: grid;
  gap: 6px;
}
.thumb {
  display: block;
  padding: 0;
  border: 0;
  background: none;
  border-radius: var(--radius);
  cursor: zoom-in;
}
.thumb:disabled {
  cursor: default;
}
.thumb img,
.fallback {
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: var(--radius);
  background: var(--surface-muted);
  border: 1px solid var(--border);
}
.thumb:hover:not(:disabled) img {
  filter: brightness(0.95);
}
.fallback {
  padding: 8px;
  text-align: center;
  font-size: 12px;
  color: var(--text-muted);
}
figcaption {
  font-size: 12px;
  color: var(--text-muted);
}
.full {
  display: block;
  width: 100%;
  max-height: 70dvh;
  object-fit: contain;
  border-radius: var(--radius);
  background: var(--surface-muted);
}
</style>
