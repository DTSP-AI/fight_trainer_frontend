/**
 * Next `Metadata` for the public pages, from the content model. Relative URLs
 * resolve against `metadataBase` (the configured origin), set once in the root.
 */
import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';
import { CARD_SIZE, promotionCardAlt } from './card';
import { PAGES, SITE_ORIGIN, SITE_VISUAL, type PageKey } from './content';
import { promotionCardPath, promotionMarkdownPath, promotionPath } from './graph';
import type { PromotionFact } from './live';

const SITE_IMAGE = {
  url: SITE_VISUAL.path,
  width: SITE_VISUAL.width,
  height: SITE_VISUAL.height,
  alt: SITE_VISUAL.alt,
};

function social(
  title: string,
  description: string,
  path: string,
  image: { url: string; alt: string; width?: number; height?: number },
): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: {
      type: 'website',
      siteName: BRAND.name,
      title,
      description,
      url: path,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}

export function rootMetadata(): Metadata {
  return {
    metadataBase: new URL(SITE_ORIGIN),
    title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
    description: BRAND.tagline,
    applicationName: BRAND.name,
    authors: [{ name: BRAND.name }],
    manifest: '/manifest.webmanifest',
  };
}

export function pageMetadata(key: PageKey): Metadata {
  const page = PAGES[key];
  const socialTitle = page.title ? `${page.title} · ${BRAND.name}` : BRAND.name;
  return {
    ...(page.title ? { title: page.title } : {}),
    description: page.description,
    alternates: {
      canonical: page.path,
      types: { 'text/markdown': page.markdownPath },
    },
    ...social(socialTitle, page.description, page.path, SITE_IMAGE),
  };
}

/** One sentence of real terms, for descriptions and link previews. */
export function promotionDescription(p: PromotionFact): string {
  const length = p.session_minutes ? ` ${p.session_minutes}-minute` : '';
  const saving = p.savings ? ` (save ${p.savings})` : '';
  const until = p.deadline ? ` On sale until ${p.deadline}.` : '';
  return `${p.total_sessions}${length} private coaching sessions for ${p.total_price}${saving}.${until}`;
}

/**
 * Metadata for a promotion page. `fact` is null when the promotion exists but
 * is not live: the page still renders for a buyer returning from checkout, but
 * it advertises nothing and asks not to be indexed.
 */
export function promotionMetadata(fact: PromotionFact | null, title: string): Metadata {
  if (!fact) return { title, robots: { index: false, follow: true } };
  const description = promotionDescription(fact);
  const path = promotionPath(fact.slug);
  return {
    title: fact.title,
    description,
    alternates: {
      canonical: path,
      types: { 'text/markdown': promotionMarkdownPath(fact.slug) },
    },
    ...social(`${fact.title} · ${BRAND.name}`, description, path, promotionCard(fact)),
  };
}

/** The link-preview card for a live promotion, sized for Open Graph. */
function promotionCard(fact: PromotionFact) {
  return { url: promotionCardPath(fact.slug), ...CARD_SIZE, alt: promotionCardAlt(fact) };
}

/**
 * Home page metadata. While a promotion is live, the link preview (Open Graph
 * and Twitter) advertises it, so pasting the site's address into a message
 * shows the current special. The page's own title, description and canonical
 * stay the home page's. `fact` is null when nothing is live or the backend
 * could not be asked: the preview is then the site's own.
 */
export function homeMetadata(fact: PromotionFact | null): Metadata {
  const base = pageMetadata('home');
  if (!fact) return base;
  const page = PAGES.home;
  return {
    ...base,
    ...social(`${fact.title} · ${BRAND.name}`, promotionDescription(fact), page.path, promotionCard(fact)),
  };
}
