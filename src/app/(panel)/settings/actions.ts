'use server';

import { revalidatePath } from 'next/cache';
import { send } from '@/lib/api';
import type { ActionState, CoinPackage, Gift, Settings } from '@/lib/types';

// API field names in error messages -> the labels on the form.
const LABELS: Record<string, string> = {
  voiceCoinsPerMinute: 'Voice call price',
  videoCoinsPerMinute: 'Video call price',
  hostSharePercent: 'Host share',
  vipName: 'VIP name',
  vipPriceInr: 'VIP price',
  vipValidityDays: 'VIP days',
  vipBenefits: 'VIP benefits',
  roomEntryFeeCoins: 'Room entry fee',
  roomListenerLimit: 'Listener limit',
  roomVipSeats: 'VIP-only seats',
  termsUrl: 'Terms & Conditions link',
  privacyUrl: 'Privacy Policy link',
  guidelinesUrl: 'Community guidelines link',
  supportEmail: 'Support email',
  priceInr: 'Price',
  priceCoins: 'Price',
  sortOrder: 'Order',
  coins: 'Coins',
  name: 'Name',
  icon: 'Icon',
};
const friendly = (message: string) => message.replace(/\b[a-zA-Z]+\b/g, (w) => LABELS[w] ?? w);

const SECTIONS = {
  calls: ['voiceCoinsPerMinute', 'videoCoinsPerMinute', 'hostSharePercent'],
  vip: ['vipName', 'vipPriceInr', 'vipValidityDays', 'vipBenefits'],
  rooms: ['roomEntryFeeCoins', 'roomListenerLimit', 'roomVipSeats'],
  links: ['termsUrl', 'privacyUrl', 'guidelinesUrl', 'supportEmail'],
} as const;
export type SettingsSection = keyof typeof SECTIONS;

const TEXT = new Set(['vipName']);
// Empty means "not set" (null): no fee, no limit, no link.
const EMPTY_IS_NULL = new Set(['roomEntryFeeCoins', 'roomListenerLimit']);
const LINKS = new Set(['termsUrl', 'privacyUrl', 'guidelinesUrl', 'supportEmail']);

// A whole number from the form, or the text as typed so the API explains what is wrong.
function whole(form: FormData, key: string): number | string {
  const v = String(form.get(key) ?? '').trim();
  return /^\d{1,9}$/.test(v) ? Number(v) : v;
}

export async function saveSettings(section: SettingsSection, _prev: ActionState, form: FormData): Promise<ActionState> {
  const keys = SECTIONS[section];
  if (!keys) return { error: 'Unknown section.' };
  const body: Record<string, unknown> = {};
  const fields: Record<string, string> = {};
  for (const k of keys) {
    const raw = String(form.get(k) ?? '');
    fields[k] = raw;
    if (k === 'vipBenefits') {
      body[k] = raw
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (EMPTY_IS_NULL.has(k)) {
      body[k] = raw.trim() === '' ? null : whole(form, k);
    } else if (k === 'roomVipSeats') {
      body[k] = raw.trim() === '' ? 0 : whole(form, k);
    } else if (LINKS.has(k)) {
      body[k] = raw.trim() === '' ? null : raw.trim();
    } else {
      body[k] = TEXT.has(k) ? raw.trim() : whole(form, k);
    }
  }
  const r = await send<{ settings: Settings }>('PATCH', '/settings', body);
  if (!r.ok) return { error: friendly(r.message), fields };
  revalidatePath('/settings');
  return { ok: 'Saved. New calls, rooms and orders use it from now on.' };
}

function catalogBody(kind: 'package' | 'gift', form: FormData) {
  const flags = { isActive: form.get('isActive') === 'on', sortOrder: whole(form, 'sortOrder') };
  if (kind === 'package') {
    return { coins: whole(form, 'coins'), priceInr: whole(form, 'priceInr'), isPopular: form.get('isPopular') === 'on', ...flags };
  }
  return { name: String(form.get('name') ?? '').trim(), icon: String(form.get('icon') ?? '').trim(), priceCoins: whole(form, 'priceCoins'), ...flags };
}

const formFields = (form: FormData) =>
  Object.fromEntries([...form.entries()].filter(([k]) => !k.startsWith('$')).map(([k, v]) => [k, String(v)]));

const CATALOG_ID = { package: /^pkg_[1-9]\d{0,14}$/, gift: /^gft_[1-9]\d{0,14}$/ };
const PATH = { package: '/coin-packages', gift: '/gifts' };

// id null: add a new one.
export async function saveCatalogItem(kind: 'package' | 'gift', id: string | null, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!(kind in PATH) || (id !== null && !CATALOG_ID[kind].test(id))) return { error: 'Unknown item.' };
  const r = id
    ? await send<{ package?: CoinPackage; gift?: Gift }>('PATCH', `${PATH[kind]}/${id}`, catalogBody(kind, form))
    : await send<{ package?: CoinPackage; gift?: Gift }>('POST', PATH[kind], catalogBody(kind, form));
  if (!r.ok) return { error: friendly(r.message), fields: formFields(form) };
  revalidatePath('/settings');
  return { ok: id ? 'Saved.' : 'Added.' };
}
