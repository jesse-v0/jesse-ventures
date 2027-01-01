// ============================================================
// jesse.ventures — 2027 Calendar
// The address after # picks the view, so Back works and any
// view can be linked:
//   #month/2027-03-01   #week/2027-03-08
//   #day/2027-03-08     #event/<id>
// Events live in Netlify (see netlify/functions/calendar.mjs).
// ============================================================

(function () {
  'use strict';

  const API = '/api/calendar';
  const FIRST = '2027-01-01';
  const LAST = '2027-12-31';
  const DAY_MS = 86400000;
  const LANES = 3; // event rows shown per week before "+n"

  const STICKERS = {
    trip:     { emoji: '✈️', name: 'Trip',     color: '#a9dcff' },
    food:     { emoji: '🍜', name: 'Food',     color: '#ffcf9e' },
    music:    { emoji: '🎵', name: 'Show',     color: '#d8c4ff' },
    party:    { emoji: '🎂', name: 'Birthday', color: '#ffbcd6' },
    friends:  { emoji: '🧸', name: 'People',   color: '#ffe58a' },
    outdoors: { emoji: '🏕️', name: 'Outside',  color: '#b5ebb4' },
    home:     { emoji: '🏠', name: 'Home',     color: '#a8ebe0' },
    other:    { emoji: '⭐', name: 'Other',    color: '#e6dfd2' },
  };

  const DOW = [['日', 'Sun'], ['月', 'Mon'], ['火', 'Tue'], ['水', 'Wed'], ['木', 'Thu'], ['金', 'Fri'], ['土', 'Sat']];

  // ── Characters ────────────────────────────────────────────
  // One little friend per month. All share the same face.

  function face(x, y) {
    return `<g stroke="none"><circle cx="${x - 13}" cy="${y}" r="3.6" fill="#4a3040"/><circle cx="${x + 13}" cy="${y}" r="3.6" fill="#4a3040"/>
      <ellipse cx="${x - 21}" cy="${y + 8}" rx="5" ry="3.2" fill="#ff8fab"/><ellipse cx="${x + 21}" cy="${y + 8}" rx="5" ry="3.2" fill="#ff8fab"/></g>
      <path d="M${x - 5} ${y + 5}q2.5 4 5 0q2.5 4 5 0" fill="none" stroke-width="2.4"/>`;
  }

  function draw(body) {
    return `<svg viewBox="0 0 120 120" stroke="#4a3040" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  const petals = (n, r, size, color) => Array.from({ length: n }, (_, i) =>
    `<circle cx="${60 + r * Math.sin(i * 2 * Math.PI / n)}" cy="${62 - r * Math.cos(i * 2 * Math.PI / n)}" r="${size}" fill="${color}"/>`).join('');

  const MONTHS = [
    { en: 'January', friend: 'Year of the Sheep!', bg: '#ffd3d3', soft: '#ffe6e6', deep: '#b3303f',
      art: petals(9, 33, 15, '#fff') + `<circle cx="60" cy="62" r="33" fill="#fff" stroke="none"/>
        <ellipse cx="27" cy="62" rx="11" ry="7" fill="#ffd9c4" transform="rotate(-20 27 62)"/><ellipse cx="93" cy="62" rx="11" ry="7" fill="#ffd9c4" transform="rotate(20 93 62)"/>
        <ellipse cx="60" cy="66" rx="29" ry="24" fill="#ffe9dc"/>${face(60, 64)}<circle cx="60" cy="20" r="8" fill="#ff9d3c"/><path d="M60 12q5-6 10-4" fill="none"/>` },
    { en: 'February', friend: 'Little Oni says beans, please', bg: '#ffc9dd', soft: '#ffe0ec', deep: '#ad2f66',
      art: `<path d="M34 36L28 14L50 26ZM86 36L92 14L70 26Z" fill="#ffe27a"/><circle cx="60" cy="66" r="40" fill="#ff9fa8"/>
        <path d="M26 50q4-22 18-20q4-12 16-6q12-6 16 6q14-2 18 20q-10 4-16-4q-9 8-18 0q-9 8-18 0q-6 8-16 4Z" fill="#7a4a63"/>${face(60, 68)}<path d="M52 82l3 6l3-6M62 82l3 6l3-6" fill="#fff" stroke-width="2"/>` },
    { en: 'March', friend: 'Dango trio', bg: '#d5f0c9', soft: '#e8f8e1', deep: '#3b7430',
      art: `<path d="M60 4V118" stroke-width="5"/><circle cx="60" cy="26" r="19" fill="#ffb8cf"/><circle cx="60" cy="92" r="19" fill="#b4dd92"/><circle cx="60" cy="59" r="25" fill="#fff"/>${face(60, 57)}` },
    { en: 'April', friend: 'Sakura is out!', bg: '#ffd6e6', soft: '#ffebf3', deep: '#b43a72',
      art: petals(5, 28, 23, '#ffb3cf') + `<circle cx="60" cy="62" r="27" fill="#ffe3ee"/>${face(60, 61)}` },
    { en: 'May', friend: 'Koi kite weather', bg: '#bfe6ff', soft: '#dbf2ff', deep: '#1f6699',
      art: `<path d="M96 60L116 38V82Z" fill="#4f9fe0"/><path d="M14 62Q18 28 56 30Q84 32 102 60Q84 90 56 92Q18 94 14 62Z" fill="#7cc0f5"/>
        <path d="M70 34q12 26 0 54M84 42q8 18 0 38" fill="none" stroke="#fff"/><path d="M50 30q10-16 24 2Z" fill="#4f9fe0"/>${face(42, 60)}` },
    { en: 'June', friend: 'Rain, rain, go away', bg: '#d4d3fa', soft: '#e7e6fd', deep: '#5647a8',
      art: `<path d="M60 4V16" /><path d="M44 74Q26 104 22 112Q34 106 42 114Q52 106 60 114Q68 106 78 114Q86 106 98 112Q94 104 76 74Z" fill="#fff"/>
        <circle cx="60" cy="48" r="33" fill="#fff"/><path d="M42 77q18 8 36 0" fill="none" stroke="#7d8cf0" stroke-width="6"/>${face(60, 47)}<path d="M12 40v8M106 34v8M16 78v8M104 72v8" stroke="#6c9be8"/>` },
    { en: 'July', friend: 'Shaved ice season', bg: '#b8f0ec', soft: '#d8f8f5', deep: '#16716d',
      art: `<path d="M18 62Q20 18 60 14Q100 18 102 62Z" fill="#fff"/><path d="M28 42Q34 16 60 14Q86 16 92 42q-8 10-14 0q-8 14-18 2q-10 12-18-2q-8 10-14 0Z" fill="#ff7f9c"/><circle cx="60" cy="11" r="7" fill="#e8364f"/>
        <path d="M14 62H106L88 104H32Z" fill="#8fd8f2"/>${face(60, 78)}` },
    { en: 'August', friend: 'Watermelon on the porch', bg: '#ffe08a', soft: '#ffeebb', deep: '#9a5200',
      art: `<path d="M8 44H112Q108 104 60 106Q12 104 8 44Z" fill="#5fb55f"/><path d="M18 44H102Q98 94 60 95Q22 94 18 44Z" fill="#ff7d86"/>${face(60, 62)}<path d="M34 54v4M86 54v4M44 84v3M76 84v3" />` },
    { en: 'September', friend: 'Moon-viewing bunny', bg: '#cfd6ff', soft: '#e3e7ff', deep: '#3d4ca3',
      art: `<circle cx="60" cy="60" r="55" fill="#ffeb99" stroke="none"/><ellipse cx="44" cy="30" rx="9" ry="25" fill="#fff" transform="rotate(-8 44 30)"/><ellipse cx="76" cy="30" rx="9" ry="25" fill="#fff" transform="rotate(8 76 30)"/>
        <ellipse cx="44" cy="32" rx="3.5" ry="15" fill="#ffb8cf" stroke="none" transform="rotate(-8 44 32)"/><ellipse cx="76" cy="32" rx="3.5" ry="15" fill="#ffb8cf" stroke="none" transform="rotate(8 76 32)"/><ellipse cx="60" cy="74" rx="37" ry="31" fill="#fff"/>${face(60, 73)}` },
    { en: 'October', friend: 'Boo from Kabocha', bg: '#ffcf9f', soft: '#ffe5c9', deep: '#9c4300',
      art: `<path d="M60 30q-4-16 10-20" fill="none" stroke="#4d8b45" stroke-width="7"/><ellipse cx="34" cy="68" rx="24" ry="34" fill="#ff9838"/><ellipse cx="86" cy="68" rx="24" ry="34" fill="#ff9838"/><ellipse cx="60" cy="68" rx="32" ry="38" fill="#ffad55"/>${face(60, 68)}` },
    { en: 'November', friend: 'Hot sweet potato!', bg: '#f5c9b0', soft: '#fbe2d4', deep: '#963b20',
      art: `<path d="M30 92Q14 58 42 28Q62 8 84 24Q106 44 92 78Q78 112 52 110Q38 108 30 92Z" fill="#b0588a"/><path d="M40 34Q62 10 84 24Q98 36 98 52Q66 62 40 34Z" fill="#ffdc7d"/>${face(60, 74)}<path d="M36 18q-5-5 0-10M52 12q-5-5 0-10" fill="none"/>` },
    { en: 'December', friend: 'Penguin, home from the ice', bg: '#c5e8e0', soft: '#e0f4ef', deep: '#1d6b57',
      art: `<path d="M22 66L8 88L26 86ZM98 66L112 88L94 86Z" fill="#4c5f86"/><ellipse cx="46" cy="112" rx="12" ry="5" fill="#ffb13c"/><ellipse cx="74" cy="112" rx="12" ry="5" fill="#ffb13c"/><ellipse cx="60" cy="66" rx="41" ry="45" fill="#4c5f86"/>
        <path d="M60 46Q46 34 34 50Q24 78 40 100Q60 112 80 100Q96 78 86 50Q74 34 60 46Z" fill="#fff"/>${face(60, 62)}<path d="M28 34Q36 2 74 8L92 34Z" fill="#e8475b"/><path d="M26 36H94" stroke="#fff" stroke-width="9"/><circle cx="80" cy="9" r="7" fill="#fff"/>` },
  ];

  // ── Dates (plain YYYY-MM-DD text, so time zones can't shift them) ──

  const utc = (iso) => new Date(iso + 'T00:00:00Z');
  const iso = (date) => date.toISOString().slice(0, 10);
  const isRealDay = (day) => !Number.isNaN(utc(day).getTime()) && iso(utc(day)) === day;
  const plus = (day, n) => iso(new Date(utc(day).getTime() + n * DAY_MS));
  const daysApart = (a, b) => Math.round((utc(b) - utc(a)) / DAY_MS);
  const weekday = (day) => utc(day).getUTCDay();
  const weekStart = (day) => plus(day, -weekday(day));
  const monthOf = (day) => Number(day.slice(5, 7)) - 1;
  const inYear = (day) => day >= FIRST && day <= LAST;
  const clamp = (day) => (day < FIRST ? FIRST : day > LAST ? LAST : day);
  const monthFirst = (m) => `2027-${String(m + 1).padStart(2, '0')}-01`;
  const say = (day, options) => utc(day).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
  const longDay = (day) => say(day, { weekday: 'long', month: 'long', day: 'numeric' });
  const shortDay = (day) => say(day, { month: 'short', day: 'numeric' });

  function realToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ── State ─────────────────────────────────────────────────

  const $ = (id) => document.getElementById(id);
  const state = { events: [], owner: false, ready: true, loaded: false, view: 'month', day: clamp(realToday()), id: null };
  let passcode = localStorage.getItem('calendar-passcode') || '';
  let afterUnlock = null;
  let editing = null;

  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    if (tag === 'button' && !(props && props.type)) node.type = 'button';
    node.append(...children.filter((child) => child !== null));
    return node;
  }

  const sticker = (event) => STICKERS[event.type] || STICKERS.other;
  const byStart = (a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end)
    || a.time.localeCompare(b.time) || a.title.localeCompare(b.title);
  const eventsOn = (day) => state.events.filter((e) => e.start <= day && e.end >= day);

  function clock(time) {
    const [h, m] = time.split(':').map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  }

  // ── Talking to the server ─────────────────────────────────

  async function call(method, options = {}) {
    const headers = {};
    const code = options.passcode === undefined ? passcode : options.passcode;
    if (code) headers['x-calendar-passcode'] = encodeURIComponent(code);
    if (options.body) headers['content-type'] = 'application/json';
    const response = await fetch(API + (options.query || ''), {
      method, headers, body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      const error = new Error((data && data.error) || 'Could not reach the calendar. Please try again.');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function accept(data) {
    state.events = data.events.sort(byStart);
    state.owner = data.owner;
    state.ready = data.ready;
    state.loaded = true;
    $('status').textContent = '';
  }

  async function load() {
    try {
      accept(await call('GET'));
    } catch (error) {
      if (passcode && error.status === 401) {
        forget();
        return load();
      }
      $('status').textContent = error instanceof TypeError || !error.status
        ? 'Could not load the events. Check your connection and refresh.' : error.message;
    }
    render();
  }

  function forget() {
    passcode = '';
    localStorage.removeItem('calendar-passcode');
  }

  // ── Getting around ────────────────────────────────────────

  function go(view, value) {
    const hash = `#${view}/${value}`;
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function readHash() {
    const [view, value] = location.hash.slice(1).split('/');
    state.id = null;
    if (view === 'event' && value) {
      state.view = 'event';
      state.id = value;
    } else if (['month', 'week', 'day'].includes(view) && /^2027-\d\d-\d\d$/.test(value || '') && isRealDay(value)) {
      state.view = view;
      state.day = value;
    } else {
      state.view = 'month';
    }
  }

  // The first day of the view one step away, or null past the edge of 2027
  function stepTarget(n) {
    if (state.view === 'month') {
      const m = monthOf(state.day) + n;
      return m < 0 || m > 11 ? null : monthFirst(m);
    }
    if (state.view === 'week') {
      const start = plus(weekStart(state.day), n * 7);
      return start > LAST || plus(start, 6) < FIRST ? null : clamp(start);
    }
    if (state.view === 'day') {
      const day = plus(state.day, n);
      return inYear(day) ? day : null;
    }
    return null;
  }

  // ── Views ─────────────────────────────────────────────────

  function bar(event, from, to, lane) {
    const s = sticker(event);
    const first = event.start < from ? from : event.start;
    const last = event.end > to ? to : event.end;
    const node = el('button', {
      className: 'bar' + (event.start < from ? ' bar--from' : '') + (event.end > to ? ' bar--to' : '') + (first === last ? ' bar--one' : ''),
      title: event.title,
      onclick: () => go('event', event.id),
    }, s.emoji, el('span', { className: 'bar-text', textContent: ' ' + event.title }));
    node.setAttribute('aria-label', `${event.title}, ${whenText(event)}`);
    node.style.setProperty('--sticker', s.color);
    node.style.gridColumn = `${weekday(first) + 1} / ${weekday(last) + 2}`;
    node.style.gridRow = lane + 1;
    return node;
  }

  function monthView() {
    const m = monthOf(state.day);
    const lastDay = m === 11 ? LAST : plus(monthFirst(m + 1), -1);
    const box = el('div', { className: 'month' });
    box.append(el('div', { className: 'dow' }, ...DOW.map(([ja, en]) => {
      const head = el('span', { textContent: ja, title: en });
      head.setAttribute('aria-label', en);
      head.lang = 'ja';
      return head;
    })));

    for (let start = weekStart(monthFirst(m)); start <= lastDay; start = plus(start, 7)) {
      const week = el('div', { className: 'week' });
      const from = start < monthFirst(m) ? monthFirst(m) : start;
      const to = plus(start, 6) > lastDay ? lastDay : plus(start, 6);
      const bars = el('div', { className: 'bars' });
      const laneEnds = [];
      const hidden = {};

      state.events.filter((e) => e.start <= to && e.end >= from).forEach((event) => {
        const first = event.start < from ? from : event.start;
        const last = event.end > to ? to : event.end;
        let lane = laneEnds.findIndex((end) => end < first);
        if (lane < 0) lane = laneEnds.length;
        laneEnds[lane] = last;
        if (lane < LANES) {
          bars.append(bar(event, from, to, lane));
        } else {
          for (let day = first; day <= last; day = plus(day, 1)) hidden[day] = (hidden[day] || 0) + 1;
        }
      });

      for (let i = 0; i < 7; i++) {
        const day = plus(start, i);
        if (day < from || day > to) {
          week.append(el('div', { className: 'cell cell--out' }));
          continue;
        }
        const num = el('button', { className: 'num', textContent: Number(day.slice(8)), onclick: (e) => { e.stopPropagation(); go('day', day); } });
        num.setAttribute('aria-label', longDay(day));
        const cell = el('div', {
          className: 'cell' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + (day === realToday() ? ' is-today' : ''),
          onclick: () => (state.owner ? openEditor(null, day) : go('day', day)),
        }, num);
        if (hidden[day]) {
          const more = el('button', { className: 'more', textContent: `+${hidden[day]}`, onclick: (e) => { e.stopPropagation(); go('day', day); } });
          more.setAttribute('aria-label', `${hidden[day]} more on ${longDay(day)}`);
          cell.append(more);
        }
        week.append(cell);
      }
      week.append(bars);
      box.append(week);
    }
    return box;
  }

  function card(event, day) {
    const s = sticker(event);
    const length = daysApart(event.start, event.end) + 1;
    const detail = [
      length > 1 ? `Day ${daysApart(event.start, day) + 1} of ${length}` : '',
      event.time && day === event.start ? clock(event.time) : '',
    ].filter(Boolean).join(', ');
    const node = el('button', { className: 'card', onclick: () => go('event', event.id) },
      el('span', { className: 'emoji', textContent: s.emoji }), event.title,
      el('small', { textContent: detail || s.name }));
    node.style.setProperty('--sticker', s.color);
    return node;
  }

  function weekView() {
    const start = weekStart(state.day);
    return el('div', { className: 'days' }, ...DOW.map(([ja], i) => {
      const day = plus(start, i);
      if (!inYear(day)) {
        return el('div', { className: 'daycol daycol--out' }, el('h2', { textContent: `${ja} ${say(day, { month: 'numeric', day: 'numeric' })}` }));
      }
      const open = el('button', { textContent: `${ja} ${say(day, { month: 'numeric', day: 'numeric' })}`, onclick: () => go('day', day) });
      open.setAttribute('aria-label', longDay(day));
      return el('div', { className: 'daycol' + (day === realToday() ? ' is-today' : '') }, el('h2', {}, open), ...eventsOn(day).map((e) => card(e, day)));
    }));
  }

  function emptyNote(text, action) {
    const box = el('div', { className: 'empty' });
    box.innerHTML = draw(MONTHS[monthOf(state.day)].art);
    box.firstChild.setAttribute('aria-hidden', 'true');
    box.append(el('p', { textContent: text }));
    if (action) box.append(action);
    return box;
  }

  function dayView() {
    const events = eventsOn(state.day);
    if (events.length) return el('div', { className: 'panel' }, ...events.map((e) => card(e, state.day)));
    return el('div', { className: 'panel' }, emptyNote('Nothing here yet. A perfect day for a nap!',
      el('button', { className: 'pill', textContent: '+ Add something', onclick: () => addFun(state.day) })));
  }

  function whenText(event) {
    const length = daysApart(event.start, event.end) + 1;
    const days = length > 1 ? `${shortDay(event.start)} to ${shortDay(event.end)} (${length} days)` : longDay(event.start);
    return days + (event.time ? `, ${clock(event.time)}` : '');
  }

  function eventView(event) {
    if (!event) {
      return el('div', { className: 'panel' }, emptyNote('That event is private, or it was deleted.',
        el('button', { className: 'pill', textContent: 'Back to the month', onclick: () => go('month', monthFirst(monthOf(state.day))) })));
    }
    const s = sticker(event);
    const actions = el('div', { className: 'solo-actions' },
      el('button', { className: 'pill', textContent: `See ${MONTHS[monthOf(event.start)].en}`, onclick: () => go('month', monthFirst(monthOf(event.start))) }));
    if (state.owner) {
      const remove = el('button', { className: 'pill', textContent: 'Delete' });
      remove.onclick = async () => {
        if (!remove.dataset.sure) {
          remove.dataset.sure = 'yes';
          remove.textContent = 'Really delete?';
          return;
        }
        remove.disabled = true;
        try {
          await call('DELETE', { query: '?id=' + encodeURIComponent(event.id) });
          state.events = state.events.filter((e) => e.id !== event.id);
          go('month', monthFirst(monthOf(event.start)));
        } catch (error) {
          $('status').textContent = error.message;
          remove.disabled = false;
        }
      };
      actions.append(el('button', { className: 'pill', textContent: 'Edit', onclick: () => openEditor(event) }), remove);
    }
    const box = el('div', { className: 'panel solo' },
      el('div', { className: 'emoji', textContent: s.emoji }),
      el('h2', { textContent: event.title }),
      el('p', { className: 'when', textContent: whenText(event) }),
      event.note ? el('p', { className: 'note', textContent: event.note }) : null,
      state.owner ? el('p', { className: 'who', textContent: event.public ? '👀 Everyone can see this' : '🔒 Only you can see this' }) : null,
      actions);
    box.style.setProperty('--sticker', s.color);
    return box;
  }

  function render() {
    const event = state.view === 'event' ? state.events.find((e) => e.id === state.id) : null;
    if (event) state.day = event.start;
    const m = monthOf(state.day);
    const month = MONTHS[m];

    const root = $('cal').style;
    root.setProperty('--bg', month.bg);
    root.setProperty('--soft', month.soft);
    root.setProperty('--deep', month.deep);
    $('mascot').innerHTML = draw(month.art);

    let heading = `${m + 1}月 ${month.en}`;
    if (state.view === 'day') heading = longDay(state.day);
    if (state.view === 'week') {
      heading = `${shortDay(clamp(weekStart(state.day)))} to ${shortDay(clamp(plus(weekStart(state.day), 6)))}`;
    }
    $('heading').textContent = heading;
    $('subheading').textContent = `2027. ${month.friend}`;

    [...$('months').children].forEach((chip, i) => {
      chip.setAttribute('aria-current', String(i === m));
    });
    [...$('views').children].forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.view === state.view));
    });
    $('prev').disabled = !stepTarget(-1);
    $('next').disabled = !stepTarget(1);
    $('today').hidden = !inYear(realToday());
    $('lock').textContent = state.owner ? 'Lock this device' : 'Unlock';

    const view = { month: monthView, week: weekView, day: dayView, event: () => eventView(event) }[state.view];
    if (!state.loaded && (state.view === 'event' || state.view === 'day')) $('stage').replaceChildren();
    else $('stage').replaceChildren(view());
  }

  // ── Forms ─────────────────────────────────────────────────

  function showError(form, text) {
    form.querySelector('.sheet-error').textContent = text;
  }

  function askPasscode(next) {
    afterUnlock = next || null;
    $('passcode-form').reset();
    showError($('passcode-form'), state.ready ? '' : 'No passcode has been set up in Netlify yet, so nothing can be added.');
    $('passcode-sheet').showModal();
  }

  function addFun(day) {
    if (state.owner) openEditor(null, day);
    else askPasscode(() => openEditor(null, day));
  }

  function openEditor(event, day) {
    const form = $('event-form');
    editing = event;
    form.reset();
    showError(form, '');
    $('event-title').textContent = event ? 'Change it' : 'Add fun';
    const values = event || { title: '', type: 'trip', start: day, end: day, time: '', note: '', public: false };
    ['title', 'type', 'start', 'end', 'time', 'note'].forEach((name) => { form.elements[name].value = values[name]; });
    form.elements.public.checked = values.public;
    form.elements.end.min = values.start;
    $('event-sheet').showModal();
    form.elements.title.focus();
  }

  async function submitting(form, work) {
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    showError(form, '');
    try {
      await work();
    } catch (error) {
      showError(form, error instanceof TypeError ? 'Could not connect. Nothing was saved, so please try again.' : error.message);
    } finally {
      button.disabled = false;
    }
  }

  $('passcode-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    submitting(form, async () => {
      const code = form.elements.passcode.value;
      accept(await call('GET', { passcode: code }));
      passcode = code;
      localStorage.setItem('calendar-passcode', code);
      $('passcode-sheet').close();
      render();
      if (afterUnlock) afterUnlock();
    });
  });

  $('event-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    submitting(form, async () => {
      const f = form.elements;
      const body = {
        id: editing ? editing.id : undefined,
        title: f.title.value, type: f.type.value, start: f.start.value, end: f.end.value || f.start.value,
        time: f.time.value, note: f.note.value, public: f.public.checked,
      };
      const { event } = await call('POST', { body });
      state.events = state.events.filter((item) => item.id !== event.id).concat(event).sort(byStart);
      $('event-sheet').close();
      if (editing) go('event', event.id);
      else go(state.view === 'event' ? 'month' : state.view, state.view === 'month' || state.view === 'event' ? monthFirst(monthOf(event.start)) : event.start);
    });
  });

  // Keep the last day on or after the first
  $('event-form').elements.start.addEventListener('change', (e) => {
    const end = $('event-form').elements.end;
    end.min = e.target.value || FIRST;
    if (!end.value || end.value < e.target.value) end.value = e.target.value;
  });

  document.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });

  // ── Set up ────────────────────────────────────────────────

  Object.entries(STICKERS).forEach(([type, s]) => {
    const option = el('label', {}, el('input', { type: 'radio', name: 'type', value: type }), el('span', { textContent: s.emoji }), s.name);
    option.style.setProperty('--sticker', s.color);
    $('sticker-picker').append(option);
  });

  MONTHS.forEach((month, i) => {
    const chip = el('button', { className: 'month-chip', onclick: () => go('month', monthFirst(i)) },
      `${i + 1}月`, el('small', { textContent: month.en.slice(0, 3) }));
    chip.style.setProperty('--chip', month.bg);
    $('months').append(chip);
  });

  $('views').addEventListener('click', (e) => {
    const view = e.target.dataset.view;
    if (!view) return;
    // From a month, open on today if it's in that month
    const today = realToday();
    const day = state.view === 'month' && inYear(today) && monthOf(today) === monthOf(state.day) ? today : state.day;
    go(view, view === 'month' ? monthFirst(monthOf(day)) : day);
  });
  $('prev').addEventListener('click', () => go(state.view, stepTarget(-1)));
  $('next').addEventListener('click', () => go(state.view, stepTarget(1)));
  $('today').addEventListener('click', () => go(state.view === 'event' ? 'day' : state.view, realToday()));
  $('add').addEventListener('click', () => {
    const today = realToday();
    const sameMonth = inYear(today) && monthOf(today) === monthOf(state.day);
    addFun(state.view === 'month' && sameMonth ? today : state.day);
  });
  $('lock').addEventListener('click', () => {
    if (!state.owner) return askPasscode();
    forget();
    state.owner = false;
    state.events = state.events.filter((e) => e.public);
    render();
  });

  window.addEventListener('hashchange', () => {
    readHash();
    render();
    $('heading').focus({ preventScroll: true });
  });

  readHash();
  render();
  load();
})();
