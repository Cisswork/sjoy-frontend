import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime } from '@/lib/format';
import type { LegalPageDetail, LegalSlug } from '@/lib/types';
import { Badge, Card, PageHeader } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { PageEditor } from './PageEditor';

export const metadata: Metadata = { title: 'Legal page' };

const SLUGS: LegalSlug[] = ['terms', 'privacy', 'guidelines', 'host-agreement', 'delete-account'];

export default async function LegalPageEditor({ params }: { params: Promise<{ slug: string }> }) {
  const me = await getMe();
  if (!can(me, 'legal.view')) return <Forbidden what="the legal pages" />;
  const { slug } = await params;
  if (!SLUGS.includes(slug as LegalSlug)) notFound();
  const p = await get<LegalPageDetail>(`/pages/${slug}`);
  const canEdit = can(me, 'legal.edit');

  return (
    <>
      <PageHeader
        back={{ href: '/legal', label: 'Legal pages' }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {p.title}
            {p.acceptance && <Badge tone="info">Version {p.version}</Badge>}
          </span>
        }
        subtitle={
          <>
            Last change {fmtDateTime(p.updatedAt)}
            {p.updatedBy ? ` by ${p.updatedBy.name}` : ' (starting text)'}
          </>
        }
        actions={
          <a href={p.url} target="_blank" rel="noopener" className="btn btn-secondary">
            <ExternalLink className="size-4" aria-hidden />
            Open live page
          </a>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card title={canEdit ? 'Edit' : 'Text'}>
          <PageEditor page={p} readOnly={!canEdit} />
        </Card>
        <Card title="Preview (saved text)" bodyClassName="">
          <iframe
            title={`Preview of ${p.title}`}
            srcDoc={p.document}
            sandbox=""
            className="h-[70vh] min-h-[28rem] w-full rounded-b-2xl bg-white"
          />
        </Card>
      </div>
    </>
  );
}
