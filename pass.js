/* The same details on a second device. There is no account and no server: they travel inside a code to scan, or a link.
   In the link they come after the #, a part that browsers keep to themselves and do not send to the website. */
const Pass = (() => {
  const box = $('mv'), sheet = $('mvs'), frame = $('frame'), KEY = 'prism-plan', GRADES = 'abcdefghi';
  let way = 'show', live = null, timer = 0, closing = false, lib = null, link = '', waiting = null;

  /* ---- packing. A course is "BIO F311", and after it only "312" while the department stays the same; then the grade, a to i,
     *4 if the credits differ from the usual ones, and ~h for an elective slot. Everything read back is checked. ---- */
  const usual = c => c ? Plan.units(c.split('|')[0]) : 3, CODE = /^([A-Z]{2,6} [A-Z]{1,3})(\d{3}[A-Z]?)$/, NAME = /^[A-Z]{2,6} [A-Z]{1,3}\d{3}[A-Z]?(-\d)?$/;
  const ROW = /^(?:"([^",]{3,80})"|([A-Z]{2,6} [A-Z]{1,3})?(\d{3}[A-Z]?))?([a-i])?(?:\*(\d{1,2}))?(?:~(h|oh|o|d|d1|d2))?$/;
  function press(rows) {
    let head = ''; return rows.map(([c, u, g, k]) => { const m = CODE.exec(c); let s = c ? `"${c}"` : ''; if (m) { s = (m[1] === head ? '' : m[1]) + m[2]; head = m[1]; } return s + (g == null ? '' : GRADES[g]) + (u == null || u === usual(c) ? '' : '*' + u) + (k ? '~' + k : ''); }).join(',');
  }
  function raise(s) {
    let head = ''; return !s ? [] : s.split(',').map(x => { const m = ROW.exec(x); if (!m || (m[1] && !m[1].split('|').every(c => NAME.test(c)))) throw Error('course'); head = m[2] || head; if (m[3] && !head) throw Error('course'); const c = m[1] || (m[3] ? head + m[3] : ''); return [c, m[5] ? +m[5] : usual(c), m[4] ? GRADES.indexOf(m[4]) : null, ...(m[6] ? [m[6]] : [])]; });
  }
  const pairs = (o, f) => Object.entries(o || {}).map(([k, v]) => k + ':' + f(v)).join(','), unpair = (s, ok, f) => Object.fromEntries((s || '').split(',').filter(Boolean).map(x => x.split(/:(?=[^:]*$)/)).filter(([k, v]) => ok.test(k) && v).map(([k, v]) => [k, f(v)]).filter(x => x[1] != null));
  const text = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const through = async (b, stream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(stream)).arrayBuffer());

  const parts = o => pairs(o, t => Object.values(t).join('.')), unparts = s => unpair(s, NAME, v => Object.fromEntries(v.split('.').filter(x => /^[LTP]\d{1,2}(E\d)?$/.test(x)).map(x => [x[0], x])));
  async function pack() {
    const me = Plan.me; if (!me.id) { me.id = Math.random().toString(36).slice(2, 8); store.set(KEY, me); }
    const a = [1, me.id, me.y || 0, me.b.join(' '), picks.join(' ') === me.b.join(' ') ? 0 : picks.join(' '), me.minor || 0, me.goal ?? 0, me.by || 0,
      Object.entries(me.s).map(([id, s]) => s.off ? [id] : [id, press(s.r || []), s.s ?? 0, s.c ?? 0, s.u ?? 0]),
      parts(me.t), pairs(me.as, k => k), me.d.map(o => o.at == null ? [o.t, o.on] : [o.t, o.on, o.at]), press([...saved].map(c => [c, null, null])), pairs(me.m, m => m.join('/')), pairs(me.e, t => t.toString(36)),
      /* the sections that are still a guess, so both devices show the same week */ parts(Calendar.kit.guess)];
    const raw = new TextEncoder().encode(JSON.stringify(a)); try { return '1' + text(await through(raw, new CompressionStream('deflate-raw'))); } catch { return '0' + text(raw); }
  }
  async function unpack(p) {
    let raw = bytes(p.slice(1)); if (p[0] === '1') raw = await through(raw, new DecompressionStream('deflate-raw')); const a = JSON.parse(new TextDecoder().decode(raw)); if (a[0] !== 1) throw Error('version');
    const num = (v, top) => typeof v === 'number' && v > 0 && v <= top ? v : null, known = s => String(s || '').split(' ').filter(d => NAMES[d]), TERM = /^([1-6]-[12]|S[1-6]|PS)$/;
    const me = {id: String(a[1]).slice(0, 8), y: num(a[2], 2100), b: known(a[3]).slice(0, 2), minor: Plan.minors.includes(a[5]) ? a[5] : null, goal: num(a[6], 10), by: TERM.test(a[7]) ? a[7] : null, s: {}, t: unparts(a[9]),
      as: unpair(a[10], NAME, v => /^(h|o|d|d1|d2|x)$/.test(v) ? v : null), d: (a[11] || []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x[1])).map(([t, on, at]) => ({t: String(t).slice(0, 60), on, ...(num(at, 24) ? {at} : {})})), m: unpair(a[13], NAME, v => { const m = v.split('/').map(Number); return m.length === 2 && m.every(n => n >= 0 && n < 1000) ? m : null; }), e: unpair(a[14], /^(who|goal|minor|as|t|d|m|s[\w-]{2,3})$/, v => parseInt(v, 36) || null)};
    for (const [id, r, s, c, u] of a[8]) if (TERM.test(id)) me.s[id] = r == null ? {off: 1} : {r: raise(r), ...(num(s, 10) ? {s} : {}), ...(num(c, 10) ? {c} : {}), ...(num(u, 500) ? {u} : {})};
    return {me, followed: a[4] ? known(a[4]) : me.b, stars: raise(a[12]).map(r => r[0]), guess: unparts(a[15])};
  }

  /* ---- the code itself ---- */
  const reader = () => lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'qr.js' + (window.REL ? REL.qr : ''); s.onload = () => ok(window.QR); s.onerror = () => { lib = null; no(Error('qr')); }; document.head.append(s); });
  function paint(cv, m) {
    const n = m.length, k = Math.max(3, Math.floor(300 * Math.min(3, devicePixelRatio || 1) / n)), g = cv.getContext('2d'), eye = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7); cv.width = cv.height = n * k; g.fillStyle = '#fff'; g.fillRect(0, 0, n * k, n * k); g.fillStyle = '#0c0c10';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x] && !eye(x, y)) { let e = x; while (e + 1 < n && m[y][e + 1] && !eye(e + 1, y)) e++; g.fillRect(x * k, y * k, (e - x + 1) * k, k); x = e; }
    for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) for (const [o, s, r, c] of [[0, 7, 2.1, '#0c0c10'], [1, 5, 1.25, '#fff'], [2, 3, .9, '#0c0c10']]) { g.fillStyle = c; g.beginPath(); g.roundRect((x + o) * k, (y + o) * k, s * k, s * k, r * k); g.fill(); }
  }

  /* ---- the sheet ---- */
  const say = (t, bad) => { $('mvp').innerHTML = t; $('mvp').classList.toggle('bad', !!bad); };
  const ICON = '<svg viewBox="0 0 24 24" aria-label="this button"><path d="M5 15.500V7.300A1.800 1.800 0 0 1 6.800 5.500h10.400A1.800 1.800 0 0 1 19 7.300v1M2.500 18.500h10"/><rect x="15" y="11" width="6.500" height="10" rx="1.700"/></svg>';
  const buttons = (...a) => { $('mva').innerHTML = a.filter(Boolean).map(([id, t, solid]) => `<button class="pill${solid ? ' solid' : ''}" data-do="${id}">${t}</button>`).join(''); };
  const has = () => !!(Plan.me.y || picks.length || saved.size);
  function halt() { clearTimeout(timer); live?.getTracks().forEach(t => t.stop()); live = null; }
  function turn(w, quiet) {
    halt(); way = w; waiting = null; $('mvseg').hidden = !(w === 'show' || w === 'scan'); $('mvseg').querySelectorAll('button').forEach(b => { b.setAttribute('aria-selected', b.dataset.w === w); b.disabled = b.dataset.w === 'show' && !has(); }); thumb($('mvseg'), quiet); frame.className = w; $('mva').innerHTML = '';
    if (w === 'show') show(); else if (w === 'scan') scan(); if (!quiet) anim(frame, {opacity: 0, transform: 'scale(.9)'}, SNAPPY);
  }
  async function show() {
    link = '';     frame.innerHTML = '<canvas aria-label="Code with your details" role="img"></canvas>'; say(`On your other device, tap ${ICON} under Semester and choose Scan code. It holds your grades, so show it to your own devices only.`);
    buttons(['send', matchMedia('(pointer:coarse)').matches && navigator.share ? 'Send as a link' : 'Copy as a link']);
    try { await Plan.load(); link = HOME + '#d=' + await pack(); const q = await reader(); if (way === 'show') paint(frame.firstElementChild, q.draw(link)); } catch { say('The code did not load. Copy the link instead.', true); }
  }
  function scan() {
    frame.innerHTML = '<video playsinline muted></video><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M9 25v-7a9 9 0 0 1 9-9h7M75 9h7a9 9 0 0 1 9 9v7M91 75v7a9 9 0 0 1-9 9h-7M25 91h-7a9 9 0 0 1-9-9v-7"/></svg><button class="pill solid" data-do="cam">Open camera</button>'; say('Point it at the code on your other device.');
    $('mva').innerHTML = `<label class="glass"><input id="mvin" type="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Or paste the link" aria-label="Paste the link">${navigator.clipboard?.readText ? '<button data-do="paste">Paste</button>' : ''}</label>`;
  }
  async function camera() {
    const v = frame.querySelector('video'), b = frame.querySelector('button'); b.hidden = true;
    try { live = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 960}}, audio: false}); }
    catch (e) { b.hidden = false; return say(e?.name === 'NotAllowedError' ? 'The camera is blocked for this site. Allow it, or paste the link.' : 'There is no camera to use here. Paste the link instead.', true); }
    if (way !== 'scan' || !box.open) return halt(); v.classList.toggle('flip', live.getVideoTracks()[0].getSettings().facingMode !== 'environment'); v.srcObject = live; await v.play().catch(() => {}); say('Point it at the code on your other device.');
    let find = null; try { if ((await window.BarcodeDetector?.getSupportedFormats())?.includes('qr_code')) { const d = new BarcodeDetector({formats: ['qr_code']}); find = async c => (await d.detect(c))[0]?.rawValue; } } catch {}
    const q = await reader().catch(() => null); if (!find && !q) return say('The reader did not load. Paste the link instead.', true);
    const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true});
    const look = async () => {
      if (!live) return; const w = v.videoWidth, h = v.videoHeight, s = Math.min(w, h); let t = null;
      if (s) { c.width = c.height = Math.min(s, 1080); g.drawImage(v, (w - s) / 2, (h - s) / 2, s, s, 0, 0, c.width, c.width); try { t = find ? await find(c) : q.read(g.getImageData(0, 0, c.width, c.width)); } catch { find = null; } }
      if (!live) return; if (t && found(t)) return; timer = setTimeout(look, 70);
    };
    look();
  }
  function found(t) { const m = /#d=([\w-]{8,})/.exec(t); if (!m) { say("That is not a code from Beti's Grades.", true); return false; } receive(m[1]); return true; }

  /* ---- taking them in ---- */
  const plain = r => { const s = Plan.peek(r); return s.at != null ? `CGPA ${s.at.toFixed(2)} from ${s.n} course${s.n === 1 ? '' : 's'}` : 'no grades yet'; };
  async function receive(p) {
    open_('take'); frame.innerHTML = ''; say(''); await Plan.load(); let r; try { r = await unpack(p); } catch (e) { frame.className = 'none'; say(e.message === 'version' ? 'This code is from a newer version of the site. Reopen this page, then scan again.' : 'Part of that link is missing. Copy it again on your other device.', true); return buttons(['again', 'Scan again', 1]); }
    const me = Plan.me, mine = !!me.y, same = mine && me.id === r.me.id; if (!mine || same) return land(r, same);
    /* somebody else's, or this student's own before the two devices met */
    waiting = r; frame.className = 'ask'; const alike = me.y === r.me.y && me.b.join() === r.me.b.join(); frame.innerHTML = `<div><small>Coming in</small><b>${esc(who(r.me))}</b><span>${plain(r.me)}</span></div><div><small>Here now</small><b>${esc(who(me))}</b><span>${plain(me)}</span></div>`;
    say(alike ? 'Combine keeps, for each semester, whichever was changed last.' : 'Replacing them cannot be undone.'); buttons(alike ? ['both', 'Combine', 1] : ['keep', 'Keep the ones here', 1], ['swap', alike ? 'Use the ones coming in' : 'Replace the ones here'], alike && ['keep', 'Keep the ones here']);
  }
  const who = m => m.b.length ? `${m.b.map(d => NAMES[d]).join(' + ')}, ${m.y}` : String(m.y || '');
  function land(r, both) {
    const e = Plan.me.e || {}, ahead = both && Object.keys(e).some(k => e[k] > (r.me.e[k] || 0)); Plan.take(r.me, both); Calendar.kit.expect(r.guess);
    if (!both || !picks.length) { const f = r.followed.filter(d => depts.includes(d)); if (f.length) { picks = f; store.set('prism-branches', picks); } } saved = new Set([...(both ? saved : []), ...r.stars.filter(c => byCode[c])]); store.set('prism-saved', [...saved]);
    editing = false; pane = 0; render(); const s = Plan.peek(Plan.me), app = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
    $('mvseg').hidden = true; frame.className = 'done'; frame.innerHTML = `<b class="n">${s.at != null ? s.at.toFixed(2) : esc(who(Plan.me))}</b>${s.at != null ? `<span>CGPA from ${s.n} course${s.n === 1 ? '' : 's'}</span>` : ''}`; anim(frame, {opacity: 0, transform: 'scale(.7)'}, BOUNCY);
    say(`Your details are on this device now.${ahead ? ' It also had newer changes of its own: show its code to the other one to copy them back.' : ''}${app ? ' If you use the app on your Home Screen, scan the code from inside it too.' : ''}`); buttons(['done', 'Done', 1], ahead && ['back', 'Show its code']);
  }

  /* ---- opening and closing ---- */
  function open_(w) {
    const shut = !box.open; if (shut || closing) {
      closing = false; box.classList.remove('closing'); sheet.getAnimations().forEach(a => a.cancel()); sheet.style.transform = ''; Light.run(false); Figure.run(false); depth.go(1);
      if (shut) { box.showModal(); document.activeElement?.blur(); sheet.scrollTop = 0; if (!calm()) sheet.animate([{transform: 'translateY(100%)'}, {transform: 'none'}], {duration: SMOOTH.duration, easing: SMOOTH.easing}); }
    }
    turn(w, true);
  }
  function close(y = 0) {
    if (!box.open || closing) return; closing = true; halt(); box.classList.add('closing'); depth.go(0); Light.run(true); Figure.run(true);
    const end = () => { if (!closing) return; closing = false; box.close(); box.classList.remove('closing'); fresh(); sheet.getAnimations().forEach(a => a.cancel()); sheet.style.transform = ''; frame.innerHTML = ''; }; if (calm()) return end();
    sheet.animate([{transform: `translateY(${y}px)`}, {transform: 'translateY(105%)'}], {duration: 250, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards'}).onfinish = end; setTimeout(end, 400);
  }
  $('pair').addEventListener('click', () => open_(has() ? 'show' : 'scan')); $('mvx').addEventListener('click', () => close()); box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  $('mvseg').addEventListener('click', e => { const w = e.target.dataset.w; if (w && w !== way) turn(w); });
  box.addEventListener('click', async e => {
    if (e.target === box) return close(); const b = e.target.closest('[data-do]'), d = b?.dataset.do; if (!d) return;
    if (d === 'cam') return camera(); if (d === 'send') return link && send(b, {title: "Beti's Grades", url: link}); if (d === 'again') return turn('scan'); if (d === 'back') return turn('show'); if (d === 'done' || d === 'keep') return close();
    if (d === 'paste') { try { const t = await navigator.clipboard.readText(); $('mvin').value = t; found(t); } catch { $('mvin').focus(); } return; } if (waiting) { const r = waiting; waiting = null; land(r, d === 'both'); }
  });
  box.addEventListener('input', e => { if (e.target.id === 'mvin' && e.target.value.trim().length > 20) found(e.target.value); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && live) turn('scan', true); });
  pullable(sheet, close, () => closing);
  return {receive, open: open_, pack, unpack};
})();
