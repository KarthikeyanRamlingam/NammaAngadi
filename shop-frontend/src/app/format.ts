import { ProductCard } from './models';

export function productLink(p: { slug: string | null; id: number }): (string | number)[] {
  return ['/product', p.slug || p.id];
}

export function galleryOf(p: ProductCard): string[] {
  const extra = (p.images ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const all = [p.imageUrl, ...extra].filter((src): src is string => !!src);
  return [...new Set(all)];
}

export function offPercent(price: number, compare: number | null): number | null {
  if (compare == null || compare <= price) return null;
  return Math.round((1 - price / compare) * 100);
}

export function errorMessage(err: unknown, fallback: string): string {
  const body = (err as { error?: unknown })?.error;
  if (typeof body === 'string' && body.trim() && !body.trim().startsWith('<')) return body.trim();
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    if (typeof record['error'] === 'string') return record['error'];
    if (typeof record['detail'] === 'string') return record['detail'];
    if (typeof record['message'] === 'string') return record['message'];
    const first = Object.values(record).find(value => typeof value === 'string');
    if (typeof first === 'string') return first;
  }
  return fallback;
}

export function moneyDigits(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2
  }).format(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function orderStatusLabel(status: string): string {
  return status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, ch => ch.toUpperCase());
}

export function statusStep(status: string): number {
  switch (status) {
    case 'PAID': return 1;
    case 'SHIPPED': return 2;
    case 'DELIVERED': return 3;
    default: return 0;
  }
}

export function initialsOf(email: string | null): string {
  if (!email) return 'NA';
  const name = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
  const parts = name.split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase() || 'NA';
}
