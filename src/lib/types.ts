// Shapes returned by sjoy-backend /v1/admin (see the backend's Swagger, tags "Admin: ...").

export type Role = 'super_admin' | 'finance' | 'moderator' | 'support';
export type Permission =
  | 'dashboard.view'
  | 'users.view'
  | 'users.status'
  | 'hosts.view'
  | 'hosts.review'
  | 'kyc.documents'
  | 'audit.view'
  | 'payouts.view'
  | 'payouts.manage'
  | 'payments.view'
  | 'settings.view'
  | 'settings.edit'
  | 'admins.manage'
  | 'reports.view'
  | 'reports.review'
  | 'live.view'
  | 'live.end'
  | 'coins.adjust'
  | 'vip.manage'
  | 'rooms.entry'
  | 'legal.view'
  | 'legal.edit'
  | 'support.view'
  | 'support.reply'
  | 'notifications.send';

export interface Admin {
  id: string;
  email: string;
  name: string;
  role: Role;
  roleLabel: string;
  status: 'active' | 'disabled';
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Me {
  admin: Admin;
  permissions: Permission[];
  session: { expiresAt: string; idleMinutes: number };
}

export interface LoginResult {
  token: string;
  expiresAt: string;
  admin: Admin;
  permissions: Permission[];
}

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// Statuses an admin can set. 'deleted' is set only by the owner (Delete account in the app).
export type SettableStatus = 'active' | 'suspended' | 'blocked';
export type UserStatus = SettableStatus | 'deleted';
export type HostVerification = 'none' | 'pending' | 'approved' | 'rejected';
export type Availability = 'online' | 'offline' | 'busy';

export interface AdminUser {
  id: string;
  displayName: string;
  avatarUrl: string;
  countryIso: string;
  dialCode: string;
  // null for a deleted account once its number was removed (180 days after the deletion).
  phone: string | null;
  status: UserStatus;
  // When the owner deleted the account; phone is then the number it had.
  deletedAt: string | null;
  // When what was kept for 180 days after the deletion (number, chats, KYC files, payout details) was erased.
  erasedAt: string | null;
  isVip: boolean;
  vipExpiresAt: string | null;
  hostVerification: HostVerification;
  availability: Availability;
  coinBalance: number;
  earningsBalance: number;
  createdAt: string;
}

export type Gender = 'female' | 'male' | 'other';

export interface AdminUserDetail extends AdminUser {
  bio: string;
  gender: Gender | null;
  ageConfirmed: boolean;
  ageConfirmedAt: string | null;
  // Terms & Conditions and Host Agreement versions this account accepted (null = never).
  termsVersion: number | null;
  termsAcceptedAt: string | null;
  hostAgreementVersion: number | null;
  hostAgreementAcceptedAt: string | null;
  hostOnlinePref: boolean;
  updatedAt: string;
}

export interface AdminRef {
  id: string;
  name: string;
  email: string;
}

export interface StatusChange {
  status: UserStatus | null;
  reason: string | null;
  admin: AdminRef | null;
  at: string;
}

export interface UserView {
  user: AdminUserDetail;
  stats: {
    coinsPurchased: number;
    coinsSpent: number;
    amountPaidInr: number;
    callsMade: number;
    callsReceived: number;
    reportsAgainst: number;
    reportsFiled: number;
  };
  lastStatusChange: StatusChange | null;
}

export interface UserRef {
  id: string;
  displayName: string;
}

export interface LedgerItem {
  id: string;
  type: string;
  direction: 'credit' | 'debit';
  coins: number;
  title: string;
  status: 'pending' | 'success' | 'failed';
  refType: string;
  refId: string;
  // Coins added or removed by an admin: why and who (wallet ledger only).
  adjustment: { reason: string; admin: { id: string; name: string } | null } | null;
  createdAt: string;
}

export interface CallItem {
  id: string;
  type: 'voice' | 'video';
  source: 'direct' | 'match';
  status: 'ringing' | 'active' | 'ended' | 'rejected' | 'cancelled' | 'missed';
  endReason: string | null;
  role: 'caller' | 'callee';
  peer: UserRef;
  ratePerMinute: number;
  hostSharePercent: number;
  minutesCharged: number;
  coinsCharged: number;
  hostEarned: number;
  platformEarned: number;
  durationSeconds: number;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
}

export interface OrderItem {
  id: string;
  purpose: 'coins' | 'vip';
  packageId: string | null;
  amountInr: number;
  coins: number | null;
  vipDays: number | null;
  status: 'pending' | 'paid' | 'failed';
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  createdAt: string;
  paidAt: string | null;
}

export type ReportOutcome = 'dismissed' | 'warned' | 'suspended' | 'blocked';

export interface ReportItem {
  id: string;
  reporter: UserRef;
  // app: "Report a problem" from the app's Settings (no person; targetId and contextId are null).
  targetType: 'user' | 'call' | 'room' | 'app';
  targetId: string | null;
  target: UserRef | null;
  // Who it is about: the user, the other side of the call, or the room host.
  subject: UserRef | null;
  contextType: 'chat' | 'call' | 'room' | 'settings';
  contextId: string | null;
  reason: string;
  details: string;
  status: 'open' | 'closed';
  outcome: ReportOutcome | null;
  adminNote: string | null;
  reviewedBy: AdminRef | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ReportQueueItem extends ReportItem {
  subjectStatus: UserStatus | null;
  subjectOpenReports: number;
}

export interface ChatEvidenceMessage {
  id: string;
  senderId: string;
  type: 'text' | 'voice';
  text: string | null;
  voiceUrl: string | null;
  durationSeconds: number | null;
  createdAt: string;
}

export interface CallSummary {
  id: string;
  type: 'voice' | 'video';
  source: 'direct' | 'match';
  status: CallItem['status'];
  endReason: string | null;
  caller: UserRef;
  callee: UserRef;
  ratePerMinute: number;
  minutesCharged: number;
  coinsCharged: number;
  hostEarned: number;
  durationSeconds: number;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
}

export interface RoomSummary {
  id: string;
  name: string;
  status: 'live' | 'ended';
  isPaid: boolean;
  host: UserRef;
  listenerCount: number;
  durationSeconds: number;
  createdAt: string;
  endedAt: string | null;
}

export interface ReportView {
  report: ReportItem;
  reporter: AdminUser;
  subject: AdminUser | null;
  subjectStats: { reportsTotal: number; reportsOpen: number } | null;
  lastStatusChange: StatusChange | null;
  context: {
    type: 'chat' | 'call' | 'room' | 'settings';
    id: string | null;
    messages: ChatEvidenceMessage[] | null;
    hasOlder: boolean;
    call: CallSummary | null;
    room: RoomSummary | null;
    note: string | null;
  };
  otherReports: ReportItem[];
}

export interface LiveNow {
  calls: CallSummary[];
  rooms: (RoomSummary & { giftCoins: number })[];
  matchSearching: number;
  // null: no fee set, so a room cannot be made paid.
  roomEntryFeeCoins: number | null;
  at: string;
}

export interface CoinAdjustment {
  id: number;
  direction: 'credit' | 'debit';
  kind: 'refund' | 'correction';
  coins: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export interface ApplicationSummary {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  fullName: string;
  age: number;
  rejectReason: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

export interface KycDocument {
  kind: 'identity' | 'age-proof';
  label: string;
  fileType: 'image' | 'pdf';
}

export interface Application extends ApplicationSummary {
  gender: Gender | null;
  // Host Agreement accepted with this application (null for applications from before it existed).
  agreementVersion: number | null;
  agreementAcceptedAt: string | null;
  documents: KycDocument[] | null;
}

export interface HostQueueItem extends AdminUser {
  application: ApplicationSummary;
}

export interface HostDetail {
  user: AdminUserDetail;
  application: Application;
  history: Application[];
  stats: {
    earningsBalance: number;
    totalEarned: number;
    earnedThisMonth: number;
    callsAnswered: number;
    minutesBilled: number;
    roomsHosted: number;
    giftsReceived: number;
    payoutsPaid: number;
    payoutsPending: number;
  };
}

export interface DayFigures {
  newUsers: number;
  revenueInr: number;
  paidOrders: number;
  coinsPurchased: number;
  coinsSpent: number;
  hostEarnings: number;
  platformCoins: number;
  calls: number;
  callsConnected: number;
  callMinutes: number;
}

export interface DaySummary extends DayFigures {
  date: string;
}

export interface Dashboard {
  generatedAt: string;
  days: number;
  utcOffsetMinutes: number;
  totals: { users: number; hosts: number; vipActive: number; suspended: number; blocked: number };
  live: {
    hostsOnline: number;
    hostsBusy: number;
    activeCalls: number;
    ringingCalls: number;
    liveRooms: number;
    roomListeners: number;
    matchSearching: number;
  };
  pending: { kyc: number; payouts: number; payoutCoins: number; reports: number };
  today: DaySummary;
  period: DayFigures;
  series: DaySummary[];
}

export type PayoutStatus = 'pending' | 'paid' | 'rejected';

export interface Payout {
  id: string;
  coins: number;
  method: 'upi' | 'bank';
  status: PayoutStatus;
  rejectReason: string | null;
  reference: string | null;
  paidAmountInr: number | null;
  processedBy: AdminRef | null;
  createdAt: string;
  processedAt: string | null;
}

export interface PayoutItem extends Payout {
  host: AdminUser;
}

export type PayoutDetails = { vpa: string } | { accountName: string; accountNumber: string; ifsc: string };

export interface PayoutView {
  payout: Payout;
  host: AdminUser;
  details: PayoutDetails | null;
  detailsHidden: boolean;
  // Erased 180 days after the host deleted the account.
  detailsErased: boolean;
  history: Payout[];
}

export interface PaymentItem extends OrderItem {
  user: { id: string; displayName: string; avatarUrl: string; dialCode: string; phone: string | null };
}

export interface Settings {
  voiceCoinsPerMinute: number;
  videoCoinsPerMinute: number;
  hostSharePercent: number;
  vipName: string;
  vipPriceInr: number;
  vipValidityDays: number;
  vipBenefits: string[];
  roomEntryFeeCoins: number | null;
  // null: no limit. The last roomVipSeats seats are only for VIP members.
  roomListenerLimit: number | null;
  roomVipSeats: number;
  supportEmail: string | null;
}

export interface CoinPackage {
  id: string;
  coins: number;
  priceInr: number;
  isPopular: boolean;
  isActive: boolean;
  sortOrder: number;
  sold: number;
  createdAt: string;
}

export interface Gift {
  id: string;
  name: string;
  icon: string;
  priceCoins: number;
  isActive: boolean;
  sortOrder: number;
  sent: number;
  createdAt: string;
}

export interface AdminAccount extends Admin {
  lockedUntil: string | null;
}

export interface AuditEntry {
  id: string;
  action: string;
  admin: AdminRef | null;
  targetType: 'user' | 'admin' | 'verification' | 'payout' | 'package' | 'gift' | 'report' | 'call' | 'room' | 'ticket' | 'page' | 'broadcast' | null;
  targetId: string | null;
  details: Record<string, unknown> | null;
  ip: string;
  createdAt: string;
}

// Legal pages the app opens in a WebView. Terms and Host Agreement are accepted by users / hosts.
export type LegalSlug = 'terms' | 'privacy' | 'guidelines' | 'host-agreement' | 'delete-account';

export interface LegalPage {
  slug: LegalSlug;
  title: string;
  url: string;
  version: number;
  updatedAt: string;
  acceptance: boolean;
}

export interface LegalPageDetail extends LegalPage {
  content: string;
  html: string;
  document: string;
  updatedBy: { id: string; name: string } | null;
}

// Help & Support tickets.
export type SupportCategory = 'account' | 'payment' | 'calls' | 'host' | 'safety' | 'other';

export interface Ticket {
  id: string;
  subject: string;
  category: SupportCategory;
  status: 'open' | 'closed';
  lastMessage: { sender: 'user' | 'admin'; text: string; createdAt: string } | null;
  unreadCount: number;
  createdAt: string;
  lastMessageAt: string;
  closedAt: string | null;
  closedBy: 'user' | 'admin' | null;
  user: { id: string; displayName: string; status: UserStatus | null; isHost: boolean };
  waitingForReply: boolean;
  closedByAdmin: { id: string; name: string } | null;
}

export interface TicketMessage {
  id: string;
  sender: 'user' | 'admin';
  senderName: string | null;
  text: string;
  createdAt: string;
  admin: { id: string; name: string } | null;
}

export interface TicketView {
  ticket: Ticket;
  user: AdminUser | null;
  messages: TicketMessage[];
  hasOlder: boolean;
}

// The answer to a reply: whether the user's phone got the push, and if not, why.
export interface TicketReply extends TicketView {
  push: { status: 'sent' | 'no_device' | 'push_off' | 'not_configured' | 'failed' | 'pending'; devices: number };
}

// A notification an admin sent from the panel (subject and message).
export type BroadcastAudience = 'chosen' | 'hosts' | 'users' | 'everyone';

export interface Broadcast {
  id: string;
  audience: BroadcastAudience;
  title: string;
  message: string;
  // A group is sent in the background: 'sending' until every account has it.
  status: 'sending' | 'sent';
  recipients: number;
  // Accounts that have it in their notification list so far.
  done: number;
  // Accounts, not phones.
  push: { sent: number; off: number; noPhone: number; failed: number };
  admin: AdminRef | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface BroadcastView {
  notification: Broadcast;
  // The chosen accounts; [] for a group.
  users: AdminUser[];
}

export interface AudienceCounts {
  everyone: number;
  hosts: number;
  users: number;
  // false: the server has no Firebase key, so nobody gets a push (only the list row).
  pushReady: boolean;
}

// What a server action hands back to its form.
export interface ActionState {
  error?: string;
  ok?: string;
  // Done, but something to know: shown in amber instead of the green `ok`.
  warning?: string;
  // What was typed, so the form shows it again after React resets it on an error.
  fields?: Record<string, string>;
  // A new admin password, shown once.
  secret?: string;
}
