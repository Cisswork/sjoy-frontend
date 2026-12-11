'use client';

import { useEffect } from 'react';
import { CloudOff } from 'lucide-react';

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="card mx-auto mt-8 flex max-w-lg flex-col items-center p-10 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600" aria-hidden>
        <CloudOff className="size-6" />
      </span>
      <h1 className="text-lg font-bold text-gray-900">This page could not load</h1>
      <p className="mt-2 text-sm text-gray-600">
        {process.env.NODE_ENV === 'development' ? error.message : 'The API returned an error or is not reachable.'}
      </p>
      {error.digest && <p className="mt-1 text-xs text-gray-400">Reference: {error.digest}</p>}
      <button type="button" className="btn btn-primary mt-5" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
