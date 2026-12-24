import type { ScanResult } from '../types';

const KEY = 'webshield_history';
const LIMIT = 10;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

// The last ten scans, newest first. They stay in this browser.
export const readHistory = (store: Store): ScanResult[] => {
  try {
    const saved = JSON.parse(store.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((scan) => scan?.id && scan?.domain && scan?.timestamps) : [];
  } catch {
    return [];
  }
};

const write = (store: Store, scans: ScanResult[]) => {
  try {
    store.setItem(KEY, JSON.stringify(scans));
  } catch {
    // storage is full or blocked, so the list lasts only until the page closes
  }
  return scans;
};

// Keeps one entry for each site, with its latest scan
export const addToHistory = (store: Store, scan: ScanResult) =>
  write(store, [scan, ...readHistory(store).filter((old) => old.domain !== scan.domain)].slice(0, LIMIT));

export const clearHistory = (store: Store) => write(store, []);
