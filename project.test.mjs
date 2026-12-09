import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, demoDay, seed } from './project.mjs';

const booking = { name: 'Test shoot', room: 'a', day: demoDay, start: '10:00', duration: 60 };
test('adjacency and room independence with released intervals', () => {
  const state = seed();
  apply(state, 'book', booking);
  assert.throws(() => apply(state, 'book', booking), /already booked/);
  apply(state, 'book', { ...booking, room: 'b', start: '09:00' });
  apply(state, 'cancel', { id: 'BK-003' });
  apply(state, 'book', booking);
});
test('reschedule cannot overlap or extend past closing', () => {
  const state = seed();
  assert.throws(() => apply(state, 'book', { ...booking, id: 'BK-002', start: '09:15' }), /already booked/);
  assert.throws(() => apply(state, 'book', { ...booking, start: '18:30' }), /19:00/);
  assert.throws(() => apply(state, 'book', { ...booking, duration: 10 }), /Duration/);
  apply(state, 'book', { ...booking, start: '18:00' });
});
