// In-memory test database for the admin app.
// Changes (approve, suspend, ...) last until the page is reloaded.
// When the Laravel API is ready, set VITE_USE_MOCK=false and this file is no longer used.
import type {
  ActivityAction,
  ActivityArea,
  ActivityEntry,
  AddedService,
  AgreementVersion,
  BusinessRule,
  RuleVersion,
  Category,
  CustomerDetail,
  CustomerReport,
  NoShowAppeal,
  WarrantyClaim,
  FaultClaim,
  InProgressCancellation,
  MoneyProblem,
  PayoutRow,
  WarningRecord,
  ProviderApplication,
  ProviderDetail,
  RequestDetail,
  Review,
  UnpaidFeeCase,
} from '../types'

export const ADMIN_NAME = 'Haneen'

export function ago(minutes: number) {
  return new Date(Date.now() - minutes * 60_000).toISOString()
}
export function inMinutes(minutes: number) {
  return new Date(Date.now() + minutes * 60_000).toISOString()
}
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

const photo = (seed: string) => `https://picsum.photos/seed/yf-${seed}/480/360`

// ---------- Categories ----------
export const categories: Category[] = [
  { id: 'cat-1', nameEn: 'Plumbing', nameAr: 'سباكة', description: 'Leaks, pipes, heaters and bathroom fittings.', icon: 'droplet', sortOrder: 1, coverPercent: 50, providers: 41, openRequests: 9 },
  { id: 'cat-2', nameEn: 'Electrical', nameAr: 'كهرباء', description: 'Wiring, sockets, lights and breakers.', icon: 'bolt', sortOrder: 2, coverPercent: 50, providers: 37, openRequests: 7 },
  { id: 'cat-3', nameEn: 'AC repair', nameAr: 'تصليح تكييف', description: 'Cleaning, gas refill and repair of split units.', icon: 'snow', sortOrder: 3, coverPercent: 40, providers: 26, openRequests: 11 },
  { id: 'cat-4', nameEn: 'Carpentry', nameAr: 'نجارة', description: 'Doors, cupboards, kitchens and furniture fixes.', icon: 'hammer', sortOrder: 4, coverPercent: 50, providers: 22, openRequests: 5 },
  { id: 'cat-5', nameEn: 'Painting', nameAr: 'نقاشة', description: 'Interior walls, ceilings and touch-ups.', icon: 'brush', sortOrder: 5, coverPercent: 30, providers: 18, openRequests: 4 },
  { id: 'cat-6', nameEn: 'Cleaning', nameAr: 'تنظيف', description: 'Deep cleaning of flats after moving or renovation.', icon: 'sparkle', sortOrder: 6, coverPercent: 30, providers: 29, openRequests: 6 },
  { id: 'cat-7', nameEn: 'Appliance repair', nameAr: 'تصليح أجهزة', description: 'Washing machines, fridges and ovens.', icon: 'tool', sortOrder: 7, coverPercent: 40, providers: 13, openRequests: 0 },
  { id: 'cat-8', nameEn: 'Pest control', nameAr: 'مكافحة حشرات', description: 'Cockroaches, ants and bed bugs.', icon: 'shield', sortOrder: 8, coverPercent: 30, providers: 0, openRequests: 0 },
]

// ---------- Applications ----------
export const applications: ProviderApplication[] = [
  {
    id: 'app-77',
    providerName: 'Ahmed Samir',
    phone: '+20 112 584 3197',
    city: 'Cairo',
    areas: ['Nasr City', 'Heliopolis', 'New Cairo'],
    submittedAt: ago(130),
    status: 'pendingReview',
    idDocument: {
      type: 'nationalId',
      numberEnding: '4831',
      nameMatches: true,
      expiresOn: '2031-04-17',
      photos: [
        { src: photo('id-front-77'), label: 'Front' },
        { src: photo('id-back-77'), label: 'Back' },
      ],
      verification: null,
    },
    portfolio: [
      { src: photo('pf-77-1'), caption: 'Kitchen sink replacement' },
      { src: photo('pf-77-2'), caption: 'Bathroom pipes, before tiling' },
      { src: photo('pf-77-3'), caption: 'Water heater installation' },
      { src: photo('pf-77-4'), caption: 'Leak repair under floor' },
    ],
    quality: { portfolioItems: 4, minPortfolioItems: 3, experienceYears: 9 },
    services: [{ category: 'Plumbing', priceFrom: 250, priceTo: 1500, deposit: 25 }],
    agreement: { version: 'Provider contract v3', signedAt: ago(140) },
  },
  {
    id: 'app-76',
    providerName: 'Youssef Ali',
    phone: '+20 100 731 5520',
    city: 'Giza',
    areas: ['Dokki', 'Mohandessin', '6th of October'],
    submittedAt: ago(2900),
    status: 'pendingReview',
    idDocument: {
      type: 'nationalId',
      numberEnding: '0917',
      nameMatches: false,
      expiresOn: '2027-01-05',
      photos: [
        { src: photo('id-front-76'), label: 'Front' },
        { src: photo('id-back-76'), label: 'Back' },
      ],
      verification: null,
    },
    portfolio: [
      { src: photo('pf-76-1'), caption: 'Split unit cleaning' },
      { src: photo('pf-76-2'), caption: 'Outdoor unit mounting' },
    ],
    quality: { portfolioItems: 2, minPortfolioItems: 3, experienceYears: 4 },
    services: [{ category: 'AC repair', priceFrom: 300, priceTo: 2200, deposit: 30 }],
    agreement: { version: 'Provider contract v3', signedAt: ago(2910) },
  },
  {
    id: 'app-74',
    providerName: 'Mariam Fathy',
    phone: '+20 122 408 6643',
    city: 'Alexandria',
    areas: ['Smouha', 'Sidi Gaber'],
    submittedAt: ago(4400),
    status: 'changesRequested',
    idDocument: {
      type: 'nationalId',
      numberEnding: '2266',
      nameMatches: true,
      expiresOn: '2029-09-30',
      photos: [
        { src: photo('id-front-74'), label: 'Front' },
        { src: photo('id-back-74'), label: 'Back' },
      ],
      verification: { result: 'verified', note: 'Clear photos, valid until 2029.', at: ago(4300), by: 'Haneen' },
    },
    portfolio: [
      { src: photo('pf-74-1'), caption: 'Living room repaint' },
      { src: photo('pf-74-2'), caption: 'Ceiling crack repair' },
      { src: photo('pf-74-3'), caption: 'Kids room colours' },
    ],
    quality: { portfolioItems: 3, minPortfolioItems: 3, experienceYears: 6 },
    services: [{ category: 'Painting', priceFrom: 400, priceTo: 6000, deposit: 40 }],
    agreement: { version: 'Provider contract v3', signedAt: ago(4410) },
  },
]

export const addedServices: AddedService[] = [
  {
    id: 'svc-15',
    providerId: 'prv-12',
    providerName: 'Mona Khaled',
    category: 'Appliance repair',
    priceFrom: 200,
    priceTo: 900,
    deposit: 20,
    description: 'Washing machine and fridge repair, including spare parts on request.',
    portfolioItems: 3,
    minPortfolioItems: 3,
    submittedAt: ago(610),
  },
  {
    id: 'svc-14',
    providerId: 'prv-3',
    providerName: 'Karim Adel',
    category: 'Painting',
    priceFrom: 150,
    priceTo: 4000,
    deposit: 15,
    description: 'Small paint jobs and touch-ups after electrical work.',
    portfolioItems: 1,
    minPortfolioItems: 3,
    submittedAt: ago(1800),
  },
]

// ---------- Providers ----------
const offer = (category: string, from: number, to: number) => ({ category, priceFrom: from, priceTo: to, deposit: Math.round(from * 0.1) })

type ProviderBase = Omit<ProviderDetail, 'warningList' | 'paused' | 'daysOff' | 'payouts' | 'owes'>
const providerBase: ProviderBase[] = [
  { id: 'prv-12', name: 'Mona Khaled', city: 'Cairo', categories: ['Electrical'], status: 'active', rating: 4.7, completedJobs: 213, warnings: 1, warningLimit: 3, phone: '+20 111 902 4471', joinedAt: '2026-03-14T10:00:00Z', responseRate: 94, openRequests: 3, reportsCount: 1, missedVisits: 0, services: [offer('Electrical', 200, 1800)], history: [{ at: '2026-03-15T09:00:00Z', text: 'Application approved' }, { at: '2026-09-02T12:30:00Z', text: 'Warning: cancelled on the start date' }] },
  { id: 'prv-3', name: 'Karim Adel', city: 'Cairo', categories: ['Electrical', 'Carpentry'], status: 'active', rating: 4.4, completedJobs: 98, warnings: 0, warningLimit: 3, phone: '+20 109 335 1208', joinedAt: '2026-04-02T10:00:00Z', responseRate: 88, openRequests: 2, reportsCount: 0, missedVisits: 0, services: [offer('Electrical', 180, 1500), offer('Carpentry', 300, 3500)], history: [{ at: '2026-04-03T08:00:00Z', text: 'Application approved' }] },
  { id: 'prv-7', name: 'Hossam Nabil', city: 'Giza', categories: ['Plumbing'], status: 'suspended', rating: 3.6, completedJobs: 57, warnings: 3, warningLimit: 3, phone: '+20 127 664 0915', joinedAt: '2026-05-20T10:00:00Z', responseRate: 61, openRequests: 0, reportsCount: 3, missedVisits: 1, services: [offer('Plumbing', 200, 1200)], history: [{ at: '2026-05-21T10:00:00Z', text: 'Application approved' }, { at: '2026-10-11T14:00:00Z', text: 'Warning limit reached: suspended automatically' }] },
  { id: 'prv-9', name: 'Salma Tarek', city: 'Alexandria', categories: ['Cleaning'], status: 'active', rating: 4.9, completedJobs: 341, warnings: 0, warningLimit: 3, phone: '+20 115 278 9930', joinedAt: '2026-02-11T10:00:00Z', responseRate: 97, openRequests: 4, reportsCount: 0, missedVisits: 0, services: [offer('Cleaning', 350, 2500)], history: [{ at: '2026-02-12T10:00:00Z', text: 'Application approved' }] },
  { id: 'prv-15', name: 'Omar Fawzy', city: 'Cairo', categories: ['AC repair'], status: 'active', rating: 4.2, completedJobs: 76, warnings: 2, warningLimit: 3, phone: '+20 101 846 2257', joinedAt: '2026-06-08T10:00:00Z', responseRate: 79, openRequests: 1, reportsCount: 2, missedVisits: 0, services: [offer('AC repair', 300, 2400)], history: [{ at: '2026-06-09T10:00:00Z', text: 'Application approved' }, { at: '2026-08-19T16:20:00Z', text: 'Warning: no-show on the start date' }, { at: '2026-11-25T11:05:00Z', text: 'Warning: admin warning after a report' }] },
  { id: 'prv-21', name: 'Nour El-Din Hamdy', city: 'Cairo', categories: ['Carpentry'], status: 'active', rating: 4.6, completedJobs: 129, warnings: 1, warningLimit: 3, phone: '+20 128 503 7716', joinedAt: '2026-01-25T10:00:00Z', responseRate: 91, openRequests: 2, reportsCount: 0, missedVisits: 1, services: [offer('Carpentry', 400, 5000)], history: [{ at: '2026-01-26T10:00:00Z', text: 'Application approved' }, { at: ago(2950), text: 'Warning: didn\'t come to #1030 (ended automatically after the grace time)' }] },
  { id: 'prv-4', name: 'Rania Mostafa', city: 'Giza', categories: ['Painting'], status: 'removed', rating: 2.9, completedJobs: 14, warnings: 3, warningLimit: 3, phone: '+20 106 117 4482', joinedAt: '2026-04-29T10:00:00Z', responseRate: 40, openRequests: 0, reportsCount: 5, missedVisits: 0, services: [offer('Painting', 300, 4000)], history: [{ at: '2026-04-30T10:00:00Z', text: 'Application approved' }, { at: '2026-07-14T10:00:00Z', text: 'Removed: work shown in portfolio was not her own' }] },
]

const warning = (id: string, minutesAgo: number, kind: WarningRecord['kind'], points: number, request: [string, string] | null, issuedBy: string | null = null, reason: string | null = null): WarningRecord => ({
  id,
  at: ago(minutesAgo),
  kind,
  points,
  requestId: request?.[0] ?? null,
  requestRef: request?.[1] ?? null,
  issuedBy,
  reason,
})
const payout = (id: string, requestId: string, minutesAgo: number, customerPayment: number, deductions: number, status: PayoutRow['status']): PayoutRow => {
  const commission = Math.floor(customerPayment * 0.1)
  return { id, requestId, requestRef: `#${Number(requestId.slice(2))}`, at: ago(minutesAgo), customerPayment, commission, deductions, amount: customerPayment - commission - deductions, status }
}
const dayIn = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

const providerExtras: Record<string, Partial<ProviderDetail>> = {
  'prv-12': {
    warningList: [warning('w-12', 140_000, 'providerCancelled', 1, ['r-0990', '#990'])],
    daysOff: [{ from: dayIn(9), to: dayIn(11) }],
    payouts: [payout('set-88', 'r-1038', 1290, 1070, 0, 'sent'), payout('set-71', 'r-0997', 9000, 640, 150, 'sent')],
  },
  'prv-3': { payouts: [payout('set-90', 'r-1028', 1470, 150, 0, 'open')] },
  'prv-7': {
    warningList: [
      warning('w-31', 7860, 'providerStoppedWork', 2, ['r-1032', '#1032']),
      warning('w-22', 80_000, 'providerCancelled', 1, ['r-0950', '#950']),
    ],
    payouts: [payout('set-64', 'r-0941', 95_000, 900, 0, 'failed')],
  },
  'prv-9': { paused: true, payouts: [payout('set-86', 'r-1019', 4000, 1500, 0, 'sent')] },
  'prv-15': {
    warningList: [
      warning('w-27', 28_000, 'adminWarning', 1, ['r-1001', '#1001'], 'Haneen', 'Rude to the customer in the chat'),
      warning('w-19', 160_000, 'providerNoShow', 1, ['r-0962', '#962']),
    ],
    payouts: [payout('set-85', 'r-1036', 3990, 1200, 0, 'sent')],
  },
  'prv-21': {
    warningList: [warning('w-30', 2950, 'providerNoShow', 1, ['r-1030', '#1030'])],
    owes: [{ id: 'own-4', requestId: 'r-1030', requestRef: '#1030', kind: 'startDateCharge', amount: 150, recovered: 0, since: ago(2950) }],
    daysOff: [{ from: dayIn(3), to: dayIn(3) }],
    payouts: [payout('set-87', 'r-1024', 5200, 2400, 0, 'failed')],
  },
  'prv-4': {
    warningList: [
      warning('w-9', 210_000, 'adminWarning', 1, null, 'Haneen', 'Portfolio photos copied from the internet'),
      warning('w-8', 230_000, 'providerCancelled', 1, ['r-0811', '#811']),
      warning('w-7', 250_000, 'providerCancelled', 1, ['r-0790', '#790']),
    ],
  },
}

export const providers: ProviderDetail[] = providerBase.map((item) => ({ warningList: [], paused: false, daysOff: [], payouts: [], owes: [], ...item, ...providerExtras[item.id] }))

// ---------- Money out: refused payouts (UC-S07 A2) and refunds (UC-S06 A2) ----------
export const moneyProblems: MoneyProblem[] = [
  { kind: 'payout', id: 'set-87', providerId: 'prv-21', providerName: 'Nour El-Din Hamdy', requestId: 'r-1024', requestRef: '#1024', amount: 2160, reason: 'accountClosed', failedAt: ago(5180), attempts: 1, accountUpdatedAt: ago(600), status: 'failed' },
  { kind: 'payout', id: 'set-64', providerId: 'prv-7', providerName: 'Hossam Nabil', requestId: 'r-0941', requestRef: '#941', amount: 810, reason: 'accountRefused', failedAt: ago(94_000), attempts: 2, accountUpdatedAt: null, status: 'failed' },
  { kind: 'refund', id: 'ref-12', customerId: 'cus-11', customerName: 'Nada Ibrahim', requestId: 'r-1033', requestRef: '#1033', amount: 35, reason: 'cardClosed', failedAt: ago(5900), attempts: 1, status: 'refused' },
]

// ---------- Requests ----------
const chatSample: RequestDetail['chat'] = [
  { from: 'system', text: 'Request accepted. Deposit paid.', at: ago(900) },
  { from: 'customer', text: 'The leak is under the kitchen sink, water reaches the cupboard.', at: ago(880) },
  { from: 'provider', text: 'Understood. I will bring a new trap and hoses. I can come tomorrow at 10.', at: ago(870) },
  { from: 'customer', text: 'Tomorrow at 10 is fine, thank you.', at: ago(865) },
]

function request(partial: Partial<RequestDetail> & Pick<RequestDetail, 'id' | 'ref' | 'category' | 'customerName' | 'providerName' | 'providerId' | 'status'>): RequestDetail {
  return {
    createdAt: ago(1000),
    deadlineAt: null,
    needsProof: false,
    reviewed: false,
    flags: [],
    area: 'Nasr City',
    scheduledFor: ago(-600),
    payments: { deposit: 25, depositStatus: 'paid', finalFee: null, commission: null, cancellationCharge: null },
    materials: [],
    timeline: [{ at: ago(1000), text: 'Request sent', by: 'Customer' }],
    chat: [],
    photos: { before: [], after: [], stop: [] },
    warrantyDays: null,
    proofOfWork: null,
    endReason: null,
    noShow: null,
    stoppedWork: null,
    ...partial,
  }
}

export const requests: RequestDetail[] = [
  request({ id: 'r-1051', ref: '#1051', category: 'AC repair', customerName: 'Dina Hassan', providerName: 'Omar Fawzy', providerId: 'prv-15', status: 'pending', createdAt: ago(170), deadlineAt: inMinutes(10), payments: { deposit: 30, depositStatus: 'waiting', finalFee: null, commission: null, cancellationCharge: null } }),
  request({ id: 'r-1050', ref: '#1050', category: 'Plumbing', customerName: 'Tamer Gamal', providerName: 'Mona Khaled', providerId: 'prv-12', status: 'pending', createdAt: ago(40), deadlineAt: inMinutes(140), payments: { deposit: 20, depositStatus: 'waiting', finalFee: null, commission: null, cancellationCharge: null } }),
  request({ id: 'r-1049', ref: '#1049', category: 'Electrical', customerName: 'Laila Sherif', providerName: 'Karim Adel', providerId: 'prv-3', status: 'accepted', createdAt: ago(300), flags: ['report'], timeline: [{ at: ago(300), text: 'Request sent', by: 'Customer' }, { at: ago(280), text: 'Accepted', by: 'Karim Adel' }, { at: ago(270), text: 'Deposit paid (EGP 18)', by: 'Customer' }] }),
  request({ id: 'r-1047', ref: '#1047', category: 'Electrical', customerName: 'Mahmoud Reda', providerName: 'Mona Khaled', providerId: 'prv-12', status: 'traveling', createdAt: ago(500) }),
  request({ id: 'r-1045', ref: '#1045', category: 'Painting', customerName: 'Heba Samy', providerName: 'Karim Adel', providerId: 'prv-3', status: 'accepted', createdAt: ago(800), deadlineAt: inMinutes(25), payments: { deposit: 40, depositStatus: 'waiting', finalFee: null, commission: null, cancellationCharge: null } }),
  request({ id: 'r-1042', ref: '#1042', category: 'Carpentry', customerName: 'Ayman Lotfy', providerName: 'Nour El-Din Hamdy', providerId: 'prv-21', status: 'inProgress', createdAt: ago(1400), flags: ['unpaidFee'], materials: [{ name: 'Hinges (4)', price: 120, whatsappConfirmed: true }, { name: 'MDF board', price: 300, whatsappConfirmed: true }], photos: { before: [photo('rq-1042-b1'), photo('rq-1042-b2')], after: [], stop: [] }, chat: chatSample }),
  request({ id: 'r-1040', ref: '#1040', category: 'Cleaning', customerName: 'Rana Wagdy', providerName: 'Salma Tarek', providerId: 'prv-9', status: 'inProgress', createdAt: ago(1600), flags: ['materialsUnconfirmed'], materials: [{ name: 'Strong detergent', price: 180, whatsappConfirmed: false }], photos: { before: [photo('rq-1040-b1')], after: [], stop: [] } }),
  request({
    id: 'r-1038',
    ref: '#1038',
    category: 'Plumbing',
    customerName: 'Sherif Kamal',
    providerName: 'Mona Khaled',
    providerId: 'prv-12',
    status: 'completed',
    createdAt: ago(2600),
    needsProof: true,
    payments: { deposit: 25, depositStatus: 'paid', finalFee: 850, commission: 85, cancellationCharge: null },
    materials: [{ name: 'Sink trap and hoses', price: 220, whatsappConfirmed: true }],
    photos: { before: [photo('rq-1038-b1'), photo('rq-1038-b2')], after: [photo('rq-1038-a1'), photo('rq-1038-a2')], stop: [] },
    warrantyDays: 30,
    chat: chatSample,
    timeline: [
      { at: ago(2600), text: 'Request sent', by: 'Customer' },
      { at: ago(2580), text: 'Accepted', by: 'Mona Khaled' },
      { at: ago(2570), text: 'Deposit paid (EGP 25)', by: 'Customer' },
      { at: ago(1500), text: 'Traveling', by: 'Mona Khaled' },
      { at: ago(1440), text: 'Work started, 2 before photos', by: 'Mona Khaled' },
      { at: ago(1380), text: 'Material approved and confirmed on WhatsApp', by: 'Customer' },
      { at: ago(1320), text: 'Completed, 2 after photos', by: 'Mona Khaled' },
      { at: ago(1300), text: 'Final fee paid (EGP 850)', by: 'Customer' },
    ],
  }),
  request({ id: 'r-1036', ref: '#1036', category: 'AC repair', customerName: 'Nada Ibrahim', providerName: 'Omar Fawzy', providerId: 'prv-15', status: 'completed', createdAt: ago(4000), reviewed: true, payments: { deposit: 30, depositStatus: 'paid', finalFee: 1200, commission: 120, cancellationCharge: null }, photos: { before: [photo('rq-1036-b1')], after: [photo('rq-1036-a1')], stop: [] }, warrantyDays: 60, proofOfWork: { result: 'verified', note: 'Photos and receipt match the agreed work.', recordedAt: ago(3000), recordedBy: 'Haneen', partialPayment: null } }),
  request({ id: 'r-1035', ref: '#1035', category: 'Electrical', customerName: 'Walid Saeed', providerName: 'Karim Adel', providerId: 'prv-3', status: 'cancelled', createdAt: ago(5000), endReason: 'customerBeforeTravel', payments: { deposit: 18, depositStatus: 'refunded', finalFee: null, commission: null, cancellationCharge: null } }),
  // OI-22: the provider never left; the system ended the job after the grace time (PRM-22)
  request({
    id: 'r-1030',
    ref: '#1030',
    category: 'Carpentry',
    customerName: 'Reem Fahmy',
    providerName: 'Nour El-Din Hamdy',
    providerId: 'prv-21',
    status: 'cancelled',
    createdAt: ago(4400),
    scheduledFor: ago(3300),
    endReason: 'providerNoShow',
    payments: { deposit: 40, depositStatus: 'paid', finalFee: null, commission: null, cancellationCharge: null },
    timeline: [
      { at: ago(4400), text: 'Request sent', by: 'Customer' },
      { at: ago(4300), text: 'Accepted', by: 'Nour El-Din Hamdy' },
      { at: ago(4290), text: 'Deposit paid (EGP 40)', by: 'Customer' },
      { at: ago(3300), text: 'Visit time started, provider has not started traveling', by: 'System' },
      { at: ago(3180), text: 'Visit time ended', by: 'System' },
      { at: ago(2950), text: "Ended: Provider didn't come. Warning and start-date charge recorded; customer chooses another provider", by: 'System' },
    ],
    noShow: { kind: 'provider', visitStart: ago(3300), visitEnd: ago(3180), endedAt: ago(2950), endedBy: 'system', warning: { n: 1, limit: 3 }, charge: { amount: 150, status: 'unpaid' }, depositCarriedOver: true, appealId: null },
  }),
  // OI-21: nobody opened the door; the customer appealed (open)
  request({
    id: 'r-1028',
    ref: '#1028',
    category: 'Electrical',
    customerName: 'Sherif Kamal',
    providerName: 'Karim Adel',
    providerId: 'prv-3',
    status: 'cancelled',
    createdAt: ago(1900),
    scheduledFor: ago(1500),
    endReason: 'customerNoShow',
    payments: { deposit: 18, depositStatus: 'paid', finalFee: null, commission: null, cancellationCharge: 150 },
    timeline: [
      { at: ago(1900), text: 'Request sent', by: 'Customer' },
      { at: ago(1880), text: 'Accepted', by: 'Karim Adel' },
      { at: ago(1870), text: 'Deposit paid (EGP 18)', by: 'Customer' },
      { at: ago(1530), text: 'Traveling', by: 'Karim Adel' },
      { at: ago(1497), text: "I've arrived (120 m from the address)", by: 'Karim Adel' },
      { at: ago(1496), text: 'WhatsApp sent to the customer: provider at the door', by: 'System' },
      { at: ago(1479), text: 'Customer not here. Travel compensation EGP 150 and a customer warning recorded', by: 'Karim Adel' },
      { at: ago(300), text: 'Customer asked Platform Admin to check', by: 'Customer' },
    ],
    noShow: { kind: 'customer', visitStart: ago(1500), visitEnd: ago(1380), endedAt: ago(1479), endedBy: 'provider', warning: { n: 1, limit: 4 }, charge: { amount: 150, status: 'unpaid' }, depositCarriedOver: false, appealId: 'apl-3' },
  }),
  request({
    id: 'r-1026',
    ref: '#1026',
    category: 'Cleaning',
    customerName: 'Rana Wagdy',
    providerName: 'Salma Tarek',
    providerId: 'prv-9',
    status: 'cancelled',
    createdAt: ago(9800),
    scheduledFor: ago(9400),
    endReason: 'customerNoShow',
    payments: { deposit: 35, depositStatus: 'paid', finalFee: null, commission: null, cancellationCharge: null },
    noShow: { kind: 'customer', visitStart: ago(9400), visitEnd: ago(9280), endedAt: ago(9370), endedBy: 'provider', warning: { n: 1, limit: 4 }, charge: { amount: 150, status: 'removed' }, depositCarriedOver: false, appealId: 'apl-1' },
  }),
  // UC-P24 / UC-A18 A4: the provider stopped a job In Progress; a fault case opened and the admin decides any partial payment
  request({
    id: 'r-1032',
    ref: '#1032',
    category: 'Plumbing',
    customerName: 'Nada Ibrahim',
    providerName: 'Hossam Nabil',
    providerId: 'prv-7',
    status: 'cancelled',
    createdAt: ago(8600),
    scheduledFor: ago(8000),
    needsProof: true,
    endReason: 'providerStoppedWork',
    payments: { deposit: 20, depositStatus: 'paid', finalFee: null, commission: null, cancellationCharge: null },
    materials: [{ name: 'Mixer tap', price: 380, whatsappConfirmed: true }],
    photos: { before: [photo('rq-1032-b1'), photo('rq-1032-b2')], after: [], stop: [photo('rq-1032-s1'), photo('rq-1032-s2')] },
    stoppedWork: { maxPartialPayment: 600 },
    timeline: [
      { at: ago(8600), text: 'Request sent', by: 'Customer' },
      { at: ago(8580), text: 'Accepted', by: 'Hossam Nabil' },
      { at: ago(8570), text: 'Deposit paid (EGP 20)', by: 'Customer' },
      { at: ago(8040), text: 'Traveling', by: 'Hossam Nabil' },
      { at: ago(7990), text: 'Work started, 2 before photos', by: 'Hossam Nabil' },
      { at: ago(7950), text: 'Material approved and confirmed on WhatsApp (Mixer tap)', by: 'Customer' },
      { at: ago(7860), text: 'Stopped the job, 2 stop photos. Double warning recorded; fault case opened', by: 'Hossam Nabil' },
    ],
  }),
  request({ id: 'r-1033', ref: '#1033', category: 'Cleaning', customerName: 'Yasmin Adly', providerName: 'Salma Tarek', providerId: 'prv-9', status: 'expired', createdAt: ago(6000), endReason: 'noAnswer', payments: { deposit: 35, depositStatus: 'refunded', finalFee: null, commission: null, cancellationCharge: null } }),
  request({ id: 'r-1031', ref: '#1031', category: 'Plumbing', customerName: 'Fady Nagy', providerName: 'Hossam Nabil', providerId: 'prv-7', status: 'rejected', createdAt: ago(7000), endReason: 'outsideArea', payments: { deposit: 20, depositStatus: 'refunded', finalFee: null, commission: null, cancellationCharge: null } }),
]

// ---------- Reports and fault claims ----------
export const reports: CustomerReport[] = [
  { kind: 'report', id: 'rep-31', requestId: 'r-1049', requestRef: '#1049', customerName: 'Laila Sherif', providerName: 'Karim Adel', providerId: 'prv-3', createdAt: ago(12), reason: 'Provider did not come', description: 'He accepted and I paid the deposit, then he stopped answering and never came on the agreed day.', providerRecord: { warnings: 0, warningLimit: 3, earlierReports: 0, status: 'active' }, status: 'underReview', hasReview: false, safety: false, photos: [], finding: null, resolution: null },
  { kind: 'report', id: 'rep-29', requestId: 'r-1036', requestRef: '#1036', customerName: 'Nada Ibrahim', providerName: 'Omar Fawzy', providerId: 'prv-15', createdAt: ago(900), reason: 'Rude behaviour', description: 'He raised his voice when I asked about the price of the gas refill and left a rude review reply.', providerRecord: { warnings: 2, warningLimit: 3, earlierReports: 1, status: 'active' }, status: 'underReview', hasReview: true, safety: false, photos: [], finding: null, resolution: null },
  { kind: 'report', id: 'rep-33', requestId: 'r-1040', requestRef: '#1040', customerName: 'Rana Wagdy', providerName: 'Salma Tarek', providerId: 'prv-9', createdAt: ago(35), reason: 'Unsafe behaviour', description: 'She mixed two strong cleaning products in a closed bathroom and my child started coughing.', providerRecord: { warnings: 0, warningLimit: 3, earlierReports: 0, status: 'active' }, status: 'underReview', hasReview: false, safety: true, photos: [photo('rep-33-1')], finding: null, resolution: null },
  { kind: 'report', id: 'rep-22', requestId: 'r-1038', requestRef: '#1038', customerName: 'Sherif Kamal', providerName: 'Mona Khaled', providerId: 'prv-12', createdAt: ago(9000), reason: 'Asked for payment outside the app', description: 'She asked me to pay part of the fee in cash.', providerRecord: { warnings: 1, warningLimit: 3, earlierReports: 0, status: 'active' }, status: 'dismissed', hasReview: false, safety: false, photos: [], finding: { result: 'noBreach', note: 'Chat shows the customer offered cash; the provider refused.', at: ago(8050), by: 'Haneen' }, resolution: { at: ago(8000), note: 'Chat shows the customer offered cash; provider refused and asked to pay in the app.' } },
]

export const faultClaims: FaultClaim[] = [
  { kind: 'faultClaim', id: 'clm-4', requestId: 'r-1035', requestRef: '#1035', customerName: 'Walid Saeed', providerName: 'Karim Adel', providerId: 'prv-3', createdAt: ago(320), description: 'Cancelled because the provider was 2 hours late and did not answer calls.', providerRecord: { warnings: 0, warningLimit: 3, earlierReports: 0, status: 'active' }, status: 'open', resolution: null },
]

// ---------- Unpaid fees ----------
export const unpaidFees: UnpaidFeeCase[] = [
  { id: 'fee-8', requestId: 'r-1042', requestRef: '#1042', category: 'Carpentry', customerName: 'Ayman Lotfy', providerName: 'Nour El-Din Hamdy', amount: 420, coverPercent: 50, coverAmount: 210, providerNote: 'Finished the cupboard doors, customer said he will pay later and stopped answering.', reportedAt: ago(48), status: 'open', payments: { deposit: 'paid', finalFee: 'unpaid' }, customerWarnings: 1, customerWarningLimit: 4, resolution: null, payout: null, latePayment: null },
  { id: 'fee-6', requestId: 'r-1036', requestRef: '#1036', category: 'AC repair', customerName: 'Nada Ibrahim', providerName: 'Omar Fawzy', amount: 1200, coverPercent: 40, coverAmount: 480, providerNote: 'Customer paid only part in cash.', reportedAt: ago(5000), status: 'paid', payments: { deposit: 'paid', finalFee: 'paid' }, customerWarnings: 0, customerWarningLimit: 4, resolution: { at: ago(4900), note: 'Payment found in the app; case closed as paid.' }, payout: null, latePayment: null },
  // OI-20: covered, then the customer paid late. Share 360 = fee 400 - commission 40; cover 200 paid first, rest 160 after the payment.
  { id: 'fee-4', requestId: 'r-1024', requestRef: '#1024', category: 'Electrical', customerName: 'Islam Zaki', providerName: 'Karim Adel', amount: 400, coverPercent: 50, coverAmount: 200, providerNote: 'Installed the new board; customer said he would transfer the money and stopped answering.', reportedAt: ago(14000), status: 'covered', payments: { deposit: 'paid', finalFee: 'paid' }, customerWarnings: 1, customerWarningLimit: 4, resolution: { at: ago(13500), note: 'No payment after several reminders. Cover approved.' }, payout: { share: 360, coverPaid: 200, rest: 160, restStatus: 'sent', restSentAt: ago(4300) }, latePayment: { paidAt: ago(4320), amount: 400 } },
  // Covered and still unpaid: the rest goes to the provider only when the customer pays
  { id: 'fee-5', requestId: 'r-1021', requestRef: '#1021', category: 'Painting', customerName: 'Walid Zaki', providerName: 'Karim Adel', amount: 900, coverPercent: 40, coverAmount: 360, providerNote: 'Painted two rooms; the customer refused to pay the agreed fee.', reportedAt: ago(20000), status: 'covered', payments: { deposit: 'paid', finalFee: 'unpaid' }, customerWarnings: 2, customerWarningLimit: 4, resolution: { at: ago(19000), note: 'Chat confirms the agreed fee. Cover approved.' }, payout: { share: 810, coverPaid: 360, rest: 450, restStatus: 'waitingForCustomer', restSentAt: null }, latePayment: null },
]

// ---------- Reviews ----------
export const reviews: Review[] = [
  { id: 'rev-12', requestRef: '#1029', customerName: 'Khaled Mounir', providerName: 'Mona Khaled', rating: 1, text: 'Worst electrician ever, she is a thief and everyone should avoid her!!! Call me on 0100 555 2231 for details.', createdAt: ago(1500), status: 'flagged', flagReason: 'Insults and a phone number', removedReason: null },
  { id: 'rev-13', requestRef: '#1036', customerName: 'Nada Ibrahim', providerName: 'Omar Fawzy', rating: 2, text: 'The AC works now but he was rude when I asked about the price.', createdAt: ago(800), status: 'new', flagReason: null, removedReason: null },
  { id: 'rev-14', requestRef: '#1038', customerName: 'Sherif Kamal', providerName: 'Mona Khaled', rating: 5, text: 'Came on time, explained the problem and cleaned up after the work. Recommended.', createdAt: ago(1200), status: 'new', flagReason: null, removedReason: null },
  { id: 'rev-15', requestRef: '#1027', customerName: 'Abeer Saleh', providerName: 'Salma Tarek', rating: 4, text: 'Very clean work, a little late but she called before.', createdAt: ago(2600), status: 'kept', flagReason: null, removedReason: null },
]

// Older reviews that were already checked and kept
;[
  ['Tamer Gamal', 'Omar Fawzy', 5, 'Fixed the leak in twenty minutes and showed me what was wrong.'],
  ['Dina Hassan', 'Salma Tarek', 4, 'Good work, the price matched what we agreed.'],
  ['Hossam Adel', 'Karim Adel', 5, 'Very careful with the furniture while painting.'],
  ['Laila Sherif', 'Mona Khaled', 3, 'The work is fine but she came an hour late.'],
  ['Amr Nabil', 'Omar Fawzy', 5, 'Second time I book him, always on time.'],
  ['Yasmin Fahmy', 'Salma Tarek', 4, 'Clean and quick. Would book again.'],
  ['Walid Zaki', 'Karim Adel', 4, 'Nice finish on the walls, a bit slow.'],
  ['Heba Samy', 'Mona Khaled', 5, 'Explained everything and the breaker works perfectly.'],
  ['Sameh Rashad', 'Omar Fawzy', 2, 'Did the job but left a mess in the kitchen.'],
  ['Aya Mansour', 'Salma Tarek', 5, 'Best cleaning service I have tried.'],
  ['Fady Helmy', 'Karim Adel', 4, 'Good value for the price.'],
  ['Rania Darwish', 'Mona Khaled', 4, 'Fixed two sockets and checked the rest for free.'],
  ['Ehab Saeed', 'Omar Fawzy', 5, 'Very polite and professional.'],
  ['Shaimaa Tawfik', 'Salma Tarek', 3, 'Okay, but missed the balcony.'],
  ['Ziad Ezzat', 'Karim Adel', 5, 'The doors close properly now. Thank you.'],
  ['Mai Shawky', 'Mona Khaled', 4, 'Came the same day I asked.'],
  ['Hany Adel', 'Omar Fawzy', 4, 'Good work, needed a second visit for a part.'],
  ['Noha Gamal', 'Salma Tarek', 5, 'Spotless. Recommended.'],
  ['Bassem Hassan', 'Karim Adel', 3, 'Paint colour was slightly different from the sample.'],
  ['Mostafa Nabil', 'Mona Khaled', 5, 'Quick, clean and fair price.'],
  ['Reem Fahmy', 'Omar Fawzy', 4, 'Solved the problem the previous plumber could not.'],
  ['Islam Zaki', 'Salma Tarek', 4, 'Brought her own supplies, very helpful.'],
  ['Nour Rashad', 'Karim Adel', 5, 'Excellent finish, on time.'],
  ['Karim Mansour', 'Mona Khaled', 4, 'Good, would book again.'],
].forEach(([customerName, providerName, rating, text], index) => {
  reviews.push({ id: `rev-${100 + index}`, requestRef: `#${980 - index * 3}`, customerName: customerName as string, providerName: providerName as string, rating: rating as number, text: text as string, createdAt: ago(3000 + index * 900), status: 'kept', flagReason: null, removedReason: null })
})

// ---------- Business rules (launch values from the Platform Policies, section 14) ----------
const rule = (code: string, group: BusinessRule['group'], fields: BusinessRule['fields'], usedIn: string[], readOnly = false): BusinessRule => ({
  code,
  group,
  fields,
  readOnly,
  usedIn,
  version: 1,
  proposed: false,
  effectiveFrom: '2026-11-29T00:00:00Z',
  setBy: 'Haneen',
})

export const rules: BusinessRule[] = [
  rule('PRM-01', 'payments', [{ key: 'value', value: 10, unit: 'percent', min: 0, max: 100 }], ['UC-C28', 'UC-P04']),
  rule('PRM-04', 'payments', [{ key: 'value', value: 150, unit: 'egp', min: 0, max: 5000 }], ['UC-C14', 'UC-C15']),
  rule('PRM-05', 'payments', [{ key: 'value', value: 100, unit: 'egp', min: 0, max: 5000 }], ['UC-P24', 'UC-C16']),
  rule('PRM-07', 'payments', [{ key: 'value', value: 10, unit: 'percent', min: 0, max: 50 }], ['UC-S07', 'UC-A16']),
  rule('PRM-19', 'payments', [{ key: 'value', value: 0, unit: 'percent', min: 0, max: 100 }], ['UC-A24', 'UC-A11'], true),
  rule('PRM-02', 'timing', [{ key: 'value', value: 30, unit: 'minutes', min: 5, max: 1440 }], ['UC-C07', 'UC-S02']),
  rule('PRM-03', 'timing', [{ key: 'value', value: 3, unit: 'hours', min: 1, max: 72 }], ['UC-P13', 'UC-S01']),
  rule('PRM-17', 'timing', [{ key: 'value', value: 7, unit: 'days', min: 1, max: 90 }], ['UC-C23']),
  rule('PRM-18', 'timing', [{ key: 'value', value: 2, unit: 'days', min: 1, max: 14 }], ['UC-C27', 'UC-S08']),
  rule('PRM-21', 'timing', [{ key: 'value', value: 48, unit: 'hours', min: 1, max: 168 }], ['UC-S03', 'UC-C18']),
  // New in OI-22 and OI-21. Numbers to confirm: the open-issue notes reuse PRM-21 and PRM-22.
  { ...rule('PRM-22', 'timing', [{ key: 'value', value: 2, unit: 'hours', min: 1, max: 24 }], ['OI-22', 'UC-P17']), proposed: true },
  { ...rule('PRM-23', 'timing', [{ key: 'value', value: 15, unit: 'minutes', min: 5, max: 60 }], ['OI-21', 'UC-P33']), proposed: true },
  rule('PRM-06', 'discipline', [{ key: 'value', value: 3, unit: 'count', min: 1, max: 20 }], ['UC-S04', 'UC-A23']),
  rule('PRM-20', 'discipline', [{ key: 'value', value: 4, unit: 'count', min: 1, max: 20 }], ['UC-S09', 'UC-A24']),
  rule('PRM-08', 'quality', [{ key: 'value', value: 30, unit: 'days', min: 0, max: 365 }], ['UC-P29', 'UC-S05']),
  rule('PRM-15', 'quality', [{ key: 'before', value: 1, unit: 'photos', min: 1, max: 10 }, { key: 'after', value: 1, unit: 'photos', min: 1, max: 10 }], ['UC-P28', 'UC-P29']),
  rule('PRM-16', 'quality', [{ key: 'portfolioItems', value: 3, unit: 'count', min: 1, max: 20 }, { key: 'minRating', value: 3.5, unit: 'rating', min: 1, max: 5, step: 0.1 }], ['UC-A04', 'UC-P03']),
  rule('PRM-09', 'security', [{ key: 'value', value: 10, unit: 'minutes', min: 1, max: 60 }], ['UC-AU03']),
  rule('PRM-10', 'security', [{ key: 'attempts', value: 5, unit: 'count', min: 1, max: 20 }, { key: 'cooldown', value: 60, unit: 'minutes', min: 1, max: 1440 }], ['UC-AU03']),
  rule('PRM-11', 'security', [{ key: 'value', value: 30, unit: 'minutes', min: 5, max: 1440 }], ['UC-AU06']),
  rule('PRM-12', 'security', [{ key: 'attempts', value: 5, unit: 'count', min: 1, max: 20 }, { key: 'lockout', value: 15, unit: 'minutes', min: 1, max: 1440 }], ['UC-AU05']),
  rule('PRM-13', 'security', [{ key: 'minLength', value: 8, unit: 'characters', min: 6, max: 64 }], ['UC-AU01', 'UC-AU07']),
  rule('PRM-14', 'uploads', [{ key: 'maxSize', value: 5, unit: 'mb', min: 1, max: 50 }, { key: 'maxFiles', value: 10, unit: 'count', min: 1, max: 50 }], ['UC-P01', 'UC-P03']),
]

// Every saved version of every rule (old versions are kept, UC-A22 step 5)
export const ruleHistory: Record<string, RuleVersion[]> = Object.fromEntries(
  rules.map((r) => [r.code, [{ version: 1, values: r.fields.map((f) => ({ key: f.key, value: f.value, unit: f.unit })), effectiveFrom: r.effectiveFrom, setBy: r.setBy, reason: 'Launch values from the Platform Policies (section 14)' }]]),
)
// Some history to look at
ruleHistory['PRM-02']!.unshift({ version: 0, values: [{ key: 'value', value: 60, unit: 'minutes' }], effectiveFrom: '2026-10-01T00:00:00Z', setBy: 'Haneen', reason: 'First draft value' })

// ---------- Agreements ----------
export const agreements: AgreementVersion[] = [
  { id: 'agr-6', kind: 'provider', version: 'v3', effectiveFrom: '2026-11-30T00:00:00Z', publishedAt: '2026-11-23T09:00:00Z', summary: 'Several services per provider; deposit is 10% of each service price range.', text: 'SERVICE PROVIDER CONTRACT, version 3\n\n1. Each service has its own category, price range and deposit (10% of the starting price).\n2. Before and after photos are required for every job.\n3. Extra materials must be confirmed by the customer on WhatsApp.\n...', fileUrl: null, publishedBy: 'Haneen', signed: 171, totalUsers: 186 },
  { id: 'agr-5', kind: 'customer', version: 'v2', effectiveFrom: '2026-11-30T00:00:00Z', publishedAt: '2026-11-23T09:00:00Z', summary: 'Unpaid final fee rule and customer warning limit added.', text: 'CUSTOMER AGREEMENT, version 2\n\n1. The final fee is paid in the app, never in cash.\n2. An unpaid final fee becomes an outstanding balance and a warning.\n3. At 4 warnings the account is suspended.\n...', fileUrl: null, publishedBy: 'Haneen', signed: 1102, totalUsers: 1248 },
  { id: 'agr-3', kind: 'provider', version: 'v2', effectiveFrom: '2026-10-01T00:00:00Z', publishedAt: '2026-09-24T09:00:00Z', summary: 'Before and after photos required; WhatsApp confirmation of materials.', text: null, fileUrl: 'https://example.com/agreements/provider-v2.pdf', publishedBy: 'Haneen', signed: 152, totalUsers: 152 },
  { id: 'agr-2', kind: 'customer', version: 'v1', effectiveFrom: '2026-09-01T00:00:00Z', publishedAt: '2026-08-25T09:00:00Z', summary: 'First version.', text: 'CUSTOMER AGREEMENT, version 1\n...', fileUrl: null, publishedBy: 'Haneen', signed: 980, totalUsers: 980 },
]

// ---------- In-progress cancellations waiting for a charge (UC-A27) ----------
export const cancellations: InProgressCancellation[] = [
  {
    id: 'can-5',
    requestId: 'r-1040',
    requestRef: '#1040',
    category: 'Cleaning',
    customerId: 'cus-4',
    customerName: 'Rana Wagdy',
    providerId: 'prv-9',
    providerName: 'Salma Tarek',
    cancelledAt: ago(55),
    customerReason: 'I stopped the work because of the strong smell. Half the flat was done.',
    providerStatement: 'Kitchen, bathroom and two rooms were finished (about 60%). I used my own detergent.',
    workStartedAt: ago(240),
    beforePhotos: [photo('can-5-b1'), photo('can-5-b2')],
    materialsUsed: [{ name: 'Strong detergent', price: 180, whatsappConfirmed: false }],
    priceRange: { from: 350, to: 2500 },
    depositKept: 35,
    customerWarnings: 1,
    customerWarningLimit: 4,
    status: 'awaitingAdmin',
    charge: null,
  },
  {
    id: 'can-3',
    requestId: 'r-1029',
    requestRef: '#1029',
    category: 'Electrical',
    customerId: 'cus-7',
    customerName: 'Khaled Mounir',
    providerId: 'prv-12',
    providerName: 'Mona Khaled',
    cancelledAt: ago(2900),
    customerReason: 'I found someone cheaper.',
    providerStatement: 'Changed 3 sockets out of 5 and the main breaker.',
    workStartedAt: ago(3100),
    beforePhotos: [photo('can-3-b1')],
    materialsUsed: [{ name: 'Breaker 32A', price: 240, whatsappConfirmed: true }],
    priceRange: { from: 200, to: 1800 },
    depositKept: 20,
    customerWarnings: 3,
    customerWarningLimit: 4,
    status: 'invoiced',
    charge: { amount: 520, note: '3 sockets and the breaker were installed; breaker price included.', invoicedAt: ago(2700), by: 'Haneen' },
  },
]

// ---------- Customers ----------
const customer = (partial: Partial<CustomerDetail> & Pick<CustomerDetail, 'id' | 'name'>): CustomerDetail => ({
  city: 'Cairo',
  status: 'active',
  warnings: 0,
  warningLimit: 4,
  outstandingBalance: 0,
  requestsCount: 3,
  phone: '+20 100 000 0000',
  joinedAt: '2026-06-01T10:00:00Z',
  openRequests: 0,
  balances: [],
  recentRequests: [],
  history: [{ at: '2026-06-01T10:00:00Z', text: 'Account created' }],
  warningList: [],
  ...partial,
})

export const customers: CustomerDetail[] = [
  customer({
    id: 'cus-7',
    name: 'Khaled Mounir',
    status: 'suspended',
    warnings: 4,
    outstandingBalance: 520,
    requestsCount: 9,
    phone: '+20 114 662 0581',
    joinedAt: '2026-04-11T10:00:00Z',
    warningList: [
      warning('cw-14', 2600, 'customerCancellation', 1, ['r-1029', '#1029']),
      warning('cw-11', 33_000, 'customerUnpaidFee', 1, ['r-1002', '#1002']),
      warning('cw-7', 83_000, 'customerCancellation', 1, ['r-0954', '#954']),
      warning('cw-3', 190_000, 'customerCancellation', 1, ['r-0870', '#870']),
    ],
    balances: [{ id: 'bal-2', requestId: 'r-1029', requestRef: '#1029', kind: 'cancellationCharge', amount: 520, since: ago(2700) }],
    recentRequests: [{ id: 'r-1029', ref: '#1029', category: 'Electrical', status: 'cancelled', createdAt: ago(3200) }],
    history: [
      { at: '2026-04-11T10:00:00Z', text: 'Account created' },
      { at: '2026-08-02T10:00:00Z', text: 'Warning: cancellation charge paid' },
      { at: '2026-10-19T10:00:00Z', text: 'Warning: cancellation charge paid' },
      { at: '2026-11-21T10:00:00Z', text: 'Warning: unpaid final fee covered' },
      { at: ago(2600), text: 'Warning: cancellation invoice not paid. Warning limit reached: suspended automatically' },
    ],
  }),
  customer({ id: 'cus-4', name: 'Rana Wagdy', warnings: 3, warningList: [warning('cw-12', 9370, 'customerNoShow', 1, ['r-1026', '#1026']), warning('cw-9', 60_000, 'customerCancellation', 1, ['r-0921', '#921']), warning('cw-8', 120_000, 'customerCancellation', 1, ['r-0862', '#862'])], requestsCount: 6, phone: '+20 122 980 4413', openRequests: 1, recentRequests: [{ id: 'r-1040', ref: '#1040', category: 'Cleaning', status: 'cancelled', createdAt: ago(1600) }] }),
  customer({ id: 'cus-2', name: 'Ayman Lotfy', warnings: 1, warningList: [warning('cw-15', 48, 'customerUnpaidFee', 1, ['r-1042', '#1042'])], outstandingBalance: 420, requestsCount: 4, phone: '+20 109 115 7302', balances: [{ id: 'bal-1', requestId: 'r-1042', requestRef: '#1042', kind: 'unpaidFee', amount: 420, since: ago(48) }], recentRequests: [{ id: 'r-1042', ref: '#1042', category: 'Carpentry', status: 'inProgress', createdAt: ago(1400) }] }),
  customer({ id: 'cus-9', name: 'Sherif Kamal', warnings: 1, warningList: [warning('cw-16', 1479, 'customerNoShow', 1, ['r-1028', '#1028'])], outstandingBalance: 150, balances: [{ id: 'bal-3', requestId: 'r-1028', requestRef: '#1028', kind: 'cancellationCharge', amount: 150, since: ago(1479) }], history: [{ at: '2026-03-02T10:00:00Z', text: 'Account created' }, { at: ago(1479), text: 'Warning: customer not here (#1028), travel compensation EGP 150' }, { at: ago(300), text: 'Asked Platform Admin to check the no-show (#1028)' }], requestsCount: 12, city: 'Giza', phone: '+20 111 407 2290', recentRequests: [{ id: 'r-1038', ref: '#1038', category: 'Plumbing', status: 'completed', createdAt: ago(2600) }] }),
  customer({ id: 'cus-11', name: 'Nada Ibrahim', requestsCount: 5, phone: '+20 127 338 6604', recentRequests: [{ id: 'r-1036', ref: '#1036', category: 'AC repair', status: 'completed', createdAt: ago(4000) }] }),
  customer({ id: 'cus-14', name: 'Hala Fouad', status: 'suspended', warnings: 4, warningList: [warning('cw-6', 9000, 'customerCancellation', 1, ['r-0978', '#978']), warning('cw-5', 40_000, 'customerNoShow', 1, ['r-0931', '#931']), warning('cw-4', 90_000, 'customerCancellation', 1, ['r-0880', '#880']), warning('cw-2', 150_000, 'customerUnpaidFee', 1, ['r-0812', '#812'])], requestsCount: 7, city: 'Alexandria', phone: '+20 155 204 8817', history: [{ at: '2026-05-02T10:00:00Z', text: 'Account created' }, { at: ago(9000), text: 'Warning limit reached: suspended automatically' }] }),
]

// More everyday customers, so the list is long enough to need "Load more"
const FIRST = ['Youssef', 'Mariam', 'Tamer', 'Dina', 'Hossam', 'Laila', 'Karim', 'Salma', 'Amr', 'Nour', 'Mostafa', 'Yasmin', 'Islam', 'Reem', 'Walid', 'Heba', 'Sameh', 'Aya', 'Fady', 'Rania', 'Ehab', 'Shaimaa', 'Ziad', 'Mai', 'Hany', 'Noha', 'Bassem']
const LAST = ['Adel', 'Gamal', 'Hassan', 'Ezzat', 'Shawky', 'Nabil', 'Rashad', 'Fahmy', 'Saeed', 'Tawfik', 'Zaki', 'Mansour', 'Helmy', 'Darwish']
const CITIES = ['Cairo', 'Giza', 'Alexandria', 'Cairo', 'Cairo', 'Giza']
FIRST.forEach((first, index) => {
  customers.push(
    customer({
      id: `cus-${40 + index}`,
      name: `${first} ${LAST[(index * 5) % LAST.length]}`,
      city: CITIES[index % CITIES.length],
      requestsCount: 1 + ((index * 7) % 11),
      warnings: index % 9 === 4 ? 1 : 0,
      warningList: index % 9 === 4 ? [warning(`cw-g${index}`, 20_000 + index * 900, 'customerCancellation', 1, null)] : [],
      phone: `+20 1${(index * 3) % 3}${(index * 7) % 10} ${String(200 + index * 29).padStart(3, '0')} ${String(1000 + index * 371).slice(-4)}`,
    }),
  )
})

// ---------- Disputes (OI-21 customer not here, OI-16 warranty refusals) ----------
export const noShowAppeals: NoShowAppeal[] = [
  {
    kind: 'noShow',
    id: 'apl-3',
    requestId: 'r-1028',
    requestRef: '#1028',
    category: 'Electrical',
    customerId: 'cus-9',
    customerName: 'Sherif Kamal',
    providerId: 'prv-3',
    providerName: 'Karim Adel',
    appealedAt: ago(300),
    status: 'open',
    customerStatement: 'I was home the whole time. The doorbell is broken and nobody called my mobile. The WhatsApp message arrived after he had already left.',
    evidence: {
      visitStart: ago(1500),
      visitEnd: ago(1380),
      arrivedAt: ago(1497),
      location: { check: 'inRange', distanceM: 120, limitM: 300 },
      whatsapp: { sentAt: ago(1496), answer: null, answeredAt: null },
      calls: [
        { at: ago(1492), answered: false },
        { at: ago(1484), answered: false },
      ],
      waitedMinutes: 18,
      requiredWaitMinutes: 15,
      markedAt: ago(1479),
      doorPhoto: photo('apl-3-door'),
      providerNote: 'Knocked several times and called twice. The building guard said the flat was empty.',
    },
    charge: { amount: 150, status: 'unpaid' },
    customerWarnings: 1,
    customerWarningLimit: 4,
    decision: null,
  },
  {
    kind: 'noShow',
    id: 'apl-1',
    requestId: 'r-1026',
    requestRef: '#1026',
    category: 'Cleaning',
    customerId: 'cus-4',
    customerName: 'Rana Wagdy',
    providerId: 'prv-9',
    providerName: 'Salma Tarek',
    appealedAt: ago(9200),
    status: 'overturned',
    customerStatement: 'I answered "I\'m coming" on WhatsApp and was there 5 minutes later, she had already left.',
    evidence: {
      visitStart: ago(9400),
      visitEnd: ago(9280),
      arrivedAt: ago(9395),
      location: { check: 'notShared', distanceM: null, limitM: 300 },
      whatsapp: { sentAt: ago(9394), answer: 'coming', answeredAt: ago(9390) },
      calls: [],
      waitedMinutes: 25,
      requiredWaitMinutes: 15,
      markedAt: ago(9370),
      doorPhoto: null,
      providerNote: null,
    },
    charge: { amount: 150, status: 'unpaid' },
    customerWarnings: 1,
    customerWarningLimit: 4,
    decision: { result: 'overturned', reason: 'The customer answered "I\'m coming" on WhatsApp and the provider left before she arrived.', at: ago(9000), by: 'Omar Sabry' },
  },
]

export const warrantyClaims: WarrantyClaim[] = [
  {
    kind: 'warranty',
    id: 'wty-2',
    requestId: 'r-1036',
    requestRef: '#1036',
    category: 'AC repair',
    customerId: 'cus-11',
    customerName: 'Nada Ibrahim',
    providerId: 'prv-15',
    providerName: 'Omar Fawzy',
    claimedAt: ago(600),
    status: 'open',
    completedAt: ago(3900),
    warranty: { days: 60, endsAt: ago(3900 - 60 * 1440), terms: 'Gas refill and compressor relay. Covers leaks and cooling problems from the repaired parts.' },
    problem: 'The AC stopped cooling again after two days, and water is dripping from the indoor unit.',
    photos: [photo('wty-2-1'), photo('wty-2-2')],
    workPhotos: { before: [photo('rq-1036-b1')], after: [photo('rq-1036-a1')] },
    providerRefusal: { reason: 'The dripping is from a blocked drain pipe, which I did not touch. It is not part of my work.', at: ago(420) },
    providerRecord: { warnings: 2, warningLimit: 3, earlierRefusals: 1 },
    decision: null,
  },
  {
    kind: 'warranty',
    id: 'wty-1',
    requestId: 'r-1038',
    requestRef: '#1038',
    category: 'Plumbing',
    customerId: 'cus-9',
    customerName: 'Sherif Kamal',
    providerId: 'prv-12',
    providerName: 'Mona Khaled',
    claimedAt: ago(1100),
    status: 'refusalAccepted',
    completedAt: ago(1320),
    warranty: { days: 30, endsAt: ago(1320 - 30 * 1440), terms: 'New sink trap and hoses. Covers leaks from the replaced parts.' },
    problem: 'There is water under the sink again.',
    photos: [photo('wty-1-1')],
    workPhotos: { before: [photo('rq-1038-b1')], after: [photo('rq-1038-a1')] },
    providerRefusal: { reason: 'The photo shows the main water valve leaking, not the trap or hoses I replaced.', at: ago(1050) },
    providerRecord: { warnings: 1, warningLimit: 3, earlierRefusals: 0 },
    decision: { result: 'refusalAccepted', reason: 'The photo shows the leak at the wall valve, which was not part of the job. The customer can book a new request.', at: ago(980), by: 'Haneen' },
  },
]

// ---------- Activity log ----------

export const activity: ActivityEntry[] = []

// Every mock admin action calls this, like the real API would log it
export function logActivity(area: ActivityArea, action: ActivityAction, target: string, detail: string | null, link: ActivityEntry['link'], adminName = ADMIN_NAME) {
  activity.unshift({ id: `act-${Date.now()}-${Math.round(Math.random() * 1e6)}`, at: new Date().toISOString(), adminName, area, action, target, detail, link })
}

// Older entries so the page has history (and more than one page)
const seed: [number, string, ActivityArea, ActivityAction, string, string | null, ActivityEntry['link']][] = [
  [8000, 'Haneen', 'reports', 'reportDismissed', '#1038', 'Chat shows the customer offered cash; provider refused.', { name: 'reports', query: { tab: 'reports', id: 'rep-22' } }],
  [8050, 'Haneen', 'reports', 'findingRecorded', '#1038', 'Chat shows the customer offered cash; the provider refused.', { name: 'reports', query: { tab: 'reports', id: 'rep-22' } }],
  [9000, 'Omar Sabry', 'disputes', 'appealOverturned', 'Rana Wagdy · #1026', 'The customer answered "I\'m coming" on WhatsApp and the provider left before she arrived.', { name: 'disputes', query: { tab: 'closed', id: 'apl-1' } }],
  [980, 'Haneen', 'disputes', 'warrantyRefusalAccepted', 'Mona Khaled · #1038', 'The photo shows the leak at the wall valve, which was not part of the job.', { name: 'disputes', query: { tab: 'closed', id: 'wty-1' } }],
  [4900, 'Omar Sabry', 'fees', 'feeDecided', '#1036', 'Payment found in the app; case closed as paid.', { name: 'unpaidFees', query: { id: 'fee-6' } }],
  [4300, 'Haneen', 'applications', 'idVerified', 'Mariam Fathy', 'Clear photos, valid until 2029.', { name: 'applications', query: { id: 'app-74' } }],
  [4200, 'Haneen', 'applications', 'applicationChanges', 'Mariam Fathy', 'Please add photos of finished ceilings.', { name: 'applications', query: { id: 'app-74' } }],
  [3000, 'Haneen', 'requests', 'proofRecorded', '#1036', 'Photos and receipt match the agreed work.', { name: 'requestDetail', params: { id: 'r-1036' } }],
  [2700, 'Haneen', 'cancellations', 'chargeInvoiced', '#1029', '3 sockets and the breaker were installed; breaker price included.', { name: 'cancellations', query: { id: 'can-3' } }],
  [9000, 'Nadia Hegazy', 'customers', 'customerReinstated', 'Hala Fouad', 'Paid her balance at the office.', { name: 'customerDetail', params: { id: 'cus-14' } }],
  [12000, 'Omar Sabry', 'categories', 'categoryCreated', 'Pest control', null, { name: 'categories' }],
  [15000, 'Haneen', 'rules', 'rulesSaved', 'PRM-01', 'Launch values from the Platform Policies (section 14)', { name: 'rules' }],
  [15500, 'Haneen', 'agreements', 'agreementPublished', 'Provider contract v3', 'Several services per provider.', { name: 'rules' }],
  [16000, 'Nadia Hegazy', 'reviews', 'reviewRemoved', '#1011', 'Contained a phone number.', { name: 'reviews' }],
  [20000, 'Omar Sabry', 'providers', 'providerRemoved', 'Rania Mostafa', 'Work shown in portfolio was not her own.', { name: 'providerDetail', params: { id: 'prv-4' } }],
]
for (let i = 0; i < 18; i++) {
  seed.push([22000 + i * 900, i % 2 ? 'Omar Sabry' : 'Nadia Hegazy', 'requests', 'requestChecked', `#${990 - i}`, i % 3 ? null : 'Timeline and photos complete.', null])
}
for (const [minutes, adminName, area, action, target, detail, link] of seed.sort((a, b) => a[0] - b[0])) {
  activity.push({ id: `act-seed-${minutes}`, at: ago(minutes), adminName, area, action, target, detail, link })
}
