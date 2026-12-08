<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { AddedService } from '@/api/types'
import { useFormat } from '@/composables/useFormat'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusPill from '@/components/ui/StatusPill.vue'

// A service an approved provider added in a new category (UC-A28)
defineProps<{ service: AddedService }>()
const { t } = useI18n()
const { money, timeAgo } = useFormat()
</script>

<template>
  <article>
    <header class="detail-head">
      <div>
        <h2>{{ service.category }}</h2>
        <p class="meta">{{ t('applications.sent', { time: timeAgo(service.submittedAt) }) }}</p>
      </div>
      <StatusPill tone="warning" :label="t('status.pendingReview')" />
    </header>

    <section class="section">
      <h3><AppIcon name="users" :size="18" />{{ t('applications.provider') }}</h3>
      <p class="plain">
        <RouterLink :to="{ name: 'providerDetail', params: { id: service.providerId } }">{{ service.providerName }}</RouterLink>
      </p>
    </section>

    <section class="section">
      <h3><AppIcon name="cash" :size="18" />{{ t('applications.services') }}</h3>
      <dl class="kv">
        <div>
          <dt>{{ t('applications.priceRange') }}</dt>
          <dd>{{ t('applications.range', { from: money(service.priceFrom), to: money(service.priceTo) }) }}</dd>
        </div>
        <div>
          <dt>{{ t('applications.deposit') }}</dt>
          <dd>{{ money(service.deposit) }}</dd>
        </div>
        <div>
          <dt>{{ t('applications.portfolioItems') }}</dt>
          <dd class="row">
            {{ t('applications.portfolioCount', { n: service.portfolioItems, min: service.minPortfolioItems }) }}
            <StatusPill
              :tone="service.portfolioItems >= service.minPortfolioItems ? 'success' : 'danger'"
              :label="service.portfolioItems >= service.minPortfolioItems ? t('applications.meetsMin') : t('applications.belowMin')"
            />
          </dd>
        </div>
      </dl>
    </section>

    <section class="section">
      <h3><AppIcon name="file" :size="18" />{{ t('applications.description') }}</h3>
      <p class="plain" dir="auto">{{ service.description }}</p>
    </section>
  </article>
</template>

<style scoped>
.plain {
  margin: 0;
}
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
</style>
