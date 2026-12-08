<script setup lang="ts">
import { computed } from 'vue'
import { categoryIconPaths, type CategoryIconName } from './categoryIcons'

const props = defineProps<{ name: string }>()
// Unknown names fall back to the wrench
const paths = computed(() => categoryIconPaths[props.name as CategoryIconName] ?? categoryIconPaths.tool)
</script>

<template>
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path v-for="(d, i) in paths" :key="i" :d="d" />
  </svg>
</template>
