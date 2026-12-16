import type { Metadata } from 'next';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtInr, fmtNumber, param } from '@/lib/format';
import type { CoinPackage, Gift, Settings } from '@/lib/types';
import { Badge, Card, EmptyState, LinkTabs, Notice, PageHeader, VisibilityBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { CallsForm, CatalogEditor, LinksForm, RoomsForm, VipForm } from './SettingsForms';

export const metadata: Metadata = { title: 'Prices & settings' };

const TABS = [
  { key: 'prices', label: 'Prices' },
  { key: 'packages', label: 'Coin packages' },
  { key: 'gifts', label: 'Gifts' },
] as const;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'settings.view')) return <Forbidden what="prices and settings" />;
  const tabParam = param(await searchParams, 'tab');
  const tab = TABS.some((t) => t.key === tabParam) ? tabParam : 'prices';
  const readOnly = !can(me, 'settings.edit');

  return (
    <>
      <PageHeader title="Prices & settings" subtitle="What the app charges, what hosts earn, and what users can buy." />
      {readOnly && (
        <div className="mb-5">
          <Notice>You can see these values. Only a Super Admin can change them.</Notice>
        </div>
      )}
      <div className="mb-5">
        <LinkTabs tabs={TABS.map((t) => ({ href: t.key === 'prices' ? '/settings' : `/settings?tab=${t.key}`, label: t.label, active: t.key === tab }))} />
      </div>
      {tab === 'prices' && <Prices readOnly={readOnly} />}
      {tab === 'packages' && <Packages readOnly={readOnly} />}
      {tab === 'gifts' && <Gifts readOnly={readOnly} />}
    </>
  );
}

async function Prices({ readOnly }: { readOnly: boolean }) {
  const { settings, updatedAt } = await get<{ settings: Settings; updatedAt: string | null }>('/settings');
  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-500">
        Calls, rooms and orders already started keep their price; changes apply to new ones. Last change: {updatedAt ? fmtDateTime(updatedAt) : 'never (defaults)'}.
      </p>
      <Card title="Calls">
        <CallsForm settings={settings} readOnly={readOnly} />
      </Card>
      <Card title="VIP membership">
        <VipForm settings={settings} readOnly={readOnly} />
      </Card>
      <Card title="Voice rooms">
        <RoomsForm settings={settings} readOnly={readOnly} />
      </Card>
      <Card title="App links and support">
        <LinksForm settings={settings} readOnly={readOnly} />
      </Card>
    </div>
  );
}

async function Packages({ readOnly }: { readOnly: boolean }) {
  const { items } = await get<{ items: CoinPackage[] }>('/coin-packages');
  return (
    <Card title="Coin packages" actions={readOnly ? undefined : <CatalogEditor kind="package" />} bodyClassName="">
      {items.length === 0 ? (
        <EmptyState title="No coin packages" hint="Add one so users can buy coins." />
      ) : (
        <div className="relative overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th className="num">Order</th>
                <th className="num">Coins</th>
                <th className="num">Price</th>
                <th className="num">₹ per 100 coins</th>
                <th>In the app</th>
                <th className="num">Sold</th>
                {!readOnly && (
                  <th>
                    <span className="sr-only">Edit</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className={p.isActive ? '' : 'text-gray-500'}>
                  <td className="num">{p.sortOrder}</td>
                  <td className="num font-semibold text-gray-900">
                    {fmtNumber(p.coins)}
                    {p.isPopular && (
                      <span className="ml-2 align-middle">
                        <Badge tone="vip">Popular</Badge>
                      </span>
                    )}
                  </td>
                  <td className="num">{fmtInr(p.priceInr)}</td>
                  <td className="num">₹{((p.priceInr * 100) / p.coins).toFixed(2)}</td>
                  <td>
                    <VisibilityBadge active={p.isActive} />
                  </td>
                  <td className="num">{fmtNumber(p.sold)}</td>
                  {!readOnly && (
                    <td className="text-right">
                      <CatalogEditor kind="package" item={p} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

async function Gifts({ readOnly }: { readOnly: boolean }) {
  const { items } = await get<{ items: Gift[] }>('/gifts');
  return (
    <Card title="Gifts in voice rooms" actions={readOnly ? undefined : <CatalogEditor kind="gift" />} bodyClassName="">
      {items.length === 0 ? (
        <EmptyState title="No gifts" hint="Add one so listeners can send gifts to hosts." />
      ) : (
        <div className="relative overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th className="num">Order</th>
                <th>Gift</th>
                <th className="num">Price</th>
                <th>In the app</th>
                <th className="num">Times sent</th>
                {!readOnly && (
                  <th>
                    <span className="sr-only">Edit</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((g) => (
                <tr key={g.id} className={g.isActive ? '' : 'text-gray-500'}>
                  <td className="num">{g.sortOrder}</td>
                  <td>
                    <span className="flex items-center gap-3">
                      <span className="text-2xl leading-none" aria-hidden>
                        {g.icon}
                      </span>
                      <span className="font-medium text-gray-900">{g.name}</span>
                    </span>
                  </td>
                  <td className="num">{fmtNumber(g.priceCoins)} coins</td>
                  <td>
                    <VisibilityBadge active={g.isActive} />
                  </td>
                  <td className="num">{fmtNumber(g.sent)}</td>
                  {!readOnly && (
                    <td className="text-right">
                      <CatalogEditor kind="gift" item={g} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
