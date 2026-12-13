<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppDialog from './AppDialog.vue'

// "Are you sure?" window used for every admin decision.
// - requireReason: the admin must write why (shown to the provider or customer)
// - typeToConfirm: the admin must type this text first (for permanent actions)
const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message?: string
    confirmLabel: string
    cancelLabel?: string
    tone?: 'primary' | 'danger'
    requireReason?: boolean
    reasonLabel?: string
    reasonHint?: string
    typeToConfirm?: string
    busy?: boolean
    canConfirm?: boolean // extra check from the page (e.g. "pick at least one item")
  }>(),
  { canConfirm: true }, // Vue treats a missing true/false option as false, so default it to true
)
const emit = defineEmits<{ close: []; confirm: [reason: string] }>()
const { t } = useI18n()

// Unique ids, so two of these windows on one page never share labels
const uid = useId()
const reasonId = `${uid}-reason`
const reasonErrorId = `${uid}-reason-error`
const typeId = `${uid}-type`
const reason = ref('')
const typed = ref('')
const showErrors = ref(false)

watch(
  () => props.open,
  (open) => {
    if (open) {
      reason.value = ''
      typed.value = ''
      showErrors.value = false
    }
  },
)

const reasonMissing = computed(() => !!props.requireReason && reason.value.trim().length < 5)
const typedWrong = computed(() => !!props.typeToConfirm && typed.value.trim() !== props.typeToConfirm)

function submit() {
  showErrors.value = true
  if (reasonMissing.value || typedWrong.value || props.canConfirm === false || props.busy) return
  emit('confirm', reason.value.trim())
}
</script>

<template>
  <AppDialog :open="open" :title="title" @close="emit('close')">
    <p v-if="message" class="msg">{{ message }}</p>
    <slot />

    <div v-if="requireReason" class="field">
      <label :for="reasonId">{{ reasonLabel ?? t('common.reason') }}</label>
      <p v-if="reasonHint" class="hint">{{ reasonHint }}</p>
      <textarea :id="reasonId" v-model="reason" class="reason-input" rows="3" :aria-invalid="showErrors && reasonMissing" :aria-describedby="showErrors && reasonMissing ? reasonErrorId : undefined" />
      <p v-if="showErrors && reasonMissing" :id="reasonErrorId" class="field-error">{{ t('common.reasonRequired') }}</p>
    </div>

    <div v-if="typeToConfirm" class="field">
      <label :for="typeId">{{ t('common.typeToConfirm', { text: typeToConfirm }) }}</label>
      <input :id="typeId" class="type-input" v-model="typed" autocomplete="off" :aria-invalid="showErrors && typedWrong" />
      <p v-if="showErrors && typedWrong" class="field-error">{{ t('common.typeToConfirmError') }}</p>
    </div>

    <template #footer>
      <button type="button" class="btn" @click="emit('close')">{{ cancelLabel ?? t('common.cancel') }}</button>
      <button type="button" class="btn" :class="tone === 'danger' ? 'btn-danger' : 'btn-primary'" :disabled="busy" :aria-busy="busy" @click="submit">
        {{ busy ? t('common.working') : confirmLabel }}
      </button>
    </template>
  </AppDialog>
</template>

<style scoped>
.msg {
  margin: 0;
  color: var(--text-muted);
}
.hint {
  margin: -4px 0 0;
  font-size: 13px;
  color: var(--text-muted);
}
</style>
