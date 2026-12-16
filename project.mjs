import { badge, button, cell, field, form, get, requiredText, requireThat, select, serial, table, whole } from './ui.mjs';

export const slug = 'studio-booking-board';
const open = 8 * 60;
const close = 19 * 60;
export const demoDay = '2026-10-15';
export const rooms = [{ id: 'a', name: 'Room A', info: 'Daylight · 8 people', capacity: 8 }, { id: 'b', name: 'Room B', info: 'Blackout · 5 people', capacity: 5 }];
export const grid = 15; // minutes; the calendar draws bookings in 15-minute rows

export function seed() {
  return { day: demoDay, editing: '', next: 3, bookings: [
    { id: 'BK-001', room: 'a', day: demoDay, start: 540, duration: 60, name: 'Ceramics lookbook', people: 4, canceled: false },
    { id: 'BK-002', room: 'b', day: demoDay, start: 615, duration: 90, name: 'Portrait session', people: 2, canceled: false },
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
  if (action === 'room-filter') {
    state.visibleRoom = get(rooms, input.id, 'room').id;
    if (state.draftSlot?.room !== state.visibleRoom) state.draftSlot = null;
    return `Showing ${get(rooms, state.visibleRoom).name}.`;
  }
  if (action === 'slot') {
    const [room, value] = input.id.split(':');
    get(rooms, room, 'room');
    const start = whole(value, 'Start time', open, close - 15);
    requireThat(!state.bookings.some(booking => !booking.canceled && booking.room === room &&
      booking.day === state.day && start >= booking.start && start < booking.start + booking.duration),
    'That start time is already occupied.');
    state.draftSlot = { room, start };
    state.editing = '';
    return `Start time set to ${clock(start)}.`;
  }

  if (action === 'day') {
    state.day = date(input.day);
    state.editing = '';
    state.draftSlot = null;
    return `Showing ${state.day}.`;
  }
  if (action === 'clear') {
    state.editing = '';
    state.draftSlot = null;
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
  const people = whole(input.people ?? 1, 'People', 1, 50);
  requireThat(day >= demoDay, `Bookings cannot start before today (${demoDay}).`);
  requireThat(start % grid === 0 && duration % grid === 0, `Start time and duration must be in ${grid}-minute steps.`);
  requireThat(start >= open && start + duration <= close, 'Choose a slot between 08:00 and 19:00.');
  const target = get(rooms, room, 'room');
  requireThat(people <= target.capacity, `${target.name} holds ${target.capacity} people; this session has ${people}.`);
  requireThat(!state.bookings.some(b => b.id !== previous?.id && !b.canceled && b.room === room && b.day === day &&
    start < b.start + b.duration && b.start < start + duration), 'This room is already booked during that time.');
  const record = { room, day, start, duration, name, people, canceled: false };
  const id = previous?.id ?? serial('BK', state.next++);
  if (previous) Object.assign(previous, record);
  else state.bookings.push({ id, ...record });
  state.day = day;
  state.editing = '';
  state.draftSlot = null;
  state.visibleRoom = room;
  return `${id} ${previous ? 'rescheduled' : 'booked'}.`;
}

export function view(state) {
  const day=bookingsOn(state);
  const selected=state.bookings.find(row=>row.id===state.editing);
  const hours=Array.from({length:11},(_,i)=>open+60*i);
  const starts=Array.from({length:22},(_,i)=>open+30*i);
  const activeRoom=state.visibleRoom||'a';
  const room=selected?.room??state.draftSlot?.room;
  const booked = (roomId, start) => day.some(item => !item.canceled && item.room === roomId &&
    start >= item.start && start < item.start + item.duration);
  return `<header class="booking-head"><h1>Room calendar</h1>
      ${form('day',[field('day','Schedule date',{type:'date',value:state.day})],'Show day')}</header>
    <div class="calendar-layout"><section class="calendar" aria-labelledby="day-title"><header><h2 id="day-title">${cell(state.day)}</h2>
      <span>08:00–19:00</span></header>
      <div class="room-switch" aria-label="Visible room">${rooms.map(row=>button('room-filter',row.name,row.id,activeRoom===row.id?'primary':'')).join('')}</div>
      <div class="day-grid"><div class="time-col"><div class="room-head">Time</div><div class="time-stack">${hours.map(hr=>`<time>${clock(hr)}</time>`).join('')}</div></div>
      ${rooms.map(row=>`<div class="room-column ${row.id===activeRoom?'is-open':''}"><div class="room-head"><strong>${cell(row.name)}</strong><small>${cell(row.info)}</small></div>
        <div class="slot-stack">${starts.map(start=>booked(row.id,start)?'<div aria-hidden="true" class="occupied-slot"></div>':
          button('slot',`${row.name} ${clock(start)}`,`${row.id}:${start}`,'free-slot')).join('')}
        ${day.filter(booking=>booking.room===row.id&&!booking.canceled).map(booking=>`<div class="calendar-booking"
          style="--start:${(booking.start-open)/15};--units:${booking.duration/15}">
          ${button('edit',`${booking.name} · ${clock(booking.start)}`,booking.id)}</div>`).join('')}</div></div>`).join('')}
      </div></section>
      <aside class="booking-pad"><h2>${selected?`Move ${cell(selected.id)}`:'Book a room'}</h2><p>Choose a time on the calendar or enter a start below.</p>
      ${form('book',[field('name','Session name',{value:selected?.name}),select('room','Room',rooms.map(row=>[row.id,row.name]),room),
        field('day','Booking date',{type:'date',value:selected?.day??state.day}),
        field('start','Start time',{type:'time',step:900,value:selected?clock(selected.start):state.draftSlot?clock(state.draftSlot.start):'10:00'}),
        field('duration','Duration (minutes)',{type:'number',min:15,step:15,value:selected?.duration??60}),
        field('people','People',{type:'number',min:1,max:50,value:selected?.people??2,hint:'Room A holds 8, Room B holds 5'})],
        selected?'Save new time':'Book session',selected?.id??'')}
      ${selected?`<div class="toolbar">${button('clear','Done editing')}</div>`:''}</aside></div>
      <section class="agenda"><header><h2>Day agenda</h2>${button('export','Download schedule')}</header>
      ${table(['Session','Room','Hours','People','Booking','Actions'],day.map(row=>[
      cell(row.name),cell(get(rooms,row.room).name),`${clock(row.start)}–${clock(row.start+row.duration)}`,cell(row.people??''),row.canceled?badge('Canceled'):cell(row.id),
      row.canceled?'Time released':`${button('edit','Move',row.id)} ${button('cancel','Cancel',row.id)}`,
      ]),'No bookings on this date.')}</section>`;
}

export function exportRows(state) {
  return { name: 'studio-' + state.day, rows: [['Booking', 'Room', 'Session', 'People', 'Date', 'Start', 'End', 'Timezone', 'State'],
    ...bookingsOn(state).map(row => [row.id, get(rooms, row.room).name, row.name, row.people ?? '', row.day, clock(row.start), clock(row.start + row.duration), 'Asia/Dhaka', row.canceled ? 'Canceled' : 'Booked'])] };
}
