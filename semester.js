/* The CGPA, one semester at a time. The line on top is every semester's SGPA; below it are the courses of the one that is picked. */
const Semester = (() => {
  let T, cur = null, open = -1, slot = -1, kind = null, found = [], asking = false, room, soon;
  const two = v => v.toFixed(2), credits = u => `${u} credit${u === 1 ? '' : 's'}`, idx = id => Plan.ids().indexOf(id), at = id => T.list[idx(id)];
  const inTerm = id => Plan.isSummer(id) ? `in the ${Plan.yearOf(id)}-2 summer` : 'in ' + id, title = id => id === 'PS' ? 'Summer after 2-2' : Plan.long(id);
  const SUN = '<svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.300"/><path d="M12 2.800v2M12 19.200v2M2.800 12h2M19.200 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M5.500 18.500l1.400-1.400M17.100 6.900l1.400-1.400"/></svg>', tag = id => !Plan.isSummer(id) ? id : id === 'PS' && Plan.school() ? 'PS' : SUN;
  const last = c => Plan.real(c)?.sems[0], degree = b => b.map(d => esc(NAMES[d] || d)).join(' + ');

  /* ---- the line: height is the SGPA, dashes are semesters without one ---- */
  const TOP = 25, LOW = 82; let watch, pts = [], lens, wait = 0, dom = [6, 10];
  const ask = () => wait ||= requestAnimationFrame(() => { wait = 0; trace(); });
  const yOf = v => TOP + (dom[1] - clamp(v, dom[0], dom[1])) / (dom[1] - dom[0]) * (LOW - TOP);
  function strip() {
    const host = $('path'), ids = T.list.map(s => s.id);
    host.innerHTML = `<em></em><svg aria-hidden="true"><defs><linearGradient id="pg" gradientUnits="userSpaceOnUse" x1="0" x2="0">${G.slice(0, 7).map((_, i) => `<stop offset="${i / 6}" style="stop-color:${COL[i]}"/>`).join('')}</linearGradient></defs><path class="soft"/><path class="line" stroke="url(#pg)"/>${ids.map(() => '<circle r="4.5"/><text text-anchor="middle"/>').join('')}</svg>${ids.map(id => `<button role="tab" data-id="${id}" aria-label="${Plan.long(id)}">${tag(id)}</button>`).join('')}`; host.classList.toggle('many', ids.length > 12);
    pts = ids.map(() => Spring((TOP + LOW) / 2, 210, 17, ask)); lens = Spring(0, 430, 30, x => { const e = $('path')?.firstElementChild; if (e) e.style.transform = `translateX(${x}px)`; });
    place(true); aimAll(true);
    /* a scrollbar can appear after this is laid out and make it narrower */
    watch?.disconnect(); watch = new ResizeObserver(() => { if (host.isConnected) { place(true); ask(); } }); watch.observe(host);
  }
  const col = () => $('path').clientWidth / pts.length;
  function place(snap) { const w = col(), e = $('path').firstElementChild; e.style.width = w + 'px'; lens[snap ? 'set' : 'go'](idx(cur) * w); [...$('path').querySelectorAll('button')].forEach(b => b.setAttribute('aria-selected', b.dataset.id === cur)); }
  function aimAll(snap) {
    const known = T.list.filter(s => s.mean != null).map(s => s.mean), base = T.last?.at ?? 8, need = T.goal ? clamp(T.goal.need, 0, 10) : null, from = T.last ? idx(T.last.id) : -1;
    const all = [...known, ...(need != null && T.last ? [need] : []), ...(known.length ? [] : [base])], hi = Math.min(10, Math.max(...all) + .3), lo = Math.min(Math.min(...all) - .3, hi - 1.8); dom = [Math.max(0, lo), hi];
    T.list.forEach((s, i) => pts[i][snap ? 'set' : 'go'](yOf(s.mean ?? (i > from && need != null && T.last ? need : base)))); const g = $('pg'); g.setAttribute('y1', yOf(10)); g.setAttribute('y2', TOP + (dom[1] - 4) / (dom[1] - dom[0]) * (LOW - TOP));
  }
  function trace() {
    const host = $('path'); if (!host) return; const w = col(), X = i => (i + .5) * w, seg = i => { const m = w / 2, a = pts[i].x, b = pts[i + 1].x; return `M${X(i).toFixed(1)} ${a.toFixed(1)}C${(X(i) + m).toFixed(1)} ${a.toFixed(1)} ${(X(i + 1) - m).toFixed(1)} ${b.toFixed(1)} ${X(i + 1).toFixed(1)} ${b.toFixed(1)}`; };
    const know = i => T.list[i].mean != null, two_ = [[], []]; for (let i = 0; i < pts.length - 1; i++) two_[know(i) && know(i + 1) ? 1 : 0].push(seg(i));
    host.querySelector('.soft').setAttribute('d', two_[0].join('')); host.querySelector('.line').setAttribute('d', two_[1].join(''));
    const c = host.querySelectorAll('circle'), t = host.querySelectorAll('text');
    T.list.forEach((s, i) => { const y = pts[i].x; c[i].setAttribute('cx', X(i)); c[i].setAttribute('cy', y); c[i].style.fill = know(i) ? COL[clamp(Math.round(10 - s.mean), 0, 7)] : ''; t[i].setAttribute('x', X(i)); t[i].setAttribute('y', y - 11); t[i].textContent = know(i) ? two(s.mean) : ''; });
  }

  /* ---- totals ---- */
  function sums(snap) {
    T = Plan.tally(); const s = at(cur), upto = T.list.slice(0, idx(cur) + 1).filter(x => x.known).at(-1), before = T.list.slice(0, idx(upto?.id)).filter(x => x.known).at(-1), d = upto && before ? upto.at - before.at : 0;
    Figure.set(s.at, snap); $('fig').firstElementChild.textContent = s.at == null ? '–' : two(s.at);
    $('mysum').textContent = upto ? `after ${!Plan.isSummer(upto.id) ? upto.id : Plan.long(upto.id)[0] === 'P' ? 'Practice School I' : `the ${Plan.yearOf(upto.id)}-2 summer`}${Math.abs(d) >= .005 ? `, ${d > 0 ? 'up' : 'down'} ${two(Math.abs(d))}` : ''}` : '';
    $('hint').hidden = !!T.last;
    for (const k of ['sg', 'cg', 'cu']) { const e = $('one').querySelector(`[data-k=${k}]`); if (e && e !== document.activeElement) { const v = k === 'sg' ? s.mean : k === 'cg' ? (s.known ? s.at : null) : s.cu ?? (s.plan || 20 * (idx(cur) + 1)); e.value = v == null ? '' : k === 'cu' ? v : two(v); } }
    $('one').querySelector('.over').hidden = s.cg == null; const all = s.rows.reduce((n, x) => n + x.u, 0); const sun = Plan.isSummer(cur), most = sun ? 10 : 25;
    /* 25 credits in a semester, ten in a summer: Academic Regulations 1.01 and 1.02 */
    $('load').textContent = [sun && Plan.long(cur)[0] === 'S' ? `after ${Plan.yearOf(cur)}-2` : '', all ? credits(all) : '', all > most && Plan.me.y < 2026 ? `the limit is ${most}` : ''].filter(Boolean).join(', ');
    goal(); if (pts.length) aimAll(snap); ask();
  }
  function goal() {
    const g = T.goal, me = Plan.me; $('setgoal').hidden = me.goal != null || !T.last; $('mygoal').hidden = me.goal == null; if (me.goal == null) return;
    const e = $('mygoal').querySelector('input'); if (e !== document.activeElement) e.value = two(me.goal);
    const from = T.last ? idx(T.last.id) + 1 : 0, sel = $('mygoal').querySelector('select'), html = T.list.slice(from).filter(s => !Plan.isSummer(s.id)).map(s => `<option>${s.id}</option>`).join(''); if (sel.dataset.h !== html) { sel.dataset.h = html; sel.innerHTML = html; } if (g) sel.value = g.by;
    $('need').innerHTML = !g ? '' : g.need > 10 ? `is out of reach. The most is <b>${two(Math.floor(g.most * 100) / 100)}</b>.` : g.need <= 2 ? 'is safe whatever you get.' : `takes <b>${two(Math.ceil(g.need * 100 - 1e-6) / 100)}</b> ${g.sems > 1 ? 'a semester' : 'in it'}.`;
  }

  /* ---- a course: its name and grade; tapped, it opens the eight grades ---- */
  const row = (x, i) => `<div class="my${x.k ? ' free' : ''}" data-i="${i}"${x.c ? ` data-c="${esc(Plan.real(x.c)?.code || x.c)}"` : ''}><button class="nm" aria-expanded="false"><span><small>${x.c && !x.c.includes('|') ? esc(x.c) : 'Your choice'}<i class="cr">${credits(x.u)}</i></small><b>${esc(Plan.name(x))}</b></span><b class="gr n"></b></button></div>`;
  const rowAt = i => $('mylist').children[i];
  function cue(x) {
    if (x.k) return ['Choose the course', 'pick']; if (x.c.includes('|')) return ['', 'either'];
    const s = last(x.c), was = x.prev?.x.g; if (x.g === Plan.NC) return [x.next ? `Not cleared. Repeating ${inTerm(x.next)}` : 'Not cleared, not in the CGPA'];
    if (x.again) return [`Repeated ${inTerm(x.again)}, and that grade counts`]; if (x.next) return [`Repeating ${inTerm(x.next)}. The new grade will replace this one`];
    if (x.prev && x.g == null) return [was == null ? `Repeat from ${tagText(x.prev.id)}` : `You got ${/^[AE]/.test(MARKS[was]) || was === Plan.NC ? 'an' : 'a'} ${MARKS[was]} ${inTerm(x.prev.id)}${was === Plan.NC ? '' : '. The new grade replaces it'}`]; if (!s) return [Plan.PLAIN.has(x.c) ? 'Graded Good or Poor, so not in the CGPA' : ''];
    if (Plan.PLAIN.has(x.c) && x.g == null) return ['Graded Good or Poor, so not in the CGPA'];
    if (x.g != null) { const cut = s.grades[x.g]?.[0]; return [cut != null ? `${G[x.g]} took ${fmt(cut)} marks` : `No ${G[x.g]} last time`, 'sheet']; }
    const a = gradeFor(s, s.avg); return [a < 0 ? 'Grades last time' : `Average was a${G[a][0] === 'A' || G[a] === 'E' ? 'n' : ''} ${G[a]}`, 'sheet'];
  }
  const tagText = id => Plan.isSummer(id) ? `the ${Plan.yearOf(id)}-2 summer` : id;
  /* a course can be taken again once it is behind you, except practice school, thesis and projects: Academic Regulations 3.25 */
  const repeatable = x => x.c && !x.c.includes('|') && Plan.once(x.c) && !x.next && !x.again && (x.g != null || idx(cur) < idx(Plan.now()));
  function paint(i, moved) {
    const el = rowAt(i), s = at(cur), x = s.rows[i], b = el.querySelector('.gr'), plain = Plan.PLAIN.has(x.c) && x.g == null;
    b.textContent = x.g != null ? MARKS[x.g] : plain ? '' : '–'; b.style.color = x.g != null ? TINTS[x.g] : ''; el.classList.toggle('off', !!x.again || plain); el.querySelector('.nm').setAttribute('aria-label', `${Plan.name(x)}, ${x.g != null ? 'grade ' + MARKS[x.g] : 'no grade yet'}`);
    if (moved) anim(b, {transform: 'scale(1.4)'}, BOUNCY); if (i !== open) return;
    const pad = el.querySelector('.pad'); if (pad) { pad.dataset.now = x.g ?? ''; thumbTo(pad, x.g); pad.setAttribute('aria-valuenow', x.g == null ? 0 : 9 - x.g); pad.setAttribute('aria-valuetext', x.g == null ? 'none' : MARKS[x.g]); }
    const f = el.querySelector('.foot'); if (!f) return; const [text, go] = cue(x);
    f.innerHTML = (go === 'either' ? `<span class="cue">${x.c.split('|').map(c => `<button data-c="${esc(c)}">${esc(Plan.info(c)?.name.replace(/^Principles of /, '') || c)}</button>`).join('')}</span>` : text ? go ? `<button class="cue" data-go="${go}">${esc(text)}</button>` : `<span class="cue">${esc(text)}</span>` : '<span class="cue"></span>') + `<button class="mv" aria-haspopup="listbox">Move</button>${repeatable(x) ? '<button class="mv rp" aria-haspopup="listbox">Repeat</button>' : ''}<button class="rm">Remove</button>`;
  }
  const thumbTo = (pad, g) => { const e = pad.querySelector('em'); e.style.opacity = g == null ? 0 : 1; if (g == null) return; e.style.transform = `translateX(calc(${g} * (100% - 6px)))`; e.style.background = TINTS[g]; [...pad.querySelectorAll('i')].forEach((x, k) => x.classList.toggle('on', k === g)); };
  function pad(x) {
    const s = x.c ? last(x.c.split('|')[0]) : null, a = s ? gradeFor(s, s.avg) : -1;
    return `<div class="pad hold" role="slider" tabindex="0" aria-label="Grade in ${esc(Plan.name(x))}" aria-valuemin="0" aria-valuemax="9"><em></em>${MARKS.map((g, i) => `<i style="--c:${TINTS[i]}"${i === a ? ' class="avg"' : ''}>${g}</i>`).join('')}</div>`;
  }
  /* rows below slide to where the change puts them */
  function flow(change) {
    const all = [...$('mylist').children, $('myaddbox'), $('sumbtn'), $('whoami')].filter(Boolean), was = new Map(all.map(e => [e, e.getBoundingClientRect().top])); change(); if (calm()) return;
    for (const e of [...$('mylist').children, $('myaddbox'), $('sumbtn'), $('whoami')].filter(Boolean)) { const y = was.has(e) ? was.get(e) - e.getBoundingClientRect().top : 0; if (Math.abs(y) > .5) anim(e, {opacity: 1, transform: `translateY(${y}px)`}, SMOOTH); }
  }
  function unfold(i, quiet) {
    clearTimeout(soon); if (i === open && !quiet) i = -1;
    flow(() => {
      const o = open >= 0 && rowAt(open); if (o) { o.classList.remove('open'); o.querySelector('.nm').setAttribute('aria-expanded', false); o.querySelectorAll('.pad,.foot').forEach(e => e.remove()); } open = i;
      if (i < 0) return; const el = rowAt(i); el.classList.add('open'); el.querySelector('.nm').setAttribute('aria-expanded', true); el.insertAdjacentHTML('beforeend', pad(at(cur).rows[i]) + '<div class="foot"></div>'); paint(i);
    });
    if (i < 0 || calm()) return; const el = rowAt(i); el.querySelectorAll('.pad i').forEach((e, k) => anim(e, {opacity: 0, transform: 'translateY(-12px)'}, SNAPPY, k * 16)); anim(el.querySelector('.foot'), {opacity: 0, transform: 'translateY(-8px)'}, SMOOTH, 70);
  }
  const blank = x => x.g == null && Plan.counts(x);
  /* the next course without a grade opens by itself, and after the last one the next finished semester does */
  function onward(i) {
    clearTimeout(soon); soon = setTimeout(() => {
      if (!$('mylist') || open !== i) return; const r = at(cur).rows, n = r.length, j = [...Array(n - 1)].map((_, k) => (i + 1 + k) % n).find(k => blank(r[k]));
      if (j != null) { unfold(j); return reveal(rowAt(j)); }
      const nx = T.list[idx(cur) + 1]; if (nx && !nx.known && idx(nx.id) < idx(Plan.now()) && nx.rows.length) pick(nx.id); else unfold(-1);
    }, 420);
  }
  function reveal(el) { if (!el) return; const r = el.getBoundingClientRect(), low = innerHeight - 150, d = r.bottom > low ? r.bottom - low : 0; if (d) scrollBy({top: d + 12, behavior: calm() ? 'auto' : 'smooth'}); }
  function grade(i, g, tap) {
    const s = Plan.sem(cur), x = s.rows[i], was = x.g; if (g === was) { if (!tap) return; g = null; } x.g = g; Plan.put(s); Plan.settle(cur); sums(); at(cur).rows.forEach((_, k) => paint(k, k === i)); if (was == null && g != null) onward(i);
  }
  function edit(change) { const s = Plan.sem(cur); change(s.rows, s); Plan.put(s); Plan.settle(cur); }

  /* ---- the picked semester ---- */
  function list() { const r = at(cur).rows; $('mylist').innerHTML = r.map(row).join(''); $('mylist').hidden = !r.length; open = -1; r.forEach((_, i) => paint(i)); }
  function begin() { const s = at(cur), j = s.rows.findIndex(blank); if (j >= 0 && s.sg == null && s.cg == null && idx(cur) <= idx(Plan.now()) && !(T.last && idx(T.last.id) > idx(cur))) unfold(j, true); }
  function one(snap) {
    const f = (k, l) => `<label><input class="n" data-k="${k}" inputmode="decimal" autocomplete="off" placeholder="–" aria-label="${l} ${k === 'sg' ? 'of' : 'after'} ${esc(title(cur))}"><small>${l}</small></label>`;
    const sun = Plan.isSummer(cur), y = Plan.yearOf(cur), more = y < Plan.span() && !Plan.ids().includes(Plan.summerOf(y));
    $('one').innerHTML = `<div class="hd"><h2>${sun && Plan.long(cur)[0] === 'S' ? 'Summer' : Plan.long(cur)}<small id="load"></small></h2>${f('sg', 'SGPA')}${f('cg', 'CGPA')}</div><p class="over" hidden>over <input class="n" data-k="cu" inputmode="numeric" autocomplete="off" aria-label="Credits so far"> credits</p><div id="mylist" class="panel"></div>
<div id="myaddbox"><label class="glass"><input id="myadd" type="search" enterkeyhint="done" placeholder="Add a course" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Add a course"></label><div id="myhits" class="glass" hidden></div></div>${more ? `<button id="sumbtn" data-add="${y}">${SUN}Add a summer term after ${y}-2</button>` : sun ? '<button id="sumbtn">Remove this summer term</button>' : ''}`;
    slot = -1; kind = null; list(); sums(snap);
  }
  function pick(id) {
    if (id === cur) return; const dx = Math.sign(idx(id) - idx(cur)); cur = id; clearTimeout(soon); Pop.shut(); place(); one(); begin();
    [$('one').firstElementChild, ...$('mylist').children, $('myaddbox'), $('sumbtn')].filter(Boolean).slice(0, 12).forEach((e, i) => anim(e, {opacity: 0, transform: `translateX(${dx * 70}px)`}, SNAPPY, i * 22));
  }

  /* ---- adding a course, or naming an elective ---- */
  const chosen = () => slot >= 0 ? at(cur).rows[slot] : null;
  /* what to offer for a term: only what runs, if it is the one the timetable is for, and then with its hours; what fits comes first */
  function offer(q, k, id) {
    const here = id === Plan.here() && Plan.running, have = new Set(Plan.sem(id).rows.map(r => r.c)), first = Plan.isSummer(id) ? Plan.ran : null, block = here ? Calendar.guard() : () => null, facts = here && Calendar.facts();
    let a = Plan.find(q, k, here ? c => c in here || Plan.loose(c) : null, first).filter(c => !have.has(c.code)).slice(0, 90); const no = new Map(a.map(c => [c, block(c.code)])); if (!q) a.sort((x, y) => !!no.get(x) - !!no.get(y)); a = a.slice(0, q ? 8 : 60);
    return [a, a.map((c, i) => { const s = c.sems?.[0], g = s ? gradeFor(s, s.avg) : -1, more = here ? (c.code in here ? facts(c.code)?.brief : 'no fixed hours') : first?.has(c.code) ? 'ran last summer' : ''; return `<button data-n="${i}"><span><small>${esc(c.code)}<i class="cr">${c.credits ? credits(c.credits) : ''}</i>${more ? `<i class="cr">${more}</i>` : ''}</small><b>${esc(c.name || c.code)}</b>${no.get(c) ? `<small class="bad">${esc(no.get(c))}</small>` : ''}</span>${g < 0 ? '' : `<em style="color:${COL[g]}">${G[g]}<small>avg</small></em>`}</button>`; }).join('') || (q ? '<p>No course like that</p>' : '')];
  }
  function hits() { const q = $('myadd').value.trim(), box = $('myhits'); [found, box.innerHTML] = offer(q, kind ?? chosen()?.k, cur); box.hidden = !box.innerHTML; }
  function add(c) {
    const i = slot; let j; edit(r => { if (i >= 0 && r[i]) { r[i] = {c: c.code, u: c.credits || r[i].u, g: r[i].g}; j = i; } else j = r.push({c: c.code, u: c.credits || 3, g: null}) - 1; });
    $('myadd').value = ''; $('myhits').hidden = true; aimSlot(-1); $('myadd').blur(); T = Plan.tally(); flow(() => { list(); sums(); }); if (i < 0) anim(rowAt(j), {opacity: 0, transform: 'translateY(-26px) scale(.95)'}, BOUNCY); unfold(j, true); setTimeout(() => reveal(rowAt(j)), 260);
  }
  function aimSlot(i, k = null) { slot = i; kind = k; const x = k ? {k} : chosen(); $('myadd').placeholder = x ? `Which ${Plan.name(x).replace(/^[HO]/, m => m.toLowerCase())}?` : 'Add a course'; }

  /* ---- terms: moving a course, taking it again, a summer in between ---- */
  function remake() { T = Plan.tally(); if (!T.list.some(s => s.id === cur)) cur = T.list[0].id; strip(); }
  /* where a course could go; a summer that is not there yet is made when it is picked */
  function terms(x, from, but) {
    const all = Plan.ids(true), a = all.slice(from ? all.indexOf(from) + 1 : 0).filter(id => id !== but), codes = x.c ? Plan.twins(x.c) : [], run = Plan.running;
    return a.map(id => ({k: id, text: title(id), note: !codes.length || all.indexOf(id) < all.indexOf(Plan.now()) ? '' : Plan.isSummer(id) ? (codes.some(c => Plan.ran.has(c)) ? 'ran last summer' : '') : id === Plan.here() && run ? (codes.some(c => c in run) ? 'running' : 'not running') : ''}));
  }
  /* the menu starts at this term, or the one after it */
  const near = (items, id) => { const all = Plan.ids(true); return items.find(x => all.indexOf(x.k) >= all.indexOf(id))?.k; };
  const make = id => { if (!Plan.ids().includes(id)) { Plan.summer(Plan.yearOf(id), true, true); return true; } };
  function shift(i, to) {
    const x = at(cur).rows[i], dx = Math.sign(Plan.ids(true).indexOf(to) - Plan.ids(true).indexOf(cur)), fresh_ = make(to); edit(r => r.splice(i, 1)); const s = Plan.sem(to); s.rows.push({c: x.c, u: x.u, g: x.g, ...(x.k ? {k: x.k} : {})}); Plan.put(s); T = Plan.tally();
    const el = rowAt(i), go = () => { if (!$('mylist')) return; if (fresh_ || Plan.isSummer(to) || Plan.isSummer(cur)) remake(); flow(() => { list(); sums(); }); }; if (calm()) return go(); open = -1; el.animate([{opacity: 1}, {opacity: 0, transform: `translateX(${dx * 90}%)`}], {duration: 230, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards'}).onfinish = go;
  }
  function again(i, to) { const x = at(cur).rows[i]; make(to); const s = Plan.sem(to); s.rows.push({c: x.c, u: x.u, g: null}); Plan.put(s); remake(); pick(to); const j = at(to).rows.length - 1; unfold(j, true); setTimeout(() => reveal(rowAt(j)), 260); }

  /* ---- who you are ---- */
  function who() {
    const me = Plan.me, b = Plan.order(me.b.length ? me.b : picks), y0 = Plan.term()[0], years = Array.from({length: 6}, (_, i) => y0 - 5 + i);
    $('cg').innerHTML = `<div id="who"><label class="idbox glass"><input id="myid" placeholder="ID, like 2024B1A4" maxlength="14" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="BITS ID"></label><p>Your ID fills in every semester. Only the year and branches in it are kept, on this device.</p>
<div id="years"${b.length || asking ? '' : ' hidden'}><h2>${b.length ? degree(b) + ', joined in' : 'Joined in'}</h2><div class="yr">${years.map(y => `<button data-y="${y}"${y === me.y ? ' aria-current="true"' : ''}>${y}</button>`).join('')}</div></div><button id="noid"${b.length || asking ? ' hidden' : ''}>Without an ID</button><button id="fromdev">Copy from another device</button>${me.y ? '<button id="wipe">Clear all grades</button>' : ''}</div>`;
  }
  function become(y, b) { Plan.join(y, b); asking = false; cur = null; if (!picks.length) { const p = b.filter(d => depts.includes(d)); if (p.length) { picks = p; store.set('prism-branches', picks); } } $('myid')?.blur(); scrollTo(0, 0); render(); window.enter(0); }

  function main() {
    const me = Plan.me, n = Plan.now(), a = Plan.ids(); T = Plan.tally(); Plan.loadTable();
    /* where to start: the first finished semester still without a result, else the one that is on */
    if (!a.includes(cur)) cur = !T.last ? a[Math.max(0, a.indexOf(n) - 1)] : T.last.rows.some(blank) && T.last.sg == null && T.last.cg == null ? T.last.id : a[a.indexOf(T.last.id) + 1] && a.indexOf(T.last.id) < a.indexOf(n) ? a[a.indexOf(T.last.id) + 1] : T.last.id;
    $('cg').innerHTML = `<div class="top"><div id="fig"><b class="n"></b></div><div class="say"><p id="mysum" aria-live="polite"></p><p id="hint" hidden>Tap a grade for each course, or type the CGPA you had after ${Plan.long(cur)}.</p><p id="mygoal" hidden><input class="n" data-k="goal" inputmode="decimal" autocomplete="off" aria-label="Goal"> by <select aria-label="Goal semester"></select> <span id="need"></span></p><button id="setgoal" hidden>Set a goal</button></div><div id="path" class="hold" role="tablist" aria-label="Semesters"></div></div><div class="low"><section id="one"></section><button id="whoami">${me.y}${me.b.length ? ', ' + degree(me.b) : ''}</button></div>`;
    pts = []; Figure.put($('fig')); one(true); strip(); begin();
  }
  function enter(dx) { if (!$('fig')) return anim($('who'), {opacity: 0, transform: `translate(${dx}px,${dx ? 0 : 40}px)`}, BOUNCY); [$('fig'), $('fig').nextElementSibling, $('path'), $('one').firstElementChild, ...$('mylist').children, $('myaddbox')].filter(e => !e.hidden).slice(0, 14).forEach((e, i) => anim(e, {opacity: 0, transform: i ? `translate(${dx}px,${dx ? 0 : 46}px)` : 'scale(.7)'}, BOUNCY, i * 32)); }

  /* ---- touch: sliding along the line, sliding over the grades ---- */
  let hold = null;
  const over = (el, x) => { const r = el.getBoundingClientRect(), n = el.querySelectorAll('i,button').length; return clamp(Math.floor((x - r.left) / r.width * n), 0, n - 1); };
  const slide = (e, up) => {
    const {el, i} = hold, k = over(el, e.clientX); if (el.id === 'path') return pick(T.list[k].id);
    if (!up) { thumbTo(el, k); const b = rowAt(i).querySelector('.gr'); b.textContent = MARKS[k]; b.style.color = TINTS[k]; } else grade(i, k, !hold.far);
  };
  const num = (v, top) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 && n <= top ? n : null; };
  const events = {
    pointerdown(e) { const el = e.target.closest('.hold'); if (!el) return; hold = {el, i: +el.closest('.my')?.dataset.i, x: e.clientX, on: e.pointerType === 'mouse', far: false}; el.setPointerCapture(e.pointerId); if (hold.on) slide(e); },
    pointermove(e) { if (!hold) return; if (Math.abs(e.clientX - hold.x) > 6) hold.on = hold.far = true; if (hold.on && hold.far) slide(e); },
    pointerup(e) { if (!hold) return; const h = hold; slide(e, true); if (hold === h) hold = null; },
    pointercancel() { const h = hold; hold = null; if (h && h.i >= 0 && h.i === open) paint(h.i); },
    keydown(e) {
      const p = e.target.closest('.pad'), t = e.target.closest('#path button'), d = {ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1}[e.key];
      if (e.target.id === 'myadd') { if (e.key === 'Enter') { e.preventDefault(); if (e.target.value.trim() && found[0]) add(found[0]); else { $('myhits').hidden = true; e.target.blur(); } } if (e.key === 'Escape') { $('myhits').hidden = true; aimSlot(-1); } return; }
      if (e.target.id === 'myid' && e.key === 'Enter') { const w = Plan.read(e.target.value); if (w) become(w.y, w.b); return; }
      if (e.target.matches('input') && e.key === 'Enter') return e.target.blur();
      if (d && t) { e.preventDefault(); const s = T.list[clamp(idx(cur) + d, 0, T.list.length - 1)]; pick(s.id); $('path').querySelector(`[data-id="${s.id}"]`).focus({preventScroll: true}); }
      if (d && p) { e.preventDefault(); const x = at(cur).rows[open]; grade(open, clamp((x.g ?? (d > 0 ? -1 : 9)) + d, 0, 8)); clearTimeout(soon); }
      if ((e.key === 'Enter' || e.key === ' ') && t) { e.preventDefault(); pick(t.dataset.id); }
    },
    click(e) {
      const q = s => e.target.closest(s), my = q('.my'), i = my ? +my.dataset.i : -1, h = q('#myhits button');
      if (h) return add(found[+h.dataset.n]); if (q('.nm')) return unfold(i);
      if (q('.rm')) return flow(() => { edit(r => r.splice(i, 1)); T = Plan.tally(); list(); sums(); });
      if (q('.rp')) { const a = terms(at(cur).rows[i], cur); return Pop.open(q('.rp'), a, to => again(i, to), near(a, Plan.now())); }
      if (q('.mv')) { const a = terms(at(cur).rows[i], null, cur); return Pop.open(q('.mv'), a, to => shift(i, to), near(a, cur)); }
      const sb = q('#sumbtn'); if (sb?.dataset.add) { const id = Plan.summer(+sb.dataset.add, true); remake(); return pick(id); }
      if (sb) { const n = at(cur).rows.filter(x => x.g != null).length; if (n && !sb.dataset.sure) { sb.dataset.sure = 1; sb.textContent = `Tap again to remove it with ${n} grade${n > 1 ? 's' : ''}`; return; } const y = Plan.yearOf(cur); Plan.summer(y, false); T = Plan.tally(); strip(); return pick(y + '-2'); }
      if (q('.cue[data-go=sheet]')) return openCourse(my.dataset.c, my);
      if (q('.cue[data-go=pick]')) { aimSlot(i); return $('myadd').focus({preventScroll: true}); }
      if (q('.cue [data-c]')) { const c = q('[data-c]').dataset.c; edit(r => { r[i].c = c; r[i].u = Plan.units(c); }); T = Plan.tally(); list(); sums(); return unfold(i, true); }
      if (q('#setgoal')) { Plan.me.goal = T.last ? Math.min(10, Math.ceil(T.last.at * 2 + .2) / 2) : 9; Plan.save(); sums(); anim($('mygoal'), {opacity: 0, transform: 'translateY(14px)'}, BOUNCY); const g = $('mygoal').querySelector('input'); g.focus({preventScroll: true}); return g.select(); }
      if (q('#whoami')) { who(); scrollTo(0, 0); return enter(0); } if (q('#noid')) { asking = true; who(); return enter(0); } if (q('#fromdev')) return Pass.open('scan');
      const y = q('[data-y]'); if (y) return become(+y.dataset.y, asking ? [] : Plan.me.b.length ? Plan.me.b : picks);
      if (q('#wipe')) { const b = q('#wipe'); if (b.dataset.sure) { Plan.me.s = {}; Plan.me.goal = Plan.me.by = null; Plan.save(); cur = null; main(); return enter(0); } b.dataset.sure = 1; b.textContent = 'Tap again to clear every grade'; }
    },
    focusin(e) {
      if (e.target.dataset.k) return setTimeout(() => e.target.select(), 0); if (e.target.id !== 'myadd') return; hits();
      /* a phone's keyboard covers the lower half, so the field moves to the top and the results stay in view */
      if (matchMedia('(pointer:coarse)').matches) { clearTimeout(room); $('cg').classList.add('typing'); $('myaddbox').scrollIntoView({block: 'start', behavior: calm() ? 'auto' : 'smooth'}); }
    },
    focusout(e) { if (e.target.id === 'myadd') room = setTimeout(() => { $('cg')?.classList.remove('typing'); if ($('myadd') && !$('myadd').value && $('myhits').hidden) aimSlot(-1); }, 250); if (e.target.dataset.k) { e.target.classList.remove('bad'); sums(); } },
    change(e) { if (e.target.matches('#mygoal select')) { Plan.me.by = e.target.value; Plan.save(); sums(); } },
    input(e) {
      const t = e.target, k = t.dataset.k; if (t.id === 'myadd') return hits();
      if (t.id === 'myid') { if (t.value.trim().length < 8) return; const w = Plan.read(t.value); if (w) return become(w.y, w.b); $('who').querySelector('p').textContent = 'No branch found in that ID. Check it, or go on without one.'; return; }
      if (!k) return; const v = num(t.value, k === 'cu' ? 500 : 10), empty = t.value.trim() === ''; t.classList.toggle('bad', !empty && v == null); if (!empty && v == null) return;
      if (k === 'goal') { if (!empty) { Plan.me.goal = v; Plan.save(); sums(); } else { Plan.me.goal = null; Plan.save(); } return; }
      const s = Plan.sem(cur); s[k] = empty ? null : v; if (k === 'cg' && empty) s.cu = null; Plan.put(s); sums();
    }
  };
  document.addEventListener('pointerdown', e => { const h = $('myhits'); if (h && !h.hidden && $('cg') && !e.target.closest('#myhits,#myaddbox')) { h.hidden = true; aimSlot(-1); } });

  const host = body => { const root = document.createElement('div'); root.id = 'cg'; body.append(root); for (const k in events) root.addEventListener(k, events[k]); return root; };
  return {
    title: 'CGPA', enter,
    /* from the calendar and the degree: name elective i of a term, open a course, or add one of a kind */
    async name(i, id = Plan.here(), k = null) { cur = id; await go({pane: 0}, -1); if (!$('mylist')?.children[i]) return; clearTimeout(soon); unfold(i, true); aimSlot(i, k); $('myadd').focus({preventScroll: true}); },
    async open(i, id) { cur = id; await go({pane: 0}, -1); if (!$('mylist')?.children[i]) return; clearTimeout(soon); if (open !== i) unfold(i, true); setTimeout(() => reveal(rowAt(i)), 260); },
    async add(id, k) { cur = id; await go({pane: 0}, -1); if (!$('myadd')) return; clearTimeout(soon); aimSlot(-1, k); $('myadd').focus({preventScroll: true}); }, terms, make, credits, offer,
    /* the calendar asks who you are with the same screen */
    ask(body) { host(body); who(); },
    show(body) {
      const root = host(body);
      const draw = () => root.isConnected && (Plan.me.y ? main() : who()); if (Plan.ready) return draw(); Plan.load().then(() => { if (!Plan.ready) { root.innerHTML = '<p class="none">The semesters did not load. Reopen the page.</p>'; return; } draw(); enter(0); });
    }
  };
})();
