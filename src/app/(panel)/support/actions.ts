'use server';

import { revalidatePath } from 'next/cache';
import { send } from '@/lib/api';
import type { ActionState, TicketReply, TicketView } from '@/lib/types';
import { TICKET_ID } from './labels';

export async function replyTicket(ticketId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!TICKET_ID.test(ticketId)) return { error: 'Unknown ticket.' };
  const text = String(form.get('text') ?? '');
  if (!text.trim()) return { error: 'Write a reply first.', fields: { text } };
  const r = await send<TicketReply>('POST', `/support/tickets/${ticketId}/messages`, { text });
  if (!r.ok) return { error: r.message, fields: { text } };
  revalidatePath('/support');
  revalidatePath(`/support/${ticketId}`);
  return pushNote(r.data.push);
}

const LATER = 'They see the reply in Help & Support and in their notifications when they open the app.';

// Tells the admin whether the user's phone got the push of a reply, and if not, why.
function pushNote(push: TicketReply['push'] | undefined): ActionState {
  switch (push?.status) {
    case 'sent':
      return { ok: push.devices > 1 ? `Sent. A push went to the user's ${push.devices} phones.` : "Sent. A push went to the user's phone." };
    case 'no_device':
      return {
        ok: 'Sent.',
        warning: `Sent, but no push: no phone of this user is registered for notifications (the app has not saved its push token, or they are logged out). ${LATER}`,
      };
    case 'push_off':
      return { ok: 'Sent.', warning: `Sent, but no push: the user turned notifications off in the app. ${LATER}` };
    case 'not_configured':
      return { ok: 'Sent.', warning: `Sent, but no push: Firebase is not set up on the server. ${LATER}` };
    case 'failed':
      return { ok: 'Sent.', warning: `Sent, but the push failed: Firebase refused the phone's token. ${LATER}` };
    case 'pending':
      return { ok: 'Sent. The push is still on its way.' };
    default:
      return { ok: 'Sent. The user gets it in the app as a message from SJoy Support.' };
  }
}

export async function setTicketStatus(ticketId: string, status: 'closed' | 'open', _prev: ActionState): Promise<ActionState> {
  if (!TICKET_ID.test(ticketId)) return { error: 'Unknown ticket.' };
  const r = await send<TicketView>('POST', `/support/tickets/${ticketId}/${status === 'closed' ? 'close' : 'reopen'}`);
  if (!r.ok) return { error: r.message };
  revalidatePath('/support');
  revalidatePath(`/support/${ticketId}`);
  return { ok: status === 'closed' ? 'Ticket closed.' : 'Ticket reopened.' };
}
