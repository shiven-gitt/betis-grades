/* One student's semesters: which courses the bulletin puts in each, the grades, and the sums. The CGPA, the calendar and the degree all read this.
   Everything stays on this device; of an ID only the joining year and the branches are kept.
   plan.json   first: first-year courses per joining year (AUGSD registration packages 2024, 2025, 2026; DVM's lists for 1-2 of 2026)
               p: 2-1 onwards for every degree and dual pair (Bulletin 2025-26 IV-3 to IV-69, with the courses Pilani has swapped since)
               was: those swaps undone, for people who joined before 2024
               need, el: discipline electives, [courses, credits] and lists. minors: [courses, credits, core, electives]. same: one course, several codes
               off: the finance offshoot. summer: what ran in the summer term of 2026. These come from plan/rules.py, which names the sources
   Slots: h humanities, o open, oh either, d discipline, d1 and d2 the first and second degree of a dual
   Terms: 1-1, 1-2 and so on. S1 is the summer after 1-2, once it is added; the one after 2-2 is PS, where Practice School I sits */
const Plan = (() => {
  const POINTS = [10, 9, 8, 7, 6, 5, 4, 2], NC = 8;         /* A to E: Bulletin 2025-26, page 472. NC, not cleared, has no points and stays out of the CGPA */
  const PLAIN = new Set(['BITS F225', 'BITS K101']);        /* graded GOOD or POOR, so never in the CGPA: Bulletin IV-2 */
  const MSC = ['BIO', 'CHEM', 'ECON', 'MATH', 'PHY', 'SNS'], KEY = 'prism-plan';
  let me = null, lib = null, rest = [], other = {}, twin = {}, sets = {}, busy = null, table = null, coming = null, was = {};

  const blank = {y: null, b: [], goal: null, by: null, s: {}, t: {}, d: []};
  const mine = () => { if (!me) { me = {...structuredClone(blank), ...store.get(KEY, {})}; was = prints(); } return me; };
  /* the parts of the details; each remembers the minute it last changed (e), so that two devices can be brought together part by part */
  const parts = m => ({who: [m.y, m.b], goal: [m.goal, m.by], minor: m.minor || null, as: m.as || {}, t: m.t, d: m.d, m: m.m || {}, ...Object.fromEntries(Object.entries(m.s).map(([k, v]) => ['s' + k, v]))});
  const prints = () => Object.fromEntries(Object.entries(parts(me)).map(([k, v]) => [k, JSON.stringify(v)])), minute = () => Math.floor((Date.now() - Date.UTC(2026, 11, 1)) / 6e4);
  const save = () => { mine(); const p = prints(); for (const k of new Set([...Object.keys(p), ...Object.keys(was)])) if (p[k] !== was[k]) (me.e ??= {})[k] = minute(); was = p; store.set(KEY, me); hold(); };
  /* browsers may clear what a site saved once space runs low or after weeks away; this asks them not to. Firefox would show a question, so it is left alone */
  let held = false; const hold = () => { if (held || /Firefox/.test(navigator.userAgent)) return; held = true; navigator.storage?.persist?.().catch(() => {}); };
  /* details from another device. both: of each part the later change stays, and nothing typed on either side is lost; otherwise they replace the ones here */
  function take(o, both) {
    mine(); if (!both) me = {...structuredClone(blank), ...o}; else {
      const a = parts(me), b = parts(o), ta = me.e || {}, tb = o.e || {}, hollow = v => v == null || (Array.isArray(v) ? v.every(x => x == null || x.length === 0) : typeof v === 'object' && !Object.keys(v).length), e = {...ta};
      for (const k of new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(tb)])) {
        const d = (tb[k] || 0) - (ta[k] || 0); if (d > 0) e[k] = tb[k];
        if (k === 't' || k === 'm' || k === 'as') me[k] = d >= 0 ? {...a[k], ...b[k]} : {...b[k], ...a[k]};
        else if (k === 'd') me.d = [...a.d, ...b.d.filter(x => !a.d.some(y => y.on === x.on && y.t === x.t))];
        else if (d > 0 || (!d && !hollow(b[k]))) { const v = b[k]; if (k === 'who') [me.y, me.b] = v; else if (k === 'goal') [me.goal, me.by] = v; else if (k === 'minor') me.minor = v; else if (v) me.s[k.slice(1)] = v; else delete me.s[k.slice(1)]; }
      }
      me.e = e; me.id = o.id;
    }
    me.old = 1; was = prints(); store.set(KEY, me); hold();
  }
  /* the CGPA of any set of details, and how many courses have a grade */
  function peek(o) { mine(); const keep = me; me = {...structuredClone(blank), ...o}; try { const T = tally(); return {at: T.last?.at ?? null, n: T.list.reduce((n, s) => n + s.rows.filter(x => x.g != null).length, 0)}; } finally { me = keep; } }
  const load = () => busy ??= Promise.all(['plan', 'more'].map(f => fetch(f + '.json' + (window.REL ? REL[f] : '')).then(r => r.ok ? r.json() : Promise.reject()))).then(([p, m]) => {
    rest = m.map(([code, name, credits]) => ({code, name: campus(code) ? `${campus(code)[1]} Project (${campus(code)[0]})` : name, credits, find: lookup(code, name || code, NAMES[code.split(' ')[0]] || '')})); rest.forEach(c => other[c.code] = c); lib = p;
    for (const g of p.same) { const a = g.split('|'); a.forEach(c => twin[c] = a); } sets = {summer: new Set(unpack(p.summer).flatMap(twins)), off: new Set(p.off.flatMap(twins))}; for (const k in p.el) sets[k] = new Set(unpack(p.el[k])); carry();
  }).catch(() => { busy = null; });

  /* table.json: AUGSD's timetable of this semester. c: code -> [midsem, compre, [[section, "M2W2F9", room, who], ...]] */
  const loadTable = () => coming ??= fetch('table.json' + (window.REL ? REL.table : '')).then(r => r.ok ? r.json() : Promise.reject()).then(t => table = t).catch(() => { coming = null; });

  /* ---- courses ---- */
  const real = c => byCode[c] || byCode[c + '-1'], info = c => real(c) || other[c], units = c => info(c)?.credits || 3;
  const label = d => NAMES[d] || d, SLOTS = {h: 'Humanities elective', o: 'Open elective', oh: 'Open or humanities elective'};
  const name = x => x.k ? SLOTS[x.k] || label(me.b[x.k === 'd2' ? 1 : 0]) + ' elective' : x.c.split('|').map(c => info(c)?.name || c).join(' or ');

  /* one course can run under several codes, like ECON F354 and FIN F311 */
  const twins = c => twin[c] || [c], canon = c => twins(c)[0], inside = (set, c) => twins(c).some(x => set.has(x));
  const elect = b => EL[b] || sets[b] || new Set(), PROJECT = /^(\w+) F(266|366|367|376|377|491)$/, STATION = /^BITS F(221|412|413|42\dT)$/;
  /* these run every semester and are never in the timetable: projects, theses, Practice School II, TIC projects and reading courses */
  const loose = c => PROJECT.test(c) || (STATION.test(c) && c !== 'BITS F221') || /^BITS F38[123]$/.test(c);

  /* ---- who ---- */
  const order = b => { const m = b.find(d => MSC.includes(d)), e = b.find(d => !MSC.includes(d)); return m && e && e !== 'GS' ? [m, e] : b.slice(0, 1); };
  /* 2024B1A4... -> joined in 2024, Biology + Mechanical */
  function read(id) { const y = +(id.toUpperCase().match(/^\s*F?(20[12]\d)/) || [])[1], b = order(decode(id)); return y && b.length ? {y, b} : null; }
  function join(y, b) { mine(); me.y = y; me.b = order(b); save(); carry(); }
  const today = () => window.NOW ? new Date(window.NOW) : new Date();
  /* the academic year and semester a day falls in; once the compres are over it is the next one */
  const term = (d = today()) => { const y = d.getFullYear(), m = d.getMonth(); return m > 6 && !(m === 11 && d.getDate() > 20) ? [y, 1] : [m > 6 ? y : y - 1, 2]; };
  const span = () => me.b.length > 1 ? 5 : 4, isSummer = id => id === 'PS' || id[0] === 'S', yearOf = id => id === 'PS' ? 2 : +id.replace('S', '')[0], summerOf = y => y === 2 ? 'PS' : 'S' + y;
  /* every term in order; all: also the summers that are not there yet */
  function ids(all) { const n = span(), a = []; for (let y = 1; y <= n; y++) { a.push(y + '-1', y + '-2'); const s = summerOf(y); if ((all && y < n) || (y === 2 ? !me.s.PS?.off : me.s[s])) a.push(s); } return a; }
  /* the semester the calendar shows, and the term that is on: from the end of the compres to late July that is the summer, if there is one */
  function here() { const [y, h] = term(), a = ids().filter(x => !isSummer(x)), id = `${y - me.y + 1}-${h}`; return a.includes(id) ? id : y < me.y ? a[0] : a.at(-1); }
  function now() { const id = here(), d = today(), m = d.getMonth() * 100 + d.getDate(), s = summerOf(yearOf(id)); return id[2] === '2' && m > 418 && m < 626 && ids().includes(s) ? s : id; }
  const school = () => !me.s.PS?.off && sem('PS').rows.some(x => x.c === 'BITS F221');
  const long = id => id === 'PS' && school() && sem('PS').rows.length === 1 ? 'Practice School I' : isSummer(id) ? `Summer after ${yearOf(id)}-2` : id;

  /* ---- what a semester holds ---- */
  const unpack = s => s ? s.split(';').flatMap(g => { const [d, ...n] = g.split(' '); return n.length && !g.includes('|') ? n.map(x => d + ' ' + x) : [g]; }) : [];
  function printed(id) {
    if (!lib || !me.y || !me.b.length) return []; if (id === 'PS') return ['BITS F221'];
    if (id[0] === '1') { const g = lib.first[Math.min(2026, Math.max(2024, me.y))].find(g => g[0].split(' ').includes(me.b[0])); return unpack(g?.[id === '1-1' ? 1 : 2]); }
    if (me.y > 2025) return [];                              /* the new curriculum, past its first year, is not printed yet */
    const i = (id[0] - 2) * 2 + (id[2] - 1), at = (k, i) => unpack(lib.p[k]?.[i]), [a, b] = me.b, core = l => l.filter(c => c.length > 2);
    const l = !b ? at(a, i) : lib.p[a + ' ' + b] ? at(a + ' ' + b, i) : i < 2 ? at(a, i) : i < 4 ? [...core(at(a, i)), ...core(at(b, i - 2))] : i < 6 ? at(b, i - 2) : i === 6 ? ['BITS F423T'] : ['BITS F412'];
    return me.y < 2024 ? l.map(c => lib.was[id]?.[c] || c) : l;
  }
  const fresh = c => c.length < 3 ? {c: '', k: c, u: 3, g: null} : {c, u: units(c.split('|')[0]), g: null};
  /* a stored row is [code, credits, grade, slot]; a semester is only stored once something in it was changed */
  function sem(id) {
    const s = me.s[id] || {}; return {id, rows: s.r ? s.r.map(([c, u, g, k]) => ({c, u, g: g ?? null, ...(k ? {k} : {})})) : printed(id).map(fresh), sg: s.s ?? null, cg: s.c ?? null, cu: s.u ?? null};
  }
  /* a summer term is there once it is stored, even while it is empty; the one after 2-2 comes back with Practice School I, unless it is made for another course */
  function summer(y, on, bare) { const id = summerOf(y); if (!on) { if (id === 'PS') me.s.PS = {off: 1}; else delete me.s[id]; } else if (!ids().includes(id)) { if (id === 'PS' && !bare) delete me.s.PS; else me.s[id] = {r: []}; } save(); return id; }
  function put(s) { me.s[s.id] = {r: s.rows.map(x => x.k ? [x.c, x.u, x.g, x.k] : [x.c, x.u, x.g]), ...(s.sg != null ? {s: s.sg} : {}), ...(s.cg != null ? {c: s.cg} : {}), ...(s.cu != null ? {u: s.cu} : {})}; save(); }

  /* a course joins a term: in place of "one or the other", else in an elective slot of its kind, else as one more */
  function enrol(code, id = here(), at = -1) {
    const s = sem(id), x = {c: code, u: units(code), g: null}, has = o => canon(o) === canon(code), either = s.rows.findIndex(r => r.c.includes('|') && r.c.split('|').some(has)), k = at >= 0 ? at : either >= 0 ? either : s.rows.findIndex(r => r.k && !r.c && suits(r.k, code));
    if (k >= 0) s.rows[k] = x; else s.rows.push(x); put(s);
  }
  function drop(code, id = here()) { const s = sem(id), i = s.rows.findIndex(x => x.c && canon(x.c) === canon(code)); if (i >= 0) { s.rows.splice(i, 1); put(s); } }

  /* ---- sums ---- */
  const letter = x => x.g != null && x.g !== NC, counts = x => x.g != null ? x.g !== NC : !PLAIN.has(x.c), sum = (a, f) => a.reduce((n, x) => n + f(x), 0), load_ = s => sum(s.rows.filter(counts), x => x.u);
  const full = s => s.rows.some(counts) && s.rows.every(x => x.g != null || !counts(x));
  function tally() {
    const list = ids().map(id => sem(id)), out = {list, last: null, goal: null}; let U = 0, P = 0, plan = 0; const done = new Map(), seen = new Map();
    for (const s of list) {
      /* a course taken twice knows about its other time */
      for (const x of s.rows) if (x.c && !x.c.includes('|')) { const k = canon(x.c), p = seen.get(k); if (p) { x.prev = p; p.x.next = s.id; } seen.set(k, {id: s.id, x, g: x.g}); }
      const own = s.rows.filter(letter); let u = sum(own, x => x.u), p = sum(own, x => x.u * POINTS[x.g]); s.load = load_(s); plan += s.load;
      if (s.sg != null) { u = s.load || 20; p = u * s.sg; U += u; P += p; }
      /* a repeated course: the new grade replaces the old one (Academic Regulations 4.21) */
      else for (const x of own) { const k = x.c && canon(x.c), was = k && done.get(k); if (was) { U -= was.u; P -= was.u * POINTS[was.g]; was.again = s.id; } U += x.u; P += x.u * POINTS[x.g]; if (k) done.set(k, x); }
      if (s.cg != null) { U = s.cu ?? (plan || 20 * (list.indexOf(s) + 1)); P = U * s.cg; }
      s.mean = u ? p / u : null; s.known = s.mean != null || s.cg != null; s.U = U; s.plan = plan; s.at = U ? P / U : null; if (s.known) out.last = s;
    }
    const by = list.findIndex(s => s.id === me.by), from = out.last ? list.indexOf(out.last) + 1 : 0, end = by < from ? list.length - 1 : by, left = sum(list.slice(from, end + 1), s => s.load);
    if (me.goal != null && left) { const all = U + left, need = (me.goal * all - P) / left; out.goal = {need, most: (P + left * 10) / all, sems: list.slice(from, end + 1).filter(s => s.load).length, by: list[end].id}; }
    return out;
  }
  /* once every course has its grade, the numbers typed in place of them are no longer needed */
  function settle(id) { const a = ids(); let whole = true; for (const k of a) { const s = sem(k); whole &&= full(s) || !s.rows.some(counts); if (k === id && s.sg != null && full(s)) { s.sg = null; put(s); } if (whole && s.cg != null) { s.cg = s.cu = null; put(s); } } }

  /* the first version kept one semester and a "CGPA so far": they move into place here, once */
  function carry() {
    if (!lib || !mine().y || me.old) return; me.old = 1; const o = store.get('prism-semester', null);
    if (o) {
      me.goal ??= o.goal ?? null; const a = ids(), n = here(), p = a[a.indexOf(n) - 1];
      if (p && o.cg != null) { const s = sem(p); s.cg = o.cg; s.cu = o.cr || null; put(s); }
      if (o.list?.length) { const s = sem(n); for (const x of o.list) { const r = s.rows.find(r => r.c.split('|').includes(x.c)); r ? Object.assign(r, {c: x.c, u: x.u, g: x.g}) : s.rows.push({c: x.c, u: x.u, g: x.g}); } put(s); }
    }
    save();
  }

  /* ---- what the degree still asks for ---- */
  const HUM = [3, 8], OPEN = [5, 15];                       /* courses and credits: Bulletin IV-1. A dual has no open electives, as each degree's own count for the other: IV-2 */
  /* every course once, as it stands. st: done, now, later, or nc. One in a finished term without a grade is taken as cleared */
  function taken(T) {
    const all = new Map(), at = T.list.findIndex(s => s.id === now());
    T.list.forEach((s, i) => s.rows.forEach((x, row) => {
      if (!x.c || x.c.includes('|')) return; const k = canon(x.c), was = all.get(k), st = x.g === NC ? 'nc' : i < at ? 'done' : i === at ? 'now' : 'later';
      /* repeating a cleared course does not undo it, though its new grade counts */
      if (was?.st === 'done' && (st === 'now' || st === 'later')) { if (letter(x)) was.g = x.g; return; } all.set(k, {c: x.c, k, u: x.u, g: x.g, id: s.id, i, row, st});
    }));
    return all;
  }
  /* the named courses of this student's plan; of "one or the other" the one that was taken */
  function named(all) { const out = new Set(); for (const id of ids()) for (const c of printed(id)) if (c.length > 2) { const a = c.split('|'), hit = a.find(x => all.has(canon(x))); (hit ? [hit] : a).forEach(x => out.add(canon(x))); } return out; }
  const RANK = {done: 0, now: 1, later: 2}, short = (n, u, need) => Math.max(need[0] - n, Math.ceil((need[1] - u) / 3), 0), KINDS = {266: 0, 366: 1, 367: 1, 376: 2, 377: 2, 491: 3}, MOST = [1, 2, 2, 1];
  const isElective = (c, core) => !core.has(c.k) && !STATION.test(c.c) && !/ N\d/.test(c.c) && (inside(HUEL, c.c) || !/ [FU]1\d\d$/.test(c.c));
  function degree() {
    const T = tally(), all = taken(T), core = named(all), b = me.b, two = b.length > 1, box = (k, name, need) => ({k, name, need, list: []}), extra = box('x', 'Extra', [0, 0]);
    const h = box('h', 'Humanities', HUM), own = b.map((d, i) => ({...box(two ? 'd' + (i + 1) : 'd', label(d), lib.need[d] || OPEN), d})), o = two ? null : box('o', 'Open', OPEN), known = b.length > 0 && me.y < 2026, boxes = known ? [h, ...own, ...(o ? [o] : [])] : [];
    const n = x => x.list.length, u = x => sum(x.list, c => c.u), full_ = x => !short(n(x), u(x), x.need), wants = x => short(n(x), u(x), x.need);
    /* projects: at most three against a degree, one study, two lab, two design, one special; three as open electives; five in all: IV-125 */
    const kindOf = c => KINDS[PROJECT.exec(c)[2]], room = (x, c) => { if (!PROJECT.test(c)) return true; const mine = x.list.filter(y => PROJECT.test(y.c)); return sum(boxes, y => y.list.filter(z => PROJECT.test(z.c)).length) < 5 && mine.length < 3 && (x === o || mine.filter(y => kindOf(y.c) === kindOf(c)).length < MOST[kindOf(c)]); };
    const fit = c => { const as = me.as?.[canon(c)], p = PROJECT.exec(c); return boxes.filter(x => as ? x.k === as : x === h ? inside(HUEL, c) && !b.includes(c.split(' ')[0]) : x === o ? false : p ? p[1] === x.d : inside(elect(x.d), c)); };
    if (known) for (const c of [...all.values()].filter(c => c.st !== 'nc' && isElective(c, core)).sort((x, y) => RANK[x.st] - RANK[y.st] || x.i - y.i)) {
      const can = me.as?.[c.k] === 'x' ? [] : fit(c.c).filter(x => room(x, c.c)); let to = can.filter(x => !full_(x)).sort((x, y) => wants(y) - wants(x))[0];
      /* full, but one of the courses in it could move to a degree that is still short */
      if (!to) for (const x of can) { let y; const z = x.list.find(z => y = fit(z.c).find(y => y !== x && !full_(y) && room(y, z.c))); if (z) { x.list.splice(x.list.indexOf(z), 1); y.list.push(z); to = x; break; } }
      to ??= o && me.as?.[c.k] !== 'x' && !full_(o) && room(o, c.c) ? o : extra; to.list.push(c);
    }
    /* the empty places left in the plan, earliest first */
    const slots = T.list.flatMap((s, i) => s.rows.map((x, row) => ({k: x.k, id: s.id, i, row})).filter(x => x.k)), take = (ks, m) => { const out = []; for (const k of ks) for (let j = 0; j < slots.length && out.length < m;) slots[j].k === k ? out.push(slots.splice(j, 1)[0]) : j++; while (out.length < m) out.push({}); return out.sort((x, y) => (x.i ?? 99) - (y.i ?? 99)); };
    for (const x of boxes) { x.units = u(x); x.left = wants(x); x.all = n(x) + x.left; const d = x.list.filter(c => c.st === 'done'); x.done = d.length; x.earned = sum(d, c => c.u); x.holes = take(x === h ? ['h', 'oh'] : x === o ? ['o', 'oh'] : [x.k], x.left); }
    /* a few dual charts print more places for one degree than it needs and fewer for the other */
    for (const x of own) if (known) { x.holes = x.holes.map(p => p.id ? p : slots.splice(0, 1)[0] || p).sort((p, q) => (p.i ?? 99) - (q.i ?? 99)); }
    /* the courses of a minor have their own row; the limit on extra electives is about the degree, and no rule ties it to a minor */
    const m = lib.minors[me.minor] ? minor(me.minor, all, core) : null; if (m) extra.list = extra.list.filter(c => !m.got.some(x => x.hit === c));
    return {known, boxes, extra, at: T.list.findIndex(s => s.id === now()), minor: m, off: offshoot(all), all, core};
  }
  /* a minor: its core and electives, at most two of them named courses of the degree and at most one a project: IV-129 */
  function minor(name, all, core) {
    const [n, u, c, e] = lib.minors[name], items = s => unpack(s).map(g => { const a = g.split('|'); return {codes: a, hit: a.map(x => all.get(canon(x))).find(x => x && x.st !== 'nc') || null}; });
    const must = items(c), pools = (typeof e === 'string' ? [[0, '', e]] : e).map(([least, title, s]) => ({least, title, list: items(s)})), got = []; let shared = 0, projects = 0;
    for (const x of [...must, ...pools.flatMap(p => p.list)].filter(x => x.hit).sort((x, y) => RANK[x.hit.st] - RANK[y.hit.st] || x.hit.i - y.hit.i)) { if ((core.has(x.hit.k) && ++shared > 2) || (PROJECT.test(x.hit.c) && ++projects > 1)) { x.over = true; continue; } got.push(x); }
    const units = sum(got, x => x.hit.u), graded = got.filter(x => letter(x.hit)), gu = sum(graded, x => x.hit.u), open = must.filter(x => !got.includes(x)).length + sum(pools, p => Math.max(0, p.least - p.list.filter(x => got.includes(x)).length));
    const left = Math.max(short(got.length, units, [n, u]), open); return {name, need: [n, u], must, pools, got, units, left, all: got.length + left, done: got.filter(x => x.hit.st === 'done').length, gpa: gu ? sum(graded, x => x.hit.u * POINTS[x.hit.g]) / gu : null};
  }
  /* the finance offshoot adds up the grade points of six courses; one that is still on counts as 5, whatever it ends as */
  function offshoot(all) { const list = lib.off.map(c => { const t = all.get(canon(c)) || null; return {c: t?.c || c, t, p: !t ? null : letter(t) ? POINTS[t.g] : t.g === NC ? 0 : t.st === 'now' ? 5 : null}; }); return {list, sum: sum(list, x => x.p || 0), any: list.some(x => x.t)}; }

  /* ---- finding a course; for an elective slot the right kind comes first ---- */
  const ofDegree = (d, c) => inside(elect(d), c.code) || PROJECT.exec(c.code)?.[1] === d;
  const fits = {h: c => HUEL.has(c.code), oh: c => HUEL.has(c.code), o: () => false, d: c => ofDegree(me.b[0], c), d1: c => ofDegree(me.b[0], c), d2: c => ofDegree(me.b[1], c)};
  /* would this course do for a slot of that kind */
  const suits = (k, c) => k === 'o' || k === 'oh' || !!fits[k]?.({code: c});
  /* can: only these courses. first: these before the others. With nothing typed and no kind asked for, the ones this student could still use */
  function find(q, kind, can, first) {
    const ok = kind === 'o' ? null : fits[kind], pool = () => [...courses, ...rest].filter(c => !can || can(c.code)), lead = c => first?.has(c.code) ? 0 : 1;
    const kindest = c => { const s = c.sems?.[0], g = s ? gradeFor(s, s.avg) : -1; return g < 0 ? 9 : g; }, byGrade = (a, b) => kindest(a) - kindest(b) || a.code.localeCompare(b.code);
    if (!q && ok) return pool().filter(ok).sort((a, b) => lead(a) - lead(b) || byGrade(a, b));
    if (!q && !can && !first) return courses.filter(c => saved.has(c.code));
    if (!q) {
      const D = degree(), minors = new Set(D.minor?.left ? [...D.minor.must, ...D.minor.pools.flatMap(p => p.list)].flatMap(x => x.codes).map(canon) : []), money = D.off.any || me.minor === 'Finance';
      const wants = c => { const k = canon(c.code), t = D.all.get(k); if (t && t.st !== 'nc') return 9; return saved.has(c.code) ? 0 : (money && sets.off.has(c.code)) || minors.has(k) ? 1 : D.core.has(k) ? 2 : D.boxes.some(x => x.left && fits[x.k](c)) ? 3 : 9; };
      /* a course under two codes is offered once: the finance one, or the code of the own branch */
      const best = c => { const a = twins(c.code).filter(x => info(x) && (!can || can(x)) && (!first || first.has(x))); return a.find(x => lib.off.includes(x)) || a.find(x => me.b.includes(x.split(' ')[0])) || a[0]; };
      return pool().filter(c => (!first || first.has(c.code)) && !/ [GU]\d/.test(c.code) && best(c) === c.code).map(c => [c, wants(c)]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || byGrade(a[0], b[0])).map(x => x[0]);
    }
    /* every branch has its own projects: asked for by name, the student's own are meant */
    const mine_ = c => { const i = me.b.indexOf(c.code.split(' ')[0]); return i < 0 ? 9 : i; }, dept = c => c.code.split(' ')[0].toLowerCase(), said = words(q); let all = [...(seek(q) || []), ...(seek(q, rest) || [])].filter(x => !can || can(x[0].code));
    if (said.some(x => /^[sld]op$/.test(x))) { const p = all.filter(x => PROJECT.test(x[0].code)), d = p.filter(x => said.includes(dept(x[0]))); if (p.length) all = d.length ? d : p; }
    const own = all.some(x => PROJECT.test(x[0].code) && mine_(x[0]) < 9), hit = own ? all.filter(x => !PROJECT.test(x[0].code) || mine_(x[0]) < 9) : all, near = hit.some(x => x[1] < 5);
    return hit.filter(x => x[1] < 5 || !near).sort((a, b) => (ok ? !!ok(b[0]) - !!ok(a[0]) : 0) || a[1] - b[1] || lead(a[0]) - lead(b[0]) || (own ? mine_(a[0]) - mine_(b[0]) : 0) || a[0].code.localeCompare(b[0].code)).map(x => x[0]);
  }

  return {POINTS, PLAIN, NC, load, loadTable, get table() { return table; }, /* codes that run this semester, if the timetable is this semester's */ get running() { const [y, h] = term(); return table && table.year === y && table.sem === h ? table.c : null; }, save, take, peek, read, join, ids, now, here, long, term, today, isSummer, yearOf, summerOf, span, school, summer, sem, put, tally, settle, full, counts, letter, units, name, real, info, find, label, order, twins, canon, degree, suits, enrol, drop, loose,
    get minors() { return lib ? Object.keys(lib.minors) : []; }, get ran() { return sets.summer; }, once: c => !STATION.test(c) && !PROJECT.test(c) && !/thesis|seminar|project/i.test(info(c)?.name || ''), get me() { return mine(); }, get ready() { return !!lib; }};
})();
