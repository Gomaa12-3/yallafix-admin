<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { quickSearch } from '@/api/search'
import type { SearchResults } from '@/api/types'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import { navItems } from './navItems'

// Quick search (Ctrl+K or the Search button): jump to any page, request, provider or customer.
// Built as a combobox: typing stays in the box, arrow keys move through the results, Enter opens one.
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
const router = useRouter()

const dialog = ref<HTMLDialogElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const query = ref('')
const results = ref<SearchResults | null>(null)
const loading = ref(false)
const failed = ref(false)
const active = ref(0)
let requestId = 0
let timer: number | undefined

type Option = { id: string; group: 'pages' | 'requests' | 'providers' | 'customers'; icon: IconName; title: string; meta?: string; pill?: { tone: 'neutral' | 'warning' | 'success' | 'danger' | 'info'; label: string }; to: RouteLocationRaw }

watch(
  () => props.open,
  async (open) => {
    const el = dialog.value
    if (!el) return
    if (open && !el.open) {
      query.value = ''
      results.value = null
      failed.value = false
      active.value = 0
      el.showModal()
      await nextTick()
      input.value?.focus()
    }
    if (!open && el.open) el.close()
  },
  { flush: 'post' },
)

// Ask the server 200 ms after typing stops; an older answer that arrives late is ignored
watch(query, (value) => {
  window.clearTimeout(timer)
  active.value = 0
  const term = value.trim()
  if (term.length < 2) {
    results.value = null
    loading.value = false
    failed.value = false
    return
  }
  loading.value = true
  timer = window.setTimeout(async () => {
    const id = ++requestId
    try {
      const found = await quickSearch(term)
      if (id !== requestId) return
      results.value = found
      failed.value = false
    } catch {
      if (id === requestId) failed.value = true
    } finally {
      if (id === requestId) loading.value = false
    }
  }, 200)
})

const pageOptions = computed<Option[]>(() => {
  const term = query.value.trim().toLowerCase()
  return navItems
    .filter((item) => !term || t(item.labelKey).toLowerCase().includes(term))
    .slice(0, term ? 4 : navItems.length)
    .map((item) => ({ id: `page-${item.name}`, group: 'pages', icon: item.icon, title: t(item.labelKey), to: { name: item.name } }))
})

const tone = (status: string) => (['suspended', 'pending'].includes(status) ? 'warning' : ['removed', 'cancelled'].includes(status) ? 'danger' : ['active', 'completed'].includes(status) ? 'success' : 'neutral')

const options = computed<Option[]>(() => {
  const r = results.value
  const list: Option[] = [...pageOptions.value]
  if (!r) return list
  for (const item of r.requests)
    list.push({ id: `req-${item.id}`, group: 'requests', icon: 'clipboard', title: `${item.ref} · ${item.category}`, meta: `${item.customerName} · ${item.providerName}`, pill: { tone: tone(item.status), label: t(`status.${item.status}`) }, to: { name: 'requestDetail', params: { id: item.id } } })
  for (const item of r.providers)
    list.push({ id: `prv-${item.id}`, group: 'providers', icon: 'users', title: item.name, meta: item.city, pill: { tone: tone(item.status), label: t(`status.${item.status}`) }, to: { name: 'providerDetail', params: { id: item.id } } })
  for (const item of r.customers)
    list.push({ id: `cus-${item.id}`, group: 'customers', icon: 'user', title: item.name, meta: item.city, pill: { tone: tone(item.status), label: t(`status.${item.status}`) }, to: { name: 'customerDetail', params: { id: item.id } } })
  return list
})
const groups = computed(() =>
  (['pages', 'requests', 'providers', 'customers'] as const)
    .map((key) => ({ key, items: options.value.filter((o) => o.group === key) }))
    .filter((g) => g.items.length),
)
const activeId = computed(() => (options.value[active.value] ? `qs-${options.value[active.value]!.id}` : undefined))
const nothingFound = computed(() => !!results.value && !loading.value && options.value.length === 0)

function move(step: number) {
  const count = options.value.length
  if (!count) return
  active.value = (active.value + step + count) % count
  nextTick(() => document.getElementById(activeId.value ?? '')?.scrollIntoView({ block: 'nearest' }))
}
function choose(option: Option | undefined) {
  if (!option) return
  emit('close')
  router.push(option.to)
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    move(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    move(-1)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    choose(options.value[active.value])
  }
}
const indexOf = (option: Option) => options.value.indexOf(option)
function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) emit('close')
}
</script>

<template>
  <dialog ref="dialog" class="qs" :aria-label="t('search.title')" @cancel.prevent="emit('close')" @click="onBackdrop">
    <div class="box">
      <div class="bar">
        <AppIcon name="search" :size="20" />
        <input
          ref="input"
          v-model="query"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="qs-list"
          :aria-activedescendant="activeId"
          :aria-label="t('search.label')"
          :placeholder="t('search.placeholder')"
          autocomplete="off"
          spellcheck="false"
          @keydown="onKey"
        />
        <kbd class="esc">Esc</kbd>
      </div>

      <div class="results">
        <ul id="qs-list" role="listbox" :aria-label="t('search.results')">
          <li v-for="group in groups" :key="group.key" role="group" :aria-labelledby="`qs-g-${group.key}`">
            <p :id="`qs-g-${group.key}`" class="group-title" role="presentation">{{ t(`search.groups.${group.key}`) }}</p>
            <ul role="presentation">
              <li
                v-for="option in group.items"
                :id="`qs-${option.id}`"
                :key="option.id"
                role="option"
                :aria-selected="indexOf(option) === active"
                class="option"
                :class="{ active: indexOf(option) === active }"
                @mousemove="active = indexOf(option)"
                @click="choose(option)"
              >
                <span class="icon" aria-hidden="true"><AppIcon :name="option.icon" :size="18" /></span>
                <span class="text">
                  <span class="title" dir="auto">{{ option.title }}</span>
                  <span v-if="option.meta" class="meta" dir="auto">{{ option.meta }}</span>
                </span>
                <StatusPill v-if="option.pill" :tone="option.pill.tone" :label="option.pill.label" />
              </li>
            </ul>
          </li>
        </ul>
        <p v-if="loading" class="state" role="status">{{ t('search.searching') }}</p>
        <p v-else-if="failed" class="state error" role="alert">{{ t('search.failed') }}</p>
        <p v-else-if="nothingFound" class="state" role="status">{{ t('search.nothing', { q: query.trim() }) }}</p>
        <p v-else-if="query.trim().length < 2" class="state hint">{{ t('search.hint') }}</p>
      </div>

      <p class="keys" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd> {{ t('search.keyMove') }}</span>
        <span><kbd>Enter</kbd> {{ t('search.keyOpen') }}</span>
      </p>
    </div>
  </dialog>
</template>

<style scoped>
.qs {
  width: min(640px, calc(100vw - 24px));
  max-height: min(560px, calc(100dvh - 48px));
  margin: 12vh auto auto;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.45);
}
.qs::backdrop {
  background: rgba(20, 14, 10, 0.45);
}
.box {
  display: flex;
  flex-direction: column;
  max-height: inherit;
}
.bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  color: var(--text-muted);
}
.bar input {
  flex: 1;
  min-width: 0;
  min-height: 40px;
  border: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 17px;
}
.bar input:focus-visible {
  outline: none; /* the whole window is the focus here */
}
kbd {
  display: inline-block;
  min-width: 22px;
  padding: 1px 6px;
  border: 1px solid var(--border-strong);
  border-bottom-width: 2px;
  border-radius: 6px;
  background: var(--surface-muted);
  color: var(--text-muted);
  font: 600 11px/1.5 var(--font);
  text-align: center;
}
.results {
  flex: 1;
  overflow-y: auto;
  padding: 6px 8px 8px;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.group-title {
  margin: 8px 8px 4px;
  font-size: 12px;
  font-weight: 650;
  color: var(--text-faint);
}
.option {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 6px 10px;
  border-radius: var(--radius);
  cursor: pointer;
}
.option.active {
  background: var(--select-soft);
  box-shadow: inset 0 0 0 1px var(--select);
}
.icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--surface-muted);
  color: var(--text-muted);
}
.option.active .icon {
  color: var(--select);
}
.text {
  display: grid;
  min-width: 0;
}
.title {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.meta {
  font-size: 13px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.state {
  margin: 12px 10px;
  font-size: 14px;
  color: var(--text-muted);
}
.state.error {
  color: var(--danger);
}
.keys {
  display: flex;
  gap: 16px;
  margin: 0;
  padding: 10px 16px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--text-faint);
}
.keys kbd + kbd {
  margin-inline-start: 2px;
}
@media (max-width: 640px) {
  .qs {
    margin-top: 12px;
  }
  .keys {
    display: none;
  }
}
</style>
