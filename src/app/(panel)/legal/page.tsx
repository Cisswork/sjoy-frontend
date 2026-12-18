import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { get, getMe, request } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime } from '@/lib/format';
import type { LegalPage, Settings } from '@/lib/types';
import { Badge, Card, Notice, PageHeader } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';

export const metadata: Metadata = { title: 'Legal pages' };

const WHERE: Record<LegalPage['slug'], string> = {
  terms: 'Sign-up checkbox and Settings. Users accept it.',
  privacy: 'Sign-up checkbox and Settings.',
  guidelines: 'Settings and the report screen.',
  'host-agreement': 'Host application form. Hosts accept it.',
  'delete-account': 'Settings, and the Play Store "delete account" link.',
};

export default async function LegalPagesPage() {
  const me = await getMe();
  if (!can(me, 'legal.view')) return <Forbidden what="the legal pages" />;
  const [{ items }, settings] = await Promise.all([
    get<{ items: LegalPage[] }>('/pages'),
    can(me, 'settings.view') ? request<{ settings: Settings }>('GET', '/settings') : null,
  ]);
  const noEmail = settings?.ok && !settings.data.settings.supportEmail;

  return (
    <>
      <PageHeader
        title="Legal pages"
        subtitle={
          can(me, 'legal.edit')
            ? 'The pages the app opens in a WebView. Changes show in the app at once.'
            : 'The pages the app opens in a WebView. Only a Super Admin can change them.'
        }
      />

      {noEmail && (
        <div className="mb-5">
          <Notice tone="error">
            No support email is set, so the pages say &ldquo;the SJoy support team&rdquo; instead of an address. Set it in{' '}
            <Link href="/settings" className="font-semibold underline">
              Prices &amp; settings
            </Link>{' '}
            before launch: the Delete account page needs it.
          </Notice>
        </div>
      )}

      <Card bodyClassName="">
        <div className="relative overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Page</th>
                <th>Shown in the app</th>
                <th>Version</th>
                <th>Last change</th>
                <th>
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.slug} className="row-link">
                  <td>
                    <Link href={`/legal/${p.slug}`} className="block min-w-0">
                      <span className="block font-medium text-gray-900">{p.title}</span>
                      <span className="mt-0.5 block font-mono text-xs text-gray-500">/pages/{p.slug}</span>
                    </Link>
                  </td>
                  <td className="text-gray-600">{WHERE[p.slug]}</td>
                  <td className="whitespace-nowrap">
                    {p.acceptance ? <Badge tone="info">Version {p.version}</Badge> : <span className="text-gray-500">—</span>}
                  </td>
                  <td className="whitespace-nowrap text-gray-600">{fmtDateTime(p.updatedAt)}</td>
                  <td className="text-right">
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
                    >
                      Live page
                      <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="mt-3 text-xs text-gray-500">
        The starting text is a draft. Have it checked by a lawyer before launch. Terms and Host Agreement have versions: publishing a new version asks
        every user (or host) to accept it again.
      </p>
    </>
  );
}
