import { buildGraph } from '@/lib/site-graph/graph';
import { loadLiveFacts } from '@/lib/site-graph/live';
import { renderLlmsTxt } from '@/lib/site-graph/markdown';
import { agentHeaders, unavailable } from '@/lib/site-graph/respond';

/**
 * /llms.txt — a short index of the site's Markdown documents for assistants.
 * A discovery convenience, not something any crawler is guaranteed to read.
 * Built per request so a promotion appears only while it is live.
 */
export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const live = await loadLiveFacts();
  if (!live.available) return unavailable();
  return new Response(renderLlmsTxt(buildGraph(live)), {
    headers: agentHeaders('text/plain; charset=utf-8'),
  });
}
