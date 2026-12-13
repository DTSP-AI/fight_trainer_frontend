/** Money and deadline text, shared by the promotion page and the agent documents. */

export function fmtCents(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

/** "560.00": the plain decimal schema.org and the graph use. */
export function centsToDecimal(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Deadline in the gym's zone, e.g. "Nov 26, 2026, 11:59 PM EST". */
export function fmtDeadline(iso: string, timeZone: string | null | undefined): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timeZone ?? 'UTC',
    timeZoneName: 'short',
  }).format(new Date(iso));
}
