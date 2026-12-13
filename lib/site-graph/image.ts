/**
 * Where a promotion graphic may be fetched from, and what may be relayed. The
 * promotion image route fetches a URL stored in the database, so the
 * destination is pinned here: an object in the public offer-images bucket on
 * the one configured storage host, over https, and nothing else.
 */
const OFFER_IMAGES_PREFIX = '/storage/v1/object/public/offer-images/';

/** Encoded separators and dot segments have no business in an object path. */
const ENCODED_SEGMENT = /%2f|%5c|%2e|\\/i;

export function storedImageUrl(
  imageUrl: string | null | undefined,
  storageOrigin: string | undefined,
): URL | null {
  if (!imageUrl || !storageOrigin) return null;
  let url: URL;
  let allowed: URL;
  try {
    url = new URL(imageUrl);
    allowed = new URL(storageOrigin);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || allowed.protocol !== 'https:') return null;
  if (url.host !== allowed.host || url.username || url.password) return null;
  // `new URL` has already resolved plain dot segments, so a path that climbed
  // out of the bucket no longer starts with the prefix.
  if (!url.pathname.startsWith(OFFER_IMAGES_PREFIX)) return null;
  if (ENCODED_SEGMENT.test(imageUrl) || url.pathname.includes('//')) return null;
  return url;
}

const RELAYABLE = new Set(['image/png', 'image/jpeg', 'image/webp']);

/** Raster formats only: an SVG served from this origin could carry script. */
export function isRelayableImageType(contentType: string): boolean {
  return RELAYABLE.has((contentType.split(';')[0] ?? '').trim().toLowerCase());
}
