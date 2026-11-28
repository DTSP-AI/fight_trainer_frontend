'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getCurrentSeasonalPromotion, type PublicPromotion } from '@/lib/api/promotions';
import { fmtCents } from '@/components/marketing/promotion-offer';

/**
 * Home page entry points to the seasonal special: a strip across the top of
 * the page that stays put, and a popup on arrival. Both ask the backend which
 * promotion is live (the same answer /seasonal-promo renders), so they appear
 * only while one is on sale and name no season themselves. Fetching in the
 * browser keeps the home page static.
 *
 * Closing the popup is remembered for the browser session, per promotion: a
 * visitor sees it once per visit, and a new season shows again. The strip is
 * never dismissed, so the special is always reachable from the home page.
 */

const SEEN_PREFIX = 'seasonal-promo-popup-seen:';

function alreadySeen(slug: string): boolean {
  try {
    return window.sessionStorage.getItem(SEEN_PREFIX + slug) === '1';
  } catch {
    // Storage blocked (private mode, policy): show it, it just won't be remembered.
    return false;
  }
}

function markSeen(slug: string): void {
  try {
    window.sessionStorage.setItem(SEEN_PREFIX + slug, '1');
  } catch {
    // Nothing to do; see alreadySeen.
  }
}

export function SeasonalPromoPopup() {
  const [promo, setPromo] = useState<PublicPromotion | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    let active = true;
    void getCurrentSeasonalPromotion().then((current) => {
      if (active && current && current.status === 'live') {
        setPromo(current);
        setClosed(alreadySeen(current.slug));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!promo) return null;

  function close() {
    if (promo) markSeen(promo.slug);
    setClosed(true);
  }

  const offer = `${promo.total_sessions} sessions for ${fmtCents(promo.total_price_cents)}`;

  return (
    <>
      <Link
        href="/seasonal-promo"
        className="block bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        {promo.title}: {offer}. <span className="underline underline-offset-2">See the special</span>
      </Link>
      <Dialog open={!closed} onOpenChange={(open) => (open ? undefined : close())}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        {promo.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- coach-supplied graphic in Storage
          <img
            src={promo.image_url}
            alt=""
            className="mx-auto max-h-[45vh] w-auto rounded-md border border-border object-contain"
          />
        ) : null}
        <DialogHeader>
          <DialogTitle className="text-2xl">{promo.title}</DialogTitle>
          <DialogDescription>
            {offer}
            {promo.savings_cents && promo.savings_cents > 0
              ? `. You save ${fmtCents(promo.savings_cents)}.`
              : '.'}
          </DialogDescription>
        </DialogHeader>
        <Button asChild size="lg" className="w-full">
          <Link href="/seasonal-promo" onClick={close}>
            See the special
          </Link>
        </Button>
      </DialogContent>
      </Dialog>
    </>
  );
}
