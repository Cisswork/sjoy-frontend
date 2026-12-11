// Shapes returned by sjoy-backend /v1/admin (see the backend's Swagger, tags "Admin: ...").

export type Role = 'super_admin' | 'finance' | 'moderator' | 'support';
export type Permission =
  | 'dashboard.view'
  | 'users.view'
  | 'users.status'
  | 'hosts.view'
  | 'hosts.review'
  | 'kyc.documents'
  | 'audit.view';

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

export type UserStatus = 'active' | 'suspended' | 'blocked';
export type HostVerification = 'none' | 'pending' | 'approved' | 'rejected';
export type Availability = 'online' | 'offline' | 'busy';

export interface AdminUser {
  id: string;
  displayName: string;
  avatarUrl: string;
  countryIso: string;
  dialCode: string;
  phone: string;
  status: UserStatus;
  isVip: boolean;
  vipExpiresAt: string | null;
  hostVerification: HostVerification;
  availability: Availability;
  coinBalance: number;
  earningsBalance: number;
  createdAt: string;
}

export interface AdminUserDetail extends AdminUser {
  bio: string;
  ageConfirmed: boolean;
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

export interface ReportItem {
  id: string;
  reporter: UserRef;
  targetType: 'user' | 'call' | 'room';
  targetId: string;
  target: UserRef | null;
  contextType: 'chat' | 'call' | 'room';
  contextId: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'closed';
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

export interface AuditEntry {
  id: string;
  action: string;
  admin: AdminRef | null;
  targetType: 'user' | 'admin' | 'verification' | null;
  targetId: string | null;
  details: Record<string, unknown> | null;
  ip: string;
  createdAt: string;
}

// What a server action hands back to its form.
export interface ActionState {
  error?: string;
  ok?: string;
  // What was typed, so the form shows it again after React resets it on an error.
  fields?: Record<string, string>;
}
