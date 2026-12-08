<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppIcon from './AppIcon.vue'

// A pop-up window built on the browser's own <dialog>, so keyboard focus stays
// inside it and Escape closes it. Put buttons in the "footer" slot.
const props = defineProps<{ open: boolean; title: string; wide?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
const dialog = ref<HTMLDialogElement | null>(null)

watch(
  () => props.open,
  (open) => {
    const el = dialog.value
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  },
  { flush: 'post' },
)

onBeforeUnmount(() => dialog.value?.open && dialog.value.close())

// Click on the dark area outside the box closes it
function onClick(event: MouseEvent) {
  if (event.target === dialog.value) emit('close')
}
</script>

<template>
  <dialog ref="dialog" class="dialog" :class="{ wide }" :aria-label="title" @cancel.prevent="emit('close')" @click="onClick">
    <div class="box">
      <header class="head">
        <h2>{{ title }}</h2>
        <button type="button" class="x" :aria-label="t('common.close')" @click="emit('close')">
          <AppIcon name="close" :size="18" />
        </button>
      </header>
      <div class="body">
        <slot />
      </div>
      <footer v-if="$slots.footer" class="foot">
        <slot name="footer" />
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.dialog {
  padding: 0;
  border: 0;
  background: transparent;
  width: min(520px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  color: var(--text);
}
.dialog.wide {
  width: min(680px, calc(100vw - 24px));
}
.dialog::backdrop {
  background: rgba(30, 20, 14, 0.5);
}
.dialog[open] {
  animation: pop var(--dur-base) var(--ease-out);
}
@keyframes pop {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }
}
.box {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 24px);
  background: var(--surface);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 16px 12px 20px;
}
[dir='rtl'] .head {
  padding: 16px 20px 12px 16px;
}
.head h2 {
  font-size: 18px;
  font-weight: 650;
}
.x {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--text-muted);
}
.x:hover {
  background: var(--surface-muted);
}
.body {
  padding: 0 20px 16px;
  overflow-y: auto;
  display: grid;
  gap: 14px;
}
.foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid var(--border);
  background: var(--page);
}
</style>
