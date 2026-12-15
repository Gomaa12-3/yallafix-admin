<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getCustomer, reinstateCustomer } from '@/api/customers'
import type { RequestStatus } from '@/api/types'
import { useAsync } from '@/composables/useAsync'
import { useFormat } from '@/composables/useFormat'
import { useToastStore } from '@/stores/toast'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import WarningList from '@/features/common/WarningList.vue'

// One customer: warnings, money owed, recent requests, record and Reinstate (OI-19 proposal).
const { t } = useI18n()
const route = useRoute()
const toast = useToastStore()
const { money, date, dateTime } = useFormat()

const id = computed(() => String(route.params.id))
const customer = useAsync(() => getCustomer(id.value))
watch(id, customer.run, { immediate: true })
const c = computed(() => customer.data.value)

const requestTone = (status: RequestStatus) => (status === 'completed' ? 'success' : status === 'cancelled' ? 'danger' : status === 'rejected' || status === 'expired' ? 'neutral' : 'info')

const open = ref(false)
const busy = ref(false)
async function confirm(reason: string) {
  if (!c.value) return
  busy.value = true
  try {
    await reinstateCustomer(c.value.id, reason)
    open.value = false
    toast.show(t('customers.reinstated', { name: c.value.name }))
    await customer.run()
  } catch {
    toast.show(t('common.actionFailed'), 'error')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <RouterLink :to="{ name: 'customers' }" class="back">
      <AppIcon name="chevron" :size="16" class="back-icon" />
      {{ t('customers.back') }}
    </RouterLink>

    <div v-if="customer.error.value && !c" class="card">
      <StateMessage v-if="customer.errorStatus.value === 404" kind="error" :title="t('customers.notFound')" />
      <StateMessage v-else kind="error" :title="t('common.errorTitle')" :body="t('common.errorBody')" :action-label="t('common.retry')" @action="customer.run()" />
    </div>

    <div v-else-if="!c" class="card loading" aria-busy="true">
      <div class="skeleton" style="height: 28px; width: 40%" />
      <div class="skeleton" style="height: 90px" />
      <div class="skeleton" style="height: 160px" />
    </div>

    <template v-else>
      <header class="card head">
        <div>
          <h1>{{ c.name }}</h1>
          <p class="meta">{{ c.city }} · <span dir="ltr" class="ltr">{{ c.phone }}</span></p>
        </div>
        <div class="head-side">
          <StatusPill :tone="c.status === 'active' ? 'success' : 'warning'" :label="t(`status.${c.status}`)" />
          <button v-if="c.status === 'suspended'" type="button" class="btn btn-primary" @click="open = true">{{ t('customers.reinstate') }}</button>
        </div>
      </header>

      <p v-if="c.status === 'suspended'" class="note warning">
        <AppIcon name="alert" :size="18" />
        {{ t('customers.suspendedNote') }}
      </p>

      <section class="tiles">
        <div class="tile" :class="{ warn: c.warnings > 0 }">
          <span class="label">{{ t('customers.warnings') }}</span>
          <span class="value tnum">{{ t('providers.warningsCount', { n: c.warnings, max: c.warningLimit }) }}</span>
        </div>
        <div class="tile" :class="{ bad: c.outstandingBalance > 0 }">
          <span class="label">{{ t('customers.balance') }}</span>
          <span class="value num">{{ money(c.outstandingBalance) }}</span>
        </div>
        <div class="tile">
          <span class="label">{{ t('customers.openRequests') }}</span>
          <span class="value num">{{ c.openRequests }}</span>
        </div>
        <div class="tile">
          <span class="label">{{ t('customers.joined') }}</span>
          <span class="value small">{{ date(c.joinedAt) }}</span>
        </div>
      </section>

      <div class="cols">
        <div class="col">
          <section class="card">
            <div class="section">
              <h3><AppIcon name="cash" :size="18" />{{ t('customers.balances') }}</h3>
              <p v-if="c.balances.length === 0" class="muted">{{ t('customers.noBalances') }}</p>
              <ul v-else class="rows">
                <li v-for="b in c.balances" :key="b.id">
                  <span>
                    {{ t(`customers.balanceKinds.${b.kind}`) }} ·
                    <RouterLink :to="{ name: 'requestDetail', params: { id: b.requestId } }" class="num">{{ b.requestRef }}</RouterLink>
                    <small>{{ t('customers.since', { date: date(b.since) }) }}</small>
                  </span>
                  <strong class="num">{{ money(b.amount) }}</strong>
                </li>
              </ul>
            </div>
            <div class="section">
              <h3><AppIcon name="clipboard" :size="18" />{{ t('customers.recentRequests') }}</h3>
              <p v-if="c.recentRequests.length === 0" class="muted">{{ t('customers.noRequests') }}</p>
              <ul v-else class="rows">
                <li v-for="r in c.recentRequests" :key="r.id">
                  <span>
                    <RouterLink :to="{ name: 'requestDetail', params: { id: r.id } }" class="num">{{ r.ref }}</RouterLink>
                    · {{ r.category }}
                    <small>{{ date(r.createdAt) }}</small>
                  </span>
                  <StatusPill :tone="requestTone(r.status)" :label="t(`status.${r.status}`)" />
                </li>
              </ul>
            </div>
          </section>
        </div>

        <section class="card">
          <WarningList :warnings="c.warningList" :total="c.warnings" :limit="c.warningLimit" />
          <div class="section">
            <h3><AppIcon name="clock" :size="18" />{{ t('customers.history') }}</h3>
            <ol class="timeline">
              <li v-for="entry in [...c.history].reverse()" :key="entry.at + entry.text">
                <time :datetime="entry.at">{{ dateTime(entry.at) }}</time>
                <span dir="auto">{{ entry.text }}</span>
              </li>
            </ol>
          </div>
        </section>
      </div>
    </template>

    <ConfirmDialog
      v-if="c"
      :open="open"
      :title="t('customers.reinstateTitle', { name: c.name })"
      :message="t('customers.reinstateBody')"
      :confirm-label="t('customers.reinstate')"
      :require-reason="true"
      :busy="busy"
      @close="open = false"
      @confirm="confirm"
    >
      <p v-if="c.outstandingBalance > 0" class="note warning">
        <AppIcon name="alert" :size="18" />
        {{ t('customers.balanceStillBlocks', { amount: money(c.outstandingBalance) }) }}
      </p>
      <p class="note">
        <AppIcon name="file" :size="18" />
        {{ t('customers.proposedRule') }}
      </p>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  justify-self: start;
  min-height: 40px;
  font-weight: 600;
  text-decoration: none;
}
.back-icon {
  transform: scaleX(-1);
}
[dir='rtl'] .back-icon {
  transform: none;
}
.loading {
  display: grid;
  gap: 16px;
  padding: 20px;
}
.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 20px;
}
h1 {
  font-size: 26px;
  font-weight: 650;
}
.meta {
  margin: 4px 0 0;
  color: var(--text-muted);
}
.ltr {
  unicode-bidi: isolate;
}
.head-side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
@media (min-width: 900px) {
  .tiles {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.tile {
  display: grid;
  gap: 2px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  background: var(--surface);
  border: 1px solid var(--border);
}
.tile .label {
  font-size: 13px;
  color: var(--text-muted);
}
.tile .value {
  font-size: 24px;
  font-weight: 600;
}
.tile .value.small {
  font-size: 18px;
}
.tile.warn .value {
  color: var(--warning);
}
.tile.bad .value {
  color: var(--danger);
}
.cols {
  display: grid;
  gap: 16px;
  align-items: start;
}
.col {
  display: grid;
  gap: 16px;
  min-width: 0;
}
@media (min-width: 1100px) {
  .cols {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  }
}
.muted {
  margin: 0;
  color: var(--text-muted);
}
.rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.rows li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.rows small {
  display: block;
  color: var(--text-muted);
  font-size: 12px;
}
</style>
