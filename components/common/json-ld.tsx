import { serializeJsonLd } from '@/lib/site-graph/jsonld';

/** One schema.org block. Server-rendered so crawlers that do not run scripts still read it. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
