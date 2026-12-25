/* The weekly timetable: every class of this semester in its place, the sections that can be yours, and a picture of it to keep (photo.js).
   The courses are the ones in the CGPA's current semester; hours and rooms are AUGSD's timetable (table.json), read by calendar.js. */

/* ---- names that fit a small box: whole if there is room, then without "Introduction to", then with the usual short forms, then initials ---- */
const Short = (() => {
  const OPENING = /^(?:an |the )?(?:introduction to|introductory|fundamentals? of|foundations? of|principles of|elements of|essentials? (?:of|for)|essential|selected topics (?:in|from)|topics in|theory (?:and|&) practice of)\s+/i, SMALL = /^(?:of|the|for|in|to|on|and|&|with|from|by|a|an|its)$/i, NUMBER = /^(?:I{1,3}|IV)$/;
  const FORMS = Object.fromEntries(`Accounting Accounts|Administration Admin|Advanced Adv|Algorithms Algos|Analytical Analyt|Applications Apps|Architecture Arch|Artificial Artif|Assurance Assur|Astrophysics Astro|Automotive Auto|Autonomous Auto|Behavioral Behav|Biochemical Biochem|Bioinformatics Bioinfo|Biological Bio|Biology Bio|Biomaterials Biomat|Biomedical Biomed|Biopharmaceutics Biopharm|Biophysical Biophys|Biophysics Biophys|Biostatistics Biostats|Biotechnology Biotech|Blockchain Block~chain|Buildings Bldgs|Calculations Calc|Characterization Charac|Chemical Chem|Chemistry Chem|Communication Comm|Communications Comms|Computation Comp|Computational Comp|Computer Comp|Computing Comp|Conditioning Cond|Construction Constr|Converters Convert|Copywriting Copy~writing|Corporate Corp|Cosmology Cosmo|Cryptography Crypto|Current Curr|Database DB|Derivatives Derivs|Development Dev|Developmental Dev|Differential Diff|Discovery Disc|Distributed Distrib|Dynamics Dyn|Earthquake Quake|Econometric Econom|Econometrics Econom|Economic Econ|Economics Econ|Electric Elec|Electrical Elec|Electrochemical Electroch|Electromagnetic EM|Electronic Elec|Electronics Elec|Embedded Embed|Engineering Engg|Engineers Engrs|Entrepreneurial Entrep|Environment Env|Environmental Env|Equations Eqns|Equipment Equip|Essentials Ess|Evolution Evol|Experimental Exptl|Experimentation Expts|Fermentation Ferm|Field-Effect FET|Financial Fin|Forecasting Forecast|Forensics Forensic|Formulations Formul|Foundations Found|Functional Funct|Fundamentals Fund|Geometry Geom|Geotechnical Geotech|Governance Gov|Heating Heat|Human Human|Hydrology Hydro|Immunology Immuno|Industrial Ind|Inference Infer|Information Info|Infrastructure Infra|Inorganic Inorg|Instrumental Instr|Instrumentation Instr|Integration Integr|Intellectual Intel|Intelligence Intel|Interaction Interact|Interfacing Interface|International Intl|Introduction Intro|Knowledge Knowl|Laboratory Lab|Lightwave Light~wave|Language Lang|Linguistics Lingu|Literature Lit|Machining Machin|Macroeconomics Macro_Econ|Macromolecules Macromol|Management Mgmt|Manufacturing Mfg|Marketing Mktg|Materials Matls|Mathematical Math|Mathematics Math|Measurement Measure|Mechanical Mech|Mechanics Mech|Mechanisms Mech|Mechatronics Mecha~tronics|Medicinal Med|Methodologies Methods|Methodology Methods|Metrology Metrol|Microbiology Microbio|Microbial Microb|Microeconomics Micro_Econ|Microelectronic Microel|Microprocessors Micro~procs|Modelling Model|Molecular Mol|Monitoring Monitor|Multicriteria Multicrit|Multiphysics Multiphys|Multi-Storey Multi-st|Multivariable Multivar|Nanomaterials Nanomat|Nanotechnology Nanotech|Networked Network|Networks Netwks|Neuropharmacology Neuro_Pharma|Nontraditional Nontrad|Numerical Num|Nutraceuticals Nutra|Nutrition Nutr|Operating Op|Operations Ops|Optimization Optim|Organic Org|Organizational Org|Organizations Orgs|Parasitology Parasit|Pharmaceutical Pharm|Pharmaceuticals Pharma|Pharmacoeconomics Pharma_Econ|Pharmacokinetics PK|Pharmacology Pharma|Phenomena Phen|Philosophy Philo|Physical Phys|Physics Phys|Physiology Physio|Political Pol|Portfolio Portfol|Prestressed Prestr|Probability Prob|Processes Process|Processing Process|Production Prod|Professional Prof|Professionals Profs|Programming Prog|Propulsion Propuls|Prototyping Proto|Psychology Psych|Publication Publicn|Regulatory Regul|Relations Rel|Relativity Relat|Reliability Reliab|Renewable Renew|Reporting Report|Research Res|Rheology Rheol|Science Sci|Sciences Sci|Scientific Sci|Semiconductor Semi~cond|Separation Sepn|Simulation Sim|Simulations Sims|Spectroscopy Spectro|Spreadsheet Sheets|Statistical Stat|Statistics Stats|Stochastic Stoch|Strategic Strat|Structural Struct|Structure Struct|Structures Struct|Sustainability Sustain|Sustainable Sustain|Synthesis Synth|Synthetic Synth|Systems Sys|Techniques Techn|Technologies Tech|Technology Tech|Telecommunication Telecom|Therapeutics Therap|Thermodynamics Thermo|Transportation Transp|Transport Transp|Treatment Treat|Vibrations Vibs|Visualization Visual|Wastewater Wastew|Workshop Wkshop`.split('|').map(x => x.split(' ')));
  const KNOWN = [[/computer[- ]aided design/i, 'CAD'], [/computer[- ]aided/i, 'Comp-aided'], [/artificial intelligence/i, 'AI'], [/\s+–\s+an introduction$/i, ''], [/\bPartial Differential Equations\b/, 'PDEs'], [/\bData Structures & Algorithms\b/, 'DSA'], [/\bMicroprocessors & Interfacing\b/, 'MuP']];
  /* words onto lines; null when they need more lines or a word is wider than the box */
  function lay(ws, width, most, measure) {
    const out = []; const all = ws.flatMap(w => !w.includes('~') ? [w] : measure(w.replace('~', '')) <= width ? [w.replace('~', '')] : [w.replace(/~.*/, '-'), w.replace(/.*~/, '')]); ws = all; for (const w of ws) { const j = out.length - 1; if (j >= 0 && !out[j].endsWith('-') && measure(out[j] + ' ' + w) <= width) out[j] += ' ' + w; else { if (measure(w) > width || out.length === most) return null; out.push(w); } }
    /* "Adv Mech / of Solids" and not "Adv / Mech of Solids": two lines share the width as evenly as they can */
    if (out.length === 2 && !out[0].endsWith('-')) { let best = null; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), x = Math.max(measure(a), measure(b)); if (x <= width && (!best || x < best.x)) best = {x, l: [a, b]}; } if (best) return best.l; }
    return out;
  }
  function fit(name, code, width, most, measure) {
    let ws = name.split(/\s+/).map(w => w === 'and' ? '&' : w); const go = a => lay(a, width, most, measure), first = go(ws); if (first) return first;
    const bare = name.replace(OPENING, ''); ws = (bare ? bare[0].toUpperCase() + bare.slice(1) : name).split(/\s+/).map(w => w === 'and' ? '&' : w); let r = go(ws); if (r) return r; for (const [a, b] of KNOWN) { const t = ws.join(' '), n = t.replace(a, b); if (n !== t) { ws = n.split(' '); if ((r = go(ws))) return r; } }
    /* the longest word gives way first */
    for (const i of ws.map((w, i) => i).filter(i => FORMS[ws[i]]).sort((a, b) => ws[b].length - ws[a].length)) { ws[i] = FORMS[ws[i]]; if ((r = go(ws.flatMap(w => w.split('_'))))) return r; }
    ws = ws.flatMap(w => w.split('_'));
    const few = ws.filter((w, i) => !SMALL.test(w)); if ((r = go(few))) return r;
    const pair = /^(\S+) (?:&|and) (\S+)$/.exec(name.replace(OPENING, '')); if (pair && (r = go([pair[1][0].toUpperCase() + '&' + pair[2][0].toUpperCase()]))) return low(r);
    const main = name.replace(OPENING, '').split(/[\s-]+/).filter(w => !SMALL.test(w)), tail = main.filter(w => NUMBER.test(w)).join(' '), first_ = main.filter(w => !NUMBER.test(w)).map(w => w[0].toUpperCase()).join('');
    return low((first_.length > 2 && first_ !== 'ASS' && go([first_, ...(tail ? [tail] : [])])) || go(code.split(' ')) || [code]);
  }
  const low = r => { r.low = true; return r; };
  /* the largest type, of the sizes that leave room for two lines of name, that cuts the fewest names down to initials */
  function size(sizes, room, tries) { const ok = sizes.filter(f => room(f) > 1), a = (ok.length ? ok : sizes.slice(-1)).map(f => [f, tries(f, Math.max(1, room(f))).filter(r => r.low).length]), best = Math.min(...a.map(x => x[1])); return a.find(x => x[1] === best)[0]; }
  return {fit, size};
})();

const Week = (() => {
  const {hours, runs, clock, when, brief, DAYS, KIND, choose, isSet, choices, ways} = Calendar.kit, {credits} = Semester;
  let T = null, list = [], all = [], F = null, spot = -1, want = null, found = [];

  /* ---- the classes as blocks; the ones at the same time share the width ---- */
  function lanes(a) {
    for (let d = 0; d < 6; d++) {
      let group = [], end = 0; const close = () => { const free = []; for (const t of group) { let j = free.findIndex(e => e <= t.a); if (j < 0) j = free.length; free[j] = t.a + t.n; t.i = j; } for (const t of group) t.m = free.length; group = []; };
      for (const t of a.filter(t => t.d === d).sort((x, y) => x.a - y.a || y.n - x.n)) { if (t.a >= end) close(); group.push(t); end = Math.max(end, t.a + t.n); } close();
    }
    return a;
  }
  const blocks = a => lanes(a.flatMap(c => Object.keys(c.pick).flatMap(k => runs(c.pick[k][1]).map(([d, h, n], j) => ({c, k, j, sec: c.pick[k][0], room: c.pick[k][2], d, a: h, n})))));
  const frame = a => { const lo = a.length ? Math.min(...a.map(t => t.a)) : 9, hi = Math.max(lo + 6, ...a.map(t => t.a + t.n)); return {lo, hi, n: a.some(t => t.d === 5) ? 6 : 5}; };
  function gather() { ({T, list} = Calendar.kit.get()); all = blocks(list); F = frame(all); known.clear(); }
  /* the answers of ways() for each section, kept until something changes */
  const known = new Map(), can = (c, k) => { const at = c.code + k; if (!known.has(at)) { const f = ways(c, k), m = new Map(); known.set(at, s => { if (!m.has(s[0])) m.set(s[0], f(s)); return m.get(s[0]); }); } return known.get(at); };
  const unset = c => choices(c).filter(k => !isSet(c, k));

  /* ---- type: what a block has room for, measured in the font it is set in ---- */
  const pen = document.createElement('canvas').getContext('2d'); let ruled = '';
  const ruler = (font, gap) => s => { if (ruled !== font) pen.font = ruled = font; return pen.measureText(s).width + gap * s.length; };
  /* yellow glass is lighter than blue glass of the same weight */
  const glow = h => (.13 * Math.exp(-((((h - 95 + 540) % 360 - 180) / 48) ** 2))).toFixed(3), tint = h => `--h:${h};--y:${glow(h)}`;

  /* ---- the grid. In the sheet only one course is lit, and its other sections show where they would be ---- */
  const HOURS = 22, GAP = 3, NUM = 'ui-rounded,"SF Pro Rounded",-apple-system,"Segoe UI",sans-serif';
  function grid(host, a, f, rh, lit = null, ghosts = []) {
    const col = (host.clientWidth - HOURS) / f.n, edge = rh < 48 ? 3 : 4, room = f => Math.floor((rh - GAP - 2 * edge - f * .99) / (f * 1.14) + .04), sizes = col > 92 ? [14, 13.5, 13, 12.5] : col > 62 ? [11.5, 11, 10.5] : [10.5, 10, 9.5], pad = col > 92 ? 8 : col > 62 ? 6 : 5, face = getComputedStyle(host).fontFamily, names = lit ? [] : [...new Map(a.filter(t => t.m < 2).map(t => [t.c.code, t.c])).values()], fs = lit ? 13 : Short.size(sizes, room, (f, most) => names.map(c => Short.fit(c.name, c.code, col - GAP - 2 * pad, most, ruler(`700 ${f}px ${face}`, -.025 * f)))), today = lit ? -1 : Calendar.kit.now(), clockNow = Plan.today(), hourNow = clockNow.getHours() + clockNow.getMinutes() / 60, rows = Array.from({length: f.hi - f.lo}, (_, i) => i), lines = [0, 1, 2, 3, 4, 5].slice(0, f.n);
    const m = ruler(`700 ${fs}px ${face}`, -.025 * fs), most = Math.max(1, room(fs)), seen = new Map(), at = t => `--d:${t.d};--a:${t.a - f.lo};--l:${t.n};--i:${t.i};--m:${t.m}`;
    /* two at once get half the width each: initials, or the number of the course */
    const thin = ruler(`700 ${fs * .86}px ${face}`, -.025 * fs), half = (c, w) => { const r = Short.fit(c.name, c.code, w, most, thin); return r.every(l => thin(l) <= w) ? r : [c.code.split(' ')[1]]; };
    const label = t => { const key = t.c.code + t.m; if (!seen.has(key)) seen.set(key, t.m > 1 ? half(t.c, col / t.m - GAP - 6) : Short.fit(t.c.name, t.c.code, col - GAP - 2 * pad, most, m)); return seen.get(key); };
    /* a room is shown whole or not at all */
    const mark = t => t.sec + (choices(t.c).includes(t.k) && !isSet(t.c, t.k) ? '?' : ''), foot = ruler(`650 ${fs * .9}px ${NUM}`, 0), roomy = t => t.room && t.m < 2 && foot(mark(t)) + foot(t.room) + 5 <= col - GAP - 2 * pad;
    const block = t => {
      const own = lit === t.c.code, says = `${t.c.name}, ${KIND[t.k].toLowerCase()} ${t.sec}, ${DAYS[t.d]} ${clock(t.a)} to ${clock(t.a + t.n - 1 / 6)}${t.room ? ', room ' + t.room : ''}`;
      return `<button class="tc${lit ? own ? ' lit' : ' dim' : ''}${t.m > 1 ? !lit ? ' hit thin' : own ? ' hit' : '' : ''}${t.d === today && hourNow >= t.a && hourNow < t.a + t.n - 1 / 6 ? ' live' : ''}" data-c="${esc(t.c.code)}" data-k="${t.k}" data-j="${t.j}" style="${at(t)};${tint(t.c.tint)}" aria-label="${esc(says)}">${lit ? own ? `<b class="n">${t.sec}</b>` : '' : `<b>${label(t).map(esc).join('<br>')}</b><small class="n">${mark(t)}${roomy(t) ? `<i>${esc(t.room)}</i>` : ''}</small>`}</button>`;
    };
    host.style.cssText = `--n:${f.n};--r:${f.hi - f.lo};--rh:${rh}px;--fs:${fs}px;--pad:${pad}px;--edge:${edge}px`;
    host.innerHTML = `<div class="tdays">${DAYS.slice(0, f.n).map((d, i) => `<span${i === today ? ' class="now"' : ''}>${d.slice(0, 3)}</span>`).join('')}</div><div class="tbox">${today >= 0 ? `<em style="--d:${today}"></em>` : ''}${rows.map(i => `<b class="th n" style="--a:${i}">${(f.lo + i + 11) % 12 + 1}</b>${lines.filter(d => !a.some(t => t.d === d && t.a - f.lo < i && t.a - f.lo + t.n > i)).map(d => `<i class="tl" style="--a:${i};--d:${d}"></i>`).join('')}`).join('')}${a.map(block).join('')}${ghosts.map(g => `<button class="tg${g.bad ? ' bad' : ''}" data-pick="${g.ids[0]}" style="${at(g)};${tint(g.h)}" aria-label="${esc(`${g.ids.join(', ')}, ${DAYS[g.d]} ${clock(g.a)}`)}"><b class="n">${g.ids.length > 2 ? `${g.ids[0]} +${g.ids.length - 1}` : g.ids.join(' ')}</b></button>`).join('')}</div>`;
  }
  /* after a change every class glides to its new place, and a new one springs up */
  function glide(host, redraw) {
    const key = e => e.dataset.c + e.dataset.k + e.dataset.j, was = new Map([...host.querySelectorAll('.tc')].map(e => [key(e), e.getBoundingClientRect()])); redraw(); if (calm()) return; const z = host.getBoundingClientRect().width / host.offsetWidth || 1;
    for (const e of host.querySelectorAll('.tc')) { const o = was.get(key(e)), r = e.getBoundingClientRect(); if (!o) anim(e, {opacity: 0, transform: 'scale(.6)'}, BOUNCY); else if (Math.abs(o.left - r.left) + Math.abs(o.top - r.top) > 1) { e.style.zIndex = 3; const x = anim(e, {transform: `translate(${(o.left - r.left) / z}px,${(o.top - r.top) / z}px)`}, BOUNCY); if (x) x.onfinish = () => e.style.zIndex = ''; } }
    host.querySelectorAll('.tg').forEach((e, i) => anim(e, {opacity: 0, transform: 'scale(.7)'}, BOUNCY, i * 18));
  }

  /* ---- the page ---- */
  /* the whole week stays above the tab bar: with the buttons and the line under them, else with the buttons, else by itself */
  function tall() {
    /* not measured on screen: behind a sheet the page is drawn a little smaller */
    let top = $('title').offsetHeight + 12; for (let e = $('title'); e; e = e.offsetParent) top += e.offsetTop;
    const n = F.hi - F.lo, acts = $('tacts'), free = innerHeight - $('tabs').offsetHeight - (parseFloat(getComputedStyle($('nav')).bottom) || 14) - top - 30;
    if (acts.closest('.low')) return clamp((free - 10) / n, 48, 66); const all_ = (free - acts.offsetHeight - 22) / n, two = (free - 70 - (acts.querySelector('.bad')?.offsetHeight + 14 || 0)) / n; return all_ >= 48 ? Math.min(66, all_) : two >= 43 ? Math.min(66, two) : clamp((free - 8) / n, 46, 66);
  }
  /* pairs of classes at the same time, each named once */
  function clashes() { const out = new Map(); for (const x of all) for (const y of all) if (x.c !== y.c ? x.c.code < y.c.code : x.k < y.k) if (x.d === y.d && x.a < y.a + y.n && y.a < x.a + x.n) out.set(x.c.code + x.k + y.c.code + y.k, x.c === y.c ? `${x.c.name} ${x.sec} and ${y.sec}` : `${x.c.name} ${x.sec} and ${y.c.name} ${y.sec}`); return [...out.values()]; }
  const draw = () => $('tgrid') && grid($('tgrid'), all, F, tall());
  function controls() {
    const left = list.reduce((n, c) => n + unset(c).length, 0), any = list.some(c => choices(c).length), whole = left === list.reduce((n, c) => n + choices(c).length, 0), hit = clashes();
    $('tacts').innerHTML = !list.length ? '' : `${hit.length ? `<p class="quiet mid bad">${esc(hit[0])} are at the same time${hit.length > 1 ? `, and ${hit.length - 1} more clash${hit.length > 2 ? 'es' : ''}` : ''}.</p>` : ''}${any ? `<button id="setsec" class="pill${left ? ' solid' : ''}">${left ? 'Set my sections' : 'Change sections'}</button>` : ''}<button id="snap" class="pill${left ? '' : ' solid'}">Save as a picture</button>${left ? `<p class="quiet mid">${whole ? 'Your sections are a guess until you set them.' : left === 1 ? 'One section is still a guess.' : `${left} sections are still a guess.`}</p>` : ''}`;
  }
  const more = '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
  function roster() {
    const rows = Plan.sem(Plan.here()).rows, sure = rows.filter(x => x.c && !x.c.includes('|')), open = rows.map((x, i) => ({x, i})).filter(o => o.x.k || o.x.c.includes('|')), by = new Map(list.map(c => [c.code, c])), sum = rows.reduce((n, x) => n + x.u, 0);
    const line = x => { const c = by.get(x.c), hr = c && brief([c.pick.L || Object.values(c.pick)[0]]); return `<div class="ev"${c ? ` style="--h:${c.tint}"` : ''}><button class="ln" data-c="${esc(x.c)}"><span><b>${esc(Plan.name(x))}</b><small>${esc(x.c)}${c ? hr ? ', ' + hr : '' : Plan.loose(x.c) ? ', no fixed hours' : ', not in the timetable'}</small></span>${c ? `<em class="n">${choices(c).map(k => c.pick[k][0] + (isSet(c, k) ? '' : '?')).join(' ')}</em>` : ''}${more}</button></div>`; };
    const hole = ({x, i}) => `<div class="ev pickme"><span><b>${esc(x.k ? Plan.name(x) : 'One of these')}</b><small>${credits(x.u)}</small></span>${x.k ? `<button data-slot="${i}">Choose</button>` : x.c.split('|').map(k => `<button data-row="${i}" data-take="${esc(k)}">${esc((Plan.info(k)?.name || k).replace(/^Principles of /, ''))}</button>`).join('')}</div>`;
    $('tlist').innerHTML = rows.length ? `<h2>Courses<small>${credits(sum)} in ${Plan.here()}</small></h2><div class="panel evs">${sure.map(line).join('')}${open.map(hole).join('')}</div>` : `<h2>Courses<small>Add the ones you take in ${Plan.here()}</small></h2>`;
  }
  function main(root) {
    gather(); if (!T) { root.innerHTML = '<p class="none">The timetable did not load. Reopen the page.</p>'; return; } if (T.stale) { root.innerHTML = '<p class="none">The timetable for this semester is not out here yet.</p>'; return; }
    const wide = innerWidth >= 980, acts = '<div id="tacts"></div>'; root.innerHTML = `<div class="top"><div id="tgrid" class="tt"></div>${wide ? '' : acts}</div><div class="low">${wide ? acts : ''}<section id="tlist"></section><div id="myaddbox"><label class="glass"><input id="myadd" type="search" enterkeyhint="done" placeholder="Add a course" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Add a course"></label><div id="myhits" class="glass" hidden></div></div><p class="quiet mid">From the tentative timetable of ${T.asof}. The final one can move hours and rooms.</p></div>`;
    spot = -1; want = null; controls(); draw(); roster(); let w = $('tgrid').clientWidth; new ResizeObserver(e => { const x = e[0].contentRect.width; if (x && Math.abs(x - w) > 1) { w = x; draw(); } }).observe($('tgrid'));
  }
  /* something changed: the classes move, the rest is written again */
  const redo = () => { gather(); if (!$('tgrid')) return; controls(); glide($('tgrid'), draw); roster(); };

  /* ---- adding a course ---- */
  function hits() { const q = $('myadd').value.trim(), box = $('myhits'); [found, box.innerHTML] = Semester.offer(q, want, Plan.here()); box.hidden = !box.innerHTML; }
  function aim(i, k = null) { spot = i; want = k; if ($('myadd')) $('myadd').placeholder = k ? `Which ${Plan.name({k}).replace(/^[HO]/, x => x.toLowerCase())}?` : 'Add a course'; }
  function add(c) { Plan.enrol(c.code, Plan.here(), spot); $('myadd').value = ''; $('myhits').hidden = true; aim(-1); $('myadd').blur(); redo(); const row = $('tlist').querySelector(`[data-c="${CSS.escape(c.code)}"]`); anim(row, {opacity: 0, transform: 'translateY(-26px) scale(.95)'}, BOUNCY); }

  /* ---- the sheet of one course: its sections in the week, and the one that is yours ---- */
  let S = null, on = null, part = null, rowed = 0;
  const it = () => list.find(c => c.code === on), sameHours = (a, b) => hours(a).join(';') === hours(b).join(';');
  /* the hours taken by everything except this part of the course */
  const busy = (c, k) => { const m = new Map(); for (const o of list) for (const q in o.pick) if (!(o === c && q === k)) hours(o.pick[q][1]).forEach(x => m.set(x.join(), o.name)); return at => hours(at).map(x => m.get(x.join())).find(Boolean); };
  function ghosts(c, k) {
    if (!k || !c.pick[k]) return []; const taken = can(c, k), by = new Map(); for (const s of c.sec) if (s[0][0] === k && !sameHours(s[1], c.pick[k][1])) for (const [d, a, n] of runs(s[1])) { const key = [d, a, n].join(); if (by.has(key)) by.get(key).ids.push(s[0]); else by.set(key, {d, a, n, ids: [s[0]], h: c.tint, bad: !!taken(s)}); }
    return lanes([...by.values()]);
  }
  const cols = n => n <= 7 ? n : Math.ceil(n / Math.ceil(n / 7));
  function picker(c, k) {
    const any = c.sec.filter(s => s[0][0] === k), w = cols(any.length), taken = any.length > 1 ? can(c, k) : null; return `<div class="pk" data-k="${k}"><p><b>${KIND[k]}</b><span></span></p>${any.length > 1 ? `<div class="pad sec hold" role="radiogroup" aria-label="${KIND[k]} section" style="--w:${w};--z:${Math.ceil(any.length / w)};--bh:${any.length / w > 2 ? 40 : 46}px"><em></em>${any.map(s => `<button role="radio" data-pick="${s[0]}" class="n${taken(s) ? ' no' : ''}">${s[0]}</button>`).join('')}</div>` : ''}<small></small></div>`;
  }
  function tell(c, k) {
    const el = S.inside.querySelector(`.pk[data-k="${k}"]`), s = c.pick[k], hit = busy(c, k)(s[1]), any = c.sec.filter(x => x[0][0] === k), i = any.indexOf(any.find(x => x[0] === s[0])), w = cols(any.length), say = el.lastElementChild;
    el.querySelector('span').textContent = [any.length > 1 ? '' : s[0], (runs(s[1]).length > 1 ? brief([s]) : when(s[1])) || 'Hours not fixed', s[2] && 'room ' + s[2]].filter(Boolean).join(', '); say.textContent = hit ? 'Same time as ' + hit : s[3] || ''; say.classList.toggle('bad', !!hit);
    const pad = el.querySelector('.pad'); if (!pad) return; const e = pad.firstElementChild; e.style.transform = `translate(${i % w * 100}%,${Math.floor(i / w) * 100}%)`; e.style.setProperty('--h', c.tint); e.style.setProperty('--y', glow(c.tint));
    pad.querySelectorAll('button').forEach(b => { const me = b.dataset.pick === s[0]; b.setAttribute('aria-checked', me); b.tabIndex = me ? 0 : -1; });
  }
  function small(c) {
    const host = S.inside.querySelector('.tt'), g = ghosts(c, part), f = frame([...all, ...g]); f.lo = Math.min(f.lo, F.lo); f.hi = Math.max(f.hi, F.hi); f.n = Math.max(f.n, F.n, ...c.sec.flatMap(s => hours(s[1])).map(x => x[0] === 5 ? 6 : 5));
    if (!rowed) { host.style.height = '0px'; const all_ = parseFloat(getComputedStyle(S.sheet).maxHeight) || innerHeight * .9; rowed = all_ - S.sheet.scrollHeight - 26; host.style.height = ''; }
    grid(host, all, f, clamp(rowed / (f.hi - f.lo), 23, 38), c.code, g);
  }
  /* the name on the button: shortened a little if that is enough, else cut off at the edge */
  const brisk = c => { const r = Short.fit(c.name, c.code, Math.min(innerWidth, 520) - 140, 1, ruler(`650 17px ${getComputedStyle(S.sheet).fontFamily}`, 0)); return r.low ? c.name : r[0]; };
  const after = c => { const i = list.indexOf(c); return [...list.slice(i + 1), ...list.slice(0, i)].find(o => unset(o).length); };
  function lay(way = 0) {
    const c = it(), x = Plan.sem(Plan.here()).rows.find(r => r.c === on); if (!x) return S.close(); part = c && c.pick[part] ? part : c && (choices(c).find(k => ghosts(c, k).length) || choices(c)[0] || Object.keys(c.pick)[0]); const next = c && after(c);
    S.title.className = Plan.name(x).length > 32 ? 'long' : ''; S.title.innerHTML = `<small>${esc(on)}<i class="cr">${credits(x.u)}</i></small>${esc(Plan.name(x))}`;
    S.inside.innerHTML = `${c ? `<div class="tt mini_"></div><div class="pks">${Object.keys(KIND).filter(k => c.pick[k]).map(k => picker(c, k)).join('')}</div>` : `<p class="quiet">${Plan.loose(on) ? 'This one has no fixed hours, so it is not in the week.' : 'This one is not in the timetable, so it has no fixed hours.'}</p>`}<button class="pill solid onward" data-do="${next ? 'next' : 'done'}">${next ? 'Next: ' + esc(brisk(next)) : 'Done'}</button><div class="foot2"><button data-do="grades">Grades</button><button data-do="drop">Remove from ${Plan.here()}</button></div>`;
    if (!c) return; Object.keys(c.pick).forEach(k => tell(c, k)); rowed = 0; small(c);
    if (way) [S.title, ...S.inside.children].forEach((e, i) => anim(e, {opacity: 0, transform: `translateX(${way * 60}px)`}, SNAPPY, i * 26));
  }
  /* id null only looks: the other sections of that part come up, and nothing is set */
  function take(k, id) {
    const c = it(), was = part; part = k; if (id && (c.pick[k][0] !== id || !isSet(c, k))) { choose(on, k, id); gather(); } else if (was === k) return;
    const n = it(); glide(S.inside.querySelector('.tt'), () => small(n)); Object.keys(n.pick).forEach(q => tell(n, q)); S.inside.querySelectorAll('.pad').forEach(p => { const f = can(n, p.closest('.pk').dataset.k); p.querySelectorAll('button').forEach(b => b.classList.toggle('no', !!f(n.sec.find(s => s[0] === b.dataset.pick)))); });
  }
  function make() {
    const s = Sheet('secs', '', redo); let hold = null;
    const cell = (pad, e) => { const r = pad.getBoundingClientRect(), b = [...pad.querySelectorAll('button')], w = +pad.style.getPropertyValue('--w'), z = +pad.style.getPropertyValue('--z'); return b[clamp(Math.floor((e.clientX - r.left) / r.width * w), 0, w - 1) + w * clamp(Math.floor((e.clientY - r.top) / r.height * z), 0, z - 1)] || b.at(-1); };
    s.inside.addEventListener('pointerdown', e => { const pad = e.target.closest('.pad'); if (!pad) return; hold = {pad, k: pad.closest('.pk').dataset.k, x: e.clientX, on: false}; pad.setPointerCapture(e.pointerId); });
    s.inside.addEventListener('pointermove', e => { if (!hold) return; if (Math.abs(e.clientX - hold.x) > 7) hold.on = true; if (hold.on) take(hold.k, cell(hold.pad, e).dataset.pick); });
    s.inside.addEventListener('pointerup', e => { const h = hold; hold = null; if (h) take(h.k, cell(h.pad, e).dataset.pick); }); s.inside.addEventListener('pointercancel', () => { hold = null; });
    s.inside.addEventListener('keydown', e => { const b = e.target.closest('.pad button'), d = {ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1}[e.key]; if (!b || !(d || e.key === 'Enter' || e.key === ' ')) return; e.preventDefault(); const a = [...b.parentElement.querySelectorAll('button')], n = a[clamp(a.indexOf(b) + (d || 0), 0, a.length - 1)]; take(b.closest('.pk').dataset.k, n.dataset.pick); n.focus(); });
    s.inside.addEventListener('click', e => {
      const g = e.target.closest('.tg'), t = e.target.closest('.tc'), d = e.target.closest('[data-do]')?.dataset.do, c = it(), r = !e.detail && e.target.closest('.pad button'); if (g) return take(part, g.dataset.pick); /* a screen reader presses without a pointer */ if (r) return take(r.closest('.pk').dataset.k, r.dataset.pick);
      if (t) { if (t.dataset.c === on) { if (choices(c).includes(t.dataset.k)) take(t.dataset.k, null); return; } const way = Math.sign(list.findIndex(x => x.code === t.dataset.c) - list.indexOf(c)); on = t.dataset.c; part = t.dataset.k; return lay(way); }
      /* going on means the ones shown are right */
      if (d === 'next' || d === 'done') { if (c) for (const k of unset(c)) choose(on, k, c.pick[k][0]); gather(); if (d === 'done') return s.close(); on = after(it()).code; part = null; return lay(1); }
      if (d === 'grades') { const code = on; s.close(); setTimeout(() => openCourse(Plan.real(code)?.code || code), 270); } if (d === 'drop') { Plan.drop(on); s.close(); }
    });
    return s;
  }
  function secs(code, k = null) { S ??= make(); on = code; part = k; S.open(); lay(); }

  const events = {
    click(e) {
      const q = s => e.target.closest(s), t = q('.tc'), ln = q('.ln[data-c]'), slot = q('[data-slot]'), take_ = q('[data-take]'), h = q('#myhits button');
      if (t) return secs(t.dataset.c, t.dataset.k); if (ln) return secs(ln.dataset.c); if (h) return add(found[+h.dataset.n]); if (q('#snap')) return Photo.open();
      if (q('#setsec')) return secs((list.find(c => unset(c).length) || list.find(c => choices(c).length)).code); if (slot) { const i = +slot.dataset.slot; aim(i, Plan.sem(Plan.here()).rows[i].k); return $('myadd').focus({preventScroll: true}); }
      if (take_) { Plan.enrol(take_.dataset.take, Plan.here(), +take_.dataset.row); return redo(); }
    },
    keydown(e) { if (e.target.id !== 'myadd') return; if (e.key === 'Enter') { e.preventDefault(); if (e.target.value.trim() && found[0]) add(found[0]); else { $('myhits').hidden = true; e.target.blur(); } } if (e.key === 'Escape') { $('myhits').hidden = true; aim(-1); } },
    focusin(e) { if (e.target.id !== 'myadd') return; hits(); if (matchMedia('(pointer:coarse)').matches) { $('tt').classList.add('typing'); $('myaddbox').scrollIntoView({block: 'start', behavior: calm() ? 'auto' : 'smooth'}); } },
    focusout(e) { if (e.target.id === 'myadd') setTimeout(() => { $('tt')?.classList.remove('typing'); if ($('myadd') && !$('myadd').value && $('myhits').hidden) aim(-1); }, 250); }, input(e) { if (e.target.id === 'myadd') hits(); }
  };
  document.addEventListener('pointerdown', e => { const h = $('myhits'); if ($('tt') && h && !h.hidden && !e.target.closest('#myhits,#myaddbox')) { h.hidden = true; aim(-1); } });
  /* the class that is on moves along by itself */
  let shown = ''; const tick = () => { if (document.hidden || !$('tgrid') || S?.box.open || !T || T.stale) return; const d = Plan.today(), k = Calendar.kit.now() + '.' + d.getHours() + (d.getMinutes() < 50); if (k !== shown) { shown = k; draw(); } }; setInterval(tick, 3e4); document.addEventListener('visibilitychange', tick);

  return {
    title: 'Timetable',
    /* for the picture */
    get() { gather(); return {all, F, unset: list.reduce((n, c) => n + unset(c).length, 0)}; }, ruler,
    show(body) {
      const root = document.createElement('div'); root.id = 'tt'; body.append(root); for (const k in events) root.addEventListener(k, events[k]);
      const go = () => { if (!root.isConnected) return; if (Plan.me.y) return main(root); root.remove(); Semester.ask(body); }; if (Plan.ready && Plan.table) return go(); Promise.all([Plan.load(), Plan.loadTable()]).then(() => { go(); if (root.isConnected) Week.enter(0); });
    },
    enter(dx) {
      if (!$('tgrid')) return $('who') && Semester.enter(dx); const box = $('tgrid'); [...box.querySelectorAll('.tdays span')].forEach((e, i) => anim(e, {opacity: 0, transform: `translate(${dx}px,${dx ? 0 : 20}px)`}, SNAPPY, i * 30)); box.querySelectorAll('.th').forEach((e, i) => anim(e, {opacity: 0, transform: 'translateX(-10px)'}, SNAPPY, i * 24));
      box.querySelectorAll('.tc').forEach(e => { const s = e.style, d = +s.getPropertyValue('--d'), a = +s.getPropertyValue('--a'); anim(e, {opacity: 0, transform: `translate(${dx * .6}px,${dx ? 0 : 34}px) scale(.7)`}, BOUNCY, 40 + d * 46 + a * 24); }); [$('tacts'), $('tlist'), $('myaddbox')].forEach((e, i) => anim(e, {opacity: 0, transform: `translate(${dx}px,${dx ? 0 : 50}px)`}, BOUNCY, 160 + i * 50));
    }
  };
})();
