import { fmtPhone } from '@/lib/format';
import type { AdminUser, Broadcast, BroadcastAudience } from '@/lib/types';

export const BROADCAST_ID = /^bc_[1-9]\d{0,14}$/;
export const USER_ID = /^usr_[1-9]\d{0,14}$/;
export const TITLE_MAX = 100;
export const MESSAGE_MAX = 500;
export const MAX_CHOSEN = 100;

export const AUDIENCES: Record<BroadcastAudience, string> = {
  chosen: 'Chosen people',
  hosts: 'All hosts',
  users: 'All users',
  everyone: 'Everyone',
};

// "2 chosen people", "All hosts (85)".
export function audienceText(n: Pick<Broadcast, 'audience' | 'recipients'>) {
  if (n.audience === 'chosen') return `${n.recipients} chosen ${n.recipients === 1 ? 'person' : 'people'}`;
  return `${AUDIENCES[n.audience]} (${n.recipients})`;
}

// A person the admin picked, as the form shows them.
export interface Person {
  id: string;
  name: string;
  phone: string;
  avatarUrl: string;
  isHost: boolean;
  status: 'active' | 'suspended' | 'blocked';
}

// Deleted accounts cannot get a notification.
export function toPerson(u: AdminUser): Person | null {
  if (u.status === 'deleted') return null;
  return {
    id: u.id,
    name: u.displayName,
    phone: fmtPhone(u),
    avatarUrl: u.avatarUrl,
    isHost: u.hostVerification === 'approved',
    status: u.status,
  };
}
