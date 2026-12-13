<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { ProviderApplication } from '@/api/types'
import { useFormat } from '@/composables/useFormat'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import PhotoTile from '@/components/ui/PhotoTile.vue'
import IdCheck from './IdCheck.vue'

// Everything needed to decide on a new provider (UC-A02, UC-A03, UC-A04)
defineProps<{ app: ProviderApplication }>()
const emit = defineEmits<{ changed: [] }>()
const { t } = useI18n()
const { money, date, timeAgo, list } = useFormat()
</script>

<template>
  <article>
    <header class="detail-head">
      <div>
        <h2>{{ app.providerName }}</h2>
        <p class="meta">{{ t('applications.sent', { time: timeAgo(app.submittedAt) }) }}</p>
      </div>
      <StatusPill :tone="app.status === 'pendingReview' ? 'warning' : 'neutral'" :label="t(`status.${app.status}`)" />
    </header>

    <section class="section">
      <h3><AppIcon name="id" :size="18" />{{ t('applications.identity') }}</h3>
      <p class="note" :class="app.idDocument.nameMatches ? 'success' : 'danger'">
        <AppIcon :name="app.idDocument.nameMatches ? 'check' : 'alert'" :size="18" />
        {{ app.idDocument.nameMatches ? t('applications.nameMatches') : t('applications.nameMismatch') }}
      </p>
      <dl class="kv">
        <div>
          <dt>{{ t('applications.idType') }}</dt>
          <dd>{{ t(`applications.idTypes.${app.idDocument.type}`) }}</dd>
        </div>
        <div>
          <dt>{{ t('applications.numberEnding') }}</dt>
          <dd class="num">•••• {{ app.idDocument.numberEnding }}</dd>
        </div>
        <div>
          <dt>{{ t('applications.expires') }}</dt>
          <dd>{{ date(app.idDocument.expiresOn) }}</dd>
        </div>
      </dl>
      <div class="photos">
        <PhotoTile v-for="photo in app.idDocument.photos" :key="photo.src" :src="photo.src" :alt="`${t('applications.identity')}: ${photo.label}`" :caption="photo.label" />
      </div>
      <IdCheck :app="app" @saved="emit('changed')" />
    </section>

    <section class="section">
      <h3><AppIcon name="chart" :size="18" />{{ t('applications.quality') }}</h3>
      <dl class="kv">
        <div>
          <dt>{{ t('applications.portfolioItems') }}</dt>
          <dd>
            {{ t('applications.portfolioCount', { n: app.quality.portfolioItems, min: app.quality.minPortfolioItems }) }}
            <StatusPill
              :tone="app.quality.portfolioItems >= app.quality.minPortfolioItems ? 'success' : 'danger'"
              :label="app.quality.portfolioItems >= app.quality.minPortfolioItems ? t('applications.meetsMin') : t('applications.belowMin')"
            />
          </dd>
        </div>
        <div>
          <dt>{{ t('applications.experience') }}</dt>
          <dd>{{ t('applications.years', { n: app.quality.experienceYears }) }}</dd>
        </div>
      </dl>
    </section>

    <section class="section">
      <h3><AppIcon name="photo" :size="18" />{{ t('applications.portfolio') }}</h3>
      <div class="photos">
        <PhotoTile v-for="item in app.portfolio" :key="item.src" :src="item.src" :alt="item.caption" :caption="item.caption" />
      </div>
    </section>

    <section class="section">
      <h3><AppIcon name="cash" :size="18" />{{ t('applications.services') }}</h3>
      <dl v-for="service in app.services" :key="service.category" class="kv">
        <div>
          <dt>{{ t('applications.category') }}</dt>
          <dd>{{ service.category }}</dd>
        </div>
        <div>
          <dt>{{ t('applications.priceRange') }}</dt>
          <dd>{{ t('applications.range', { from: money(service.priceFrom), to: money(service.priceTo) }) }}</dd>
        </div>
        <div>
          <dt>{{ t('applications.deposit') }}</dt>
          <dd>{{ money(service.deposit) }}</dd>
        </div>
      </dl>
    </section>

    <section class="section">
      <h3><AppIcon name="map" :size="18" />{{ t('applications.contact') }}</h3>
      <dl class="kv">
        <div>
          <dt>{{ t('applications.phone') }}</dt>
          <dd dir="ltr" class="ltr">{{ app.phone }}</dd>
        </div>
        <div>
          <dt>{{ t('applications.city') }}</dt>
          <dd>{{ app.city }}</dd>
        </div>
        <div>
          <dt>{{ t('applications.areas') }}</dt>
          <dd>{{ list(app.areas) }}</dd>
        </div>
      </dl>
    </section>

    <section class="section">
      <h3><AppIcon name="file" :size="18" />{{ t('applications.agreement') }}</h3>
      <p class="plain">{{ t('applications.signed', { version: app.agreement.version, date: date(app.agreement.signedAt) }) }}</p>
    </section>
  </article>
</template>

<style scoped>
.kv dd {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.ltr {
  text-align: start;
  unicode-bidi: plaintext;
}
.plain {
  margin: 0;
}
</style>
