import { badge, button, cell, field, form, get, requiredText, requireThat, select, serial, table, whole } from './ui.mjs';

export const slug = 'studio-booking-board';
const open = 8 * 60;
const close = 19 * 60;
export const demoDay = '2026-10-15';
const rooms = [{ id: 'a', name: 'Room A', info: 'Daylight · 8 people' }, { id: 'b', name: 'Room B', info: 'Blackout · 5 people' }];

export function seed() {
  return { day: demoDay, editing: '', next: 3, bookings: [
    { id: 'BK-001', room: 'a', day: demoDay, start: 540, duration: 60, name: 'Ceramics lookbook', canceled: false },
    { id: 'BK-002', room: 'b', day: demoDay, start: 615, duration: 90, name: 'Portrait session', canceled: false },
  ] };
}
function date(value) {
  const parsed = new Date(value + 'T00:00:00Z');
  requireThat(/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value, 'Choose a valid date.');
  return value;
}
export function minutes(value) {
  requireThat(/^([01]\d|2[0-3]):[0-5]\d$/.test(value), 'Choose a valid start time.');
  const [hr, min] = value.split(':').map(Number);
  return hr * 60 + min;
}
const clock = value => [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2, '0')).join(':');
const bookingsOn = state => state.bookings.filter(row => row.day === state.day).sort((a, b) => a.start - b.start);

export function apply(state, action, input) {
  if (action === 'day') {
    state.day = date(input.day);
    state.editing = '';
    return `Showing ${state.day}.`;
  }
  if (action === 'clear') {
    state.editing = '';
    return 'New booking form opened.';
  }
  if (action === 'cancel' || action === 'edit') {
    const booking = get(state.bookings, input.id, 'booking');
    requireThat(!booking.canceled, 'This booking was already canceled.');
    if (action === 'edit') {
      state.editing = booking.id;
      return `Editing ${booking.id}.`;
    }
    booking.canceled = true;
    if (state.editing === booking.id) state.editing = '';
    return `${booking.id} canceled and its time released.`;
  }
  requireThat(action === 'book', 'Choose an available action.');
  const previous = input.id ? get(state.bookings, input.id, 'booking') : null;
  requireThat(!previous?.canceled, 'A canceled booking cannot be moved.');
  const room = get(rooms, input.room, 'room').id;
  const day = date(input.day);
  const start = minutes(input.start);
  const duration = whole(input.duration, 'Duration', 15, 660);
  const name = requiredText(input.name, 'Session name', 80);
  requireThat(start >= open && start + duration <= close, 'Choose a slot between 08:00 and 19:00.');
  requireThat(!state.bookings.some(b => b.id !== previous?.id && !b.canceled && b.room === room && b.day === day &&
    start < b.start + b.duration && b.start < start + duration), 'This room is already booked during that time.');
  const record = { room, day, start, duration, name, canceled: false };
  const id = previous?.id ?? serial('BK', state.next++);
  if (previous) Object.assign(previous, record);
  else state.bookings.push({ id, ...record });
  state.day = day;
  state.editing = '';
  return `${id} ${previous ? 'rescheduled' : 'booked'}.`;
}

export function view(state) {
  const day = bookingsOn(state);
  const active = day.filter(row => !row.canceled);
  const selected = state.bookings.find(row => row.id === state.editing);
  return {
    facts: [['Selected day', state.day], ['Active bookings', active.length], ['Hours booked', String(active.reduce((sum, row) => sum + row.duration, 0) / 60)]],
    panels: [
      { title: 'Room schedule', hint: 'Choose any date. Adjacent sessions share a boundary.',
        content: form('day', [field('day', 'Schedule date', { type: 'date', value: state.day })], 'Show day') +
          rooms.map(room => `<div class="room"><h3>${cell(room.name)} <small>${cell(room.info)}</small></h3>` +
            table(['Session', 'Hours', 'Booking', 'Actions'], day.filter(row => row.room === room.id).map(row => [
              cell(row.name), `${clock(row.start)}–${clock(row.start + row.duration)}`,
              row.canceled ? badge('Canceled') : cell(row.id),
              row.canceled ? 'Time released' : `${button('edit', 'Move', row.id)} ${button('cancel', 'Cancel', row.id)}`,
            ]), 'No bookings for this room.') + '</div>').join('') +
          `<div class="toolbar">${button('export', 'Download schedule')}</div>` },
      { title: selected ? `Move ${selected.id}` : 'Book a room', hint: 'Studio hours are 08:00–19:00.',
        content: form('book', [
          field('name', 'Session name', { value: selected?.name }),
          select('room', 'Room', rooms.map(room => [room.id, room.name]), selected?.room),
          field('day', 'Booking date', { type: 'date', value: selected?.day ?? state.day }),
          field('start', 'Start time', { type: 'time', value: selected ? clock(selected.start) : '10:00' }),
          field('duration', 'Duration (minutes)', { type: 'number', min: 15, value: selected?.duration ?? 60 }),
        ], selected ? 'Save new time' : 'Book session', selected?.id ?? '') + (selected ? `<div class="toolbar">${button('clear', 'Done editing')}</div>` : '') },
    ],
  };
}
export function exportRows(state) {
  return { name: 'studio-' + state.day, rows: [['Booking', 'Room', 'Session', 'Date', 'Start', 'End', 'Timezone', 'State'],
    ...bookingsOn(state).map(row => [row.id, get(rooms, row.room).name, row.name, row.day, clock(row.start), clock(row.start + row.duration), 'Asia/Dhaka', row.canceled ? 'Canceled' : 'Booked'])] };
}
