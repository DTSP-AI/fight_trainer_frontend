/** Test fixtures shaped like the backend's public responses. Not imported by app code. */
import type { PublicPricingPackage } from '@/lib/api/pricing';
import type { PublicPromotion } from '@/lib/api/promotions';

export const PACKAGES: PublicPricingPackage[] = [
  {
    id: '186baf4c-a9a2-4a46-94b5-d045d265ada6',
    name: '1-Hour Private Coaching — Weekly',
    description: '4 one-hour sessions per month (1x/week).',
    default_duration_minutes: 60,
    default_price_cents: 9000,
    cadence_label: '1x per week',
    sessions_per_month: 4,
    monthly_price_cents: 36000,
    is_popular: false,
    pricing_sort: 2,
  },
  {
    id: '1d802217-6a66-422a-b181-909faa3d2a32',
    name: '1-Hour Private Coaching — Drop-In',
    description: 'Single 1-hour private session.',
    default_duration_minutes: 60,
    default_price_cents: 10000,
    cadence_label: 'Single session',
    sessions_per_month: null,
    monthly_price_cents: null,
    is_popular: false,
    pricing_sort: 1,
  },
];

export const LIVE_PROMO: PublicPromotion = {
  id: '00f41411-cec5-4693-8cd0-bdcabddca888',
  slug: 'winter-special',
  title: 'Winter Training Special',
  description: 'One month of private training.\n\n• 8 × 60-minute sessions\n• Twice a week',
  service_name: '1-Hour Private Coaching — Twice Weekly',
  duration_minutes: 60,
  total_sessions: 8,
  total_price_cents: 56000,
  price_per_session_cents: 7000,
  per_session_is_approximate: false,
  regular_price_per_session_cents: 8500,
  regular_value_cents: 68000,
  savings_cents: 12000,
  image_url:
    'https://abcdefgh.supabase.co/storage/v1/object/public/offer-images/2721de03-ea67-4bdb-b589-6c06656ccb0c/promo-00f41411.png',
  starts_at: null,
  ends_at: '2027-01-01T04:59:59+00:00',
  timezone: 'America/New_York',
  per_customer_limit: 1,
  status: 'live',
};

export const NOW = new Date('2026-12-12T12:00:00Z');
