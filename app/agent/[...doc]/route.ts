import { buildGraph } from '@/lib/site-graph/graph';
import { loadLiveFacts, loadLiveFactsForPromotion } from '@/lib/site-graph/live';
import { isKnownDocument, promotionDocumentSlug, renderDocument } from '@/lib/site-graph/markdown';
import { agentHeaders, notFound, unavailable } from '@/lib/site-graph/respond';

/**
 * /agent/* — the public pages as Markdown, and the site graph as JSON.
 *
 *   /agent/home.md | about.md | pricing.md
 *   /agent/promo/<slug>.md   only while that promotion is live
 *   /agent/graph.json
 *
 * Everything is rendered per request from lib/site-graph; see
 * docs/agent-surface/SPEC.md.
 */
export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ doc: string[] }> },
): Promise<Response> {
  const doc = (await params).doc.join('/');

  if (doc === 'graph.json') {
    const live = await loadLiveFacts();
    if (!live.available) return unavailable();
    return new Response(`${JSON.stringify(buildGraph(live), null, 2)}\n`, {
      headers: agentHeaders('application/json; charset=utf-8'),
    });
  }

  // Unknown names cost nothing: no backend call is made for them.
  if (!isKnownDocument(doc)) return notFound();

  // A promotion document is checked against that promotion, not against the
  // one the home page happens to be showing.
  const slug = promotionDocumentSlug(doc);
  const live = slug ? await loadLiveFactsForPromotion(slug) : await loadLiveFacts();
  if (!live.available) return unavailable();
  const rendered = renderDocument(buildGraph(live), doc);
  if (!rendered) return notFound();
  return new Response(rendered.body, {
    headers: agentHeaders('text/markdown; charset=utf-8', rendered.canonical),
  });
}
