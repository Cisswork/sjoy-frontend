import { Badge } from '@/components/ui';
import { fmtNumber } from '@/lib/format';
import type { Broadcast } from '@/lib/types';

export function BroadcastBadge({ n }: { n: Pick<Broadcast, 'status' | 'done' | 'recipients'> }) {
  if (n.status === 'sent') return <Badge tone="good">Sent</Badge>;
  return (
    <Badge tone="warning">
      Sending {fmtNumber(n.done)} of {fmtNumber(n.recipients)}
    </Badge>
  );
}
