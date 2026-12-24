/* The Semester tab: a grade for each course gives the SGPA and the CGPA. What is typed here stays on this device. */
const Semester = (() => {
  const POINTS = [10, 9, 8, 7, 6, 5, 4, 2];      /* A to E: Bulletin 2025-26, page 472 */
  let my, rest = [], asked = false, first = [];
  const read = () => my ??= {cg: null, cr: null, goal: null, list: [], ...store.get('prism-semester', {})}, save = () => store.set('prism-semester', my);
  const units = u => `${u} credit${u === 1 ? '' : 's'}`, two = v => v.toFixed(2);
  const last = x => byCode[x.c]?.sems[0];

  function sums() {
    let u = 0, p = 0; for (const x of my.list) { u += x.u; p += x.u * POINTS[x.g]; }
    const past = my.cg != null && my.cr > 0, before = past ? my.cg * my.cr : 0, all = (past ? my.cr : 0) + u;
    return {u, past, sg: u ? p / u : null, cg: all ? (before + p) / all : null, need: my.goal != null && u ? (my.goal * all - before) / u : null, most: all ? (before + u * 10) / all : null};
  }
  function figures(snap) {
    const s = sums(), d = s.past && s.u ? s.cg - my.cg : 0;
    Figure.set(s.cg, snap); $('fig').querySelector('b').textContent = s.cg == null ? '–' : two(s.cg);
    $('mysum').textContent = s.sg == null ? '' : `SGPA ${two(s.sg)}` + (Math.abs(d) >= .005 ? ` takes you ${d > 0 ? 'up' : 'down'} ${two(Math.abs(d))}` : '');
    $('mygoal').textContent = s.need == null ? '' : s.need > 10 ? `${two(my.goal)} is out of reach this semester. The most you can get is ${two(s.most)}.` : s.need <= 2 ? `You stay above ${two(my.goal)} whatever you get.` : `For ${two(my.goal)} you need an SGPA of ${two(Math.ceil(s.need * 100 - 1e-6) / 100)}.`;
    $('myunits').textContent = s.u ? units(s.u) : '';
  }

  /* one course: its name, the grade, a dial from E to A, and what that grade took last time */
  const cue = x => { const s = last(x), cut = s?.grades[x.g]?.[0]; return !s ? '' : cut != null ? `${G[x.g]} took ${fmt(cut)} marks last time` : `No ${G[x.g]} last time`; };
  const card = x => `<div class="my" data-c="${esc(x.c)}"><${byCode[x.c] ? 'button' : 'div'} class="nm"><small>${esc(x.c)}<i class="cr">${units(x.u)}</i></small><b>${esc(byCode[x.c]?.name || x.n || x.c)}</b></${byCode[x.c] ? 'button' : 'div'}><b class="gr n"></b>
<div class="dial" role="slider" tabindex="0" aria-label="Grade in ${esc(x.c)}" aria-valuemin="0" aria-valuemax="7">${G.map((g, i) => `<i style="--c:${COL[i]}">${g}</i>`).reverse().join('')}</div><small class="cue"></small><button class="rm">Remove</button></div>`;
  function paint(el, x, moved) {
    const b = el.querySelector('.gr'), d = el.querySelector('.dial'); b.textContent = G[x.g]; b.style.color = COL[x.g]; [...d.children].forEach((i, k) => i.classList.toggle('on', 7 - k === x.g));
    d.setAttribute('aria-valuenow', 7 - x.g); d.setAttribute('aria-valuetext', G[x.g]); el.querySelector('.cue').textContent = cue(x);
    if (moved) anim(b, {transform: 'scale(1.35)'}, BOUNCY);
  }
  const at = el => my.list.find(x => x.c === el.dataset.c);
  function grade(el, g) { const x = at(el); if (!x || x.g === g) return; x.g = g; paint(el, x, true); save(); figures(); }

  /* ---- adding a course ---- */
  const have = c => my.list.some(x => x.c === c);
  function hits() {
    const q = $('myadd').value.trim(), found = q ? [...(seek(q) || []), ...(seek(q, rest) || [])] : courses.filter(c => saved.has(c.code)).map(c => [c, 1]), near = found.some(x => x[1] < 5);
    first = found.filter(([c, r]) => !have(c.code) && (r < 5 || !near)).sort((a, b) => a[1] - b[1] || a[0].code.localeCompare(b[0].code)).slice(0, 6).map(x => x[0]);
    $('myhits').hidden = !first.length && !q; $('myhits').innerHTML = first.map((c, i) => `<button data-i="${i}"><small>${esc(c.code)}<i class="cr">${c.credits ? units(c.credits) : ''}</i></small><b>${esc(c.name || c.code)}</b></button>`).join('') || (q ? '<p>No course like that</p>' : '');
  }
  function add(c) {
    const s = c.sems?.[0], g = s ? gradeFor(s, s.avg) : -1, x = {c: c.code, n: c.name, u: c.credits || 3, g: g < 0 ? 2 : g};
    my.list.unshift(x); save(); $('mylist').hidden = false; $('mylist').insertAdjacentHTML('afterbegin', card(x)); const el = $('mylist').firstElementChild; paint(el, x);
    $('myadd').value = ''; $('myhits').hidden = true; figures();
    anim(el, {opacity: 0, transform: 'translateY(-30px) scale(.94)'}, BOUNCY); [...$('mylist').children].slice(1, 8).forEach(y => anim(y, {opacity: 1, transform: `translateY(${-el.offsetHeight}px)`}, SMOOTH));
  }
  function drop(el) {
    my.list = my.list.filter(x => x.c !== el.dataset.c); save(); figures(); const after = []; for (let y = el.nextElementSibling; y; y = y.nextElementSibling) after.push(y); const h = el.offsetHeight; el.remove();
    $('mylist').hidden = !my.list.length; after.slice(0, 8).forEach(y => anim(y, {opacity: 1, transform: `translateY(${h}px)`}, SMOOTH));
  }
  async function more() {
    if (asked) return; asked = true;
    try { rest = (await (await fetch('more.json' + (window.REL ? REL.more : ''))).json()).map(([code, name, credits]) => ({code, name, credits, find: lookup(code, name || code, NAMES[code.split(' ')[0]] || '')})); if ($('myadd')?.value) hits(); } catch { asked = false; }
  }

  let hold = null, room;
  const pick = e => { const r = hold.el.getBoundingClientRect(); grade(hold.el.parentElement, 7 - clamp(Math.floor((e.clientX - r.left) / r.width * 8), 0, 7)); };
  const events = {
    pointerdown(e) { const el = e.target.closest('.dial'); if (!el) return; hold = {el, x: e.clientX, on: e.pointerType === 'mouse'}; el.setPointerCapture(e.pointerId); el.classList.add('up'); if (hold.on) pick(e); },
    pointermove(e) { if (!hold) return; if (!hold.on && Math.abs(e.clientX - hold.x) > 5) hold.on = true; if (hold.on) pick(e); },
    pointerup(e) { if (!hold) return; pick(e); hold.el.classList.remove('up'); hold = null; },
    pointercancel() { if (hold) hold.el.classList.remove('up'); hold = null; },
    keydown(e) {
      if (e.target.id === 'myadd' && e.key === 'Enter' && first[0]) { e.preventDefault(); return add(first[0]); }
      const d = {ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1}[e.key], el = e.target.closest('.dial'); if (d && el) { e.preventDefault(); grade(el.parentElement, clamp(at(el.parentElement).g + d, 0, 7)); }
    },
    click(e) {
      const h = e.target.closest('#myhits button'), rm = e.target.closest('.rm'), nm = e.target.closest('button.nm');
      if (h) { add(first[+h.dataset.i]); $('myadd').focus({preventScroll: true}); } else if (rm) drop(rm.parentElement); else if (nm) openCourse(nm.parentElement.dataset.c, nm.parentElement);
    },
    focusin(e) {
      if (e.target.dataset.k) return e.target.select(); if (e.target.id !== 'myadd') return; hits();
      /* a phone's keyboard covers the lower half, so the field moves to the top and the results stay in view */
      if (matchMedia('(pointer:coarse)').matches) { clearTimeout(room); $('cg').classList.add('typing'); $('myaddbox').scrollIntoView({block: 'start', behavior: calm() ? 'auto' : 'smooth'}); }
    },
    focusout(e) { if (e.target.id === 'myadd') room = setTimeout(() => $('cg')?.classList.remove('typing'), 250); },
    change(e) { const k = e.target.dataset.k; if ((k === 'cg' || k === 'goal') && my[k] != null) e.target.value = two(my[k]); },
    input(e) {
      if (e.target.id === 'myadd') return hits(); const k = e.target.dataset.k; if (!k) return;
      const v = parseFloat(e.target.value.replace(',', '.')); my[k] = Number.isFinite(v) && v >= 0 && v <= (k === 'cr' ? 400 : 10) ? v : null; e.target.classList.toggle('bad', e.target.value.trim() !== '' && my[k] == null); save(); figures();
    }
  };
  document.addEventListener('pointerdown', e => { const h = $('myhits'); if (h && !h.hidden && !e.target.closest('#myhits,#myaddbox')) h.hidden = true; });

  return {
    title: 'CGPA',
    show(body) {
      read(); more(); const field = (k, label, mode, hint) => `<label><input class="n" data-k="${k}" inputmode="${mode}" autocomplete="off" placeholder="${hint}" value="${my[k] == null ? '' : k === 'cr' ? my[k] : two(my[k])}"><small>${label}</small></label>`;
      body.innerHTML = `<div id="cg"><div id="fig"><b class="n"></b></div><p id="mysum" aria-live="polite"></p><div id="mypast">${field('cg', 'CGPA so far', 'decimal', '0.00')}${field('cr', 'Credits so far', 'numeric', '0')}${field('goal', 'Goal', 'decimal', '0.00')}</div><p id="mygoal"></p>
<h2><span>This semester</span><small id="myunits"></small></h2><div id="myaddbox"><label class="glass"><input id="myadd" type="search" enterkeyhint="done" placeholder="Add a course" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Add a course"></label><div id="myhits" class="glass" hidden></div></div><div id="mylist" class="panel"${my.list.length ? '' : ' hidden'}>${my.list.map(card).join('')}</div></div>`;
      const root = $('cg'); [...$('mylist').children].forEach((el, i) => paint(el, my.list[i])); for (const k in events) root.addEventListener(k, events[k]);
      Figure.put($('fig')); figures(true);
    },
    enter(dx) { [$('fig'), $('mysum'), $('mypast'), $('mygoal'), ...$('cg').querySelectorAll('h2,#myaddbox,.my')].slice(0, 12).forEach((el, i) => anim(el, {opacity: 0, transform: i ? `translate(${dx}px,${dx ? 0 : 50}px)` : 'scale(.7)'}, BOUNCY, i * 34)); }
  };
})();
