import type { Metadata } from 'next';
import { get, getMe, request } from '@/lib/api';
import { can } from '@/lib/permissions';
import { param } from '@/lib/format';
import type { AudienceCounts, UserView } from '@/lib/types';
import { PageHeader } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { toPerson, USER_ID, type Person } from '../labels';
import { ComposeForm } from './ComposeForm';

export const metadata: Metadata = { title: 'New notification' };

// ?to=usr_12,usr_15 starts with those people chosen (the "Send notification" button on a user).
const PREFILL_MAX = 20;

export default async function NewNotificationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'notifications.send')) return <Forbidden what="notifications" />;
  const sp = await searchParams;
  const to = [...new Set(param(sp, 'to').split(','))].map((s) => s.trim()).filter((id) => USER_ID.test(id)).slice(0, PREFILL_MAX);
  const [counts, ...found] = await Promise.all([
    get<AudienceCounts>('/notifications/audiences'),
    ...to.map((id) => request<UserView>('GET', `/users/${id}`)),
  ]);
  const initial = found.map((r) => (r.ok ? toPerson(r.data.user) : null)).filter((p): p is Person => p !== null);

  return (
    <>
      <PageHeader
        back={{ href: '/notifications', label: 'Notifications' }}
        title="New notification"
        subtitle="A subject and a message to chosen users and hosts, or to a whole group. They get a push and find it in the app's notification list."
      />
      <ComposeForm counts={counts} initial={initial} />
    </>
  );
}
