'use client';

import { useActionState, useId, useState } from 'react';
import { FormError, FormSuccess, SubmitButton } from '@/components/forms';
import type { ActionState, LegalPageDetail } from '@/lib/types';
import { savePage } from '../actions';

const HELP: [string, string][] = [
  ['## Heading', 'Section heading'],
  ['### Heading', 'Smaller heading'],
  ['**bold**  *italic*', 'Bold and italic'],
  ['- item', 'List (1. item for numbers)'],
  ['[text](https://…)', 'Link (https or mailto only)'],
  ['---', 'Line'],
  ['{{supportEmail}}', 'The support email from settings'],
];

export function PageEditor({ page, readOnly }: { page: LegalPageDetail; readOnly: boolean }) {
  const uid = useId();
  const [state, action] = useActionState<ActionState, FormData>(savePage.bind(null, page.slug), {});
  const [title, setTitle] = useState(page.title);
  const [content, setContent] = useState(page.content);
  const [newVersion, setNewVersion] = useState(false);
  // After a save the page comes back with the new version: untick the box.
  const [version, setVersion] = useState(page.version);
  if (version !== page.version) {
    setVersion(page.version);
    setNewVersion(false);
  }
  const changed = title !== page.title || content !== page.content;
  const who = page.slug === 'host-agreement' ? 'host' : 'user';

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor={`${uid}-title`} className="label">
          Title
        </label>
        <input
          id={`${uid}-title`}
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          disabled={readOnly}
          className="input"
        />
      </div>
      <div>
        <label htmlFor={`${uid}-content`} className="label">
          Text
        </label>
        <textarea
          id={`${uid}-content`}
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={22}
          maxLength={100000}
          required
          disabled={readOnly}
          spellCheck
          className="input font-mono text-[13px] leading-relaxed"
        />
        <p className="mt-1 text-xs text-gray-500">{content.length.toLocaleString('en-IN')} / 1,00,000 characters</p>
      </div>

      <details className="rounded-xl bg-gray-50 px-4 py-3 text-sm ring-1 ring-gray-200 ring-inset">
        <summary className="cursor-pointer font-medium text-gray-700">How to format the text</summary>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
          {HELP.map(([code, what]) => (
            <div key={code} className="contents">
              <dt>
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-gray-800 ring-1 ring-gray-200">{code}</code>
              </dt>
              <dd className="text-gray-600">{what}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-gray-500">Leave an empty line between paragraphs. HTML is shown as plain text.</p>
      </details>

      {!readOnly && (
        <>
          {page.acceptance && (
            <label className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-gray-800 ring-1 ring-amber-600/25 ring-inset">
              <input
                type="checkbox"
                name="newVersion"
                checked={newVersion}
                onChange={(e) => setNewVersion(e.target.checked)}
                className="mt-0.5 size-4 accent-brand-600"
              />
              <span>
                <strong className="font-semibold">Publish as version {page.version + 1}</strong>
                <span className="block text-gray-600">
                  Every {who} must accept the new text before going on. Use it for real changes to the rules; leave it off for typos and small fixes.
                </span>
              </span>
            </label>
          )}
          {state.error && <FormError>{state.error}</FormError>}
          {state.ok && !changed && <FormSuccess>{state.ok}</FormSuccess>}
          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton pendingText="Saving…" disabled={!changed && !newVersion}>
              {newVersion ? `Save as version ${page.version + 1}` : 'Save'}
            </SubmitButton>
            {changed && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setTitle(page.title);
                  setContent(page.content);
                }}
              >
                Undo changes
              </button>
            )}
          </div>
        </>
      )}
    </form>
  );
}
