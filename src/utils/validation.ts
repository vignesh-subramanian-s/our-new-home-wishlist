import type { CoupleSettings, WishlistItem } from '../types/wishlist';

export function formatMoney(amount: number, currency: CoupleSettings['currency'] = 'INR'): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(safe);
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function getItemFunding(item: WishlistItem) {
  const funded = item.contributions.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const remaining = Math.max(0, item.price - funded);
  const percent = item.price > 0 ? Math.min(100, Math.round((funded / item.price) * 100)) : 0;
  const status: 'available' | 'partial' | 'fulfilled' =
    funded <= 0 ? 'available' : remaining === 0 ? 'fulfilled' : 'partial';
  return { funded, remaining, percent, status };
}

export function getDaysUntilWedding(weddingDateIso: string): number {
  const target = new Date(`${weddingDateIso}T00:00:00`);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - todayMidnight.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatWeddingDate(weddingDateIso: string): string {
  const date = new Date(`${weddingDateIso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return weddingDateIso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function validateGuestName(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 2) {
    return 'Please enter your full name (at least 2 characters).';
  }
  // Must contain at least two alphabetic letters (supports international scripts too)
  const letters = trimmed.match(/\p{L}/gu) || [];
  if (letters.length < 2) {
    return 'Please enter a valid name with letters (not numbers or symbols only).';
  }
  if (/^\d+$/.test(trimmed)) {
    return 'Please enter your name rather than digits.';
  }
  return null;
}

export function validateOptionalContact(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  const digitsOnly = trimmed.replace(/[^\d]/g, '');
  const looksLikePhone = digitsOnly.length >= 7 && digitsOnly.length <= 15;
  if (!looksLikeEmail && !looksLikePhone) {
    return 'Leave blank if you prefer, or enter a valid phone number or email address.';
  }
  return null;
}

export function buildGoogleMapsSearchUrl(address: string, storeName?: string): string {
  const query = [storeName, address].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function getHostnameLabel(url?: string): string {
  if (!url) return 'Online Store';
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'Online Store';
  }
}

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
