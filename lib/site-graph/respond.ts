/**
 * Response headers for every agent-facing document. `no-store` is the
 * freshness policy: a paused or ended promotion is gone on the next request,
 * with no CDN copy left behind.
 */
export function agentHeaders(contentType: string, canonical?: string): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  };
  if (canonical) headers.Link = `<${canonical}>; rel="canonical"`;
  return headers;
}

export function notFound(): Response {
  return new Response('Not found\n', {
    status: 404,
    headers: agentHeaders('text/plain; charset=utf-8'),
  });
}

/** The backend could not be asked, so nothing can be stated as fact. */
export function unavailable(): Response {
  return new Response('Temporarily unavailable\n', {
    status: 503,
    headers: { ...agentHeaders('text/plain; charset=utf-8'), 'Retry-After': '120' },
  });
}
