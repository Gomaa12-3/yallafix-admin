import type { IconName } from '@/components/ui/AppIcon.vue'

// The sidebar menu. Order = order on screen.
export interface NavItem {
  name: string // route name
  labelKey: string // i18n key
  icon: IconName
}

export const navItems: NavItem[] = [
  { name: 'dashboard', labelKey: 'nav.dashboard', icon: 'dashboard' },
  { name: 'applications', labelKey: 'nav.applications', icon: 'userCheck' },
  { name: 'providers', labelKey: 'nav.providers', icon: 'users' },
  { name: 'customers', labelKey: 'nav.customers', icon: 'user' },
  { name: 'requests', labelKey: 'nav.requests', icon: 'clipboard' },
  { name: 'reports', labelKey: 'nav.reports', icon: 'flag' },
  { name: 'disputes', labelKey: 'nav.disputes', icon: 'shield' },
  { name: 'unpaidFees', labelKey: 'nav.unpaidFees', icon: 'cash' },
  { name: 'cancellations', labelKey: 'nav.cancellations', icon: 'receipt' },
  { name: 'categories', labelKey: 'nav.categories', icon: 'category' },
  { name: 'reviews', labelKey: 'nav.reviews', icon: 'star' },
  { name: 'analytics', labelKey: 'nav.analytics', icon: 'chart' },
  { name: 'rules', labelKey: 'nav.rules', icon: 'settings' },
  { name: 'activity', labelKey: 'nav.activity', icon: 'clock' },
]
