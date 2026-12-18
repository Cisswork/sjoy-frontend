import type { Ticket } from '@/lib/types';
import { Badge } from '@/components/ui';

export function TicketBadge({ t }: { t: Pick<Ticket, 'status' | 'waitingForReply'> }) {
  if (t.status === 'closed') return <Badge tone="neutral">Closed</Badge>;
  return t.waitingForReply ? <Badge tone="warning">Waiting for reply</Badge> : <Badge tone="info">Answered</Badge>;
}
