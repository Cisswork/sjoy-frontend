import type { Metadata } from 'next';
import Link from 'next/link';
import { Headphones, Mic, Shuffle, Video } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDuration, fmtNumber, param } from '@/lib/format';
import type { LiveNow, UserRef } from '@/lib/types';
import { Badge, Card, EmptyState, Notice, PageHeader } from '@/components/ui';
import { StatTile } from '@/components/charts';
import { Forbidden } from '@/components/Forbidden';
import { AutoRefresh, EndButton, EntryButton } from './LiveControls';

export const metadata: Metadata = { title: 'Live now' };

const MAX_ROWS = 200;
const since = (iso: string, at: string) => Math.max(0, Math.round((Date.parse(at) - Date.parse(iso)) / 1000));
const nameOf = (u: UserRef) => u.displayName || u.id;

function Who({ u, role }: { u: UserRef; role?: string }) {
  return (
    <Link href={`/users/${u.id}`} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
      {nameOf(u)}
      <span className="block text-xs font-normal text-gray-500">
        {u.id}
        {role && ` · ${role}`}
      </span>
    </Link>
  );
}

export default async function LivePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'live.view')) return <Forbidden what="live calls and rooms" />;
  const sp = await searchParams;
  const ended = param(sp, 'ended');
  const entry = param(sp, 'entry');
  const madePaid = param(sp, 'paid') === '1';
  const live = await get<LiveNow>('/live');
  const canEnd = can(me, 'live.end');
  const canEntry = can(me, 'rooms.entry');
  const active = live.calls.filter((c) => c.status === 'active');
  const ringing = live.calls.length - active.length;
  const listening = live.rooms.reduce((n, r) => n + r.listenerCount, 0);

  return (
    <>
      <PageHeader title="Live now" subtitle="Calls and voice rooms happening right now" actions={<AutoRefresh at={live.at} />} />

      {/^(call|room)_\d+$/.test(ended) && (
        <div className="mb-5">
          <Notice tone="success">
            {ended.startsWith('call') ? 'Call' : 'Room'} {ended} ended. Everyone in it was told at once.
          </Notice>
        </div>
      )}
      {/^room_\d+$/.test(entry) && (
        <div className="mb-5">
          <Notice tone="success">
            Room {entry} is now {madePaid ? 'paid: new listeners pay the entry fee' : 'free to join'}. People inside were told.
          </Notice>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatTile label="Calls in progress" value={fmtNumber(active.length)} icon={Video} note={`${fmtNumber(ringing)} ringing`} />
        <StatTile label="Live rooms" value={fmtNumber(live.rooms.length)} icon={Mic} />
        <StatTile label="Listening in rooms" value={fmtNumber(listening)} icon={Headphones} />
        <StatTile label="Searching a match" value={fmtNumber(live.matchSearching)} icon={Shuffle} note="Random video match" />
      </div>

      <div className="space-y-5">
        <Card title={`Calls (${fmtNumber(live.calls.length)})`} bodyClassName="">
          {live.calls.length === 0 ? (
            <EmptyState title="No calls right now" hint="Calls show here while they ring and while people talk." />
          ) : (
            <div className="relative overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Caller</th>
                    <th>Host</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th className="text-right">Time</th>
                    <th className="text-right">Coins so far</th>
                    {canEnd && <th className="w-0"><span className="sr-only">Actions</span></th>}
                  </tr>
                </thead>
                <tbody>
                  {live.calls.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Who u={c.caller} />
                      </td>
                      <td>
                        <Who u={c.callee} />
                      </td>
                      <td className="text-gray-700">
                        {c.type === 'video' ? 'Video' : 'Voice'}
                        {c.source === 'match' && <span className="block text-xs text-gray-500">Random match</span>}
                      </td>
                      <td>
                        {c.status === 'active' ? (
                          <Badge tone="good">In progress</Badge>
                        ) : (
                          <Badge tone="warning">Ringing</Badge>
                        )}
                      </td>
                      <td className="text-right tabular-nums">{fmtDuration(c.status === 'active' ? c.durationSeconds : since(c.createdAt, live.at))}</td>
                      <td className="text-right tabular-nums">
                        {fmtNumber(c.coinsCharged)}
                        <span className="block text-xs text-gray-500">{fmtNumber(c.ratePerMinute)}/min</span>
                      </td>
                      {canEnd && (
                        <td className="text-right">
                          <EndButton kind="call" id={c.id} what={`${nameOf(c.caller)}'s call with ${nameOf(c.callee)}`} />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {live.calls.length >= MAX_ROWS && <p className="border-t border-gray-100 px-6 py-3 text-xs text-gray-500">Showing the first {MAX_ROWS} calls.</p>}
        </Card>

        <Card title={`Voice rooms (${fmtNumber(live.rooms.length)})`} bodyClassName="">
          {live.rooms.length === 0 ? (
            <EmptyState title="No live rooms right now" hint="Rooms show here from the moment a host opens one." />
          ) : (
            <div className="relative overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Host</th>
                    <th className="text-right">Listening</th>
                    <th className="text-right">Gifts</th>
                    <th className="text-right">Open for</th>
                    {(canEnd || canEntry) && <th className="w-0"><span className="sr-only">Actions</span></th>}
                  </tr>
                </thead>
                <tbody>
                  {live.rooms.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <span className="font-medium text-gray-900">{r.name}</span>
                        <span className="block text-xs text-gray-500">
                          {r.id} · {r.isPaid ? `Paid entry${live.roomEntryFeeCoins ? ` (${fmtNumber(live.roomEntryFeeCoins)} coins)` : ''}` : 'Free'}
                        </span>
                      </td>
                      <td>
                        <Who u={r.host} />
                      </td>
                      <td className="text-right tabular-nums">{fmtNumber(r.listenerCount)}</td>
                      <td className="text-right tabular-nums">{fmtNumber(r.giftCoins)} coins</td>
                      <td className="text-right tabular-nums">{fmtDuration(r.durationSeconds)}</td>
                      {(canEnd || canEntry) && (
                        <td className="text-right">
                          <span className="flex justify-end gap-2">
                            {canEntry && <EntryButton id={r.id} what={`“${r.name}” by ${nameOf(r.host)}`} isPaid={r.isPaid} fee={live.roomEntryFeeCoins} />}
                            {canEnd && <EndButton kind="room" id={r.id} what={`“${r.name}” by ${nameOf(r.host)}`} />}
                          </span>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {live.rooms.length >= MAX_ROWS && <p className="border-t border-gray-100 px-6 py-3 text-xs text-gray-500">Showing the first {MAX_ROWS} rooms.</p>}
        </Card>
      </div>
    </>
  );
}
