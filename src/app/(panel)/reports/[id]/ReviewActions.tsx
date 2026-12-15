'use client';

import { useActionState, useState } from 'react';
import { Ban, Check, MessageSquareWarning, PauseCircle } from 'lucide-react';
import { FormError, Modal, SubmitButton } from '@/components/forms';
import type { ActionState, ReportOutcome, UserStatus } from '@/lib/types';
import { reviewReport } from '../actions';

const OPTIONS: Record<ReportOutcome, { label: string; button: string; className: string; icon: typeof Check; explain: string }> = {
  dismissed: {
    label: 'Dismiss',
    button: 'Close report',
    className: 'btn btn-secondary',
    icon: Check,
    explain: 'Nothing against the rules. The report is closed; the account is not touched.',
  },
  warned: {
    label: 'Warn',
    button: 'Send warning',
    className: 'btn btn-secondary',
    icon: MessageSquareWarning,
    explain: 'They get your message in the app. They are never told who reported them.',
  },
  suspended: {
    label: 'Suspend',
    button: 'Suspend account',
    className: 'btn btn-danger',
    icon: PauseCircle,
    explain: 'Ends their calls and rooms now and locks the app. You can reactivate them later from their user page.',
  },
  blocked: {
    label: 'Block',
    button: 'Block account',
    className: 'btn btn-danger',
    icon: Ban,
    explain: 'For serious abuse: the account should not come back.',
  },
};

const WARNINGS = [
  'Sharing phone numbers or asking for money is not allowed on SJoy.',
  'Please be respectful. Abusive messages are not allowed on SJoy.',
  'Sexual content is not allowed on SJoy.',
];

export function ReviewActions({
  reportId,
  subjectName,
  subjectStatus,
  otherOpen,
}: {
  reportId: string;
  subjectName: string | null;
  subjectStatus: UserStatus | null;
  otherOpen: number;
}) {
  const [outcome, setOutcome] = useState<ReportOutcome | null>(null);
  const [state, action] = useActionState<ActionState, FormData>(reviewReport.bind(null, reportId), {});
  const [message, setMessage] = useState('');
  const keep = (k: string) => (state.error ? state.fields?.[k] : undefined);
  // Without a person (it could not be worked out) the only choice is to dismiss.
  const choices = (Object.keys(OPTIONS) as ReportOutcome[]).filter((o) => o === 'dismissed' || subjectName);
  const o = outcome ? OPTIONS[outcome] : null;
  const already =
    (outcome === 'suspended' && subjectStatus !== 'active') || (outcome === 'blocked' && subjectStatus === 'blocked')
      ? `They are already ${subjectStatus}; the account stays ${subjectStatus}.`
      : null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {choices.map((k) => {
          const Icon = OPTIONS[k].icon;
          return (
            <button key={k} type="button" className={OPTIONS[k].className} onClick={() => setOutcome(k)}>
              <Icon className="size-4" aria-hidden />
              {OPTIONS[k].label}
            </button>
          );
        })}
      </div>

      <Modal open={!!outcome} onClose={() => setOutcome(null)} title={o && outcome ? (outcome === 'dismissed' ? 'Dismiss this report?' : `${o.label} ${subjectName}?`) : ''}>
        {o && outcome && (
          <form action={action} className="space-y-4">
            <input type="hidden" name="outcome" value={outcome} />
            <p className="text-sm text-gray-600">{o.explain}</p>
            {already && <p className="text-sm font-medium text-gray-800">{already}</p>}

            {outcome === 'warned' && (
              <div>
                <label htmlFor="warn-message" className="label">
                  Warning they will see
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {WARNINGS.map((w) => (
                    <button key={w} type="button" onClick={() => setMessage(w)} className="rounded-md bg-gray-100 px-2 py-1 text-left text-xs text-gray-700 hover:bg-gray-200">
                      {w}
                    </button>
                  ))}
                </div>
                <textarea
                  id="warn-message"
                  name="message"
                  rows={3}
                  required
                  minLength={3}
                  maxLength={300}
                  value={message || keep('message') || ''}
                  onChange={(e) => setMessage(e.target.value)}
                  className="input"
                />
              </div>
            )}

            <div>
              <label htmlFor="review-note" className="label">
                Note for admins {outcome === 'suspended' || outcome === 'blocked' ? '(saved as the reason)' : '(optional)'}
              </label>
              <textarea
                id="review-note"
                name="note"
                rows={2}
                maxLength={500}
                minLength={outcome === 'suspended' || outcome === 'blocked' ? 3 : undefined}
                required={outcome === 'suspended' || outcome === 'blocked'}
                defaultValue={keep('note')}
                className="input"
                placeholder={outcome === 'dismissed' ? 'e.g. Normal conversation, nothing wrong' : 'e.g. Asked for money twice'}
              />
            </div>

            {otherOpen > 0 && (
              <label className="flex items-start gap-2.5 text-sm text-gray-700">
                <input type="checkbox" name="closeOthers" value="1" defaultChecked={outcome !== 'dismissed'} className="mt-0.5 size-4 rounded border-gray-300" />
                <span>
                  Also close their {otherOpen} other open {otherOpen === 1 ? 'report' : 'reports'} with the same decision
                </span>
              </label>
            )}

            {state.error && <FormError>{state.error}</FormError>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setOutcome(null)}>
                Cancel
              </button>
              <SubmitButton className={outcome === 'dismissed' || outcome === 'warned' ? 'btn btn-primary' : o.className} pendingText="Saving…">
                {o.button}
              </SubmitButton>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
