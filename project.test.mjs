import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, demoDay, exportRows, minutes, rooms, seed, view } from './project.mjs';
import { prng } from './prng.mjs';

const booking = { name: 'Test shoot', room: 'a', day: demoDay, start: '10:00', duration: 60, people: 3 };
const live = (state, room, day = demoDay) => state.bookings.filter(b => !b.canceled && b.room === room && b.day === day);

test('adjacency and room independence with released intervals', () => {
  const state = seed();
  apply(state, 'book', booking); // 10:00 directly after BK-001 (09:00-10:00) is allowed
  assert.throws(() => apply(state, 'book', booking), /already booked/);
  apply(state, 'book', { ...booking, room: 'b', start: '09:00' });
  apply(state, 'cancel', { id: 'BK-003' });
  apply(state, 'book', booking);
});

test('every kind of overlap is caught; touching ends are not overlaps', () => {
  const state = seed(); // Room B: BK-002 10:15-11:45
  const b = { ...booking, room: 'b', people: 2 };
  for (const [start, duration] of [['10:15', 90], ['10:00', 30], ['11:30', 30], ['10:30', 30], ['09:00', 240]]) {
    assert.throws(() => apply(structuredClone(state), 'book', { ...b, start, duration }), /already booked/, `${start}+${duration}`);
  }
  for (const [start, duration] of [['09:15', 60], ['11:45', 15]]) {
    apply(structuredClone(state), 'book', { ...b, start, duration });
  }
});

test('reschedule cannot overlap or extend past closing', () => {
  const state = seed();
  assert.throws(() => apply(state, 'book', { ...booking, id: 'BK-002', start: '09:15' }), /already booked/);
  assert.throws(() => apply(state, 'book', { ...booking, start: '18:30' }), /19:00/);
  assert.throws(() => apply(state, 'book', { ...booking, start: '07:45' }), /19:00/);
  assert.throws(() => apply(state, 'book', { ...booking, duration: 10 }), /Duration/);
  apply(state, 'book', { ...booking, start: '18:00' });
});

test('moving a booking ignores its own old slot and keeps its id', () => {
  const state = seed();
  assert.match(apply(state, 'book', { ...booking, id: 'BK-001', start: '09:30' }), /BK-001 rescheduled/);
  assert.equal(state.bookings.find(b => b.id === 'BK-001').start, 570);
  assert.equal(state.bookings.length, 2);
  apply(state, 'cancel', { id: 'BK-001' });
  assert.throws(() => apply(state, 'book', { ...booking, id: 'BK-001' }), /canceled booking cannot be moved/);
  assert.throws(() => apply(state, 'cancel', { id: 'BK-001' }), /already canceled/);
});

test('room capacity, 15-minute grid and past dates are enforced', () => {
  const state = seed();
  assert.throws(() => apply(state, 'book', { ...booking, room: 'b', start: '12:00', people: 6 }), /Room B holds 5 people; this session has 6/);
  apply(state, 'book', { ...booking, room: 'a', start: '12:00', people: 8 });
  assert.throws(() => apply(state, 'book', { ...booking, start: '13:10' }), /15-minute steps/);
  assert.throws(() => apply(state, 'book', { ...booking, start: '13:00', duration: 50 }), /15-minute steps/);
  assert.throws(() => apply(state, 'book', { ...booking, day: '2026-10-14' }), /before today/);
  assert.throws(() => apply(state, 'book', { ...booking, day: '2026-02-30' }), /valid date/);
  assert.throws(() => apply(state, 'book', { ...booking, start: '25:00' }), /valid start time/);
  assert.throws(() => apply(state, 'book', { ...booking, name: '  ' }), /session name/);
  assert.equal(minutes('08:15'), 495);
});

test('calendar slot picks refuse occupied starts and set the draft start', () => {
  const state = seed();
  assert.throws(() => apply(state, 'slot', { id: 'a:570' }), /occupied/);
  apply(state, 'slot', { id: 'a:600' });
  assert.deepEqual(state.draftSlot, { room: 'a', start: 600 });
  assert.throws(() => apply(state, 'slot', { id: 'z:600' }), /room/);
  assert.throws(() => apply(state, 'slot', { id: 'a:1140' }), /Start time/);
});

test('schedule CSV lists the day in start order with people and state', () => {
  const state = seed();
  apply(state, 'book', { ...booking, start: '08:00', duration: 30 });
  apply(state, 'cancel', { id: 'BK-002' });
  const rows = exportRows(state).rows;
  assert.deepEqual(rows.map(r => r[0]), ['Booking', 'BK-003', 'BK-001', 'BK-002']);
  assert.deepEqual(rows[3].slice(3), [2, demoDay, '10:15', '11:45', 'Asia/Dhaka', 'Canceled']);
});

test('view escapes session names', () => {
  const state = seed();
  apply(state, 'book', { ...booking, start: '12:00', name: '<img src=x onerror=alert(1)>' });
  assert.ok(!view(state).includes('<img src=x'));
});

test('view escapes stored people counts', () => {
  const state = seed();
  state.bookings[0].people = '<img src=x onerror=alert(1)>';
  const html = view(state);
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;img src=x'));
});

test('view escapes the edited booking id in the heading', () => {
  const state = seed();
  state.bookings[0].id = '<svg onload=alert(1)>';
  state.editing = state.bookings[0].id;
  const html = view(state);
  assert.ok(!html.includes('<svg onload='));
  assert.ok(html.includes('&lt;svg onload='));
});

test('property: 300 random sessions never leave two live bookings overlapping in one room', () => {
  const days = [demoDay, '2026-10-16'];
  for (let run = 1; run <= 300; run++) {
    const random = prng(run);
    const state = seed();
    for (let step = 0; step < 40; step++) {
      const before = structuredClone(state);
      const live0 = state.bookings.filter(b => !b.canceled);
      const roll = random();
      try {
        if (roll < 0.15 && live0.length) apply(state, 'cancel', { id: live0[Math.floor(random() * live0.length)].id });
        else {
          const start = 480 + 15 * Math.floor(random() * 44);
          const input = { name: `S${step}`, room: rooms[Math.floor(random() * 2)].id, day: days[Math.floor(random() * 2)],
            start: `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`,
            duration: 15 * (1 + Math.floor(random() * 12)), people: 1 + Math.floor(random() * 9) };
          if (roll < 0.35 && live0.length) input.id = live0[Math.floor(random() * live0.length)].id;
          apply(state, 'book', input);
        }
      } catch {
        assert.deepEqual(state, before, `run ${run} step ${step}`);
      }
    }
    for (const room of rooms) for (const day of days) {
      const list = live(state, room.id, day).sort((a, b) => a.start - b.start);
      for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].start + list[i - 1].duration <= list[i].start, `run ${run}: overlap in ${room.id} ${day}`);
      for (const b of list) assert.ok(b.start >= 480 && b.start + b.duration <= 1140 && (b.people ?? 1) <= room.capacity);
    }
  }
});
