<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { ApiError, USE_MOCK } from '@/api/http'
import { MOCK_ADMIN } from '@/api/mock/data'
import AppIcon from '@/components/ui/AppIcon.vue'
import BrandLogo from '@/components/ui/BrandLogo.vue'
import LanguageSwitch from '@/components/ui/LanguageSwitch.vue'

// Admin login. No "Sign up": admin accounts are only created on the server.
const { t, tm, rt } = useI18n()
const panelPoints = computed(() => (tm('login.panelPoints') as unknown as Parameters<typeof rt>[0][]).map((item) => rt(item)))
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const form = reactive({ email: '', password: '' })
const errors = reactive<{ email: string; password: string }>({ email: '', password: '' })
const formError = ref('')
const submitting = ref(false)
const showPassword = ref(false)

const emailInput = ref<HTMLInputElement | null>(null)
const passwordInput = ref<HTMLInputElement | null>(null)

// Explains why the admin was sent back here (token expired, away too long, rights removed)
const expiredNotice = computed(() => {
  if (auth.endReason === 'idle') return t('session.loggedOutIdle')
  if (auth.endReason === 'notAdmin') return t('session.noLongerAdmin')
  if (auth.endReason === 'expired') return t('login.sessionExpired')
  return ''
})

function validate(): boolean {
  errors.email = ''
  errors.password = ''
  const email = form.email.trim()
  if (!email) errors.email = t('login.errors.emailRequired')
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = t('login.errors.emailInvalid')
  if (!form.password) errors.password = t('login.errors.passwordRequired')

  // Move the cursor to the first field with a problem
  if (errors.email) emailInput.value?.focus()
  else if (errors.password) passwordInput.value?.focus()
  return !errors.email && !errors.password
}

function messageFor(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return t('login.errors.network')
    if (error.code === 'not_admin' || error.status === 403) return t('login.errors.notAdmin')
    if (error.status === 401 || error.status === 422) return t('login.errors.invalid')
  }
  return t('login.errors.generic')
}

async function submit() {
  if (submitting.value) return
  formError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    await auth.login(form.email.trim(), form.password)
    // Go back to the page the admin wanted, but only inside this app
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') && !route.query.redirect.startsWith('//') ? route.query.redirect : '/'
    await router.replace(redirect)
  } catch (error) {
    formError.value = messageFor(error)
    form.password = ''
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page">
    <!-- Brand panel: big screens only -->
    <aside class="panel" aria-hidden="true">
      <BrandLogo show-admin inverse />
      <div class="panel-copy">
        <p class="panel-title">{{ t('login.panelTitle') }}</p>
        <p class="panel-body">{{ t('login.panelBody') }}</p>
        <ul class="panel-points">
          <li v-for="(point, index) in panelPoints" :key="index" class="rise" :style="{ '--i': index + 1 }">
            <span class="tick"><AppIcon name="check" :size="14" /></span>
            {{ point }}
          </li>
        </ul>
      </div>
    </aside>

    <div class="side">
      <header class="top">
        <span class="mobile-brand"><BrandLogo show-admin /></span>
        <LanguageSwitch />
      </header>

      <main class="center">
        <div class="box rise">
          <h1>{{ t('login.title') }}</h1>
          <p class="sub">{{ t('login.subtitle') }}</p>

          <p v-if="expiredNotice" class="notice" role="status">{{ expiredNotice }}</p>
          <p v-if="formError" class="alert" role="alert">
            <AppIcon name="alert" :size="18" />
            {{ formError }}
          </p>

          <form novalidate @submit.prevent="submit">
            <div class="field">
              <label for="email">{{ t('login.email') }}</label>
              <input
                id="email"
                ref="emailInput"
                v-model="form.email"
                type="email"
                inputmode="email"
                autocomplete="username"
                dir="ltr"
                :placeholder="t('login.emailPlaceholder')"
                :aria-invalid="!!errors.email"
                :aria-describedby="errors.email ? 'email-error' : undefined"
              />
              <p v-if="errors.email" id="email-error" class="field-error">{{ errors.email }}</p>
            </div>

            <div class="field">
              <label for="password">{{ t('login.password') }}</label>
              <div class="password">
                <input
                  id="password"
                  ref="passwordInput"
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  dir="ltr"
                  :aria-invalid="!!errors.password"
                  :aria-describedby="errors.password ? 'password-error' : undefined"
                />
                <button type="button" class="eye" :aria-label="showPassword ? t('login.hidePassword') : t('login.showPassword')" :aria-pressed="showPassword" @click="showPassword = !showPassword">
                  <AppIcon :name="showPassword ? 'eyeOff' : 'eye'" :size="18" />
                </button>
              </div>
              <p v-if="errors.password" id="password-error" class="field-error">{{ errors.password }}</p>
            </div>

            <button type="submit" class="btn btn-primary submit" :disabled="submitting" :aria-busy="submitting">
              <span v-if="submitting" class="spinner" aria-hidden="true" />
              {{ submitting ? t('login.submitting') : t('login.submit') }}
            </button>
          </form>

          <p v-if="USE_MOCK" class="hint">
            {{ t('login.demoHint') }}
            <bdi dir="ltr" class="creds">{{ MOCK_ADMIN.email }} / {{ MOCK_ADMIN.password }}</bdi>
          </p>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.page {
  min-height: 100dvh;
  display: grid;
}

/* Brand panel (hidden on phones) */
.panel {
  display: none;
}

.side {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
}
.center {
  flex: 1;
  display: grid;
  place-items: start center;
  padding: 16px 20px 48px;
}
.box {
  width: 100%;
  max-width: 400px;
  display: grid;
  gap: 8px;
}
h1 {
  font-size: 26px;
  font-weight: 650;
}
.sub {
  margin: 0 0 12px;
  color: var(--text-muted);
}
form {
  display: grid;
  gap: 18px;
  margin-top: 4px;
}
.password {
  position: relative;
}
.password input {
  width: 100%;
  padding-inline-end: 48px;
}
.eye {
  position: absolute;
  top: 1px;
  bottom: 1px;
  inset-inline-end: 1px;
  width: 44px;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  border-radius: var(--radius);
}
.eye:hover {
  color: var(--text);
}
.submit {
  width: 100%;
  min-height: 48px;
  margin-top: 6px;
}
.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid color-mix(in srgb, currentColor 40%, transparent);
  border-top-color: currentColor;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.alert {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 10px 12px;
  border-radius: var(--radius);
  background: var(--danger-bg);
  color: var(--danger);
  font-size: 14px;
}
.notice {
  margin: 0;
  padding: 10px 12px;
  border-radius: var(--radius);
  background: var(--warning-bg);
  color: var(--warning);
  font-size: 14px;
}
.creds {
  font-family: var(--font-mono);
  font-size: 12px;
}
.hint {
  margin: 14px 0 0;
  padding-top: 14px;
  border-top: 1px dashed var(--border-strong);
  font-size: 13px;
  color: var(--text-muted);
}

@media (min-width: 640px) {
  .center {
    place-items: center;
  }
}

/* Big screens: brand panel on one side, form on the other */
@media (min-width: 960px) {
  .page {
    grid-template-columns: minmax(380px, 5fr) 7fr;
  }
  .panel {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 40px 48px;
    background: var(--hero);
    color: var(--on-hero);
  }
  .mobile-brand {
    visibility: hidden;
  }
  .top {
    justify-content: flex-end;
    padding: 20px 32px;
  }
  .panel-copy {
    max-width: 30ch;
    margin-bottom: 8vh;
  }
  .panel-title {
    margin: 0 0 12px;
    font-size: 32px;
    font-weight: 650;
    line-height: 1.15;
    letter-spacing: -0.02em;
  }
  .panel-body {
    margin: 0 0 24px;
    color: rgba(255, 255, 255, 0.78);
  }
  .panel-points {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 12px;
    font-size: 15px;
  }
  .panel-points li {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .tick {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.14);
    color: #ffd99a;
    flex-shrink: 0;
  }
}
</style>
