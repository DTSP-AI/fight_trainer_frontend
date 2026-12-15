import { ImageResponse } from 'next/og';
import { lookupPublicPromotion } from '@/lib/api/promotions';
import { BRAND } from '@/lib/brand';
import { CARD_SIZE, containSize, promotionCardText, rasterSize } from '@/lib/site-graph/card';
import { storedImageUrl } from '@/lib/site-graph/image';
import { isSafeSlug, toPromotionFact } from '@/lib/site-graph/live';
import { notFound } from '@/lib/site-graph/respond';

/**
 * /promo/<slug>/card — the live promotion's link-preview card, 1200x630: the
 * coach's graphic beside the title, price, saving and deadline, or the terms
 * alone when there is no graphic. Drawn per request from the backend's
 * promotion row, so editing or ending the promotion changes or removes the card
 * with no deploy. Answers 404 unless the promotion is live, like the image route.
 */
export const dynamic = 'force-dynamic';

/** Raster types the card renderer can draw. WebP is relayed by /image but not drawn here. */
const DRAWABLE = new Set(['image/png', 'image/jpeg']);

interface Graphic {
  uri: string;
  width: number;
  height: number;
}

/** The coach's graphic as a data URI with its size, or null: a card without it is still a card. */
async function graphic(imageUrl: string | null | undefined): Promise<Graphic | null> {
  const source = storedImageUrl(imageUrl, process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!source) return null;
  try {
    const res = await fetch(source, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });
    const type = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!res.ok || !DRAWABLE.has(type)) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    const size = rasterSize(bytes);
    if (!size) return null;
    const fit = containSize(size, { width: CARD_SIZE.height, height: CARD_SIZE.height });
    return { uri: `data:${type};base64,${bytes.toString('base64')}`, ...fit };
  } catch {
    return null;
  }
}

const INK = '#0f0f0f';
const MUTED = '#525252';
const ACCENT = '#3b82f6';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  if (!isSafeSlug(slug)) return notFound();

  const found = await lookupPublicPromotion(slug);
  const fact = found.ok ? toPromotionFact(found.promotion) : null;
  if (!found.ok || !found.promotion || !fact) return notFound();

  const text = promotionCardText(fact);
  const art = fact.has_image ? await graphic(found.promotion.image_url) : null;
  const logo = new URL(BRAND.logo, req.url).href;
  const logoWidth = 240;
  const panelWidth = art ? CARD_SIZE.width - CARD_SIZE.height : CARD_SIZE.width;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', backgroundColor: '#ffffff' }}>
        {art ? (
          <div
            style={{
              width: CARD_SIZE.height,
              height: CARD_SIZE.height,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: INK,
            }}
          >
            <div
              style={{
                width: art.width,
                height: art.height,
                backgroundImage: `url(${art.uri})`,
                backgroundSize: '100% 100%',
                backgroundRepeat: 'no-repeat',
              }}
            />
          </div>
        ) : null}
        <div
          style={{
            width: panelWidth,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: art ? '44px 44px 40px' : '56px 72px 48px',
            borderBottom: `16px solid ${ACCENT}`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: ACCENT,
                textTransform: 'uppercase',
                letterSpacing: 3,
              }}
            >
              {text.eyebrow}
            </div>
            <div
              style={{
                marginTop: 14,
                fontSize: art ? 40 : 56,
                fontWeight: 700,
                lineHeight: 1.15,
                color: INK,
                display: 'block',
                lineClamp: 3,
              }}
            >
              {text.title}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <div style={{ fontSize: art ? 88 : 104, fontWeight: 800, lineHeight: 1, color: INK }}>
                {text.price}
              </div>
              {text.saving ? (
                <div
                  style={{
                    marginLeft: 20,
                    marginBottom: 10,
                    padding: '6px 14px',
                    borderRadius: 8,
                    backgroundColor: ACCENT,
                    color: '#ffffff',
                    fontSize: 26,
                    fontWeight: 700,
                  }}
                >
                  {text.saving}
                </div>
              ) : null}
            </div>
            {text.regular ? (
              <div style={{ marginTop: 8, fontSize: 24, color: MUTED, textDecoration: 'line-through' }}>
                {text.regular}
              </div>
            ) : null}
            <div style={{ marginTop: 14, fontSize: 28, fontWeight: 600, color: INK }}>{text.terms}</div>
            {text.ends ? <div style={{ marginTop: 6, fontSize: 24, color: MUTED }}>{text.ends}</div> : null}
          </div>
          <div
            style={{
              width: logoWidth,
              height: Math.round(logoWidth / BRAND.logoAspect),
              backgroundImage: `url(${logo})`,
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
            }}
          />
        </div>
      </div>
    ),
    {
      ...CARD_SIZE,
      // Per request, like the promotion image: an ended offer leaves no copy behind.
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    },
  );
}
