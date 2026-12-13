<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { verifyId } from '@/api/applications'
import type { ProviderApplication } from '@/api/types'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import AppIcon from '@/components/ui/AppIcon.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'

// UC-A03: the admin confirms the document is readable, not expired and of the declared type,
// then marks the ID verified or refuses it. The application can only be approved after "verified".
const props = defineProps<{ app: ProviderApplication }>()
const emit = defineEmits<{ saved: [] }>()
const { t } = useI18n()
const { date } = useFormat()
const toast = useToastStore()

const checks = reactive({ readable: false, notExpired: false, typeMatches: false })
const note = ref('')
const saving = ref(false)
const refuseOpen = ref(false)

watch(
  () => props.app.id,
  () => {
    checks.readable = false
    checks.notExpired = false
    checks.typeMatches = false
    note.value = ''
  },
)

const expired = computed(() => new Date(props.app.idDocument.expiresOn).getTime() < Date.now())
const allChecked = computed(() => checks.readable && checks.notExpired && checks.typeMatches)
const verification = computed(() => props.app.idDocument.verification)

async function save(result: 'verified' | 'refused', text: string) {
  saving.value = true
  try {
    await verifyId(props.app.id, result, text)
    refuseOpen.value = false
    toast.show(t('applications.idSaved'))
    emit('saved')
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="id-check">
    <p v-if="verification" class="note" :class="verification.result === 'verified' ? 'success' : 'danger'">
      <AppIcon :name="verification.result === 'verified' ? 'shield' : 'alert'" :size="18" />
      <span>
        <strong>{{ verification.result === 'verified' ? t('applications.idVerified') : t('applications.idRefused') }}</strong>
        <template v-if="verification.note"> — <span dir="auto">{{ verification.note }}</span></template>
        <small class="by">{{ t('applications.idBy', { name: verification.by, date: date(verification.at) }) }}</small>
      </span>
    </p>

    <template v-else>
      <h4>{{ t('applications.idCheck') }}</h4>
      <p class="intro">{{ t('applications.idCheckIntro') }}</p>
      <p v-if="expired" class="note danger">
        <AppIcon name="alert" :size="18" />
        {{ t('applications.idExpiredWarning', { date: date(app.idDocument.expiresOn) }) }}
      </p>
      <label class="choice">
        <input v-model="checks.readable" type="checkbox" />
        <span>{{ t('applications.idReadable') }}</span>
      </label>
      <label class="choice">
        <input v-model="checks.notExpired" type="checkbox" :disabled="expired" />
        <span>{{ t('applications.idNotExpired') }}</span>
      </label>
      <label class="choice">
        <input v-model="checks.typeMatches" type="checkbox" />
        <span>{{ t('applications.idTypeMatches', { type: t(`applications.idTypes.${app.idDocument.type}`) }) }}</span>
      </label>
      <div class="field">
        <label :for="`id-note-${app.id}`">{{ t('applications.idNote') }}</label>
        <textarea :id="`id-note-${app.id}`" v-model="note" rows="2" />
      </div>
      <div class="buttons">
        <button type="button" class="btn" :disabled="saving" @click="refuseOpen = true">{{ t('applications.refuseId') }}</button>
        <button type="button" class="btn btn-primary" :disabled="!allChecked || saving" :aria-busy="saving" @click="save('verified', note.trim())">
          <AppIcon name="shield" :size="18" />
          {{ t('applications.markVerified') }}
        </button>
      </div>
    </template>

    <ConfirmDialog
      :open="refuseOpen"
      :title="t('applications.refuseTitle')"
      :message="t('applications.refuseBody')"
      :confirm-label="t('applications.refuseId')"
      tone="danger"
      :require-reason="true"
      :busy="saving"
      @close="refuseOpen = false"
      @confirm="(reason) => save('refused', reason)"
    />
  </div>
</template>

<style scoped>
.id-check {
  display: grid;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--page);
}
.id-check .note {
  margin: 0;
}
h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
}
.intro {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.choice {
  background: var(--surface);
}
.buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
.by {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  opacity: 0.85;
}
</style>
