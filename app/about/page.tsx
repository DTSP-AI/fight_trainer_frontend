import type { Metadata } from 'next';
import { NavBar } from '@/components/marketing/nav-bar';
import { Footer } from '@/components/marketing/footer';
import { JsonLd } from '@/components/common/json-ld';
import { BRAND } from '@/lib/brand';
import { APPROACH_STEPS } from '@/lib/site-graph/content';
import { aboutJsonLd } from '@/lib/site-graph/jsonld';
import { pageMetadata } from '@/lib/site-graph/metadata';

export const metadata: Metadata = pageMetadata('about');

export default function AboutPage() {
  return (
    <>
      <JsonLd data={aboutJsonLd()} />
      <NavBar />
      <main className="mx-auto max-w-3xl px-4 py-16 md:px-8 md:py-24">
        <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
          Every session turns into progress.
        </h1>
        <div className="mt-8 space-y-6 text-muted-foreground md:text-lg">
          <p>
            Generic fitness apps don&apos;t know combat sport. You don&apos;t
            need another habit tracker — you need a record of what you trained,
            a clear view of how you&apos;re progressing, and a real
            understanding of the skills you&apos;re building.
          </p>
          <p>
            {BRAND.name} is private coaching with a memory. Every session is
            logged with your coach. AI matches the techniques you drilled to
            real fights and breaks down what the best in the sport do with
            them, so each session adds to something you can see.
          </p>
          <p className="text-foreground">How a session becomes progress:</p>
          <ol className="list-decimal space-y-3 pl-6">
            {APPROACH_STEPS.map((step) => (
              <li key={step.title}>
                <span className="text-foreground">{step.title}</span> {step.body}
              </li>
            ))}
          </ol>
        </div>
      </main>
      <Footer />
    </>
  );
}
