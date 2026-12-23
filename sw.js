/* Offline copy and updates. The saved page is served at once; every open also asks the server for the page. If it changed, the
   files that differ are downloaded, checked against the fingerprints the page lists, and only then does the new release take over. */
const STORE = 'beti-files', HOME = new URL('./', location.href).href;
const files = html => JSON.parse(/id="files">(\{.*?\})</.exec(html)[1]), release = html => /name="version" content="(\w+)"/.exec(html)[1];
const print = async data => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data)).slice(0, 4)].map(b => b.toString(16).padStart(2, '0')).join('');

/* always ask the server, and give up on a connection that hangs */
async function get(url, limit, stop = new AbortController()) {
  const timer = setTimeout(() => stop.abort(), limit);
  try {
    const r = await fetch(url, {cache: 'no-cache', signal: stop.signal}); if (!r.ok) throw new Error(r.status + ' ' + url);
    return {type: r.headers.get('Content-Type') || '', data: await r.arrayBuffer()};
  } finally { clearTimeout(timer); }
}

let job = null;
function update() {
  /* several tabs share one check, but a new open drops one that is stuck and asks again */
  if (job && (job.answered || Date.now() - job.at < 1000)) return job;
  if (job) job.stop.abort();
  const mine = job = {at: Date.now(), answered: false, stop: new AbortController()};
  mine.seen = (async () => {
    const box = await caches.open(STORE), kept = await box.match(HOME), was = kept ? await kept.text() : '';
    const html = new TextDecoder().decode((await get(HOME, 6000, mine.stop)).data); mine.answered = true; return {box, was, html, changed: release(html) !== (was && release(was))};
  })();
  mine.done = mine.seen.then(async ({box, was, html, changed}) => {
    if (!changed) return release(html);
    const next = files(html), now = was ? files(was) : {};
    /* the release before this one stays until now, for pages that were still loading from it */
    for (const k of await box.keys()) { const name = k.url.slice(HOME.length); if (name && !(name in now) && !(name in next)) await box.delete(k); }
    await Promise.all(Object.entries(next).map(async ([name, mark]) => {
      if (await box.match(HOME + name)) return;
      const {type, data} = await get(HOME + name, 30000); if (await print(data) !== mark) throw new Error('not ready: ' + name);
      await box.put(HOME + name, new Response(data, {headers: {'Content-Type': type}}));
    }));
    await box.put(HOME, new Response(html, {headers: {'Content-Type': 'text/html; charset=utf-8'}}));
    return release(html);
  });
  const clear = () => { if (job === mine) job = null; }; mine.done.then(clear, clear);
  return mine;
}

self.addEventListener('install', e => e.waitUntil(update().done.then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(names => Promise.all(names.filter(n => n !== STORE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => {
  if (e.data !== 'release') return; const say = x => e.ports[0].postMessage(x), now = update();
  e.waitUntil(now.seen.then(s => { if (s.changed) say('newer'); return now.done; }).then(say, () => say(null)));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || !url.href.startsWith(HOME)) return;
  const page = e.request.mode === 'navigate' && ['', 'index.html'].includes(url.pathname.slice(new URL(HOME).pathname.length));
  if (page) e.waitUntil(update().done.catch(() => {}));
  else if (!url.searchParams.has('v')) return;
  e.respondWith(caches.open(STORE).then(box => box.match(page ? HOME : e.request)).then(kept => kept || fetch(e.request)));
});
