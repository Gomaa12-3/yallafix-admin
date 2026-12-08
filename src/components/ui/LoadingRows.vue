<script setup lang="ts">
// Grey placeholder rows while a list loads
withDefaults(defineProps<{ rows?: number }>(), { rows: 5 })
</script>

<template>
  <div class="rows" aria-hidden="true">
    <div v-for="n in rows" :key="n" class="row">
      <span class="skeleton dot" />
      <span class="lines">
        <span class="skeleton line short" />
        <span class="skeleton line" />
      </span>
    </div>
  </div>
</template>

<style scoped>
.rows {
  padding: 6px 18px;
}
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 68px;
}
.dot {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
}
.lines {
  flex: 1;
  display: grid;
  gap: 8px;
}
.line {
  height: 14px;
}
.line.short {
  width: 40%;
  height: 11px;
}
</style>
