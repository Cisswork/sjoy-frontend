import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink, FileText } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtGender, fmtNumber, fmtPhone, param, relativeTime } from '@/lib/format';
import type { Application, HostDetail } from '@/lib/types';
import { ApplicationBadge, AvailabilityBadge, Avatar, Card, Details, Notice, PageHeader, UserStatusBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { ReviewActions } from './ReviewActions';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const DONE: Record<string, string> = {
  approved: 'Approved. They are now a host and got a notification. They go online from the app.',
  rejected: 'Rejected. The app shows them your reason and they can apply again.',
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Host ${(await params).id}` };
}

export default async function HostPage({ params, searchParams }: Props) {
  const me = await getMe();
  if (!can(me, 'hosts.view')) return <Forbidden what="host applications" />;
  const { id } = await params;
  const done = DONE[param(await searchParams, 'done')];
  const h = await get<HostDetail>(`/hosts/${encodeURIComponent(id)}`);
  const { user: u, application: a, stats } = h;
  const pending = a.status === 'pending';
  const reviewer = can(me, 'hosts.review');

  return (
    <>
      <PageHeader
        back={{ href: '/hosts', label: 'Hosts & KYC' }}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={u.displayName || '?'} url={u.avatarUrl} size={44} />
            <span>{u.displayName || <em className="text-gray-400">No name</em>}</span>
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs">{u.id}</span>
            <ApplicationBadge status={a.status} />
            <UserStatusBadge status={u.status} />
            {u.hostVerification === 'approved' && u.status === 'active' && <AvailabilityBadge value={u.availability} />}
          </span>
        }
        actions={
          can(me, 'users.view') ? (
            <Link href={`/users/${u.id}`} className="btn btn-secondary">
              User profile
            </Link>
          ) : undefined
        }
      />

      {done && !pending && (
        <div className="mb-6">
          <Notice tone="success">{done}</Notice>
        </div>
      )}

      {pending && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 p-5 ring-amber-400/60">
          <div>
            <p className="font-semibold text-gray-900">Waiting for review</p>
            <p className="text-sm text-gray-600">
              Applied {fmtDateTime(a.submittedAt)} ({relativeTime(a.submittedAt)}). Check that the name and age on the documents match.
            </p>
          </div>
          {reviewer ? <ReviewActions userId={u.id} name={u.displayName || u.id} /> : <p className="text-sm text-gray-500">Your role cannot approve or reject.</p>}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="Application" actions={<span className="font-mono text-xs text-gray-500">{a.id}</span>}>
            <ApplicationFacts a={a} />
            <div className="mt-5">
              <Documents hostId={u.id} application={a} large />
            </div>
          </Card>

          {h.history.length > 0 && (
            <Card title={`Earlier applications (${h.history.length})`} bodyClassName="divide-y divide-gray-100">
              {h.history.map((old) => (
                <div key={old.id} className="p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <ApplicationBadge status={old.status} />
                    <span className="font-mono text-xs text-gray-500">{old.id}</span>
                  </div>
                  <ApplicationFacts a={old} />
                  <div className="mt-4">
                    <Documents hostId={u.id} application={old} />
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card title="Account">
            <Details
              items={[
                ['Phone', <span key="p" className="tabular-nums">{fmtPhone(u)}</span>],
                ['Joined', fmtDateTime(u.createdAt)],
                ['Account', <UserStatusBadge key="s" status={u.status} />],
                ['Coin balance', fmtNumber(u.coinBalance)],
              ]}
            />
          </Card>
          <Card title="As a host">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[
                ['Unpaid earnings', stats.earningsBalance],
                ['Earned in total', stats.totalEarned],
                ['Earned this month', stats.earnedThisMonth],
                ['Paid out', stats.payoutsPaid],
                ['Payout requested', stats.payoutsPending],
                ['Calls answered', stats.callsAnswered],
                ['Billed minutes', stats.minutesBilled],
                ['Rooms hosted', stats.roomsHosted],
                ['Gifts received', stats.giftsReceived],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-gray-500">{k}</dt>
                  <dd className="mt-0.5 font-semibold text-gray-900 tabular-nums">{fmtNumber(Number(v))}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-gray-500">Earnings and payouts are in coins.</p>
            {can(me, 'payouts.view') && (
              <Link href={`/payouts?status=all&host=${u.id}`} className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
                See payout requests
              </Link>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function ApplicationFacts({ a }: { a: Application }) {
  return (
    <Details
      items={[
        ['Name on ID', a.fullName],
        ['Age', String(a.age)],
        ['Gender', fmtGender(a.gender)],
        ['Applied', fmtDateTime(a.submittedAt)],
        ['Host Agreement', a.agreementVersion ? `Accepted version ${a.agreementVersion}, ${fmtDateTime(a.agreementAcceptedAt)}` : 'Not accepted (applied before it existed)'],
        ['Reviewed', fmtDateTime(a.reviewedAt)],
        ...(a.rejectReason ? ([['Reject reason', a.rejectReason]] as [string, string][]) : []),
      ]}
    />
  );
}

function Documents({ hostId, application: a, large = false }: { hostId: string; application: Application; large?: boolean }) {
  if (!a.documents) return <Notice>Your role cannot see ID documents.</Notice>;
  if (a.documents.length === 0) return <Notice>The ID documents were erased 180 days after the account was deleted.</Notice>;
  return (
    <div className={`grid gap-4 ${large ? 'sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
      {a.documents.map((d) => {
        const href = `/files/kyc/${hostId}/${a.id}/${d.kind}`;
        return (
          <div key={d.kind}>
            <p className="mb-1.5 text-sm font-medium text-gray-700">{d.label}</p>
            {d.fileType === 'image' && large ? (
              <a href={href} target="_blank" rel="noopener" className="block overflow-hidden rounded-lg bg-gray-100 ring-1 ring-gray-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={href} alt={`${d.label} of ${a.fullName}`} className="h-64 w-full object-contain" />
              </a>
            ) : (
              <a href={href} target="_blank" rel="noopener" className="btn btn-secondary w-full justify-start">
                <FileText className="size-4" aria-hidden />
                {d.fileType === 'pdf' ? 'Open PDF' : 'Open image'}
                <ExternalLink className="ml-auto size-3.5 text-gray-400" aria-hidden />
              </a>
            )}
          </div>
        );
      })}
      {large && <p className="text-xs text-gray-500 sm:col-span-2">Each time a document opens it is written to the audit log.</p>}
    </div>
  );
}
