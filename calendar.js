/* This semester as a calendar: a week at a glance, the picked day, the exams, the holidays. The courses are the ones in the CGPA's
   current semester; hours, rooms, exams and dates are AUGSD's timetable (table.json). */
const Calendar = (() => {
  const LETTER = 'MTWHFS', DAYS = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' '), MONTHS = 'January February March April May June July August September October November December'.split(' ');
  const KIND = {L: 'Lecture', T: 'Tutorial', P: 'Lab'}, EXAM = {FN1: [9.5, 11], FN2: [11.5, 13], AN1: [14, 15.5], AN2: [16, 17.5], FN: [8, 11], AN: [15, 18]}, TINT = [262, 158, 42, 218, 328, 82, 14, 186, 296, 128, 350, 240];
  let list = [], T = null, day = null, open = null, lens, hold = null;

  /* ---- dates are "2027-01-07"; noon keeps clocks out of it ---- */
  const D = s => new Date(s + 'T12:00'), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, plus = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
  const wd = s => (D(s).getDay() + 6) % 7, monday = s => plus(s, -wd(s)), apart = (a, b) => Math.round((D(b) - D(a)) / 864e5), short = s => `${D(s).getDate()} ${MONTHS[D(s).getMonth()].slice(0, 3)}`;
  const clock = h => `${(Math.floor(h) + 11) % 12 + 1}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`, half = h => h < 12 ? 'am' : 'pm', range = (a, b) => `${clock(a)}${half(a) === half(b) ? '' : ' ' + half(a)} to ${clock(b)} ${half(b)}`, today = () => iso(Plan.today());
  const exam = s => { if (!s) return null; const [d, k] = s.split(' '), [dd, mm] = d.split('/'); return {on: `${T.year + 1}-${mm}-${dd}`, at: EXAM[k]}; };
  const read = {}, hours = s => (read[s] ??= (s.match(/[MTWHFS][\dA-C]/g) || []).map(x => [LETTER.indexOf(x[0]), parseInt(x[1], 16) + 7])).map(x => [...x]), slots = {}, keys = s => slots[s] ??= hours(s).map(x => x[0] * 32 + x[1]), masks = {}, mask = s => masks[s] ??= keys(s).reduce((m, x) => { m[x >> 6] |= 1 << ((x >> 5 & 1) * 16 + (x & 31) - 8); return m; }, [0, 0, 0]);

  /* hours that follow one another are one block: [day, first hour, how many] */
  const runs = at => { const out = []; for (const [d, h] of hours(at).sort((x, y) => x[0] - y[0] || x[1] - y[1])) { const p = out.at(-1); if (p && p[0] === d && p[1] + p[2] === h) p[2]++; else out.push([d, h, 1]); } return out; };

  /* ---- sections: yours if you set them (Plan.me.t); the others are a guess, the first set that fits together, without Saturdays if possible.
     A guess is remembered, so it only moves when something else takes its hours ---- */
  let guess = null; const guesses = () => guess ??= store.get('prism-guess', {});
  const isSet = (c, k) => { const id = Plan.me.t[c.code]?.[k]; return !!id && c.sec.some(s => s[0] === id); }, choices = c => [...new Set(c.sec.map(s => s[0][0]))].filter(k => c.sec.filter(s => s[0][0] === k).length > 1);
  function arrange(all, set = Plan.me.t) {
    const need = [], took = new Map(), hit = s => { for (const x of keys(s[1])) if (took.has(x)) return took.get(x); }, lay = (c, k, s) => { c.pick[k] = s; for (const x of keys(s[1])) took.set(x, c.name); }; let clash = null;
    for (const c of all) {
      c.pick = {}; const mine = set[c.code] || {};
      for (const k of new Set(c.sec.map(s => s[0][0]))) { const any = c.sec.filter(s => s[0][0] === k), one = any.find(s => s[0] === mine[k]) || (any.length === 1 && any[0]); if (one) { clash ??= hit(one); lay(c, k, one); } else { const old = guesses()[c.code]?.[k]; need.push([c, k, any.sort((a, b) => (b[0] === old) - (a[0] === old) || /S/.test(a[1]) - /S/.test(b[1]))]); } }
    }
    /* fewest choices first; a state that led nowhere is not tried twice */
    need.sort((a, b) => a[2].length - b[2].length); let tries = 0, used = [0, 0, 0]; const dead = new Set(), pickd = []; for (const x of took.keys()) used[x >> 6] |= 1 << ((x >> 5 & 1) * 16 + (x & 31) - 8);
    const fit = (i, a, b, c) => { if (i === need.length) return true; const key = i + '.' + a + '.' + b + '.' + c; if (dead.has(key) || ++tries > 40000) return false; for (const s of need[i][2]) { const m = mask(s[1]); if (m[0] & a || m[1] & b || m[2] & c) continue; pickd[i] = s; if (fit(i + 1, a | m[0], b | m[1], c | m[2])) return true; } dead.add(key); return false; };
    if (fit(0, ...used)) need.forEach(([c, k], i) => lay(c, k, pickd[i])); else for (const [c, k, any] of need) { const s = any.find(s => !hit(s)) || any[0]; clash ??= hit(s); lay(c, k, s); }
    return clash;
  }
  function gather() {
    T = Plan.table; const [y, h] = Plan.term(); list = []; if (!T || T.year !== y || T.sem !== h) { T = T && {...T, c: {}, days: [], from: '', to: '', stale: true}; return; }
    const rows = Plan.sem(Plan.here()).rows.filter(x => x.c && !x.c.includes('|')), seen = new Set();
    for (const x of rows) { const t = T.c[x.c] || T.c[Plan.twins(x.c).find(k => k in T.c)]; if (!t || seen.has(x.c)) continue; seen.add(x.c); list.push({code: x.c, name: Plan.name(x), mid: exam(t[0]), comp: exam(t[1]), sec: t[2], tint: TINT[list.length % TINT.length]}); }
    arrange(list); let news = false; for (const c of list) for (const k of choices(c)) if (!isSet(c, k) && guesses()[c.code]?.[k] !== c.pick[k][0]) { (guess[c.code] ??= {})[k] = c.pick[k][0]; news = true; } if (news) store.set('prism-guess', guess);
  }
  /* which sections of one part could be taken: the ones that are set stay, the guesses may move. Gives the course in the way, or null */
  function ways(c, k) {
    const firm = new Map(), rest = list.map(o => o === c ? {...o, sec: o.sec.filter(s => s[0][0] !== k)} : {...o}); for (const o of list) for (const q in o.pick) if (!(o === c && q === k) && (isSet(o, q) || !choices(o).includes(q))) for (const x of keys(o.pick[q][1])) firm.set(x, o.name);
    const sound = arrange(rest) == null; return s => { for (const x of keys(s[1])) if (firm.has(x)) return firm.get(x); return sound ? arrange(list.map(o => ({...o})), {...Plan.me.t, [c.code]: {...Plan.me.t[c.code], [k]: s[0]}}) || null : null; };
  }
  /* guesses from another device */
  function expect(o) { for (const c in o) Object.assign(guesses()[c] ??= {}, o[c]); store.set('prism-guess', guess); }
  function choose(code, k, id) { (Plan.me.t[code] ??= {})[k] = id; Plan.save(); gather(); }

  /* ---- everything on one date, by the clock ---- */
  const holiday = s => T.days.find(d => d[0] === s && d[2]), special = s => T.days.filter(d => d[0] === s && !d[2] && (!d[3] || d[3] === Plan.here()));
  const teaching = s => T.from && s >= T.from && s <= T.to && !(s >= T.mid[0] && s <= T.mid[1]) && !holiday(s);
  function events(s) {
    const out = [];
    if (teaching(s)) for (const c of list) for (const k in c.pick) {
      const [name, at, room, who] = c.pick[k]; for (const [d, h, n] of runs(at)) if (d === wd(s)) out.push({c, k, sec: name, room, who, a: h, b: h + n - 1 / 6});
    }
    for (const c of list) for (const k of ['mid', 'comp']) if (c[k]?.on === s) out.push({c, exam: k === 'mid' ? 'Midsem' : 'Compre', a: c[k].at[0], b: c[k].at[1]});
    Plan.me.d.forEach((o, i) => o.on === s && out.push({own: i, text: o.t, a: o.at ?? 0, b: o.at ?? 0}));
    out.sort((x, y) => x.a - y.a); out.forEach((x, i) => out.forEach((y, j) => { if (i !== j && x.c && y.c && x.a < y.b && y.a < x.b) x.clash = y.c.name; })); return out;
  }

  /* ---- the week ---- */
  const weekDays = () => { const m = monday(day), a = Array.from({length: 7}, (_, i) => plus(m, i)); return a.filter((s, i) => i < 5 || events(s).length || s === day || (i === 5 && list.some(c => Object.values(c.pick).some(p => /S/.test(p[1]))))); };
  const span = a => { const [x, y] = [D(a[0]), D(a.at(-1))]; return x.getMonth() === y.getMonth() ? `${x.getDate()} to ${y.getDate()} ${MONTHS[x.getMonth()]}` : `${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3)} to ${y.getDate()} ${MONTHS[y.getMonth()].slice(0, 3)}`; };
  function week(dx) {
    const days = weekDays(), host = $('week'), all = days.map(events), lo = 8, hi = Math.max(18, ...all.flat().map(e => Math.ceil(e.b))), px = 13;
    $('when').textContent = span(days); host.style.setProperty('--rows', hi - lo);
    host.innerHTML = '<em></em>' + days.map((s, i) => `<button role="tab" data-on="${s}" aria-label="${DAYS[wd(s)]} ${short(s)}" class="${holiday(s) ? 'off' : ''}${s === today() ? ' now' : ''}"><span>${all[i].map(e => e.c ? `<i class="${e.exam ? 'x' : ''}${e.clash ? ' bad' : ''}" style="--h:${e.c.tint};top:${(e.a - lo) * px}px;height:${Math.max(9, (e.b - e.a) * px)}px"></i>` : '').join('')}${all[i].some(e => 'own' in e) ? '<u></u>' : ''}</span><small>${DAYS[wd(s)].slice(0, 3)}</small><b class="n">${D(s).getDate()}</b></button>`).join('');
    lens = Spring(0, 430, 30, x => { const e = $('week')?.firstElementChild; if (e) e.style.transform = `translateX(${x}px)`; }); mark(true);
    if (dx) [...host.children].slice(1).forEach((b, i) => anim(b, {opacity: 0, transform: `translateX(${dx * 60}px)`}, SNAPPY, i * 22));
  }
  function mark(snap) { const b = [...$('week').querySelectorAll('button')], i = Math.max(0, b.findIndex(x => x.dataset.on === day)), w = $('week').clientWidth / b.length; $('week').firstElementChild.style.width = w + 'px'; lens[snap ? 'set' : 'go'](i * w); b.forEach((x, k) => x.setAttribute('aria-selected', k === i)); }
  function to(s, how) {
    if (s === day && !how) return; const same = monday(s) === monday(day || s) && !how, dx = Math.sign(apart(day || s, s)); day = s; open = null;
    same && weekDays().length === $('week').children.length - 1 ? mark() : week(how === 'start' ? 0 : dx); agenda(); if (how !== 'start') [...$('aday').children].forEach((e, i) => anim(e, {opacity: 0, transform: `translateX(${dx * 46}px)`}, SNAPPY, i * 24));
  }

  /* ---- the picked day ---- */
  function empty(s) {
    const h = holiday(s); if (h) return ''; if (T.stale) return 'The timetable for this semester is not out here yet. Your own dates still work.'; if (!list.length) return 'None of your courses this semester have fixed hours. Add them under CGPA.';
    if (s < T.from) return 'No classes yet.'; if (s >= T.mid[0] && s <= T.mid[1]) return 'No midsem today.'; if (s > T.to) return s >= T.comp[0] && s <= T.comp[1] ? 'No compre today.' : 'No classes.'; return wd(s) > 4 ? 'No classes.' : 'A day without classes.';
  }
  const row = (e, i) => 'own' in e ? `<div class="ev own"><time class="n">${e.a ? clock(e.a) + `<small>${half(e.a)}</small>` : ''}</time><span><b>${esc(e.text)}</b></span><button class="rmday" data-own="${e.own}" aria-label="Remove ${esc(e.text)}"><svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg></button></div>`
    : `<div class="ev${e.exam ? ' ex' : ''}" style="--h:${e.c.tint}"><button class="ln" data-ev="${i}" aria-expanded="${open === i}"><time class="n">${clock(e.a)}<small>${half(e.a)}</small></time><span><b>${esc(e.c.name)}</b><small>${e.exam ? `${e.exam}, until ${clock(e.b)}` : `${KIND[e.k]}${e.b - e.a > 1 ? `, until ${clock(e.b)}` : ''}${e.room ? ', room ' + e.room : ''}`}</small>${e.clash ? `<small class="bad">Same time as ${esc(e.clash)}</small>` : ''}</span>${!e.exam && many(e) ? `<em class="n">${e.sec}</em>` : ''}</button>${open === i ? more(e) : ''}</div>`;
  const many = e => e.c.sec.filter(s => s[0][0] === e.k).length > 1;
  const when = at => { const h = hours(at), by = new Map(); for (const [d, x] of h) by.set(d, [...(by.get(d) || []), x]); return [...by].map(([d, x]) => `${DAYS[d].slice(0, 3)} ${clock(Math.min(...x))}${x.length > 1 ? ' to ' + clock(Math.max(...x) + 5 / 6) : ''}`).join(', '); };
  /* "M W 10 am, Th 4 pm": the lectures in a few letters, for the lists */
  const DAY = ['M', 'T', 'W', 'Th', 'F', 'S'], oclock = h => `${(h + 11) % 12 + 1} ${half(h)}`;
  function brief(sec) {
    const k = sec.some(s => s[0][0] === 'L') ? 'L' : sec[0]?.[0][0], a = sec.filter(s => s[0][0] === k), each = new Set(a.map(s => s[1])); if (each.size !== 1 || !hours(a[0][1]).length) return a.length > 1 ? `${a.length} sections` : '';
    const by = new Map(); for (const [d, h] of hours(a[0][1])) by.set(h, [...(by.get(h) || []), d]);
    /* hours that follow one another on the same days are one block */
    const out = []; for (const [h, ds] of [...by].sort((x, y) => x[0] - y[0])) { const p = out.at(-1), key = ds.join(); if (p && p.key === key && p.to === h) p.to = h + 1; else out.push({key, ds, h, to: h + 1}); }
    return out.sort((x, y) => x.ds[0] - y.ds[0]).map(o => `${o.ds.map(d => DAY[d]).join(' ')} ${oclock(o.h)}${o.to - o.h > 1 ? ' to ' + oclock(o.to) : ''}`).join(', ');
  }
  function more(e) {
    if (e.exam) return `<div class="secs"><p>${short(e.c.mid?.on || day)}${e.c.comp ? ` midsem, ${short(e.c.comp.on)} compre` : ' midsem'}</p></div>`; const all = e.c.sec.filter(s => s[0][0] === e.k); if (all.length === 1) return `<div class="secs"><p>${esc(e.who || '')}${e.who ? '<br>' : ''}${when(all[0][1])}</p></div>`;
    const busy = new Map(); for (const c of list) for (const k in c.pick) if (!(c === e.c && k === e.k)) hours(c.pick[k][1]).forEach(x => busy.set(x.join(), c.name));
    return `<div class="secs">${all.map(s => { const hit = hours(s[1]).map(x => busy.get(x.join())).find(Boolean); return `<button data-sec="${s[0]}" aria-pressed="${s[0] === e.sec}"><b class="n">${s[0]}</b><span>${when(s[1])}<small${hit ? ' class="bad"' : ''}>${hit ? 'Same time as ' + esc(hit) : esc(s[3])}</small></span><svg viewBox="0 0 24 24"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg></button>`; }).join('')}</div>`;
  }
  let evs = [];
  function agenda() {
    evs = events(day); const h = holiday(day), n = apart(today(), day), note = [h?.[1], ...special(day).map(d => d[1])].filter(Boolean).join('. ') || (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : '');
    $('aday').innerHTML = `<h2>${DAYS[wd(day)]}<span>, ${short(day)}</span><small>${esc(note)}</small></h2>${evs.length ? `<div class="panel evs">${evs.map(row).join('')}</div>` : `<p class="quiet">${empty(day)}</p>`}<label class="glass addday"><input id="newday" enterkeyhint="done" maxlength="60" autocomplete="off" placeholder="Add to ${short(day)}, like quiz at 5 pm" aria-label="Add something on ${short(day)}"></label>`;
  }

  /* ---- courses still to be picked, and the ones without hours ---- */
  function todo() {
    const r = T.stale ? [] : Plan.sem(Plan.here()).rows.map((x, i) => ({x, i})), open_ = r.filter(o => o.x.k || o.x.c.includes('|')), loose = r.filter(o => o.x.c && !o.x.c.includes('|') && !list.some(c => c.code === o.x.c));
    $('todo').innerHTML = (open_.length ? `<h2>Still to choose</h2><div class="panel evs">${open_.map(({x, i}) => `<div class="ev pickme"><span><b>${esc(x.k ? Plan.name(x) : 'One of these')}</b><small>${x.u} credits</small></span>${x.k ? `<button data-slot="${i}">Choose</button>` : x.c.split('|').map(k => `<button data-row="${i}" data-take="${esc(k)}">${esc((Plan.info(k)?.name || k).replace(/^Principles of /, ''))}</button>`).join('')}</div>`).join('')}</div>` : '') + (loose.length ? `<p class="quiet">No fixed hours: ${list_(loose.map(o => esc(Plan.name(o.x))))}.</p>` : '');
  }

  /* ---- exams, with the days between them ---- */
  function exams() {
    const block = (k, title) => {
      const a = list.filter(c => c[k]).sort((x, y) => (x[k].on + x[k].at[0].toFixed(1).padStart(4, '0')).localeCompare(y[k].on + y[k].at[0].toFixed(1).padStart(4, '0'))), none = list.filter(c => !c[k]); if (!a.length) return '';
      return `<h2>${title}<small>${short(a[0][k].on)}${a.length > 1 ? ` to ${short(a.at(-1)[k].on)}` : ''}</small></h2><div class="panel evs">${a.map((c, i) => { const p = a[i - 1], gap = p ? apart(p[k].on, c[k].on) - 1 : null, hit = [p, a[i + 1]].find(o => o && o[k].on === c[k].on && o[k].at[0] === c[k].at[0]); return `<div class="ev ex" style="--h:${c.tint}"><button class="ln" data-go="${c[k].on}"><time class="n">${D(c[k].on).getDate()}<small>${DAYS[wd(c[k].on)].slice(0, 3)}</small></time><span><b>${esc(c.name)}</b><small>${range(...c[k].at)}</small>${hit ? `<small class="bad">Same time as ${esc(hit.name)}</small>` : ''}</span>${gap == null || hit ? '' : `<em${gap < 1 ? ' class="tight"' : ''}>${gap < 0 ? 'same day' : gap === 0 ? 'next day' : gap === 1 ? '1 free day' : gap + ' free days'}</em>`}</button></div>`; }).join('')}</div>${none.length ? `<p class="quiet">${list_(none.map(c => esc(c.name)))}: date from the instructor.</p>` : ''}`;
    };
    $('exams').innerHTML = block('mid', 'Midsems') + block('comp', 'Compres');
  }
  const list_ = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  function dates() {
    const t = today(), a = [...T.days.filter(d => !d[3] || d[3] === Plan.here()).map(d => ({on: d[0], text: d[1], off: d[2]})), ...Plan.me.d.map(o => ({on: o.on, text: o.t, own: 1}))].filter(d => d.on >= t).sort((x, y) => x.on.localeCompare(y.on)); let m = '';
    $('dates').innerHTML = a.length ? `<h2>Dates</h2><div class="days">${a.map(d => { const k = MONTHS[D(d.on).getMonth()], h = k !== m ? `<h3>${m = k}</h3>` : ''; return `${h}<button data-go="${d.on}"${d.off ? ' class="off"' : d.own ? ' class="mine"' : ''}><b class="n">${D(d.on).getDate()}</b><small>${DAYS[wd(d.on)].slice(0, 3)}</small><span>${esc(d.text)}</span></button>`; }).join('')}</div>` : '';
  }

  /* ---- the same semester as a file for the phone's own calendar ---- */
  function ics() {
    const z = (s, h) => { const d = new Date(Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8), 0, Math.round(h * 60) - 330)); return d.toISOString().replace(/[-:]|\.\d+/g, ''); }, text = s => s.replace(/[\\;,]/g, '\\$&'), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', "PRODID:-//Beti's Grades//EN", 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Semester ' + Plan.here()], stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const add = (id, lines) => out.push('BEGIN:VEVENT', `UID:${id.replace(/[^\w-]/g, '')}-${T.year}${T.sem}@betis-grades`, 'DTSTAMP:' + stamp, ...lines, 'END:VEVENT');
    if (!T.stale) for (const c of list) {
      for (const k in c.pick) { const [name, at, room, who] = c.pick[k]; for (const [d, h, n] of runs(at)) { const all = []; for (let s = plus(monday(T.from), d); s <= T.to; s = plus(s, 7)) if (s >= T.from) all.push(s); const skip = all.filter(s => !teaching(s)); add(`${c.code}-${name}-${d}${h}`, [`DTSTART:${z(all[0], h)}`, `DTEND:${z(all[0], h + n - 1 / 6)}`, `RRULE:FREQ=WEEKLY;UNTIL=${z(T.to, 23.5)}`, ...skip.map(s => `EXDATE:${z(s, h)}`), `SUMMARY:${text(c.name)}, ${KIND[k].toLowerCase()}`, `DESCRIPTION:${text(`${c.code} ${name}${who ? ', ' + who : ''}. From the tentative timetable of ${T.asof}.`)}`, ...(room ? ['LOCATION:' + room] : [])]); } }
      for (const [k, n] of [['mid', 'midsem'], ['comp', 'compre']]) if (c[k]) add(`${c.code}-${k}`, [`DTSTART:${z(c[k].on, c[k].at[0])}`, `DTEND:${z(c[k].on, c[k].at[1])}`, `SUMMARY:${text(c.name)} ${n}`, `DESCRIPTION:${text(`${c.code}. From the tentative timetable of ${T.asof}.`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(c.name)} ${n}`, 'TRIGGER:-P1D', 'END:VALARM']);
    }
    Plan.me.d.forEach((o, i) => add(`own-${o.on}-${i}`, o.at ? [`DTSTART:${z(o.on, o.at)}`, `DTEND:${z(o.on, o.at + 1)}`, 'SUMMARY:' + text(o.t)] : [`DTSTART;VALUE=DATE:${o.on.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${plus(o.on, 1).replace(/-/g, '')}`, 'SUMMARY:' + text(o.t)]));
    /* lines longer than 74 bytes are folded, as the format asks */
    const enc = new TextEncoder(), fold = l => { const r = []; let cur = ''; for (const ch of l) { if (enc.encode(cur + ch).length > 73) { r.push(cur); cur = ' '; } cur += ch; } return [...r, cur].join('\r\n'); };
    return [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }
  async function send() {
    const f = new File([ics()], `Semester ${Plan.here()}.ics`, {type: 'text/calendar'});
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [f]})) { try { return await navigator.share({files: [f]}); } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  function main(root) {
    gather(); if (!T) { root.innerHTML = '<p class="none">The timetable did not load. Reopen the page.</p>'; return; }
    const t = today(), sec = id => `<section id="${id}"></section>`, wide = innerWidth >= 980; day ??= T.from && t < T.from ? T.from : t;
    root.innerHTML = `<div class="top"><div class="wk"><label><span id="when"></span><input type="date" id="jump" aria-label="Go to a date"></label><button class="ic glass" id="pw" aria-label="Week before"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button class="ic glass" id="nw" aria-label="Week after"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div><div id="week" class="hold" role="tablist" aria-label="Days"></div>${wide ? sec('exams') : ''}</div>
<div class="low">${sec('aday')}${sec('todo')}${wide ? '' : sec('exams')}${sec('dates')}${T.stale ? '' : `<button id="ics">Add to my phone's calendar</button><p class="quiet mid">From the tentative timetable of ${T.asof}. The final one can move hours, rooms and exams.</p>`}</div>`;
    to(day, 'start'); todo(); exams(); dates(); const w = $('week'); new ResizeObserver(() => w.isConnected && mark(true)).observe(w);
  }
  const redo = () => { const y = scrollY; gather(); week(); agenda(); todo(); exams(); dates(); scrollTo(0, y); };
  const over = x => { const b = [...$('week').querySelectorAll('button')], r = $('week').getBoundingClientRect(); return b[clamp(Math.floor((x - r.left) / r.width * b.length), 0, b.length - 1)].dataset.on; };
  const events_ = {
    pointerdown(e) { const el = e.target.closest('.hold'); if (!el) return; hold = {x: e.clientX, on: e.pointerType === 'mouse'}; el.setPointerCapture(e.pointerId); if (hold.on) to(over(e.clientX)); },
    pointermove(e) { if (!hold) return; if (Math.abs(e.clientX - hold.x) > 6) hold.on = true; if (hold.on) to(over(e.clientX)); },
    pointerup(e) { if (hold) to(over(e.clientX)); hold = null; }, pointercancel() { hold = null; },
    keydown(e) {
      const d = {ArrowLeft: -1, ArrowRight: 1}[e.key], b = e.target.closest('#week button'); if (d && b) { e.preventDefault(); to(plus(day, d)); $('week').querySelector(`[data-on="${day}"]`)?.focus({preventScroll: true}); }
      if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); to(b.dataset.on); }
      if (e.target.id === 'newday' && e.key === 'Enter') { let t = e.target.value.trim(), at = null; const m = t.match(/\b(?:at )?(\d{1,2})(?:[:.](\d\d))?\s?(am|pm)\b/i); if (m && +m[1] < 13) { at = +m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0) + (+m[2] || 0) / 60; t = t.replace(m[0], '').replace(/\s{2,}/g, ' ').trim(); } if (!t) return; Plan.me.d.push({t: t[0].toUpperCase() + t.slice(1), on: day, ...(at != null ? {at} : {})}); Plan.save(); redo(); const el = [...$('aday').querySelectorAll('.own')].at(-1); anim(el, {opacity: 0, transform: 'translateY(18px) scale(.95)'}, BOUNCY); $('newday').focus({preventScroll: true}); }
    },
    click(e) {
      const q = s => e.target.closest(s), ln = q('.ln'), sec = q('[data-sec]'), go = q('[data-go]'), rm = q('[data-own]');
      if (q('#jump')) return e.target.showPicker?.(); if (q('#pw') || q('#nw')) return to(plus(day, q('#pw') ? -7 : 7), 'week'); if (q('#ics')) return send();
      if (rm) { Plan.me.d.splice(+rm.dataset.own, 1); Plan.save(); return redo(); }
      if (go) { to(go.dataset.go, 'week'); return scrollTo({top: 0, behavior: calm() ? 'auto' : 'smooth'}); }
      const take = q('[data-take]'), pick = q('[data-slot]'); if (pick) return Semester.name(+pick.dataset.slot);
      if (take) { const s = Plan.sem(Plan.here()), r = s.rows[+take.dataset.row]; r.c = take.dataset.take; r.u = Plan.units(r.c); Plan.put(s); return redo(); }
      if (sec) { const x = evs[open], k = x.k; choose(x.c.code, k, sec.dataset.sec); open = null; const was = day; const h = hours(list.find(c => c.code === x.c.code).pick[k][1]); if (!h.some(y => y[0] === wd(was))) day = plus(monday(was), h[0][0]); week(); agenda(); exams(); return; }
      if (ln) { const i = +ln.dataset.ev; open = open === i ? null : i; agenda(); const s = $('aday').querySelector('.secs'); if (!s) return; [...s.children].forEach((x, j) => anim(x, {opacity: 0, transform: 'translateY(-12px)'}, SNAPPY, j * 22)); const low = s.getBoundingClientRect().bottom - innerHeight + 130; if (low > 0) scrollBy({top: low, behavior: calm() ? 'auto' : 'smooth'}); }
    },
    change(e) { if (e.target.id === 'jump' && e.target.value) to(e.target.value, 'week'); }
  };

  return {
    title: 'Calendar', ics,
    /* what the timetable, its picture and the copy for another device share with the calendar */
    kit: {hours, runs, clock, half, when, brief, short, DAYS, KIND, choose, isSet, choices, ways, expect, get: () => { gather(); return {T, list}; }, get guess() { gather(); return Object.fromEntries(list.map(c => [c.code, Object.fromEntries(choices(c).filter(k => !isSet(c, k)).map(k => [k, c.pick[k][0]]))]).filter(x => Object.keys(x[1]).length)); }, now: () => { const s = today(); return T && !T.stale && teaching(s) ? wd(s) : -1; }},
    /* a course as this semester's timetable has it, for its page and for the lists; null if it does not run */
    about(code) { return this.facts()(code); },
    facts() { gather(); return code => {
      const t = T && !T.stale && T.c[code]; if (!t) return null; const paper = x => x && `${short(x.on)}, ${clock(x.at[0])} ${half(x.at[0])}`;
      return {brief: brief(t[2]), mid: paper(exam(t[0])), comp: paper(exam(t[1])), mine: list.some(c => c.code === code), sec: Object.entries(KIND).map(([k, name]) => ({k, name, all: t[2].filter(s => s[0][0] === k).map(s => ({id: s[0], when: when(s[1]), who: s[3]}))})).filter(x => x.all.length)};
    }; },
    /* for choosing an elective: what it would run into. Its papers first, then hours that no choice of sections avoids */
    guard() {
      gather(); if (!T || T.stale) return () => null; const base = arrange(list.map(c => ({...c}))), busy = c => { const m = new Map(); for (const o of list) for (const k in o.pick) hours(o.pick[k][1]).forEach(x => m.set(x.join(), o.name)); for (const k of new Set(c.sec.map(s => s[0][0]))) { const h = c.sec.filter(s => s[0][0] === k).map(s => hours(s[1]).map(x => m.get(x.join())).find(Boolean)); if (h.every(Boolean)) return h[0]; } return null; };
      return code => {
        const t = T.c[code]; if (!t || list.some(c => c.code === code)) return null; const it = {code, name: '?', mid: exam(t[0]), comp: exam(t[1]), sec: t[2]};
        for (const c of list) for (const k of ['mid', 'comp']) if (it[k] && c[k] && c[k].on === it[k].on && c[k].at[0] === it[k].at[0]) return `Exam clash with ${c.name}`;
        if (base) return busy(it) ? `Hours clash with ${busy(it)}` : null; const r = arrange([...list.map(c => ({...c})), it]); return r == null ? null : `Hours clash with ${busy(it) || (r !== '?' && r) || 'your classes'}`;
      };
    },
    show(body) {
      const root = document.createElement('div'); root.id = 'cal'; body.append(root); for (const k in events_) root.addEventListener(k, events_[k]);
      const draw = () => { if (!root.isConnected) return; if (Plan.me.y) return main(root); root.remove(); Semester.ask(body); };
      if (Plan.ready && Plan.table) return draw(); Promise.all([Plan.load(), Plan.loadTable()]).then(() => { draw(); if (root.isConnected) Calendar.enter(0); });
    },
    enter(dx) { if (!$('week')) return $('who') && Semester.enter(dx); [$('cal').querySelector('.wk'), $('week'), ...$('aday').children, $('exams'), $('dates')].slice(0, 12).forEach((e, i) => anim(e, {opacity: 0, transform: `translate(${dx}px,${dx ? 0 : 50}px)`}, BOUNCY, i * 38)); if (!calm()) $('week').querySelectorAll('i').forEach((x, i) => anim(x, {opacity: 0, transform: 'scaleY(0)'}, BOUNCY, 140 + i * 16)); }
  };
})();
