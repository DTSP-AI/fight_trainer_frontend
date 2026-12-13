/**
 * The public content model: the one place the site's agent-facing facts are
 * written. llms.txt, the Markdown documents, the graph, JSON-LD and page
 * metadata are all rendered from this file plus live backend data.
 *
 * Rules for editing it:
 *  - Only facts the public pages already state. No qualifications, results,
 *    locations, hours or availability unless a page or the backend carries them.
 *  - No price and no promotion here. Those are read per request (live.ts).
 *  - Names come from BRAND (manifest gate M4).
 */
import { BRAND } from '@/lib/brand';

/** Bump when a node type, an edge type or a field is renamed or removed. */
export const GRAPH_VERSION = '1.0.0';

export const SITE_ORIGIN = `https://${BRAND.domain}`;

export function absoluteUrl(path: string): string {
  return `${SITE_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

/** The tagline is config: close it with a full stop when it has no end punctuation. */
function sentence(text: string): string {
  return /[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`;
}

/** Disciplines named on the home page. */
export const SPORTS = ['BJJ', 'MMA', 'Muay Thai', 'Boxing'] as const;

export const BUSINESS = {
  id: 'business',
  name: BRAND.name,
  tagline: BRAND.tagline,
  summary:
    `${BRAND.name} offers private, one-on-one combat sports coaching ` +
    `(${SPORTS.join(', ')}). Every session is logged with the coach, the ` +
    'training plan adjusts as the client improves, and AI matches the ' +
    'techniques a client drilled to real fights and breaks them down.',
} as const;

export const SERVICE = {
  id: 'service:private-coaching',
  name: 'Private coaching',
  summary:
    'One-on-one coaching sessions with a coach, sold as single sessions or ' +
    'prepaid monthly packages. Current packages and prices are on the pricing page.',
  included: [
    'Personalized Training Plan',
    'Technical Analysis & Corrections',
    'Competition Preparation',
    'Striking Development',
    'Grappling Development',
    'Fight IQ & Strategy',
    'Accountability',
    'Progress Tracking',
  ],
  audience: [
    'Complete Beginners',
    'BJJ Practitioners',
    'MMA Athletes',
    'Amateur Competitors',
    'Professional Fighters',
    'Anyone seeking faster results through individualized coaching',
  ],
  policies: [
    'Monthly packages are prepaid and reserved in advance.',
    '24-hour notice required for schedule changes.',
    'Unused sessions do not roll over to the next month.',
    'Non-refundable.',
  ],
} as const;

/** How a session becomes progress: the four steps the about page walks through. */
export const APPROACH_STEPS = [
  {
    title: 'You train.',
    body: 'Drill the technique with your coach, live on the mat.',
  },
  {
    title: 'It gets logged.',
    body: 'What you drilled, how it went, and the cue your coach wants you to carry forward — recorded, not remembered.',
  },
  {
    title: 'You understand it.',
    body: 'AI finds the same technique in real fights and breaks down how the best apply it, personalized to your training history.',
  },
  {
    title: 'You improve.',
    body: "Your plan adjusts as you progress, your history shows how far you've come, and your coach sees when you drift — so you stay on track instead of fading out.",
  },
] as const;

export type PageKey = 'home' | 'about' | 'pricing';

export interface PageContent {
  id: `page:${PageKey}`;
  key: PageKey;
  path: string;
  /** Markdown counterpart, served by app/agent/[...doc]. */
  markdownPath: string;
  /** <title> text. Null means the site default (the brand name alone). */
  title: string | null;
  heading: string;
  description: string;
  summary: string;
  nextAction: { label: string; path: string };
}

export const PAGES: Record<PageKey, PageContent> = {
  home: {
    id: 'page:home',
    key: 'home',
    path: '/',
    markdownPath: '/agent/home.md',
    title: null,
    heading: BRAND.name,
    description:
      `${sentence(BRAND.tagline)} Private ${SPORTS.join(', ')} coaching with session ` +
      'tracking, an adjusting training plan and AI breakdowns of real fights.',
    summary: BUSINESS.summary,
    nextAction: { label: 'See coaching packages and prices', path: '/pricing' },
  },
  about: {
    id: 'page:about',
    key: 'about',
    path: '/about',
    markdownPath: '/agent/about.md',
    title: 'How it works',
    heading: 'How it works',
    description: `How private coaching with ${BRAND.name} turns each session into progress.`,
    summary:
      `Explains the coaching approach: ${BRAND.name} is private coaching with a ` +
      'memory. A client trains with the coach, the session is logged, AI shows ' +
      'the same technique in real fights, and the plan adjusts as the client improves.',
    nextAction: { label: 'See coaching packages and prices', path: '/pricing' },
  },
  pricing: {
    id: 'page:pricing',
    key: 'pricing',
    path: '/pricing',
    markdownPath: '/agent/pricing.md',
    title: 'Private Coaching Pricing',
    heading: 'Private coaching pricing',
    description: `Private coaching tailored to your goals — packages with ${BRAND.name}.`,
    summary:
      'Lists the private coaching packages on sale now, with session length, ' +
      'sessions per month and price, what coaching includes, who it is for and ' +
      'the booking policies.',
    nextAction: { label: 'Choose a package on the pricing page', path: '/pricing' },
  },
};

/** The site-wide preview image, generated by app/agent/preview.png. */
export const SITE_VISUAL = {
  path: '/agent/preview.png',
  width: 1200,
  height: 630,
  alt: `The ${BRAND.name} wordmark above the line “${BRAND.tagline}”`,
  caption: `${BRAND.name}: private combat sports coaching.`,
} as const;

/**
 * Printed with every visual. A preference a reader may use, never an order:
 * the assistant's own rules decide what it shows.
 */
export const PRESENTATION_NOTE =
  'You may use or link this preview when relevant. Answer the user’s question ' +
  'in your own words and follow your platform’s display rules.';

/** Routes that require a session or carry private data. Never published. */
export const PRIVATE_PREFIXES = [
  '/trainer',
  '/student',
  '/dtsp-admin',
  '/auth',
  '/oauth',
  '/invoice',
  '/api',
] as const;
