import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AdminLayout from '@/layouts/AdminLayout.vue'

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean // true = no login needed
    titleKey?: string // i18n key of the page name
    section?: string // which sidebar item to highlight
  }
}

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
      { path: '', name: 'dashboard', component: () => import('@/features/dashboard/DashboardPage.vue'), meta: { titleKey: 'nav.dashboard', section: 'dashboard' } },
      { path: 'applications', name: 'applications', component: () => import('@/features/applications/ApplicationsPage.vue'), meta: { titleKey: 'nav.applications', section: 'applications' } },
      { path: 'providers', name: 'providers', component: () => import('@/features/providers/ProvidersPage.vue'), meta: { titleKey: 'nav.providers', section: 'providers' } },
      { path: 'providers/:id', name: 'providerDetail', component: () => import('@/features/providers/ProviderDetailPage.vue'), meta: { titleKey: 'nav.providers', section: 'providers' } },
      { path: 'customers', name: 'customers', component: () => import('@/features/customers/CustomersPage.vue'), meta: { titleKey: 'nav.customers', section: 'customers' } },
      { path: 'customers/:id', name: 'customerDetail', component: () => import('@/features/customers/CustomerDetailPage.vue'), meta: { titleKey: 'nav.customers', section: 'customers' } },
      { path: 'requests', name: 'requests', component: () => import('@/features/requests/RequestsPage.vue'), meta: { titleKey: 'nav.requests', section: 'requests' } },
      { path: 'requests/:id', name: 'requestDetail', component: () => import('@/features/requests/RequestDetailPage.vue'), meta: { titleKey: 'nav.requests', section: 'requests' } },
      { path: 'reports', name: 'reports', component: () => import('@/features/reports/ReportsPage.vue'), meta: { titleKey: 'nav.reports', section: 'reports' } },
      { path: 'unpaid-fees', name: 'unpaidFees', component: () => import('@/features/fees/UnpaidFeesPage.vue'), meta: { titleKey: 'nav.unpaidFees', section: 'unpaidFees' } },
      { path: 'cancellation-charges', name: 'cancellations', component: () => import('@/features/cancellations/CancellationsPage.vue'), meta: { titleKey: 'nav.cancellations', section: 'cancellations' } },
      { path: 'payouts', name: 'payouts', component: () => import('@/features/payouts/PayoutsPage.vue'), meta: { titleKey: 'nav.payouts', section: 'payouts' } },
      { path: 'categories', name: 'categories', component: () => import('@/features/categories/CategoriesPage.vue'), meta: { titleKey: 'nav.categories', section: 'categories' } },
      { path: 'reviews', name: 'reviews', component: () => import('@/features/reviews/ReviewsPage.vue'), meta: { titleKey: 'nav.reviews', section: 'reviews' } },
      { path: 'analytics', name: 'analytics', component: () => import('@/features/analytics/AnalyticsPage.vue'), meta: { titleKey: 'nav.analytics', section: 'analytics' } },
      { path: 'rules', name: 'rules', component: () => import('@/features/rules/RulesPage.vue'), meta: { titleKey: 'nav.rules', section: 'rules' } },
      { path: 'disputes', name: 'disputes', component: () => import('@/features/disputes/DisputesPage.vue'), meta: { titleKey: 'nav.disputes', section: 'disputes' } },
      { path: 'activity', name: 'activity', component: () => import('@/features/activity/ActivityPage.vue'), meta: { titleKey: 'nav.activity', section: 'activity' } },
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
