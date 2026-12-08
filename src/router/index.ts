import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AdminLayout from '@/layouts/AdminLayout.vue'

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean // true = no login needed
    titleKey?: string // i18n key of the page name
  }
}

// Sections that don't have their own page yet share the "coming soon" page
const comingSoon = () => import('@/features/common/ComingSoonPage.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/features/auth/LoginPage.vue'),
    meta: { public: true, titleKey: 'login.title' },
  },
  {
    path: '/',
    component: AdminLayout,
    children: [
      { path: '', name: 'dashboard', component: () => import('@/features/dashboard/DashboardPage.vue'), meta: { titleKey: 'nav.dashboard' } },
      { path: 'applications', name: 'applications', component: comingSoon, meta: { titleKey: 'nav.applications' } },
      { path: 'providers', name: 'providers', component: comingSoon, meta: { titleKey: 'nav.providers' } },
      { path: 'requests', name: 'requests', component: comingSoon, meta: { titleKey: 'nav.requests' } },
      { path: 'reports', name: 'reports', component: comingSoon, meta: { titleKey: 'nav.reports' } },
      { path: 'unpaid-fees', name: 'unpaidFees', component: comingSoon, meta: { titleKey: 'nav.unpaidFees' } },
      { path: 'categories', name: 'categories', component: comingSoon, meta: { titleKey: 'nav.categories' } },
      { path: 'reviews', name: 'reviews', component: comingSoon, meta: { titleKey: 'nav.reviews' } },
      { path: 'analytics', name: 'analytics', component: comingSoon, meta: { titleKey: 'nav.analytics' } },
      { path: 'rules', name: 'rules', component: comingSoon, meta: { titleKey: 'nav.rules' } },
      { path: ':pathMatch(.*)*', name: 'notFound', component: () => import('@/features/common/NotFoundPage.vue'), meta: { titleKey: 'notFound.title' } },
    ],
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

// Only logged-in admins can open admin pages. The server checks again on every call.
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.restore()

  if (to.meta.public) {
    return auth.isLoggedIn && to.name === 'login' ? { name: 'dashboard' } : true
  }
  if (!auth.isLoggedIn) {
    return { name: 'login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : {} }
  }
  return true
})
