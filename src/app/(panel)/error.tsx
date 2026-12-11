'use client';

import { useEffect } from 'react';

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <h1 className="text-lg font-semibold text-gray-900">This page could not load</h1>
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
