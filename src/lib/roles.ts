import type { Role } from './types';

// What each admin role may do, in words. The backend's permissions decide; keep this in step.
export const ROLE_INFO: Record<Role, { label: string; text: string }> = {
  super_admin: { label: 'Super Admin', text: 'Everything, including prices, admins and the audit log.' },
  finance: { label: 'Finance', text: 'Payouts (with bank / UPI details) and payments. Sees prices, cannot change them.' },
  moderator: { label: 'Moderator', text: 'Suspends and blocks users, reviews host KYC and ID documents.' },
  support: { label: 'Support', text: 'Looks up users, hosts, payouts and payments. Cannot change anything.' },
};

export const ROLES = Object.keys(ROLE_INFO) as Role[];
