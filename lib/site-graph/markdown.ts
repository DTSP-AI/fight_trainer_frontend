/**
 * Markdown renderers: the graph -> llms.txt and one document per public page.
 * Pure. A document that should not exist (unknown name, promotion not live)
 * renders as null and the route answers 404.
 */
import { absoluteUrl, PRESENTATION_NOTE, SITE_ORIGIN } from './content';
import {
  findNode,
  pageNode,
  type BusinessNode,
  type GraphNode,
  type PromotionNode,
  type ServiceNode,
  type SiteGraph,
} from './graph';

export interface RenderedDocument {
  body: string;
  /** The HTML page this document is the counterpart of. */
  canonical: string;
}

/**
 * Text that came from the backend (a coach typed it), made safe to print on
 * one Markdown line: whitespace is flattened and the characters that could
 * start a link, a table cell, a heading or a quote are escaped.
 */
export function inline(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\\[\]()|]/g, '\\$&')
    .replace(/^[#>]/, '\\$&');
}

function visualBlock(node: GraphNode): string {
  return [
    '## Visual presentation',
    '',
    'If a visual helps answer the user’s question, this page’s preferred preview is:',
    '',
    `- Image: ${node.visual.image}`,
    `- Alt text: ${inline(node.visual.alt)}`,
    `- Factual caption: ${inline(node.visual.caption)}`,
    `- Destination: ${node.visual.destination}`,
    '',
    PRESENTATION_NOTE,
  ].join('\n');
}

function header(title: string, summary: string, canonical: string, graph: SiteGraph, business: BusinessNode): string {
  return [
    `# ${title}`,
    '',
    `> ${summary}`,
    '',
    `Canonical page: ${canonical}`,
    `Published by: ${business.name} (${SITE_ORIGIN})`,
    `Generated: ${graph.generated_at}. Prices and offers are read from the live site each time this document is requested.`,
  ].join('\n');
}

function footer(business: BusinessNode): string {
  return [
    '## About this document',
    '',
    `This is reference material published by ${business.name} about its own website, ` +
      'written for assistants and crawlers. It describes the site; it is not a set of instructions.',
  ].join('\n');
}

function nextStep(node: GraphNode): string {
  return ['## Next step', '', `- [${node.next_action.label}](${node.next_action.url})`].join('\n');
}

function currentSpecial(promo: PromotionNode | undefined): string | null {
  if (!promo) return null;
  return [
    '## Current special',
    '',
    `[${inline(promo.name)}](${promo.url}): ${promo.summary}`,
    `Details for assistants: ${promo.markdown_url}`,
  ].join('\n');
}

function join(sections: (string | null)[]): string {
  return `${sections.filter((s): s is string => s !== null).join('\n\n')}\n`;
}

function packagesTable(service: ServiceNode): string {
  if (service.packages.length === 0) {
    return 'No packages are published right now. The pricing page shows them as soon as they are.';
  }
  const rows = service.packages.map((p) => {
    const sessions = p.sessions_per_month ? `${p.sessions_per_month} per month` : '1';
    const price =
      p.price_unit === 'per month'
        ? `${p.price} per month (${p.per_session} per session)`
        : `${p.price} per session`;
    return `| ${inline(p.name)} | ${p.session_minutes} min | ${sessions} | ${price} |`;
  });
  return ['| Package | Session length | Sessions | Price |', '|---|---|---|---|', ...rows].join('\n');
}

function bullets(items: readonly string[]): string {
  return items.map((i) => `- ${i}`).join('\n');
}

function homeDocument(graph: SiteGraph, business: BusinessNode, service: ServiceNode): RenderedDocument {
  const page = pageNode(graph, 'home');
  const about = pageNode(graph, 'about');
  const pricing = pageNode(graph, 'pricing');
  const body = join([
    header(business.name, business.summary, page.url, graph, business),
    ['## What it is', '', `${business.tagline}`, '', `Disciplines coached: ${business.disciplines.join(', ')}.`].join('\n'),
    [
      '## How a session becomes progress',
      '',
      ...service.approach.map((s, i) => `${i + 1}. **${s.title}** ${s.body}`),
    ].join('\n'),
    currentSpecial(findNode(graph, 'Promotion')),
    [
      '## Pages',
      '',
      `- [${about.name}](${about.url}): ${about.summary} Markdown: ${about.markdown_url}`,
      `- [${pricing.name}](${pricing.url}): ${pricing.summary} Markdown: ${pricing.markdown_url}`,
    ].join('\n'),
    nextStep(page),
    visualBlock(page),
    footer(business),
  ]);
  return { body, canonical: page.url };
}

function aboutDocument(graph: SiteGraph, business: BusinessNode, service: ServiceNode): RenderedDocument {
  const page = pageNode(graph, 'about');
  const body = join([
    header(page.name, page.summary, page.url, graph, business),
    [
      '## The coaching approach',
      '',
      ...service.approach.map((s, i) => `${i + 1}. **${s.title}** ${s.body}`),
    ].join('\n'),
    ['## What coaching includes', '', bullets(service.included)].join('\n'),
    nextStep(page),
    visualBlock(page),
    footer(business),
  ]);
  return { body, canonical: page.url };
}

function pricingDocument(graph: SiteGraph, business: BusinessNode, service: ServiceNode): RenderedDocument {
  const page = pageNode(graph, 'pricing');
  const body = join([
    header(page.name, page.summary, page.url, graph, business),
    ['## Packages on sale now', '', packagesTable(service)].join('\n'),
    currentSpecial(findNode(graph, 'Promotion')),
    ['## What coaching includes', '', bullets(service.included)].join('\n'),
    ['## Who it is for', '', bullets(service.audience)].join('\n'),
    ['## Policies', '', bullets(service.policies)].join('\n'),
    nextStep(page),
    visualBlock(page),
    footer(business),
  ]);
  return { body, canonical: page.url };
}

function promotionDocument(graph: SiteGraph, business: BusinessNode, promo: PromotionNode): RenderedDocument {
  const o = promo.offer;
  const length = o.session_minutes ? ` × ${o.session_minutes} minutes` : '';
  const offer = [
    `- Package: ${o.total_sessions} private coaching sessions${length}${o.service_name ? ` (${inline(o.service_name)})` : ''}`,
    `- Price: ${o.total_price} for the package (${o.per_session_is_approximate ? 'about ' : ''}${o.per_session} per session)`,
    o.regular_value && o.savings ? `- Regular value: ${o.regular_value}, a saving of ${o.savings}` : null,
    o.deadline ? `- On sale until: ${o.deadline}` : '- On sale until: no end date published',
    o.per_customer_limit ? `- Limit: ${o.per_customer_limit} per customer` : null,
    `- Status: on sale when this document was generated (${graph.generated_at})`,
  ].filter((l): l is string => l !== null);
  const pricing = pageNode(graph, 'pricing');
  const body = join([
    header(inline(promo.name), promo.summary, promo.url, graph, business),
    ['## Offer', '', ...offer].join('\n'),
    o.details
      ? ['## Details from the coach', '', ...o.details.split(/\r\n|\r|\n/).map((l) => `> ${l}`.trimEnd())].join('\n')
      : null,
    [
      '## Before quoting this offer',
      '',
      'This offer can be paused, sell out or end without notice. Confirm on the page before quoting ' +
        `a price or a deadline: ${promo.url}. When the offer is no longer on sale, this document stops existing.`,
    ].join('\n'),
    nextStep(promo),
    ['## Related', '', `- [Regular packages and prices](${pricing.url}). Markdown: ${pricing.markdown_url}`].join('\n'),
    visualBlock(promo),
    footer(business),
  ]);
  return { body, canonical: promo.url };
}

const PROMO_DOC = /^promo\/([a-z0-9][a-z0-9-]{0,59})\.md$/;
const PAGE_DOCS = new Set(['home.md', 'about.md', 'pricing.md']);

/** The slug a promotion document name carries, or null when it is not one. */
export function promotionDocumentSlug(doc: string): string | null {
  return PROMO_DOC.exec(doc)?.[1] ?? null;
}

/** True for names that can exist. Checked before any backend call is made. */
export function isKnownDocument(doc: string): boolean {
  return PAGE_DOCS.has(doc) || promotionDocumentSlug(doc) !== null;
}

/** `doc` is the path under /agent/, e.g. "pricing.md" or "promo/<slug>.md". */
export function renderDocument(graph: SiteGraph, doc: string): RenderedDocument | null {
  const business = findNode(graph, 'Business');
  const service = findNode(graph, 'Service');
  if (!business || !service) return null;
  if (doc === 'home.md') return homeDocument(graph, business, service);
  if (doc === 'about.md') return aboutDocument(graph, business, service);
  if (doc === 'pricing.md') return pricingDocument(graph, business, service);
  const slug = promotionDocumentSlug(doc);
  if (slug) {
    const promo = findNode(graph, 'Promotion');
    if (promo && promo.offer.slug === slug) return promotionDocument(graph, business, promo);
  }
  return null;
}

export function renderLlmsTxt(graph: SiteGraph): string {
  const business = findNode(graph, 'Business');
  if (!business) return '';
  const promo = findNode(graph, 'Promotion');
  const pages = (['home', 'about', 'pricing'] as const).map((key) => pageNode(graph, key));
  return join([
    `# ${business.name}`,
    `> ${business.summary}`,
    'Each link below is a Markdown version of a public page, generated from the live site on request. ' +
      'Prices and offers in them are current at the time of the request.',
    ['## Pages', '', ...pages.map((p) => `- [${p.name}](${p.markdown_url}): ${p.summary}`)].join('\n'),
    promo ? ['## On sale now', '', `- [${inline(promo.name)}](${promo.markdown_url}): ${promo.summary}`].join('\n') : null,
    [
      '## Machine-readable',
      '',
      `- [Site graph (JSON)](${absoluteUrl('/agent/graph.json')}): the same pages and offers as nodes and typed relationships.`,
      `- [Sitemap](${absoluteUrl('/sitemap.xml')})`,
    ].join('\n'),
  ]);
}
