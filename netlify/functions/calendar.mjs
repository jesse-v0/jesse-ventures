// ============================================================
// jesse.ventures — 2027 Calendar
// Stores events in Netlify Blobs. Anyone can read the public
// ones; seeing private ones, adding, editing and deleting need
// the passcode in the CALENDAR_PASSCODE environment variable
// (set in Netlify, never in this repo).
// ============================================================

import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const KEY = 'events-2027';
const TYPES = ['trip', 'food', 'music', 'party', 'friends', 'outdoors', 'home', 'other'];
const MAX_EVENTS = 1000;

const reply = (status, body) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const digest = (text) => createHash('sha256').update(text).digest();

function readPasscode(req) {
  try {
    return decodeURIComponent(req.headers.get('x-calendar-passcode') || '');
  } catch {
    return '';
  }
}

function isDate2027(value) {
  if (typeof value !== 'string' || !/^2027-\d\d-\d\d$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Returns { event } or { error }
function clean(input) {
  if (!input || typeof input !== 'object') return { error: 'That event could not be read.' };
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  const time = input.time || '';
  const start = input.start;
  const end = input.end || start;

  if (!title) return { error: 'Give it a name first.' };
  if (title.length > 80) return { error: 'That name is too long (80 letters max).' };
  if (note.length > 1000) return { error: 'That note is too long (1000 letters max).' };
  if (!isDate2027(start) || !isDate2027(end)) return { error: 'Dates need to be in 2027.' };
  if (end < start) return { error: 'The last day is before the first day.' };
  if (typeof time !== 'string' || (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) {
    return { error: 'That time does not look right.' };
  }
  const type = TYPES.includes(input.type) ? input.type : 'other';
  return { event: { title, note, time, start, end, type, public: input.public === true } };
}

// Re-reads and retries if another device saved at the same moment.
async function change(store, edit) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await store.getWithMetadata(KEY, { type: 'json' });
    const result = edit(current ? current.data : []);
    if (result.error) return result;
    const guard = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
    const { modified } = await store.setJSON(KEY, result.events, guard);
    if (modified) return result;
  }
  return { error: 'Busy right now. Please try again.', status: 409 };
}

export default async (req) => {
  const secret = process.env.CALENDAR_PASSCODE || '';
  const given = readPasscode(req);
  const owner = Boolean(secret) && timingSafeEqual(digest(given), digest(secret));

  if (given && !owner) {
    if (!secret) return reply(503, { error: 'No passcode has been set up in Netlify yet.' });
    await new Promise((resolve) => setTimeout(resolve, 1000)); // slows down guessing
    return reply(401, { error: 'That passcode is not right.' });
  }

  const store = getStore({ name: 'calendar', consistency: 'strong' });

  if (req.method === 'GET') {
    const events = (await store.get(KEY, { type: 'json' })) || [];
    return reply(200, {
      ready: Boolean(secret),
      owner,
      events: owner ? events : events.filter((event) => event.public),
    });
  }

  if (!owner) return reply(401, { error: 'Passcode needed.' });

  if (req.method === 'POST') {
    const input = await req.json().catch(() => null);
    const { event, error } = clean(input);
    if (error) return reply(400, { error });

    const id = typeof input.id === 'string' && input.id ? input.id : null;
    const saved = { id: id || randomUUID(), ...event };
    const result = await change(store, (events) => {
      if (id) {
        if (!events.some((item) => item.id === id)) {
          return { error: 'That event was already deleted.', status: 404 };
        }
        return { events: events.map((item) => (item.id === id ? saved : item)) };
      }
      if (events.length >= MAX_EVENTS) return { error: 'The calendar is full!' };
      return { events: [...events, saved] };
    });
    if (result.error) return reply(result.status || 400, { error: result.error });
    return reply(200, { event: saved });
  }

  if (req.method === 'DELETE') {
    const id = new URL(req.url).searchParams.get('id');
    const result = await change(store, (events) => ({
      events: events.filter((item) => item.id !== id),
    }));
    if (result.error) return reply(result.status || 400, { error: result.error });
    return reply(200, { deleted: id });
  }

  return reply(405, { error: 'Not supported.' });
};

export const config = { path: '/api/calendar' };
