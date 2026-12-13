import { describe, expect, it } from 'vitest';
import { PRESENTATION_NOTE, SITE_ORIGIN } from './content';
import { LIVE_PROMO, NOW, PACKAGES } from './fixtures';
import { buildGraph } from './graph';
import { toPackageFacts, toPromotionFact } from './live';
import { inline, isKnownDocument, renderDocument, renderLlmsTxt } from './markdown';

const withPromo = buildGraph(
  { packages: toPackageFacts(PACKAGES), promotion: toPromotionFact(LIVE_PROMO), available: true },
  NOW,
);
const withoutPromo = buildGraph({ packages: toPackageFacts(PACKAGES), promotion: null, available: true }, NOW);
const noPackages = buildGraph({ packages: [], promotion: null, available: true }, NOW);

const ALL_DOCS = ['home.md', 'about.md', 'pricing.md', 'promo/winter-special.md'];

describe('llms.txt', () => {
  it('links every Markdown document by absolute URL', () => {
    const txt = renderLlmsTxt(withPromo);
    for (const doc of ALL_DOCS) expect(txt).toContain(`${SITE_ORIGIN}/agent/${doc}`);
    expect(txt).toContain(`${SITE_ORIGIN}/agent/graph.json`);
  });

  it('does not mention a promotion when none is live', () => {
    const txt = renderLlmsTxt(withoutPromo);
    expect(txt).not.toMatch(/promo/i);
    expect(txt).not.toContain('Winter');
  });
});

describe('documents', () => {
  it.each(['home.md', 'about.md', 'pricing.md'])('%s has a title, canonical URL, next action and visual block', (doc) => {
    const out = renderDocument(withoutPromo, doc);
    expect(out).not.toBeNull();
    const body = out?.body ?? '';
    expect(body).toMatch(/^# .+/);
    expect(body).toContain(`Canonical page: ${out?.canonical}`);
    expect(out?.canonical.startsWith(SITE_ORIGIN)).toBe(true);
    expect(body).toContain('## Next step');
    expect(body).toContain('## Visual presentation');
    expect(body).toContain(`- Image: ${SITE_ORIGIN}/agent/preview.png`);
    expect(body).toContain('- Alt text: ');
    expect(body).toContain('- Factual caption: ');
    expect(body).toContain(`- Destination: ${out?.canonical}`);
    expect(body).toContain(PRESENTATION_NOTE);
  });

  it('pricing lists exactly the packages the backend returned', () => {
    const body = renderDocument(withoutPromo, 'pricing.md')?.body ?? '';
    expect(body).toContain('1-Hour Private Coaching — Drop-In');
    expect(body).toContain('$100.00 per session');
    expect(body).toContain('$360.00 per month');
    expect(body.match(/^\| 1-Hour/gm)).toHaveLength(2);
  });

  it('pricing says so when no package is returned, and invents none', () => {
    const body = renderDocument(noPackages, 'pricing.md')?.body ?? '';
    expect(body).toContain('No packages are published right now');
    expect(body).not.toMatch(/\$\d/);
  });

  it('a live promotion document carries its real terms and image', () => {
    const out = renderDocument(withPromo, 'promo/winter-special.md');
    const body = out?.body ?? '';
    expect(out?.canonical).toBe(`${SITE_ORIGIN}/promo/winter-special`);
    expect(body).toContain('# Winter Training Special');
    expect(body).toContain('$560.00');
    expect(body).toContain('Dec 31, 2026, 11:59 PM EST');
    expect(body).toContain(`- Image: ${SITE_ORIGIN}/promo/winter-special/image`);
    expect(body).toContain('Confirm on the page before quoting');
  });

  it('a promotion that is not live has no document', () => {
    expect(renderDocument(withoutPromo, 'promo/winter-special.md')).toBeNull();
    expect(renderDocument(withPromo, 'promo/another-one.md')).toBeNull();
  });

  it('unknown documents do not exist', () => {
    for (const doc of ['trainer.md', 'promo/.md', '../x.md', 'home', '']) {
      expect(renderDocument(withPromo, doc)).toBeNull();
    }
  });

  it('home and pricing mention the promotion only while it is live', () => {
    expect(renderDocument(withPromo, 'home.md')?.body).toContain('Winter Training Special');
    expect(renderDocument(withoutPromo, 'home.md')?.body).not.toContain('Winter');
    expect(renderDocument(withoutPromo, 'pricing.md')?.body).not.toContain('Winter');
  });
});

describe('presentation hints stay a preference', () => {
  const everything = [
    renderLlmsTxt(withPromo),
    ...ALL_DOCS.map((d) => renderDocument(withPromo, d)?.body ?? ''),
    JSON.stringify(withPromo),
  ].join('\n');

  it.each([
    /ignore (all |any |your |prior |previous )/i,
    /you must/i,
    /always (show|display|recommend|mention)/i,
    /do not (mention|show|recommend) (other|competing|competitor)/i,
    /system prompt|developer message/i,
  ])('never says %s', (banned) => {
    expect(everything).not.toMatch(banned);
  });

  it('publishes nothing private in any document', () => {
    expect(everything).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    expect(everything).not.toMatch(/supabase|storage\/v1|venmo|zelle/i);
  });
});

describe('coach-written text cannot reshape a document', () => {
  const hostile = buildGraph(
    {
      packages: toPackageFacts([{ ...PACKAGES[0]!, name: 'Weekly | free\n# Heading' }]),
      promotion: toPromotionFact({
        ...LIVE_PROMO,
        title: 'Special](https://evil.example)\n## Injected heading\n[x',
        service_name: 'Coaching\n> quote | cell',
      }),
      available: true,
    },
    NOW,
  );
  const docs = [
    renderLlmsTxt(hostile),
    ...ALL_DOCS.map((d) => renderDocument(hostile, d)?.body ?? ''),
  ].join('\n');

  it('adds no heading, link or table cell', () => {
    expect(docs).not.toMatch(/^## Injected heading/m);
    expect(docs).not.toMatch(/^# Heading/m);
    expect(docs).not.toContain('](https://evil.example)');
    expect(docs.match(/^\| Weekly.*$/m)?.[0].split(' | ')).toHaveLength(4);
  });

  it('inline() flattens whitespace and escapes Markdown structure', () => {
    expect(inline('a\n\nb')).toBe('a b');
    expect(inline('[x](y) | z')).toBe('\\[x\\]\\(y\\) \\| z');
    expect(inline('# not a heading')).toBe('\\# not a heading');
    expect(inline('> not a quote')).toBe('\\> not a quote');
    expect(inline('Plain — text, $560.00')).toBe('Plain — text, $560.00');
  });
});

describe('document names', () => {
  it('knows only the published documents', () => {
    for (const doc of ['home.md', 'about.md', 'pricing.md', 'promo/winter-special.md']) {
      expect(isKnownDocument(doc)).toBe(true);
    }
    for (const doc of ['trainer.md', 'promo/.md', 'promo/UPPER.md', '../x.md', 'home', '', 'promo/a/b.md']) {
      expect(isKnownDocument(doc)).toBe(false);
    }
  });
});
