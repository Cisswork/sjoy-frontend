import { rawRequest } from '@/lib/api';
import { getToken } from '@/lib/session';

// Streams a KYC document from the backend with the admin's own session, so ID documents are
// never reachable by a public or signed link. The backend checks the role and logs each view.
const USER_ID = /^usr_[1-9]\d{0,14}$/;
const KYC_ID = /^kyc_[1-9]\d{0,14}$/;
const DOCS = new Set(['identity', 'age-proof']);
const TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);

const text = (status: number, body: string) =>
  new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export async function GET(_req: Request, ctx: { params: Promise<{ hostId: string; kycId: string; doc: string }> }) {
  const { hostId, kycId, doc } = await ctx.params;
  if (!USER_ID.test(hostId) || !KYC_ID.test(kycId) || !DOCS.has(doc)) return text(404, 'Not found');
  const token = await getToken();
  if (!token) return text(401, 'Please log in to the admin panel.');

  let res: Response;
  try {
    res = await rawRequest('GET', `/hosts/${hostId}/kyc/${kycId}/${doc}`, { token });
  } catch {
    return text(503, 'The API server is not reachable.');
  }
  if (res.status === 401) return text(401, 'Your session ended. Log in again.');
  if (res.status === 403) return text(403, 'Your role cannot view ID documents.');
  const type = res.headers.get('content-type')?.split(';')[0].trim() ?? '';
  if (!res.ok || !TYPES.has(type)) return text(res.ok ? 502 : res.status, 'Document not found.');

  return new Response(res.body, {
    headers: {
      'content-type': type,
      'content-disposition': res.headers.get('content-disposition') ?? 'inline',
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
