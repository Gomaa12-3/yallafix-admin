// Shapes of the data the admin app gets from the API.
// The Backend project should return exactly these fields.

export interface AdminUser {
  id: number
  name: string
  email: string
  role: 'admin'
  idleTimeoutMinutes: number // PRM-11: log out after this many minutes without activity
}

export interface LoginResponse {
  token: string
  user: AdminUser
}

export interface DashboardCounts {
  customers: number
  providers: number
  activeRequests: number
  stuckRequests: number
  completedToday: number
  openReports: number
  admins: number // with customers and providers: users by role (UC-A01)
  pendingApplications: number
  awaitingProof: number // completed requests without a proof-of-work record
}

// Quick search (Ctrl+K): a few matches of each kind, best first
export interface SearchResults {
  requests: { id: string; ref: string; category: string; customerName: string; providerName: string; status: RequestStatus }[]
  providers: { id: string; name: string; city: string; status: ProviderStatus }[]
  customers: { id: string; name: string; city: string; status: CustomerStatus }[]
}

// How many items wait for an admin in each section: the numbers in the menu
export interface NavCounts {
  applications: number // providers and new services to review
  requests: number // completed requests without a proof-of-work record
  reports: number // open reports and fault claims
  disputes: number // open appeals and warranty refusals
  reviews: number // flagged and new reviews
  unpaidFees: number // open cases
  cancellations: number // waiting for a charge
  payouts: number // failed payouts and refused refunds
}

export interface DashboardData {
  counts: DashboardCounts
  // Requests created per day for the last 7 days, oldest first, the last one is today (so far)
  last7Days: TrendPoint[]
  // Requests whose answer window (PRM-03) or deposit window (PRM-02) ends within the next hour, soonest first (UC-A16 A1)
  expiringSoon: ExpiringRequest[]
  // Money in since Saturday, worked out by the server (whole pounds). Commission = platform share of the final fees paid.
  moneyThisWeek: { deposits: number; finalFees: number; commission: number; weekStart: string }
  // Active providers and customers one warning away from suspension (PRM-06 / PRM-20), most warnings first
  nearLimit: NearLimitPerson[]
  generatedAt: string // ISO date
}

export type TrendPeriod = 'week' | 'month' | 'year'

// week: the last 7 days; month: the last 30 days; year: the last 12 months (date = first day of each month). Oldest first.
export interface TrendPoint {
  date: string // yyyy-mm-dd
  requests: number
}

export interface ExpiringRequest {
  id: string
  ref: string
  category: string
  providerName: string
  kind: 'answer' | 'deposit' // waiting for the provider to answer, or for the customer to pay the deposit
  deadlineAt: string
}

export interface NearLimitPerson {
  id: string
  role: 'provider' | 'customer'
  name: string
  warnings: number
  limit: number
}

// ---------- Applications (UC-A02 to UC-A07) and added services (UC-A28) ----------

export interface ServiceOffer {
  category: string
  priceFrom: number
  priceTo: number
  deposit: number // calculated by the server (UC-C28), only displayed here
}

export interface ProviderApplication {
  id: string
  providerName: string
  phone: string
  city: string
  areas: string[]
  submittedAt: string
  status: 'pendingReview' | 'changesRequested'
  idDocument: {
    type: 'nationalId' | 'passport'
    numberEnding: string // last 4 digits only
    nameMatches: boolean
    expiresOn: string
    photos: { src: string; label: string }[]
    verification: IdVerification | null // UC-A03, recorded before approval
  }
  portfolio: { src: string; caption: string }[]
  quality: { portfolioItems: number; minPortfolioItems: number; experienceYears: number }
  services: ServiceOffer[]
  agreement: { version: string; signedAt: string }
}

export interface AddedService extends ServiceOffer {
  id: string
  providerId: string
  providerName: string
  description: string
  portfolioItems: number
  minPortfolioItems: number
  submittedAt: string
}

export type ChangeItem = 'idDocument' | 'portfolio' | 'priceRange' | 'serviceAreas' | 'description'

export interface IdVerification {
  result: 'verified' | 'refused'
  note: string
  at: string
  by: string
}

// ---------- Providers (UC-A08 to UC-A10) ----------

export type ProviderStatus = 'active' | 'suspended' | 'removed'

export interface ProviderSummary {
  id: string
  name: string
  city: string
  categories: string[]
  status: ProviderStatus
  rating: number
  completedJobs: number
  warnings: number
  warningLimit: number // PRM-06, sent by the server
}

export interface ProviderDetail extends ProviderSummary {
  phone: string
  joinedAt: string
  responseRate: number // percent
  openRequests: number
  reportsCount: number
  services: ServiceOffer[]
  history: { at: string; text: string }[]
  missedVisits: number // times the system ended a job as "Provider didn't come" (OI-22)
  warningList: WarningRecord[] // newest first; warnings = their points (view user_warning_points)
  paused: boolean // the provider paused new requests
  daysOff: { from: string; to: string }[] // upcoming days off (UC-P33), dates only
  payouts: PayoutRow[] // latest settlements (UC-S07), newest first
  owes: ProviderOwed[] // open balances the provider owes, taken from the next payouts (BR-R49)
}

// ---------- Warnings (warnings + lookup warning_kinds with a weight, FR-34, FR-54) ----------

export type WarningKind =
  | 'providerCancelled' // cancelled before work started (UC-P25)
  | 'providerStoppedWork' // stopped a job In Progress: weight 2 (BR-R50)
  | 'providerNoShow' // didn't come (OI-22)
  | 'adminWarning' // given by an admin after a report (UC-A23)
  | 'customerCancellation' // cancellation charge (UC-C16)
  | 'customerUnpaidFee' // unpaid final fee covered (UC-A24)
  | 'customerNoShow' // not here (OI-21)

export interface WarningRecord {
  id: string
  at: string
  kind: WarningKind
  points: number // weight of the kind, set by the server
  requestId: string | null
  requestRef: string | null
  issuedBy: string | null // admin name, null = given by the system
  reason: string | null
}

// ---------- Money out (settlements, refunds) ----------

export type PayoutStatus = 'open' | 'sent' | 'failed'

export interface PayoutRow {
  id: string
  requestId: string
  requestRef: string
  at: string
  customerPayment: number
  commission: number
  deductions: number
  amount: number // what was or will be sent
  status: PayoutStatus
}

export interface ProviderOwed {
  id: string
  requestId: string
  requestRef: string
  kind: 'startDateCharge' // PRM-05
  amount: number
  recovered: number // already taken from payouts (settlement_deductions)
  since: string
}

// A payout the gateway refused (UC-S07 A2) or a refund it refused (UC-S06 A2)
export interface PayoutProblem {
  kind: 'payout'
  id: string
  providerId: string
  providerName: string
  requestId: string
  requestRef: string
  amount: number
  reason: 'accountClosed' | 'accountRefused' | 'other'
  failedAt: string
  attempts: number
  accountUpdatedAt: string | null // the provider changed the payout account after the failure; retry only then
  status: 'failed' | 'retrying' | 'sent'
}

export interface RefundProblem {
  kind: 'refund'
  id: string
  customerId: string
  customerName: string
  requestId: string
  requestRef: string
  amount: number
  reason: 'cardClosed' | 'gatewayRefused' | 'other'
  failedAt: string
  attempts: number
  status: 'refused' | 'retrying' | 'sent'
}

export type MoneyProblem = PayoutProblem | RefundProblem

// ---------- Requests (UC-A16 to UC-A18) ----------

export type RequestStatus = 'pending' | 'accepted' | 'traveling' | 'inProgress' | 'completed' | 'cancelled' | 'rejected' | 'expired'

export interface RequestSummary {
  id: string
  ref: string
  category: string
  customerName: string
  providerName: string
  status: RequestStatus
  createdAt: string
  deadlineAt: string | null // response window or deposit window end, if any
  needsProof: boolean
  reviewed: boolean
  flags: ('unpaidFee' | 'report' | 'materialsUnconfirmed')[]
  // Why a Rejected, Expired or Cancelled request ended (lookup request_end_reasons, keyed by status); null while it is open or Completed
  endReason: EndReason | null
}

// request_end_reasons: each code belongs to one ending status, so a reason always matches the status
export const END_REASONS = {
  rejected: ['notAvailable', 'outsideArea', 'notMyWork', 'declinedOther'], // UC-P14
  expired: ['noAnswer', 'depositNotPaid'], // UC-S01, UC-S02
  cancelled: [
    'customerBeforeTravel', 'customerTraveling', 'customerInProgress', // UC-C14
    'providerCancelled', 'providerStoppedWork', 'providerSuspended', 'providerRemoved', 'providerAtFault', // UC-P24, UC-A08, UC-A10, UC-A26
    'providerNoShow', 'customerNoShow', // OI-22, OI-21
  ],
} as const

export type EndReason = (typeof END_REASONS)[keyof typeof END_REASONS][number]

export interface RequestDetail extends RequestSummary {
  providerId: string
  area: string
  scheduledFor: string
  payments: { deposit: number; depositStatus: 'paid' | 'refunded' | 'waiting'; finalFee: number | null; commission: number | null; cancellationCharge: number | null }
  materials: { name: string; price: number; whatsappConfirmed: boolean }[]
  timeline: { at: string; text: string; by: string }[]
  chat: { from: 'customer' | 'provider' | 'system'; text: string; at: string }[]
  photos: { before: string[]; after: string[]; stop: string[] } // stop photos: the provider stopped In Progress (UC-P24)
  warrantyDays: number | null
  // partialPayment: only when the provider stopped In Progress (UC-A18 A4): what the provider is paid for the partial work
  proofOfWork: { result: 'verified' | 'discrepancy'; note: string; recordedAt: string; recordedBy: string; partialPayment: number | null } | null
  // Set by the server when the provider stopped In Progress: the most the admin may pay for the partial work
  stoppedWork: { maxPartialPayment: number } | null
  noShow: NoShowRecord | null
}

// What happened when a visit did not take place (OI-22 provider didn't come, OI-21 customer not here).
// Everything here is decided and counted by the server.
export interface NoShowRecord {
  kind: 'provider' | 'customer'
  visitStart: string
  visitEnd: string
  endedAt: string
  endedBy: 'system' | 'provider' // provider didn't come: ended by the system after PRM-22; customer not here: marked by the provider
  warning: { n: number; limit: number } // the warning given to the side at fault, after it was added
  charge: { amount: number; status: 'unpaid' | 'paid' | 'removed' | 'refunded' } // provider: start-date charge PRM-05; customer: travel compensation PRM-04
  depositCarriedOver: boolean // provider didn't come: the customer chooses another provider (UC-S03)
  appealId: string | null // customer not here: the customer's appeal, if any
}

// ---------- Reports (UC-A19, UC-A20, UC-A23) and fault claims (UC-A26) ----------

export type ReportStatus = 'underReview' | 'actionTaken' | 'dismissed'
export type ClaimStatus = 'open' | 'atFault' | 'notAtFault'
export type ReportAction = 'warning' | 'suspend' | 'remove' | 'removeReview'

export interface CaseBase {
  id: string
  requestId: string
  requestRef: string
  customerName: string
  providerName: string
  providerId: string
  createdAt: string
  description: string
  providerRecord: { warnings: number; warningLimit: number; earlierReports: number; status: ProviderStatus }
  resolution: { at: string; note: string; actions?: AppliedAction[] } | null
}

export interface AppliedAction {
  action: ReportAction
  reason: string // shown to the provider
}

// UC-A19: the finding is recorded before the outcome is chosen
export interface ReportFinding {
  result: 'breach' | 'noBreach'
  note: string
  at: string
  by: string
}

export interface CustomerReport extends CaseBase {
  kind: 'report'
  reason: string
  safety: boolean // safety-related reasons are highlighted and handled first
  photos: string[]
  status: ReportStatus
  hasReview: boolean
  finding: ReportFinding | null
}

export interface FaultClaim extends CaseBase {
  kind: 'faultClaim'
  status: ClaimStatus
}

// ---------- Unpaid final fees (UC-A24) ----------

export interface UnpaidFeeCase {
  id: string
  requestId: string
  requestRef: string
  category: string
  customerName: string
  providerName: string
  amount: number
  coverPercent: number // PRM-19 for this category
  coverAmount: number // calculated by the server
  providerNote: string
  reportedAt: string
  status: 'open' | 'covered' | 'rejected' | 'paid'
  payments: { deposit: 'paid' | 'refunded'; finalFee: 'unpaid' | 'paid' }
  customerWarnings: number
  customerWarningLimit: number // PRM-20
  resolution: { at: string; note: string } | null
  // Covered cases only (OI-20). The provider gets the normal share once: the platform pays the cover now,
  // the rest when the customer pays. All amounts come from the server.
  payout: { share: number; coverPaid: number; rest: number; restStatus: 'waitingForCustomer' | 'sent'; restSentAt: string | null } | null
  latePayment: { paidAt: string; amount: number } | null // the customer paid after the case was covered
}

// ---------- Disputes: customer not here appeals (OI-21) and warranty refusals (OI-16) ----------

export interface DisputeBase {
  id: string
  requestId: string
  requestRef: string
  category: string
  customerId: string
  customerName: string
  providerId: string
  providerName: string
  decision: { result: string; reason: string; at: string; by: string; repairBy?: string | null } | null
}

export interface NoShowAppeal extends DisputeBase {
  kind: 'noShow'
  appealedAt: string
  status: 'open' | 'upheld' | 'overturned' // upheld = charge and warning stay; overturned = both removed
  customerStatement: string
  evidence: {
    visitStart: string
    visitEnd: string
    arrivedAt: string
    location: { check: 'inRange' | 'outOfRange' | 'notShared'; distanceM: number | null; limitM: number } // 300 m
    whatsapp: { sentAt: string; answer: 'coming' | 'notHome' | null; answeredAt: string | null }
    calls: { at: string; answered: boolean }[]
    waitedMinutes: number
    requiredWaitMinutes: number // PRM-23 in force for this request (number to confirm)
    markedAt: string
    doorPhoto: string | null
    providerNote: string | null
  }
  charge: { amount: number; status: 'unpaid' | 'paid' } // PRM-04
  customerWarnings: number // includes the no-show warning
  customerWarningLimit: number
}

export interface WarrantyClaim extends DisputeBase {
  kind: 'warranty'
  claimedAt: string
  status: 'open' | 'repairOrdered' | 'refusalAccepted'
  completedAt: string
  warranty: { days: number; endsAt: string; terms: string }
  problem: string
  photos: string[] // from the customer, now
  workPhotos: { before: string[]; after: string[] } // from the original job
  providerRefusal: { reason: string; at: string }
  providerRecord: { warnings: number; warningLimit: number; earlierRefusals: number }
}

export type Dispute = NoShowAppeal | WarrantyClaim

// ---------- Categories (UC-A11 to UC-A13) ----------

export interface Category {
  id: string
  nameEn: string
  nameAr: string
  description: string
  icon: string
  coverPercent: number // PRM-19
  sortOrder: number // order on the landing page and in category lists (service_categories.sort_order)
  providers: number
  openRequests: number
}

export type CategoryInput = Pick<Category, 'nameEn' | 'nameAr' | 'description' | 'icon' | 'coverPercent'>

// ---------- Reviews (UC-A14, UC-A15) ----------

export interface Review {
  id: string
  requestRef: string
  customerName: string
  providerName: string
  rating: number
  text: string
  createdAt: string
  status: 'new' | 'flagged' | 'kept' | 'removed'
  flagReason: string | null
  removedReason: string | null
}

// ---------- Analytics (UC-A21) ----------

export interface AnalyticsData {
  totals: { requests: number; completed: number; cancelled: number; depositsEgp: number; feesEgp: number }
  daily: { date: string; requests: number; completed: number }[]
  cancellationsByParty: { customer: number; provider: number; system: number }
  rejectionsByReason: { reason: 'busy' | 'outsideArea' | 'priceTooLow' | 'other'; count: number }[]
  proofOfWork: { verified: number; discrepancy: number; notRecorded: number }
  moneyByWeek: { weekStart: string; deposits: number; fees: number }[]
  // Providers with at least 5 requests in the period, lowest answer rate first (at most 10).
  // "Answered" = accepted or rejected before the response window (PRM-03) ran out.
  providerResponse: ProviderResponseRow[]
}

export interface ProviderResponseRow {
  providerId: string
  name: string
  received: number
  answered: number
  expired: number // no answer before the window ran out
  answerRate: number // whole percent, counted by the server
  avgAnswerMinutes: number | null // null when nothing was answered
}

// A preset number of days ending today, or a custom range of whole days (yyyy-mm-dd, both included)
export type AnalyticsPeriod = { days: 7 | 30 | 90 } | { from: string; to: string }

// ---------- Business rules (UC-A22) and agreements (UC-A25) ----------

export type RuleUnit = 'percent' | 'minutes' | 'hours' | 'days' | 'egp' | 'count' | 'photos' | 'mb' | 'characters' | 'rating'
export type RuleGroup = 'payments' | 'timing' | 'discipline' | 'quality' | 'security' | 'uploads'

export interface RuleField {
  key: string
  value: number
  unit: RuleUnit
  min: number
  max: number
  step?: number
}

export interface BusinessRule {
  code: string // PRM-01 ...
  group: RuleGroup
  fields: RuleField[]
  readOnly: boolean
  version: number // sent back when saving, so a second admin's save is refused (409 "stale")
  proposed: boolean // new parameter whose number and value the team still has to confirm
  effectiveFrom: string
  setBy: string
  usedIn: string[]
}

export interface RuleVersion {
  version: number
  values: { key: string; value: number; unit: RuleUnit }[]
  effectiveFrom: string
  setBy: string
  reason: string
}

export interface RuleChange {
  code: string
  key: string
  value: number
}

export interface AgreementVersion {
  id: string
  kind: 'customer' | 'provider'
  version: string
  effectiveFrom: string
  publishedAt: string
  summary: string
  text: string | null // full agreement text (or a file link below)
  fileUrl: string | null
  publishedBy: string
  signed: number
  totalUsers: number
}

// ---------- In-progress cancellation charges (UC-A27) ----------

export type CancellationChargeStatus = 'awaitingAdmin' | 'invoiced' | 'paid' | 'unpaid'

export interface InProgressCancellation {
  id: string
  requestId: string
  requestRef: string
  category: string
  customerId: string
  customerName: string
  providerId: string
  providerName: string
  cancelledAt: string
  customerReason: string // from the customer's cancellation form
  providerStatement: string | null // what the provider says about the work done
  workStartedAt: string
  beforePhotos: string[]
  materialsUsed: { name: string; price: number; whatsappConfirmed: boolean }[]
  priceRange: { from: number; to: number } // the service's published range, for reference only
  depositKept: number // kept, shown separately, never deducted (BR-R13)
  customerWarnings: number
  customerWarningLimit: number // PRM-20
  status: CancellationChargeStatus
  charge: { amount: number; note: string; invoicedAt: string; by: string } | null
}

// ---------- Customers (OI-19: reinstate a suspended customer) ----------

export type CustomerStatus = 'active' | 'suspended'

export interface CustomerSummary {
  id: string
  name: string
  city: string
  status: CustomerStatus
  warnings: number
  warningLimit: number // PRM-20
  outstandingBalance: number
  requestsCount: number
}

export interface CustomerDetail extends CustomerSummary {
  phone: string
  joinedAt: string
  openRequests: number
  balances: { id: string; requestId: string; requestRef: string; kind: 'unpaidFee' | 'cancellationCharge'; amount: number; since: string }[]
  warningList: WarningRecord[] // newest first
  recentRequests: { id: string; ref: string; category: string; status: RequestStatus; createdAt: string }[]
  history: { at: string; text: string }[]
}

// ---------- Activity log (every admin action is logged with who, when and why: BR-R29, POL-NEU-04) ----------

export type ActivityArea = 'applications' | 'providers' | 'customers' | 'requests' | 'reports' | 'fees' | 'cancellations' | 'categories' | 'reviews' | 'rules' | 'agreements' | 'disputes' | 'payouts'

export type ActivityAction =
  | 'applicationApproved'
  | 'applicationRejected'
  | 'applicationChanges'
  | 'idVerified'
  | 'idRefused'
  | 'serviceApproved'
  | 'serviceRejected'
  | 'serviceChanges'
  | 'providerSuspended'
  | 'providerReinstated'
  | 'providerRemoved'
  | 'customerReinstated'
  | 'proofRecorded'
  | 'requestChecked'
  | 'findingRecorded'
  | 'reportDismissed'
  | 'reportActionTaken'
  | 'claimDecided'
  | 'feeDecided'
  | 'chargeInvoiced'
  | 'categoryCreated'
  | 'categoryUpdated'
  | 'categoryDeleted'
  | 'categoriesReordered'
  | 'payoutRetried'
  | 'refundRetried'
  | 'reviewKept'
  | 'reviewRemoved'
  | 'rulesSaved'
  | 'agreementPublished'
  | 'appealUpheld'
  | 'appealOverturned'
  | 'warrantyRepairOrdered'
  | 'warrantyRefusalAccepted'

export interface ActivityEntry {
  id: string
  at: string
  adminName: string
  area: ActivityArea
  action: ActivityAction
  target: string // who or what it was about, e.g. "Ahmed Samir" or "#1038"
  detail: string | null // the reason or note the admin wrote
  link: { name: string; params?: Record<string, string>; query?: Record<string, string> } | null
}

export interface ActivityPage {
  items: ActivityEntry[]
  nextCursor: string | null // null = no more pages
}

export interface ActivityFilters {
  area: ActivityArea | ''
  admin: string // '' = all admins
  search: string
  from: string // yyyy-mm-dd, '' = no start (Cairo days, both included)
  to: string // yyyy-mm-dd, '' = no end
}
