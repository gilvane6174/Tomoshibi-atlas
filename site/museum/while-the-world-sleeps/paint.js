// 吉岡美術館 共通「光の絵筆」
// （眠る街専用の写し。①明るすぎる所が仕上げの濃淡処理で黒く反転しないよう、0〜1に収めてから濃淡をつける（太陽の中心が黒くなっていた原因）。②昼は光のにじみ・粒・かすみを控えめにして空が真っ白に飛ばないようにする。共有の ../museum-paint.js は変えていない）
// 各展示の絵（#scene と #fx）を、深呼吸の間と同じ「細かな光の粒・やわらかなぼかし・奥のかすみ」で描き直して重ねる層。
// ・展示の仕掛けや触れる場所は、もとの絵のまま（この層は触れても反応せず、下の絵が受け取る）
// ・輪郭の線は、筆の流れにそってにじませ、光の粒に置きかえる（定規で引いたような一定の線を残さない）
// ・外部の読み込み・保存・通信はしない。動きを止めると粒も止まる。動きを減らす設定では、ゆらぎを止める
// ・WebGL が使えない、または重すぎるときは、自動でこの層を外し、もとの絵だけを見せる
(function () {
  'use strict';
  const D = document, G = window;
  const B = D.body;
  if (!B || B.dataset.paint === 'off') return;

  // WebGL の絵を後から読めるようにする（この層より先に getContext が呼ばれる前に入れる）
  try {
    const P = G.HTMLCanvasElement && G.HTMLCanvasElement.prototype;
    if (P && P.getContext && !P.__muPaint) {
      const orig = P.getContext;
      P.getContext = function (type, opts) {
        if ((type === 'webgl' || type === 'experimental-webgl' || type === 'webgl2') && this.id !== 'paint') {
          opts = Object.assign({}, opts || {}, { preserveDrawingBuffer: true });
        }
        return orig.call(this, type, opts);
      };
      P.__muPaint = true;
    }
  } catch (e) { /* なくても動く */ }

  function init() {
  // ---------------- 展示ごとの調子 ----------------
  // soft: 筆のにじみ(px) / haze: 奥のかすみ / base: もとの絵の明るさ / grain: 粒の量 / gain: 粒の明るさ
  // bloom: 光のにじみ / dust: 漂う光のちり(数) / dustCol: ちりの色 / sh, hi: 影と光の色味 / vig: 周辺の暗さ / sat: 彩度
  const PRESETS = {
    base: { soft: 2.4, keep: 0.16, haze: 0.12, con: 0.45, base: 0.86, cell: 2.3, gain: 1.10, bloom: 0.45, dust: 160, dustCol: [1.0, 0.92, 0.80], sh: [0.02, 0.03, 0.06], hi: [1.0, 0.97, 0.92], vig: 0.42, sat: 1.06, big: 0.025, thr: 0.05, dark: 0.22, gam: 1.0 },
    hearth: { soft: 2.6, keep: 0.14, haze: 0.20, base: 0.80, con: 0.55, cell: 2.2, gain: 1.35, bloom: 0.70, dust: 200, dustCol: [1.0, 0.78, 0.52], sh: [0.04, 0.02, 0.04], hi: [1.0, 0.88, 0.72], vig: 0.55, sat: 1.18, big: 0.05, thr: 0.04, dark: 0.30, gam: 1.06 },
    glow: { soft: 2.5, keep: 0.16, haze: 0.18, con: 0.45, base: 0.78, cell: 2.3, gain: 1.43, bloom: 0.75, dust: 300, dustCol: [0.70, 1.0, 0.92], sh: [0.01, 0.03, 0.05], hi: [0.92, 1.0, 0.98], vig: 0.50, sat: 1.12, big: 0.04, thr: 0.04, dark: 0.22, gam: 1.05 },
    harbor: { soft: 2.2, keep: 0.16, haze: 0.16, con: 0.45, base: 0.82, cell: 2.3, gain: 1.37, bloom: 0.65, dust: 200, dustCol: [1.0, 0.88, 0.66], sh: [0.02, 0.03, 0.08], hi: [1.0, 0.95, 0.86], vig: 0.46, sat: 1.05, big: 0.035, thr: 0.05, dark: 0.22, gam: 1.05 },
    nebula: { soft: 2.7, keep: 0.16, haze: 0.22, con: 0.45, base: 0.78, cell: 2.3, gain: 1.49, bloom: 0.75, dust: 260, dustCol: [0.95, 0.80, 1.0], sh: [0.04, 0.01, 0.06], hi: [1.0, 0.94, 1.0], vig: 0.52, sat: 1.15, big: 0.045, thr: 0.04, dark: 0.22, gam: 1.0 },
    aurora: { soft: 2.8, keep: 0.16, haze: 0.20, con: 0.45, base: 0.74, cell: 2.3, gain: 1.43, bloom: 0.70, dust: 260, dustCol: [0.72, 1.0, 0.86], sh: [0.01, 0.03, 0.04], hi: [0.94, 1.0, 0.96], vig: 0.55, sat: 1.10, big: 0.04, thr: 0.04, dark: 0.12, gam: 1.08 },
    oil: { soft: 2.9, keep: 0.16, haze: 0.12, con: 0.45, base: 0.84, cell: 2.3, gain: 1.04, bloom: 0.50, dust: 140, dustCol: [1.0, 0.86, 0.66], sh: [0.04, 0.03, 0.02], hi: [1.0, 0.95, 0.84], vig: 0.58, sat: 1.02, big: 0.02, thr: 0.07, dark: 0.22, gam: 1.08 },
    night: { soft: 2.2, keep: 0.16, haze: 0.14, con: 0.45, base: 0.86, cell: 2.3, gain: 1.30, bloom: 0.60, dust: 180, dustCol: [0.84, 0.90, 1.0], sh: [0.01, 0.02, 0.06], hi: [0.96, 0.97, 1.0], vig: 0.45, sat: 1.04, big: 0.035, thr: 0.04, dark: 0.22, gam: 1.0 },
    ink: { soft: 2.5, keep: 0.16, haze: 0.18, con: 0.45, base: 0.66, cell: 2.3, gain: 1.62, bloom: 0.80, dust: 240, dustCol: [0.92, 0.86, 1.0], sh: [0.03, 0.02, 0.06], hi: [1.0, 0.94, 0.90], vig: 0.50, sat: 1.10, big: 0.04, thr: 0.05, dark: 0.22, gam: 1.0 },
    dream: { soft: 2.4, keep: 0.16, haze: 0.16, con: 0.45, base: 0.82, cell: 2.3, gain: 1.23, bloom: 0.60, dust: 220, dustCol: [1.0, 0.90, 0.96], sh: [0.03, 0.02, 0.05], hi: [1.0, 0.96, 0.94], vig: 0.44, sat: 1.08, big: 0.035, thr: 0.05, dark: 0.22, gam: 1.0 },
    film: { soft: 1.6, keep: 0.30, haze: 0.10, con: 0.45, base: 0.90, cell: 2.3, gain: 0.91, bloom: 0.45, dust: 120, dustCol: [1.0, 0.94, 0.90], sh: [0.03, 0.02, 0.04], hi: [1.0, 0.97, 0.94], vig: 0.40, sat: 1.02, big: 0.02, thr: 0.08, dark: 0.22, gam: 1.0 },
  };
  const P0 = PRESETS[B.dataset.paint] || PRESETS.base;

  const reduceQ = G.matchMedia ? G.matchMedia('(prefers-reduced-motion: reduce)') : null;

  // ---------------- 層を作る ----------------
  const scene = D.getElementById('scene');
  if (!scene) return;
  const cv = D.createElement('canvas');
  cv.id = 'paint';
  cv.setAttribute('aria-hidden', 'true');
  const fxEl = D.getElementById('fx');
  const anchor = fxEl && fxEl.parentNode === scene.parentNode ? fxEl : scene;
  anchor.parentNode.insertBefore(cv, anchor.nextSibling);

  let gl = null;
  try { gl = cv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  if (!gl) { cv.remove(); return; }
  let shown = null, off = false;
  function show(on) { if (on === shown) return; shown = on; cv.style.visibility = on ? '' : 'hidden'; B.classList.toggle('mu-paint', on); }
  function stop() { off = true; B.classList.remove('mu-paint'); cv.remove(); }
  const vtf = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 0;

  const src = D.createElement('canvas');
  const sx = src.getContext('2d');

  // ---------------- シェーダ ----------------
  const VS_Q = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const NOISE = [
    'float h21(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}',
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    'return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}',
    'float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}',
  ].join('\n');
  const FS_BLUR = 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){' +
    'vec4 c=texture2D(t,v)*.227;c+=(texture2D(t,v+d*1.385)+texture2D(t,v-d*1.385))*.316;c+=(texture2D(t,v+d*3.231)+texture2D(t,v-d*3.231))*.070;gl_FragColor=c;}';
  const FS_COMP = [
    'precision highp float;varying vec2 v;uniform sampler2D S,Bl;uniform vec2 res;uniform float tm,soft,haze,base,bloom,vig,sat,dark,brt,keep,gam,con,tk;uniform vec3 sh,hi;',
    NOISE,
    'float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}',
    'void main(){',
    ' vec2 px=1./res;',
    // 筆の流れ：ゆっくり動く流れの場にそって、短い筆でなでる（輪郭の線をにじませる）
    ' float a=fb(v*vec2(res.x/res.y,1.)*3.1+vec2(tm*.011,-tm*.007))*6.2832*1.6;',
    ' vec2 dir=vec2(cos(a),sin(a))*px*soft;',
    ' vec2 j=(vec2(vn(v*res*.21),vn(v*res*.21+9.))-.5)*px*soft*.9;',
    ' vec3 c=vec3(0.);float w=0.;',
    ' for(int i=-3;i<=3;i++){float fi=float(i);float k=1.-abs(fi)/4.;c+=texture2D(S,v+j+dir*fi).rgb*k;w+=k;}',
    ' c/=w;',
    ' vec3 o=texture2D(S,v).rgb;',
    ' float det=abs(lu(o)-lu(c));',
    ' c=mix(c,o,max(keep,smoothstep(tk,tk+.22,det)*.9));',
    ' vec3 bl=texture2D(Bl,v).rgb;',
    // 奥のかすみ：明るい所のまわりにやわらかな光、暗い所は少し沈める
    ' float depthHaze=haze*(.25+.75*smoothstep(.12,.5,length((v-vec2(.5,.47))*vec2(1.25,1.6))));',
    ' c=mix(c,bl,depthHaze);',
    ' c*=base;',
    ' float bl_l=lu(bl);',
    ' c+=bl*smoothstep(.45,1.,bl_l)*bloom;',
    ' c=pow(max(c,0.),vec3(gam));',
    ' c=mix(vec3(lu(c)),c,sat);',
    ' c=clamp(c,0.,1.);',
    ' c=mix(c,c*c*(3.-2.*c),con);',
    // 画布の目（紙の凹凸）：ごく弱く
    ' float paper=fb(v*res*.18)*.6+vn(v*res*.9)*.4;',
    ' c*=1.+(paper-.5)*.07;',
    // 色味：影は深く、光はあたたかく
    ' float L=lu(c);',
    ' c=mix(c+sh*(1.-L),c*hi,smoothstep(.2,.9,L));',
    ' c*=1.-dark*(1.-smoothstep(.0,.5,L))*.6;',
    ' vec2 q=(v-.5)*vec2(res.x/res.y,1.);',
    ' c*=mix(1.,1.-vig,smoothstep(.35,1.05,length(q)*1.15));',
    ' c*=brt;',
    ' c+=(h21(v*res+fract(tm*7.13)*91.)-.5)*.028;',
    ' gl_FragColor=vec4(max(c,0.),1.);',
    '}',
  ].join('\n');
  // 光の粒：もとの絵の色を拾い、奥行き（被写界深度）に応じて大きさとぼけを変える
  const VS_P = [
    'precision highp float;attribute vec2 h;attribute vec4 r;uniform sampler2D S,Bl;uniform vec2 res;uniform float tm,cell,gain,big,thr,br,dpr,mode,amp;',
    'varying vec3 col;varying float al,sz,dof;',
    'void main(){',
    ' vec2 p=h;',
    ' float ph=r.z*6.2832;',
    ' if(mode>.5){',
    // 漂う光のちり：ゆっくり上へ、左右にゆれる
    '  p=vec2(fract(h.x+sin(tm*.05*(.5+r.y)+ph)*.03+tm*.004*(r.x-.5)),fract(h.y+tm*.008*(.3+r.y)));',
    '  col=vec3(1.);al=(.25+.75*r.w)*(.5+.5*sin(tm*(.4+r.x)+ph));dof=r.x;',
    '  sz=mix(1.4,10.,pow(r.x,3.))*dpr;al*=mix(1.,.22,pow(r.x,2.));',
    '  gl_Position=vec4(p*2.-1.,0.,1.);gl_PointSize=sz;return;',
    ' }',
    ' p+=(r.xy-.5)*cell/res;',
    ' p+=vec2(sin(tm*.31+ph),cos(tm*.27+ph*1.3))*amp*cell*.35/res;',
    ' vec3 c=texture2D(S,p).rgb;',
    ' vec3 b=texture2D(Bl,p).rgb;',
    ' float L=dot(c,vec3(.299,.587,.114));',
    ' float bL=dot(b,vec3(.299,.587,.114));float e=abs(L-bL);float pk=max(L-bL,0.);',
    ' float d=r.w;',
    ' float isBig=step(1.-big,d)*smoothstep(.55,.75,L)*smoothstep(.03,.1,pk);',
    ' col=max(mix(vec3(L),mix(c,b*1.15,isBig*.7),1.35),0.)*1.15;',
    ' float tw=.72+.28*sin(tm*(.6+r.y*1.7)+ph)*amp;',
    ' al=gain*br*tw*smoothstep(thr,thr+.35,L);',
    ' al*=mix(.04+.96*max(smoothstep(.015,.12,e),smoothstep(.02,.1,pk)*smoothstep(.5,.9,L)),.28,step(.5,isBig));',
    ' al*=1.-.75*smoothstep(.55,.9,bL)*(1.-smoothstep(.02,.1,e));',
    ' dof=step(.5,isBig);',
    ' sz=(mix(.9,1.7,r.y)+step(.5,isBig)*mix(5.,14.,r.x))*dpr*(.75+.5*L);',
    ' if(al<.012){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=0.;return;}',
    ' gl_Position=vec4(p*2.-1.,0.,1.);gl_PointSize=sz;',
    '}',
  ].join('\n');
  const FS_P = [
    'precision mediump float;varying vec3 col;varying float al,sz,dof;uniform vec3 dc;uniform float fmode;',
    'void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;',
    ' float core=exp(-r*r*3.2);',
    ' float disc=smoothstep(1.,.78,r)*(.55+.45*smoothstep(.55,.95,r));',
    ' float k=mix(core,disc*.75+core*.25,dof);',
    ' vec3 c=fmode>.5?dc:col;',
    ' gl_FragColor=vec4(c*k*al,1.);}',
  ].join('\n');

  function sh_(type, s) { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  function prog(vs, fs) {
    const p = gl.createProgram(); gl.attachShader(p, sh_(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh_(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u, a: (nm) => gl.getAttribLocation(p, nm) };
  }
  let pBlur, pComp, pPart;
  try { pBlur = prog(VS_Q, FS_BLUR); pComp = prog(VS_Q, FS_COMP); if (vtf) pPart = prog(VS_P, FS_P); } catch (e) { if (G.__muDebug) G.__muDebug(e); stop(); return; }

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  function tex(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  }
  function fbo(w, h) { const t = tex(w, h); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, w, h }; }
  const texS = tex();
  let fA = null, fB2 = null;

  // 粒の配置（画面の大きさが変わったら作り直す）
  const bufP = gl.createBuffer(), bufD = gl.createBuffer();
  let nP = 0, nD = 0;
  function seeded(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function buildPoints(W, H, cell) {
    const r = seeded(20261216);
    const cols = Math.max(8, Math.floor(W / cell)), rows = Math.max(8, Math.floor(H / cell));
    nP = cols * rows;
    const a = new Float32Array(nP * 6); let o = 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      a[o++] = (x + 0.5) / cols; a[o++] = (y + 0.5) / rows; a[o++] = r(); a[o++] = r(); a[o++] = r(); a[o++] = r();
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    nD = Math.round(P0.dust * (lite ? 0.5 : 1));
    const d = new Float32Array(nD * 6); o = 0;
    for (let i = 0; i < nD; i++) { d[o++] = r(); d[o++] = r(); d[o++] = r(); d[o++] = r(); d[o++] = r(); d[o++] = r(); }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  }

  // ---------------- 大きさ ----------------
  let W = 0, H = 0, dpr = 1, lite = false;
  const qSel = D.getElementById('quality');
  function wantLite() { return (qSel && qSel.value === 'eco') || lite; }
  function resize() {
    const vw = Math.max(1, G.innerWidth || scene.clientWidth || 1), vh = Math.max(1, G.innerHeight || scene.clientHeight || 1);
    const hi = qSel && qSel.value === 'high';
    dpr = Math.min(G.devicePixelRatio || 1, hi ? 2 : 1.5);
    let w = Math.round(vw * dpr), h = Math.round(vh * dpr);
    const cap = qSel && qSel.value === 'eco' ? 860 : wantLite() ? 1100 : (hi ? 2200 : 1700);
    if (Math.max(w, h) > cap) { const s = cap / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); dpr *= s; }
    if (w === W && h === H && fA) return;
    W = w; H = h; cv.width = W; cv.height = H; src.width = W; src.height = H;
    for (const o of [fA, fB2]) if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } // 前の大きさの下地を片づける
    fA = fbo(Math.max(2, W >> 2), Math.max(2, H >> 2)); fB2 = fbo(Math.max(2, W >> 2), Math.max(2, H >> 2));
    const cell = (P0.cell || 3) * (wantLite() ? 1.8 : 1) * Math.max(1, dpr * 0.8);
    buildPoints(W, H, cell);
  }
  G.addEventListener('resize', resize);
  if (qSel) qSel.addEventListener('change', () => { lite = qSel.value === 'eco'; slow = 0; W = 0; resize(); }); // 選び直したら、自動で軽くした分も測り直す

  // ---------------- 止める ----------------
  let frozen = false;
  function motionOff() {
    if (reduceQ && reduceQ.matches) return true;
    const pb = D.getElementById('pause') || D.getElementById('bPlay');
    if (pb && pb.getAttribute('aria-pressed') === 'true') return true;
    return B.classList.contains('paused') || B.classList.contains('st-paused');
  }

  // ---------------- 描く ----------------
  let tm = 0, last = 0, slow = 0, frames = 0;
  function sourceReady() {
    if (B.classList.contains('no-gl')) return false;
    const cs = scene.width > 1 && scene.height > 1;
    return cs;
  }
  function drawQuad(pr) { gl.bindBuffer(gl.ARRAY_BUFFER, quad); const l = pr.a('p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(l); }
  function blurPass(from, to, dx, dy) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h);
    gl.useProgram(pBlur.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from); gl.uniform1i(pBlur.u.t, 0); gl.uniform2f(pBlur.u.d, dx, dy);
    drawQuad(pBlur);
  }
  function breathAt(t) { const ph = (t % 10) / 10; return ph < 0.4 ? 0.5 - 0.5 * Math.cos(Math.PI * ph / 0.4) : 0.5 + 0.5 * Math.cos(Math.PI * (ph - 0.4) / 0.6); }

  function frame(now) {
    if (off) return;
    G.requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now;
    frozen = motionOff();
    if (!frozen) tm += dt;
    if (!sourceReady()) { show(false); return; }
    show(true);
    resize();
    // 速さを見て、重ければ軽くし、それでも重ければこの層を外す
    frames++;
    if (!lite && qSel && qSel.value === 'eco') lite = true; // 「軽い」は、はじめから少なめに。それでも重ければ、この層を外す
    if (frames > 30 && dt > 0.045) slow++; else if (slow > 0) slow -= 0.25;
    if (slow > 50 && !lite) { lite = true; slow = 0; W = 0; resize(); }
    else if (slow > 60 && lite) { stop(); return; }

    // もとの絵を集める（#scene の上に #fx を重ねる）
    sx.globalCompositeOperation = 'source-over';
    sx.fillStyle = '#000'; sx.fillRect(0, 0, W, H);
    try { sx.drawImage(scene, 0, 0, W, H); } catch (e) { /* 読めないときは前の絵 */ }
    if (fxEl && !B.classList.contains('fx-in-gl') && fxEl.width > 1) { try { sx.drawImage(fxEl, 0, 0, W, H); } catch (e) { /* 同上 */ } }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texS);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    // ぼかし（奥のかすみ・光のにじみ）
    gl.disable(gl.BLEND);
    blurPass(texS, fA, 1.5 / fA.w, 0);
    blurPass(fA.t, fB2, 0, 1.5 / fA.h);
    blurPass(fB2.t, fA, 3.2 / fA.w, 0);
    blurPass(fA.t, fB2, 0, 3.2 / fA.h);

    const br = 0.86 + 0.22 * breathAt(tm);
    // 下地
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(pComp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texS); gl.uniform1i(pComp.u.S, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fB2.t); gl.uniform1i(pComp.u.Bl, 1);
    const u = pComp.u;
    // 眠る街の昼：明るい空が光のにじみと粒で真っ白に飛ばないよう、昼の明るさ（#scene に置かれた数値）に合わせて控えめにする
    const dayK = Math.min(1, Math.max(0, +scene.__day || 0));
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.tm, tm); gl.uniform1f(u.soft, P0.soft * Math.max(1, dpr)); gl.uniform1f(u.haze, P0.haze * (1 - 0.5 * dayK));
    gl.uniform1f(u.base, P0.base); gl.uniform1f(u.bloom, P0.bloom * (1 - 0.8 * dayK)); gl.uniform1f(u.vig, P0.vig); gl.uniform1f(u.sat, P0.sat);
    gl.uniform1f(u.dark, P0.dark || 0); gl.uniform1f(u.keep, P0.keep == null ? 0.35 : P0.keep); gl.uniform1f(u.gam, P0.gam || 1); gl.uniform1f(u.con, P0.con == null ? 0.35 : P0.con); gl.uniform1f(u.tk, P0.tk || 0.22); gl.uniform1f(u.brt, 0.97 + 0.05 * breathAt(tm));
    gl.uniform3fv(u.sh, P0.sh); gl.uniform3fv(u.hi, P0.hi);
    drawQuad(pComp);

    // 光の粒・漂う光のちり
    if (pPart) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      gl.useProgram(pPart.p);
      const v = pPart.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texS); gl.uniform1i(v.S, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fB2.t); gl.uniform1i(v.Bl, 1);
      gl.uniform2f(v.res, W, H); gl.uniform1f(v.tm, tm); gl.uniform1f(v.cell, (P0.cell || 3) * Math.max(1, dpr * 0.8));
      gl.uniform1f(v.gain, P0.gain * (lite ? 1.25 : 1) * (1 - 0.5 * dayK)); gl.uniform1f(v.big, P0.big); gl.uniform1f(v.thr, P0.thr); gl.uniform1f(v.br, br);
      gl.uniform1f(v.dpr, Math.max(1, dpr)); gl.uniform1f(v.amp, frozen ? 0 : 1);
      gl.uniform3fv(v.dc, P0.dustCol);
      const la = pPart.a('h'), lr = pPart.a('r');
      gl.enableVertexAttribArray(la); gl.enableVertexAttribArray(lr);
      gl.uniform1f(v.mode, 0); gl.uniform1f(v.fmode, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(lr, 4, gl.FLOAT, false, 24, 8);
      gl.drawArrays(gl.POINTS, 0, nP);
      if (nD) {
        gl.uniform1f(v.mode, 1); gl.uniform1f(v.fmode, 1);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(lr, 4, gl.FLOAT, false, 24, 8);
        gl.drawArrays(gl.POINTS, 0, nD);
      }
      gl.disableVertexAttribArray(la); gl.disableVertexAttribArray(lr);
      gl.disable(gl.BLEND);
    }
  }

  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
  resize(); G.requestAnimationFrame(frame);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else G.setTimeout(init, 0);
})();
