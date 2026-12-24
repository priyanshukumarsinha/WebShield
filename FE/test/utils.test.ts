import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addToHistory, clearHistory, readHistory } from '../src/utils/history.ts';
import { riskOf } from '../src/utils/risk.ts';

const memory = (value: string | null = null) => ({
  getItem: () => value,
  setItem: (_: string, next: string) => void (value = next)
});
const scan = (domain: string, id = domain) => ({ id, domain, timestamps: { scannedAt: '2026-01-01' } }) as never;

test('history keeps the last ten sites, one entry each, newest first', () => {
  const store = memory();
  for (let i = 0; i < 12; i++) addToHistory(store, scan(`s${i}.com`));
  addToHistory(store, scan('s5.com', 'again'));
  const saved = readHistory(store);
  assert.equal(saved.length, 10);
  assert.equal(saved[0].id, 'again');
  assert.equal(saved.filter((one) => one.domain === 's5.com').length, 1);
  clearHistory(store);
  assert.deepEqual(readHistory(store), []);
});

test('damaged or blocked storage does not break the page', () => {
  assert.deepEqual(readHistory(memory('{oops')), []);
  assert.deepEqual(readHistory(memory('[null,{"domain":"x"}]')), []);
  const blocked = { getItem: () => null, setItem: () => { throw new Error('blocked'); } };
  assert.equal(addToHistory(blocked, scan('a.com')).length, 1);
});

test('a low score is not called low risk when most checks failed', () => {
  assert.equal(riskOf({ maliciousScore: 5, notChecked: [] }).label, 'Low Risk');
  assert.equal(riskOf({ maliciousScore: 5, notChecked: Array(6).fill('x') }).label, 'Not enough information');
  assert.equal(riskOf({ maliciousScore: 80, notChecked: Array(6).fill('x') }).label, 'Critical Risk');
});
