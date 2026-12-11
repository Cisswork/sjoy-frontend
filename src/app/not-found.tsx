import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="text-center">
        <p className="text-sm font-semibold text-brand-600">404</p>
        <h1 className="mt-1 text-xl font-semibold text-gray-900">Not found</h1>
        <p className="mt-2 text-sm text-gray-600">This page or record does not exist.</p>
        <Link href="/" className="btn btn-secondary mt-5">
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
