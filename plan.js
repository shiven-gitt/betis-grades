/* One student's semesters: which courses the bulletin puts in each, the grades, and the sums. The CGPA and the calendar both read this.
   Everything stays on this device; of an ID only the joining year and the branches are kept.
   plan.json   first: first-year courses per joining year (AUGSD registration packages 2024, 2025, 2026; DVM's lists for 1-2 of 2026)
               p: 2-1 onwards for every degree and dual pair (Bulletin 2025-26 IV-3 to IV-69, with the courses Pilani has swapped since)
               was: those swaps undone, for people who joined before 2024
   Slots: h humanities, o open, oh either, d discipline, d1 and d2 the first and second degree of a dual */
const Plan = (() => {
  const POINTS = [10, 9, 8, 7, 6, 5, 4, 2];                 /* A to E: Bulletin 2025-26, page 472 */
  const PLAIN = new Set(['BITS F225', 'BITS K101']);        /* graded GOOD or POOR, so never in the CGPA: Bulletin IV-2 */
  const MSC = ['BIO', 'CHEM', 'ECON', 'MATH', 'PHY', 'SNS'], KEY = 'prism-plan';
  let me = null, lib = null, rest = [], other = {}, busy = null, table = null, coming = null;

  const mine = () => me ??= {y: null, b: [], goal: null, by: null, s: {}, t: {}, d: [], ...store.get(KEY, {})};
  const save = () => store.set(KEY, me);
  const load = () => busy ??= Promise.all(['plan', 'more'].map(f => fetch(f + '.json' + (window.REL ? REL[f] : '')).then(r => r.ok ? r.json() : Promise.reject()))).then(([p, m]) => {
    rest = m.map(([code, name, credits]) => ({code, name, credits, find: lookup(code, name || code, NAMES[code.split(' ')[0]] || '')})); rest.forEach(c => other[c.code] = c); lib = p; carry();
  }).catch(() => { busy = null; });

  /* table.json: AUGSD's timetable of this semester. c: code -> [midsem, compre, [[section, "M2W2F9", room, who], ...]] */
  const loadTable = () => coming ??= fetch('table.json' + (window.REL ? REL.table : '')).then(r => r.ok ? r.json() : Promise.reject()).then(t => table = t).catch(() => { coming = null; });

  /* ---- courses ---- */
  const real = c => byCode[c] || byCode[c + '-1'], info = c => real(c) || other[c], units = c => info(c)?.credits || 3;
  const label = d => NAMES[d] || d, SLOTS = {h: 'Humanities elective', o: 'Open elective', oh: 'Open or humanities elective'};
  const name = x => x.k ? SLOTS[x.k] || label(me.b[x.k === 'd2' ? 1 : 0]) + ' elective' : x.c.split('|').map(c => info(c)?.name || c).join(' or ');

  /* ---- who ---- */
  const order = b => { const m = b.find(d => MSC.includes(d)), e = b.find(d => !MSC.includes(d)); return m && e && e !== 'GS' ? [m, e] : b.slice(0, 1); };
  /* 2024B1A4... -> joined in 2024, Biology + Mechanical */
  function read(id) { const y = +(id.toUpperCase().match(/^\s*F?(20[12]\d)/) || [])[1], b = order(decode(id)); return y && b.length ? {y, b} : null; }
  function join(y, b) { mine(); me.y = y; me.b = order(b); save(); carry(); }
  const today = () => window.NOW ? new Date(window.NOW) : new Date();
  /* the academic year and semester a day falls in; once the compres are over it is the next one */
  const term = (d = today()) => { const y = d.getFullYear(), m = d.getMonth(); return m > 6 && !(m === 11 && d.getDate() > 20) ? [y, 1] : [m > 6 ? y : y - 1, 2]; };
  function ids() { const n = me.b.length > 1 ? 5 : 4, a = []; for (let y = 1; y <= n; y++) { a.push(y + '-1', y + '-2'); if (y === 2) a.push('PS'); } return a; }
  function now() { const [y, h] = term(), a = ids(), id = `${y - me.y + 1}-${h}`; return a.includes(id) ? id : y < me.y ? a[0] : a.at(-1); }
  const long = id => id === 'PS' ? 'Practice School I' : id;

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
  function put(s) { me.s[s.id] = {r: s.rows.map(x => x.k ? [x.c, x.u, x.g, x.k] : [x.c, x.u, x.g]), ...(s.sg != null ? {s: s.sg} : {}), ...(s.cg != null ? {c: s.cg} : {}), ...(s.cu != null ? {u: s.cu} : {})}; save(); }

  /* ---- sums ---- */
  const counts = x => x.g != null || !PLAIN.has(x.c), sum = (a, f) => a.reduce((n, x) => n + f(x), 0), load_ = s => sum(s.rows.filter(counts), x => x.u);
  const full = s => s.rows.some(counts) && s.rows.every(x => x.g != null || !counts(x));
  function tally() {
    const list = ids().map(sem), out = {list, last: null, goal: null}; let U = 0, P = 0, plan = 0; const done = new Map();
    for (const s of list) {
      const own = s.rows.filter(x => x.g != null); let u = sum(own, x => x.u), p = sum(own, x => x.u * POINTS[x.g]); s.load = load_(s); plan += s.load;
      if (s.sg != null) { u = s.load || 20; p = u * s.sg; U += u; P += p; }
      /* a repeated course: the new grade replaces the old one (Academic Regulations 4.21) */
      else for (const x of own) { const was = x.c && done.get(x.c); if (was) { U -= was.u; P -= was.u * POINTS[was.g]; was.again = s.id; } U += x.u; P += x.u * POINTS[x.g]; if (x.c) done.set(x.c, x); }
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
      me.goal ??= o.goal ?? null; const a = ids(), n = now(), p = a[a.indexOf(n) - 1];
      if (p && o.cg != null) { const s = sem(p); s.cg = o.cg; s.cu = o.cr || null; put(s); }
      if (o.list?.length) { const s = sem(n); for (const x of o.list) { const r = s.rows.find(r => r.c.split('|').includes(x.c)); r ? Object.assign(r, {c: x.c, u: x.u, g: x.g}) : s.rows.push({c: x.c, u: x.u, g: x.g}); } put(s); }
    }
    save();
  }

  /* ---- finding a course; for an elective slot the right kind comes first ---- */
  const fits = {h: c => HUEL.has(c.code), oh: c => HUEL.has(c.code), o: () => false, d: c => EL[me.b[0]]?.has(c.code), d1: c => EL[me.b[0]]?.has(c.code), d2: c => EL[me.b[1]]?.has(c.code)};
  function find(q, kind, runs = () => true) {
    const ok = fits[kind];
    const kindest = c => { const s = c.sems?.[0], g = s ? gradeFor(s, s.avg) : -1; return g < 0 ? 9 : g; };
    if (!q) return ok ? [...courses, ...rest].filter(c => ok(c) && runs(c.code)).sort((a, b) => kindest(a) - kindest(b) || a.code.localeCompare(b.code)) : courses.filter(c => saved.has(c.code) && runs(c.code));
    const hit = [...(seek(q) || []), ...(seek(q, rest) || [])], near = hit.some(x => x[1] < 5);
    return hit.filter(x => x[1] < 5 || !near).sort((a, b) => (ok ? !!ok(b[0]) - !!ok(a[0]) : 0) || a[1] - b[1] || a[0].code.localeCompare(b[0].code)).map(x => x[0]);
  }

  return {POINTS, PLAIN, load, loadTable, get table() { return table; }, save, read, join, ids, now, long, term, today, sem, put, tally, settle, full, counts, units, name, real, info, find, label, order, get me() { return mine(); }, get ready() { return !!lib; }};
})();
