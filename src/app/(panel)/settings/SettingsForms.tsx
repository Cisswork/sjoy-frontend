'use client';

import { useActionState, useEffect, useId, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { FormError, FormSuccess, Modal, SubmitButton } from '@/components/forms';
import { fmtNumber } from '@/lib/format';
import type { ActionState, CoinPackage, Gift, Settings } from '@/lib/types';
import { saveCatalogItem, saveSettings, type SettingsSection } from './actions';

// Host credit = round(coins * share / 100), the same as the backend.
const hostPart = (coins: number, share: number) => Math.round((coins * share) / 100);
const asInt = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : NaN);

function NumberField({
  id,
  label,
  suffix,
  value,
  onChange,
  min = 1,
  max,
  disabled,
  required = true,
  hint,
}: {
  id: string;
  label: string;
  suffix?: string;
  value: string;
  onChange: (v: string) => void;
  min?: number;
  max: number;
  disabled: boolean;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          required={required}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`input tabular-nums ${suffix ? 'pr-24' : ''}`}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        {suffix && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-gray-500">{suffix}</span>}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-gray-500">
          {hint}
        </p>
      )}
    </div>
  );
}

function SectionForm({
  section,
  readOnly,
  children,
}: {
  section: SettingsSection;
  readOnly: boolean;
  children: React.ReactNode;
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveSettings.bind(null, section), {});
  return (
    <form action={action} className="space-y-4">
      {children}
      {state.error && <FormError>{state.error}</FormError>}
      {state.ok && <FormSuccess>{state.ok}</FormSuccess>}
      {!readOnly && (
        <div className="flex justify-end">
          <SubmitButton pendingText="Saving…">Save</SubmitButton>
        </div>
      )}
    </form>
  );
}

export function CallsForm({ settings, readOnly }: { settings: Settings; readOnly: boolean }) {
  const [voice, setVoice] = useState(String(settings.voiceCoinsPerMinute));
  const [video, setVideo] = useState(String(settings.videoCoinsPerMinute));
  const [share, setShare] = useState(String(settings.hostSharePercent));
  const s = asInt(share);
  const preview = [
    ['Voice', asInt(voice)],
    ['Video', asInt(video)],
  ] as const;
  return (
    <SectionForm section="calls" readOnly={readOnly}>
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField id="voiceCoinsPerMinute" label="Voice call price" suffix="coins / min" value={voice} onChange={setVoice} max={10000} disabled={readOnly} />
        <NumberField id="videoCoinsPerMinute" label="Video call price" suffix="coins / min" value={video} onChange={setVideo} max={10000} disabled={readOnly} />
        <NumberField id="hostSharePercent" label="Host share" suffix="%" value={share} onChange={setShare} min={0} max={100} disabled={readOnly} />
      </div>
      {Number.isInteger(s) && s <= 100 && (
        <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-700 ring-1 ring-gray-200 ring-inset" aria-live="polite">
          {preview
            .filter(([, c]) => Number.isInteger(c) && c > 0)
            .map(([k, c]) => `${k}: host gets ${fmtNumber(hostPart(c, s))} of ${fmtNumber(c)} coins a minute, SJoy keeps ${fmtNumber(c - hostPart(c, s))}.`)
            .join(' ')}{' '}
          The host share also applies to room entry fees and gifts.
        </p>
      )}
    </SectionForm>
  );
}

export function VipForm({ settings, readOnly }: { settings: Settings; readOnly: boolean }) {
  const [price, setPrice] = useState(String(settings.vipPriceInr));
  const [days, setDays] = useState(String(settings.vipValidityDays));
  // Controlled, so what was typed stays after an error.
  const [name, setName] = useState(settings.vipName);
  const [benefits, setBenefits] = useState(settings.vipBenefits.join('\n'));
  return (
    <SectionForm section="vip" readOnly={readOnly}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="vipName" className="label">
            VIP name
          </label>
          <input
            id="vipName"
            name="vipName"
            required
            maxLength={30}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={readOnly}
            className="input"
          />
        </div>
        <NumberField id="vipPriceInr" label="VIP price" suffix="₹" value={price} onChange={setPrice} max={100000} disabled={readOnly} />
        <NumberField id="vipValidityDays" label="VIP days" suffix="days" value={days} onChange={setDays} max={3650} disabled={readOnly} />
      </div>
      <div>
        <label htmlFor="vipBenefits" className="label">
          VIP benefits (one per line, up to 10)
        </label>
        <textarea
          id="vipBenefits"
          name="vipBenefits"
          rows={4}
          required
          disabled={readOnly}
          value={benefits}
          onChange={(e) => setBenefits(e.target.value)}
          className="input"
        />
        <p className="mt-1 text-xs text-gray-500">Shown in the app on the VIP screen. Buying again adds the days on top.</p>
      </div>
    </SectionForm>
  );
}

// What the seat settings mean, in words, for the numbers typed so far.
function seatsText(limitRaw: string, vipRaw: string) {
  if (limitRaw.trim() === '') return 'No listener limit: anyone can join any room.';
  const limit = asInt(limitRaw);
  const vip = vipRaw.trim() === '' ? 0 : asInt(vipRaw);
  if (!Number.isInteger(limit) || !Number.isInteger(vip)) return null;
  if (vip >= limit) return 'VIP-only seats must be fewer than the listener limit.';
  if (vip === 0) return `Up to ${fmtNumber(limit)} listeners per room. VIP members get no extra seats.`;
  return `Up to ${fmtNumber(limit)} listeners per room. Everyone can join while fewer than ${fmtNumber(limit - vip)} are inside; the last ${fmtNumber(vip)} ${vip === 1 ? 'seat is' : 'seats are'} only for VIP members (VIP priority access).`;
}

export function RoomsForm({ settings, readOnly }: { settings: Settings; readOnly: boolean }) {
  const [fee, setFee] = useState(settings.roomEntryFeeCoins === null ? '' : String(settings.roomEntryFeeCoins));
  const [limit, setLimit] = useState(settings.roomListenerLimit === null ? '' : String(settings.roomListenerLimit));
  const [vipSeats, setVipSeats] = useState(String(settings.roomVipSeats ?? 0));
  const text = seatsText(limit, vipSeats);
  return (
    <SectionForm section="rooms" readOnly={readOnly}>
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField
          id="roomEntryFeeCoins"
          label="Paid room entry fee"
          suffix="coins"
          value={fee}
          onChange={setFee}
          max={100000}
          required={false}
          disabled={readOnly}
          hint="Empty: paid rooms are free to enter. Make a room paid on the Live now page."
        />
        <NumberField
          id="roomListenerLimit"
          label="Listener limit per room"
          suffix="listeners"
          value={limit}
          onChange={setLimit}
          min={2}
          max={10000}
          required={false}
          disabled={readOnly}
          hint="Empty: no limit."
        />
        <NumberField
          id="roomVipSeats"
          label="VIP-only seats"
          suffix="seats"
          value={vipSeats}
          onChange={setVipSeats}
          min={0}
          max={10000}
          required={false}
          disabled={readOnly || limit.trim() === ''}
          hint="Used only with a limit."
        />
      </div>
      {text && (
        <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-700 ring-1 ring-gray-200 ring-inset" aria-live="polite">
          {text} People already inside a room are never taken out.
        </p>
      )}
      {/* A disabled field is not sent; keep the saved value. */}
      {limit.trim() === '' && <input type="hidden" name="roomVipSeats" value={vipSeats} />}
    </SectionForm>
  );
}

function LinkField({
  id,
  label,
  type,
  value,
  onChange,
  disabled,
  placeholder,
}: {
  id: string;
  label: string;
  type: 'url' | 'email';
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  placeholder: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        maxLength={type === 'url' ? 500 : 120}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        className="input"
      />
    </div>
  );
}

export function LinksForm({ settings, readOnly }: { settings: Settings; readOnly: boolean }) {
  const [terms, setTerms] = useState(settings.termsUrl ?? '');
  const [privacy, setPrivacy] = useState(settings.privacyUrl ?? '');
  const [guidelines, setGuidelines] = useState(settings.guidelinesUrl ?? '');
  const [email, setEmail] = useState(settings.supportEmail ?? '');
  return (
    <SectionForm section="links" readOnly={readOnly}>
      <div className="grid gap-4 sm:grid-cols-2">
        <LinkField id="termsUrl" label="Terms & Conditions link" type="url" value={terms} onChange={setTerms} disabled={readOnly} placeholder="https://…" />
        <LinkField id="privacyUrl" label="Privacy Policy link" type="url" value={privacy} onChange={setPrivacy} disabled={readOnly} placeholder="https://…" />
        <LinkField id="guidelinesUrl" label="Community guidelines link" type="url" value={guidelines} onChange={setGuidelines} disabled={readOnly} placeholder="https://…" />
        <LinkField id="supportEmail" label="Support email" type="email" value={email} onChange={setEmail} disabled={readOnly} placeholder="support@…" />
      </div>
      <p className="text-xs text-gray-500">
        The app shows these at sign-up and in its settings. Links must start with https://. Leave a field empty to remove it.
      </p>
    </SectionForm>
  );
}

// ---------- Coin packages and gifts ----------

type Kind = 'package' | 'gift';

export function CatalogEditor({ kind, item }: { kind: Kind; item?: CoinPackage | Gift }) {
  const [open, setOpen] = useState(false);
  const uid = useId();
  const fid = (k: string) => `${uid}-${k}`;
  const [state, action] = useActionState<ActionState, FormData>(saveCatalogItem.bind(null, kind, item?.id ?? null), {});
  useEffect(() => {
    if (state.ok) setOpen(false);
  }, [state]);
  const what = kind === 'package' ? 'coin package' : 'gift';
  const v = (k: string, fallback: string | number | boolean | undefined) =>
    state.error && state.fields ? state.fields[k] : fallback === undefined ? '' : String(fallback);
  const checked = (k: string, fallback: boolean) => (state.error && state.fields ? state.fields[k] === 'on' : fallback);
  const pkg = kind === 'package' ? (item as CoinPackage | undefined) : undefined;
  const gift = kind === 'gift' ? (item as Gift | undefined) : undefined;
  const label = item ? `Edit ${kind === 'package' ? `${fmtNumber(pkg!.coins)} coins package` : gift!.name}` : `Add ${what}`;

  return (
    <>
      {item ? (
        <button type="button" className="btn btn-secondary px-2.5 py-1.5 text-xs" onClick={() => setOpen(true)} aria-label={label}>
          <Pencil className="size-3.5" aria-hidden />
          Edit
        </button>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          <Plus className="size-4" aria-hidden />
          Add {what}
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={label}>
        <form action={action} className="space-y-4">
          {kind === 'package' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={fid('coins')} className="label">
                  Coins
                </label>
                <input id={fid('coins')} name="coins" type="number" min={1} max={1000000} step={1} required defaultValue={v('coins', pkg?.coins)} className="input tabular-nums" />
              </div>
              <div>
                <label htmlFor={fid('priceInr')} className="label">
                  Price (₹)
                </label>
                <input id={fid('priceInr')} name="priceInr" type="number" min={1} max={100000} step={1} required defaultValue={v('priceInr', pkg?.priceInr)} className="input tabular-nums" />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-[5rem_1fr] gap-3">
              <div>
                <label htmlFor={fid('icon')} className="label">
                  Icon
                </label>
                <input id={fid('icon')} name="icon" required maxLength={16} defaultValue={v('icon', gift?.icon)} className="input text-center text-xl" placeholder="🌹" />
              </div>
              <div>
                <label htmlFor={fid('name')} className="label">
                  Name
                </label>
                <input id={fid('name')} name="name" required maxLength={40} defaultValue={v('name', gift?.name)} className="input" />
              </div>
              <div className="col-span-2">
                <label htmlFor={fid('priceCoins')} className="label">
                  Price (coins)
                </label>
                <input id={fid('priceCoins')} name="priceCoins" type="number" min={1} max={1000000} step={1} required defaultValue={v('priceCoins', gift?.priceCoins)} className="input tabular-nums" />
              </div>
            </div>
          )}
          <div>
            <label htmlFor={fid('sortOrder')} className="label">
              Order in the app (lower first)
            </label>
            <input id={fid('sortOrder')} name="sortOrder" type="number" min={0} max={9999} step={1} required defaultValue={v('sortOrder', item?.sortOrder ?? 0)} className="input w-32 tabular-nums" />
          </div>
          <fieldset className="space-y-2">
            <legend className="sr-only">Options</legend>
            <label className="flex items-center gap-2 text-sm text-gray-800">
              <input type="checkbox" name="isActive" defaultChecked={checked('isActive', item?.isActive ?? true)} className="size-4 accent-brand-600" />
              Show in the app
            </label>
            {kind === 'package' && (
              <label className="flex items-center gap-2 text-sm text-gray-800">
                <input type="checkbox" name="isPopular" defaultChecked={checked('isPopular', pkg?.isPopular ?? false)} className="size-4 accent-brand-600" />
                Mark as popular
              </label>
            )}
          </fieldset>
          {item && (
            <p className="text-xs text-gray-500">
              {kind === 'package'
                ? 'Orders already started keep the old price. To stop selling it, untick “Show in the app”.'
                : 'Gifts already sent keep their price. To stop it, untick “Show in the app”.'}
            </p>
          )}
          {state.error && <FormError>{state.error}</FormError>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <SubmitButton pendingText="Saving…">{item ? 'Save' : `Add ${what}`}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
