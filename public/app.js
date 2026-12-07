const paths = {
  qr:'<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h3v3h-3zm7 0v3m-7 4h3m4-2v2"/><path d="M6.5 6.5h0m11 0h0m-11 11h0" stroke-width="2.5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.8 2.5L6 6.8l-2.6-.4-1.6 2.8 1.8 2v2.6l-1.8 2 1.6 2.8 2.6-.5L8.2 20 9 22h4l.8-2.2 2.3-1.4 2.5.5 1.7-2.8-1.8-2v-2.7l1.8-2-1.7-2.8-2.5.5-2.3-1.5L13 3z" transform="translate(1 0) scale(.96)"/>',
  trophy:'<path d="M8 3h8v6a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 3h8m-7 0v-3h6v3"/>',
  left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m5 12 4 4L19 6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  edit:'<path d="m14 6 4 4M5 19l4-1L20 7l-4-4L5 14z"/>',
  erase:'<path d="M10 5h10a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H10l-7-7zM12 9l6 6m0-6-6 6"/>',
  star:'<path d="M12 2.8 14.8 8.5l6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/>',
  camera:'<path d="M8 5 9 3h6l1 2h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>',
  history:'<path d="M3 12a9 9 0 1 1 2 5m-2-9v4h4m5-5v5l3 2"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
const esc = value => String(value ?? '').replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const board = document.querySelector('#board');
const phoneView = board.classList.contains('phone-stars');
const dialog = document.querySelector('#dialog');
const format = (date, options) => new Intl.DateTimeFormat(undefined, options).format(date);
const key = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const fromKey = value => new Date(value + 'T12:00:00');
const move = (date, offset) => new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset);
const sameDay = (a,b) => key(a) === key(b);
const dateText = date => format(date,{month:'short',day:'numeric'});
const timeOptions = {hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
const palette = ['#dc3685','#7859da','#c97c00','#159a7e','#367ccc','#c14459','#61901d','#ba598d'];
const themes = { midnight: 'Midnight', plum: 'Plum', ember: 'Ember', rose: 'Rose' };
const themeKey = 'daymark.theme';
const themeRoot = document.documentElement;
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  themeRoot.dataset.theme = Object.hasOwn(themes, theme) ? theme : 'midnight';
  themeColor.content = getComputedStyle(themeRoot).getPropertyValue('--masthead').trim();
}

let savedTheme;
try {
  savedTheme = localStorage.getItem(themeKey);
} catch {
  // The theme can still be changed when browser storage is unavailable.
}
applyTheme(savedTheme);
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const statePath = '/api/state?zone=' + encodeURIComponent(timeZone);
let today = new Date();
let week = today;
let state;
let calendar = { events: [] };
let calendarMessage = '';
let requestVersion = 0;
let toastTimer;
let syncing = false;
let dialogInvoker;
const pendingAwards = [];
const celebrationDuration = 5000;
let celebrating = false;

async function request(path, data) {
  const response = await fetch(path, data ? { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) } : undefined);
  if (response.status === 204) return null;
  const payload = await response.json();
  if (!response.ok) throw Object.assign(new Error(payload.error), {status:response.status});
  return payload;
}
async function mutate(data) {
  syncing = true;
  try {
    await request('/api/state',data);
    applyState(await request(statePath));
  } finally { syncing = false; }
}
function notify(text) {
  const toast = document.querySelector('#toast');
  toast.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.textContent = '',3400);
}
function tick() {
  const now = new Date();
  document.querySelector('#weekday').textContent = format(now,{weekday:'long'});
  document.querySelector('#date').textContent = format(now,{month:'long',day:'numeric'});
  const timestamp = document.querySelector('#clock');
  timestamp.dateTime = now.toISOString();
  timestamp.textContent = format(now,timeOptions);
  if (!sameDay(now,today)) {
    if (sameDay(week,today)) week = now;
    today = now;
    if (state) refreshCalendar();
  }
}
function inviteEvents(date) {
  if (date < move(today,0) || date >= move(today,7)) return [];
  const day = date.getDay();
  if (day === 6) return [{name:'Soccer game',label:'10:00'}];
  if (day === 0) return [
    {name:'Sunday market',label:'10:00'},
    {name:'Dinner with Grandma',label:'17:30'}
  ];
  if (day === 1) return [{name:'Olive’s piano lesson',label:'16:30'}];
  if (day === 3) return [{name:'Library books due',label:'All day'}];
  if (day === 5) return [{name:'Pizza night',label:'18:30'}];
  return [];
}
function eventsOn(date) {
  if (state.demo && !state.connected) return inviteEvents(date);
  const start = move(date,0);
  const end = move(date,1);
  const day = key(date);
  return calendar.events.filter(event => {
    if (event.allDay) return event.start.slice(0,10) <= day && (event.start.slice(0,10) === day || event.end?.slice(0,10) > day);
    const begins = new Date(event.start);
    return begins < end && (begins >= start || (event.end && new Date(event.end) > start));
  }).sort((a,b) => Number(b.allDay)-Number(a.allDay) || Date.parse(a.start)-Date.parse(b.start))
    .map(event => ({ ...event, label:event.allDay ? 'All day' : new Date(event.start) < start ? 'Continues' : format(new Date(event.start),timeOptions) }));
}
async function refreshCalendar(loading = true) {
  const version = ++requestVersion;
  if (!state.connected) { calendar = {events:[]}; calendarMessage = ''; return render(); }
  if (loading) { calendarMessage = 'Loading calendar…'; render(); }
  try {
    const next = await request('/api/calendar?week=' + key(week));
    if (version !== requestVersion) return;
    if (!loading && !calendarMessage && JSON.stringify(next) === JSON.stringify(calendar)) return;
    calendar = next;
    calendarMessage = '';
  } catch (error) {
    if (version !== requestVersion) return;
    calendarMessage = error.message;
  }
  render();
}
const btn = (label, action, symbol, primary = false) => `<button type="button" class="button ${primary ? 'primary' : ''}" data-action="${action}">${symbol ? icon(symbol) : ''}${label}</button>`;
const iconBtn = (label, action, symbol) => `<button type="button" class="icon-btn" data-action="${action}" aria-label="${label}">${icon(symbol)}</button>`;
function calendarPanel() {
  const days = Array.from({length:7},(_,i) => move(week,i));
  const range = shortRange(days[0], days[6]);
  const tomorrow = move(today,1);
  const agendaDays = days.map(date => {
    const isToday = sameDay(date,today);
    const isTomorrow = sameDay(date,tomorrow);
    const weekday = format(date,{weekday:'long'});
    const relative = isToday ? 'Today' : isTomorrow ? 'Tomorrow' : '';
    const events = eventsOn(date);
    const eventRows = events.map(event => `<li class="event">
      <span class="event-time">${esc(event.label)}</span>
      <strong class="event-name">${esc(event.name)}</strong>
    </li>`).join('');
    return `<li class="agenda-day"${isToday ? ' aria-current="date"' : ''}>
      <h3 class="agenda-date"><span>${esc(weekday)}</span><span class="agenda-date-detail">${relative ? '<span class="agenda-relative">' + relative + '</span> · ' : ''}<time datetime="${key(date)}">${esc(dateText(date))}</time></span></h3>
      ${eventRows ? '<ul class="day-events">' + eventRows + '</ul>' : '<p class="agenda-empty">No plans</p>'}
    </li>`;
  }).join('');
  const agendaContents = calendarMessage
    ? '<p class="empty" role="status">' + esc(calendarMessage) + '</p>'
    : state.connected || state.demo
      ? '<ol class="agenda-days" aria-label="Seven-day schedule">' + agendaDays + '</ol>'
      : '<p class="empty"><button type="button" data-action="settings">Connect your shared calendar</button></p>';
  const returnButton = sameDay(week,today) ? '' : '<button type="button" class="button" data-action="today">Back to today</button>';
  return `<section class="calendar" aria-labelledby="calendar-title">
    <div class="section-head calendar-head">
      <div class="section-title">${icon('calendar')}<h2 id="calendar-title">Family calendar</h2></div>
      <div class="week-controls">${iconBtn('Previous week','prev','left')}<strong aria-live="polite">${esc(range)}</strong>${iconBtn('Next week','next','right')}</div>
    </div>
    ${returnButton || calendar.stale ? `<div class="calendar-status">${calendar.stale ? '<span>Last synced schedule</span>' : ''}${returnButton}</div>` : ''}
    <div class="agenda">${agendaContents}</div>
    </section>`;
}
function shortRange(first,last) {
  if (first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear()) return dateText(first) + '–' + last.getDate();
  return dateText(first) + '–' + dateText(last);
}
function personColor(color) {
  return palette[color] || `hsl(${Math.round(color * 137.508) % 360} 42% 46%)`;
}
function avatar(person) {
  return `<span class="avatar" style="--person-color:${personColor(person.color)}">${person.photo ? `<img alt="" src="${esc(person.photo)}">` : esc(person.name.slice(0,1).toLocaleUpperCase())}</span>`;
}
const starCount = count => count + (count === 1 ? ' star' : ' stars');
const personName = id => state.people.find(person => person.id === id)?.name || 'Family member';

function collection(count) {
  const slots = 10;
  return `<span class="star-total"><strong>${count}</strong> ${count === 1 ? 'star' : 'stars'}</span>
    <div class="star-collection" aria-hidden="true">${Array.from({length:slots}, (_, index) =>
    `<span class="star-slot${index < count ? ' filled' : ''}">${icon('star')}</span>`).join('')}</div>`;
}

function starPanel() {
  const { counts, previous, round, roundEndTime } = state.game;
  const winners = previous.winners.map(personName);
  const title = winners.length > 1 ? 'Sunday’s winners' : 'Sunday’s winner';
  const winnerNames = new Intl.ListFormat(undefined,{type:'conjunction'}).format(winners);
  const scores = state.people.map(person => `
    <div class="star-player" style="--person-color:${personColor(person.color)}">
      <button type="button" class="award-portrait" data-action="star" data-id="${esc(person.id)}" aria-label="Give ${esc(person.name)} a star">
        ${avatar(person)}<span class="portrait-star">${icon('star')}</span>
      </button>
      <button type="button" class="profile-name" data-action="edit-person" data-id="${esc(person.id)}" aria-label="Edit ${esc(person.name)}’s profile">${esc(person.name)}${icon('edit')}</button>
      ${collection(counts[person.id])}
    </div>`).join('');
  return `<section class="star-club" aria-labelledby="stars-title">
    <div class="star-head">
      <img class="star-sticker" src="/star-sticker.webp" width="380" height="249" alt="">
      <div><h2 id="stars-title">Star Club</h2><p>Tap a portrait to give a star.</p></div>
    </div>
    <div class="round-info"><span>${icon('calendar')} Ends Sun, ${esc(dateText(fromKey(round)))} · ${esc(roundEndTime)}</span>${btn('Add person','add-person','plus')}</div>
    ${state.people.length ? '<div class="star-players">' + scores + '</div>' : '<p class="empty star-empty">Add a family member to start giving stars.</p>'}
    <div class="star-footer">
      <div class="winner">${icon('trophy')}<div><span>${winners.length ? title : 'Previous round'} · ${esc(dateText(fromKey(previous.round)))}</span><strong>${winners.length ? esc(winnerNames) + ' · ' + starCount(previous.score) : 'No stars recorded'}</strong></div></div>
      ${btn('Activity','activity','history')}
    </div>
  </section>`;
}
function render() {
  if (!state) return;
  const target = document.activeElement;
  const action = board.contains(target) ? target.dataset.action : null;
  const id = target?.dataset?.id;
  board.innerHTML = phoneView ? phoneStars() :
    calendarPanel() + starPanel() + (state.demo ? '<p class="preview-note">Sample household</p>' : '');
  if (action) [...board.querySelectorAll('[data-action]')].find(item => item.dataset.action === action && item.dataset.id === id)?.focus({preventScroll:true});
}
function phoneStars() {
  const people = state.people.map(person => `
    <li><button class="phone-person" type="button" data-action="star" data-id="${esc(person.id)}" aria-label="Give ${esc(person.name)} a star">
      ${avatar(person)}<span>${esc(person.name)}</span>
    </button></li>`).join('');
  return `<h1 id="phone-stars-title">Give a star</h1>
    ${people ? '<p>Tap a person to give them a star.</p><ul class="phone-people">' + people + '</ul>' :
      '<p class="empty">Add a family member on the Daymark board first.</p>'}`;
}
function showDialog(title, body, invoker = document.activeElement) {
  if (!dialog.open) dialogInvoker = invoker;
  dialog.setAttribute('aria-labelledby','dialog-title');
  dialog.innerHTML = `<header class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${iconBtn('Close','close','close')}</header>${body}`;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector('[data-action=close]').focus();
}
function showForm(title, body, submit, onSubmit) {
  showDialog(title,`<form>${body}<p class="error" role="alert"></p><div class="actions">${btn('Cancel','close')}<button class="button primary" type="submit">${esc(submit)}</button></div></form>`);
  const form = dialog.querySelector('form');
  form.addEventListener('submit',async event => {
    event.preventDefault();
    const save = form.querySelector('[type=submit]');
    save.disabled = true;
    form.querySelector('.error').textContent = '';
    try {
      await onSubmit(new FormData(form));
      dialog.close();
    } catch (error) {
      form.querySelector('.error').textContent = error.message || 'Try again in a moment.';
    } finally { save.disabled = false; }
  });
  return form;
}
async function resizePhoto(file) {
  const blob = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = blob;
    await photo.decode();
    const canvas = document.createElement('canvas');
    const side = Math.min(photo.naturalWidth,photo.naturalHeight);
    canvas.width = canvas.height = 256;
    canvas.getContext('2d').drawImage(photo,(photo.naturalWidth-side)/2,(photo.naturalHeight-side)/2,side,side,0,0,256,256);
    return canvas.toDataURL('image/jpeg',.88);
  } finally { URL.revokeObjectURL(blob); }
}
function editPerson(person) {
  let photo = person?.photo || '';
  const color = person?.color ?? state.people.length;
  const form = showForm(person ? 'Edit profile' : 'Add a family member',`
    <label>Name<input name="name" maxlength="32" value="${esc(person?.name)}" autocomplete="off" required autofocus></label>
    <div class="photo-tools"><span id="photo-preview">${avatar({name:person?.name || '?',photo,color})}</span>
    <button class="text-button profile-camera" type="button" data-action="camera">${icon('camera')}<span>Take photo</span></button></div>
    <input id="camera-file" type="file" accept="image/*" capture="user" hidden>`, 'Save profile',async values => {
      await mutate({action:'person',id:person?.id,name:values.get('name'),photo});
      notify(person ? 'Profile updated.' : 'Family member added.');
    });
  form.classList.add('profile-form');
  if (person) {
    form.querySelector('.actions').insertAdjacentHTML('afterbegin',
      `<button class="text-button profile-delete" type="button" data-action="delete-person" data-id="${esc(person.id)}">Delete profile</button>`);
  }
  const input = form.querySelector('#camera-file');
  input.onchange = async () => {
    if (!input.files[0]) return;
    const save = form.querySelector('[type=submit]');
    save.disabled = true;
    try {
      photo = await resizePhoto(input.files[0]);
      form.querySelector('#photo-preview').innerHTML = avatar({name:form.elements.name.value,photo,color});
      form.querySelector('.error').textContent = '';
    } catch { form.querySelector('.error').textContent = 'This photo could not be opened. Try a JPEG or PNG.'; }
    finally { save.disabled = false; }
  };
}
function deletePerson(person) {
  const form = showForm('Delete profile?',
    `<p class="help">This permanently deletes ${esc(person.name)}’s profile, photo, and stars.</p>`,
    'Delete profile', async () => {
      await mutate({action:'delete-person',id:person.id});
      notify('Profile deleted.');
    });
  form.querySelector('[type=submit]').classList.replace('primary','danger');
  form.querySelector('[data-action=close]').focus();
}
function applyState(fresh) {
  if (!phoneView && state) {
    const previous = state.game.activity;
    const knownIds = new Set(previous.map(award => award.id));
    const firstKnown = fresh.game.activity.findIndex(award => knownIds.has(award.id));
    const added = firstKnown >= 0 ? fresh.game.activity.slice(0, firstKnown) :
      fresh.game.activity.filter(award => !previous.length || award.at >= previous[0].at);
    pendingAwards.push(...added.reverse());
  }
  state = fresh;
  render();
}
function playNextAward() {
  if (celebrating || (dialog.open && !dialog.querySelector('.phone-qr'))) return;
  while (pendingAwards.length) {
    const award = pendingAwards.shift();
    if (!state.game.activity.some(entry => entry.id === award.id)) continue;
    celebrating = true;
    celebrateStar(award.person, award.round);
    notify(personName(award.person) + ' earned a star!');
    setTimeout(() => {
      celebrating = false;
      playNextAward();
    }, celebrationDuration);
    break;
  }
}
function celebrateStar(person, round) {
  const button = board.querySelector(`[data-action="star"][data-id="${CSS.escape(person)}"]`);
  if (!button) return;
  const card = button.closest('.star-player');
  const target = round === state.game.round && state.game.counts[person] <= 10 ?
    [...card.querySelectorAll('.filled')].at(-1) : card.querySelector('.star-total');
  const duration = celebrationDuration;
  target?.classList.add('star-landed');
  setTimeout(() => target?.classList.remove('star-landed'), duration);
  document.querySelector('.star-celebration')?.remove();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const effect = document.createElement('div');
  effect.className = 'star-celebration';
  effect.setAttribute('aria-hidden', 'true');
  effect.style.setProperty('--celebration-length', duration + 'ms');
  const confetti = Array.from({length:48}, (_, index) =>
    `<i style="--x:${2 + index * 2}%;--y:${(index * 37) % 103}%;--delay:${(index % 7) * 55}ms"></i>`).join('');
  effect.innerHTML = `${confetti}<div class="star-celebration-message">
    <img src="/star-sticker.webp" width="380" height="249" alt="">
    <strong>+1</strong>
    <p>${esc(personName(person))} earned a star!</p>
  </div>`;
  (dialog.open ? dialog : document.body).append(effect);
  setTimeout(() => effect.remove(), duration);
}
function showStarQr() {
  const href = new URL('/stars/', location.origin).href;
  showDialog('Give stars by phone', `
    <div class="phone-qr">
      <p>Scan with your phone’s camera while connected to the same Wi-Fi.</p>
      <img src="/api/star-qr?origin=${encodeURIComponent(location.origin)}" width="240" height="240" alt="QR code for the Daymark star page">
      <a href="${esc(href)}" target="_blank" rel="noopener">Open the star page</a>
    </div>`);
}

function giveStar(button) {
  if (syncing) return;
  const person = button.dataset.id;
  showDialog('A star for ' + personName(person), `
    <form class="star-challenge">
      <p class="help">Grown-ups, solve this to give a star.</p>
      <p class="star-equation" aria-live="polite"></p>
      <output class="star-answer" aria-label="Your answer">—</output>
      <p class="error" role="alert"></p>
      <fieldset class="star-keypad" aria-label="Number keypad" disabled>
        ${[1,2,3,4,5,6,7,8,9].map(n => `<button type="button" class="button" data-key="${n}">${n}</button>`).join('')}
        <button type="button" class="button keypad-clear" data-key="clear">Clear</button>
        <button type="button" class="button" data-key="0">0</button>
        <button type="button" class="button" data-key="erase" aria-label="Delete last digit">${icon('erase')}</button>
      </fieldset>
      <button type="submit" class="button primary star-check" disabled>Check answer</button>
      <button type="button" class="button star-retry" hidden>Get a new question</button>
    </form>`, button);
  const form = dialog.querySelector('form');
  const equation = form.querySelector('.star-equation');
  const keypad = form.querySelector('fieldset');
  const output = form.querySelector('output');
  const error = form.querySelector('.error');
  const submit = form.querySelector('[type=submit]');
  const retry = form.querySelector('.star-retry');
  let challenge;
  let answer = '';

  function updateAnswer(value) {
    answer = value;
    output.value = answer || '—';
    submit.disabled = !answer || keypad.disabled;
  }
  async function loadQuestion(focusKeypad = false) {
    retry.hidden = true;
    challenge = null;
    keypad.disabled = true;
    updateAnswer('');
    error.textContent = '';
    equation.textContent = 'Getting a question…';
    try {
      challenge = await request('/api/star-challenge',{person});
      equation.textContent = challenge.question;
      keypad.disabled = false;
      if (focusKeypad && dialog.open) keypad.querySelector('button').focus();
    } catch (failure) {
      equation.textContent = 'Question unavailable';
      error.textContent = failure.message;
      retry.hidden = false;
    }
  }
  function press(key) {
    if (keypad.disabled) return;
    if (key === 'clear') updateAnswer('');
    else if (key === 'erase') updateAnswer(answer.slice(0,-1));
    else if (answer.length < 2) updateAnswer(answer + key);
  }
  keypad.addEventListener('click', event => {
    const key = event.target.closest('[data-key]')?.dataset.key;
    if (key) press(key);
  });
  function handleKey(event) {
    if (/^[0-9]$/.test(event.key) || event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      press(event.key === 'Backspace' ? 'erase' : event.key === 'Delete' ? 'clear' : event.key);
    }
  }
  dialog.addEventListener('keydown', handleKey);
  dialog.addEventListener('close', () => dialog.removeEventListener('keydown', handleKey), {once:true});
  retry.addEventListener('click', () => loadQuestion(true));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!challenge || !answer || syncing || keypad.disabled) return;
    keypad.disabled = submit.disabled = true;
    error.textContent = '';
    submit.textContent = 'Checking…';
    try {
      await mutate({action:'star',person,id:challenge.id,answer:Number(answer),timeZone});
      if (form.isConnected && dialog.open) dialog.close();
      if (phoneView) notify(personName(person) + ' earned a star!');
      else playNextAward();
    } catch (failure) {
      error.textContent = failure.message;
      if (failure.status === 410) {
        retry.hidden = false;
        retry.focus();
      } else {
        keypad.disabled = false;
        updateAnswer(failure.status === 422 ? '' : answer);
        keypad.querySelector('button').focus();
      }
    } finally { submit.textContent = 'Check answer'; }
  });
  loadQuestion();
}
function undo(entry) {
  showForm('Undo star?',`<p class="help">Remove one star from ${esc(personName(entry.person))}.</p>`, 'Undo star',async () => {
    await mutate({action:'undo-star',id:entry.id,timeZone});
    notify('Star removed.');
  });
}
function activity() {
  const rows = state.game.activity.map(entry => {
    const date = format(new Date(entry.at),{month:'short',day:'numeric',...timeOptions,timeZone:state.game.timeZone});
    return `<div class="manage-row"><div><strong>${esc(personName(entry.person))} earned a star</strong><p class="help">${esc(date)}</p></div>${entry.round === state.game.round ? `<button class="button" data-action="undo" data-id="${esc(entry.id)}">Undo</button>` : ''}</div>`;
  }).join('');
  showDialog('Star activity',rows || '<p class="empty">Awarded stars will appear here.</p>');
}
function settings() {
  const form = showForm('Settings',`
    <label class="theme-picker">Theme on this device
      <select>${Object.entries(themes).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select>
    </label>
    <label>Calendar subscription URL (optional)<input type="url" name="url" autocomplete="off" placeholder="https://…/calendar.ics" aria-describedby="calendar-url-help"></label>
    <p class="help" id="calendar-url-help">${state.connected ? 'Your calendar is connected. Enter a new iCal link to replace it.' : 'Paste the iCal subscription address from your family calendar.'}</p>
    <p class="help">Star rounds end Sundays at ${esc(state.game.roundEndTime)} (${esc(state.game.timeZone)}).</p>
    ${state.connected ? '<div class="photo-tools">' + btn('Disconnect calendar','disconnect') + '</div>' : ''}`,
    'Save settings',async values => {
      const url = values.get('url').trim();
      if (!url) return;
      await mutate({action:'calendar',url});
      await refreshCalendar();
      notify(calendarMessage || 'Calendar connected.');
    });
  const calendarUrl = form.elements.namedItem('url');
  calendarUrl.addEventListener('input', () => {
    if (!calendarUrl.value.trim()) calendarUrl.value = '';
  });
  const themePicker = form.querySelector('.theme-picker select');
  themePicker.value = themeRoot.dataset.theme;
  themePicker.addEventListener('change', () => {
    applyTheme(themePicker.value);
    try {
      localStorage.setItem(themeKey, themeRoot.dataset.theme);
    } catch {
      notify('This browser couldn’t remember your theme.');
    }
  });
}
function handle(event) {
  const button = event.target.closest('button[data-action]');
  if (!button || !state) return;
  const { action,id } = button.dataset;
  switch (action) {
    case 'prev':
    case 'next':
      week = move(week,action === 'next' ? 7 : -7);
      refreshCalendar();
      break;
    case 'today':
      week = today;
      refreshCalendar();
      board.querySelector('[data-action=next]').focus({preventScroll:true});
      break;
    case 'add-person': editPerson(); break;
    case 'edit-person': editPerson(state.people.find(person => person.id === id)); break;
    case 'delete-person': deletePerson(state.people.find(person => person.id === id)); break;
    case 'camera': dialog.querySelector('#camera-file').click(); break;
    case 'star': giveStar(button); break;
    case 'undo': undo(state.game.activity.find(entry => entry.id === id)); break;
    case 'activity': activity(); break;
    case 'settings': settings(); break;
    case 'disconnect':
      showForm('Disconnect calendar?', '<p class="help">This removes the saved subscription address from Daymark.</p>', 'Disconnect', async () => {
        await mutate({action:'calendar',url:''});
        await refreshCalendar();
        notify('Calendar disconnected.');
      });
      break;
    case 'close': dialog.close(); break;
  }
}
dialog.addEventListener('close',() => {
  if (!phoneView) playNextAward();
  if (!dialogInvoker) return;
  if (dialogInvoker.isConnected) dialogInvoker.focus({preventScroll:true});
  else {
    const {action,id} = dialogInvoker.dataset;
    const replacement = [...board.querySelectorAll('[data-action]')].find(item =>
      item.dataset.action === action && item.dataset.id === id);
    const fallback = phoneView ? 'star' : action === 'edit-person' ? 'add-person' : 'activity';
    (replacement || board.querySelector(`[data-action=${fallback}]`))?.focus({preventScroll:true});
  }
  dialogInvoker = null;
});
board.addEventListener('click',handle);
dialog.addEventListener('click',handle);
if (!phoneView) {
  const settingsButton = document.querySelector('#settings');
  settingsButton.innerHTML = icon('gear');
  settingsButton.onclick = () => { if (state) settings(); };
  const qrButton = document.querySelector('#star-qr');
  qrButton.innerHTML = icon('qr');
  qrButton.onclick = showStarQr;
  tick();
  setInterval(tick,15000);
}
async function syncState(awardsOnly = false) {
  if (syncing || document.hidden || (dialog.open && !dialog.querySelector('.phone-qr'))) return;
  const previous = state;
  const path = awardsOnly ? statePath + '&awardHead=' + encodeURIComponent(previous.game.activity[0]?.id ?? '') : statePath;
  try {
    const fresh = await request(path);
    if (syncing || state !== previous || (dialog.open && !dialog.querySelector('.phone-qr'))) return;
    if (fresh && JSON.stringify(fresh) !== JSON.stringify(previous)) {
      applyState(fresh);
      if (!phoneView && previous.connected && !fresh.connected) refreshCalendar();
    }
    if (!phoneView) {
      playNextAward();
      if (!awardsOnly && state.connected) refreshCalendar(false);
    }
  } catch {
    // Keep the board available and retry at the next interval.
  }
}
try {
  applyState(await request(statePath));
  if (!phoneView) {
    refreshCalendar();
    setInterval(() => syncState(true), 2500);
  }
  setInterval(syncState,15000);
} catch (error) {
  board.innerHTML = '<p class="empty">' + esc(error.message) + ' Refresh to try again.</p>';
}
