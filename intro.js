/* Opening: the logo's orb hops off the B, writes "eti", crosses the t and lands as the dot on the i; then the word
   flies into the header. Everything is a baked image moved with transform and opacity, and the whole timeline is
   handed to the browser's compositor at once, so nothing the page does can make it stutter. */
betiArt();
/* The opening sound: drops of water that fall with the strokes of the logo. Browsers keep a page quiet until it is touched (iPhones
   always, others unless the site is installed), so then the logo waits a moment for a tap, and a tap while it draws works too. */
const Sound = (() => {
  const Ctx = window.AudioContext || window.webkitAudioContext, SRC = 'beti/hello.mp3' + (window.REL ? REL.sound : '');
  let on = true, ctx, tape, now, clock;      /* clock: seconds into the drawing, while there is still something to play */
  try { on = localStorage.getItem('prism-sound') !== 'false'; } catch {}
  const live = () => ctx?.state === 'running';
  function load() {
    if (ctx || !Ctx) return;
    ctx = new Ctx(); ctx.onstatechange = sync;
    fetch(SRC).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).then(b => { tape = b; sync(); }).catch(() => {});
  }
  function start(t) {
    hush(.1);
    const s = ctx.createBufferSource(), g = ctx.createGain(), at = ctx.currentTime, from = Math.max(0, t + (ctx.outputLatency || 0));
    s.buffer = tape; s.connect(g).connect(ctx.destination);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + (from > .1 ? .06 : .004)); s.start(at, from); now = {s, g};
    s.onended = () => { if (now?.s === s) { now = null; ctx.suspend(); claim('ambient'); } };
  }
  function hush(t = .15) {
    if (!now) return; const {s, g} = now, at = ctx.currentTime; now = null;
    g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(g.gain.value, at); g.gain.linearRampToValueAtTime(0, at + t); s.stop(at + t);
  }
  /* a tap that asks for the sound plays it even with an iPhone's silent switch on, like a video does; other apps' music is only paused for it */
  const claim = v => { try { navigator.audioSession.type = v; } catch {} };
  function sync() { if (on && tape && clock && live()) { const t = clock(); clock = null; start(t); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clock = null; hush(.1); } });
  if (on) load();
  return {
    get on() { return on; }, hush,
    follow(c) { clock = c; sync(); },
    jump(t) { if (now) start(t); },
    over() { clock = null; if (!now && live()) ctx.suspend(); },
    /* true while a tap is all that is missing */
    get held() { return !!(on && ctx && !live()); },
    /* only inside a tap: settles once the sound can start, or after a moment without it */
    wake() { if (!on || !ctx || live()) return null; claim('playback'); return Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]); },
    set(v) { on = v; try { localStorage.setItem('prism-sound', v); } catch {} if (!v) return hush(); load(); claim('playback'); ctx?.resume().catch(() => {}); clock = () => 0; sync(); }
  };
})();
const PATH = {"keys":[[0,200,204,1.263],[16,200.1,211.7,1.261],[33,200.4,216.5,1.254],[50,200.9,218.6,1.242],[66,201.5,218.3,1.227],[82,202.2,215.7,1.21],[99,203.0,211.1,1.189],[115,203.9,204.7,1.166],[132,204.9,196.8,1.142],[148,206.0,187.5,1.117],[165,207.0,177.0,1.092],[182,208.0,165.6,1.066],[198,209.1,153.6,1.041],[214,210.1,141.0,1.017],[231,211.0,128.2,0.994],[248,211.8,115.3,0.974],[264,212.5,102.6,0.956],[280,213.1,90.3,0.941],[297,213.6,78.6,0.93],[314,213.9,67.8,0.922],[330,214.0,58.0,0.92],[346,225.5,63.1,0.92],[363,237.3,68.9,0.92],[380,249.2,78.0,0.92],[396,260.3,91.2,0.92],[412,257.7,109.8,0.92],[429,242.0,120.6,0.92],[446,222.1,113.4,0.92],[462,208.4,95.5,0.92],[478,201.7,73.8,0.92],[495,200.7,50.5,0.92],[512,206.2,27.9,0.92],[528,219.7,9.8,0.92],[544,239.5,-0.1,0.92],[561,259.9,6.1,0.92],[578,276.4,18.0,0.92],[594,288.3,33.0,0.92],[610,297.5,47.8,0.92],[627,304.9,60.8,0.92],[644,310.6,72.7,0.92],[660,315.1,82.2,0.92],[676,317.0,102.9,0.92],[691,319.6,127.4,0.92],[707,323.1,153.6,0.92],[723,326.9,177.4,0.92],[739,330.4,195.0,0.92],[754,333.0,202.5,0.92],[770,334.0,196.0,0.92],[787,331.9,184.2,0.92],[803,329.6,171.8,0.92],[820,326.9,157.0,0.92],[837,324.1,140.5,0.92],[853,320.9,122.2,0.92],[870,317.6,102.6,0.92],[887,315.1,81.8,0.92],[903,313.4,60.3,0.92],[920,313.2,38.7,0.92],[937,320.3,17.9,0.92],[953,334.3,2.5,0.92],[970,354.3,2.4,0.92],[987,370.0,14.3,0.92],[1003,382.3,28.2,0.92],[1020,390.9,42.6,0.92],[1037,397.9,55.9,0.92],[1053,403.4,67.2,0.92],[1070,407.3,76.4,0.92],[1088,409.9,89.9,0.92],[1105,414.0,102.0,0.92],[1122,418.1,109.1,0.92],[1140,420.0,106.0,0.92],[1156,417.6,95.5,0.92],[1172,414.7,83.8,0.92],[1188,411.9,69.7,0.92],[1205,410.4,53.6,0.92],[1221,410.0,36.2,0.92],[1237,414.1,18.3,0.92],[1253,426.5,4.7,0.92],[1269,443.7,-0.6,0.92],[1285,459.5,6.2,0.92],[1302,472.2,16.1,0.92],[1318,481.3,27.2,0.92],[1334,488.0,37.2,0.92],[1350,492.9,44.5,0.92],[1366,490.6,68.4,0.92],[1382,481.1,89.8,0.92],[1398,466.7,109.6,0.92],[1415,448.4,127.6,0.92],[1431,427.3,143.1,0.92],[1447,404.6,155.8,0.92],[1463,381.4,165.3,0.92],[1479,358.7,171.0,0.92],[1495,337.6,172.5,0.92],[1512,319.3,169.5,0.92],[1528,304.9,161.3,0.92],[1544,295.4,147.6,0.92],[1560,292.0,128.0,0.92],[1577,300.9,129.1,0.92],[1594,311.6,130.5,0.92],[1611,324.1,132.3,0.92],[1629,337.0,135.0,0.92],[1646,349.2,138.1,0.92],[1663,359.7,140.8,0.92],[1680,366.4,142.6,0.92],[1696,368.9,158.6,0.921],[1713,371.5,172.3,0.924],[1729,375.6,184.1,0.929],[1746,380.7,193.7,0.936],[1762,386.7,201.2,0.943],[1779,393.2,206.5,0.951],[1795,400.0,209.5,0.96],[1811,406.8,210.1,0.969],[1828,413.3,208.3,0.977],[1844,419.3,204.0,0.984],[1861,424.4,197.1,0.991],[1877,428.5,187.5,0.996],[1894,431.1,175.1,0.999],[1910,432.0,160.0,1.0]],"ink":[[541,390,106,84,0,0,350],[604,359,95,89,108,0,380],[634,296,72,105,205,0,405],[588,275,101,69,279,0,428],[532,281,89,91,382,0,449],[511,331,81,89,473,0,469],[509,398,65,83,556,0,488],[510,461,80,89,623,0,508],[532,505,89,94,705,0,528],[585,532,98,71,796,0,548],[646,502,94,91,896,0,569],[687,456,90,97,992,0,593],[718,360,106,138,1084,0,629],[791,113,74,99,0,140,791],[781,189,74,82,76,140,822],[770,249,74,82,152,140,848],[762,309,72,80,228,140,872],[757,371,68,78,302,140,893],[756,432,66,84,372,140,915],[758,490,87,90,440,140,936],[792,529,100,76,529,140,957],[858,508,90,93,631,140,979],[895,464,91,96,723,140,1004],[926,373,100,131,816,140,1040],[977,311,77,99,918,140,1162],[970,385,71,81,997,140,1193],[970,450,66,85,1070,140,1219],[973,507,88,88,0,273,1244],[1019,536,100,69,90,273,1268],[1080,504,94,92,192,273,1293],[1120,443,95,110,288,273,1326],[715,252,97,68,385,273,1587],[792,229,143,84,484,273,1637]]};
const Intro = (() => {
  const $$ = s => document.querySelector('#intro ' + s), box = document.getElementById('intro'), brand = document.getElementById('brand');
  const fly = $$('.fly'), word = $$('.word'), cam = $$('.cam'), orb = $$('.orb'), ink = new Image(); ink.src = ART + 'ink.webp' + (window.REL ? REL.art : '');
  const T0 = 640, RATE = .84, PEN = PATH.keys.at(-1)[0] * RATE, END = T0 + PEN, OUT = END + 760, FLY = 700, PX = 2.2;
  let resized = 0, seen = true, lead = null; const pos = () => lead ? lead.currentTime ?? 0 : -1;
  addEventListener('resize', () => resized = performance.now());
  const io = new IntersectionObserver(e => seen = e.at(-1).isIntersecting); io.observe(box);
  Light.spread(1, true);

  /* wait until the page is loaded, on screen, no longer resizing, and drawing steady frames */
  const settled = () => new Promise(done => {
    let good = 0, last = performance.now(), t0 = last;
    const look = now => {
      const dt = now - last; last = now;
      if (document.hidden || !seen) { good = 0; t0 = now; } else good = dt < 45 && now - resized > 280 ? good + 1 : 0;
      if ((good >= 6 && now - t0 > 320) || now - t0 > 3000) done(); else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const gone = () => { Sound.over(); io.disconnect(); box.remove(); document.documentElement.classList.remove('pre'); Light.spread(0); };

  /* a tap on the logo brings the sound in if the browser held it back; any other tap skips ahead */
  let skip = () => {}, touched = null;
  box.addEventListener('click', e => { if (touched) return touched(); if ((!lead || e.target.closest('.word')) && pos() < END && Sound.wake()) return ignored(0); if (pos() < OUT) skip(); });
  /* still water: the logo rests on it until a tap lets the sound in. Left alone it goes on in silence, and after two such openings it stops waiting */
  const IGNORED = 'prism-quiet', ignored = n => { try { return n == null ? +localStorage.getItem(IGNORED) || 0 : localStorage.setItem(IGNORED, n); } catch { return n == null ? 2 : 0; } };
  const wait = ring => new Promise(done => {
    box.classList.add('wait'); const rings = [setTimeout(ring, 120), setInterval(ring, 1150)];
    const end = tapped => { touched = null; clearTimeout(late); clearTimeout(rings[0]); clearInterval(rings[1]); ignored(tapped ? 0 : ignored() + 1); box.classList.remove('wait'); done(tapped); };
    const late = setTimeout(end, 2600, false); touched = () => { touched = () => {}; clearTimeout(late); Sound.wake()?.then(() => end(true)) ?? end(false); };
  });

  async function play(reveal) {
    try {
      if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, {once: true}));
      await Promise.all([ink, brand.firstElementChild, ...box.querySelectorAll('img')].map(i => i.decode()));
    } catch { gone(); return; }
    const W = word.offsetWidth, H = word.offsetHeight, u = W / 585;
    /* the writing, cut into short overlapping pieces */
    const bits = PATH.ink.map(([x, y, w, h, sx, sy]) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(ink, sx, sy, w, h, 0, 0, w, h);
      c.style.cssText = `left:${x / PX * u}px;top:${y / PX * u}px;width:${w / PX * u}px;height:${h / PX * u}px`; cam.insertBefore(c, $$('.eti')); return c;
    });
    await Promise.all([settled(), window.fresh]);   /* fresh: the website's check for a newer release */
    if (still()) { box.classList.add('rest'); Sound.follow(() => END / 1000 - .01); setTimeout(() => Sound.hush(.7), 700); setTimeout(gone, 1100); return; }
    let waited = false;
    const S = Math.min(1.75, 1.5 * 390 / Math.min(innerWidth, 440) * Math.min(1, innerWidth / 390)), at = (x, y, sx, sy = sx) => `translate(${((x + 11) * u).toFixed(2)}px,${((226 - y) * u).toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
    const near = `translate(${W / 2 - 147 * u * S}px,${H / 2 - 155 * u * S}px) scale(${S})`, ripple = (ms, x, y) => setTimeout(() => { if (!box.isConnected) return; const r = word.getBoundingClientRect(); Light.drop(r.left + (x + 45) * u, r.top + (260 - y) * u); }, ms);
    if (Sound.held && ignored() < 2) {
      cam.style.transform = near; orb.style.transform = at(PATH.keys[0][1], PATH.keys[0][2], 1);
      waited = true; await wait(() => { const r = $$('.logo').getBoundingClientRect(); Light.drop(r.left + r.width / 2, r.top + r.height * .6); });
      cam.style.transform = orb.style.transform = ''; if (word.offsetWidth !== W) { gone(); return; }   /* the writing was cut for the old size */
    }
    const all = [], add = (el, frames, o) => { const a = el.animate(frames, {fill: 'both', ...o}); all.push(a); return a; };
    const spring = (a, k, w) => Array.from({length: 49}, (_, i) => 1 - a * Math.exp(-k * i / 60) * Math.cos(w * i / 60));
    /* the logo arrives, or if it has been waiting, gives under the first drop */
    const pop = waited ? Array.from({length: 49}, (_, i) => 1 - .3 * Math.exp(-7 * i / 60) * Math.sin(15 * i / 60)) : spring(.45, 7, 15);
    add(word, pop.map((v, i, l) => ({transform: `scale(${i === l.length - 1 ? 1 : v.toFixed(4)})`})), {duration: 800});
    if (!waited) add(word, [{opacity: 0}, {opacity: 1}], {duration: 180});
    /* the view pulls back from the logo to the whole word */
    add(cam, [{transform: near}, {transform: 'translate(0px,0px) scale(1)'}], {duration: 760, delay: T0 - 40, easing: 'cubic-bezier(.6,0,.18,1)'});
    /* the orb: crouch, hop, write, cross, land */
    const k = 19 / 24, K = PATH.keys, first = K[0], last = K.at(-1), total = END + 700, key = (ms, transform) => ({offset: Math.min(1, ms / total), transform});
    const tour = [key(0, at(first[1], first[2], 1)), key(T0 - 170, at(first[1], first[2], 1)), key(T0 - 60, at(first[1], first[2] - 7, 1.2, .74)), ...K.map(([t, x, y, r], i) => key(T0 + t * RATE, at(x, y, r * k * (i && i < 9 ? .92 : 1), r * k * (i && i < 9 ? 1.1 : 1))))];
    for (let i = 1; i <= 42; i++) { const t = i / 60, d = Math.exp(-7 * t) * Math.sin(20 * t) * .5; tour.push(key(END + t * 1000, at(last[1], last[2] - d * 7, k * (1 + d), k * (1 - d)))); }
    tour.at(-1).transform = at(last[1], last[2], k);
    add(orb, tour, {duration: total});
    PATH.ink.forEach((p, i) => add(bits[i], [{opacity: 0}, {opacity: 1}], {duration: 40, delay: T0 + p[6] * RATE + 4}));
    /* the logo's B hands over to the word's B */
    add($$('.B'), [{opacity: 0}, {opacity: 1}], {duration: PEN * .6, delay: T0 + PEN * .12, easing: 'ease-in-out'});
    add($$('.logo'), [{opacity: 1}, {opacity: 0}], {duration: 60, delay: T0 + PEN * .74});
    add($$('.eti'), [{opacity: 0}, {opacity: 1}], {duration: 200, delay: END - 180});
    add($$('.glow'), [{opacity: 0}, {opacity: 1}, {opacity: 0}], {duration: 780, delay: END + 40, easing: 'ease-in-out'});
    ripple(60, 247, 105); ripple(END, last[1], last[2]);
    /* fly into the header */
    const f = word.getBoundingClientRect(), b = brand.firstElementChild.getBoundingClientRect(), cx = f.left + f.width / 2, cy = f.top + f.height / 2;
    add(fly, [{transform: 'translate(0px,0px) scale(1)'}, {transform: `translate(${b.left + b.width / 2 - cx}px,${b.top + b.height / 2 - cy}px) scale(${b.width / W})`}], {duration: FLY, delay: OUT, easing: 'cubic-bezier(.62,0,.12,1)'});
    add(fly, [{opacity: 1}, {opacity: 0}], {duration: 90, delay: OUT + FLY - 40}).onfinish = gone;
    add(brand.firstElementChild, [{opacity: 0}, {opacity: 1}], {duration: 90, delay: OUT + FLY - 90, fill: 'backwards'});
    add(brand.lastElementChild, [{opacity: 0, transform: 'translateX(-14px)'}, {opacity: 1, transform: 'none'}], {duration: 360, delay: OUT + FLY - 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards'});
    lead = add(box, [{opacity: 1}, {opacity: 1}], {duration: OUT}); Sound.follow(() => pos() / 1000);
    lead.onfinish = () => { box.style.pointerEvents = 'none'; Light.spread(0); Bar.stir(1900); };
    all.push(...reveal(OUT + 120));
    box.classList.add('go'); document.documentElement.classList.remove('pre');
    skip = () => { Sound.over(); Sound.jump(OUT / 1000); all.forEach(a => { if ((a.currentTime ?? 0) < OUT) a.currentTime = OUT; }); };
    await new Promise(r => { const wait = () => box.isConnected ? setTimeout(wait, 120) : r(); wait(); });
  }
  return {play, cut: gone};
})();
