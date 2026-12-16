import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seed, view } from './project.mjs';

const storageKey = 'demo:studio-booking-board:v1';
const store = new Map();
const main = { innerHTML: '', addEventListener() {}, querySelectorAll: () => [] };
const feedback = { textContent: '', dataset: {}, focus() {} };

globalThis.document = {
  querySelector(selector) {
    if (selector === '#workspace') return main;
    if (selector === '#feedback') return feedback;
    return null;
  },
  createElement: () => ({ dataset: {}, setAttribute() {}, removeAttribute() {}, append() {}, remove() {}, focus() {} }),
};
globalThis.location = { hostname: '127.0.0.1' };
globalThis.localStorage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, value),
  removeItem: key => store.delete(key),
};

// A saved payload that does not match the demo state must not stop the page from rendering.
store.set(storageKey, JSON.stringify({ version: 1, data: { day: '2026-10-15' } }));
await import('./app.mjs');
const fallbackRender = main.innerHTML;
const fallbackNotice = { text: feedback.textContent, tone: feedback.dataset.tone };

// A state saved by 1.0.0 has no people counts but is otherwise usable.
const legacy = seed();
legacy.day = '2026-10-16';
delete legacy.bookings[0].people;
feedback.textContent = '';
store.set(storageKey, JSON.stringify({ version: 1, data: legacy }));
await import('./app.mjs?legacy');
const legacyRender = main.innerHTML;

test('an unreadable saved state falls back to the example data', () => {
  assert.equal(fallbackRender, view(seed()));
  assert.match(fallbackNotice.text, /could not be read/);
  assert.equal(fallbackNotice.tone, 'error');
});

test('a saved state from the previous version is still loaded', () => {
  assert.equal(legacyRender, view(legacy));
  assert.equal(feedback.textContent, '');
});
