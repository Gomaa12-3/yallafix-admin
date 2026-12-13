<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { keepReview, listReviews, removeReview, type ReviewFilters } from '@/api/reviews'
import type { Review } from '@/api/types'
import { usePagedList } from '@/composables/usePagedList'
import LoadMore from '@/components/ui/LoadMore.vue'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/ui/PageHeader.vue'
import TabBar from '@/components/ui/TabBar.vue'
import LoadingRows from '@/components/ui/LoadingRows.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

// Review moderation (UC-A14) and removal with a reason (UC-A15).
// The admin can't edit a review or a rating, only keep or remove it.
type Tab = Review['status']
const { t } = useI18n()
const toast = useToastStore()
const { timeAgo } = useFormat()

// One tab at a time from the server, newest first, 20 at a time
const filters = reactive<ReviewFilters>({ status: 'flagged' })
const reviews = usePagedList(listReviews, filters)
onMounted(reviews.reload)

const visible = computed(() => reviews.items.value)
const count = (status: Tab) => (reviews.loaded.value ? (reviews.counts.value[status] ?? 0) : undefined)
const tabs = computed(() => [
  { value: 'flagged' as const, label: t('status.flagged'), count: count('flagged') },
  { value: 'new' as const, label: t('status.new'), count: count('new') },
  { value: 'kept' as const, label: t('status.kept') },
  { value: 'removed' as const, label: t('status.removed') },
])

const keeping = ref<string | null>(null)
async function keep(review: Review) {
  keeping.value = review.id
  try {
    await keepReview(review.id)
    toast.show(t('reviews.kept'))
    await reviews.reload()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    keeping.value = null
  }
}

const removing = ref<Review | null>(null)
const busy = ref(false)
async function confirmRemove(reason: string) {
  if (!removing.value) return
  busy.value = true
  try {
    await removeReview(removing.value.id, reason)
    removing.value = null
    toast.show(t('reviews.removed'))
    await reviews.reload()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <PageHeader :title="t('reviews.title')" :subtitle="t('reviews.subtitle')" />
    <TabBar v-model="filters.status" :tabs="tabs" :label="t('reviews.tabsLabel')" />

    <div v-if="reviews.error.value" class="card">
      <StateMessage kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="reviews.reload()" />
    </div>
    <div v-else-if="reviews.loading.value" class="card"><LoadingRows :rows="4" /></div>
    <div v-else-if="visible.length === 0" class="card">
      <StateMessage kind="empty" :title="t('reviews.emptyTitle')" :body="t('reviews.emptyBody')" />
    </div>
    <ul v-else class="list">
      <li v-for="(review, index) in visible" :key="review.id" class="card review rise" :style="{ '--i': index % 20 }">
        <div class="top">
          <span class="stars" role="img" :aria-label="t('reviews.stars', { n: review.rating })">
            <svg v-for="n in 5" :key="n" width="18" height="18" viewBox="0 0 24 24" :class="{ on: n <= review.rating }" aria-hidden="true">
              <path d="M12 17.75l-6.17 3.24 1.18-6.87-5-4.86 6.9-1L12 2l3.09 6.26 6.9 1-5 4.86 1.18 6.87z" />
            </svg>
          </span>
          <span class="when">{{ timeAgo(review.createdAt) }} · <span class="num">{{ review.requestRef }}</span></span>
        </div>
        <p class="who">{{ t('reviews.on', { customer: review.customerName, provider: review.providerName }) }}</p>
        <blockquote class="text" dir="auto">{{ review.text }}</blockquote>
        <p v-if="review.flagReason && review.status === 'flagged'" class="note warning">
          <AppIcon name="flag" :size="18" />
          {{ t('reviews.flagReason', { reason: review.flagReason }) }}
        </p>
        <p v-if="review.removedReason" class="note">
          <AppIcon name="trash" :size="18" />
          {{ t('reviews.removedReason', { reason: review.removedReason }) }}
        </p>
        <div v-if="review.status === 'new' || review.status === 'flagged'" class="actions">
          <button type="button" class="btn btn-sm" :disabled="keeping === review.id" @click="keep(review)">
            <AppIcon name="check" :size="16" />
            {{ t('reviews.keep') }}
          </button>
          <button type="button" class="btn btn-sm btn-ghost danger-text" @click="removing = review">
            <AppIcon name="trash" :size="16" />
            {{ t('reviews.remove') }}
          </button>
        </div>
      </li>
    </ul>
    <div v-if="!reviews.loading.value && !reviews.error.value && visible.length" class="card more-card">
      <LoadMore :has-more="!!reviews.nextCursor.value" :busy="reviews.loadingMore.value" :failed="reviews.moreError.value" :shown="visible.length" @more="reviews.loadMore" />
    </div>

    <ConfirmDialog
      :open="!!removing"
      :title="t('reviews.removeTitle')"
      :message="t('reviews.removeBody')"
      :confirm-label="t('reviews.remove')"
      tone="danger"
      :require-reason="true"
      :busy="busy"
      @close="removing = null"
      @confirm="confirmRemove"
    />
  </div>
</template>

<style scoped>
.more-card :deep(.load-more) {
  border-top: 0;
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 12px;
}
.review {
  display: grid;
  gap: 10px;
  padding: 18px 20px;
}
.top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
}
.stars {
  display: inline-flex;
  gap: 2px;
}
.stars svg {
  fill: var(--border);
}
.stars svg.on {
  fill: #d69e2e;
}
.when {
  font-size: 13px;
  color: var(--text-muted);
}
.who {
  margin: 0;
  font-weight: 600;
}
.text {
  margin: 0;
  max-width: 75ch;
}
.actions {
  display: flex;
  gap: 8px;
}
.danger-text {
  color: var(--danger);
}
</style>
