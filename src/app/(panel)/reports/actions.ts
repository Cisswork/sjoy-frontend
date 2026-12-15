'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { send } from '@/lib/api';
import type { ActionState, ReportItem } from '@/lib/types';

const REPORT_ID = /^rpt_[1-9]\d{0,14}$/;
const OUTCOMES = ['dismissed', 'warned', 'suspended', 'blocked'];

export async function reviewReport(reportId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!REPORT_ID.test(reportId)) return { error: 'Unknown report.' };
  const outcome = String(form.get('outcome') ?? '');
  if (!OUTCOMES.includes(outcome)) return { error: 'Choose what to do.' };
  const note = String(form.get('note') ?? '').trim();
  const message = String(form.get('message') ?? '').trim();
  const closeOthers = form.get('closeOthers') === '1';
  const r = await send<{ report: ReportItem; closedReports: number; statusChanged: boolean }>('POST', `/reports/${reportId}/review`, {
    outcome,
    ...(note ? { note } : {}),
    ...(outcome === 'warned' ? { message } : {}),
    closeOthers,
  });
  if (!r.ok) return { error: r.message, fields: { note, message } };
  revalidatePath('/reports');
  revalidatePath(`/reports/${reportId}`);
  revalidatePath('/');
  if (r.data.report.subject) revalidatePath(`/users/${r.data.report.subject.id}`);
  const also = r.data.closedReports - 1;
  redirect(`/reports/${reportId}?done=${outcome}${also > 0 ? `&also=${also}` : ''}`);
}
