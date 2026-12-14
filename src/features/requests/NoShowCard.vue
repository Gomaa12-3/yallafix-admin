<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { NoShowRecord } from '@/api/types'
import { useFormat } from '@/composables/useFormat'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusPill from '@/components/ui/StatusPill.vue'

// Shown on a request that ended because someone didn't show up:
// "Provider didn't come" (OI-22, ended by the system) or "Customer not here" (OI-21, marked by the provider).
const props = defineProps<{ record: NoShowRecord; providerName: string; customerName: string }>()
const { t } = useI18n()
const { money, time, date, dateTime } = useFormat()

const isProvider = computed(() => props.record.kind === 'provider')
const who = computed(() => (isProvider.value ? props.providerName : props.customerName))
const chargeTone = computed(() => (props.record.charge.status === 'paid' ? 'success' : props.record.charge.status === 'unpaid' ? 'warning' : 'neutral'))
</script>

<template>
  <section class="card no-show" :aria-labelledby="'no-show-title'">
    <h2 id="no-show-title">
      <AppIcon name="alert" :size="20" />
      {{ isProvider ? t('requests.noShow.providerTitle') : t('requests.noShow.customerTitle') }}
    </h2>
    <p class="lead">
      {{
        isProvider
          ? t('requests.noShow.providerLead', { name: providerName, date: date(record.visitStart), from: time(record.visitStart), to: time(record.visitEnd), ended: dateTime(record.endedAt) })
          : t('requests.noShow.customerLead', { name: providerName, ended: dateTime(record.endedAt) })
      }}
    </p>
    <dl class="kv">
      <div>
        <dt>{{ t('requests.noShow.warning', { name: who }) }}</dt>
        <dd class="tnum">{{ t('providers.warningsCount', { n: record.warning.n, max: record.warning.limit }) }}</dd>
      </div>
      <div>
        <dt>{{ isProvider ? t('requests.noShow.providerCharge') : t('requests.noShow.customerCharge') }}</dt>
        <dd>
          {{ money(record.charge.amount) }}
          <StatusPill :tone="chargeTone" :label="t(`status.${record.charge.status}`)" />
        </dd>
      </div>
      <div v-if="isProvider">
        <dt>{{ t('requests.noShow.deposit') }}</dt>
        <dd>{{ record.depositCarriedOver ? t('requests.noShow.carriedOver') : t('requests.noShow.notCarried') }}</dd>
      </div>
    </dl>
    <RouterLink v-if="record.appealId" :to="{ name: 'disputes', query: { tab: 'noShow', id: record.appealId } }" class="btn btn-sm">
      {{ t('requests.noShow.openAppeal') }}
    </RouterLink>
  </section>
</template>

<style scoped>
.no-show {
  display: grid;
  gap: 12px;
  padding: 18px 20px;
  border-color: var(--danger);
  background: var(--danger-bg);
}
h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 17px;
  color: var(--danger);
}
.lead {
  margin: 0;
}
dd {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.btn {
  justify-self: start;
}
</style>
