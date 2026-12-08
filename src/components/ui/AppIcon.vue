<script setup lang="ts">
// Small outline icons drawn with SVG, so the app needs no icon library.
// Icons are decorative: the text next to them is what screen readers read.
export type IconName =
  | 'dashboard'
  | 'userCheck'
  | 'users'
  | 'clipboard'
  | 'flag'
  | 'cash'
  | 'category'
  | 'star'
  | 'chart'
  | 'settings'
  | 'logout'
  | 'menu'
  | 'close'
  | 'refresh'
  | 'camera'
  | 'scale'
  | 'globe'
  | 'eye'
  | 'eyeOff'
  | 'chevron'
  | 'alert'
  | 'check'

defineProps<{ name: IconName; size?: number }>()

const paths: Record<IconName, string[]> = {
  dashboard: ['M4 4h6v8H4z', 'M14 4h6v5h-6z', 'M14 13h6v7h-6z', 'M4 16h6v4H4z'],
  userCheck: ['M9 7a4 4 0 1 0 0 0.01', 'M3 21v-2a4 4 0 0 1 4-4h4', 'M15 19l2 2 4-4'],
  users: ['M9 7a4 4 0 1 0 0 0.01', 'M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2', 'M16 3.13a4 4 0 0 1 0 7.75', 'M21 21v-2a4 4 0 0 0-3-3.85'],
  clipboard: ['M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2', 'M9 3h6v4H9z', 'M9 12h6', 'M9 16h6'],
  flag: ['M5 21V4', 'M5 4h11l-2 4 2 4H5'],
  cash: ['M3 7h18v10H3z', 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0', 'M6 10v4', 'M18 10v4'],
  category: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M17 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6'],
  star: ['M12 17.75l-6.17 3.24 1.18-6.87-5-4.86 6.9-1L12 2l3.09 6.26 6.9 1-5 4.86 1.18 6.87z'],
  chart: ['M3 3v18h18', 'M7 15v2', 'M11 11v6', 'M15 8v9', 'M19 5v12'],
  settings: ['M12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6', 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.8-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.8H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.8-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.8 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.8H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1.1z'],
  logout: ['M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2', 'M9 12h12', 'M18 9l3 3-3 3'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  close: ['M18 6L6 18', 'M6 6l12 12'],
  refresh: ['M20 11A8.1 8.1 0 0 0 4.5 9M4 5v4h4', 'M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4'],
  camera: ['M5 7h3l2-3h4l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2', 'M12 16a3 3 0 1 0 0-6a3 3 0 1 0 0 6'],
  scale: ['M7 20h10', 'M12 4v16', 'M5 8h14', 'M5 8l-3 6a3 3 0 0 0 6 0z', 'M19 8l-3 6a3 3 0 0 0 6 0z'],
  globe: ['M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18', 'M3.6 9h16.8', 'M3.6 15h16.8', 'M12 3a14 14 0 0 1 0 18', 'M12 3a14 14 0 0 0 0 18'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12', 'M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6'],
  eyeOff: ['M3 3l18 18', 'M10.6 10.6a2 2 0 0 0 2.8 2.8', 'M9.4 5.2A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6'],
  chevron: ['M9 6l6 6-6 6'],
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0'],
  check: ['M5 12l5 5L20 7'],
}
</script>

<template>
  <svg
    :width="size ?? 20"
    :height="size ?? 20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
    class="app-icon"
    :class="{ 'flip-rtl': name === 'chevron' }"
  >
    <path v-for="(d, i) in paths[name]" :key="i" :d="d" />
  </svg>
</template>

<style scoped>
.app-icon {
  flex-shrink: 0;
}
/* Arrows point the other way in Arabic */
[dir='rtl'] .flip-rtl {
  transform: scaleX(-1);
}
</style>
