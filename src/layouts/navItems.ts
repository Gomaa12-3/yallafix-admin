import type { IconName } from '@/components/ui/AppIcon.vue'
import type { NavCounts } from '@/api/types'

// The sidebar menu, in short groups so 14 pages are easy to scan. Order = order on screen.
export interface NavItem {
  name: string // route name
  labelKey: string // i18n key
  icon: IconName
  count?: keyof NavCounts // shows how many items wait for an admin here
}

export interface NavGroup {
  key: string
  labelKey: string
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    key: 'overview',
    labelKey: 'nav.groups.overview',
    items: [
      { name: 'dashboard', labelKey: 'nav.dashboard', icon: 'dashboard' },
      { name: 'analytics', labelKey: 'nav.analytics', icon: 'chart' },
      { name: 'activity', labelKey: 'nav.activity', icon: 'clock' },
    ],
  },
  {
    key: 'people',
    labelKey: 'nav.groups.people',
    items: [
      { name: 'applications', labelKey: 'nav.applications', icon: 'userCheck', count: 'applications' },
      { name: 'providers', labelKey: 'nav.providers', icon: 'users' },
      { name: 'customers', labelKey: 'nav.customers', icon: 'user' },
    ],
  },
  {
    key: 'work',
    labelKey: 'nav.groups.work',
    items: [
      { name: 'requests', labelKey: 'nav.requests', icon: 'clipboard', count: 'requests' },
      { name: 'reports', labelKey: 'nav.reports', icon: 'flag', count: 'reports' },
      { name: 'disputes', labelKey: 'nav.disputes', icon: 'shield', count: 'disputes' },
      { name: 'reviews', labelKey: 'nav.reviews', icon: 'star', count: 'reviews' },
    ],
  },
  {
    key: 'money',
    labelKey: 'nav.groups.money',
    items: [
      { name: 'unpaidFees', labelKey: 'nav.unpaidFees', icon: 'cash', count: 'unpaidFees' },
      { name: 'cancellations', labelKey: 'nav.cancellations', icon: 'receipt', count: 'cancellations' },
      { name: 'payouts', labelKey: 'nav.payouts', icon: 'wallet', count: 'payouts' },
    ],
  },
  {
    key: 'settings',
    labelKey: 'nav.groups.settings',
    items: [
      { name: 'categories', labelKey: 'nav.categories', icon: 'category' },
      { name: 'rules', labelKey: 'nav.rules', icon: 'settings' },
    ],
  },
]

export const navItems: NavItem[] = navGroups.flatMap((group) => group.items)
