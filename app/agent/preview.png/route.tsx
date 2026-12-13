import { ImageResponse } from 'next/og';
import { BRAND } from '@/lib/brand';
import { SITE_VISUAL } from '@/lib/site-graph/content';

/**
 * /agent/preview.png — the site's preview image: the wordmark above the
 * tagline, generated from brand config so it can never name a stale brand.
 * Used as the Open Graph image and as the preferred visual in the agent
 * documents. It carries no price or offer, so it may be cached.
 */
export const dynamic = 'force-dynamic';

export async function GET(req: Request): Promise<Response> {
  const logo = new URL(BRAND.logo, req.url).href;
  const logoWidth = 960;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#ffffff',
          borderBottom: '24px solid #3b82f6',
        }}
      >
        <div
          style={{
            width: logoWidth,
            height: Math.round(logoWidth / BRAND.logoAspect),
            backgroundImage: `url(${logo})`,
            backgroundSize: '100% 100%',
            backgroundRepeat: 'no-repeat',
          }}
        />
        <div
          style={{
            marginTop: 36,
            fontSize: 52,
            fontWeight: 600,
            color: '#0f0f0f',
            letterSpacing: -1,
          }}
        >
          {BRAND.tagline}
        </div>
      </div>
    ),
    {
      width: SITE_VISUAL.width,
      height: SITE_VISUAL.height,
      headers: { 'Cache-Control': 'public, max-age=3600' },
    },
  );
}
