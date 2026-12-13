import { getPublicPromotion } from '@/lib/api/promotions';
import { isRelayableImageType, storedImageUrl } from '@/lib/site-graph/image';
import { isSafeSlug } from '@/lib/site-graph/live';
import { notFound } from '@/lib/site-graph/respond';

/**
 * /promo/<slug>/image — the live promotion's graphic, served from this origin.
 *
 * Agent documents, Open Graph tags and JSON-LD point here instead of at the
 * storage URL, for two reasons: the storage path carries a tenant id, and an
 * image at a stable storage URL would outlive the offer. This route answers
 * only while the promotion is live.
 */
export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  if (!isSafeSlug(slug)) return notFound();

  const promo = await getPublicPromotion(slug);
  if (!promo || promo.status !== 'live') return notFound();

  const source = storedImageUrl(promo.image_url, process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!source) return notFound();

  let upstream: Response;
  try {
    upstream = await fetch(source, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return notFound();
  }
  const type = upstream.headers.get('content-type') ?? '';
  if (!upstream.ok || !upstream.body || !isRelayableImageType(type)) return notFound();

  return new Response(upstream.body, {
    headers: {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}
