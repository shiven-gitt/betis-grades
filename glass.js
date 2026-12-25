/* WebGL2: Light = spectrum curtains behind the page; Glyph = the liquid glass grade letter. */
const PAL = ['7a5cf5', '3d7bf7', '12a5cf', '17b37a', '8dba22', 'e8ae10', 'f47a1f', 'ec405a'].map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255));
const PALG = `const vec3 C[8]=vec3[8](${PAL.map(c => `vec3(${c.map(v => v.toFixed(4))})`)});`;
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };

function glProgram(canvas, frag, alpha = false) {
  const gl = canvas.getContext('webgl2', {alpha, antialias: false, powerPreference: 'low-power'});
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;out vec4 o;\n' + PALG + frag]]) {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return null; }
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr); gl.useProgram(pr);
  const loc = {};
  return {gl, u: n => loc[n] ??= gl.getUniformLocation(pr, n)};
}
function fit(canvas, gl, scale) {
  const w = Math.max(1, Math.round(canvas.clientWidth * scale)), h = Math.max(1, Math.round(canvas.clientHeight * scale));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
}

/* signed distance fields, so letters can melt into one another */
function edt(f, W, H) {
  const line = (n, get, set) => {
    const v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
    for (let i = 0; i < n; i++) g[i] = get(i);
    let k = 0; z[0] = -1e20; z[1] = 1e20;
    for (let i = 1; i < n; i++) {
      let s; do { const j = v[k]; s = (g[i] + i * i - g[j] - j * j) / (2 * i - 2 * j); } while (s <= z[k] && --k > -1);
      v[++k] = i; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0; for (let i = 0; i < n; i++) { while (z[k + 1] < i) k++; const j = v[k]; set(i, (i - j) * (i - j) + g[j]); }
  };
  for (let x = 0; x < W; x++) line(H, y => f[y * W + x], (y, v) => f[y * W + x] = v);
  for (let y = 0; y < H; y++) line(W, x => f[y * W + x], (x, v) => f[y * W + x] = v);
  return f;
}
function sdf(x, text, size, W, H, base) {
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = `800 ${size}px ui-rounded,"SF Pro Rounded",-apple-system,"Segoe UI",Inter,sans-serif`; x.fillText(text, W / 2, base);
  const d = x.getImageData(0, 0, W, H).data, out = new Float64Array(W * H), inn = new Float64Array(W * H);
  for (let i = 0; i < W * H; i++) { const a = d[i * 4] / 255; out[i] = a > .5 ? 0 : 1e9; inn[i] = a > .5 ? 1e9 : 0; if (a > 0 && a < 1) { out[i] = Math.max(0, .5 - a) ** 2; inn[i] = Math.max(0, a - .5) ** 2; } }
  edt(out, W, H); edt(inn, W, H);
  let f = new Float32Array(W * H); for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(out[i]) - Math.sqrt(inn[i]) - 2.5;
  for (let pass = 0; pass < 3; pass++) for (const st of [1, W]) { const g = f.slice(); for (let i = 2 * W; i < f.length - 2 * W; i++) g[i] = (f[i - 2 * st] + f[i - st] + f[i] + f[i + st] + f[i + 2 * st]) / 5; f = g; }
  return f;
}
function sdfTexture(gl, W, H, data) {
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, W, H, 0, gl.RED, gl.FLOAT, data);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}

const Light = (() => {
  const cv = document.getElementById('light');
  const P = glProgram(cv, `
uniform vec2 r;uniform float t,ph,dk,fade,sp;uniform vec4 rp[4];
vec3 pal(float x){x=fract(x)*8.;int i=int(x);return mix(C[i],C[(i+1)%8],smoothstep(0.,1.,fract(x)));}
void main(){
  vec2 p=vec2(gl_FragCoord.x-.5*r.x,r.y-gl_FragCoord.y)/(r.y*.5);
  for(int i=0;i<4;i++){float a=rp[i].z;if(a<0.)continue;vec2 q=p-rp[i].xy;float d=length(q),w=d-a*1.5;
    p+=q/(d+.02)*sin(w*17.)*exp(-w*w*42.)*exp(-a*2.1)*.13;}
  float u=p.x*.62+p.y*.4+.2*sin(p.y*1.7+t*.23+ph*6.)+.11*sin(p.x*3.1-t*.17);
  float f=pow(max(.5+.5*sin(u*8.+1.4*sin(p.y*2.1-t*.2)),0.),1.7);
  float n=(.16+.84*f+.16*f*sin(u*37.+t*.3))*exp(-(p.y-.92*sp)*(p.y-.92*sp)*mix(2.1,1.1,sp))*fade;
  vec3 c=pal(u*.36+ph);
  vec3 k=dk>.5?c*c*n*1.15+c*n*.22:mix(vec3(1),c,n*.52);
  k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
  o=vec4(k,1);
}`);
  const rip = [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]];
  let ph = 0, to = 0, last = 0, clock = 0, raf = 0, slot = 0, on = true, sp = 0, spTo = 0, seen = 0;
  function draw(now) {
    raf = 0;
    if (!P) return;
    /* every frame the screen can show while something moves it; the slow drift in between needs only 30 a second */
    const lively = Math.abs(to - ph) > .002 || Math.abs(spTo - sp) > .004 || scrollY !== seen || rip.some(x => x[2] >= 0);
    if (now - last < (lively ? 0 : 30) && !still()) { raf = requestAnimationFrame(draw); return; }
    const dt = Math.min(.06, (now - last) / 1000); last = now; seen = scrollY; clock += dt;
    const {gl, u} = P;
    ph += (to - ph) * (still() ? 1 : 1 - Math.exp(-dt * 2.6));
    sp += (spTo - sp) * (still() ? 1 : 1 - Math.exp(-dt * 5)); gl.uniform1f(u('sp'), sp);
    rip.forEach(x => { if (x[2] >= 0 && (x[2] += dt) > 2) x[2] = -1; });
    fit(cv, gl, .36);
    gl.uniform2f(u('r'), cv.width, cv.height); gl.uniform1f(u('t'), clock + 7); gl.uniform1f(u('ph'), ph);
    gl.uniform1f(u('dk'), isDark() ? 1 : 0); gl.uniform1f(u('fade'), 1 - Math.min(.72, scrollY / 520));
    gl.uniform4fv(u('rp'), rip.flatMap(x => [...x, 0]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (on && !still() && !document.hidden) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  document.addEventListener('visibilitychange', kick); addEventListener('resize', kick);
  kick();
  return {
    tone() { const x = (((ph + .14) % 1) + 1) % 1 * 8, i = x | 0; return PAL[i].map((v, k) => v + (PAL[(i + 1) % 8][k] - v) * (x - i)); },
    phase(x) { to = x; kick(); }, spread(v, now) { spTo = v; if (now) sp = v; kick(); }, run(v) { on = v; if (v) kick(); }, kick,
    drop(x, y) { if (still()) return; const h = innerHeight / 2; rip[slot++ % 4] = [(x - innerWidth / 2) / h, y / h, 0]; kick(); }
  };
})();

/* the look of the glass: D is the distance to the shape, ground what lies behind it, end how it goes onto the page */
const GLASS = (vars, D, mid, spread, ground, end) => `uniform vec2 r;uniform float t,mk,dk,vel,sc;uniform float cut[8];uniform vec3 ${vars};uniform sampler2D s;
${D}vec3 ramp(float x){vec3 c=vec3(.34,.34,.4);for(int i=7;i>=0;i--)if(cut[i]>=0.)c=mix(c,C[i],smoothstep(-.035,.035,x-cut[i]));return c;}
vec3 field(vec2 p){
  float x=mk+p.x*${spread}+.05*sin(p.y*2.6+t*.7)+.03*sin(p.x*4.-t*.5+p.y*2.);
  vec3 c=ramp(x);
  float f=.5+.5*sin(p.y*3.4+p.x*2.2+t*.45+1.4*sin(p.x*2.1+t*.3)),g=.5+.5*sin(p.x*7.-p.y*2.+t*.6);
  float n=.3+.7*f*f+.16*g*f;
  return dk>.5?c*n:mix(vec3(1),c,.3+.6*n);
}
void main(){
  vec2 px=vec2(gl_FragCoord.x-.5*r.x,.5*r.y-gl_FragCoord.y);
  vec2 p=px/(r.y*.5),q=px/sc+${mid};
  q.x+=vel*(q.y-100.)*.35;q.y+=3.*sin(t*1.1);
  float d=D(q);
${ground}  if(d<1.5){
    vec2 e=vec2(1.6,0);
    vec2 g=vec2(D(q+e)-D(q-e),D(q+e.yx)-D(q-e.yx))/3.2;
    float a=clamp(-d/19.,0.,1.),b=1.-a,z=sqrt(max(0.,1.-b*b));
    vec3 n=normalize(vec3(g*b*1.25,z+.16));
    vec2 off=-g*b*b;
    vec2 m=p*.72;
    vec3 k=vec3(field(m+off*.95).r,field(m+off*1.2).g,field(m+off*1.5).b);
    k=k*(dk>.5?1.12:1.)+(dk>.5?.17:.06);
    k=mix(k,vec3(1),dk>.5?.1:.26);
    float lx=(mk-.5)*1.5;
    vec3 L=normalize(vec3(-.55-lx,-.95,.75)),M=normalize(vec3(.6-lx,.9,.55)),V=vec3(0,0,1);
    float s1=pow(max(dot(n,normalize(L+V)),0.),46.),s2=pow(max(dot(n,normalize(M+V)),0.),26.);
    float rim=pow(b,5.);
    k*=1.-.42*pow(b,2.2)*clamp(.5+dot(g,vec2(.3,.8)),0.,1.);
    k+=s1*1.25+s2*.5+rim*(.32+.5*clamp(dot(g,vec2(-.5,-.85)),0.,1.));
    c=mix(c,k,1.-smoothstep(-1.,1.,d*sc));
  }
${end}
}`;
const GRAIN = '(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/220.';

const Glyph = (() => {
  const cv = document.getElementById('glyph'), CW = 256, CH = 200;
  let P, n = 0, atlas, pen;
  const make = () => P ??= glProgram(cv, GLASS('w,id,bg', `float one(float i,vec2 q){vec2 c=clamp(q,vec2(2),vec2(${CW - 2}.,${CH - 2}.));vec2 cell=vec2(mod(i,3.),floor(i/3.));
  return texture(s,(cell*vec2(${CW}.,${CH}.)+c)/vec2(${CW * 3}.,${CH * 3}.)).r+length(q-c);}
float D(vec2 q){float d=w.x*one(id.x,q);if(w.y>.002)d+=w.y*one(id.y,q);if(w.z>.002)d+=w.z*one(id.z,q);
  float m=1.-max(w.x,max(w.y,w.z));return d-m*13.+m*5.*sin(q.y*.07+t*5.)*sin(q.x*.05);}
`, `vec2(${CW / 2}.,${CH / 2}.)`, '.34', `  vec3 F=field(p);
  float edge=exp(-dot(p,p)*.42);
  vec3 c=dk>.5?mix(bg,F*.86,edge):mix(bg,F,edge*.85);
  float sh=D(q-vec2(-5,-15));
  c*=1.-(dk>.5?.55:.24)*(1.-smoothstep(-12.,26.,sh));
  c+=F*.55*(1.-smoothstep(-19.,-4.,sh));
`, `  c+=${GRAIN};
  o=vec4(c,1);`));
  let ready = false;
  function step() {
    if (!atlas) { const c = document.createElement('canvas'); c.width = CW; c.height = CH; pen = c.getContext('2d', {willReadFrequently: true}); atlas = new Float32Array(CW * CH * 9); }
    const f = sdf(pen, ['A', 'A-', 'B', 'B-', 'C', 'C-', 'D', 'E', '–'][n], 168, CW, CH, CH / 2 + 60), cx = n % 3, cy = n / 3 | 0;
    for (let y = 0; y < CH; y++) atlas.set(f.subarray(y * CW, y * CW + CW), (cy * CH + y) * CW * 3 + cx * CW);
    if (++n === 9) { sdfTexture(P.gl, CW * 3, CH * 3, atlas); atlas = pen = null; ready = true; }
  }
  let on = false, raf = 0, last = 0, clock = 3, cur = 8, w = {8: 1}, mk = .5, mkTo = .5, vel = 0, cuts = Array(8).fill(-1);
  function draw(now) {
    raf = 0; if (!on) return;
    const dt = Math.min(.05, (now - last) / 1000), quiet = still(); last = now; if (!quiet) clock += dt;
    const k = quiet ? 1 : 1 - Math.exp(-dt * 11);
    for (const i in w) { w[i] += ((+i === cur ? 1 : 0) - w[i]) * k; if (w[i] < .004 && +i !== cur) delete w[i]; }
    const old = mk; mk += (mkTo - mk) * (quiet ? 1 : 1 - Math.exp(-dt * 13));
    vel += ((dt ? (mk - old) / dt : 0) * .55 - vel) * (quiet ? 1 : 1 - Math.exp(-dt * 9)); if (quiet) vel = 0;
    const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 3), sum = top.reduce((a, b) => a + b[1], 0);
    while (top.length < 3) top.push([8, 0]);
    const {gl, u} = P, dk = isDark();
    fit(cv, gl, Math.min(devicePixelRatio || 1, 2));
    gl.uniform2f(u('r'), cv.width, cv.height); gl.uniform1f(u('t'), clock); gl.uniform1f(u('mk'), mk); gl.uniform1f(u('dk'), dk ? 1 : 0);
    gl.uniform1f(u('vel'), Math.max(-.7, Math.min(.7, vel))); gl.uniform1f(u('sc'), cv.height / 206); gl.uniform1fv(u('cut'), cuts);
    gl.uniform3f(u('w'), ...top.map(x => x[1] / sum)); gl.uniform3f(u('id'), ...top.map(x => +x[0])); gl.uniform3f(u('bg'), ...(dk ? [.071, .071, .086] : [.98, .98, .988]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!quiet) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (P && on && !raf) { raf = requestAnimationFrame(draw); } };
  return {
    show(v) { if (!v && !P) return; if (!make()) return; while (v && !ready) step(); on = v; document.getElementById('stage').classList.toggle('gl', v); last = performance.now(); kick(); },
    cuts(a) { cuts = a; kick(); },
    set(i, x, snap) { cur = i < 0 ? 8 : i; w[cur] ??= 0; mkTo = x; if (snap) { w = {[cur]: 1}; mk = x; vel = 0; } kick(); },
    warm() { if (make()) { const go = () => { if (ready) return; if (!on) step(); setTimeout(go, 70); }; go(); } }
  };
})();


/* the CGPA in the same glass: four places, and every digit melts into the next */
const Figure = (() => {
  const cv = document.createElement('canvas'), CW = 176, CH = 200, COLS = 5, CELLS = '0123456789.– '; cv.setAttribute('aria-hidden', 'true');
  let P, atlas, pen, n = 0, adv = [], places = [0, 1, 2, 3].map(() => ({x: 0, to: 0, on: 12, w: {12: 1}}));
  const make = () => P ??= glProgram(cv, GLASS('bg', `uniform vec4 cx,ia,ib,wt;
float one(float i,vec2 q){vec2 c=clamp(q,vec2(2),vec2(${CW - 2}.,${CH - 2}.));vec2 cell=vec2(mod(i,${COLS}.),floor(i/${COLS}.));
  return texture(s,(cell*vec2(${CW}.,${CH}.)+c)/vec2(${CW * COLS}.,${CH * 3}.)).r+length(q-c);}
float D(vec2 q){float d=70.;for(int i=0;i<4;i++){vec2 a=vec2(q.x-cx[i]+${CW / 2}.,q.y);if(abs(q.x-cx[i])<${CW / 2 + 40}.)d=min(d,mix(one(ia[i],a),one(ib[i],a),wt[i]));}return d;}
`, `vec2(0,${CH / 2}.)`, '.15', `  vec3 F=field(p);vec2 h=p*vec2(.46,1.);
  float edge=exp(-dot(h,h)*1.7)*(1.-smoothstep(.5,1.,abs(p.y)))*(1.-smoothstep(.6,1.,abs(px.x)/(r.x*.5)));
  vec4 c=dk>.5?vec4(F*.86,1)*edge:vec4(F,1)*edge*.85;
  float sh=D(q-vec2(-5,-15)),dim=1.-(dk>.5?.55:.24)*(1.-smoothstep(-12.,26.,sh));
  c=vec4(c.rgb*dim,1.-(1.-c.a)*dim);c.rgb+=F*.55*(1.-smoothstep(-19.,-4.,sh));
`, `  c.rgb+=${GRAIN}*c.a;o=c;`).replace('c=mix(c,k,', 'c=mix(c,vec4(k,1),'), true);
  function step() {
    if (!atlas) { const c = document.createElement('canvas'); c.width = CW; c.height = CH; pen = c.getContext('2d', {willReadFrequently: true}); atlas = new Float32Array(CW * CH * COLS * 3).fill(70); }
    const ch = CELLS[n], cx = n % COLS, cy = n / COLS | 0;
    if (ch !== ' ') { const f = sdf(pen, ch, 168, CW, CH, CH / 2 + 60); for (let y = 0; y < CH; y++) atlas.set(f.subarray(y * CW, y * CW + CW), (cy * CH + y) * CW * COLS + cx * CW); }
    adv[n] = ch === ' ' ? 0 : pen.measureText(ch).width;
    if (++n === CELLS.length) { const w = Math.max(...adv.slice(0, 10)); adv.fill(w, 0, 10); sdfTexture(P.gl, CW * COLS, CH * 3, atlas); atlas = pen = null; }
  }
  const ready = () => n === CELLS.length;
  let run = true, raf = 0, last = 0, clock = 3, text = '–', size = 0, mk = .5, mkTo = .5, vel = 0, shown = true;
  new IntersectionObserver(e => { shown = e.at(-1).isIntersecting; kick(); }).observe(cv);
  function lay(snap) {
    const ids = [...text.padEnd(4)].map(c => CELLS.indexOf(c)), w = ids.map(i => adv[i]); let x = -w.reduce((a, b) => a + b) / 2;
    places.forEach((p, i) => { p.on = ids[i]; p.w[ids[i]] ??= 0; p.to = x + w[i] / 2; x += w[i]; if (snap) { p.x = p.to; p.w = {[ids[i]]: 1}; } });
  }
  function draw(now) {
    raf = 0; if (!run || !shown || !cv.isConnected || !ready()) return;
    const dt = Math.min(.05, (now - last) / 1000), quiet = still(), pull = k => quiet ? 1 : 1 - Math.exp(-dt * k); last = now; if (!quiet) clock += dt;
    const a = [], b = [], m = [];
    for (const p of places) {
      p.x += (p.to - p.x) * pull(11);
      for (const i in p.w) { p.w[i] += ((+i === p.on ? 1 : 0) - p.w[i]) * pull(10); if (p.w[i] < .004 && +i !== p.on) delete p.w[i]; }
      const top = Object.entries(p.w).sort((x, y) => y[1] - x[1]); a.push(+top[0][0]); b.push(+(top[1] || top[0])[0]); m.push(top[1] ? top[1][1] / (top[0][1] + top[1][1]) : 0);
    }
    const old = mk; mk += (mkTo - mk) * pull(9); vel += ((dt ? (mk - old) / dt : 0) * .8 - vel) * pull(9); if (quiet) vel = 0;
    const {gl, u} = P, dk = isDark(); fit(cv, gl, Math.min(devicePixelRatio || 1, 2));
    const wide = places.reduce((x, p) => Math.max(x, Math.abs(p.to) * 2 + adv[p.on]), 1), to = Math.min(cv.height / 206, cv.width * .8 / wide); size += (to - size) * (size ? pull(11) : 1);
    gl.uniform2f(u('r'), cv.width, cv.height); gl.uniform1f(u('t'), clock); gl.uniform1f(u('mk'), mk); gl.uniform1f(u('dk'), dk ? 1 : 0); gl.uniform1f(u('vel'), Math.max(-.5, Math.min(.5, vel))); gl.uniform1f(u('sc'), size);
    gl.uniform1fv(u('cut'), [.81, .69, .56, .44, .31, .19, .06, 0]); gl.uniform4f(u('cx'), ...places.map(p => p.x)); gl.uniform4f(u('ia'), ...a); gl.uniform4f(u('ib'), ...b); gl.uniform4f(u('wt'), ...m);
    gl.drawArrays(gl.TRIANGLES, 0, 3); if (!quiet) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (P && !raf && run) { last = performance.now(); raf = requestAnimationFrame(draw); } };
  addEventListener('resize', kick);
  return {
    /* into a box that also holds the number as text, for when there is no WebGL */
    put(host) { if (!make()) return false; while (!ready()) step(); host.append(cv); host.classList.add('gl'); size = 0; kick(); return true; },
    set(v, snap, tone = v) { text = v == null ? '–' : typeof v === 'string' ? v : v >= 9.995 ? '10.0' : v.toFixed(2); mkTo = tone == null ? .5 : Math.max(0, Math.min(1, (tone - 3) / 8)); if (ready()) lay(snap); if (snap) { mk = mkTo; vel = 0; } kick(); },
    run(v) { run = v; kick(); }, kick,
    warm() { if (make()) { const go = () => { if (ready()) return; step(); setTimeout(go, 60); }; go(); } }
  };
})();
