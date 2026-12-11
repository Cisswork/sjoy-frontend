import Link from 'next/link';
import { SearchX } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="flex flex-col items-center text-center">
        <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600" aria-hidden>
          <SearchX className="size-7" />
        </span>
        <p className="text-sm font-semibold text-brand-600">404</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">Not found</h1>
        <p className="mt-2 text-sm text-gray-600">This page or record does not exist.</p>
        <Link href="/" className="btn btn-primary mt-6">
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
