/**
 * Where a promotion graphic may be fetched from. The promotion image route
 * fetches a URL stored in the database, so the destination is pinned here: a
 * public object on the one configured storage host, over https, and nothing else.
 */
const PUBLIC_OBJECT_PREFIX = '/storage/v1/object/public/';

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
  if (!url.pathname.startsWith(PUBLIC_OBJECT_PREFIX)) return null;
  return url;
}
