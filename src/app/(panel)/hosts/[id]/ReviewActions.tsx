'use client';

import { useActionState, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Modal, SubmitButton } from '@/components/forms';
import type { ActionState } from '@/lib/types';
import { approveHost, rejectHost } from '../actions';

const REASONS = [
  'ID photo is blurry or cut off',
  'Name on the ID does not match',
  'Age proof does not show 18+',
  'Document looks edited or fake',
];

export function ReviewActions({ userId, name }: { userId: string; name: string }) {
  const [open, setOpen] = useState<'approve' | 'reject' | null>(null);
  const [approveState, approve] = useActionState<ActionState>(approveHost.bind(null, userId), {});
  const [rejectState, reject] = useActionState<ActionState, FormData>(rejectHost.bind(null, userId), {});
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (approveState.ok || rejectState.ok) setOpen(null);
  }, [approveState, rejectState]);

  const error = open === 'approve' ? approveState.error : open === 'reject' ? rejectState.error : undefined;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-good" onClick={() => setOpen('approve')}>
          <Check className="size-4" aria-hidden />
          Approve
        </button>
        <button type="button" className="btn btn-danger" onClick={() => setOpen('reject')}>
          <X className="size-4" aria-hidden />
          Reject
        </button>
      </div>

      <Modal open={open === 'approve'} onClose={() => setOpen(null)} title={`Approve ${name}?`}>
        <form action={approve} className="space-y-4">
          <p className="text-sm text-gray-600">
            They become a host, can go online and take paid calls. Approve only after checking both documents and that the
            name and age match.
          </p>
          {error && <ErrorText>{error}</ErrorText>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(null)}>
              Cancel
            </button>
            <SubmitButton className="btn btn-good" pendingText="Approving…">
              Approve host
            </SubmitButton>
          </div>
        </form>
      </Modal>

      <Modal open={open === 'reject'} onClose={() => setOpen(null)} title={`Reject ${name}?`}>
        <form action={reject} className="space-y-4">
          <div>
            <label htmlFor="reason" className="label">
              Reason (the applicant sees this)
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {REASONS.map((r) => (
                <button key={r} type="button" onClick={() => setReason(r)} className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-700 hover:bg-gray-200">
                  {r}
                </button>
              ))}
            </div>
            <textarea
              id="reason"
              name="reason"
              rows={3}
              required
              minLength={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input"
            />
            <p className="mt-1 text-xs text-gray-500">They can fix it and apply again.</p>
          </div>
          {error && <ErrorText>{error}</ErrorText>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(null)}>
              Cancel
            </button>
            <SubmitButton className="btn btn-danger" pendingText="Rejecting…">
              Reject application
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-600/20 ring-inset">
      {children}
    </p>
  );
}
