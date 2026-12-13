import { buildGraph } from '@/lib/site-graph/graph';
import { loadLiveFacts, loadLiveFactsForPromotion } from '@/lib/site-graph/live';
import { renderDocument } from '@/lib/site-graph/markdown';
import { agentHeaders, notFound } from '@/lib/site-graph/respond';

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

const PROMO_DOC = /^promo\/([^/]+)\.md$/;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ doc: string[] }> },
): Promise<Response> {
  const doc = (await params).doc.join('/');

  if (doc === 'graph.json') {
    const graph = buildGraph(await loadLiveFacts());
    return new Response(`${JSON.stringify(graph, null, 2)}\n`, {
      headers: agentHeaders('application/json; charset=utf-8'),
    });
  }

  // A promotion document is checked against that promotion, not against the
  // one the home page happens to be showing.
  const slug = PROMO_DOC.exec(doc)?.[1];
  const live = slug ? await loadLiveFactsForPromotion(slug) : await loadLiveFacts();
  const rendered = renderDocument(buildGraph(live), doc);
  if (!rendered) return notFound();
  return new Response(rendered.body, {
    headers: agentHeaders('text/markdown; charset=utf-8', rendered.canonical),
  });
}
