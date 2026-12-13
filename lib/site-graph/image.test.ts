import { describe, expect, it } from 'vitest';
import { isRelayableImageType, storedImageUrl } from './image';

const STORAGE = 'https://abcdefgh.supabase.co';

describe('promotion image source', () => {
  it('accepts a public object on the configured storage host', () => {
    const url = `${STORAGE}/storage/v1/object/public/offer-images/t/promo.png`;
    expect(storedImageUrl(url, STORAGE)?.href).toBe(url);
  });

  it.each([
    ['another host', 'https://evil.example/storage/v1/object/public/offer-images/x.png'],
    ['a lookalike host', 'https://abcdefgh.supabase.co.evil.example/storage/v1/object/public/offer-images/x.png'],
    ['plain http', 'http://abcdefgh.supabase.co/storage/v1/object/public/offer-images/x.png'],
    ['a non-public storage path', `${STORAGE}/storage/v1/object/sign/x.png`],
    ['another public bucket', `${STORAGE}/storage/v1/object/public/avatars/x.png`],
    ['an encoded slash', `${STORAGE}/storage/v1/object/public/offer-images/..%2f..%2fsign/x`],
    ['an encoded dot segment', `${STORAGE}/storage/v1/object/public/offer-images/%2e%2e%2fauthenticated/x`],
    ['an encoded backslash', `${STORAGE}/storage/v1/object/public/offer-images/a%5cb.png`],
    ['a doubled slash', `${STORAGE}/storage/v1/object/public/offer-images//x.png`],
    ['a dot segment', `${STORAGE}/storage/v1/object/public/offer-images/../avatars/x.png`],
    ['another API on the host', `${STORAGE}/rest/v1/students`],
    ['credentials in the URL', 'https://user:pw@abcdefgh.supabase.co/storage/v1/object/public/offer-images/x.png'],
    ['an internal address', 'http://169.254.169.254/latest/meta-data'],
    ['not a URL', 'promo.png'],
  ])('refuses %s', (_name, url) => {
    expect(storedImageUrl(url, STORAGE)).toBeNull();
  });

  it('refuses everything when storage is not configured', () => {
    expect(storedImageUrl(`${STORAGE}/storage/v1/object/public/offer-images/x.png`, undefined)).toBeNull();
    expect(storedImageUrl(null, STORAGE)).toBeNull();
  });
});

describe('relayed image types', () => {
  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/png; charset=binary'])('relays %s', (type) => {
    expect(isRelayableImageType(type)).toBe(true);
  });

  it.each(['image/svg+xml', 'text/html', 'application/octet-stream', ''])('refuses %s', (type) => {
    expect(isRelayableImageType(type)).toBe(false);
  });
});
