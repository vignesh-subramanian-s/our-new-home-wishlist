import type { Contribution, RegistryState } from '../types/wishlist';
import { INITIAL_REGISTRY } from '../data/initialRegistry';

const STORAGE_KEY = 'wedding_wishlist_registry_v1';
const SHEETS_API_URL = (import.meta.env.VITE_SHEETS_API_URL as string | undefined)?.trim() || '';

export type StorageMode = 'server' | 'local';

async function postToSheets(body: unknown): Promise<Response> {
  return fetch(SHEETS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });
}

export function loadLocalRegistry(): RegistryState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_REGISTRY));
      return structuredClone(INITIAL_REGISTRY);
    }
    const parsed = JSON.parse(raw) as RegistryState;
    if (!parsed || !Array.isArray(parsed.items)) {
      return structuredClone(INITIAL_REGISTRY);
    }
    return parsed;
  } catch {
    return structuredClone(INITIAL_REGISTRY);
  }
}

export function saveLocalRegistry(state: RegistryState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export async function loadRegistry(): Promise<{ state: RegistryState; mode: StorageMode }> {
  try {
    const res = await fetch(SHEETS_API_URL || '/api/registry', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as RegistryState & { initialized?: boolean };
      if (data && Array.isArray(data.items)) {
        saveLocalRegistry(data);
        return { state: data, mode: 'server' };
      }
      // Server/Sheets is up, seed it with initial or local data
      const seed = loadLocalRegistry();
      const putRes = SHEETS_API_URL
        ? await postToSheets({ action: 'putRegistry', payload: seed })
        : await fetch('/api/registry', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(seed),
          });
      if (putRes.ok) {
        return { state: seed, mode: 'server' };
      }
    }
  } catch {
    // Static mode (no Node API server running) — fall back seamlessly to localStorage
  }

  return { state: loadLocalRegistry(), mode: 'local' };
}

export async function persistRegistry(state: RegistryState): Promise<StorageMode> {
  saveLocalRegistry(state);
  try {
    const res = SHEETS_API_URL
      ? await postToSheets({ action: 'putRegistry', payload: state })
      : await fetch('/api/registry', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(state),
        });
    if (res.ok) return 'server';
  } catch {
    // Ignore when running statically
  }
  return 'local';
}

export async function submitContributionToStorage(
  state: RegistryState,
  itemId: string,
  contribution: Contribution
): Promise<{ nextState: RegistryState; mode: StorageMode }> {
  const nextState: RegistryState = {
    ...state,
    items: state.items.map((item) =>
      item.id === itemId
        ? { ...item, contributions: [...item.contributions, contribution] }
        : item
    ),
  };

  saveLocalRegistry(nextState);

  try {
    const res = SHEETS_API_URL
      ? await postToSheets({ action: 'addContribution', itemId, contribution })
      : await fetch('/api/contributions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ itemId, contribution }),
        });
    if (res.ok) {
      const payload = (await res.json()) as { registry?: RegistryState };
      if (payload.registry) {
        saveLocalRegistry(payload.registry);
        return { nextState: payload.registry, mode: 'server' };
      }
      return { nextState, mode: 'server' };
    }
  } catch {
    // Static fallback already saved to localStorage
  }

  return { nextState, mode: 'local' };
}

export function exportRegistryJson(state: RegistryState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `wedding-wishlist-${state.settings.weddingDate}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportContributionsCsv(state: RegistryState): void {
  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };

  const headers = [
    'Item',
    'Guest Name',
    'Relationship',
    'Relationship Detail',
    'Coverage',
    'Method',
    'Amount',
    'Optional Contact',
    'Blessing / Note',
    'Timestamp',
  ];

  const rows: string[] = [headers.join(',')];
  for (const item of state.items) {
    for (const c of item.contributions) {
      rows.push(
        [
          escapeCsv(item.title),
          escapeCsv(c.guestName),
          escapeCsv(c.relationshipGroup),
          escapeCsv(c.relationshipDetail),
          escapeCsv(c.coverageType),
          escapeCsv(c.giftMethod),
          escapeCsv(c.amount),
          escapeCsv(c.contactOptional),
          escapeCsv(c.message),
          escapeCsv(c.createdAt),
        ].join(',')
      );
    }
  }

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `wedding-guest-pledges-${state.settings.weddingDate}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
