/* Liquid glass tab bar.
   CSS cannot bend what is behind an element in Safari, so the bar is drawn in WebGL2: the strip of page under it is
   painted into a texture, then refracted through a bevelled glass body (Snell's law, split slightly by colour), with
   the icons and labels printed on the glass. The selected tab is a drop of the same glass; pressed, it lifts off and
   becomes a lens over everything below it. If WebGL2 is missing, the CSS glass in index.html stays. */
const Bar = (() => {
  const nav = document.getElementById('nav'), tabs = document.getElementById('tabs'), find = document.getElementById('find'), host = document.getElementById('body');
  const M = 30, cv = document.createElement('canvas'), strip = document.createElement('canvas'), mask = document.createElement('canvas');
  const c2 = strip.getContext('2d', {alpha: false, willReadFrequently: true}), m2 = mask.getContext('2d', {willReadFrequently: true});
  let gl, A, B, page, ink, fbo, layer, live = false;
  let W = 0, H = 0, K = 2, P = 2, geo = null, inkKey = '';

  /* ---- shaders ---- */
  const HEAD = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 S;uniform float P,K,dk,fk,up;uniform vec4 bar,cir,bub,tch;uniform vec2 L;uniform vec3 hue;
/* squares and falling edges are written out: pow of a negative and a reversed smoothstep are undefined, and Apple's chips do mind */
float sq(float x){return x*x;}
float box(vec2 p,vec4 b){vec2 q=abs(p-b.xy)-b.zw+b.w;return length(max(q,0.))+min(max(q.x,q.y),0.)-b.w;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float body(vec2 p){return smin(box(p,bar),length(p-cir.xy)-cir.z,fk);}
/* how far a ray lands from where it entered, for a convex bevel of width w over glass of depth T */
vec3 bend(float d,float w,float T,float split){
  float u=1.-clamp(-d/w,.002,1.),u3=u*u*u,y=1.-u3*u,s=u3/pow(y,.75);
  float a=atan(s*.9),n=sin(a);vec3 b=asin(n/(vec3(1.5)+vec3(-split,0,split)));
  return tan(a-b)*(T+pow(y,.25)*w*.9);
}
float hi(float d,vec2 n,float w){float a=dot(n,L);return (1.-smoothstep(w*.25,w,abs(d+w*.55)))*(.16+1.05*pow(max(a,0.),3.)+.62*pow(max(-a,0.),4.));}
`;
  /* pass 1: the page, the glass body over it, and the printed labels */
  const BODY = HEAD + `
uniform sampler2D page,ink;uniform float fs,ba;
vec3 raw(vec2 q){return textureLod(page,q/S,0.).rgb;}
vec3 soft(vec2 q,float r){
  vec2 uv=q/S,e=r/S;float l=log2(max(r*K*.85,1.));
  vec3 c=textureLod(page,uv,l).rgb*2.;
  c+=textureLod(page,uv+e*vec2(.92,.38),l).rgb+textureLod(page,uv+e*vec2(.38,-.92),l).rgb+textureLod(page,uv+e*vec2(-.92,-.38),l).rgb+textureLod(page,uv+e*vec2(-.38,.92),l).rgb;
  c+=textureLod(page,uv+e*vec2(.38,.92),l).rgb+textureLod(page,uv+e*vec2(.92,-.38),l).rgb+textureLod(page,uv+e*vec2(-.38,-.92),l).rgb+textureLod(page,uv+e*vec2(-.92,.38),l).rgb;
  return c*.1;
}
vec3 few(vec2 q,float r){
  vec2 uv=q/S,e=r/S*.8;float l=log2(max(r*K*1.05,1.));
  return (textureLod(page,uv+e*vec2(.92,.38),l).rgb+textureLod(page,uv+e*vec2(.38,-.92),l).rgb+textureLod(page,uv+e*vec2(-.92,-.38),l).rgb+textureLod(page,uv+e*vec2(-.38,.92),l).rgb)*.25;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y*P-gl_FragCoord.y)/P;
  vec3 c=raw(p);float d=body(p);
  if(d<1.5){
    vec2 e=vec2(.75,0),n=vec2(body(p+e)-body(p-e),body(p+e.yx)-body(p-e.yx));float gn=length(n);n/=max(gn,1e-4);d/=clamp(gn/1.5,.45,1.);
    float w=21.,ed=1.-clamp(-d/w,0.,1.),halo=min(1.,textureLod(ink,p/S,4.).a*1.7);
    float r=mix(3.2,.6,smoothstep(.35,1.,ed))+5.*halo;
    vec3 g;
    if(ed>.002){vec3 b=bend(d,w,25.,.085);g=vec3(few(p-n*b.r,r).r,few(p-n*b.g,r).g,few(p-n*b.b,r).b);}else g=soft(p,r);
    /* what sits just outside mirrors in the rim */
    vec3 m=few(p+n*(-d*2.4+3.),1.6);g=dk>.5?g+m*.34*ed*ed*ed:mix(g,m,.25*ed*ed*ed);
    float l=dot(g,vec3(.2126,.7152,.0722));g=mix(vec3(l),g,1.45);
    float v=clamp((p.y-bar.y)/bar.w,-1.,1.);
    if(dk>.5){g=g*mix(.70,.96,ed)+vec3(.048,.050,.060)*(1.-.45*v);g+=hue*.05*ed*ed;}
    else{g=mix(g,vec3(1),mix(.46,.16,ed));g-=vec3(.030,.028,.022)*(ed*ed*1.6+.25*(v*.5+.5));}
    /* light entering from the finger spreads through the glass */
    float t=tch.z*exp(-dot(p-tch.xy,p-tch.xy)/(2.*tch.w*tch.w));
    g+=t*(dk>.5?vec3(.115,.12,.14)+hue*.09:vec3(.14));
    float a=dot(n,L);
    g+=exp(-sq((d+4.5)/4.))*(.15*max(a,0.)+.085*max(-a,0.))*(dk>.5?1.:1.6);
    g*=1.-.20*exp(-sq((d+2.4)/1.5))*(1.-max(a,0.));
    g+=hi(d,n,1.5)*(dk>.5?.86:1.)*(1.+1.6*t);
    /* the search button fills in when it is the open view */
    float cs=fs*clamp(.5-(length(p-cir.xy)-cir.z+3.)*P,0.,1.);
    vec3 on=dk>.5?vec3(.97):vec3(.06,.06,.075);g=mix(g,on,cs);
    /* labels: a soft shade of the page behind them, then the print */
    vec3 pr=dk>.5?vec3(1):vec3(.045,.045,.06);
    g=mix(g,dk>.5?vec3(.02,.02,.028):vec3(1),halo*(dk>.5?.68:.70)*(1.-cs));
    float near=(1.-smoothstep(-10.,6.,box(p,bub)))*ba;
    g=mix(g,mix(pr,1.-pr,cs),textureLod(ink,p/S,0.).a*mix(.80,1.,max(near,cs)));
    c=mix(c,g,clamp(.5-d*P,0.,1.));
  }
  o=vec4(c,1);
}`;
  /* pass 2: cut the body out, then lay the drop over it */
  const DROP = HEAD + `
uniform sampler2D layer;uniform float ba;
vec3 get(vec2 q){return textureLod(layer,vec2(q.x/S.x,1.-q.y/S.y),0.).rgb;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y*P-gl_FragCoord.y)/P;
  float bd=body(p),gn=length(vec2(body(p+vec2(.75,0))-body(p-vec2(.75,0)),body(p+vec2(0,.75))-body(p-vec2(0,.75))))/1.5,a=clamp(.5-bd/clamp(gn,.45,1.)*P,0.,1.),q=box(p,bub),m=clamp(.5-q*P,0.,1.)*ba,vis=smoothstep(0.,.4,up);vec3 c=get(p);
  vec2 e=vec2(.75,0),n=vec2(box(p+e,bub)-box(p-e,bub),box(p+e.yx,bub)-box(p-e.yx,bub));n/=max(length(n),1e-4);
  /* at rest: a quiet inlay */
  float rest=m*(1.-vis);
  c=mix(c,dk>.5?vec3(1):vec3(0),rest*(dk>.5?.13:.075));
  c+=rest*hi(q,n,1.3)*(dk>.5?.34:.5);
  /* lifted: a clear lens with a shadow under it */
  float sh=up*ba*(dk>.5?.5:.17)*(1.-smoothstep(-6.,24.,box(p-vec2(0,8),bub)));
  c*=a*(1.-sh);a=sh+a*(1.-sh);
  if(m*vis>.001){
    vec2 z=bub.xy+(p-bub.xy)/(1.+.15*up);float w=15.;
    vec3 b=bend(q,w,17.,.10)*up,g=vec3(get(z-n*b.r).r,get(z-n*b.g).g,get(z-n*b.b).b);
    float ed=1.-clamp(-q/w,0.,1.),l=dot(n,L),y=(p.y-bub.y)/bub.w;
    g=dk>.5?g*1.06+.035:mix(g,vec3(1),.10);
    g+=exp(-sq((q+5.)/5.))*(.24*max(l,0.)+.15*max(-l,0.));
    g+=(1.-smoothstep(-1.,.1,y))*.07*(1.-ed);
    g*=1.-.26*exp(-sq((q+2.8)/1.7))*(1.-max(l,0.));
    g+=hi(q,n,1.8)*1.25;
    c=mix(c,min(g,1.),m*vis);a=mix(a,1.,m*vis);
  }
  o=vec4(c,a);
}`;
  function program(frag) {
    const pr = gl.createProgram(), loc = {};
    for (const [type, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
    return {pr, u: n => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(pr, n)};
  }
  const texture = mip => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  };
  function setup() {
    A = program(BODY); B = program(DROP); page = texture(true); ink = texture(true); layer = texture(false); fbo = gl.createFramebuffer(); inkKey = ''; W = 0;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }

  /* ---- painting page content the way the browser laid it out ---- */
  /* the pieces of a page that are drawn, each with everything inside it */
  const PIECES = '.row,.item,h2,h3,h4,#done,.none,#snd,.nm,.pad,.foot,#sumbtn,#whoami,.ln,.ev.own,.secs button,.pickme,.days button,.quiet,#ics,.rq,.got,.pill.wide,.tc,.tdays span,.th,#tacts .pill';
  let epoch = 0; const cache = new WeakMap(), looks = new Map(), range = document.createRange(), fonts = new Map();
  const seen = c => c && c !== 'transparent' && !/^rgba\(\d+, \d+, \d+, 0\)$/.test(c) && !/\/ 0\)$/.test(c);
  function look(el, scope) {
    const key = el.hasAttribute('style') || el.closest('[aria-pressed],[aria-expanded],[aria-selected]') ? null : scope + '|' + el.parentElement?.className + '>' + el.tagName + '.' + (el.className.baseVal ?? el.className);
    if (key && looks.has(key)) return looks.get(key);
    const s = getComputedStyle(el), v = {color: s.color, bg: el.classList.contains('row') ? '' : s.backgroundColor, r: parseFloat(s.borderTopLeftRadius) || 0, font: `${Math.round(s.fontWeight / 10) * 10} ${s.fontSize} ${s.fontFamily}`, hide: s.visibility === 'hidden' || s.display === 'none', o: +s.opacity};
    if (key && v.o && !v.hide) looks.set(key, v); return v;
  }
  function metrics(c, font) {
    if (!fonts.has(font)) {
      c.font = '10px serif'; c.font = font; let use = font;
      if (c.font === '10px serif') { use = font.replace(/^\d+/, w => Math.round(w / 100) * 100); c.font = use; }
      const m = c.measureText('Hg'); fonts.set(font, {use, up: m.fontBoundingBoxAscent ?? 0, down: m.fontBoundingBoxDescent ?? 0});
    }
    return fonts.get(font);
  }
  function shapes(svg, box, ops, any) {
    const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = r.width / (vb?.width || 24), turn = parseFloat(getComputedStyle(svg).rotate) || 0;
    for (const n of svg.children) {
      const s = getComputedStyle(n), g = a => +n.getAttribute(a) || 0; if (s.scale === '0' || +s.opacity === 0) continue;
      let p = null;
      if (n.tagName === 'path') p = new Path2D(n.getAttribute('d')); else { p = new Path2D(); if (n.tagName === 'circle') p.arc(g('cx'), g('cy'), g('r'), 0, 7); else if (p.roundRect) p.roundRect(g('x'), g('y'), g('width'), g('height'), g('rx')); else p.rect(g('x'), g('y'), g('width'), g('height')); }
      ops.push({k: 'p', p, x: r.left - box.left, y: r.top - box.top, w: r.width, s: k, turn, fill: s.fill !== 'none' && (any || seen(s.fill)) ? s.fill : '', stroke: s.stroke !== 'none' && (any || seen(s.stroke)) ? s.stroke : '', lw: parseFloat(s.strokeWidth) || 1});
    }
  }
  function walk(el, box, ops, top, any, scope = el.className + el.tagName) {
    const st = look(el, scope); if (st.hide || !st.o) return;
    if (seen(st.bg)) { const r = top ? box : el.getBoundingClientRect(); if (r.width) ops.push({k: 'r', x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height, r: Math.min(st.r, r.height / 2, r.width / 2), c: st.bg}); }
    for (const n of el.childNodes) {
      if (n.nodeType === 1) { if (n.tagName === 'svg') shapes(n, box, ops, any); else if (n.tagName !== 'INPUT') walk(n, box, ops, false, any, scope); continue; }
      if (n.nodeType !== 3) continue;
      const re = /\S+/g; let m;
      while ((m = re.exec(n.data))) {
        range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); const r = range.getBoundingClientRect(); if (!r.width) continue;
        const f = metrics(c2, st.font); c2.font = f.use;
        ops.push({k: 't', s: m[0], x: r.left - box.left, y: r.top - box.top + (r.height - f.up - f.down) / 2 + f.up, f: f.use, c: st.color, z: r.width / (c2.measureText(m[0]).width || r.width)});
      }
    }
  }
  function record(el, box) {
    const hit = cache.get(el); if (hit?.epoch === epoch) return hit.ops;
    const ops = []; walk(el, box, ops, true); if (el.classList.contains('row')) ops.push({k: 'r', x: 0, y: box.height, w: box.width, h: 1, r: 0, c: vars.line});
    if (!el.getAnimations?.({subtree: true}).some(a => a.playState === 'running')) cache.set(el, {epoch, ops}); return ops;
  }
  function draw(c, ops, k, ox, oy) {
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    for (const o of ops) {
      const x = ox + o.x, y = oy + o.y;
      if (o.k === 'r') { c.setTransform(k, 0, 0, k, x * k, y * k); c.fillStyle = o.c; if (o.r && c.roundRect) { c.beginPath(); c.roundRect(0, 0, o.w, o.h, o.r); c.fill(); } else c.fillRect(0, 0, o.w, o.h); }
      else if (o.k === 't') { c.setTransform(k * o.z, 0, 0, k, x * k, y * k); c.font = o.f; c.fillStyle = o.c; c.fillText(o.s, 0, 0); }
      else {
        const a = o.turn * Math.PI / 180, h = o.w / 2; c.setTransform(k, 0, 0, k, (x + h) * k, (y + h) * k); c.rotate(a); c.scale(o.s, o.s); c.translate(-h / o.s, -h / o.s);
        c.lineCap = c.lineJoin = 'round'; if (o.fill) { c.fillStyle = o.fill; c.fill(o.p); } if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw; c.stroke(o.p); }
      }
    }
  }
  /* which rows are near the bar: positions are read once per change of the list, not once per frame */
  let vars = {}, blocks = [], panels = [], stale = true, busy = 0;
  function index() {
    stale = false; const at = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return {el, a: y, b: y + el.offsetHeight}; };
    panels = [...host.querySelectorAll('.panel')].filter(x => !x.hidden).map(at); blocks = [...host.querySelectorAll(PIECES)].filter(x => x.offsetHeight).map(at);
    const s = getComputedStyle(document.documentElement), v = n => s.getPropertyValue(n).trim(); vars = {bg: v('--bg'), line: v('--line'), panel: v('--panel'), edge: v('--edge')};
  }
  function paint(rect, s, now) {
    if (stale) index();
    const k = K / s, moving = now < busy, slack = moving ? 260 : 40, y0 = scrollY + rect.top - slack, y1 = scrollY + rect.bottom + slack, near = b => b.b > y0 && b.a < y1, whole = moving ? +getComputedStyle(host).opacity : 1;
    c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.fillStyle = vars.bg; c2.fillRect(0, 0, strip.width, strip.height);
    for (const p of panels) if (near(p)) {
      const r = p.el.getBoundingClientRect(); c2.globalAlpha = whole * (moving ? +getComputedStyle(p.el).opacity : 1);
      c2.setTransform(k, 0, 0, k, (r.left - rect.left) * k, (r.top - rect.top) * k); c2.beginPath(); c2.roundRect ? c2.roundRect(.5, .5, r.width - 1, r.height - 1, 26) : c2.rect(0, 0, r.width, r.height); c2.fillStyle = vars.panel; c2.fill(); c2.strokeStyle = vars.edge; c2.lineWidth = 1; c2.stroke();
    }
    for (const b of blocks) if (near(b) && b.el.style.visibility !== 'hidden') {
      const r = b.el.getBoundingClientRect(); if (r.bottom < rect.top - 2 || r.top > rect.bottom + 2) continue;
      c2.globalAlpha = whole * (moving ? +getComputedStyle(b.el).opacity * +getComputedStyle(b.el.parentElement).opacity : 1); draw(c2, record(b.el, r), k, r.left - rect.left, r.top - rect.top);
    }
    /* the page fades out toward the bottom edge of the screen */
    c2.globalAlpha = 1; c2.setTransform(k, 0, 0, k, 0, 0); const top = M * s, g = c2.createLinearGradient(0, top + 44 * s, 0, top + 124 * s), solid = vars.bg === '#000' ? '0,0,0' : '255,255,255';
    g.addColorStop(0, `rgba(${solid},0)`); g.addColorStop(1, `rgba(${solid},.72)`); c2.fillStyle = g; c2.fillRect(0, top, rect.width, rect.height);
  }

  /* ---- geometry, light and motion ---- */
  const pill = {l: 0, w: 90, up: 1, q: 1, on: 1, a: 1}, touch = {x: 0, y: 0, on: 0, v: 0, r: 24}, push = {v: 0, x: 0, to: 0}, light = {a: -2.15, to: -2.15, tx: 0, ty: 0}, sel = {v: 0, to: 0};
  /* The labels are printed on this canvas, so at rest one of its pixels is one pixel of the screen, on the same grid: at 150 percent
     scaling half a pixel of drift is enough to smear them. While the bar is shrinking or growing it keeps the size it has. */
  let nom = null, F = 0, D = 0, lite = false, light_ = false, tries = 0, wide = 0, was = 0, steady = 0;
  function fit(s, soft) {
    D = devicePixelRatio || 1; if (!nom) { cv.style.width = cv.style.height = ''; const c = getComputedStyle(cv); nom = {w: parseFloat(c.width), h: parseFloat(c.height)}; }
    const f = Math.min(D, 4) * s, n = Math.round(nom.w * f), m = Math.round(nom.h * f); cv.style.width = n / f + 'px'; cv.style.height = m / f + 'px'; cv.style.translate = '0 0';
    const r = cv.getBoundingClientRect(), off = v => ((Math.round(v * D) - v * D) / D / s).toFixed(4) + 'px'; cv.style.translate = off(r.left) + ' ' + off(r.top);
    F = f; S0 = s; light_ = !!soft; W = n / f; H = m / f; P = soft ? Math.min(f, 2) : f; K = Math.min(D, 2); cv.width = Math.round(W * P); cv.height = Math.round(H * P); strip.width = Math.round(W * K); strip.height = Math.round(H * K);
    gl.bindTexture(gl.TEXTURE_2D, layer); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, layer, 0);
  }
  let S0 = 0; const scaleOf = r => r.width / (parseFloat(cv.style.width) || cv.offsetWidth || 1), grid = v => Math.abs(v * D - Math.round(v * D)) < .04, sharp = (s, r) => !light_ && Math.abs(s - S0) < .0005 && grid(r.left) && grid(r.top);
  function measure(rect, s) {
    const t = tabs.getBoundingClientRect(), f = find.getBoundingClientRect();
    geo = {bx: (t.left - rect.left) / s, by: (t.top - rect.top) / s, bw: t.width / s, bh: t.height / s, fx: (f.left + f.width / 2 - rect.left) / s, fy: (f.top + f.height / 2 - rect.top) / s, fr: f.width / 2 / s};
  }
  /* icons and labels, as a mask */
  function print() {
    const key = [W, H, F].join(); if (key === inkKey) return; inkKey = key; mask.width = Math.round(W * F); mask.height = Math.round(H * F); m2.clearRect(0, 0, mask.width, mask.height);
    /* the buttons themselves are transparent, so only shapes and positions are read here, never colours */
    const keep = nav.style.scale, ops = []; nav.style.scale = '1';
    const box = cv.getBoundingClientRect(); for (const b of [...tabs.querySelectorAll('button'), find]) walk(b, box, ops, true, true);
    nav.style.scale = keep;
    draw(m2, ops.filter(o => o.k !== 'r').map(o => ({...o, y: o.k === 't' ? Math.round(o.y * F) / F : o.y, c: '#fff', fill: o.fill && '#fff', stroke: o.stroke && '#fff'})), F, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, ink); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask); gl.generateMipmap(gl.TEXTURE_2D);
  }
  let raf = 0, until = 0, last = 0, cost = 0, slow = 0, pace = 17, shown = '', painted = '';
  const ease = (o, k, dt) => { const d = o.to - o.v; o.v = Math.abs(d) < .002 ? o.to : o.v + d * (1 - Math.exp(-k * dt)); return o.v !== o.to; };
  function frame(now) {
    raf = 0; if (!live || document.hidden) return;
    const gap = now - last, dt = Math.min(.05, gap / 1000); last = now;
    if (!cv.offsetWidth) return; if (!W || D !== (devicePixelRatio || 1)) fit(+nav.style.scale || 1); else if (lite && !light_ && (now < until - 60 || touch.on)) fit(S0, true);
    let rect = cv.getBoundingClientRect(), s = scaleOf(rect); if (rect.top > innerHeight + 40) return;
    /* shrunk or grown and done with it: sharp again at the new size, even while other things still move */
    steady = Math.abs(s - was) < .0005 ? steady + 1 : 0; was = s; if (steady === 3 && Math.abs(s - S0) > .0005) { fit(s, light_); rect = cv.getBoundingClientRect(); s = scaleOf(rect); }
    const t0 = performance.now(), calm = still(); measure(rect, s);
    /* the light swings as you scroll, tilt or reach for the bar, and settles when you stop */
    light.to = -2.15 + (calm ? 0 : .75 * Math.sin(scrollY / 260)); const lx = Math.cos(light.to) + light.tx, ly = Math.sin(light.to) + light.ty, aim = Math.atan2(ly, lx); let da = ((aim - light.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; light.a += da * (calm ? 1 : 1 - Math.exp(-5 * dt));
    const more = [ease(sel, 14, dt), Math.abs(da) > .004, (touch.v += (touch.on - touch.v) * (1 - Math.exp(-(touch.on ? 16 : 5) * dt))) > .004 && touch.v < .996]; touch.r += ((touch.on ? 78 : 130) - touch.r) * (1 - Math.exp(-6 * dt)); pill.a += (pill.on - pill.a) * (1 - Math.exp(-16 * dt)); more.push(Math.abs(pill.on - pill.a) > .004);
    push.v += (520 * (push.to - push.x) - 21 * push.v) * dt; push.x += push.v * dt; more.push(Math.abs(push.v) > .02 || Math.abs(push.to - push.x) > .002);
    if (busy && now >= busy) { busy = 0; stale = true; }
    print(); const key = [scrollY, rect.left, rect.top, s, W, H, K, epoch, stale].join();
    if (key !== painted || now < busy) { painted = key; paint(rect, s, now); gl.bindTexture(gl.TEXTURE_2D, page); if (shown === strip.width + 'x' + strip.height) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, strip); else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, strip); shown = strip.width + 'x' + strip.height; } gl.generateMipmap(gl.TEXTURE_2D); }
    const up = Math.max(0, Math.min(1.25, (pill.up - 1) / .32)), flex = 1.8 * up, g = geo, hh = 28 * Math.max(.6, pill.up * pill.q), hw = pill.w / 2 * (1 + (pill.up - 1) * .6), px = g.bx + 1 + pill.l + pill.w / 2, tone = Light.tone(), reach = Math.max(0, Math.min(1, (px + hw - (g.bx + g.bw - 34)) / 34));
    for (const [Q, target] of [[A, fbo], [B, null]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(Q.pr); const u = Q.u;
      gl.uniform2f(u('S'), W, H); gl.uniform1f(u('P'), P); gl.uniform1f(u('K'), K); gl.uniform1f(u('dk'), isDark() ? 1 : 0); gl.uniform1f(u('up'), Math.min(1, up)); gl.uniform1f(u('fk'), 7 + 34 * Math.min(1, up) * reach + 14 * Math.max(0, push.x)); gl.uniform1f(u('fs'), sel.v); gl.uniform1f(u('ba'), pill.a);
      gl.uniform4f(u('bar'), g.bx + g.bw / 2, g.by + g.bh / 2, g.bw / 2 + flex, g.bh / 2 + flex * .7); gl.uniform4f(u('cir'), g.fx, g.fy, g.fr * (1 - .07 * push.x), 0); gl.uniform4f(u('bub'), px, g.by + g.bh / 2, Math.max(hw, hh), hh);
      gl.uniform4f(u('tch'), (touch.x - rect.left) / s, (touch.y - rect.top) / s, touch.v, touch.r); gl.uniform2f(u('L'), Math.cos(light.a), Math.sin(light.a)); gl.uniform3f(u('hue'), ...tone);
      if (Q === A) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ink); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, page); gl.uniform1i(u('page'), 0); gl.uniform1i(u('ink'), 1); } else { gl.bindTexture(gl.TEXTURE_2D, layer); gl.uniform1i(u('layer'), 0); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* on a slow phone with a very fine screen, trade sharpness for smoothness, but only while something moves */
    cost += (performance.now() - t0 - cost) * .1; /* pace: the screen's own frame time, 8 ms at 120 Hz */ if (gap > 3) pace = Math.min(17, gap < pace ? pace + (gap - pace) * .2 : pace + .01); slow = gap > pace * 1.55 && gap < 90 && cost > pace * .3 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && D > 2) lite = true;
    if (now < until || busy > now || touch.on || more.some(Boolean)) { tries = 0; kick(0); } else if (tries < 2 && !sharp(s, rect)) { tries++; fit(s); kick(0); }
  }
  function kick(ms = 0) { if (!live) return; until = Math.max(until, performance.now() + ms); if (!raf) { if (performance.now() - last > 200) last = performance.now() - 16; raf = requestAnimationFrame(frame); } }

  /* ---- start ---- */
  function boot() {
    try { setup(); live = true; nav.classList.add('gl'); kick(600); } catch (e) { console.warn('glass bar:', e.message); live = false; nav.classList.remove('gl'); }
  }
  if (!matchMedia('(prefers-reduced-transparency:reduce)').matches && c2 && m2) gl = cv.getContext('webgl2', {alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance'});
  if (gl) {
    cv.id = 'glassbar'; cv.setAttribute('aria-hidden', 'true'); nav.prepend(cv); boot();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); live = false; nav.classList.remove('gl'); }); cv.addEventListener('webglcontextrestored', () => { shown = painted = ''; boot(); });
    addEventListener('scroll', () => kick(200), {passive: true}); addEventListener('resize', () => { stale = true; inkKey = ''; if (innerWidth !== wide) { wide = innerWidth; nom = null; W = 0; } epoch++; kick(500); });
    document.addEventListener('visibilitychange', () => kick(300)); document.fonts?.ready.then(() => { fonts.clear(); inkKey = ''; epoch++; kick(200); });
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'childList' || m.attributeName === 'hidden') stale = true; if (m.target !== host) { const b = m.target.closest?.(PIECES); if (b) cache.delete(b); } } busy = performance.now() + (ms.every(m => m.attributeName === 'style') ? 120 : 1500); kick(0); }).observe(host, {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-pressed', 'aria-expanded', 'style']});
    const theme = () => { epoch++; looks.clear(); stale = true; kick(900); }; new MutationObserver(theme).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme', 'class']}); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
    /* touch: light spreads from the finger */
    nav.addEventListener('pointerdown', e => { touch.x = e.clientX; touch.y = e.clientY; touch.on = 1; touch.r = 22; if (find.contains(e.target)) push.to = 1; kick(400); }, true);
    addEventListener('pointermove', e => {
      if (touch.on) { touch.x = e.clientX; touch.y = e.clientY; }
      if (e.pointerType === 'mouse' || touch.on) { const r = cv.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, f = Math.max(0, 1 - Math.hypot(dx / 420, dy / 260)); if (f || light.tx) { light.tx = dx / 160 * f; light.ty = dy / 60 * f; kick(100); } }
    }, {passive: true});
    const off = () => { touch.on = 0; push.to = 0; kick(700); }; addEventListener('pointerup', off, true); addEventListener('pointercancel', off, true);
    /* tilt: the shine rolls round the rim as the phone turns. iPhone asks first, so there it starts with a tap on the name */
    let base = null, lb = 0, lg = 0; const tilt = e => { if (e.gamma == null) return; base ??= e.beta; base += (e.beta - base) * .01; if (Math.abs(e.gamma - lg) + Math.abs(e.beta - lb) < .7) return; lg = e.gamma; lb = e.beta; light.tx = Math.max(-1.6, Math.min(1.6, e.gamma / 18)); light.ty = Math.max(-1.6, Math.min(1.6, (e.beta - base) / 14)); kick(80); };
    const D = window.DeviceOrientationEvent, ask = D?.requestPermission; if (D && !still()) { if (!ask) { if (matchMedia('(pointer:coarse)').matches) addEventListener('deviceorientation', tilt); } else document.getElementById('brand').addEventListener('click', () => ask.call(D).then(a => { if (a === 'granted') { removeEventListener('deviceorientation', tilt); addEventListener('deviceorientation', tilt); } }).catch(() => {})); }
  }
  return {
    get live() { return live; }, get cost() { return cost; }, kick,
    /* redraw at once, for a theme change that is about to be photographed */
    now() { if (!live) return; epoch++; looks.clear(); stale = true; cancelAnimationFrame(raf); frame(performance.now()); }, stir(ms) { busy = Math.max(busy, performance.now() + ms); kick(ms); },
    pill(l, w, up, q) { pill.l = l; pill.w = w; pill.up = up; pill.q = q; kick(60); }, show(v) { pill.on = v ? 1 : 0; kick(300); }, find(v) { sel.to = v ? 1 : 0; kick(400); }
  };
})();
