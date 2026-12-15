<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { createCategory, deleteCategory, listCategories, reorderCategories, updateCategory } from '@/api/categories'
import type { Category, CategoryInput } from '@/api/types'
import { ApiError } from '@/api/http'
import { useAsync } from '@/composables/useAsync'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/ui/PageHeader.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CategoryIcon from './CategoryIcon.vue'
import { categoryIcons } from './categoryIcons'

// Service categories: create (UC-A11), edit (UC-A12), delete (UC-A13).
// Each category also sets the unpaid fee cover (PRM-19).
const { t, locale } = useI18n()
const toast = useToastStore()
const categories = useAsync(listCategories)
onMounted(categories.run)

const list = computed(() => categories.data.value ?? [])
const displayName = (c: Category) => (locale.value === 'ar' ? c.nameAr : c.nameEn)

// ----- Create / edit form -----
const formOpen = ref(false)
const editing = ref<Category | null>(null)
const saving = ref(false)
const form = reactive<CategoryInput>({ nameEn: '', nameAr: '', description: '', icon: 'tool', coverPercent: 50 })
const errors = reactive({ nameEn: '', nameAr: '', description: '', coverPercent: '' })

function openForm(category: Category | null) {
  editing.value = category
  Object.assign(form, category ? { nameEn: category.nameEn, nameAr: category.nameAr, description: category.description, icon: category.icon, coverPercent: category.coverPercent } : { nameEn: '', nameAr: '', description: '', icon: 'tool', coverPercent: 50 })
  Object.assign(errors, { nameEn: '', nameAr: '', description: '', coverPercent: '' })
  formOpen.value = true
}

function validate() {
  errors.nameEn = form.nameEn.trim() ? '' : t('categories.nameRequired')
  errors.nameAr = form.nameAr.trim() ? '' : t('categories.nameRequired')
  errors.description = form.description.trim() ? '' : t('categories.descriptionRequired')
  const cover = Number(form.coverPercent)
  errors.coverPercent = Number.isFinite(cover) && cover >= 0 && cover <= 100 ? '' : t('categories.coverRange')
  return !errors.nameEn && !errors.nameAr && !errors.description && !errors.coverPercent
}

async function save() {
  if (!validate() || saving.value) return
  saving.value = true
  const input: CategoryInput = { ...form, nameEn: form.nameEn.trim(), nameAr: form.nameAr.trim(), description: form.description.trim(), coverPercent: Number(form.coverPercent) }
  try {
    if (editing.value) await updateCategory(editing.value.id, input)
    else await createCategory(input)
    formOpen.value = false
    toast.show(editing.value ? t('categories.updated') : t('categories.created'))
    await categories.run()
  } catch (error) {
    if (error instanceof ApiError && error.code === 'name_taken') errors.nameEn = t('categories.nameTaken')
    else toast.show(t('common.actionFailed'), 'error')
  } finally {
    saving.value = false
  }
}

// ----- Order (service_categories.sort_order: the landing page and every category list use it) -----
const moving = ref(false)
const moveMessage = ref('')
async function move(index: number, step: -1 | 1) {
  const current = categories.data.value
  const target = index + step
  if (!current || moving.value || target < 0 || target >= current.length) return
  const next = [...current]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item!)
  categories.data.value = next // show it at once; the server's answer replaces it
  moving.value = true
  try {
    categories.data.value = await reorderCategories(next.map((c) => c.id))
    moveMessage.value = t('categories.moved', { name: displayName(item!), n: target + 1 })
  } catch {
    toast.show(t('categories.orderFailed'), 'error')
    await categories.run()
  } finally {
    moving.value = false
  }
}

// ----- Delete -----
const deleting = ref<Category | null>(null)
const deleteBusy = ref(false)
const inUse = computed(() => !!deleting.value && (deleting.value.providers > 0 || deleting.value.openRequests > 0))

async function confirmDelete() {
  const category = deleting.value
  if (!category || inUse.value) return
  deleteBusy.value = true
  try {
    await deleteCategory(category.id)
    deleting.value = null
    toast.show(t('categories.deleted'))
    await categories.run()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    deleteBusy.value = false
  }
}
</script>

<template>
  <div class="page">
    <PageHeader :title="t('categories.title')" :subtitle="t('categories.subtitle')">
      <button type="button" class="btn btn-primary" @click="openForm(null)">
        <AppIcon name="plus" :size="18" />
        {{ t('categories.add') }}
      </button>
    </PageHeader>
    <p v-if="list.length > 1" class="order-note">{{ t('categories.orderNote') }}</p>

    <div v-if="categories.error.value && !categories.data.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="categories.run()" />
    </div>
    <div v-else-if="!categories.data.value" class="grid" aria-busy="true">
      <div v-for="n in 6" :key="n" class="skeleton tile-skeleton" />
    </div>
    <div v-else-if="list.length === 0" class="card">
      <StateMessage kind="empty" :title="t('categories.emptyTitle')" :body="t('categories.emptyBody')" :action-label="t('categories.add')" @action="openForm(null)" />
    </div>
    <ul v-else class="grid">
      <li v-for="(category, index) in list" :key="category.id" class="cat card rise" :style="{ '--i': index }">
        <div class="cat-head">
          <span class="position tnum" :aria-label="t('categories.position', { n: index + 1 })">{{ index + 1 }}</span>
          <span class="cat-icon"><CategoryIcon :name="category.icon" /></span>
          <div class="cat-names">
            <h2>{{ displayName(category) }}</h2>
            <p :lang="locale === 'ar' ? 'en' : 'ar'">{{ locale === 'ar' ? category.nameEn : category.nameAr }}</p>
          </div>
        </div>
        <p class="desc">{{ category.description }}</p>
        <ul class="facts">
          <li>{{ t('categories.providersCount', { n: category.providers }) }}</li>
          <li>{{ t('categories.openRequests', { n: category.openRequests }) }}</li>
          <li>
            {{ t('categories.cover') }}: <strong class="tnum">{{ t('categories.coverValue', { n: category.coverPercent }) }}</strong>
          </li>
        </ul>
        <div class="cat-actions">
          <button type="button" class="btn btn-sm" @click="openForm(category)">
            <AppIcon name="edit" :size="16" />
            {{ t('categories.edit') }}
            <span class="sr-only">{{ displayName(category) }}</span>
          </button>
          <button type="button" class="btn btn-sm btn-ghost danger-text" @click="deleting = category">
            <AppIcon name="trash" :size="16" />
            {{ t('categories.delete') }}
            <span class="sr-only">{{ displayName(category) }}</span>
          </button>
          <span class="order">
            <button type="button" class="btn btn-sm btn-ghost icon-btn" :disabled="index === 0 || moving" :aria-label="t('categories.moveEarlier', { name: displayName(category) })" :title="t('categories.moveEarlier', { name: displayName(category) })" @click="move(index, -1)">
              <AppIcon name="arrowUp" :size="16" />
            </button>
            <button type="button" class="btn btn-sm btn-ghost icon-btn" :disabled="index === list.length - 1 || moving" :aria-label="t('categories.moveLater', { name: displayName(category) })" :title="t('categories.moveLater', { name: displayName(category) })" @click="move(index, 1)">
              <AppIcon name="arrowDown" :size="16" />
            </button>
          </span>
        </div>
      </li>
    </ul>

    <p class="sr-only" role="status" aria-live="polite">{{ moveMessage }}</p>

    <AppDialog :open="formOpen" :title="editing ? t('categories.editTitle', { name: displayName(editing) }) : t('categories.createTitle')" wide @close="formOpen = false">
      <form id="category-form" class="form" novalidate @submit.prevent="save">
        <div class="two">
          <div class="field">
            <label for="cat-en">{{ t('categories.nameEn') }}</label>
            <input id="cat-en" v-model="form.nameEn" dir="ltr" :aria-invalid="!!errors.nameEn" :aria-describedby="errors.nameEn ? 'cat-en-error' : undefined" />
            <p v-if="errors.nameEn" id="cat-en-error" class="field-error">{{ errors.nameEn }}</p>
          </div>
          <div class="field">
            <label for="cat-ar">{{ t('categories.nameAr') }}</label>
            <input id="cat-ar" v-model="form.nameAr" dir="rtl" lang="ar" :aria-invalid="!!errors.nameAr" :aria-describedby="errors.nameAr ? 'cat-ar-error' : undefined" />
            <p v-if="errors.nameAr" id="cat-ar-error" class="field-error">{{ errors.nameAr }}</p>
          </div>
        </div>
        <div class="field">
          <label for="cat-desc">{{ t('categories.description') }}</label>
          <textarea id="cat-desc" v-model="form.description" rows="2" :aria-invalid="!!errors.description" :aria-describedby="errors.description ? 'cat-desc-error' : undefined" />
          <p v-if="errors.description" id="cat-desc-error" class="field-error">{{ errors.description }}</p>
        </div>
        <fieldset class="field icons">
          <legend>{{ t('categories.icon') }}</legend>
          <label v-for="icon in categoryIcons" :key="icon" class="icon-choice" :class="{ picked: form.icon === icon }">
            <input v-model="form.icon" type="radio" name="cat-icon" :value="icon" class="sr-only" />
            <CategoryIcon :name="icon" />
            <span class="sr-only">{{ t(`categories.icons.${icon}`) }}</span>
          </label>
        </fieldset>
        <div class="field narrow">
          <label for="cat-cover">{{ t('categories.coverLabel') }}</label>
          <p class="field-hint">{{ t('categories.coverHint') }}</p>
          <input id="cat-cover" v-model.number="form.coverPercent" type="number" min="0" max="100" step="1" inputmode="numeric" :aria-invalid="!!errors.coverPercent" :aria-describedby="errors.coverPercent ? 'cat-cover-error' : undefined" />
          <p v-if="errors.coverPercent" id="cat-cover-error" class="field-error">{{ errors.coverPercent }}</p>
        </div>
      </form>
      <template #footer>
        <button type="button" class="btn" @click="formOpen = false">{{ t('common.cancel') }}</button>
        <button type="submit" form="category-form" class="btn btn-primary" :disabled="saving" :aria-busy="saving">
          {{ saving ? t('common.saving') : t('categories.save') }}
        </button>
      </template>
    </AppDialog>

    <ConfirmDialog
      v-if="deleting"
      :open="!!deleting"
      :title="t('categories.deleteTitle', { name: displayName(deleting) })"
      :message="inUse ? '' : t('categories.deleteBody')"
      :confirm-label="t('categories.delete')"
      tone="danger"
      :busy="deleteBusy"
      :can-confirm="!inUse"
      @close="deleting = null"
      @confirm="confirmDelete"
    >
      <p v-if="inUse" class="note warning">
        <AppIcon name="alert" :size="18" />
        {{ t('categories.inUse', { name: displayName(deleting), providers: deleting.providers, requests: deleting.openRequests }) }}
      </p>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}
.tile-skeleton {
  height: 200px;
  border-radius: var(--radius-lg);
}
.cat {
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 18px;
}
.cat-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.cat-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--select-soft);
  color: var(--info);
}
.cat-names h2 {
  font-size: 17px;
  font-weight: 650;
}
.cat-names p {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.desc {
  margin: 0;
  font-size: 14px;
  color: var(--text-muted);
}
.facts {
  list-style: none;
  margin: 0;
  padding: 10px 0 0;
  border-top: 1px solid var(--border);
  display: grid;
  gap: 4px;
  font-size: 14px;
}
.cat-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
}
.order {
  display: inline-flex;
  gap: 4px;
  margin-inline-start: auto;
}
.icon-btn {
  min-width: 40px;
  padding-inline: 8px;
}
.position {
  flex: none;
  display: grid;
  place-items: center;
  min-width: 26px;
  height: 26px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 650;
  background: var(--surface-muted);
  color: var(--text-muted);
}
.order-note {
  margin: -8px 0 0;
  font-size: 14px;
  color: var(--text-muted);
}
.danger-text {
  color: var(--danger);
}
.form {
  display: grid;
  gap: 16px;
}
.two {
  display: grid;
  gap: 16px;
}
@media (min-width: 560px) {
  .two {
    grid-template-columns: 1fr 1fr;
  }
}
.icons {
  border: 0;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.icons legend {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 8px;
}
.icon-choice {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  cursor: pointer;
  color: var(--text-muted);
}
.icon-choice:hover {
  background: var(--surface-muted);
}
.icon-choice.picked {
  border: 2px solid var(--action);
  color: var(--action);
  background: var(--surface-muted);
}
.icon-choice:has(:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
.narrow {
  max-width: 260px;
}
</style>
