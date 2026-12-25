/* The week as a picture to keep, share or put on the lock screen. It is drawn on this device at full size: the light and the
   coloured glass in WebGL2, where every block bends and tints what lies behind it, and the words on top in 2D. */
const Photo = (() => {
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255), css = (c, a = 1) => `rgba(${c.map(v => Math.round(v * 255))},${a})`;
  /* oklch to srgb, 0 to 1 */
  function rgb(L, C, h) {
    const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => { v = Math.min(1, Math.max(0, v)); return v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055; });
  }
  /* yellow glass is lighter than blue glass of the same weight */
  const lift = h => Math.exp(-((((h - 95 + 540) % 360 - 180) / 48) ** 2));
  const LOOKS = {
    spectrum: {name: 'Spectrum', dark: 1, kind: 0, c: ['#000000', '#000000', '#000000', '#000000'], tint: h => rgb(.56 + .13 * lift(h), .175 - .02 * lift(h), h)},
    black: {name: 'Black', dark: 1, kind: 1, c: ['#000000', '#000000', '#000000', '#000000'], tint: h => rgb(.56 + .13 * lift(h), .175 - .02 * lift(h), h)},
    dusk: {name: 'Dusk', dark: 1, kind: 3, clear: 1, ph: .4, c: ['#0d0720', '#4b1d7e', '#c8327a', '#ff8a4c'], tint: h => rgb(.80, .11, h)},
    sea: {name: 'Sea', dark: 1, kind: 3, clear: 1, ph: 2.1, c: ['#020a1c', '#063a7e', '#0b86b8', '#46dcc4'], tint: h => rgb(.80, .11, h)},
    white: {name: 'White', dark: 0, kind: 2, c: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'], tint: h => rgb(.885 + .03 * lift(h), .085 + .02 * lift(h), h)}
  };

  /* ---- the light and the glass. S size, s one point in pixels, b a block (middle, half size), t its colour; t.a 1 is clear glass ---- */
  const HEAD = `#version 300 es
precision highp float;precision highp int;
uniform vec2 S;uniform float s,dk,ph;uniform int kind;uniform vec3 c0,c1,c2,c3;
${PALG}
float sq(float x){return x*x;}
vec3 pal(float x){x=fract(x)*8.;int i=int(x);return mix(C[i],C[(i+1)%8],smoothstep(0.,1.,fract(x)));}
float box(vec2 p,vec4 b,float r){vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float fold(vec2 p){float a=sin(p.x*2.3+p.y*1.25+1.5*sin(p.y*1.25+ph));return .6*a+.4*sin(p.x*1.6-p.y*2.9+1.7*a+ph*2.)+.10*sin(p.x*7.-p.y*3.1+3.*a);}
/* what lies behind everything; fine is how much of the small detail is left */
vec3 bg(vec2 px,float fine){
  vec2 p=(px-.5*S)/(.5*max(S.y,S.x*.72));
  if(kind==1)return vec3(0);
  if(kind==3){
    float h=fold(p),e=.02;vec2 g=vec2(fold(p+vec2(e,0))-h,fold(p+vec2(0,e))-h)/e;
    vec3 c=mix(c0,c1,smoothstep(-1.,.05,h));c=mix(c,c2,smoothstep(-.1,.75,h)*.92);c=mix(c,c3,smoothstep(.45,1.05,h)*.8);
    float l=dot(g,vec2(-.55,-.83));c*=1.+.20*clamp(l,-1.6,1.6);c+=c3*.09*fine*sq(clamp(l*.42,0.,1.));
    return max(c,0.)*mix(.72,1.,smoothstep(-1.1,.5,p.y));
  }
  float u=p.x*.62+p.y*.4+.2*sin(p.y*1.7+ph*6.)+.11*sin(p.x*3.1),f=pow(max(.5+.5*sin(u*8.+1.4*sin(p.y*2.1)),0.),1.7);
  float n=(.16+.84*f+.18*fine*f*sin(u*37.))*exp(-sq(p.y*.62+.12)*.9);
  vec3 c=pal(u*.36+ph);return kind==0?(c*c*1.15+c*.22)*n:mix(vec3(1),c,n*.40);
}
`;
  const GROUND = HEAD + `out vec4 o;void main(){vec2 p=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y);
  o=vec4(bg(p,1.)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/170.,1);}`;
  const FULL = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
  const EACH = `#version 300 es
precision highp float;precision highp int;
uniform vec2 S;uniform float s;uniform vec4 R[64],T[64];flat out vec4 b,t;
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);b=R[gl_InstanceID];t=T[gl_InstanceID];vec2 q=b.xy+(k*2.-1.)*(b.zw+34.*s);gl_Position=vec4(q.x/S.x*2.-1.,1.-q.y/S.y*2.,0,1);}`;
  /* under a block: its shade, and the colour it lets fall */
  const SHADE = HEAD + `flat in vec4 b,t;uniform float r;out vec4 o;void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y);
  float d=box(p-vec2(0,7.*s),b,r),a=(dk>.5?.5:.13)*exp(-pow(max(d+6.*s,0.)/(13.*s),1.35)),g=(dk>.5?.34:.30)*exp(-max(box(p-vec2(0,9.*s),vec4(b.xy,b.zw-4.*s),r),0.)/(9.*s))*(1.-t.a*.8);
  o=vec4(t.rgb*g*(dk>.5?1.:.9),max(a,dk>.5?0.:g*.55));}`;
  const GLASS = HEAD + `flat in vec4 b,t;uniform float r;uniform vec2 L;out vec4 o;
vec3 bend(float d,float w,float T,float split){float u=1.-clamp(-d/w,.002,1.),u3=u*u*u,y=1.-u3*u,q=u3/pow(y,.75),a=atan(q*.9),n=sin(a);vec3 f=asin(n/(vec3(1.5)+vec3(-split,0,split)));return tan(a-f)*(T+pow(y,.25)*w*.9);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y);float d=box(p,b,r);if(d>1.)discard;
  vec2 e=vec2(.75,0),n=vec2(box(p+e,b,r)-box(p-e,b,r),box(p+e.yx,b,r)-box(p-e.yx,b,r));n/=max(length(n),1e-4);
  float w=min(9.*s,b.w*.7),ed=1.-clamp(-d/w,0.,1.),v=clamp((p.y-b.y)/b.w,-1.,1.),h=clamp((p.x-b.x)/b.z,-1.,1.);
  vec3 m=bend(d,w,30.*s,.12)*2.4;vec2 q=b.xy+(p-b.xy)*.9;
  vec3 g=vec3(bg(q-n*m.r,ed).r,bg(q-n*m.g,ed).g,bg(q-n*m.b,ed).b);
  float l=dot(g,vec3(.2126,.7152,.0722)),a=dot(n,L),sheen=1.-smoothstep(-1.4,1.2,v+h*.35);
  if(t.a>.5){g=mix(vec3(l),g,1.25);g=g*.62+vec3(.05)+t.rgb*.085;g+=.075*sheen;g+=t.rgb*.16*ed*ed*smoothstep(-.2,1.,v);}
  else if(dk>.5){vec3 c=t.rgb*(.78+.35*l)+g*g*.34;c*=.90+.22*sheen;c+=t.rgb*.22*smoothstep(.1,1.,v)*(.4+.6*ed);g=c+.035*sheen;}
  else{vec3 c=mix(t.rgb,g,.16)*(.985+.05*sheen)+.05*sheen;g=c-(1.-t.rgb)*.16*ed*ed*smoothstep(-.2,1.,v);}
  /* white words have to stay readable where bright light falls through */
  if(dk>.5){float Y=dot(pow(max(g,0.),vec3(2.2)),vec3(.2126,.7152,.0722));g*=pow(min(1.,.175/max(Y,1e-4)),.42);}
  /* a hair of light along the rim: strongest at the top left, answered at the bottom right */
  g*=1.-(dk>.5?.16:.05)*exp(-sq((d+2.*s)/(1.1*s)))*(1.-max(a,0.));
  g+=(1.-smoothstep(.25*s,s,abs(d+.62*s)))*((dk>.5?.10:.30)+.95*pow(max(a,0.),2.2)+.48*pow(max(-a,0.),3.));
  g+=exp(-sq((d+3.2*s)/(2.6*s)))*(.10*max(a,0.)+.05*max(-a,0.));
  float cov=clamp(.5-d,0.,1.);o=vec4(min(g,1.)*cov,cov);}`;
  function link(gl, vs, fs) {
    const pr = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); return pr;
  }
  function glass(g, W, H, s, L, r, boxes) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const gl = cv.getContext('webgl2', {alpha: false, antialias: false, preserveDrawingBuffer: true}); if (!gl) throw Error('webgl');
    try {
      const use = pr => {
        gl.useProgram(pr); const u = n => gl.getUniformLocation(pr, n); gl.uniform2f(u('S'), W, H); gl.uniform1f(u('s'), s); gl.uniform1f(u('dk'), L.dark); gl.uniform1f(u('ph'), L.ph ?? .02); gl.uniform1i(u('kind'), L.kind); L.c.forEach((c, i) => gl.uniform3f(u('c' + i), ...hex(c)));
        gl.uniform1f(u('r'), r); gl.uniform2f(u('L'), Math.cos(-2.15), Math.sin(-2.15)); return u;
      };
      gl.viewport(0, 0, W, H); use(link(gl, FULL, GROUND)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const programs = [SHADE, GLASS].map(f => link(gl, EACH, f)); for (const pr of programs) for (let i = 0; i < boxes.length; i += 64) { const a = boxes.slice(i, i + 64), u = use(pr); gl.uniform4fv(u('R[0]'), a.flatMap(x => [x.x + x.w / 2, x.y + x.h / 2, x.w / 2, x.h / 2])); gl.uniform4fv(u('T[0]'), a.flatMap(x => [...L.tint(x.t.c.tint), L.clear ? 1 : 0])); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, a.length); }
      if (gl.isContextLost()) throw Error('lost'); g.drawImage(cv, 0, 0);
    } finally { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  }
  /* without WebGL2: the same light worked out small and enlarged, and panes of colour on it that bend nothing */
  function light(w, h, L) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), I = g.createImageData(w, h), D = I.data, {sin, min, max} = Math, ph = L.ph ?? .02, K = L.c.map(c => hex(c)), k = .5 * max(h, w * .72);
    const rise = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, fold = (x, y) => { const a = sin(x * 2.3 + y * 1.25 + 1.5 * sin(y * 1.25 + ph)); return .6 * a + .4 * sin(x * 1.6 - y * 2.9 + 1.7 * a + ph * 2) + .1 * sin(x * 7 - y * 3.1 + 3 * a); };
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) {
      const x = (i + .5 - w / 2) / k, y = (j + .5 - h / 2) / k, t = Math.random() * 1.6 - .8; let of = () => 0;
      if (L.kind === 3) {
        const f = fold(x, y), a = rise(-1, .05, f), b = rise(-.1, .75, f) * .92, c = rise(.45, 1.05, f) * .8, l = -.55 * (fold(x + .02, y) - f) / .02 - .83 * (fold(x, y + .02) - f) / .02, m = 1 + .2 * min(1.6, max(-1.6, l)), n = .09 * min(1, max(0, l * .42)) ** 2, v = .72 + .28 * rise(-1.1, .5, y);
        of = z => { let q = K[0][z] + (K[1][z] - K[0][z]) * a; q += (K[2][z] - q) * b; q += (K[3][z] - q) * c; return (q * m + K[3][z] * n) * v; };
      } else if (L.kind !== 1) {
        const u = x * .62 + y * .4 + .2 * sin(y * 1.7 + ph * 6) + .11 * sin(x * 3.1), f = max(0, .5 + .5 * sin(u * 8 + 1.4 * sin(y * 2.1))) ** 1.7, n = (.16 + .84 * f + .18 * f * sin(u * 37)) * Math.exp(-((y * .62 + .12) ** 2) * .9), q = ((u * .36 + ph) % 1 + 1) % 1 * 8, a = PAL[q | 0], b = PAL[((q | 0) + 1) % 8], e = rise(0, 1, q % 1);
        of = z => { const v = a[z] + (b[z] - a[z]) * e; return L.kind ? 1 + (v - 1) * n * .4 : (v * v * 1.15 + v * .22) * n; };
      }
      D[o] = of(0) * 255 + t; D[o + 1] = of(1) * 255 + t; D[o + 2] = of(2) * 255 + t; D[o + 3] = 255;
    }
    g.putImageData(I, 0, 0); return cv;
  }
  function plain(g, W, H, s, L, r, boxes) {
    const z = Math.min(1, 440 / Math.max(W, H)), pane = (x, i) => { g.beginPath(); const a = [x.x + i, x.y + i, x.w - 2 * i, x.h - 2 * i]; g.roundRect ? g.roundRect(...a, r - i) : g.rect(...a); };
    g.imageSmoothingQuality = 'high'; g.drawImage(light(Math.round(W * z), Math.round(H * z), L), 0, 0, W, H);
    for (const x of boxes) {
      const c = L.tint(x.t.c.tint), k = g.createLinearGradient(x.x, x.y, x.x + x.w * .3, x.y + x.h), e = g.createLinearGradient(x.x, x.y, x.x + x.w, x.y + x.h), white = (at, a) => e.addColorStop(at, `rgba(255,255,255,${a})`);
      if (L.clear) { pane(x, 0); g.fillStyle = 'rgba(8,5,22,.36)'; g.fill(); } else { g.shadowColor = css(c, .55); g.shadowBlur = 15 * s; g.shadowOffsetY = 5 * s; }
      k.addColorStop(0, css(c.map(v => Math.min(1, v * 1.08)), L.clear ? .27 : .97)); k.addColorStop(1, css(c.map(v => v * (L.dark ? .9 : .985)), L.clear ? .14 : .92)); pane(x, 0); g.fillStyle = k; g.fill(); g.shadowColor = 'transparent';
      white(0, L.dark ? .85 : 1); white(.35, .24); white(.75, .16); white(1, .5); pane(x, .5 * s); g.strokeStyle = e; g.lineWidth = s; g.stroke();
    }
  }

  /* ---- where things go. A wallpaper leaves the clock and the buttons of the lock screen alone ---- */
  const FACE = '-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Inter,Roboto,sans-serif', NUM = 'ui-rounded,"SF Pro Rounded",-apple-system,"Segoe UI",Inter,Roboto,sans-serif', HOURS = 20, GAP = 3;
  function place(shape, F) {
    const rows = F.hi - F.lo, dpr = Math.min(3, devicePixelRatio || 1);
    if (shape === 'picture') { const u = 1440 / 390, rh = 50; return {u, W: 1440, H: Math.round((96 + rows * rh + 20) * u), x: 14, w: 362, y: 96, rh, head: 1}; }
    let W = Math.round(screen.width * dpr), H = Math.round(screen.height * dpr); const k = Math.min(1, Math.sqrt(13e6 / (W * H))); W = Math.round(W * k); H = Math.round(H * k);
    if (H > W) { const u = W / 390, h = H / u, y = h * .30 + 22; return {u, W, H, x: 13, w: 364, y, rh: Math.min(56, (h * .868 - y) / rows)}; }
    const u = H / 800, w = Math.min(W / u * .66, 880), y = 118; return {u, W, H, x: (W / u - w) / 2, w, y, rh: Math.min(62, (800 * .86 - y) / rows)};
  }
  const pictures = {}, art = dark => pictures[dark] ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `beti/${dark ? 'dark' : 'light'}/name.webp${window.REL ? REL.art : ''}`; });
  async function draw(shape, look) {
    const {all, F} = Week.get(), L = LOOKS[look], P = place(shape, F), {u, W, H} = P, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), col = (P.w - HOURS) / F.n, r = Math.min(13, P.rh * .28) * u;
    const boxes = all.map(t => ({t, x: (P.x + HOURS + (t.d + t.i / t.m) * col + GAP / 2) * u, y: (P.y + (t.a - F.lo) * P.rh + GAP / 2) * u, w: (col / t.m - GAP) * u, h: (t.n * P.rh - GAP) * u}));
    try { glass(g, W, H, u, L, r, boxes); } catch { plain(g, W, H, u, L, r, boxes); }
    const ink = L.dark ? '#fff' : '#0c0c10', write = (s, x, y, font, color, gap = 0, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; if ('letterSpacing' in g) g.letterSpacing = gap * u + 'px'; g.fillText(s, x * u, y * u); };
    g.textBaseline = 'alphabetic'; g.globalAlpha = L.dark ? .92 : .8; for (let d = 0; d < F.n; d++) write(Calendar.kit.DAYS[d].slice(0, 3), P.x + HOURS + (d + .5) * col, P.y - 9, `650 ${Math.min(15, col * .19) * u}px ${FACE}`, ink, 0, 'center');
    g.globalAlpha = L.dark ? .66 : .55; for (let i = 0; i < F.hi - F.lo; i++) write(String((F.lo + i + 11) % 12 + 1), P.x + HOURS / 2 - 1, P.y + (i + .5) * P.rh + 4.2, `650 ${12 * u}px ${NUM}`, ink, 0, 'center'); g.globalAlpha = 1;
    /* the biggest type that leaves room for two lines of name */
    const wide = col > 100, sizes = wide ? [14, 13, 12] : F.n > 5 ? [10.5, 10, 9.5] : [11.5, 11, 10.5, 10], up = 5, room = f => Math.floor((P.rh - GAP - up * 2 + 2 - f) / (f * 1.13) + .04), pad = wide ? 9 : col < 62 ? 5 : 6, names = [...new Map(all.filter(t => t.m < 2).map(t => [t.c.code, t.c])).values()], fs = Short.size(sizes, room, (f, n) => names.map(c => Short.fit(c.name, c.code, (col - GAP - 2 * pad) * u, n, Week.ruler(`700 ${f * u}px ${FACE}`, -.025 * f * u)))), most = Math.max(1, room(fs)), face = `700 ${fs * u}px ${FACE}`, m = Week.ruler(face, -.025 * fs * u);
    for (const {t, x, y, w, h} of boxes) {
      const thin = t.m > 1, face_ = thin ? `700 ${fs * .86 * u}px ${FACE}` : face, m_ = thin ? Week.ruler(face_, -.025 * fs * u) : m, room_ = thin ? w - 6 * u : w - 2 * pad * u; let lines = Short.fit(t.c.name, t.c.code, room_, most, m_); if (lines.some(l => m_(l) > room_)) lines = [t.c.code.split(' ')[1]]; const c = L.dark ? '#fff' : css(rgb(.33, .10, t.c.tint)), X = x / u + (thin ? 3 : pad), Y = y / u; if (L.dark) { g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 3 * u; g.shadowOffsetY = .5 * u; }
      lines.forEach((l, i) => write(l, X, Y + up + fs * .80 + i * fs * 1.13, face_, c, -.025 * fs)); g.globalAlpha = .86; const small = `620 ${fs * .9 * u}px ${NUM}`, both = t.sec + '  ' + t.room; write(t.room && t.m < 2 && Week.ruler(small, 0)(both) <= w - 2 * pad * u ? both : t.sec, X, Y + h / u - up - 1.2, small, c); g.globalAlpha = 1; g.shadowColor = 'transparent';
    }
    if (P.head) { write(Plan.here(), P.x + 4, 52, `760 ${33 * u}px ${FACE}`, ink, -1.1); const i = await art(L.dark); if (i) g.drawImage(i, (P.x + P.w - 78) * u, 20 * u, 75 * u, 75 * u * i.height / i.width); }
    return cv;
  }

  /* ---- the sheet ---- */
  const COARSE = () => matchMedia('(pointer:coarse)').matches, APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  let S = null, shape = 'picture', look = null, ready = null, turn = 0, left = 0;
  const file = () => ready && new File([ready.blob], `Timetable ${Plan.here()}${shape === 'wall' ? ' wallpaper' : ''}.png`, {type: 'image/png'});
  function say() {
    const guess = left ? `${left === 1 ? 'One section is' : left + ' sections are'} still a guess.` : '', f = new File([''], 'a.png', {type: 'image/png'}), can = COARSE() && navigator.canShare?.({files: [f]}), wall = shape === 'wall' && APPLE, how = can && APPLE ? wall ? 'Choose Save Image, then in Photos tap Share and Use as Wallpaper.' : 'Choose Save Image in the menu that opens.' : APPLE ? 'Press and hold the picture to save it.' : '';
    S.inside.querySelector('.do').innerHTML = can && APPLE ? '<button class="pill solid" data-do="share">Save to Photos</button>' : `<button class="pill solid" data-do="save">Save</button>${can ? '<button class="pill" data-do="share">Share</button>' : window.ClipboardItem && !COARSE() ? '<button class="pill" data-do="copy">Copy</button>' : ''}`;
    S.inside.querySelector('.quiet').innerHTML = [guess, how].filter(Boolean).join('<br>');
  }
  async function show(first) {
    const mine = ++turn, box = S.inside.querySelector('.shot'); S.inside.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-selected', b.dataset.s === shape)); thumb(S.inside.querySelector('.seg'), first); S.inside.querySelectorAll('[data-look]').forEach(b => { b.setAttribute('aria-checked', b.dataset.look === look); }); say(); ready = null;
    await new Promise(r => setTimeout(r, first ? 330 : 30)); if (mine !== turn) return; const cv = await draw(shape, look), blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (mine !== turn || !blob) return; const url = URL.createObjectURL(blob), i = new Image(); i.alt = 'Your week as a picture'; i.src = url; await i.decode().catch(() => {}); if (mine !== turn) return URL.revokeObjectURL(url);
    const old = box.querySelector('img'), was = old && old.getBoundingClientRect(); if (old) setTimeout(() => URL.revokeObjectURL(old.src), 4000); ready = {blob, url}; const wall = shape === 'wall' && cv.height > cv.width, now = new Date();
    box.style.setProperty('--ar', cv.width / cv.height); box.className = 'shot' + (wall ? ' wall' : ''); box.innerHTML = wall ? `<div class="lock" aria-hidden="true"${LOOKS[look].dark ? '' : ' style="color:#0c0c10"'}><span>${now.toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'})}</span><b class="n">${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}</b></div>` : ''; box.prepend(i);
    if (!was || Math.abs(was.width - i.getBoundingClientRect().width) > 4) anim(box, {opacity: 0, transform: 'scale(.86)'}, BOUNCY); else anim(box, {opacity: .35}, SMOOTH);
  }
  function make() {
    const s = Sheet('photo', 'Save as a picture'); s.inside.innerHTML = `<div class="stand"><div class="shot"></div></div><div class="seg" role="tablist" aria-label="Shape"><em></em><button role="tab" data-s="picture">Picture</button><button role="tab" data-s="wall">Wallpaper</button></div><div class="looks" role="radiogroup" aria-label="Look">${Object.entries(LOOKS).map(([k, L]) => `<button role="radio" data-look="${k}" aria-label="${L.name}"><i class="${k}"></i></button>`).join('')}</div><div class="do"></div><p class="quiet mid" aria-live="polite"></p>`;
    s.inside.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { if (b.dataset.s !== shape) { shape = b.dataset.s; show(); } return; } if (b.dataset.look) { if (b.dataset.look !== look) { look = b.dataset.look; store.set('prism-look', look); show(); } return; }
      const f = file(), was = b.textContent, tell = t => { b.textContent = t; setTimeout(() => b.isConnected && (b.textContent = was), 1800); }; if (!f) return;
      if (b.dataset.do === 'share') { try { await navigator.share({files: [f]}); } catch (x) { if (x.name !== 'AbortError') { S.inside.querySelector('.quiet').textContent = 'Press and hold the picture to save it.'; } } return; }
      if (b.dataset.do === 'copy') { try { await navigator.clipboard.write([new ClipboardItem({'image/png': ready.blob})]); tell('Copied'); } catch { tell('Copying is off here'); } return; }
      const a = document.createElement('a'); a.href = ready.url; a.download = f.name; a.click(); tell('Saved');
    });
    return s;
  }
  function open() { S ??= make(); left = Week.get().unset; look ??= LOOKS[store.get('prism-look', '')] ? store.get('prism-look', '') : isDark() ? 'spectrum' : 'white'; const box = S.inside.querySelector('.shot'); box.innerHTML = ''; S.open(); show(true); }
  return {open, draw, LOOKS};
})();
