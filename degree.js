/* What the degree still asks for: humanities, discipline and open electives, a minor, and the finance offshoot.
   All of it is worked out from the courses in the CGPA's semesters; the rules are in plan.js (degree, minor, offshoot). */
const Degree = (() => {
  const {credits} = Semester, SHORT = {h: 'HUEL', d: 'DEL', d1: 'DEL', d2: 'DEL', o: 'OPEL'};
  let D, open = null;
  const place = id => Plan.isSummer(id) ? `summer after ${Plan.yearOf(id)}-2` : id, tint = g => g == null ? 'var(--ink)' : TINTS[g], avgOf = c => { const s = Plan.real(c)?.sems[0]; return s ? gradeFor(s, s.avg) : -1; };

  /* ---- one requirement: a segment per course, in the colour of its grade; the ones still ahead are only outlined ---- */
  const cells = (list, all, ask = 0) => `<span class="cells">${list.map(c => `<i class="${c.st}" style="--c:${tint(Plan.letter(c) ? c.g : null)}"></i>`).join('')}${'<i class="ask"></i>'.repeat(ask)}${'<i></i>'.repeat(Math.max(0, all - list.length - ask))}</span>`;
  const head = (k, name, small, big, of, bar = '') => `<button class="rq" data-k="${k}" aria-expanded="${open === k}"><span><small>${small}</small><b>${esc(name)}</b></span><span class="v n"><b>${big}</b><small>${of}</small></span>${bar}</button>`;
  const got = (c, how = 'has') => `<button class="got" data-${how}="${esc(c.k)}"><span><small>${esc(c.c)}<i class="cr">${place(c.id)}</i></small><b>${esc(Plan.info(c.c)?.name || c.c)}</b></span><b class="gr n" style="color:${c.g == null ? '' : tint(c.g)}">${c.g == null ? '–' : MARKS[c.g]}</b></button>`;
  /* a course nobody has put in a semester yet: when it runs, and how it is graded */
  const runs = codes => { const r = Plan.running, a = codes.flatMap(Plan.twins); return r && a.some(c => c in r) ? 'runs this semester' : a.some(c => Plan.ran.has(c)) ? 'ran last summer' : ''; };
  const free = (codes, more = '') => { const c = codes[0], a = codes.map(avgOf).find(x => x >= 0) ?? -1, when = runs(codes); return `<button class="got free" data-take="${esc(codes.join('|'))}" aria-haspopup="listbox"><span><small>${esc(c)}${when ? `<i class="cr">${when}</i>` : ''}</small><b>${esc(Plan.info(c)?.name || c)}</b></span>${more || (a < 0 ? '' : `<em style="color:${COL[a]}">${G[a]}<small>avg</small></em>`)}</button>`; };

  function box(x) {
    /* electives of finished semesters that nobody has named yet come first */
    const ask = x.holes.filter(h => h.i < D.at), from = [...new Set(ask.map(h => h.id))], all = x.all, credit = ask.length ? `<i class="cr ask">${ask.length} to name from ${from.length < 3 ? from.join(' and ') : from[0] + ' on'}</i>` : `<i class="cr">${x.earned >= x.need[1] ? credits(x.earned) : `${x.earned} of ${x.need[1]} credits`}</i>`;
    const body = open !== x.k ? '' : `<div class="in">${x.list.map(c => got(c)).join('')}${x.holes.map(h => `<div class="got hole"><span><small>${h.id ? place(h.id) : credits(3)}</small><b>${h.id && h.i < D.at ? 'Not named yet' : 'Not chosen yet'}</b></span><button ${h.id ? `data-fill="${h.id}" data-row="${h.row}" data-kind="${x.k}"` : `data-new="${x.k}" aria-haspopup="listbox"`}>Choose</button></div>`).join('')}${x.left && Plan.running ? `<button class="pill wide" data-fit="${x.k}">See what fits ${Plan.here()}</button>` : ''}</div>`;
    return `<div class="rqs" data-key="${x.k}">${head(x.k, x.name, SHORT[x.k] + credit, x.done, 'of ' + all, cells(x.list, all, ask.length))}${body}</div>`;
  }
  function minor() {
    const m = D.minor; if (!m) return `<div class="rqs" data-key="m"><div class="rq bare"><span><b>Minor</b></span><button class="pill" id="setminor" aria-haspopup="listbox">Choose</button></div></div>`;
    const row = x => x.hit ? got(x.hit, 'go') : free(x.codes), part = (title, a) => a.length ? `<h4>${title}</h4>${a.map(row).join('')}` : '', by = a => [...a].sort((x, y) => !!y.hit - !!x.hit || runs(y.codes).length - runs(x.codes).length || (avgOf(x.codes[0]) + 10) % 11 - (avgOf(y.codes[0]) + 10) % 11);
    const more = Math.max(0, m.left - m.must.filter(x => !x.hit).length), credit = `${m.got.reduce((n, x) => n + (x.hit.st === 'done' ? x.hit.u : 0), 0)} of ${m.need[1]} credits`;
    const body = open !== 'm' ? '' : `<div class="in">${part('Core', m.must)}${m.pools.map(p => part(`${p.title ? p.title + ' electives' : 'Electives'}${p.least ? `, at least ${p.least}` : more ? `, ${more} more` : ''}`, by(p.list))).join('')}<button class="pill wide" id="setminor" aria-haspopup="listbox">Change minor</button></div>`;
    return `<div class="rqs" data-key="m">${head('m', 'Minor in ' + m.name, credit + (m.gpa != null ? `<i class="cr">GPA ${m.gpa.toFixed(2)}${m.gpa < 4.5 ? ', needs 4.50' : ''}</i>` : ''), m.done, 'of ' + m.all, cells(m.got.map(x => x.hit), m.all))}${body}</div>`;
  }
  const extra = () => { const n = D.extra.list.length; return !n ? '' : `<div class="rqs" data-key="x">${head('x', 'Extra', n > 4 ? "more than 4 needs AUGSD's approval" : 'up to 4 are allowed', n, n === 1 ? 'course' : 'courses')}${open === 'x' ? `<div class="in">${D.extra.list.map(c => got(c)).join('')}</div>` : ''}</div>`; };
  function offshoot() {
    const o = D.off; if (!(o.any || Plan.me.minor === 'Finance' || Plan.me.b.includes('ECON'))) return '';
    return `<section class="shoot" data-key="off"><h2>Finance offshoot</h2><div id="fig"><b class="n">${o.sum || '–'}</b></div><p id="outof">out of 60</p><div class="panel">${o.list.map(x => {
      if (!x.t) return free([x.c], '<span class="v n"><b>–</b></span>'); const v = x.p == null ? ['–', x.t.st === 'done' ? 'add its grade' : place(x.t.id)] : [x.p, Plan.letter(x.t) || x.t.g === Plan.NC ? MARKS[x.t.g] : 'for now'];
      return `<button class="got" data-go="${esc(x.t.k)}"><span><small>${esc(x.t.c)}<i class="cr">${place(x.t.id)}</i></small><b>${esc(Plan.info(x.t.c)?.name || x.t.c)}</b></span><span class="v n"><b style="color:${x.p == null || !Plan.letter(x.t) ? '' : tint(x.t.g)}">${v[0]}</b><small>${v[1]}</small></span></button>`; }).join('')}</div>${o.list.some(x => x.p === 5 && !Plan.letter(x.t)) ? '<p class="quiet mid">A course you are taking counts as 5 until its grade is out.</p>' : ''}</section>`;
  }

  function draw(snap) {
    const root = $('deg'), b = Plan.me.b; D = Plan.degree(); if (!root) return; const done = D.boxes.reduce((n, x) => n + x.done, 0), all = D.boxes.reduce((n, x) => n + x.all, 0), off = offshoot();
    root.innerHTML = `<section><h2 data-key="who">${b.map(d => esc(NAMES[d] || d)).join(' + ')}<small>${D.known ? `${done} of ${all} electives done` : `The electives of the ${Plan.me.y} batch are not out yet`}</small></h2><div class="panel">${D.boxes.map(box).join('')}${extra()}${minor()}</div></section>${off}`;
    root.classList.toggle('two', !!off); if (off) { Figure.put($('fig')); const n = D.off.list.filter(x => x.p != null).length; Figure.set(D.off.sum ? String(D.off.sum) : null, snap, n ? D.off.sum / n : null); }
  }
  /* what is below slides to where the change puts it */
  function change(act, fresh_) {
    const at = () => new Map([...$('deg').querySelectorAll('[data-key]')].map(e => [e.dataset.key, e])), was = new Map([...at()].map(([k, e]) => [k, e.getBoundingClientRect().top])); act(); draw(); if (calm()) return;
    for (const [k, e] of at()) { const y = (was.get(k) ?? e.getBoundingClientRect().top) - e.getBoundingClientRect().top; if (Math.abs(y) > .5) anim(e, {opacity: 1, transform: `translateY(${clamp(y, -innerHeight, innerHeight)}px)`}, SMOOTH); }
    if (fresh_) $('deg').querySelectorAll('.in>*').forEach((e, i) => i < 14 && anim(e, {opacity: 0, transform: 'translateY(-16px)'}, SNAPPY, i * 20));
  }
  /* put a course into a term from here; its grade is set in the CGPA */
  function take(codes, id) { const run = Plan.running, c = (id === Plan.here() && run && codes.flatMap(Plan.twins).find(c => c in run)) || codes[0]; change(() => { Semester.make(id); const s = Plan.sem(id); s.rows.push({c, u: Plan.units(c), g: null}); Plan.put(s); }); }
  function options(btn, k) {
    const c = D.all.get(k), box_ = D.boxes.find(x => x.list.some(y => y.k === k)), as = Plan.me.as?.[k], elective = box_ || D.extra.list.some(x => x.k === k);
    const items = [{k: 'go', text: 'Open in ' + place(c.id)}, ...(elective ? [...D.boxes.filter(x => x !== box_).map(x => ({k: x.k, text: `Count as ${x.name === 'Humanities' || x.name === 'Open' ? x.name.toLowerCase() : x.name} elective`})), ...(box_ ? [{k: 'x', text: 'Count as extra'}] : []), ...(as ? [{k: '', text: 'Sort it for me'}] : [])] : [])];
    if (items.length < 2) return Semester.open(c.row, c.id);
    Pop.open(btn, items, v => { if (v === 'go') return Semester.open(c.row, c.id); change(() => { Plan.me.as = {...Plan.me.as}; if (v) Plan.me.as[k] = v; else delete Plan.me.as[k]; Plan.save(); }); });
  }
  const events = {
    click(e) {
      const q = s => e.target.closest(s), fill = q('[data-fill]'), add = q('[data-new]'), has = q('[data-has]'), to = q('[data-go]'), free_ = q('[data-take]'), set = q('#setminor'), h = q('.rq[data-k]');
      if (q('[data-fit]')) return browse(q('[data-fit]').dataset.fit); if (fill) return Semester.name(+fill.dataset.row, fill.dataset.fill, fill.dataset.kind);
      if (add) return Pop.open(add, Semester.terms({}), id => { Semester.make(id); Semester.add(id, add.dataset.new); }, Plan.now());
      if (has) return options(has, has.dataset.has); if (to) { const c = D.all.get(to.dataset.go); return Semester.open(c.row, c.id); }
      if (free_) { const codes = free_.dataset.take.split('|'); return Pop.open(free_, Semester.terms({c: codes[0]}), id => take(codes, id), Plan.now()); }
      if (set) return Pop.open(set, [...(Plan.me.minor ? [{k: '', text: 'No minor'}] : []), ...Plan.minors.filter(m => !(m === 'Computing and Intelligence' && Plan.me.b.includes('CS'))).map(m => ({k: m, text: m, on: m === Plan.me.minor}))], m => change(() => { Plan.me.minor = m || null; Plan.save(); open = m ? 'm' : null; }, true));
      if (h) { const k = h.dataset.k; change(() => open = open === k ? null : k, true); const b = $('deg').querySelector(`.rq[data-k="${k}"]`); b?.focus({preventScroll: true}); }
    }
  };
  function enter(dx) {
    if (!$('deg')) return $('who') && Semester.enter(dx); [...$('deg').querySelectorAll('h2,.rqs,#fig,#outof,.shoot .got')].slice(0, 16).forEach((e, i) => anim(e, {opacity: 0, transform: `translate(${dx}px,${dx ? 0 : 46}px)`}, BOUNCY, i * 34));
    if (!calm()) $('deg').querySelectorAll('.cells i').forEach((x, i) => anim(x, {opacity: 0, transform: 'scaleX(0)'}, SNAPPY, 160 + i * 26));
  }
  return {
    title: 'Degree', enter,
    show(body) {
      const root = document.createElement('div'); root.id = 'deg'; body.append(root); for (const k in events) root.addEventListener(k, events[k]);
      const go_ = () => { if (!root.isConnected) return; if (Plan.me.y && Plan.me.b.length) return draw(true); root.remove(); Semester.ask(body); };
      Plan.loadTable().then(() => root.isConnected && Plan.ready && D && draw(true)); if (Plan.ready) return go_(); Plan.load().then(() => { if (!Plan.ready) { root.innerHTML = '<p class="none">The rules did not load. Reopen the page.</p>'; return; } go_(); enter(0); });
    }
  };
})();
