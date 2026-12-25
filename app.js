const $ = id => document.getElementById(id);
const G = ['A', 'A-', 'B', 'B-', 'C', 'C-', 'D', 'E'], COL = G.map((_, i) => `var(--g${i})`);
/* on a student's own courses there is one more: NC, not cleared */
const MARKS = [...G, 'NC'], TINTS = [...COL, 'var(--nc)'];
const TERMS = {1: 'Sem 1', 2: 'Sem 2', 3: 'Summer'};
const NAMES = {BIO: 'Biology', BIOT: 'Biotechnology', BITS: 'Institute-wide', CE: 'Civil', CHE: 'Chemical', CHEM: 'Chemistry', CS: 'Computer Science', DE: 'Design Engineering', ECE: 'Electronics & Comm', ECON: 'Economics', EE: 'Environmental', ENVS: 'Sustainability', EEE: 'Electrical', FIN: 'Finance', GS: 'General Studies', HSS: 'Humanities', INSTR: 'Instrumentation', IS: 'Information Systems', MAC: 'Math & Computing', MATH: 'Mathematics', ME: 'Mechanical', MEL: 'Microelectronics', MF: 'Manufacturing', MGTS: 'Management', MPBA: 'Business Analytics', MPH: 'Public Health', MSE: 'Manufacturing Systems', MST: 'Materials', MUSIC: 'Music', PHA: 'Pharmacy', PHY: 'Physics', SAN: 'Sanitation', SNS: 'Semiconductor & Nano', SS: 'Software Systems'};
const FULL = {ECE: 'Electronics & Communication', EEE: 'Electrical & Electronics', INSTR: 'Electronics & Instrumentation', MAC: 'Mathematics & Computing', EE: 'Environmental Engineering'};
const full = d => FULL[d] || NAMES[d] || d;
const BRANCHES = ['BIO', 'BIOT', 'CE', 'CHE', 'CHEM', 'CS', 'ECE', 'ECON', 'EEE', 'GS', 'INSTR', 'MAC', 'MATH', 'ME', 'MF', 'PHA', 'PHY'];
/* humanities electives: the pool in Bulletin 2025-26 (IV-125 to IV-127) and the department's own list, bits-pilani.ac.in/pilani/humanities-and-social-sciences/courses, read 23 Dec 2026 */
const HUEL = new Set(['BITS F214', 'BITS F226', 'BITS F239', 'BITS F328', 'BITS F385', 'BITS F399', 'BITS F419', 'BITS F458', 'SANS F111',
  ...'211 212 213 221 222 223 224 231 232 233 234 241 242 243 244 245 311 312 313 321 322 325 326 327 331 332 333 334 343 344'.split(' ').map(n => 'GS F' + n),
  ...'211 221 222 223 224 226 227 228 229 232 233 234 235 236 237 238 244 245 246 247 248 249 250 251 252 253 254 266 311 313 314 315 316 317 318 319 322 323 325 326 327 328 329 330 331 332 333 334 335 336 337 338 339 340 341 342 343 344 345 346 347 348 349 350 351 352 353 354 355 356 364 365 368 369 371 372 373 374 375 378 380 381 382 383 384 385 386 387 388 389 390 391 392 393 394 395 396 399'.split(' ').map(n => 'HSS F' + n)]);
/* discipline electives per branch: timetable.bits-dvm.org, read 23 Dec 2026, and Bulletin 2025-26 IV-106 to IV-123 */
const EL = Object.fromEntries(Object.entries({
 "CHE": "BIO G671;BIOT F425 F344 F245;BITS F415 F416 F417 F418 F429;CHE F315 F316 F317 F411 F412 F413 F414 F415 F416 F417 F418 F419 F421 F422 F423 F424 F425 F433 F471 F497 F498 G511 G512 G513 G522 G523 G524 G526 G527 G528 G529 G532 G533 G551 G552 G554 G556 G557 G558 G568 G613 G614 G616 G617 G618 G619 G620 G622 G641;CHEM F325;ME F323;MST F332 F334 F339 G521",
 "CE": "BITS F313;CE F323 F324 F325 F345 F411 F412 F413 F415 F416 F417 F419 F420 F421 F422 F423 F425 F426 F427 F428 F429 F430 F431 F432 F433 F434 F435 F331",
 "EEE": "BITS F312 F415;CS F213 F342 F372 F451 G553;ECE F312 F314 F331 F343 F423;INSTR F423;EEE F216 F245 F246 F345 F346 F318 F411 F414 F416 F417 F418 F419 F420 F422 F423 F424 F425 F426 F427 F428 F429 F430 F431 F432 F433 F434 F435 F437 F438 F462 F472 F473 F474 F475 F476 F477 F478 G512 G513 G626 F436",
 "ME": "AN F311 F312 F313 F314 F315 F316;BITS F327 F415 F441 F451 F462;DE G514 G513 G531;ECE F242;ECON F411;EEE F242;INSTR F242;MATH F313;ME F321 F323 F324 F325 F340 F411 F413 F414 F419 F420 F423 F424 F425 F426 F427 F428 F429 F430 F432 F434 F435 F436 F437 F438 F441 F443 F451 F452 F461 F472 F482 F483 F484 F485 G511 G512 G514 G515 G533 G534 G544 G614 F415 F416 F417 F418 F433;MF F311 F321 F418 F421 F422 F485;MST G522",
 "PHA": "BITS F467;MATH F212;PHA F316 F317 F413 F414 F415 F416 F417 F418 F419 F422 F432 F441 F442 F461 G546",
 "CS": "BITS F311 F312 F343 F364 F386 F452 F453 F454 F463 F464 F465 F466 F471 F459;CS F266 F314 F315 F316 F317 F320 F321 F322 F366 F367 F376 F377 F401 F407 F413 F415 F422 F424 F425 F426 F427 F428 F429 F430 F431 F432 F433 F434 F435 F436 F437 F441 F444 F446 F451 F468 F469 F491 G513 G514 G519 G520 G527 G532 F402 G557;SS G514;IS F311 F341 F462;MATH F231 F441 F421",
 "INSTR": "BITS F312 F415;CS F213 F342 F372 F451 G553;ECE F312 F314 F331 F343 F423;INSTR F423 F216 F413 F414 F415 F419 F420 F422 F424 F428 F429 F430 F432 F473;EEE F216 F245 F246 F345 F346 F318 F411 F414 F416 F417 F418 F419 F420 F422 F423 F424 F425 F426 F427 F428 F429 F430 F431 F432 F433 F434 F435 F437 F438 F462 F472 F473 F474 F475 F476 F477 F478 G512 G513 G626 F311 F436",
 "ECE": "BITS F415 F463;CS F213 F342 F372 F451 G553;ECE F312 F331 F423 F216 F414 F416 F418 F424 F428 F431 F472;INSTR F423 F412;EEE F216 F245 F246 F345 F346 F318 F411 F414 F416 F417 F418 F419 F420 F422 F423 F424 F425 F426 F427 F428 F429 F430 F431 F432 F433 F434 F435 F437 F438 F462 F472 F473 F474 F475 F476 F477 F478 G512 G513 G626 F313 F436",
 "MF": "BITS F415;ECON F411;ME F321 F323 F340 F416 F417 F419 F424 F425 F426 F432 F436 F443 F484;MF F321 F411 F412 F413 F414 F418 F422 F442 F453 F463 F471 F472 F473 F474 F485",
 "MAC": "BITS F311 F316 F386 F463 F464;CS F212 F402 F407 F415 F422 F425 F426 G513;ECON F354;IS F311;MAC F411;MATH F243 F315 F424 F425 F426 F428",
 "BIO": "BIO F216 F217 F231 F314 F315 F352 F411 F413 F417 F418 F419 F421 F431 F441 F451 G512 G513 G515 G522 G523 G524 G525 G526 G528 G544 G545 G561 G570 G612 G631 G632 G642 G643 G651 G661 G671;BIOT F345 F346 F347 F416 F422 F424;BITS F418 F467;CHEM F212 F213;MATH F212;PHA G529",
 "CHEM": "CHEM F223 F320 F323 F324 F325 F326 F327 F328 F329 F330 F333 F334 F335 F336 F337 F412 F413 F415 F416 F422 F423 F430 F431 G513 G521 G541 G555 G556 G557 G558 G559 G561 G562 G563 F414",
 "ECON": "ECON F215 F315 F345 F314 F351 F352 F353 F354 F355 F356 F357 F411 F412 F413 F414 F415 F417 F418 F419 F420 F422 F434 F435 F471 F266 F366 F367 F376 F377 F491;BITS F314 F482;FIN F314 F414 F315;MATH F212 F242 F424",
 "MATH": "BITS F314 F316 F343 F463 F232 F368;CS F211 F364;MAC F211 F244 F313 F411;MATH F231 F314 F315 F316 F317 F353 F354 F378 F420 F421 F422 F423 F425 F426 F427 F428 F429 F431 F432 F441 F444 F445 F456 F471 F481 F492 F424",
 "PHY": "BIO F215;BITS F316 F317 F386 F416 F417 F466 F446;EEE F426;MATH F424 F456;PHY F315 F316 F317 F318 F346 F378 F379 F412 F413 F414 F415 F416 F417 F418 F419 F420 F421 F422 F423 F424 F425 F426 F427 F428 F431 F432 F433 F434 F435 F438 G512 F215"
}).map(([k, v]) => [k, new Set(v.split(';').flatMap(g => { const [d, ...n] = g.split(' '); return n.map(x => d + ' ' + x); }))]));
const ID = {A1: 'CHE', A2: 'CE', A3: 'EEE', A4: 'ME', A5: 'PHA', A7: 'CS', A8: 'INSTR', AA: 'ECE', AB: 'MF', AD: 'MAC', B1: 'BIO', B2: 'CHEM', B3: 'ECON', B4: 'MATH', B5: 'PHY', B7: 'SNS', AJ: 'ENVS', C2: 'GS', D2: 'GS'};
/* 2024B1A4... -> Biology + Mechanical; only the branches are kept, never the ID */
const decode = s => (s.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^(?:F?\d{4})?([A-D][0-9A-Z])([A-D][0-9A-Z])?/) || []).slice(1).map(x => ID[x]).filter(Boolean);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const fmt = n => n == null ? '–' : String(Math.round(n * 10) / 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};
const words = s => s.toLowerCase().replace(/&/g, ' and ').replace(/[.'’]/g, '').replace(/\bengg\b/g, 'engin').match(/[a-z0-9]+/g) || [];
const flat = s => words(s).join(''), MINOR = new Set('and of for in to with the on from its by'.split(' ')), NUMERAL = /^(i{1,3}|iv)$/;
const main = w => w.some(x => !MINOR.has(x)) ? w.filter(x => !MINOR.has(x)) : w;
/* what a search looks through; the initials are there because people type dsa, mos or drm */
/* project courses go by other names on campus */
const CAMPUS = {266: ['SOP', 'Study'], 366: ['LOP', 'Laboratory'], 367: ['LOP', 'Laboratory'], 376: ['DOP', 'Design'], 377: ['DOP', 'Design']}, campus = code => CAMPUS[/^\w+ F(\d{3})$/.exec(code)?.[1]];
function lookup(code, name, dept) {
  const n = words(name).filter(x => !NUMERAL.test(x)), first = a => a.map(x => x[0]).join(''), own = campus(code), aka = own ? ` ${own[0]} ${own[1]} Oriented Project` : '';
  return {code: flat(code), all: flat(code + name + dept + aka), words: words(name + ' ' + dept + aka), first: [...[n, n.filter(x => x !== 'and'), main(n)].map(first), ...(own ? [flat(own[0])] : [])]};
}
/* "mgmt" is short for "management": same first letter, the others in order */
const brief = (a, b) => { let i = 0; for (const ch of b) if (ch === a[i]) i++; return a[0] === b[0] && i === a.length; };
/* course -> 1 code, 2 initials, 3 part of the initials, 4 every word found somewhere, 5 shortened words, kept only when nothing else fits */
function seek(text, pool = courses) {
  const w = main(words(text)), q = flat(text), hits = new Map(); if (!q) return null;
  for (const c of pool) {
    const f = c.find, run = a => a.length > 1 && f.first[2].includes(a), part = a => f.all.includes(a) || run(a);
    const r = f.code.startsWith(q) ? 1 : f.first.includes(q) ? 2 : run(q) ? 3 : f.all.includes(q) || w.every(part) ? 4 : w.every(a => part(a) || f.words.some(b => brief(a, b))) ? 5 : 0;
    if (r) hits.set(c, r);
  }
  if ([...hits.values()].some(r => r < 5)) for (const [c, r] of hits) if (r > 4) hits.delete(c);
  return hits;
}

let courses = [], byCode = {}, depts = [];
let picks = store.get('prism-branches', []), saved = new Set(store.get('prism-saved', []));
let sorts = {mine: 'code', hum: 'easy', all: 'code', find: 'code', ...store.get('prism-sorts', {})};
let shut = new Set(store.get('prism-shut', ['Higher degree']));
let terms = [];
let tab = 'mine', pane = 0, dept = null, editing = false, sem = '', queue = [], cur = null, semIndex = 0, mark = 0, dom = [0, 1];

/* data.json: [code, name, [[year, term, average, [[cutoff, highest] | null, x8]], ...newest first], credits, prerequisites]
   prerequisites: "BIO F211 / PHA F242 & ~BIO F243"  / or, & and, ~ the same semester is fine, CODE=Name for a course that has no grades here */
function load(rows) {
  courses = rows.map(([code, name, sems, credits, needs]) => {
    const [d, ...rest] = code.split(' '), m = rest.join('').match(/([A-Z])(\d)/) || [];
    return {code: m.input ? d + ' ' + m.input.replace(/^[A-Z]+(?=[A-Z]\d)/, '') : code, name, credits, needs, dept: d, letter: m[1], level: +m[2], find: lookup(code, name, NAMES[d] || ''), sems: sems.map(([year, term, avg, grades]) => ({year, term, avg, grades}))};
  });
  courses.forEach(c => byCode[c.code] = c);
  depts = [...new Set(courses.map(c => c.dept))].sort();
  picks = picks.filter(d => depts.includes(d));
  terms = [...new Set(courses.flatMap(c => c.sems.map(s => s.year + '|' + s.term)))].sort().reverse();
  $('menu').innerHTML = ['', ...terms, 'on', 'fit'].map(k => `<button role="option" data-k="${esc(k)}"${k === 'on' ? ' class="cut"' : ''}>${k === 'on' ? 'On this semester' : k === 'fit' ? 'Fits my week' : k ? esc(k.split('|')[0].replace(/-20/, '-')) + ' ' + TERMS[k.split('|')[1]] : 'Latest'}<svg viewBox="0 0 24 24"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg></button>`).join('');
  setSem(sem);
}
/* a course that runs this semester but was never graded here, in the shape of the others */
const shells = {}, courseOf = code => byCode[code] || byCode[code + '-1'] || (shells[code] ??= (() => {
  const o = Plan.info(code) || {}, twin = Plan.twins(code).map(k => byCode[k]).find(Boolean), [d, r = ''] = code.split(' '), m = r.match(/([A-Z])(\d)/) || [], name = o.name || twin?.name || code;
  return {code, name, credits: o.credits ?? twin?.credits, needs: twin?.needs, dept: d, letter: m[1], level: +m[2], find: lookup(code, name, NAMES[d] || ''), sems: twin?.sems || [], bare: !twin};
})());
/* the two choices under the semesters: what runs now, and what of it fits this student's week */
const LIVE = {on: 'On now', fit: 'Fits me'};
const hue = d => 292 - depts.indexOf(d) / Math.max(1, depts.length - 1) * 272;
const gradeFor = (s, m) => m == null ? -1 : s.grades.findIndex(g => g && g[0] != null && m >= g[0]);
/* Ramesh: a full set of cutoffs, and scoring the class average still gets you a C- or worse */
const ramesh = s => s.avg != null && s.grades.filter(g => g && g[0] != null).length > 4 && !(gradeFor(s, s.avg) >= 0 && gradeFor(s, s.avg) < 5);
const RAM = '<em class="ram">Ramesh</em>';
function domain(s) {
  const v = s.grades.flatMap(g => g ? g.filter(x => x != null) : []); if (s.avg != null) v.push(s.avg);
  if (!v.length) return [0, 1];
  const lo = Math.min(...v), hi = Math.max(...v);
  return [Math.max(0, Math.floor(lo - Math.max((hi - lo) * .07, 3))), Math.max(Math.ceil(hi), lo + 1)];
}
const pct = (m, d) => clamp((m - d[0]) / (d[1] - d[0] || 1) * 100, 0, 100);
function segments(s, d) {
  let top = d[1];
  return G.map((g, i) => {
    const low = s.grades[i]?.[0]; if (low == null) return {i, left: pct(top, d), width: 0};
    const x = {i, left: pct(low, d), width: Math.max(0, pct(top, d) - pct(low, d))}; top = Math.min(top, low); return x;
  });
}

/* ---- springs ---- */
const calm = still;
function Spring(value, stiffness, damping, draw) {
  const s = {x: value, v: 0, to: value, raf: 0}; let last = 0;
  const tick = now => {
    let dt = Math.min(.05, (now - last) / 1000); last = now;
    while (dt > 0) { const h = Math.min(dt, 1 / 240); dt -= h; s.v += (stiffness * (s.to - s.x) - damping * s.v) * h; s.x += s.v * h; }
    const unit = Math.max(1, Math.abs(s.to)), rest = Math.abs(s.to - s.x) < .002 * unit && Math.abs(s.v) < .02 * unit;
    if (rest) { s.x = s.to; s.v = 0; }
    s.raf = rest ? 0 : requestAnimationFrame(tick); draw(s.x, s.v);
  };
  s.k = (k, c) => { stiffness = k; damping = c; };
  s.set = x => { cancelAnimationFrame(s.raf); s.raf = 0; s.x = s.to = x; s.v = 0; draw(x, 0); };
  s.go = to => { if (calm()) return s.set(to); s.to = to; if (!s.raf) { last = performance.now(); s.raf = requestAnimationFrame(tick); } };
  return s;
}
function ease(k, c) {
  let x = 0, v = 0, t = 0; const pts = [0];
  while (t < 1.6 && !(t > .15 && Math.abs(1 - x) < .002 && Math.abs(v) < .02)) { for (let i = 0; i < 4; i++) { v += (k * (1 - x) - c * v) / 240; x += v / 240; } t += 1 / 60; pts.push(+x.toFixed(4)); }
  pts[pts.length - 1] = 1; const e = `linear(${pts})`;
  return {easing: CSS.supports('animation-timing-function', e) ? e : 'cubic-bezier(.2,1.25,.3,1)', duration: Math.round(t * 1000), pts: pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1)};
}
const BOUNCY = ease(260, 20), SNAPPY = ease(420, 31), SMOOTH = ease(300, 34);
document.documentElement.style.setProperty('--sp', SNAPPY.easing); document.documentElement.style.setProperty('--st', SNAPPY.duration + 'ms');
/* springs are written out as plain keyframes: iOS then runs them on the compositor, at full frame rate */
const part = /([a-z]+)\(([^)]*)\)/gi;
function anim(el, from, spring, delay = 0) {
  if (!el || calm()) return;
  const fns = [...(from.transform || '').matchAll(part)].map(m => ({f: m[1], id: m[1].startsWith('scale') ? 1 : 0, v: m[2].split(',').map(x => [parseFloat(x), x.trim().replace(/^[-+.\de]+/, '')])}));
  const keys = spring.pts.map(p => ({...(fns.length ? {transform: fns.map(({f, id, v}) => `${f}(${v.map(([n, u]) => (id + (n - id) * (1 - p)).toFixed(4) + u)})`).join(' ')} : {}), ...('opacity' in from ? {opacity: clamp(from.opacity + (1 - from.opacity) * p, 0, 1)} : {})}));
  return el.animate(keys, {duration: spring.duration, delay, fill: 'backwards'});
}
document.addEventListener('touchstart', () => {}, {passive: true});
document.addEventListener('pointerdown', e => Light.drop(e.clientX, e.clientY), {passive: true});

/* ---- what each view holds ---- */
const inBranch = d => c => c.dept === d || !!EL[d]?.has(c.code);
const kind = d => c => EL[d].has(c.code) ? 'Electives' : c.letter === 'G' ? 'Higher degree' : c.letter !== 'F' ? 'Other' : c.level === 1 ? 'First year' : c.level < 4 ? 'Core' : 'Other';
const branch = d => ({title: NAMES[d] || d, d, list: inBranch(d), ...(EL[d] ? {group: kind(d)} : {})});
const LEVEL = c => c.letter === 'F' && c.level ? c.level * 100 + ' level' : c.letter === 'G' ? 'Higher degree' : 'Other';
function panes() {
  if (tab === 'mine') return editing || !picks.length ? [{title: 'Branches', picker: true}]
    : [...picks.map(branch), ...(saved.size ? [{title: 'Saved', list: c => saved.has(c.code)}] : [])];
  if (tab === 'hum') return [{title: 'Humanities', d: 'HSS', list: c => HUEL.has(c.code) || c.dept === 'HSS' || c.dept === 'GS', group: c => HUEL.has(c.code) ? '' : 'Not on the official elective list'}];
  if (tab === 'my') return [Semester, Week, Calendar, Degree];
  if (tab === 'find') return [{title: 'Search', find: true, list: () => true}];
  if (dept === 'ALL') return [{title: 'All courses', list: () => true}];
  if (dept === 'RAM') return [{title: 'Ramesh', worst: true, list: () => true}];
  if (dept === 'Y1') return [{title: 'First year', list: c => c.letter === 'F' && c.level === 1, group: () => ''}];
  return dept ? [branch(dept)] : [{title: 'Explore', index: true}];
}
function items(p) {
  const live = LIVE[sem] && Plan.running, pool = live ? [...new Set(Object.keys(live).map(courseOf))] : courses, hits = p.find ? seek($('q').value, pool) : null, how = p.worst ? 'avg' : sorts[tab], out = [];
  /* what is behind this student or being taken now is not on offer */
  const block = live && Plan.me.y ? Calendar.guard() : null, facts = live && Calendar.facts(), all = sem === 'fit' && block ? Plan.degree().all : null, had = c => { const t = all.get(Plan.canon(c.code.replace(/-1$/, ''))); return t && (t.st === 'done' || t.st === 'now'); };
  for (const c of pool) {
    if (!p.list(c) || (hits && !hits.has(c)) || (all && had(c))) continue;
    const s = sem && !live ? c.sems.find(s => s.year + '|' + s.term === sem) : c.sems[0]; if ((!s && !live) || (p.worst && !(s && ramesh(s)))) continue;
    const code = c.code.replace(/-1$/, ''), no = block?.(code); if (all && (no || / U\d/.test(code) !== Plan.me.y > 2025)) continue; const about = live && facts(code);
    const a = s?.grades[0]?.[0], gap = a != null && s.avg != null ? a - s.avg : null, at = s ? gradeFor(s, s.avg) : -1;
    out.push({c, s, gap, at, no, when: about?.brief, r: p.worst ? -(at < 0 ? 99 : at) : how === 'easy' ? gap ?? 1e9 : how === 'avg' ? (at < 0 ? 99 : at) : 0});
  }
  const g = p.group || (how === 'code' && (p.d || dept) ? x => LEVEL(x) : () => '');
  const order = ['', 'Core', 'Electives', 'First year', '100 level', '200 level', '300 level', '400 level', 'Higher degree', 'Other'];
  const lead = x => hits?.get(x.c) || 0, rank = x => { const i = order.indexOf(x.g); return i < 0 ? 50 : i; };
  out.forEach(x => x.g = g(x.c));
  return out.sort((x, y) => rank(x) - rank(y) || lead(x) - lead(y) || x.r - y.r || (p.worst ? y.gap - x.gap : 0) || (how === 'avg' ? (x.gap ?? 1e9) - (y.gap ?? 1e9) : 0) || x.c.code.localeCompare(y.c.code));
}
const val = (b, s, c = '') => `<span class="v n"><b${c && ` style="color:${c}"`}>${b}</b><small>${s}</small></span>`;
const cred = c => c.credits ? `<i class="cr">${c.credits} credit${c.credits > 1 ? 's' : ''}</i>` : '';
const list = (a, word, comma = '') => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + comma + ' ' + word + ' ' + a.at(-1);
/* "Needs Genetics and Cell Biology"; the same course from several departments is named once */
function needLine(c) {
  if (!c.needs) return 'No prerequisites listed';
  const before = [], along = [];
  for (const g of c.needs.split(' & ')) {
    const same = new Map();
    for (const k of g.split(' / ')) { const [code, given] = k.replace('~', '').split('='), name = byCode[code]?.name || given, key = words(name).filter(x => !NUMERAL.test(x)).join(' '); same.has(key) ? same.get(key).push({code, name}) : same.set(key, [{code, name}]); }
    const each = [...same.values()].map(o => {
      const depts = o.map(x => x.code.split(' ')[0]), rank = x => byCode[x.code] ? (picks.includes(x.code.split(' ')[0]) ? 0 : x.code.startsWith(c.dept + ' ') ? 1 : 2) : 3, best = [...o].sort((x, y) => rank(x) - rank(y))[0];
      return (byCode[best.code] ? `<a href="#c-${best.code.replace(/\s+/g, '-')}" data-c="${best.code}">${esc(best.name)}</a>` : esc(best.name)) + (o.length > 1 ? ' from ' + list(depts, 'or') : '');
    });
    (g[0] === '~' ? along : before).push(list(each, 'or'));
  }
  const all = a => list(a, 'and', a.some(x => / or /.test(x)) ? ',' : '');
  return 'Needs ' + (before.length ? all(before) + (along.length ? ' first, and ' : '') : '') + (along.length ? all(along) + ' before or in the same semester' : '');
}
function row({c, s, gap, at, no, when}) {
  s ||= {grades: [], avg: null}; const d = domain(s), bars = segments(s, d).reverse().filter(x => x.width > 0), how = dept === 'RAM' && tab === 'all' ? 'avg' : sorts[tab];
  const v = how === 'easy' ? '<span></span>' + val(gap == null ? '–' : (gap > 0 ? '+' : '') + fmt(gap), 'to A') : how === 'avg' ? '<span></span>' + val(at < 0 ? '–' : G[at], 'at avg', COL[at]) : val(s.avg == null ? '–' : Math.round(s.avg), 'avg') + val(fmt(s.grades[0]?.[0]), 'A');
  return `<button class="row" data-code="${esc(c.code)}"><span><small>${esc(c.code)}${cred(c)}${when ? `<i class="cr">${when}</i>` : ''}${ramesh(s) ? RAM : ''}</small><b>${esc(c.name)}</b>${no ? `<small class="bad">${esc(no)}</small>` : ''}</span>${v}${bars.length ? `<span class="mini">${bars.map(x => `<i style="flex:${x.width} 1 0;background:${COL[x.i]}"></i>`).join('')}${s.avg != null ? `<u style="left:${pct(s.avg, d)}%"></u>` : ''}</span>` : ''}</button>`;
}
const item = (d, press) => `<button class="item" data-d="${d}" style="--h:${hue(d)}"${press == null ? '' : ` aria-pressed="${press}"`}><b>${esc(full(d))}</b><span>${esc(d)}</span>${press == null ? '' : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5"/><path d="m7.500 12.500 3 3 6-6.500"/></svg>'}</button>`;
const byName = (a, b) => full(a).localeCompare(full(b));
function pour(n) {
  let group = null;
  while (n > 0 && queue.length) {
    const x = queue.shift();
    let box = $('body').lastElementChild;
    if (!box?.matches('.panel') || box.dataset.g !== x.g) {
      if (x.g) { const h = document.createElement('h2'); h.innerHTML = `<button data-g="${x.g}" aria-expanded="${!shut.has(x.g)}">${x.g}<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>`; $('body').append(h); }
      box = document.createElement('div'); box.className = 'panel'; box.dataset.g = x.g; box.hidden = shut.has(x.g); $('body').append(box);
    }
    box.insertAdjacentHTML('beforeend', row(x)); if (!box.hidden) n--;
  }
}
new IntersectionObserver(e => e[0].isIntersecting && pour(40), {rootMargin: '900px'}).observe($('more'));

function render() {
  const all = panes(); pane = clamp(pane, 0, all.length - 1); if (tab === 'my') store.set('prism-my', pane);
  const p = all[pane], b = $('body');
  if ($('strip').dataset.k !== all.map(x => x.title).join('|')) {
    $('strip').dataset.k = all.map(x => x.title).join('|');
    $('strip').innerHTML = all.map(x => `<button role="tab">${esc(x.title)}</button>`).join('');
    $('small').firstElementChild.innerHTML = all.map(x => `<button tabindex="-1">${tab === 'all' && dept ? '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>' : ''}${esc(x.title)}</button>`).join('');
  }
  for (const s of [$('strip'), $('small').firstElementChild]) [...s.children].forEach((x, i) => x.setAttribute('aria-selected', i === pane));
  Pop.shut(); $('title').hidden = !!p.find; $('head').classList.toggle('find', !!p.find); $('field').hidden = !p.find; $('back').hidden = !(tab === 'all' && dept); $('edit').hidden = tab !== 'mine' || !!p.picker; $('pair').hidden = tab !== 'my' && !p.picker; $('skip').hidden = !p.picker || !!picks.length; $('tools').hidden = !p.list; $('sort').hidden = !!p.worst;
  slideWords();
  document.querySelectorAll('#sort button').forEach(x => x.setAttribute('aria-selected', x.dataset.s === sorts[tab])); thumb($('sort'));
  document.querySelectorAll('#tabs button').forEach(x => x.setAttribute('aria-selected', x.dataset.t === tab)); $('find').setAttribute('aria-selected', tab === 'find');
  Light.phase(p.worst ? .9 : p.d ? depts.indexOf(p.d) / depts.length : tab === 'find' ? .55 : .02);
  b.innerHTML = ''; queue = [];
  if (p.show) p.show(b);
  else if (p.picker) {
    b.innerHTML = `<label class="idbox glass"><input id="bid" placeholder="ID, like 2024B1A4" maxlength="14" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="BITS ID"></label><div class="list pick">${BRANCHES.filter(d => depts.includes(d)).sort(byName).map(d => item(d, picks.includes(d))).join('')}</div><button id="snd" role="switch" aria-checked="${Sound.on}">Opening sound<i></i></button><button id="done"${picks.length ? '' : ' hidden'}>${showing()}</button>`;
  } else if (p.index) {
    const main = BRANCHES.filter(d => depts.includes(d)).sort(byName), rest = depts.filter(d => !main.includes(d)).sort(byName);
    b.innerHTML = `<div class="list">${[['Y1', 'First year'], ['ALL', 'All courses'], ['RAM', 'Ramesh']].map(([d, n]) => `<button class="item" data-d="${d}"><b>${n}</b></button>`).join('')}${main.map(d => item(d)).join('')}</div><div class="list more" style="padding-top:18px">${rest.map(d => item(d)).join('')}</div>`;
  } else {
    queue = items(p);
    if (sem === 'fit' && !Plan.me.y) { queue = []; b.innerHTML = '<div class="none"><p>This hides whatever clashes with your classes and exams. It needs your ID.</p><button class="pill" id="addid">Add ID</button></div>'; }
    else if (!queue.length) b.innerHTML = LIVE[sem] ? `<p class="none">${p.find && $('q').value ? 'Nothing like that' : 'Nothing here'} ${sem === 'fit' ? 'fits your week' : 'runs this semester'}</p>` : p.find && $('q').value ? '<p class="none">Kya Ramesh search hai</p>' : '<p class="none">No courses found</p>';
    pour(40);
  }
}
/* rows on screen spring in; their spectrum pours out */
function enter(dx = 0, dy = 50) {
  if (calm()) return; const own = panes()[pane]?.enter; if (own) return own(dx);
  [...$('body').querySelectorAll('.row,.item,h2')].slice(0, 26).forEach((el, i) => {
    if (el.getBoundingClientRect().top > innerHeight) return;
    const t = el.matches('.item'), at = i * (t ? 24 : 32);
    anim(el, {opacity: 0, transform: t ? `translate(${dx || 0}px,34px) scale(.86)` : `translate(${dx}px,${dx ? 0 : dy}px)`}, BOUNCY, at);
    el.querySelectorAll('.mini i').forEach((x, j) => anim(x, {transform: 'scaleX(0)'}, SNAPPY, at + 90 + j * 34));
    anim(el.querySelector('.mini u'), {opacity: 0, transform: 'translateY(-16px)'}, BOUNCY, at + 380);
  });
}
/* sorting: each row flies to its new place */
function reorder() {
  const was = {}; $('body').querySelectorAll('.row').forEach(r => { const y = r.getBoundingClientRect(); if (y.bottom > 0 && y.top < innerHeight) was[r.dataset.code] = y; });
  render(); if (calm()) return;
  let n = 0;
  $('body').querySelectorAll('.row').forEach(r => {
    const y = r.getBoundingClientRect(); if (y.top > innerHeight || y.bottom < 0) return;
    const o = was[r.dataset.code], at = n++ * 14;
    anim(r, o ? {opacity: 1, transform: `translate(${o.left - y.left}px,${o.top - y.top}px)`} : {opacity: 0, transform: 'translateY(90px) scale(.9)'}, SMOOTH, at);
  });
}
const thumb = (host, fresh) => {
  const b = host.querySelector('[aria-selected=true]'), e = host.querySelector('em'); if (!b || !e) return;
  if (fresh || !e.offsetWidth) { e.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => e.style.transition = '')); }
  e.style.width = b.offsetWidth + 'px'; e.style.transform = `translateX(${b.offsetLeft - 3}px)`;
};

/* ---- header: the logo stays, the large title scrolls away under it, and a small one takes its place beside the logo ---- */
const lane = (host, lead) => {
  const x = Spring(0, 330, 30, v => { host.firstElementChild.style.transform = `translateX(${v}px)`; host.style.setProperty('--l', v < -4 ? '34px' : '0px'); });
  /* titles that nearly fit are set a little smaller; longer rows slide to the open one */
  return shrink => {
    const s = host.firstElementChild, b = s.children[pane], room = host.clientWidth; if (!b || !room) return;
    if (shrink) { s.style.setProperty('--fit', 1); const fit = room / s.scrollWidth; s.style.setProperty('--fit', fit < 1 && fit > .75 ? fit - .004 : 1); }
    const over = s.scrollWidth - room; host.style.setProperty('--r', over > 1 ? '26px' : '0px'); x.go(over > 1 ? -clamp(b.offsetLeft - (pane ? lead : 0), 0, over + 26) : 0);
  };
};
const bigLane = lane($('words'), 30), smallLane = lane($('small'), 24), slideWords = () => { bigLane(true); smallLane(); };
let lastY = 0; const mini = Spring(1, 320, 28, x => { $('nav').style.scale = x; Bar.kick(60); });
addEventListener('scroll', () => {
  const y = Math.max(0, scrollY), at = y > 34 ? '2' : y > 2 ? '1' : '0', h = $('head'); if (h.dataset.at !== at) h.dataset.at = at;
  if (Math.abs(y - lastY) > 5 || y < 10) mini.go(y > lastY && y > 60 ? .84 : 1);
  if (tab === 'all' && !dept) Light.phase(.02 + y / Math.max(1, document.body.scrollHeight - innerHeight) * .8);
  lastY = y; if (still()) Light.kick();
}, {passive: true});

/* ---- moving between views ---- */
const ORDER = ['mine', 'hum', 'all', 'my'];
let turn = 0;
/* Chrome can keep a cached style from while the list was disabled behind a sheet, and then ignore taps: a new inline value drops that copy */
const fresh = () => $('body').style.setProperty('--turn', performance.now() | 0);
async function leave(dx) {
  if (calm()) return true; const mine = ++turn; Bar.stir(300);
  const a = $('body').animate([{opacity: 0, transform: `translateX(${dx}px)`}], {duration: 110, easing: 'ease-in', fill: 'forwards'});
  await a.finished.catch(() => {}); a.cancel(); fresh(); return mine === turn;
}
async function go(next, dir = 0) {
  if (next.tab) { tab = next.tab; placePill(); }
  const focus = tab === 'find' && next.tab;
  if (focus) { $('title').hidden = true; $('head').classList.add('find'); $('field').hidden = false; $('q').focus({preventScroll: true}); }
  if (!await leave(-dir * 50)) return;
  if ('dept' in next) dept = next.dept; if ('pane' in next) pane = next.pane; if ('editing' in next) editing = next.editing;
  scrollTo(0, 0); $('body').style.translate = ''; render(); enter(dir * 90);
}
/* from the degree: the list an elective of that kind comes from, with only what fits this week */
function browse(k) {
  const d = k === 'h' || k === 'o' ? null : Plan.me.b[k === 'd2' ? 1 : 0], i = picks.indexOf(d); setSem('fit');
  return go(k === 'h' ? {tab: 'hum', pane: 0, dept: null, editing: false} : i >= 0 ? {tab: 'mine', pane: i, dept: null, editing: false} : {tab: 'all', pane: 0, dept: d && depts.includes(d) ? d : 'ALL', editing: false}, -1);
}
const toTab = t => { const at = t === 'my' ? store.get('prism-my', 0) : 0; if (t === tab) { if (t === 'all' && dept) go({dept: null}, -1); else scrollTo({top: 0, behavior: 'smooth'}); return placePill(); } const d = Math.sign(ORDER.indexOf(t) - ORDER.indexOf(tab)); go({tab: t, pane: at, dept: null, editing: false}, t === 'find' || tab === 'find' ? 0 : d); };
$('strip').addEventListener('click', e => { const i = [...$('strip').children].indexOf(e.target); if (i >= 0 && i !== pane) go({pane: i}, Math.sign(i - pane)); });
$('small').addEventListener('click', e => { const b = e.target.closest('button'), i = b ? [...b.parentElement.children].indexOf(b) : -1; if (i < 0) return; if (tab === 'all' && dept) go({dept: null}, -1); else if (i !== pane) go({pane: i}, Math.sign(i - pane)); else scrollTo({top: 0, behavior: calm() ? 'auto' : 'smooth'}); });
$('back').addEventListener('click', () => go({dept: null}, -1));
$('edit').addEventListener('click', () => go({editing: true, pane: 0}));
$('find').addEventListener('click', () => tab === 'find' ? $('q').focus() : toTab('find'));
$('q').addEventListener('input', () => { scrollTo(0, 0); render(); });
$('sort').addEventListener('click', e => { const s = e.target.dataset.s; if (!s || s === sorts[tab]) return; sorts[tab] = s; store.set('prism-sorts', sorts); reorder(); });
/* semester menu: springs out of its button */
function setSem(k) {
  sem = terms.includes(k) || LIVE[k] ? k : ''; const [y, t] = sem.split('|');
  $('sem').classList.toggle('on', !!sem); $('sem').firstElementChild.textContent = LIVE[sem] || (sem ? `${y.slice(2, 4)}-${y.slice(-2)} S${t}` : 'Latest');
  $('sem').setAttribute('aria-label', 'Semester: ' + (LIVE[sem] || (sem ? y + ' ' + TERMS[t] : 'latest')));
  $('menu').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.k === sem));
}
function menu(open) {
  const m = $('menu'), was = $('sem').getAttribute('aria-expanded') === 'true'; if (open === was) return;
  $('sem').setAttribute('aria-expanded', open); m.getAnimations().forEach(a => a.cancel()); if (open) { const live = () => m.querySelectorAll('[data-k=on],[data-k=fit]').forEach(b => b.hidden = !!Plan.table && !Plan.running); live(); Plan.load(); Plan.loadTable().then(live); }
  if (open) {
    m.hidden = false; anim(m, {opacity: 0, transform: 'scale(.3,.12)'}, BOUNCY);
    [...m.children].forEach((b, i) => anim(b, {opacity: 0, transform: 'translateY(-18px)'}, BOUNCY, 40 + i * 32));
  } else if (calm()) m.hidden = true;
  else m.animate([{opacity: 0, transform: 'scale(.4,.2)'}], {duration: 170, easing: 'cubic-bezier(.4,0,.9,.5)', fill: 'forwards'}).onfinish = e => { m.hidden = true; e.target.cancel(); };
}
$('sem').addEventListener('click', () => menu($('menu').hidden));
/* the same menu for any button: items are {k, text, note}; it opens where there is room and springs out of the button */
const Pop = (() => {
  let el = null, from = null;
  function shut() {
    if (!el) return; const m = el; el = null; from.setAttribute('aria-expanded', false); if (calm()) return m.remove(); m.style.pointerEvents = 'none';
    m.animate([{opacity: 0, transform: 'scale(.5,.35)'}], {duration: 150, easing: 'cubic-bezier(.4,0,.9,.5)', fill: 'forwards'}).onfinish = () => m.remove();
  }
  function open(btn, items, pick, near) {
    const same = el && from === btn; shut(); if (same) return; from = btn; btn.setAttribute('aria-expanded', true);
    const m = el = document.createElement('div'); m.className = 'pop glass'; m.setAttribute('role', 'listbox'); m.innerHTML = items.map((x, i) => `<button role="option" data-i="${i}"${x.on ? ' aria-selected="true"' : ''}><span>${esc(x.text)}</span>${x.note ? `<small>${esc(x.note)}</small>` : ''}</button>`).join(''); $('app').append(m);
    const a = $('app').getBoundingClientRect(), r = btn.getBoundingClientRect(), top = $('head').getBoundingClientRect().bottom + 6, low = innerHeight - 104, under = low - r.bottom, over = r.top - top, up = under < Math.min(m.scrollHeight, 270) && over > under;
    const tall = clamp((up ? over : under) - 14, 150, 430);
    /* a longer list ends in the middle of a line, so it shows that it goes on */
    m.style.maxHeight = (m.scrollHeight > tall ? 6 + 46 * (Math.floor(tall / 46 - .7) + .55) : tall) + 'px'; const w = m.offsetWidth, h = m.offsetHeight, x = clamp(r.right - w + 6, 16, innerWidth - 16 - w), y = up ? r.top - h - 8 : r.bottom + 8;
    m.style.left = x - a.left + 'px'; m.style.top = y - a.top + 'px'; m.style.transformOrigin = `${clamp(r.left + r.width / 2 - x, 24, w - 24)}px ${up ? '100%' : '0'}`;
    /* starts at the choice made before, or at the likely one, with half a line of what is above it */
    const i = items.findIndex(x => x.on), at = i >= 0 ? i : items.findIndex(x => x.k === near); if (at > 0) m.scrollTop = m.children[at].offsetTop - 28;
    m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; shut(); pick(items[+b.dataset.i].k); });
    m.addEventListener('keydown', e => { const d = {ArrowDown: 1, ArrowUp: -1}[e.key], all = [...m.children]; if (e.key === 'Escape') { shut(); btn.focus(); } if (d) { e.preventDefault(); all[clamp(all.indexOf(document.activeElement) + d, 0, all.length - 1)].focus(); } });
    if (btn.matches(':focus-visible')) m.children[Math.max(0, i)].focus({preventScroll: true});
    anim(m, {opacity: 0, transform: 'scale(.35,.15)'}, BOUNCY); [...m.children].filter(b => b.offsetTop > m.scrollTop - 50 && b.offsetTop < m.scrollTop + h).forEach((b, j) => anim(b, {opacity: 0, transform: `translateY(${up ? 14 : -14}px)`}, BOUNCY, 30 + j * 20));
  }
  addEventListener('scroll', shut, {passive: true}); document.addEventListener('pointerdown', e => { if (el && !e.target.closest('.pop') && !from.contains(e.target)) shut(); });
  return {open, shut};
})();
$('menu').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; menu(false); $('sem').focus({preventScroll: true}); const k = b.dataset.k; if (k === sem) return; const show = () => { setSem(k); reorder(); }; if (LIVE[k] && !(Plan.ready && Plan.table)) Promise.all([Plan.load(), Plan.loadTable()]).then(show); else show(); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#menu,#sem')) menu(false); });
addEventListener('scroll', () => menu(false), {passive: true});
$('tools').addEventListener('keydown', e => {
  if (e.key === 'Escape') { menu(false); $('sem').focus(); }
  const step = {ArrowDown: 1, ArrowUp: -1}[e.key], all = [...$('menu').children]; if (!step || $('menu').hidden) return;
  e.preventDefault(); all[clamp(all.indexOf(document.activeElement) + step, 0, all.length - 1)].focus();
});
$('body').addEventListener('click', e => {
  const r = e.target.closest('.row'), t = e.target.closest('.item');
  if (r) return openCourse(r.dataset.code, r);
  const g = e.target.closest('[data-g]:not(.panel)');
  if (g) {
    const k = g.dataset.g, open = shut.has(k); open ? shut.delete(k) : shut.add(k); store.set('prism-shut', [...shut]); g.setAttribute('aria-expanded', open);
    const after = [...$('body').children].filter(x => x.compareDocumentPosition(g) & 2), was = after.map(x => x.getBoundingClientRect().top), box = g.parentElement.nextElementSibling; box.hidden = !open;
    if (open) [...box.children].slice(0, 12).forEach((x, i) => anim(x, {opacity: 0, transform: 'translateY(-26px) scale(.96)'}, BOUNCY, i * 26));
    after.forEach((x, i) => { const y = was[i] - x.getBoundingClientRect().top; if (x !== box && y) anim(x, {opacity: 1, transform: `translateY(${clamp(y, -innerHeight, innerHeight)}px)`}, SMOOTH); });
    return pour(40);
  }
  if (e.target.id === 'done') return go({editing: false, pane: 0}, 1); if (e.target.id === 'addid') return toTab('my');
  const snd = e.target.closest('#snd'); if (snd) { Sound.set(!Sound.on); return snd.setAttribute('aria-checked', Sound.on); }
  if (!t) return;
  if (t.hasAttribute('aria-pressed')) {
    const d = t.dataset.d; choose(picks.includes(d) ? picks.filter(x => x !== d) : [...picks, d]);
  } else go({dept: t.dataset.d}, 1);
});
const showing = () => picks.length > 2 ? `Show ${picks.length} branches` : 'Show ' + picks.map(d => esc(NAMES[d] || d)).join(' + ');
function choose(next) {
  const was = picks; picks = next; editing = true; store.set('prism-branches', picks);
  $('body').querySelectorAll('.item').forEach(t => { const on = picks.includes(t.dataset.d); if (on === was.includes(t.dataset.d)) return; t.setAttribute('aria-pressed', on); anim(t.querySelector('b'), {transform: `translateX(${on ? 22 : -10}px)`}, BOUNCY); });
  const b = $('done'), hid = b.hidden; b.hidden = !picks.length; b.innerHTML = showing(); $('skip').hidden = !!picks.length; if (hid && !b.hidden) anim(b, {opacity: 0, transform: 'translateY(60px) scale(.8)'}, BOUNCY);
  if (picks.length) Light.phase(depts.indexOf(picks.at(-1)) / depts.length);
}
$('body').addEventListener('input', e => { if (e.target.id !== 'bid') return; const d = [...new Set(decode(e.target.value))].filter(x => depts.includes(x)); if (d.length && d.join() !== picks.join()) { choose(d); const r = e.target.getBoundingClientRect(); Light.drop(r.left + 90, r.bottom + 60); } const who = Plan.read(e.target.value); if (who) Plan.join(who.y, who.b); if (d.length && /^\d{4}\w{4}\d{4}[A-Z]$/i.test(e.target.value.trim())) e.target.blur(); });
$('body').addEventListener('keydown', e => { if (e.target.id === 'bid' && e.key === 'Enter' && picks.length) { e.target.blur(); go({editing: false, pane: 0}, 1); } });
$('skip').addEventListener('click', () => { store.set('prism-skip', true); toTab('all'); });
/* swipe sideways between your branches */
let sw = null; const pull = Spring(0, 380, 30, x => $('body').style.translate = x ? x + 'px 0' : '');
$('body').addEventListener('touchstart', e => { sw = e.target.closest('.hold') ? null : {x: e.touches[0].clientX, y: e.touches[0].clientY, on: null, dx: 0}; }, {passive: true});
$('body').addEventListener('touchmove', e => {
  if (!sw) return; const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
  if (sw.on === null && Math.hypot(dx, dy) > 10) sw.on = Math.abs(dx) > Math.abs(dy) * 1.4;
  if (sw.on) { e.preventDefault(); sw.dx = dx; pull.set(dx * (panes()[pane - Math.sign(dx)] || (dx > 0 && dept) ? .7 : .16)); }
}, {passive: false});
const swiped = () => {
  if (!sw) return; const d = sw.dx, far = sw.on && Math.abs(d) > 70, to = pane - Math.sign(d); sw = null;
  if (far && panes()[to]) { pull.set(0); go({pane: to}, -Math.sign(d)); } else if (far && d > 0 && dept) { pull.set(0); go({dept: null}, -1); } else pull.go(0);
};
$('body').addEventListener('touchend', swiped); $('body').addEventListener('touchcancel', swiped);

/* ---- liquid tab bar: each edge of the drop is its own spring ---- */
const tabs = $('tabs'), tb = [...tabs.querySelectorAll('button')]; let L, R, lift;
const drawPill = () => { if (!lift) return; const w = Math.max(30, R.x - L.x), q = clamp(tb[0].offsetWidth / w, .8, 1); $('pill').style.width = w + 'px'; $('pill').style.transform = `translateX(${L.x}px) scale(${1 + (lift.x - 1) * .6},${lift.x * q})`; Bar.pill(L.x, w, lift.x, q); };
L = Spring(0, 500, 32, drawPill); R = Spring(0, 500, 32, drawPill); lift = Spring(1, 420, 19, drawPill);
const aim = (l, w) => { const right = l > L.x; (right ? R : L).k(520, 34); (right ? L : R).k(190, 22); L.go(l); R.go(l + w); };
let placed = false;
function placePill() {
  const b = tb[ORDER.indexOf(tab)]; $('pill').style.opacity = b ? 1 : 0; Bar.show(!!b); Bar.find(tab === 'find'); if (!b) return;
  if (placed) aim(b.offsetLeft, b.offsetWidth); else { L.set(b.offsetLeft); R.set(b.offsetLeft + b.offsetWidth); placed = true; }
}
let press = false, landing = 0; const under = x => { const r = tabs.getBoundingClientRect(); return clamp(Math.floor((x - r.left) / r.width * tb.length), 0, tb.length - 1); };
tabs.addEventListener('pointerdown', e => { press = true; tabs.setPointerCapture(e.pointerId); tabs.classList.add('up'); $('pill').style.opacity = 1; Bar.show(true); mini.go(1); clearTimeout(landing); lift.go(1.32); const b = tb[under(e.clientX)]; aim(b.offsetLeft, b.offsetWidth); });
tabs.addEventListener('pointermove', e => { if (!press) return; const r = tabs.getBoundingClientRect(), w = tb[0].offsetWidth; aim(clamp(e.clientX - r.left - w / 2, -4, r.width - w + 4), w); tb.forEach((x, i) => x.setAttribute('aria-selected', i === under(e.clientX))); });
const drop = e => { if (!press) return; press = false; tabs.classList.remove('up'); landing = setTimeout(() => lift.go(1), 170); if (e.type === 'pointercancel') { placePill(); tb.forEach(x => x.setAttribute('aria-selected', x.dataset.t === tab)); } else toTab(ORDER[under(e.clientX)]); };
tabs.addEventListener('pointerup', drop); tabs.addEventListener('pointercancel', drop);
tabs.addEventListener('click', e => e.detail === 0 && e.target.dataset.t && toTab(e.target.dataset.t));

/* ---- course sheet ---- */
$('bands').innerHTML = $('zoom').innerHTML = G.map((g, i) => `<div class="band" style="background:${COL[i]}"></div>`).join('');
let barW = 1, lensLift; const lensX = Spring(0, 330, 25, drawLens);
function drawLens() { if (!lensX) return; const x = lensX.x, s = 1 + Math.min(Math.abs(lensX.v) / 2200, .32), k = lensLift ? lensLift.x : 1; $('lens').style.left = x + 'px'; $('zoom').style.left = 38 - x + 'px'; $('lens').style.transform = `scale(${k * s},${k / s})`; }
lensLift = Spring(1, 400, 19, drawLens);
/* marks so far and marks still to come in the open course: then everything reads as what is still needed */
let have = null; const up = v => fmt(Math.ceil(v * 2 - 1e-6) / 2);
const takes = m => { const x = m - have[0]; return x <= 0 ? 'already there' : x > have[1] ? 'out of reach' : `needs ${up(x)}`; };
function setMark(m, typing, snap) {
  const s = cur.sems[semIndex], i = gradeFor(s, m), x = pct(m, dom); mark = m;
  if (snap) lensX.set(x / 100 * barW); else lensX.go(x / 100 * barW);
  Glyph.set(i, x / 100, snap); $('rg').textContent = i < 0 ? '–' : G[i]; $('rg').style.color = COL[i] || '';
  let next = ''; for (let j = (i < 0 ? 8 : i) - 1; j >= 0; j--) { const low = s.grades[j]?.[0]; if (low != null && low > m) { next = `${fmt(low - m)} to ${G[j]}`; break; } }
  $('next').textContent = have ? takes(m) : next; if (!typing) $('marks').value = fmt(m);
  $('stage').setAttribute('aria-valuenow', fmt(m)); $('stage').setAttribute('aria-valuetext', `${fmt(m)} marks, ${i < 0 ? 'below every cutoff' : G[i]}${have ? ', ' + takes(m) : ''}`);
}
/* the part of the bar that is still open stays lit */
function reach(typing) {
  const a = have && pct(have[0], dom), b = have && pct(have[0] + have[1], dom), r = $('reach'); r.hidden = !have; if (have) { r.children[0].style.width = a + '%'; r.children[1].style.width = 100 - b + '%'; }
  if (!typing) { $('got').value = have ? fmt(have[0]) : ''; $('rest').value = have ? fmt(have[1]) : ''; }
}
function cutoffs() {
  const s = cur.sems[semIndex], at = gradeFor(s, s.avg); $('tb').previousElementSibling.querySelector('th:last-child').textContent = have ? 'Needs' : 'From avg';
  $('tb').innerHTML = G.map((g, j) => {
    const v = s.grades[j]; if (!v || (v[0] == null && v[1] == null)) return ''; const d = v[0] != null && s.avg != null ? v[0] - s.avg : null, x = have && v[0] != null ? v[0] - have[0] : null;
    const last = have ? x == null ? '–' : x <= 0 ? 'safe' : x > have[1] ? 'out of reach' : up(x) : d == null ? '–' : (d > 0 ? '+' : '') + fmt(d);
    return `<tr class="${j === at && !have ? 'at' : ''}${x > have?.[1] ? ' gone' : ''}${have ? ' need' : ''}"><td class="n" style="color:${COL[j]}">${g}</td><td class="n">${fmt(v[0])}</td><td class="n">${fmt(v[1])}</td><td class="n">${last}</td></tr>`;
  }).join('') || '<tr><td colspan="4">No cutoffs for this semester</td></tr>';
}
$('mine').addEventListener('input', () => {
  const num = e => { const n = parseFloat(e.value.replace(',', '.')); return Number.isFinite(n) && n >= 0 && n < 1000 ? n : null; }, a = num($('got')), b = num($('rest')); have = a != null && b ? [a, b] : null;
  const m = {...Plan.me.m}; if (have) m[cur.code] = have; else delete m[cur.code]; Plan.me.m = m; Plan.save(); reach(true); cutoffs(); setMark(have ? clamp(mark, a, a + b) : cur.sems[semIndex].avg ?? mark);
});
$('mine').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); }); $('mine').addEventListener('focusin', e => setTimeout(() => e.target.select?.(), 0));
function showSem(i, snap) {
  semIndex = i; const s = cur.sems[i], at = gradeFor(s, s.avg), has = s.grades.some(g => g && g[0] != null);
  $('seg').querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-selected', j === i)); thumb($('seg'), snap);
  $('dc').innerHTML = esc(cur.code) + cred(cur) + (ramesh(s) ? RAM : '');
  dom = domain(s); $('play').hidden = !has; barW = $('bands').clientWidth || 1; $('zoom').style.width = barW + 'px'; $('zoom').style.right = 'auto';
  segments(s, dom).forEach(x => [$('bands'), $('zoom')].forEach(h => { const e = h.children[x.i]; e.style.left = x.left + '%'; e.style.width = x.width + '%'; e.textContent = x.width > 5.5 ? G[x.i] : ''; }));
  Glyph.cuts(s.grades.map(g => g && g[0] != null ? pct(g[0], dom) / 100 : -1));
  $('tick').hidden = $('toavg').hidden = s.avg == null; $('tick').style.left = clamp(pct(s.avg, dom), 7, 93) + '%'; $('tick').textContent = 'avg ' + fmt(s.avg);
  reach(); if (has) setMark(have ? clamp(s.avg ?? dom[0], have[0], have[0] + have[1]) : s.avg ?? dom[0], false, snap); cutoffs();
}
/* ---- the course this semester: hours, papers, whether it fits, and the way into the student's own semester ---- */
const HOME = /(^|\.)claude|usercontent|^$/.test(location.host) ? 'https://shiven-gitt.github.io/betis-grades/' : location.origin + location.pathname;
const send = async (btn, data) => {
  if (matchMedia('(pointer:coarse)').matches && navigator.share) { try { return await navigator.share(data); } catch (e) { if (e.name === 'AbortError') return; } }
  const was = btn.textContent; try { await navigator.clipboard.writeText(data.url); btn.textContent = 'Link copied'; } catch { btn.textContent = 'Copying is off here'; } setTimeout(() => btn.isConnected && (btn.textContent = was), 1800);
};
async function season(quiet) {
  const c = cur, box = $('now'); if (!quiet) box.innerHTML = ''; await Promise.all([Plan.load(), Plan.loadTable()]); if (cur !== c || !dlg.open) return; const own = c.code.replace(/-1$/, ''), run = Plan.running, code = run && Plan.twins(own).find(k => k in run), t = code && Calendar.about(code), id = Plan.me.y && Plan.here();
  const at = id ? Plan.sem(id).rows.find(x => x.c && Plan.canon(x.c) === Plan.canon(own)) : null, no = t && id && !at ? Calendar.guard()(code) : null;
  const line = x => x.all.length > 4 ? `<div><b class="n">${x.k}</b><span>${x.all.length} ${x.name.toLowerCase()} sections</span></div>` : x.all.map(s => `<div><b class="n">${esc(s.id)}</b><span>${s.when || 'Hours not fixed'}${s.who ? `<small>${esc(s.who)}</small>` : ''}</span></div>`).join('');
  box.innerHTML = (t ? `<h3>This semester${code !== own ? `<small>as ${esc(code)}</small>` : ''}</h3><div class="hours">${t.sec.map(line).join('')}</div>${t.mid || t.comp ? `<p class="papers">${[t.mid && 'Midsem ' + t.mid, t.comp && 'Compre ' + t.comp].filter(Boolean).join('<br>')}</p>` : ''}${!id ? '' : at ? `<p class="says">In your ${id}</p>` : `<p class="says ${no ? 'bad' : 'good'}">${no ? esc(no) : 'Fits your week'}</p>`}` : run ? `<p class="papers">${Plan.loose(own) ? 'No fixed hours' : `Not on this semester${Plan.ran.has(own) ? ', but it ran last summer' : ''}`}</p>` : '')
    + `<div class="acts">${t && id && !(at && at.g != null) ? `<button id="put" class="${at ? 'pill' : 'pill solid'}">${at ? 'Remove from' : 'Add to'} ${id}</button>` : ''}<button id="share" class="pill">Share</button></div>`;
  $('share').onclick = e => send(e.currentTarget, {title: c.name, url: HOME + '#c-' + c.code.replace(/\s+/g, '-')});
  if ($('put')) $('put').onclick = () => {
    if (at) Plan.drop(own, id); else Plan.enrol(code, id);
    season(true).then(() => { anim($('now').querySelector('.says'), {opacity: 0, transform: 'translateY(10px)'}, BOUNCY); anim($('put'), {transform: 'scale(.9)'}, BOUNCY); }); const y = scrollY; render(); scrollTo(0, y); source = null;
  };
}
const dlg = $('dlg'), sheet = $('sheet'), app = $('app');
const depth = Spring(0, 300, 32, p => { Bar.kick(90); if (p < .001) { app.style.transform = app.style.transformOrigin = $('nav').style.translate = ''; return; } app.style.transformOrigin = `50% ${scrollY + innerHeight * .4}px`; app.style.transform = `scale(${1 - p * .08})`; $('nav').style.translate = `0 ${p * 170}%`; });
const cardFrame = el => { const t = app.style.transform; app.style.transform = ''; const c = el.getBoundingClientRect(); app.style.transform = t; const r = sheet.getBoundingClientRect(); return c.bottom < 0 || c.top > innerHeight ? null : {transform: `translateY(${c.top - r.top}px)`, clipPath: `inset(0px ${Math.max(0, r.right - c.right)}px ${Math.max(0, r.height - c.height)}px ${Math.max(0, c.left - r.left)}px round 26px)`}; };
const wide = () => ({transform: 'translateY(0px)', clipPath: `inset(0px 0px 0px 0px round ${innerWidth < 760 ? '36px 36px 0px 0px' : '36px'})`});
let closing = false, source = null, trail = [];
/* way: 1 when following a prerequisite inside the open sheet, -1 when going back */
function openCourse(code, el, way = 0) {
  if (!byCode[code] && !(Plan.ready && Plan.info(code))) return; const inside = way && dlg.open && !closing; if (inside && way > 0) trail.push(cur.code); if (!inside) trail = [];
  cur = courseOf(code); closing = false; const known = cur.sems.length > 0; $('need').hidden = cur.bare; $('need').innerHTML = needLine(cur); have = Plan.me.m?.[cur.code] || null; $('prev').hidden = !trail.length; $('prev').lastElementChild.textContent = byCode[trail.at(-1)]?.name || '';
  $('dn').textContent = cur.name; $('dn').className = cur.name.length > 32 ? 'long' : ''; $('star').setAttribute('aria-pressed', saved.has(code));
  $('seg').innerHTML = '<em></em>' + cur.sems.map(s => `<button role="tab">${esc(s.year.replace(/-20/, '-'))} ${TERMS[s.term] || s.term}</button>`).join('');
  $('seg').hidden = $('star').hidden = !known; $('tb').parentElement.hidden = !known; sheet.classList.toggle('bare', !known); dlg.classList.remove('closing'); sheet.getAnimations().forEach(a => a.cancel()); sheet.style.transform = '';
  if (!dlg.open) dlg.showModal(); sheet.scrollTop = 0; document.activeElement?.blur();
  if (known) showSem(Math.max(0, sem ? cur.sems.findIndex(s => s.year + '|' + s.term === sem) : 0), !inside); else { $('play').hidden = true; $('dc').innerHTML = esc(cur.code) + cred(cur) + '<i class="cr">no grades here yet</i>'; }
  season();
  Light.run(false); Figure.run(false); Glyph.show(!$('play').hidden); depth.go(1);
  try { history.replaceState(null, '', '#c-' + code.replace(/\s+/g, '-')); } catch {}
  if (calm()) return;
  if (inside) { [$('top').firstElementChild, $('need'), $('seg'), $('read')].forEach((x, i) => anim(x, {opacity: 0, transform: `translateX(${way * 56}px)`}, SNAPPY, i * 35)); [...$('tb').children].forEach((r, i) => anim(r, {opacity: 0, transform: `translateX(${way * 34}px)`}, SNAPPY, 90 + i * 24)); return; }
  const from = el && cardFrame(el); source = el || null; if (source) source.style.visibility = 'hidden';
  sheet.animate(from ? [from, wide()] : [{transform: 'translateY(100%)'}, {transform: 'none'}], {duration: SMOOTH.duration, easing: SMOOTH.easing});
  [$('top'), $('need'), $('seg'), $('read')].forEach((x, i) => anim(x, {opacity: 0, transform: 'translateY(24px)'}, BOUNCY, 80 + i * 45));
  anim($('glyph'), {opacity: 0, transform: 'scale(.55)'}, BOUNCY, 110); cascade(150);
}
function cascade(at) {
  [...$('bands').children].forEach((b, i) => anim(b, {opacity: 0, transform: 'scaleY(0)'}, BOUNCY, at + (7 - i) * 36));
  if (!calm()) $('lens').animate([{scale: '0'}, {scale: '1'}], {duration: BOUNCY.duration, easing: BOUNCY.easing, delay: at + 140, fill: 'backwards'});
  [...$('tb').children].forEach((r, i) => anim(r, {opacity: 0, transform: 'translateX(34px)'}, SNAPPY, at + 60 + i * 34));
}
function closeSheet(y = 0) {
  if (!dlg.open || closing) return; closing = true; dlg.classList.add('closing'); depth.go(0); Light.run(true); Figure.run(true);
  try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  const el = source?.isConnected ? source : $('body').querySelector(`.row[data-code="${CSS.escape(cur.code)}"],.my[data-c="${CSS.escape(cur.code)}"]`);
  const finish = () => {
    if (!closing) return; closing = false; Glyph.show(false); dlg.close(); fresh(); dlg.classList.remove('closing'); sheet.getAnimations().forEach(a => a.cancel()); sheet.style.transform = '';
    if (source) source.style.visibility = ''; source = null; if (el) { el.style.visibility = ''; anim(el, {opacity: 1, transform: 'scale(1.04)'}, BOUNCY); }
  };
  if (calm()) return finish();
  const to = !y && sheet.scrollTop < 40 && el && cardFrame(el);
  sheet.animate(to ? [wide(), to] : [{transform: `translateY(${y}px)`}, {transform: 'translateY(105%)'}], {duration: to ? 330 : 250, easing: to ? 'cubic-bezier(.3,.85,.25,1)' : 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards'}).onfinish = finish;
  setTimeout(finish, 450);
}
$('close').addEventListener('click', () => closeSheet());
$('need').addEventListener('click', e => { const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); openCourse(a.dataset.c, null, 1); });
$('prev').addEventListener('click', () => { const c = trail.pop(); if (c) openCourse(c, null, -1); });
dlg.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); }); dlg.addEventListener('click', e => e.target === dlg && closeSheet());
$('seg').addEventListener('click', e => { const i = [...$('seg').querySelectorAll('button')].indexOf(e.target); if (i < 0 || i === semIndex) return; showSem(i); Glyph.show(!$('play').hidden); if (!calm()) [...$('tb').children].forEach((r, j) => anim(r, {opacity: 0, transform: 'translateX(34px)'}, SNAPPY, j * 30)); });
$('star').addEventListener('click', () => { const c = cur.code, on = !saved.has(c); on ? saved.add(c) : saved.delete(c); $('star').setAttribute('aria-pressed', on); store.set('prism-saved', [...saved]); anim($('star'), {transform: 'scale(1.5) rotate(72deg)'}, BOUNCY); const y = scrollY; render(); scrollTo(0, y); source = null; });
const scrub = e => { const r = $('bands').getBoundingClientRect(); setMark(Math.round(dom[0] + clamp((e.clientX - r.left) / r.width, 0, 1) * (dom[1] - dom[0]))); };
let scrubbing = null;
$('stage').addEventListener('pointerdown', e => { $('stage').setPointerCapture(e.pointerId); lensLift.go(1.2); const r = $('bands').getBoundingClientRect(); scrubbing = {off: 0}; if (e.clientY < r.top - 24) scrubbing.off = r.left + lensX.x - e.clientX; else scrub(e); });
$('stage').addEventListener('pointermove', e => scrubbing && scrub({clientX: e.clientX + scrubbing.off}));
['pointerup', 'pointercancel'].forEach(t => $('stage').addEventListener(t, () => { scrubbing = null; lensLift.go(1); }));
$('stage').addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1}[e.key]; if (d) { e.preventDefault(); setMark(clamp(Math.round(mark) + d, ...dom)); } });
$('marks').addEventListener('input', e => e.target.value !== '' && setMark(+e.target.value, true));
$('toavg').addEventListener('click', () => setMark(cur.sems[semIndex].avg ?? dom[0]));
/* pull a sheet down to close it */
function pullable(sheet, close, busy = () => false) {
  let held = null; const grab = sheet.querySelector('.grab'), settle = Spring(0, 420, 34, y => sheet.style.transform = y ? `translateY(${y}px)` : '');
  const grabAt = (x, y, t) => { if (busy() || t.closest('#stage,input,.seg,.hold')) return; held = {x, y, dy: 0, on: false, ok: sheet.scrollTop <= 0 || !!t.closest('.grab'), ly: y, lt: performance.now(), v: 0}; };
  const dragTo = (x, y, e) => {
    if (!held?.ok) return; const dy = y - held.y; if (!held.on && dy > 8 && dy > Math.abs(x - held.x)) held.on = true; if (!held.on) return;
    e.cancelable && e.preventDefault(); const now = performance.now(); held.v = (y - held.ly) / Math.max(1, now - held.lt); held.ly = y; held.lt = now;
    held.dy = dy > 0 ? dy : dy * .12; settle.set(held.dy); depth.set(clamp(1 - held.dy / sheet.offsetHeight, 0, 1));
  };
  const letGo = () => { const h = held; held = null; if (!h?.on) return; if (h.dy > 140 || h.v > .6) close(h.dy); else { settle.v = h.v * 1000; settle.go(0); depth.go(1); } };
  sheet.addEventListener('touchstart', e => grabAt(e.touches[0].clientX, e.touches[0].clientY, e.target), {passive: true});
  sheet.addEventListener('touchmove', e => dragTo(e.touches[0].clientX, e.touches[0].clientY, e), {passive: false});
  sheet.addEventListener('touchend', letGo); sheet.addEventListener('touchcancel', letGo);
  grab.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { grabAt(e.clientX, e.clientY, e.target); grab.setPointerCapture(e.pointerId); } });
  grab.addEventListener('pointermove', e => e.pointerType === 'mouse' && dragTo(e.clientX, e.clientY, e)); grab.addEventListener('pointerup', e => e.pointerType === 'mouse' && letGo());
}
pullable(sheet, closeSheet, () => closing);
/* a sheet for anything else: it springs up, pulls down to close, and calls gone() as it leaves */
function Sheet(id, title, gone = () => {}) {
  const box = document.createElement('dialog'); box.id = id; box.setAttribute('aria-labelledby', id + '-t'); box.innerHTML = `<div class="sheet"><div class="grab"><i></i></div><div class="mvh"><h2 id="${id}-t">${title}</h2><button class="ic glass" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div class="inside"></div></div>`; $('mv').after(box);
  const own = box.firstElementChild, inside = own.lastElementChild; let going = false;
  const clear = () => { going = false; box.classList.remove('closing'); own.getAnimations().forEach(a => a.cancel()); own.style.transform = ''; };
  function open() {
    const shut = !box.open; if (!shut && !going) return; clear(); Light.run(false); Figure.run(false); depth.go(1); if (!shut) return;
    box.showModal(); document.activeElement?.blur(); own.scrollTop = 0; if (!calm()) own.animate([{transform: 'translateY(100%)'}, {transform: 'none'}], {duration: SMOOTH.duration, easing: SMOOTH.easing});
  }
  function close(y = 0) {
    if (!box.open || going) return; going = true; box.classList.add('closing'); depth.go(0); Light.run(true); Figure.run(true); gone();
    const end = () => { if (!going) return; clear(); box.close(); fresh(); }; if (calm()) return end();
    own.animate([{transform: `translateY(${y}px)`}, {transform: 'translateY(105%)'}], {duration: 250, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards'}).onfinish = end; setTimeout(end, 400);
  }
  box.querySelector('.mvh button').addEventListener('click', () => close()); box.addEventListener('cancel', e => { e.preventDefault(); close(); }); box.addEventListener('click', e => e.target === box && close()); pullable(own, close, () => going);
  return {box, sheet: own, inside, title: box.querySelector('h2'), open, close};
}

/* ---- theme ripples out of its button ---- */
const theme = store.get('prism-theme', null); if (theme) document.documentElement.dataset.theme = theme;
$('theme').addEventListener('click', () => {
  const b = $('theme').getBoundingClientRect(), next = isDark() ? 'light' : 'dark', flip = () => { document.documentElement.dataset.theme = next; betiArt(); Light.kick(); Bar.now(); };
  store.set('prism-theme', next); if (!document.startViewTransition || calm()) return flip();
  const at = `at ${b.left + 22}px ${b.top + 22}px`;
  document.startViewTransition(() => { flip(); return new Promise(r => setTimeout(r, 60)); }).ready.then(() => document.documentElement.animate({clipPath: [`circle(0px ${at})`, `circle(${Math.hypot(innerWidth, innerHeight)}px ${at})`]}, {duration: 650, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)'})).catch(() => {});
});
document.head.insertAdjacentHTML('beforeend', '<style>::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}</style>');
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; placed = false; placePill(); thumb($('sort'), true); slideWords(); if (dlg.open && cur.sems.length) showSem(semIndex, true); });

/* a link can open one course, or carry the details of another device */
async function follow() {
  const h = location.hash.match(/^#(c|d)[-=](.+)$/); if (!h) return; if (h[1] === 'd') { try { history.replaceState(null, '', location.pathname + location.search); } catch {} return Pass.receive(h[2]); }
  const own = courses.find(c => c.code.replace(/\s+/g, '-') === h[2])?.code, code = own || h[2].replace('-', ' '); if (!own) await Plan.load(); if (!(dlg.open && cur?.code === code)) openCourse(code);
}
addEventListener('hashchange', follow);
/* keep the view across a republish */
window.claude?.hot?.snapshot?.(() => ({tab, pane, dept, sem, q: $('q').value, open: dlg.open ? cur.code : null}));
async function start(kept) {
  kept = kept || {};
  try { const r = await fetch('data.json' + (window.REL ? REL.data : '')); if (!r.ok) throw 0; load(await r.json()); }
  catch { $('wait').textContent = 'Courses did not load. Close and reopen the page.'; return; }
  if (kept.tab) { ({tab, pane = 0, dept = null, sem = ''} = kept); $('q').value = kept.q || ''; setSem(sem); }
  else if (!picks.length && store.get('prism-skip', false)) tab = 'all';
  placePill(); render();
  if (kept.tab) Intro.cut();
  else await Intro.play(at => [$('head'), $('title'), $('tools'), ...[...$('body').children].slice(0, 4)].filter(x => !x.hidden).map((x, i) => x === $('title') ? anim(x, {opacity: 0, transform: 'translateY(14px)'}, SNAPPY, at + 300) /* once the logo has flown past */ : anim(x, {opacity: 0, transform: 'translateY(46px)'}, BOUNCY, at + i * 65)).concat(anim($('nav'), {opacity: 0, transform: 'translateY(130px)'}, BOUNCY, at + 160)));
  if (kept.open) openCourse(kept.open); else follow();
  setTimeout(() => { Glyph.warm(); setTimeout(() => { Figure.warm(); Plan.load(); }, 1500); }, 1200);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
