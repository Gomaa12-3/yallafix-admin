<script setup lang="ts">
// Title row at the top of every section. Buttons go in the default slot.
defineProps<{ title: string; subtitle?: string }>()
</script>

<template>
  <header class="page-head">
    <div>
      <h1>{{ title }}</h1>
      <p v-if="subtitle" class="sub">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.default" class="actions">
      <slot />
    </div>
  </header>
</template>

<style scoped>
.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 16px;
}
h1 {
  font-size: 28px;
  font-weight: 650;
}
.sub {
  margin: 4px 0 0;
  color: var(--text-muted);
  max-width: 70ch;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>
