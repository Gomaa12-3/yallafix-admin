<script setup lang="ts">
import { ref } from 'vue'

// A photo that shows a grey box with its label if the image can't load
defineProps<{ src: string; alt: string; caption?: string }>()
const failed = ref(false)
</script>

<template>
  <figure class="photo">
    <img v-if="!failed" :src="src" :alt="alt" loading="lazy" @error="failed = true" />
    <div v-else class="fallback" role="img" :aria-label="alt">{{ alt }}</div>
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.photo {
  margin: 0;
  display: grid;
  gap: 6px;
}
img,
.fallback {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: var(--radius);
  background: var(--surface-muted);
  border: 1px solid var(--border);
}
.fallback {
  display: grid;
  place-items: center;
  padding: 8px;
  text-align: center;
  font-size: 12px;
  color: var(--text-muted);
}
figcaption {
  font-size: 12px;
  color: var(--text-muted);
}
</style>
