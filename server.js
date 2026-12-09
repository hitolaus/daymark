import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomInt, randomUUID } from 'node:crypto';
import ical from 'node-ical';
import QRCode from 'qrcode';
import { roundEndsOn, shiftDay, starGame, validZone } from './star-game.js';

const publicDir = fileURLToPath(new URL('./public/', import.meta.url));
const dataDir = resolve(process.env.DATA_DIR || 'data');
await mkdir(dataDir, { recursive: true, mode: 0o700 });
const database = join(dataDir, 'household.json');
const demo = process.env.DAYMARK_DEMO === '1';
const configuredZone = process.env.DAYMARK_TIME_ZONE;
if (configuredZone && !validZone(configuredZone)) throw new Error('DAYMARK_TIME_ZONE must be an IANA time zone.');
const initial = {
  calendar: '',
  people: demo ? ['Maya','Noah','Olive','Finn'].map((name, i) => ({ id: 'demo-' + i, name, photo: '/portrait-' + i + '.webp', color: i })) : [],
  stars: []
};
if (demo) {
  const now = new Date();
  const round = roundEndsOn(now, configuredZone || 'UTC');
  const previous = shiftDay(round, -7);
  for (const [index, count] of [3, 5, 8, 6].entries()) {
    for (let i = 0; i < count; i++) initial.stars.push({ id: randomUUID(), person: 'demo-' + index, round, at: now.toISOString() });
  }
  for (let i = 0; i < 9; i++) {
    initial.stars.push({ id: randomUUID(), person: 'demo-2', round: previous, at: shiftDay(previous, -1) + 'T12:00:00Z' });
  }
}
function householdZone(household, browserZone) {
  return configuredZone || household.timeZone || (validZone(browserZone) ? browserZone : 'UTC');
}
let state;
try { state = JSON.parse(await readFile(database, 'utf8')); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  state = initial;
}
state.stars ??= [];

const challenges = new Map();
const lastQuestions = new Map();
function newChallenge(person) {
  check(state.people.some(item => item.id === person), 'Choose a family member.');
  const now = Date.now();
  for (const [id, challenge] of challenges) {
    if (challenge.expires <= now) challenges.delete(id);
  }
  check(challenges.size < 512, 'Too many open questions. Try again in a few minutes.', 429);
  let question, left, right;
  do {
    left = randomInt(2, 10);
    right = randomInt(left, 10);
    question = left + ' × ' + right;
  } while (question === lastQuestions.get(person));
  lastQuestions.set(person, question);
  const id = randomUUID().replaceAll('-', '');
  challenges.set(id, { person, answer: left * right, expires: now + 5 * 60_000, attempts: 0 });
  return { id, question };
}

let mutations = Promise.resolve();
function update(data) {
  const operation = mutations.then(async () => {
    if (data?.action === 'star' && state.stars.some(item => item.id === data.id && item.person === data.person)) return;
    const next = structuredClone(state);
    apply(next, data);
    const temporary = database + '.tmp';
    await writeFile(temporary, JSON.stringify(next), { mode: 0o600 });
    await rename(temporary, database);
    state = next;
    if (data.action === 'star') challenges.delete(data.id);
    if (data.action === 'delete-person') {
      lastQuestions.delete(data.id);
      for (const [id, challenge] of challenges) {
        if (challenge.person === data.id) challenges.delete(id);
      }
    }
  });
  mutations = operation.catch(() => {});
  return operation;
}
function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
function apply(next, data) {
  check(data && typeof data === 'object', 'Invalid request.');
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  switch (data.action) {
    case 'person': {
      check(name.length && name.length <= 32, 'Enter a name of up to 32 characters.');
      const current = next.people.find(item => item.id === data.id);
      if (data.id) check(current, 'This profile is no longer available.');
      const photo = data.photo ?? current?.photo ?? '';
      check(typeof photo === 'string' && (!photo || photo === current?.photo || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)), 'Choose a JPEG or PNG photo.');
      if (current) Object.assign(current, { name, photo });
      else next.people.push({ id: randomUUID(), name, photo, color: next.people.length });
      break;
    }
    case 'delete-person': {
      const index = next.people.findIndex(person => person.id === data.id);
      check(index !== -1, 'This profile is no longer available.', 404);
      next.people.splice(index, 1);
      next.stars = next.stars.filter(star => star.person !== data.id);
      break;
    }
    case 'star': {
      check(next.people.some(item => item.id === data.person), 'Choose a family member.');
      const timeZone = householdZone(next, data.timeZone);
      next.timeZone ??= timeZone;
      const now = new Date();
      const challenge = challenges.get(data.id);
      check(challenge && challenge.person === data.person && challenge.expires > Date.now(),
        'This question has expired. Get a new one to continue.', 410);
      if (data.answer !== challenge.answer) {
        challenge.attempts++;
        if (challenge.attempts >= 3) {
          challenges.delete(data.id);
          check(false, 'Let’s try a new question.', 410);
        }
        check(false, 'That answer didn’t match. Try again.', 422);
      }
      next.stars.unshift({ id: data.id, person: data.person, round: roundEndsOn(now, timeZone), at: now.toISOString() });
      break;
    }
    case 'undo-star': {
      const current = next.stars.find(item => item.id === data.id);
      check(current && current.round === roundEndsOn(new Date(), householdZone(next, data.timeZone)), 'Only stars from the current round can be undone.');
      next.stars = next.stars.filter(item => item.id !== data.id);
      break;
    }
    case 'calendar': {
      if (!data.url?.trim()) { next.calendar = ''; break; }
      try {
        const url = new URL(data.url.trim().replace(/^webcal:/i,'https:'));
        check(['http:','https:'].includes(url.protocol) && !url.username && !url.password, '');
        next.calendar = url.href;
      } catch { throw Object.assign(new Error('Enter an iCal subscription address.'), { status: 400 }); }
      break;
    }
    default:
      check(false, 'Unknown action.');
  }
}
async function readJson(req) {
  check(/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''), 'Expected JSON.', 415);
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    check(size < 750_000, 'Photo is too large.', 413);
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()); }
  catch { check(false, 'Invalid JSON.'); }
}
let feed;
async function getCalendar(date) {
  check(dayPattern.test(date) && Number.isFinite(Date.parse(date)), 'Choose a valid date.');
  const address = state.calendar;
  if (!address) return { events: [] };
  if (address !== feed?.address || Date.now() - feed.time > 300_000) {
    try {
      const response = await fetch(address, { signal: AbortSignal.timeout(9000) });
      if (!response.ok || !response.body) throw new Error();
      const parts = [];
      let size = 0;
      for await (const part of response.body) {
        size += part.length;
        if (size > 8_000_000) throw new Error();
        parts.push(part);
      }
      const text = Buffer.concat(parts).toString();
      if (!text.includes('BEGIN:VCALENDAR')) throw new Error();
      feed = { address, time: Date.now(), parsed: ical.sync.parseICS(text) };
    } catch {
      check(address === feed?.address, 'The calendar could not load. Check the subscription address in Settings.', 502);
    }
  }
  const timestamp = Date.parse(date);
  const from = new Date(timestamp - 172800000);
  const to = new Date(timestamp + 8 * 86400000);
  const events = [];
  for (const event of Object.values(feed.parsed)) {
    if (event.type !== 'VEVENT' || event.status === 'CANCELLED' || !event.start) continue;
    try {
      for (const item of ical.expandRecurringEvent(event, { from, to, expandOngoing: true })) {
        if (item.event?.status === 'CANCELLED') continue;
        events.push({
          name: item.summary || 'Calendar event',
          start: item.start,
          end: item.end,
          allDay: item.isFullDay,
          location: item.event?.location || ''
        });
      }
    } catch (error) {
      console.warn('Skipped an event with an invalid recurrence:', error.name);
    }
  }
  return { events, stale: Date.now() - feed.time > 300_000, lastSyncedAt: new Date(feed.time).toISOString() };
}
function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}
const files = new Map([
  ['/','index.html'], ['/app.js','app.js'], ['/style.css','style.css'], ['/display.woff2','display.woff2'], ['/text.woff2','text.woff2'], ['/mark.svg','mark.svg'], ['/star-sticker.webp','star-sticker.webp'],
  ['/stars','stars/index.html'], ['/stars/','stars/index.html'],
  ['/manifest.webmanifest','manifest.webmanifest'],
  ...[180, 192, 512].map(size => [`/icon-${size}.png`, `icon-${size}.png`]),
  ...Array.from({ length: 4 }, (_, i) => ['/portrait-' + i + '.webp', 'portrait-' + i + '.webp'])
]);
const contentTypes = { html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8', css:'text/css; charset=utf-8', webp:'image/webp', png:'image/png', woff2:'font/woff2', svg:'image/svg+xml', webmanifest:'application/manifest+json' };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET') {
      if (url.pathname === '/api/health') return json(res, 200, { ok: true });
      if (url.pathname === '/api/star-qr') {
        const origin = url.searchParams.get('origin') || '';
        check(origin.length <= 300 && URL.canParse(origin), 'Invalid Daymark address.');
        const address = new URL(origin);
        check(['http:', 'https:'].includes(address.protocol) && address.origin === origin, 'Invalid Daymark address.');
        const png = await QRCode.toBuffer(new URL('/stars/', address).href, { scale: 8 });
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Cache-Control': 'private, max-age=600',
          'X-Content-Type-Options': 'nosniff'
        });
        return res.end(png);
      }
      if (url.pathname === '/api/state') {
        const { calendar, people, stars } = state;
        if (url.searchParams.get('awardHead') === (stars[0]?.id ?? '')) {
          res.writeHead(204, { 'Cache-Control': 'no-store' });
          return res.end();
        }
        const game = starGame(people, stars, new Date(), householdZone(state, url.searchParams.get('zone')));
        return json(res, 200, { people, game, demo, connected: Boolean(calendar) });
      }
      if (url.pathname === '/api/calendar') return json(res, 200, await getCalendar(url.searchParams.get('week')));
      const file = files.get(url.pathname);
      if (file) {
        const content = await readFile(join(publicDir, file));
        res.writeHead(200, {
          'Content-Type': contentTypes[file.split('.').at(-1)],
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"
        });
        return res.end(content);
      }
    }
    if (req.method === 'POST' && url.pathname === '/api/star-challenge') {
      const { person } = (await readJson(req)) || {};
      return json(res, 200, newChallenge(person));
    }
    if (req.method === 'POST' && url.pathname === '/api/state') {
      await update(await readJson(req));
      return json(res, 200, { ok: true });
    }
    return json(res, 404, { error: 'Page not found.' });
  } catch (error) {
    if (!error.status && error.code !== 'ENOENT') console.error(error);
    if (!res.headersSent) json(res, error.status || (error.code === 'ENOENT' ? 404 : 500), { error: error.status ? error.message : 'Daymark could not finish that request.' });
  }
}).listen(Number(process.env.PORT || 3000), process.env.HOST || '0.0.0.0', () => console.log('Daymark is ready.'));
