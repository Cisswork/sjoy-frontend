import type { SupportCategory } from '@/lib/types';

export const CATEGORIES: Record<SupportCategory, string> = {
  account: 'Account',
  payment: 'Payment & coins',
  calls: 'Calls',
  host: 'Host & payouts',
  safety: 'Safety',
  other: 'Other',
};

export const TICKET_ID = /^tkt_[1-9]\d{0,14}$/;
