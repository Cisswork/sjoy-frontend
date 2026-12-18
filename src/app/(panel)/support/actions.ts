'use server';

import { revalidatePath } from 'next/cache';
import { send } from '@/lib/api';
import type { ActionState, TicketView } from '@/lib/types';
import { TICKET_ID } from './labels';

export async function replyTicket(ticketId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!TICKET_ID.test(ticketId)) return { error: 'Unknown ticket.' };
  const text = String(form.get('text') ?? '');
  if (!text.trim()) return { error: 'Write a reply first.', fields: { text } };
  const r = await send<TicketView>('POST', `/support/tickets/${ticketId}/messages`, { text });
  if (!r.ok) return { error: r.message, fields: { text } };
  revalidatePath('/support');
  revalidatePath(`/support/${ticketId}`);
  return { ok: 'Sent. The user gets it in the app as a message from SJoy Support.' };
}

export async function setTicketStatus(ticketId: string, status: 'closed' | 'open', _prev: ActionState): Promise<ActionState> {
  if (!TICKET_ID.test(ticketId)) return { error: 'Unknown ticket.' };
  const r = await send<TicketView>('POST', `/support/tickets/${ticketId}/${status === 'closed' ? 'close' : 'reopen'}`);
  if (!r.ok) return { error: r.message };
  revalidatePath('/support');
  revalidatePath(`/support/${ticketId}`);
  return { ok: status === 'closed' ? 'Ticket closed.' : 'Ticket reopened.' };
}
