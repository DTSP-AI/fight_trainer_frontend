import type { MetadataRoute } from 'next';
import { robotsPolicy } from '@/lib/site-graph/discovery';

export default function robots(): MetadataRoute.Robots {
  return robotsPolicy();
}
