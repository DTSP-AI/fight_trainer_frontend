/**
 * The public agent graph: content model + live facts -> nodes and typed edges.
 * Pure. Called per request by the routes and by the renderers.
 */
import {
  absoluteUrl,
  APPROACH_STEPS,
  BUSINESS,
  GRAPH_VERSION,
  PAGES,
  SERVICE,
  SITE_VISUAL,
  SPORTS,
  type PageKey,
} from './content';
import type { LiveFacts, PackageFact, PromotionFact } from './live';

export interface Visual {
  image: string;
  alt: string;
  caption: string;
  /** The page this image represents. */
  destination: string;
}

export interface NextAction {
  label: string;
  url: string;
}

interface NodeBase {
  id: string;
  name: string;
  summary: string;
  /** Canonical HTML page. */
  url: string;
  /** Markdown counterpart, when the node has one. */
  markdown_url: string | null;
  visual: Visual;
  next_action: NextAction;
}

export interface BusinessNode extends NodeBase {
  type: 'Business';
  tagline: string;
  disciplines: string[];
}

export interface PageNode extends NodeBase {
  type: 'Page';
  key: PageKey;
}

export interface ServiceNode extends NodeBase {
  type: 'Service';
  included: string[];
  audience: string[];
  policies: string[];
  approach: { title: string; body: string }[];
  packages: PackageFact[];
}

export interface PromotionNode extends NodeBase {
  type: 'Promotion';
  offer: PromotionFact;
}

export type GraphNode = BusinessNode | PageNode | ServiceNode | PromotionNode;

export type EdgeType = 'offers' | 'explains' | 'publishes' | 'describes' | 'applies_to';

export interface GraphEdge {
  from: string;
  type: EdgeType;
  to: string;
}

export interface SiteGraph {
  version: string;
  generated_at: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

function siteVisual(destinationPath: string): Visual {
  return {
    image: absoluteUrl(SITE_VISUAL.path),
    alt: SITE_VISUAL.alt,
    caption: SITE_VISUAL.caption,
    destination: absoluteUrl(destinationPath),
  };
}

export function promotionPath(slug: string): string {
  return `/promo/${slug}`;
}

export function promotionMarkdownPath(slug: string): string {
  return `/agent/promo/${slug}.md`;
}

export function promotionImagePath(slug: string): string {
  return `/promo/${slug}/image`;
}

/** The 1200x630 link-preview card drawn from the live promotion. */
export function promotionCardPath(slug: string): string {
  return `/promo/${slug}/card`;
}

function promotionSummary(p: PromotionFact): string {
  const length = p.session_minutes ? ` ${p.session_minutes}-minute` : '';
  const parts = [
    `${p.total_sessions}${length} private coaching sessions for ${p.total_price}`,
  ];
  if (p.savings && p.regular_value) {
    parts.push(`regular value ${p.regular_value}, a saving of ${p.savings}`);
  }
  if (p.deadline) parts.push(`on sale until ${p.deadline}`);
  return `${parts.join('; ')}.`;
}

function promotionNode(p: PromotionFact): PromotionNode {
  const url = absoluteUrl(promotionPath(p.slug));
  return {
    id: `promotion:${p.slug}`,
    type: 'Promotion',
    name: p.title,
    summary: promotionSummary(p),
    url,
    markdown_url: absoluteUrl(promotionMarkdownPath(p.slug)),
    visual: p.has_image
      ? {
          image: absoluteUrl(promotionImagePath(p.slug)),
          alt: `Promotion graphic for “${p.title}”`,
          caption: `${p.title}: ${p.total_sessions} sessions for ${p.total_price}${
            p.deadline ? `, until ${p.deadline}` : ''
          }.`,
          destination: url,
        }
      : siteVisual(promotionPath(p.slug)),
    next_action: { label: `Buy this package for ${p.total_price}`, url },
    offer: p,
  };
}

export function buildGraph(live: LiveFacts, now: Date = new Date()): SiteGraph {
  const pages: PageNode[] = Object.values(PAGES).map((page) => ({
    id: page.id,
    type: 'Page',
    key: page.key,
    name: page.heading,
    summary: page.summary,
    url: absoluteUrl(page.path),
    markdown_url: absoluteUrl(page.markdownPath),
    visual: siteVisual(page.path),
    next_action: { label: page.nextAction.label, url: absoluteUrl(page.nextAction.path) },
  }));

  const business: BusinessNode = {
    id: BUSINESS.id,
    type: 'Business',
    name: BUSINESS.name,
    tagline: BUSINESS.tagline,
    summary: BUSINESS.summary,
    disciplines: [...SPORTS],
    url: absoluteUrl('/'),
    markdown_url: absoluteUrl(PAGES.home.markdownPath),
    visual: siteVisual('/'),
    next_action: {
      label: PAGES.home.nextAction.label,
      url: absoluteUrl(PAGES.home.nextAction.path),
    },
  };

  const service: ServiceNode = {
    id: SERVICE.id,
    type: 'Service',
    name: SERVICE.name,
    summary: SERVICE.summary,
    url: absoluteUrl(PAGES.pricing.path),
    markdown_url: absoluteUrl(PAGES.pricing.markdownPath),
    visual: siteVisual(PAGES.pricing.path),
    next_action: {
      label: PAGES.pricing.nextAction.label,
      url: absoluteUrl(PAGES.pricing.nextAction.path),
    },
    included: [...SERVICE.included],
    audience: [...SERVICE.audience],
    policies: [...SERVICE.policies],
    approach: APPROACH_STEPS.map((s) => ({ ...s })),
    packages: live.packages,
  };

  const nodes: GraphNode[] = [business, service, ...pages];
  const edges: GraphEdge[] = [
    { from: business.id, type: 'offers', to: service.id },
    { from: business.id, type: 'publishes', to: PAGES.home.id },
    { from: business.id, type: 'publishes', to: PAGES.about.id },
    { from: business.id, type: 'publishes', to: PAGES.pricing.id },
    { from: PAGES.about.id, type: 'explains', to: service.id },
    { from: PAGES.pricing.id, type: 'describes', to: service.id },
  ];

  if (live.promotion) {
    const promo = promotionNode(live.promotion);
    nodes.push(promo);
    edges.push(
      { from: business.id, type: 'publishes', to: promo.id },
      { from: promo.id, type: 'applies_to', to: service.id },
    );
  }

  return { version: GRAPH_VERSION, generated_at: now.toISOString(), nodes, edges };
}

export function findNode<T extends GraphNode['type']>(
  graph: SiteGraph,
  type: T,
): Extract<GraphNode, { type: T }> | undefined {
  return graph.nodes.find((n): n is Extract<GraphNode, { type: T }> => n.type === type);
}

export function pageNode(graph: SiteGraph, key: PageKey): PageNode {
  const node = graph.nodes.find((n): n is PageNode => n.type === 'Page' && n.key === key);
  if (!node) throw new Error(`page node missing: ${key}`);
  return node;
}
