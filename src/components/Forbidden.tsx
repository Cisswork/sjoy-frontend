import { Lock } from 'lucide-react';

export function Forbidden({ what = 'this page' }: { what?: string }) {
  return (
    <div className="card mx-auto mt-8 flex max-w-lg flex-col items-center p-10 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600" aria-hidden>
        <Lock className="size-6" />
      </span>
      <h1 className="text-lg font-bold text-gray-900">Not available for your role</h1>
      <p className="mt-2 text-sm text-gray-600">Your admin role cannot open {what}. Ask a Super Admin if you need it.</p>
    </div>
  );
}
