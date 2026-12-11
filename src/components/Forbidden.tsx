export function Forbidden({ what = 'this page' }: { what?: string }) {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <h1 className="text-lg font-semibold text-gray-900">Not available for your role</h1>
      <p className="mt-2 text-sm text-gray-600">Your admin role cannot open {what}. Ask a Super Admin if you need it.</p>
    </div>
  );
}
