// 吉岡美術館 No. 01「深呼吸の間」：光の粒で描く環境映像（WebGL）。
// 外部への通信・保存はしない（Cookie・保存領域なし）。文字は textContent だけで入れる。
// の手直し：鯨の頭の形、回らずに膨らんではじける動き、透明な小魚、立方体の平行投影、
// 立方体の中の景色（小川・池）、画面全体の天気（雨・雪・星・雲）、英語版。
// 粒を細かく多く（被写界深度・やわらかな光・奥行きのかすみ）、一本ずつ見分けられる木々（幹・枝・重なる樹冠）、
// 水の立方体の中を泳ぐ鯨、画面の大きさに合わせた構図（スマホ・iPad）、触れると鯨がふり向いて歌う波紋、長押しで森が息を吸う、呼吸の光の輪。
(() => {
'use strict';

/* ---------- 基本 ---------- */
const $ = (id) => document.getElementById(id);
const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');
const L = (ja, en) => (EN ? en : ja);
const cv = $('scene');
let seed = 20261208;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const R = (a, b) => a + (b - a) * rnd();
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeIO = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const TAU = Math.PI * 2;
const gauss = () => { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rnd()); };
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// 呼吸を「吸って（4秒）→止めて（2秒）→吐いて（6秒）」の12秒にし、鼓動もこの流れに合わせる
const BP = 12, BP_IN = 4 / 12, BP_HOLD = 6 / 12;
function breath(t) {
  const ph = (((t % BP) + BP) % BP) / BP;
  const b = ph < BP_IN ? ease(ph / BP_IN) : ph < BP_HOLD ? 1 : 1 - ease((ph - BP_HOLD) / (1 - BP_HOLD));
  // 止めている間は、ほんの少しだけ張りつめて揺れる
  const hold = ph >= BP_IN && ph < BP_HOLD ? 0.025 * Math.sin(((ph - BP_IN) / (BP_HOLD - BP_IN)) * Math.PI) : 0;
  return clamp(b + hold, 0, 1.06);
}

/* ---------- 行列 ---------- */
const M4 = {
  I() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = (2 * f * n) / (n - f); return o; },
  look(e, c, u) {
    let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; let l = Math.hypot(...z); z = z.map((v) => v / l);
    let x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; l = Math.hypot(...x); x = x.map((v) => v / l);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const d = (a) => a[0] * e[0] + a[1] * e[1] + a[2] * e[2];
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x), -d(y), -d(z), 1]);
  },
  rx(a) { const m = M4.I(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  ry(a) { const m = M4.I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
  rz(a) { const m = M4.I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
  s(k) { const m = M4.I(); m[0] = m[5] = m[10] = k; return m; },
  t(x, y, z) { const m = M4.I(); m[12] = x; m[13] = y; m[14] = z; return m; },
  chain(...ms) { return ms.reduce((a, b) => M4.mul(a, b)); },
  lerp(a, b, k) { const o = new Float32Array(16); for (let i = 0; i < 16; i++) o[i] = lerp(a[i], b[i], k); return o; },
  // 点を行列で移す（w で割る）
  xf(m, p) { const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12] * (p[3] ?? 1), y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13] * (p[3] ?? 1), z = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14] * (p[3] ?? 1), w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15] * (p[3] ?? 1); return [x / w, y / w, z / w]; },
  inv(m) {
    const a = m, o = new Float32Array(16);
    o[0] = a[5] * a[10] * a[15] - a[5] * a[11] * a[14] - a[9] * a[6] * a[15] + a[9] * a[7] * a[14] + a[13] * a[6] * a[11] - a[13] * a[7] * a[10];
    o[4] = -a[4] * a[10] * a[15] + a[4] * a[11] * a[14] + a[8] * a[6] * a[15] - a[8] * a[7] * a[14] - a[12] * a[6] * a[11] + a[12] * a[7] * a[10];
    o[8] = a[4] * a[9] * a[15] - a[4] * a[11] * a[13] - a[8] * a[5] * a[15] + a[8] * a[7] * a[13] + a[12] * a[5] * a[11] - a[12] * a[7] * a[9];
    o[12] = -a[4] * a[9] * a[14] + a[4] * a[10] * a[13] + a[8] * a[5] * a[14] - a[8] * a[6] * a[13] - a[12] * a[5] * a[10] + a[12] * a[6] * a[9];
    o[1] = -a[1] * a[10] * a[15] + a[1] * a[11] * a[14] + a[9] * a[2] * a[15] - a[9] * a[3] * a[14] - a[13] * a[2] * a[11] + a[13] * a[3] * a[10];
    o[5] = a[0] * a[10] * a[15] - a[0] * a[11] * a[14] - a[8] * a[2] * a[15] + a[8] * a[3] * a[14] + a[12] * a[2] * a[11] - a[12] * a[3] * a[10];
    o[9] = -a[0] * a[9] * a[15] + a[0] * a[11] * a[13] + a[8] * a[1] * a[15] - a[8] * a[3] * a[13] - a[12] * a[1] * a[11] + a[12] * a[3] * a[9];
    o[13] = a[0] * a[9] * a[14] - a[0] * a[10] * a[13] - a[8] * a[1] * a[14] + a[8] * a[2] * a[13] + a[12] * a[1] * a[10] - a[12] * a[2] * a[9];
    o[2] = a[1] * a[6] * a[15] - a[1] * a[7] * a[14] - a[5] * a[2] * a[15] + a[5] * a[3] * a[14] + a[13] * a[2] * a[7] - a[13] * a[3] * a[6];
    o[6] = -a[0] * a[6] * a[15] + a[0] * a[7] * a[14] + a[4] * a[2] * a[15] - a[4] * a[3] * a[14] - a[12] * a[2] * a[7] + a[12] * a[3] * a[6];
    o[10] = a[0] * a[5] * a[15] - a[0] * a[7] * a[13] - a[4] * a[1] * a[15] + a[4] * a[3] * a[13] + a[12] * a[1] * a[7] - a[12] * a[3] * a[5];
    o[14] = -a[0] * a[5] * a[14] + a[0] * a[6] * a[13] + a[4] * a[1] * a[14] - a[4] * a[2] * a[13] - a[12] * a[1] * a[6] + a[12] * a[2] * a[5];
    o[3] = -a[1] * a[6] * a[11] + a[1] * a[7] * a[10] + a[5] * a[2] * a[11] - a[5] * a[3] * a[10] - a[9] * a[2] * a[7] + a[9] * a[3] * a[6];
    o[7] = a[0] * a[6] * a[11] - a[0] * a[7] * a[10] - a[4] * a[2] * a[11] + a[4] * a[3] * a[10] + a[8] * a[2] * a[7] - a[8] * a[3] * a[6];
    o[11] = -a[0] * a[5] * a[11] + a[0] * a[7] * a[9] + a[4] * a[1] * a[11] - a[4] * a[3] * a[9] - a[8] * a[1] * a[7] + a[8] * a[3] * a[5];
    o[15] = a[0] * a[5] * a[10] - a[0] * a[6] * a[9] - a[4] * a[1] * a[10] + a[4] * a[2] * a[9] + a[8] * a[1] * a[6] - a[8] * a[2] * a[5];
    const det = a[0] * o[0] + a[1] * o[4] + a[2] * o[8] + a[3] * o[12];
    if (!det) return null; for (let i = 0; i < 16; i++) o[i] /= det; return o;
  },
};

/* ---------- WebGL の準備 ---------- */
const gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
function noGL(msg) {
  document.body.classList.add('fallback'); $('text').classList.add('show');
  $('textBody').textContent = msg;
  $('skip').classList.add('hide');
}
if (!gl) { noGL(L('この端末やブラウザでは、光の粒の映像（WebGL）を表示できません。景色：深い海のような暗い空間で、光の粒でできた水の立方体が鯨に変わり、光にほどけて白へ。水の底から泡とのぼって熱帯の森をぬけ、白い空間に景色の入った立方体が浮かびます。', 'This device or browser cannot show the particle animation (WebGL). Scene: in a dark space like the deep sea, a cube of water made of particles of light turns into a whale, swells and bursts into light, turning white. Rising from the sea floor with bubbles, it passes through a tropical forest, and a cube holding a landscape floats in a white space.')); return; }

function sh(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function prog(vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), u = {};
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const name = info.name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, info.name); }
  const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES), a = {};
  for (let i = 0; i < na; i++) { const info = gl.getActiveAttrib(p, i); a[info.name] = gl.getAttribLocation(p, info.name); }
  return { p, u, a };
}

const GLSL_COMMON = `
float cau(vec2 p, float t){ return pow(abs(sin(p.x*3.1+t*1.2+sin(p.y*2.3+t*.7))*sin(p.y*2.9-t*.9+sin(p.x*1.7-t*.5))), 2.5); }
`;
/* 画面全体の天気：雨すじ・雪・星・雲を、計算だけで描く */
const GLSL_SKY = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
// 架空の星座（実在の星座ではない）。数と混沌に戻し、格子は流さず（線が跳ばない）、全体を一枚で回す。色は毒々しさと自然な光の中間
vec3 constL(vec2 q, float t){
  vec3 col=vec3(0.);
  for(int L=0;L<2;L++){
    float fl=float(L);
    vec2 gg=q*(2.1+fl*1.3)+vec2(fl*3.7,0.);
    vec2 id=floor(gg), f=fract(gg);
    float r=h21(id+fl*11.);
    if(r>.42){
      vec2 prev=vec2(h21(id+1.1),h21(id+2.3))*.7+.15;
      // 星は芯・にじみ・細い光の十字で、発光しているように。線は細く、なめらかに
      vec2 q0=f-prev; float d=1e3, gp=exp(-dot(q0,q0)*5200.)*1.3+exp(-dot(q0,q0)*420.)*.28+(exp(-abs(q0.x)*260.)*exp(-abs(q0.y)*26.)+exp(-abs(q0.y)*260.)*exp(-abs(q0.x)*26.))*.22;
      for(int k=1;k<5;k++){
        float fk=float(k);
        vec2 pk=vec2(h21(id+fk*3.17),h21(id+fk*5.71))*.8+.1+.05*vec2(sin(t*.31+fk+r*9.),cos(t*.27+fk*1.7));
        vec2 pa=f-prev, ba=pk-prev; float hh=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
        vec2 qk=f-pk;
        d=min(d,length(pa-ba*hh)); gp+=exp(-dot(qk,qk)*5200.)*1.3+exp(-dot(qk,qk)*420.)*.28+(exp(-abs(qk.x)*260.)*exp(-abs(qk.y)*26.)+exp(-abs(qk.y)*260.)*exp(-abs(qk.x)*26.))*.22; prev=pk;
      }
      vec3 cc=mix(vec3(.83,1.,.47),vec3(.95,.39,.64),fract(r*7.));
      cc=mix(cc,vec3(.49,.89,.85),step(.78,fract(r*13.)));
      cc=mix(cc,mix(vec3(.82,.88,1.),vec3(1.,.9,.72),fract(r*3.)),.4);
      float pulse=.55+.45*sin(t*(.6+r)+r*30.);
      col+=cc*(exp(-d*d*90000.)*.42+exp(-d*d*6000.)*.16+exp(-d*d*700.)*.05)*pulse+mix(cc,vec3(1.),.45)*gp*(.8+.3*pulse);
    }
  }
  return col;
}
float constAt(vec2 q){
  float m=0.;
  for(int L=0;L<2;L++){ float fl=float(L); vec2 gg=q*(2.1+fl*1.3)+vec2(fl*3.7,0.); vec2 id=floor(gg), f=fract(gg);
    float r=h21(id+fl*11.); if(r>.42){ vec2 e=abs(f-.5); m=max(m,1.-smoothstep(.36,.46,max(e.x,e.y))); } }
  return m;
}
uniform float uRot;
vec3 meteorL(vec2 q, float t, float rate, float asp){
  vec3 col=vec3(0.);
  for(int i=0;i<14;i++){
    float fi=float(i); if(fi>=rate) break;
    float per=1.6+h21(vec2(fi,1.3))*2.4, ph=t/per+h21(vec2(fi,7.7)), n=floor(ph), u=fract(ph);
    vec2 s0=vec2(h21(vec2(fi,n))*asp*1.2-.1, .5+h21(vec2(n,fi+.5))*.65);
    vec2 dir=normalize(vec2(-.55-.6*h21(vec2(fi+n,2.)), -.4-.35*h21(vec2(n,fi))));
    vec2 head=s0+dir*u*1.5, pa=q-head;
    vec2 hq=head-vec2(asp*.5,.5); hq=mat2(cos(uRot),-sin(uRot),sin(uRot),cos(uRot))*hq; float far=1.; /* 星座とは別の層 */ float along=dot(pa,-dir); vec2 perp=pa+dir*along; float across=dot(perp,perp);
    float tail=step(0.,along)*exp(-along*8.)*exp(-across*52000.), hd=exp(-dot(pa,pa)*7000.);
    float fade=smoothstep(0.,.08,u)*(1.-smoothstep(.55,.85,u));
    vec3 mc=mix(vec3(1.,.95,.86),mix(vec3(.83,1.,.47),vec3(.95,.45,.7),h21(vec2(n,fi))),step(.55,h21(vec2(fi,n+3.))));
    col+=mc*(tail*.85+hd*1.3)*fade*far;
  }
  return col;
}
// 星の奥へ進む（光の筋が中心から外へ流れる）
vec3 warpL(vec2 uv, float t, float asp){
  vec2 p=(uv-.5)*vec2(asp,1.); float a=atan(p.y,p.x)/6.2832+.5, r=length(p)+1e-4;
  vec3 col=vec3(0.);
  for(int L=0;L<3;L++){
    float fl=float(L), nn=70.+fl*45.;
    float sec=floor(a*nn), h=h21(vec2(sec,fl+1.));
    float z=fract(h*3.1+t*(.18+.08*fl)), rr=z*z*1.3;
    float ad=abs(fract(a*nn)-.5), len=.015+z*.16;
    float streak=exp(-ad*ad*90.)*smoothstep(len,0.,rr-r)*step(r,rr+.004)*step(.3,h);
    col+=mix(vec3(.78,.86,1.),mix(vec3(.95,.5,.8),vec3(.83,1.,.5),fract(h*5.)),step(.72,h))*streak*z*1.8;
  }
  return col;
}
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
float fbm(vec2 p){ float a=0., w=.5; for(int i=0;i<5;i++){ a+=w*vnoise(p); p=p*2.03+vec2(1.7,9.2); w*=.5; } return a; }
float rainL(vec2 q, float t, float slant, float layer){
  float sc=26.+layer*22.; vec2 p=vec2(q.x*sc+q.y*sc*slant*.35, q.y*sc*.075+t*(1.9+layer*.9));
  vec2 id=floor(p), f=fract(p); float r=h21(id+layer*17.3);
  float x=abs(f.x-.15-.7*fract(r*7.13));
  float len=smoothstep(0.,.18,f.y)*smoothstep(1.,.42,f.y);
  return step(.62,r)*smoothstep(.06,0.,x)*len*(.55+.45*fract(r*3.7));
}
float snowL(vec2 q, float t, float layer, float wind){
  float sc=5.+layer*4.5; vec2 p=q*sc; p.y+=t*(.18+.1*layer); p.x+=t*wind*.25+sin(p.y*.7+layer*2.1+t*.4)*.35;
  vec2 id=floor(p), f=fract(p)-.5; float r=h21(id+layer*31.7);
  vec2 o=(vec2(h21(id+1.7),h21(id+4.2))-.5)*.62; float d=length(f-o);
  float sz=.05+.07*fract(r*5.1)*(1.-layer*.18);
  return step(.5,r)*smoothstep(sz,sz*.25,d)*(.45+.55*fract(r*9.3));
}
vec3 starsL(vec2 q, float t){
  vec3 c=vec3(0.);
  for(int L=0;L<3;L++){ float fl=float(L); float sc=32.+fl*48.; vec2 g=q*sc; vec2 id=floor(g), f=fract(g)-.5;
    float r=h21(id+fl*7.1); if(r>.83){ vec2 o=(vec2(h21(id+3.1),h21(id+5.7))-.5)*.7; float d=length(f-o);
      float s=(r-.83)/.17; float tw=.55+.45*sin(t*(.6+2.4*h21(id+9.))+r*40.);
      vec3 sc2=mix(vec3(.72,.82,1.),vec3(1.,.9,.74),h21(id+1.3));
      c+=sc2*(smoothstep(.07+.06*s,0.,d)*(.35+.9*s)+exp(-d*d*900.)*s*1.6)*tw*(1.-fl*.22); } }
  return c;
}
// 嵐の背景を舞っていた光の粒の葉は外した（運用者の指示）
// 嵐の稲妻。上から下へ一本、すっと落ちる。光り方は太陽と同じ（白に近い芯、細い光の帯、やわらかな金色のにじみ）
// 先端の光の玉と、まわりに降る細かな光の粒（「雷の塊みたいなの降ってる」）は外した。一本の稲妻と画面全体の一度の光だけ
// 返り値：x=芯 y=光の帯 z=にじみ
vec3 boltL(vec2 uv, float seed, float asp, float bx0, float grow){
  vec2 q=uv*vec2(asp,1.); float s=seed;
  // 縦長の画面でも端で切れないよう、横のゆれは画面の幅に合わせて小さくし、傾きは画面の内側へ向ける
  float kx=clamp(asp,.55,1.);
  float x0=bx0*asp, yEnd=.30+.20*h21(vec2(s,2.7)), lean=-sign(bx0-.5)*h21(vec2(s,3.9))*.18*kx;
  float y=q.y, yTip=mix(1.04,yEnd,grow);
  float bx=x0+lean*(1.-y)+kx*(.085*(vnoise(vec2(y*5.,s*7.1))-.5)+.036*(vnoise(vec2(y*19.,s*3.3))-.5)+.010*(vnoise(vec2(y*61.,s))-.5));
  float d=abs(q.x-bx);
  float on=smoothstep(yTip-.004,yTip+.02,y)*smoothstep(yEnd-.02,yEnd+.05,y);
  float w=mix(.45,1.,smoothstep(yEnd,1.,y)); // 下へ行くほど細く
  float onH=smoothstep(yTip-.14,yTip+.08,y)*smoothstep(yEnd-.14,yEnd+.08,y); // にじみは端をぼかして、横に切れ目が出ないように
  float core=exp(-d*d*52000./w)*on, band=exp(-d*d*3200./w)*on, halo=exp(-d*16.)*onH;
  // 枝を一本（幹が通り過ぎてから伸びる）
  float ys=mix(1.,yEnd,.45), sg=h21(vec2(s,5.1))>.5?1.:-1.;
  float bxs=x0+lean*(1.-ys)+kx*(.085*(vnoise(vec2(ys*5.,s*7.1))-.5)+.036*(vnoise(vec2(ys*19.,s*3.3))-.5)+.010*(vnoise(vec2(ys*61.,s))-.5));
  float bb=bxs+sg*(ys-y)*.5+.025*(vnoise(vec2(y*23.,s*9.))-.5);
  float db=abs(q.x-bb), onb=step(y,ys)*smoothstep(ys-.18,ys-.08,y)*smoothstep(yTip-.004,yTip+.02,y);
  core+=exp(-db*db*90000.)*onb*.55; band+=exp(-db*db*5000.)*onb*.4; halo+=exp(-db*30.)*onb*.3;
  return vec3(core,band,halo);
}
`;

const VS_QUAD = `attribute vec2 aQ; varying vec2 vUv; void main(){ vUv=aQ*.5+.5; gl_Position=vec4(aQ,0.,1.); }`;

/* 背景：暗い深海・白い呼吸する壁・水中・青空（太陽は左上） */
const FS_BG = `precision highp float; float sq(float x){return x*x;}  varying vec2 vUv;
uniform vec3 uTop, uBot; uniform float uLand, uWall, uCaus, uTime, uBreath, uAspect, uGreyWall, uNightWall, uRip, uPulse, uSakura;
uniform vec4 uDrop[16];
uniform vec2 uSolarUV; uniform float uSolar;
uniform vec2 uPar; uniform float uBokeh; uniform vec3 uBokehCol;
uniform float uWxRain, uWxSnow, uWxStars, uWxCloud, uWxSlant, uWxWind, uWxFlash, uWxClear, uConst, uMeteor, uWarp, uWxLeaf, uBolt, uBoltSeed, uBoltX, uBoltGrow;
${GLSL_COMMON}
${GLSL_SKY}
void main(){
  vec2 uv=vUv; float shade=0., spec=0.;
  if(uRip>0.){
    vec2 sp=uv*vec2(uAspect,1.);
    vec2 n=vec2(sin(sp.y*7.+uTime*.6+sin(sp.x*4.+uTime*.35)), cos(sp.x*6.-uTime*.5+sin(sp.y*5.-uTime*.3)));
    float amp=(.0007+.0045*uPulse)*uRip;
    uv+=n*amp; shade+=(n.x+n.y)*.5*amp*2.4;
    // 鼓動のたびに、背景の壁全体がゆっくり波打つ（輪や線は描かない。大きなうねりが画面の下から上へ通り抜ける）
    { float sw=sin(sp.y*3.1-uTime*1.7+1.6*sin(sp.x*1.3+uTime*.21))*.5+.5; float sw2=sin(sp.x*2.3+sp.y*1.7+uTime*.9)*.5+.5;
      float pk=uPulse*uPulse; uv+=vec2(sw2-.5,sw-.5)*.0075*pk*uRip; shade+=((sw-.5)*.095+(sw2-.5)*.055+.012)*pk*uRip+.012*uBreath*uRip; }
    for(int i=0;i<16;i++){
      vec4 d=uDrop[i]; float age=uTime-d.z;
      if(d.w>0. && age>0. && age<5.){
        vec2 p=(vUv-d.xy)*vec2(uAspect,1.); float r=length(p)+1e-5; float Rr=age*(.1+.08*d.w);
        float env=exp(-sq((r-Rr)*16.))*exp(-age*.85)*d.w;
        float rip=sin((r-Rr)*55.)*env;
        uv+=p/r*rip*.005*uRip; shade+=rip*.05*uRip;
        float bead=exp(-r*r*1800.)*exp(-age*1.6)*d.w;
        shade-=smoothstep(.0,.03,r)*bead*.06*uRip; spec+=exp(-sq(length(p+vec2(.006,-.008))*160.))*exp(-age*1.6)*d.w*.5*uRip;
      }
    }
  }
  uv=clamp(uv,0.,1.); // 波紋で画面の外へずれた所は端にとめる
  vec2 uvP=uv+uPar*.006; // 背景は景色より少しだけ遅れて動く（奥行き）
  vec3 c=mix(uBot,uTop,smoothstep(0.,1.,uv.y));
  vec2 sp2=uv*vec2(uAspect,1.);
  if(uCaus>0.){ c+=uCaus*0.07*cau(sp2*5.,uTime)*smoothstep(.1,1.,uv.y); c+=uCaus*0.05*smoothstep(.6,1.,uv.y); }
  if(uLand>0.) c=mix(c, mix(vec3(.70,.62,.47)*(.92+.08*fbm(sp2*vec2(9.,30.))),vec3(.5,.66,.55),smoothstep(.12,.42,uv.y)), uLand*(1.-smoothstep(.32,.5,uv.y))); // 地面の下地は砂浜と草の色
  if(uWall>0.){
    float w=sin(uv.y*6.5+sin(uv.x*2.4+uTime*.13)*1.7+uTime*.09);
    w+=.6*sin(uv.y*12.-uv.x*3.+sin(uv.x*4.-uTime*.11)*1.2-uTime*.07);
    w+=.45*sin(uv.y*19.+uv.x*4.+sin(uv.x*6.+uTime*.15)*.9+uTime*.12);
    w+=.35*sin(uv.y*27.-uv.x*6.+sin(uv.x*8.-uTime*.13)*.8-uTime*.1);
    w*=.4;
    vec3 wc=vec3(.952,.958,.955)+.02*w*(.55+.7*uBreath)+.012*uBreath;
    wc=mix(wc, vec3(.82,.85,.88)+.02*w, uGreyWall);
    // 夜：深い藍色の空に、星と天の川（立方体の外の画面全体）
    vec2 qa=uv*vec2(uAspect,1.);
    vec3 night=mix(vec3(.012,.02,.055),vec3(.06,.085,.17),pow(max(uv.y,0.),1.4))+.012*w;
    float band=exp(-sq((qa.y-.62-.32*(qa.x/uAspect-.5))*3.1));
    float neb=fbm(qa*3.+vec2(uTime*.004,0.));
    night+=band*(vec3(.10,.09,.16)*neb+vec3(.05,.07,.12)*fbm(qa*9.))*.9;
    night+=starsL(qa,uTime)*(.55+.45*band);
    night+=vec3(.02,.05,.06)*smoothstep(.55,1.,fbm(qa*1.6+vec2(uTime*.01,0.)))*(1.-uv.y)*.6;
    // 星空の物語：架空の星座・流れ星・星の奥への旅。どれもゆっくり強まる
    vec2 qv=vUv*vec2(uAspect,1.); // 星座と流れ星は波紋でゆがめない
    if(uMeteor>0.) night+=meteorL(qv,uTime,uMeteor,uAspect);
    if(uConst>0.){ vec2 qs=qv-vec2(uAspect*.5,.5); float ang=uRot+.5*uConst*length(qs)*(.5+.5*sin(uTime*.05)); qs=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*qs; vec3 cc=constL(qs+vec2(uAspect*.5,.5),uTime)*uConst; night=night*(1.-clamp(dot(cc,vec3(.4))*1.6,0.,.85))+cc; night+=vec3(.06,.02,.08)*uConst*fbm(qs*2.4+uTime*.03); }
    if(uWarp>0.) night+=warpL(uv,uTime,uAspect)*uWarp;
    wc=mix(wc, night, uNightWall);
    // 雲・雨：やわらかな灰色の雲が流れる
    float cl=fbm(qa*1.8+vec2(uTime*(.012+.03*uWxWind),uTime*.004));
    wc=mix(wc, wc*mix(1.,.82,smoothstep(.35,.85,cl)), uWxCloud*(1.-uNightWall));
    // 雪：つめたい青白い光
    wc=mix(wc, mix(vec3(.80,.85,.92),vec3(.93,.95,.98),uv.y)+.015*w, uWxSnow*.55*(1.-uNightWall));
    // 晴れ：左上からのあたたかい光
    wc+=uWxClear*(1.-uNightWall)*vec3(.035,.025,.0)*exp(-dot((uv-vec2(.12,1.05))*vec2(uAspect,1.),(uv-vec2(.12,1.05))*vec2(uAspect,1.))*1.6);
    float vg=length((uv-.5)*vec2(uAspect,1.)); wc-=.05*vg*vg;
    wc-=.05*exp(-sq((uv.x-.5)*uAspect*3.2)-sq((uv.y-.2)*14.));
    // 画面全体に薄く降る雨・雪（立方体の外にも）
    float rn=0.; for(int L=0;L<3;L++) rn+=rainL(qa,uTime,uWxSlant,float(L))*(1.-float(L)*.25);
    vec3 rainCol=mix(vec3(.42,.5,.6),vec3(.75,.82,.9),uNightWall);
    wc=mix(wc, rainCol, clamp(rn*uWxRain*.38,0.,.5));
    float sn=0.; for(int L=0;L<4;L++) sn+=snowL(qa,uTime,float(L),uWxWind)*(1.-float(L)*.18);
    wc=mix(wc, vec3(1.), clamp(sn*uWxSnow*.8,0.,.9));
    wc+=uWxFlash*vec3(.10,.11,.14)*(.6+.4*fbm(qa*2.));
    wc=mix(wc,wc*vec3(.70,.74,.82),uWxLeaf*.75); // 嵐の空は少し深い色に（稲妻が映えるように）。光の葉は外した
    // 稲妻（奥の空に一本落ちる。色は太陽と同じ：金色のにじみの上に、白に近い芯）
    if(uBolt>0.){ vec3 bl=boltL(vUv,uBoltSeed,uAspect,uBoltX,uBoltGrow);
      wc=mix(wc,vec3(1.,.8,.46),clamp(uBolt*bl.z*.30,0.,.45));
      wc=mix(wc,vec3(1.,.995,.94),clamp(uBolt*(bl.x*.97+bl.y*.48),0.,1.));
      wc+=uBolt*vec3(.14,.085,.035)*bl.z; }
    wc=mix(wc,wc*mix(vec3(.985,.86,.9),vec3(1.,.93,.95),smoothstep(0.,1.,uv.y)),uSakura); // 桜：壁がほのかな桜色に
    c=mix(c,wc,uWall);
  }
  // Layered underwater light, with a soft falloff instead of a hard flare.
  float water=(1.-uWall)*(1.-uLand)*(.45+.55*uCaus);
  vec2 lp=(uv-vec2(.30,1.13))*vec2(uAspect,1.);
  float beam=exp(-sq((lp.x+.28*lp.y)*3.8));
  float rays=.65+.20*sin(lp.x*19.+lp.y*4.+uTime*.12)+.15*sin(lp.x*37.-lp.y*8.-uTime*.09);
  c+=water*vec3(.035,.10,.12)*beam*rays*smoothstep(.0,1.,uv.y);
  c+=water*vec3(.018,.045,.05)*exp(-dot(lp,lp)*2.0);
  vec2 sunp=(uv-uSolarUV)*vec2(uAspect,1.);
  float sr=length(sunp);
  float disk=1.-smoothstep(.073,.091,sr);
  float halo=exp(-sr*sr*11.5), corona=exp(-sr*sr*65.);
  c=mix(c,vec3(1.,.995,.94),clamp(uSolar*(disk*.97+corona*.50+halo*.32),0.,1.));
  c+=uSolar*vec3(.14,.085,.035)*halo;
  c+=shade+spec;
  // 空気の中を漂う、ピントの外のやわらかな光の玉
  if(uBokeh>0.){
    for(int L=0;L<3;L++){ float fl=float(L); vec2 q=(uvP+uPar*(.004+.012*fl))*vec2(uAspect,1.)*(2.2+fl*1.6)+vec2(fl*7.3,uTime*(.006+.01*fl));
      vec2 id=floor(q), f=fract(q)-.5; float r=h21(id+fl*13.1);
      if(r>.62){ vec2 o=(vec2(h21(id+2.3),h21(id+7.9))-.5)*.5+.05*vec2(sin(uTime*.1+r*20.),cos(uTime*.08+r*30.)); float d=length(f-o);
        float rad=.08+.14*fract(r*7.3);
        // 気泡のように。ふちはやわらかくぼかし、中は透けて、ふちだけほんのり明るい。左上に小さな映り込み
        float body=smoothstep(rad,rad*.45,d), rim=exp(-sq((d-rad*.8)/(rad*.22))), hl=exp(-sq(length(f-o+vec2(rad*.32,-rad*.34))/(rad*.16)));
        float disc=body*.28+rim*.55+hl*.5;
        c=mix(c,uBokehCol,disc*uBokeh*(.18+.2*fract(r*3.1))*(.6+.4*sin(uTime*.17+r*40.))*(1.-fl*.25)); } }
  }
  gl_FragColor=vec4(c,1.);
}`;

/* 光の粒（形から形へ流れて変わる） */
const VS_P = `precision highp float; float sq(float x){return x*x;} 
attribute vec4 aFrom, aTo, aCF, aCT, aRnd;
uniform mat4 uProj, uView, uMF, uMT;
uniform float uMix, uTime, uBreath, uPx, uSize, uMaxPt, uSF, uST, uCloudOff;
uniform float uWind, uSnow, uLight, uFlood, uFlash, uCloud, uCloudGrey, uNight, uEdgeTint, uLevel, uScatter, uHide;
uniform vec3 uSkyTop, uSkyBot;
uniform float uFocus, uDof, uHaze, uHold, uTurn, uSongS, uMaxCoc, uBlurFloor; uniform vec3 uHazeCol, uSongCol; uniform vec4 uSong[3];
varying vec4 vCol; varying vec2 vMisc; varying float vBlur;
${GLSL_COMMON}
vec4 tint(vec4 c, float tree){
  vec3 rgb=c.rgb*uLight;
  rgb=mix(rgb, rgb*vec3(.62,.74,1.05)+vec3(.01,.015,.03), uNight);
  float sn=uSnow*(tree>.5 ? step(.42,aRnd.z)*.85 : .9);
  rgb=mix(rgb, mix(vec3(.53,.69,.84),vec3(.99,.98,1.),clamp(.42+c.r*.85+aRnd.y*.25,0.,1.))*mix(1.,.75,uNight), sn);
  rgb*=1.+uFlash*.8;
  return vec4(rgb,c.a);
}
vec3 motion(vec3 p, float k, inout vec4 c){
  float t=uTime;
  if(k<.5){
    p+=.03*vec3(sin(t*.31+aRnd.z*40.),sin(t*.23+aRnd.w*40.),cos(t*.27+aRnd.x*40.));
  } else if(k<1.5){
    float top=smoothstep(.2,1.,p.y);
    p.y+=(.032*sin(p.x*3.2+t*1.4)+.023*sin(p.z*4.1-t*1.1))*top*(1.-smoothstep(.78,1.,max(abs(p.x),abs(p.z))));
    p.xz+=.005*vec2(sin(t*.5+p.y*3.+aRnd.z*6.),cos(t*.45+p.y*2.+aRnd.w*6.));
    float cs=cau(p.xz*2.,t);
    c.rgb*=1.+cs*(.35+1.3*top); c.a*=1.+cs*.7*top;
  } else if(k<2.5){
    p.y+=.085*sin(p.x*2.2-t*1.6)*(1.-smoothstep(-1.4,.4,p.x)); // 大写しで尾びれの打ち方が見えるように
    p+=.01*vec3(sin(t*1.1+aRnd.z*30.),sin(t*.9+aRnd.w*30.),sin(t*1.3+aRnd.x*30.));
    c.rgb*=1.+.23*sin(p.x*4.-t*2.);
    // 少しだけ毒々しい玉虫色
    float tox=sin(p.x*3.1+t*.9)*.5+.5, tox2=pow(max(0.,sin(p.x*7.-p.y*5.+t*1.7+aRnd.z*3.)),10.);
    c.rgb=mix(c.rgb,mix(vec3(.62,1.,.5),vec3(.98,.38,.72),tox),.3+.5*tox2);
    c.rgb+=vec3(.25,.05,.3)*tox2;
    float gate=smoothstep(0.,1.,(t-25.0-aRnd.x*4.)/3.8)*step(.82,aRnd.y); // 大写しで顔から尾まで見せたあとで、光がほどけはじめる
    vec3 drift=normalize(vec3(.35+.7*aRnd.z,p.y*.9+.12,p.z*.9+(.5-aRnd.w)*.2));
    p+=drift*gate*(.3+1.2*aRnd.w);
    c.rgb=mix(c.rgb,vec3(.55,.88,1.),gate*.8); c.a*=1.-gate*.55;
  } else if(k<3.5){
    float h=clamp((p.y+.6)*1.4,0.,1.4);
    float ph=p.x*.9+p.z*.7;
    float g=sin(t*.55+ph)*.55+sin(t*1.07+ph*1.7+1.3)*.3+sin(t*1.9+ph*2.9+.7)*.15;
    float bend=(.014+.03*uWind+.12*uWind*uWind)*h*h*(g+uWind*.8+.35*uWind*sin(t*2.3+ph*1.3)); // 嵐では大きく揺れ、立方体の外へ出てもよい
    p.x+=bend; p.z+=bend*.35*sin(t*.4+ph);
    float fl=.0032*h*(1.+uWind*2.);
    p+=fl*vec3(sin(t*3.1+aRnd.w*50.),.5*sin(t*2.7+aRnd.z*40.),cos(t*2.6+aRnd.x*50.));
    // 長押しで息を吸うと、森が少し背伸びして葉がふくらみ、花が咲く
    float hg=max(0.,p.y+.55); p.y+=hg*.14*uHold; p.xz+=.012*uHold*vec2(sin(aRnd.z*40.),cos(aRnd.w*40.))*step(c.r*1.1,c.g);
    float bl=step(.935,aRnd.z)*step(c.r*1.1,c.g)*smoothstep(.15,.35,hg);
    c.rgb=mix(c.rgb,mix(vec3(1.,.70,.80),vec3(1.,.95,.86),aRnd.w),uHold*bl*.92); c.a=mix(c.a,1.,uHold*bl);
    c.rgb*=1.+.12*uHold*step(c.r*1.1,c.g);
    c=tint(c,1.);
  } else if(k<4.5){
    float x=mod(p.x+uCloudOff+1.,2.)-1.;
    float w2=uWind*uWind; c.a*=(1.-smoothstep(.78,1.,abs(x)))*step(aRnd.z,.2+.8*uCloud)*(1.+.7*w2);
    p.x=x*(1.+.85*w2); p.z*=1.+.55*w2; p.y+=.02*sin(t*.3+aRnd.w*9.)+.12*w2*(aRnd.w-.3); // 嵐では雲が増え、立方体からはみ出す
    c.rgb=mix(c.rgb,vec3(.45,.48,.53),uCloudGrey)*uLight*(1.+uFlash*1.6);
    c.rgb=mix(c.rgb,c.rgb*vec3(.45,.5,.7),uNight);
  } else if(k<5.5){
    p.y=-3.5+mod(p.y+3.5+t*(.35+aRnd.z*.45),6.8);
    p.x+=.06*sin(t*2.+aRnd.w*20.); p.z+=.04*cos(t*1.7+aRnd.x*20.);
    c.a*=(1.-smoothstep(2.8,3.3,p.y));
  } else if(k<6.5){
    c.rgb*=.5+1.4*cau(p.xz*1.2,t);
  } else if(k<7.5){
    c.a*=.4+.6*sin(t*.5+aRnd.z*3.+p.x);
    p.x+=.12*sin(t*.3+aRnd.w*2.)*(3.2-p.y)*.1;
  } else if(k<8.5){
    p+=.001*vec3(sin(t*1.7+p.y*6.),sin(t*1.5+p.z*6.),sin(t*1.3+p.x*6.));
    c.rgb*=.85+.3*sin(t*2.+aRnd.z*40.);
    c.rgb=mix(c.rgb,vec3(.46,.6,.72),uEdgeTint*.75); c.a*=1.-uEdgeTint*.25;
  } else if(k<9.5){
    // 立方体の空の壁：見ている人の側の面は薄くして、中の景色が見えるように
    vec3 nr=vec3(step(.95,abs(p.x))*sign(p.x), step(.95,p.y), step(.95,abs(p.z))*sign(p.z));
    float facing=(uView*uMT*vec4(nr,0.)).z;
    c.a*=mix(1.,.1,smoothstep(-.05,.25,facing));
    float hy=clamp((p.y+1.)*.5,0.,1.);
    c.rgb=mix(uSkyBot,uSkyTop,hy)*(1.+uFlash*1.3); c.a=min(1.,c.a*(1.+uNight*1.4+uCloudGrey*.5));
  } else if(k<10.5){
    c=tint(c,0.);
    float fl=step(p.y,-.6+uFlood*.22); c.rgb=mix(c.rgb,vec3(.3,.42,.48)*uLight,fl*.6);
  } else if(k<11.5){
    p+=.09*vec3(sin(t*.21+aRnd.z*30.),sin(t*.17+aRnd.w*30.),cos(t*.19+aRnd.x*30.));
  } else if(k<12.5){
    p.y+=.12*sin(p.x*1.1+t*.9)+.08*sin(p.z*1.4-t*.7)+.04*sin((p.x+p.z)*3.+t*1.6);
    c.rgb*=.7+.8*cau(p.xz*.8,t);
  } else if(k<13.5){
    float h=clamp(p.y+3.4,0.,2.);
    p.x+=.12*h*h*sin(t*.8+aRnd.z*6.); p.z+=.06*h*sin(t*.6+aRnd.w*6.);
  } else if(k<14.5){
    p+=.06*vec3(sin(t*.2+aRnd.z*30.),sin(t*.15+aRnd.w*30.),0.);
    c.a*=.75+.25*sin(t*1.3+aRnd.x*40.);
  } else {
    // 水の立方体の中を泳ぐ小さな鯨。円を描いてゆっくり泳ぎ、尾びれを上下に打つ。触れるとふり向く（uTurn）
    float a=t*.21;
    p.y+=.06*sin(p.x*2.2-t*1.7)*(1.-smoothstep(-1.4,.4,p.x));
    float hy=uTurn*smoothstep(-1.2,1.6,p.x); // 頭のほうほど大きく向きを変える
    float ya=a+hy, ca=cos(ya), sa=sin(ya);
    vec3 q=p*.36; q=vec3(q.x*ca+q.z*sa, q.y+.05*q.x*uTurn, -q.x*sa+q.z*ca); // 顔が読めるよう少し大きく
    p=vec3(.3*sin(a),.06*sin(t*.37)-.04,.3*cos(a))+q;
    float sh=.75+.25*sin(t*.9+p.x*6.);
    c.rgb*=sh;
  }
  return p;
}
// 鯨の体の輪郭を明るく（視線と直角に近い面ほど光る）。中は透けて、立体の形が読める
float rimW(vec3 p, mat4 M){ vec3 n=normalize(vec3(0.,p.y/.82,p.z)+vec3(1e-4)); vec3 nv=normalize((uView*M*vec4(n,0.)).xyz); return 1.-abs(nv.z); }
void main(){
  float m=smoothstep(0.,1.,clamp(uMix*1.55-aRnd.x*.55,0.,1.));
  float kF=floor(aFrom.w), kT=floor(aTo.w);
  float sF=fract(aFrom.w)*10., sT=fract(aTo.w)*10.;
  vec4 cF=aCF, cT=aCT;
  vec3 pF=motion(aFrom.xyz,kF,cF);
  vec3 pT=pF; if(m>0.) pT=motion(aTo.xyz,kT,cT);
  // 星空のときは、立方体の中の小川・池・川辺の石を消す
  float riv=(1.-step(.03,abs(sT-1.25)))+(1.-step(.03,abs(sT-1.15)));
  if(kT>9.5&&kT<10.5) cT.a*=1.-clamp(riv,0.,1.)*uNight;
  float rivF=(1.-step(.03,abs(sF-1.25)))+(1.-step(.03,abs(sF-1.15)));
  if(kF>9.5&&kF<10.5) cF.a*=1.-clamp(rivF,0.,1.)*uNight;
  // 小川と池：半透明の水が流れて見えるように、明るい帯が下流へ動く
  if(kT>9.5&&kT<10.5&&abs(sT-1.25)<.03){
    float fl=sin(aTo.x*24.-uTime*2.4+aRnd.z*2.)*.5+.5, glint=pow(max(0.,sin(aTo.x*63.-uTime*3.9+aRnd.w*6.)),16.);
    cT.rgb=mix(vec3(.38,.68,.9),vec3(.8,.94,1.),fl*.55)+glint*.45; cT.a*=.34+.26*fl+glint*.35;
  }
  // 星空：立方体の中の土・木・雲は消して、星だけにする
  float hideT=(kT<.5||(kT>2.5&&kT<4.5)||(kT>9.5&&kT<10.5))?1.:0., hideF=(kF<.5||(kF>2.5&&kF<4.5)||(kF>9.5&&kF<10.5))?1.:0.;
  cT.a*=1.-hideT*uHide; cF.a*=1.-hideF*uHide;
  // 星空のとき、立方体の中に残る粒（葉など）は、上と外へゆっくりほどけて夜空の星になって散る（輪郭の線は残す）
  if(uHide>0.&&abs(kT-8.)>.5&&abs(kT-14.)>.5&&hideT<.5){
    float r=smoothstep(0.,1.,uHide), dl=clamp(r*1.25-aRnd.x*.25,0.,1.); dl=dl*dl*(3.-2.*dl);
    vec3 dir=normalize(vec3(aRnd.z-.5,.35+aRnd.w,aRnd.x-.5));
    pT+=dir*dl*(1.2+2.6*aRnd.y)+dl*.06*vec3(sin(uTime*.21+aRnd.w*30.),cos(uTime*.17+aRnd.z*30.),sin(uTime*.19+aRnd.x*30.));
    float tw=.55+.45*sin(uTime*(1.3+aRnd.y*2.)+aRnd.z*40.);
    cT.rgb=mix(cT.rgb,mix(vec3(.85,.9,1.),vec3(1.,.93,.8),aRnd.w)*1.25*tw,dl); cT.a*=mix(1.,(aRnd.y>.82?.9:.12)*tw,dl);
  }
  // 雪：立方体の中が下から雪で埋まる（輪郭はそのまま）。そのあと上から粒がほどけて雪になって散る
  if(uLevel>-1.5&&abs(kT-14.)>.5){
    float wh=smoothstep(uLevel+.05,uLevel-.05,pT.y)*(kT>7.5&&kT<8.5?0.:1.);
    float surf=smoothstep(uLevel-.12,uLevel,pT.y);
    cT.rgb=mix(cT.rgb,mix(mix(vec3(.62,.72,.88),vec3(.86,.91,.98),aRnd.y),vec3(1.),surf*.8),wh);
    cT.a=mix(cT.a,max(cT.a,kT>8.5&&kT<9.5?.6:.9),wh);
  }
  if(uScatter>0.&&abs(kT-14.)>.5){
    float th=(1.-pT.y)*.5*.72+aRnd.x*.28+(kT>7.5&&kT<8.5?.18:0.);
    float rel=clamp((uScatter*1.3-th)/.3,0.,1.);
    pT+=rel*vec3((aRnd.z-.5)*2.4+.3*sin(uTime*.7+aRnd.w*20.),.5+1.2*aRnd.w-rel*rel*2.2,(aRnd.x-.5)*2.4);
    cT.rgb=mix(cT.rgb,vec3(.97,.98,1.),min(1.,rel*2.)); cT.a*=1.-rel*rel*.85;
  }
  if(kF>1.5&&kF<2.5){ float rm=rimW(aFrom.xyz,uMF); cF.rgb*=.72+1.25*rm*rm*rm; cF.a*=.62+.9*rm*rm; }
  if(kT>1.5&&kT<2.5){ float rm=rimW(aTo.xyz,uMT); cT.rgb*=.72+1.25*rm*rm*rm; cT.a*=.62+.9*rm*rm; }
  vec3 w=mix((uMF*vec4(pF,1.)).xyz,(uMT*vec4(pT,1.)).xyz,m);
  float s=sin(m*3.14159);
  w+=s*.3*vec3(sin(aRnd.z*6.28+uTime*.7),cos(aRnd.w*6.28+uTime*.6)*.6,sin(aRnd.x*9.+uTime*.5));
  // 鯨の歌：触れた所から、光の波紋が粒のあいだを広がっていく
  float song=0.;
  for(int i=0;i<3;i++){ vec4 sg=uSong[i]; float age=uTime-sg.w;
    if(age>0.&&age<7.){ vec3 d=w-sg.xyz; float r=length(d)+1e-4; float Rr=age*.45*uSongS;
      float env=exp(-sq((r-Rr)/(.075*uSongS)))*(1.-age/7.)*smoothstep(0.,.4,age);
      env+=.55*exp(-sq((r-Rr*.62)/(.05*uSongS)))*(1.-age/7.)*smoothstep(.3,1.,age);
      w+=d/r*env*.028*uSongS+vec3(0.,env*.02*uSongS,0.); song+=env; } }
  vec4 v=uView*vec4(w,1.);
  gl_Position=uProj*v;
  float dist=-v.z;
  float sz=mix(sF*uSF,sT*uST,m)*uSize*(.55+aRnd.y)*(aRnd.y>.985?2.4:1.);
  if(kT>8.5&&kT<9.5) sz*=1.+m*(uNight*.25+uCloudGrey*.2);
  sz*=mix(abs(kF-14.)<.5?4.:1.,abs(kT-14.)<.5?4.:1.,m);
  sz*=mix(1.,.62,smoothstep(.55,1.,uWind)); // 嵐は粒を細かく
  float ps=sz*uPx/max(dist,.01);
  vec4 c=mix(cF,cT,m);
  c.a*=smoothstep(.2,.8,dist);
  song=min(song,1.4); c.rgb=mix(c.rgb,uSongCol,song*.4)+uSongCol*song*.1; c.a=min(1.,c.a+song*.22); ps*=1.+song*.4;
  // 奥行きのかすみ：遠い粒ほど、空気の色にとける
  float hz=clamp((dist-uFocus)*uHaze,0.,.75); c.rgb=mix(c.rgb,uHazeCol,hz*(1.-.5*song));
  if(ps<1.){ c.a*=ps; ps=1.; }
  // 被写界深度：ピントの外の粒は、大きく淡いぼけ玉になる（光の量はほぼ同じ）
  float coc=min(abs(dist-uFocus)*uDof,uMaxCoc), ps2=sqrt(ps*ps+coc*coc);
  c.a*=max(uBlurFloor,(ps*ps)/(ps2*ps2)); vBlur=clamp(coc/ps2,0.,1.); /* 明るさを足す場面では光の量を保ち、白い部屋では面が透けすぎないように */
  gl_PointSize=min(ps2,uMaxPt);
  float isSun=mix(1.-step(.5,abs(kF-14.)),1.-step(.5,abs(kT-14.)),m);
  vCol=c; vMisc=vec2(0.,isSun);
}`;

const FS_P = `precision mediump float; float sq(float x){return x*x;}  varying vec4 vCol; varying vec2 vMisc; uniform float uAdd;
void main(){
  vec2 q=gl_PointCoord-.5; float a;
  if(vMisc.x>.5){ a=exp(-q.x*q.x*140.)*(1.-smoothstep(.15,.5,abs(q.y))); }
  else { float r2=dot(q,q)*4.; if(r2>1.) discard; a=exp(-r2*3.)*(1.-r2*.5); }
  a*=vCol.a;
  gl_FragColor=vec4(vCol.rgb*a, a*(1.-max(uAdd,vMisc.y)));
}`;

/* 光の粒の形：ピントの合った粒はやわらかな光の点、ぼけた粒は縁の少し明るいぼけ玉 */
const FS_PB = `precision mediump float; float sq(float x){return x*x;}  varying vec4 vCol; varying vec2 vMisc; varying float vBlur; uniform float uAdd, uCut;
void main(){
  vec2 q=gl_PointCoord-.5; float r2=dot(q,q)*4.; if(r2>1.) discard;
  float g=exp(-r2*3.)*(1.-r2*.5), disc=smoothstep(1.,.62,r2)*(.62+.38*r2);
  float a=mix(g,disc,vBlur)*vCol.a;
  if(a<uCut) discard;
  gl_FragColor=vec4(vCol.rgb*a, a*(1.-max(uAdd,vMisc.y)));
}`;

/* 魚（立方体のまわり → 鯨の体の中） */
const VS_FISH = `precision highp float; float sq(float x){return x*x;} 
attribute vec4 aLoc, aF;
uniform mat4 uProj, uView, uM; uniform float uTime, uMode, uGhost, uAlpha, uPx, uSize, uMaxPt, uInvS;
uniform vec3 uBack[8], uBelly[8];
varying vec4 vCol; varying vec2 vMisc;
float whaleR(float u){ return .6*pow(sin(3.14159*clamp(.08+u*.9,0.,1.)),.6)*(1.-.55*u*u); }
void main(){
  float id=aF.x, ph=aF.y, dir=aF.z;
  float st=uTime*.32;
  vec3 sc=vec3(.42*sin(st),.22*sin(st*1.7+.6)+.05,.42*cos(st*.9));
  vec3 f1=normalize(vec3(.42*cos(st),.22*1.7*cos(st*1.7+.6),-.42*.9*sin(st*.9)));
  // 群れ：中心のまわりに、ゆるくまとまって流れる（一匹ずつ少し遅れて同じ道をたどる）
  float lag=fract(id*.113)*1.6;
  sc=vec3(.42*sin(st-lag*.32),.22*sin((st-lag*.32)*1.7+.6)+.05,.42*cos((st-lag*.32)*.9));
  vec3 off=(vec3(fract(id*.37),fract(id*.61),fract(id*.73))-.5)*vec3(.95,.42,.95);
  off+=.04*vec3(sin(uTime*1.3+ph),sin(uTime*1.1+ph*2.),cos(uTime*1.2+ph));
  vec3 c1=sc+off;
  // 鯨の中：群れは一本のゆるい螺旋の帯になって、頭から尾へ流れる
  // 鯨の中：群れは体の中で、横に寝た∞の字をゆっくり描いて回り続ける
  // 鯨の中：群れは一本のゆるい螺旋の帯になって流れる。頭と尾のあいだを行き来し、尾の手前で折り返す
  float ph2=fract(fract(id*.29)*.9+.03*uTime), tri=1.-abs(2.*ph2-1.), dirS=ph2<.5?1.:-1.;
  float u=.1+tri*.62;
  float oa=u*9.4+uTime*.22+(fract(id*.53)-.5)*1.1;
  float wr=whaleR(u)*(.32+.3*fract(id*.71));
  vec3 c2=vec3((1.6-u*2.95)*.95,cos(oa)*wr*.8,sin(oa)*wr);
  vec3 f2=normalize(vec3(-dirS,-sin(oa)*.35,cos(oa)*.35));
  vec3 C=mix(c1,c2,uMode); vec3 Fd=normalize(mix(f1,f2,uMode)+vec3(1e-4));
  vec3 up=vec3(0.,1.,0.); vec3 sd=normalize(cross(up,Fd)); up=cross(Fd,sd);
  vec3 L=aLoc.xyz;
  L.z+=sin(uTime*9.+ph-L.x*5.)*.12*(1.-smoothstep(-.6,.2,L.x));
  float size=mix(.05,.06,uMode)*(.75+aF.w*.5)*mix(1.,uInvS,uMode);
  vec3 p=C+(Fd*L.x+up*L.y+sd*L.z)*size;
  vec4 v=uView*uM*vec4(p,1.);
  gl_Position=uProj*v;
  int ci=int(mod(id,8.));
  vec3 col=mix(uBelly[ci],uBack[ci],smoothstep(-.1,.14,aLoc.y));
  float ir=aLoc.x*7.+uTime*1.4+ph*3.;
  col+=.16*vec3(sin(ir),sin(ir+2.1),sin(ir+4.2))*smoothstep(-.05,.1,aLoc.y)*(1.-smoothstep(.1,.2,aLoc.y));
  col+=vec3(.25,.27,.3)*exp(-sq(aLoc.y*18.))*step(-.5,aLoc.x);
  col*=.85+.3*pow(max(0.,sin(uTime*1.7+aLoc.x*5.+ph)),4.);
  if(aLoc.w>.5&&aLoc.w<1.5) col=vec3(.04);
  vec3 g=vec3(.72,.9,1.)*(aLoc.w>1.5?1.5:.55);
  col=mix(col,g,uGhost*.5)*mix(1.,1.35,uMode);
  float al=uAlpha*mix(.8,.9,uGhost)*(aLoc.w>1.5?1.:.85);

  vCol=vec4(col,al); vMisc=vec2(0.);
  gl_PointSize=clamp(uSize*(.7+.5*aF.w)*(aLoc.w>.5&&aLoc.w<1.5?1.4:1.)*uPx/-v.z,1.,uMaxPt);
}`;

/* 立方体の中の天気（雨・雪・葉・水・星） */
const VS_PET = `precision highp float;
attribute vec4 aE, aL;
uniform mat4 uProj, uView, uM; uniform float uTime, uA, uAspect, uRes, uDpr, uFront, uPx, uMaxPt;
varying vec4 vCol; varying vec2 vMisc;
void main(){
  float k=aL.w, t=uTime, dep=pow(aE.z,1.6); vec4 e=aE;
  bool inCube=k>1.5&&k<2.5, fine=k>2.5, flower=k>.5&&k<1.5;
  // ひらひら：ゆっくり回りながら、表と裏を見せる
  float a=e.x*6.28+t*(.25+.5*e.w)*(e.y>.5?1.:-1.)+.7*sin(t*(.5+.4*e.z)+e.w*20.);
  float fl=flower?.75+.25*sin(t*.5+e.x*30.):cos(t*(.7+.9*e.y)+e.z*30.); fl=sign(fl+.0001)*max(.16,abs(fl));
  vec2 l=vec2(aL.x*fl,aL.y); l=vec2(l.x*cos(a)-l.y*sin(a),l.x*sin(a)+l.y*cos(a));
  float al=1.; float ps=1.;
  if(inCube){
    float f=fract(e.y+t*(.028+.03*e.w)); float y=mix(.62,-.52,f);
    vec3 p=vec3((e.x*2.-1.)*.86+.1*sin(t*.5+e.w*20.)+.05*sin(t*1.1+e.z*30.), y, (e.z*2.-1.)*.86+.09*cos(t*.43+e.y*20.));
    p.xz=clamp(p.xz,-.95,.95);
    p+=vec3(l.x,l.y,l.x*.5*sin(a))*(.026+.016*e.w);
    al=smoothstep(0.,.08,f)*(1.-smoothstep(.94,1.,f));
    gl_Position=uProj*uView*uM*vec4(p,1.);
    ps=max(1.15*uDpr,uPx*.0021/max(.01,-(uView*uM*vec4(p,1.)).z));
    if(uFront<1.5) al=0.;
  } else {
    float fr=step(.8,e.z); if(abs(fr-uFront)>.5) al=0.; // 手前を舞うのは、ほんの一部
    float sp=.012+.022*dep+.008*e.w, f=fract(e.y+t*sp);
    float gust=.05*sin(t*.11+e.z*2.)+.03*sin(t*.23+e.x*3.);
    float x=fract(e.x+t*(.006+.014*dep)+gust*(.4+dep)+.03*sin(t*(.35+.3*e.w)+e.y*30.))*2.5-1.25, y=1.2-2.4*f;
    float sz=(flower?.028+.03*dep:.016+.05*dep)*min(1.25,.75+.35*uAspect);
    if(fine){ sz=0.; }
    gl_Position=vec4(x+l.x*sz*2./uAspect*1.,y+l.y*sz*2.,0.,1.);
    ps=(fine?1.2+2.2*e.w:1.5+1.7*dep)*uDpr*max(.8,uRes/900.); ps=max(ps,1.5);
    al*=fine?.35+.4*sin(t*.6+e.w*40.)*sin(t*.31+e.x*30.):mix(.7,1.,dep);
  }
  float sh=aL.z; vec3 deep=vec3(.9,.36,.56), pale=vec3(.99,.78,.87);
  vec3 c=mix(deep,pale,clamp(sh*.95+.12*sin(t*.8+e.x*40.+aL.x*9.),0.,1.));
  if(sh<-.4) c=mix(vec3(.93,.62,.3),vec3(.86,.3,.45),step(.0,sh+.7)); // 花の芯
  c=mix(c,c*vec3(.95,.84,.9),fl<0.?.6:0.); // 裏側は、すこし影
  if(fine) c=mix(vec3(1.,.74,.84),vec3(1.,.93,.95),e.w);
  vCol=vec4(c,clamp(al,0.,1.)*uA*(flower?.9:.86)); vMisc=vec2(0.);
  gl_PointSize=min(ps,uMaxPt);
}`;
const VS_WX = `precision highp float; float sq(float x){return x*x;} 
attribute vec4 aP, aR;
uniform mat4 uProj, uView, uM; uniform float uTime, uRain, uSnow, uLeaves, uFlood, uStars, uWind, uSlant, uA, uPx, uSize, uLight, uMaxPt, uLeafPh, uOver, uBeat, uBeatN, uDrip, uStream, uTor, uTorX, uLevelW;
varying vec4 vCol; varying vec2 vMisc;
void main(){
  float ty=aP.w, t=uTime; vec3 p=aP.xyz; vec4 c=vec4(0.); float sh=0., sz=1.;
  if(ty<.5){ float y=.95-fract(aR.y+t*(.9+aR.z*.4))*1.55; float x=p.x+uSlant*(.95-y)*.45; x=mod(x+1.,2.)-1.; p=vec3(x,y,p.z); c=vec4(vec3(.62,.72,.84)*uLight,.55*step(aR.x,uRain)); sh=1.; sz=2.8; }
  else if(ty<1.5){ float y=.95-fract(aR.y+t*.07*(.6+aR.z))*(1.55+uOver*3.4); float x=p.x+.05*sin(t*.8+aR.w*20.)+uWind*.3*(.95-y); x=mod(x+1.,2.)-1.; p=vec3(x,y,p.z+.04*cos(t*.7+aR.w*13.)); if(y<-.62){ float o=(-.62-y)*uOver; p.x*=1.+o*1.1; p.z*=1.+o*1.1; } c=vec4(mix(vec3(.68,.83,1.),vec3(1.,.98,.95),aR.w),(.32+.62*aR.z)*step(aR.x,uSnow)*(1.+uOver*.6)); sz=(.65+2.1*pow(aR.z,3.))*(1.+uOver*.8);
    if(uLevelW>-1.5){ float ys=.95-fract(aR.y+t*.16*(.6+aR.z))*1.95; p.y=max(ys,uLevelW+.01*sin(p.x*20.+p.z*17.)); float landed=step(ys,uLevelW); c=vec4(mix(vec3(.8,.88,1.),vec3(1.),aR.w),(.55+.4*aR.z)*step(aR.x,.92)*(1.-landed*.35)); sz=(1.+1.8*sq(aR.z))*(1.-landed*.3); } }
  else if(ty<2.5){ float a=aR.y*6.283+uLeafPh*(.5+aR.z); float r=.25+.6*aR.z; float y=-.45+fract(aR.w+t*.12)*1.3; p=vec3(cos(a)*r,y,sin(a)*r*.9); vec3 lc=mix(vec3(.3,.55,.2),vec3(.75,.6,.2),aR.w); c=vec4(lc*uLight,.85*step(aR.x,uLeaves)); sz=mix(1.8,1.05,smoothstep(.55,1.,uWind));
    // 竜巻：嵐のときにときどき。葉や土ぼこりを巻き上げる細長いろうと
    if(uTor>0.){ float hh=aR.w, yy=-.58+hh*2.4, rr=.03+.34*hh*hh, aa=aR.y*6.283+t*(6.-3.*hh); vec3 tp=vec3(uTorX+cos(aa)*rr+.06*sin(t*1.3+hh*4.),yy,.05+sin(aa)*rr*.8); p=mix(p,tp,uTor); c=mix(c,vec4(mix(vec3(.42,.45,.5),vec3(.6,.55,.45),aR.z)*uLight,.7),uTor); sz=mix(sz,.9+1.1*hh,uTor); } }
  else if(ty>4.5){
    // 小川からこぼれる水滴：背景の鼓動に合わせて、立方体の下へぽつりぽつりと落ちる
    // 川の両端（立方体の左右の面に川が出る所）から落ちる。
    float sd=p.x>0.?1.:-1.;
    float age=uTime-uBeat-aR.y*.45, on=step(fract(aR.x+uBeatN*.618),.05)*step(0.,age)*(1.-uStream);
    vec3 b=vec3(sd*.99,-.56-1.5*age*age,p.z);
    float sa=fract(aR.y+uTime*(.55+.2*aR.z)), sy=-.56-1.5*sa*sa; // 長く伸ばすと、立方体が傾いたときに下から戻るように見えるので短く
    vec3 st=vec3(sd*(.99+.05*sa+.012*sin(aR.w*40.+uTime*7.)),sy,p.z+.02*(aR.w-.5)*(1.+sa*3.));
    p=mix(b,st,uStream);
    float aB=.8*on*(1.-smoothstep(.9,1.5,age)), aS=.55*uStream*(1.-smoothstep(.45,.85,sa))*step(.15,fract(aR.x*7.));
    c=vec4(mix(vec3(.5,.8,.98),vec3(.86,.97,1.),aR.z)*uLight,(aB+aS)*uDrip); sz=1.5+1.2*aR.z;
  }
  else if(ty<3.5){ p.y=-.62+uFlood*.24+.015*sin(p.x*9.+t*2.)+.012*sin(p.z*7.-t*1.7); c=vec4(vec3(.4,.5,.55)*uLight,.5*uFlood); sz=1.7; }
  else {
    float band=exp(-sq((p.z-.48*p.x)*3.4));
    float bright=.28+.72*pow(aR.z,3.);
    vec3 sc=mix(vec3(.53,.73,1.),vec3(1.,.88,.69),aR.w);
    // 立方体の中に星の塊を残さず、夜が来るにつれて外の夜空へゆっくり散っていく（ほどけて、またたきながら広がる）
    float sp=smoothstep(.15,1.,uStars), far=1.+sp*(1.4+4.2*aR.x*aR.x);
    float ra=t*.012*(.3+aR.z)*sp, cr=cos(ra), sr=sin(ra);
    p=vec3(p.x*cr-p.z*sr,p.y,p.x*sr+p.z*cr)*far+vec3(0.,sp*(.25*aR.y-.05),0.)+sp*.04*vec3(sin(t*.13+aR.w*40.),cos(t*.11+aR.y*40.),sin(t*.09+aR.z*40.));
    float tw=.7+.3*sin(t*(.8+aR.y*1.6)+aR.w*50.);
    c=vec4(sc*(1.+.35*sp),uStars*bright*tw*mix(.35+.65*band,.8,sp));
    sz=(.55+2.65*pow(aR.z,7.))*(1.+.35*sp);
  }
  c.a*=uA;
  vec4 v=uView*uM*vec4(p,1.); gl_Position=uProj*v;
  gl_PointSize=clamp(uSize*sz*uPx/-v.z,1.,uMaxPt);
  vCol=c; vMisc=vec2(sh,ty>3.5?1.:0.);
}`;

/* 仕上げ：画面そのものが水の膜のように鼓動し、水滴が落ちる */
const FS_POST = `precision highp float; float sq(float x){return x*x;}  varying vec2 vUv;
uniform sampler2D uTex; uniform vec2 uTexel, uSunUV, uBoltUV; uniform vec4 uRing[3], uRingE[3]; uniform float uPile, uBoltFill; uniform float uTime, uAspect, uGlow, uFgRain, uFgSnow, uFgSlant, uFgWind, uSunA, uWhite, uWhiteWarm, uSunC, uSunCR;
${GLSL_SKY}
vec3 sunAt(vec3 c, vec2 uv, vec2 sp0, float a, float rs){
  vec2 sp=(uv-sp0)*vec2(uAspect,1.); float r=length(sp)/(rs*min(1.,uAspect*1.25)); // 縦長の画面で太陽が大きくなりすぎないように
  float disk=1.-smoothstep(.073,.091,r), halo=exp(-r*r*11.5), corona=exp(-r*r*65.);
  c=mix(c,vec3(1.,.8,.46),clamp(a*halo*.26,0.,.5)); // 太陽のにじみを控えめに（奥の木々が白くとばないように）
  c=mix(c,vec3(1.,.995,.94),clamp(a*(disk*.97+corona*.45+halo*.17),0.,1.));
  return c+a*vec3(.14,.085,.035)*halo;
}
void main(){
  vec2 uv=vUv;
  vec3 c=texture2D(uTex,uv).rgb;
  vec3 g=vec3(0.);
  for(int i=0;i<8;i++){ float a=float(i)*.785398; g+=texture2D(uTex,uv+vec2(cos(a),sin(a))*uTexel*5.).rgb+texture2D(uTex,uv+vec2(cos(a+.39),sin(a+.39))*uTexel*14.).rgb; }
  g/=16.;
  vec3 g2=vec3(0.);
  for(int i=0;i<8;i++){ float a=float(i)*.785398+.2; g2+=texture2D(uTex,uv+vec2(cos(a),sin(a))*uTexel*32.).rgb; }
  g2/=8.;
  float l=dot(g,vec3(.2126,.7152,.0722)), l2=dot(g2,vec3(.2126,.7152,.0722));
  c+=g*smoothstep(.14,.75,l)*uGlow*.55+g2*smoothstep(.2,.9,l2)*uGlow*.28; // 近いにじみと、遠くまで広がるやわらかな光
  c=mix(c,1.-exp(-c*1.28),.15);
  // 映像らしい仕上げ：画面の端だけわずかな色ずれ、ハイライトは暖かく影は青く、やわらかいS字の階調。明るさの平均はほぼ変えない
  { vec2 dv=(uv-.5); float e=dot(dv,dv); vec2 off=dv*e*uTexel.x*16.;
    vec3 c0=texture2D(uTex,uv).rgb; c.r+=(texture2D(uTex,uv+off).r-c0.r)*.55; c.b+=(texture2D(uTex,uv-off).b-c0.b)*.55;
    float lu=dot(c,vec3(.2126,.7152,.0722));
    c+=(vec3(.014,.006,-.004)*smoothstep(.45,.95,lu)+vec3(-.008,.0,.012)*smoothstep(.4,.05,lu));
    { vec3 k=clamp(c,0.,1.); c=mix(c,c+(k*k*(3.-2.*k)-k),.12); } c=mix(vec3(lu),c,1.03); }
  // 手前にも、ごく薄く雨と大きな雪の粒（立方体の手前を横切る）
  vec2 qa=uv*vec2(uAspect,1.);
  if(uFgRain>0.){ float rn=rainL(qa*.55+vec2(3.1,0.),uTime*1.15,uFgSlant,0.); c=mix(c,vec3(.82,.88,.95),clamp(rn*uFgRain*.22,0.,.3)); }
  if(uFgSnow>0.){ float sn=snowL(qa*.42+vec2(1.3,0.),uTime*.85,0.,uFgWind)+snowL(qa*.6+vec2(7.,2.),uTime,1.,uFgWind)*.6; c=mix(c,vec3(1.),clamp(sn*uFgSnow*.42,0.,.5)); }
  // 晴れ：立方体の上の角に太陽
  if(uSunA>0.) c=sunAt(c,uv,uSunUV,uSunA,1.);
  // 雪・星空の物語：画面がゆっくり明るく白くなり、中央に太陽が出る（点滅させない）
  // 雪：画面の下から、雪の粒が積み重なって画面を埋めていく
  if(uPile>0.){ float x=uv.x*uAspect; float edge=uPile*1.14-.07+.05*(fbm(vec2(x*2.2,3.1))-.5)+.02*sin(x*7.+1.3);
    vec2 g=uv*vec2(uAspect,1.)*170.; vec2 id=floor(g), f=fract(g)-.5; float hh=h21(id); float dd=length(f-(vec2(h21(id+1.7),h21(id+4.1))-.5)*.9)/(.55+.9*h21(id+8.));
    float dens=smoothstep(edge+.09,edge-.05,uv.y);
    float grain=step(hh,dens)*smoothstep(.5,.12,dd);
    vec2 g2=uv*vec2(uAspect,1.)*62.; vec2 id2=floor(g2), f2=fract(g2)-.5; float h2=h21(id2+9.); float d2=length(f2-(vec2(h21(id2+2.),h21(id2+5.))-.5)*.9)/(.5+h21(id2+6.));
    float grain2=step(h2,dens*.9)*smoothstep(.5,.08,d2);
    float body=smoothstep(edge-.02,edge-.16,uv.y);
    vec3 sc=mix(vec3(.80,.86,.95),vec3(.97,.98,1.),.5+.5*fbm(uv*vec2(uAspect,1.)*9.));
    sc+=.06*pow(h21(floor(uv*vec2(uAspect,1.)*300.)),40.);
    float m=clamp(body+(1.-body)*max(grain*.85,grain2*.95),0.,1.);
    c=mix(c,sc*mix(.94+.06*grain2,1.,body),m); }
  // 呼吸と鼓動の光の輪：一つの大きな輪を、主役のまわりに重なる三つの輪に分けた（スマホでも画面に収まる）。
  // 広がるあいだに吸って、縮むあいだに吐く。鼓動のたびに、細い光の波が輪から外へ一つずつ順にこぼれる。白い壁では琥珀色の線、暗い空では金色の光
  for(int i=0;i<3;i++){ vec4 rg=uRing[i]; if(rg.w>0.){ vec4 re=uRingE[i];
    vec2 hp=(uv-rg.xy)*vec2(uAspect,1.); float r=length(hp); float Rr=rg.z*(.86+.2*re.x);
    float ring=exp(-sq((r-Rr)/(.003+.0025*re.x))), aura=exp(-sq((r-Rr*.97)/(.022+.012*re.x)));
    float echo=0.;
    if(re.y>0.&&re.y<1.8) echo+=exp(-sq((r-Rr-re.y*.075)/(.0026+.005*re.y)))*smoothstep(0.,.25,re.y)*(1.-re.y/1.8);
    if(re.z>0.&&re.z<1.8) echo+=.62*exp(-sq((r-Rr-re.z*.075)/(.0026+.005*re.z)))*smoothstep(0.,.25,re.z)*(1.-re.z/1.8);
    echo*=re.w;
    float k=rg.w*(.55+.45*re.x), lu0=dot(c,vec3(.2126,.7152,.0722));
    c=mix(c,c*vec3(1.,.8,.52),clamp((ring*.46+aura*.08+echo*.4)*k,0.,.55)*smoothstep(.25,.8,lu0));
    c+=vec3(1.,.84,.58)*(ring*.24+aura*.07+echo*.22)*k*(1.-smoothstep(.3,.8,lu0)); } }
  if(uWhite>0.) c=mix(c,mix(vec3(1.,.985,.95),vec3(1.,.95,.84),uWhiteWarm),clamp(uWhite,0.,1.));
  // 雷の一瞬の光。画面全体がピカッと明るくなって、すぐ引く（強い点滅にはしない）。光の色は太陽のにじみと同じ、白に近い暖かい色
  if(uBoltFill>0.){ vec2 bp=(uv-uBoltUV)*vec2(uAspect,1.); float r2=dot(bp,bp), halo=exp(-r2*3.), near=exp(-r2*14.);
    c=mix(c,vec3(1.,.97,.9),clamp(uBoltFill*(.14+.14*halo),0.,.3));
    c+=uBoltFill*(vec3(.14,.085,.035)*halo*.9+vec3(.08,.07,.05)*near); }
  if(uSunC>0.) c=sunAt(c,uv,uSunUV,uSunC,uSunCR);
  float vg=length((uv-.5)*vec2(uAspect,1.)); c*=1.-.13*smoothstep(.24,1.25,vg);
  float gr=fract(sin(dot(uv*vec2(12.9898,78.233)+fract(uTime),vec2(1.,1.)))*43758.5453)-.5; c+=gr*.012*(1.-.6*uWhite);
  gl_FragColor=vec4(c,1.);
}`;

/* 鯨から泳ぎ出ていく透明な小魚 */
const VS_BABY = `precision highp float; float sq(float x){return x*x;} 
attribute vec4 aLoc, aF;
uniform mat4 uProj, uView, uM; uniform float uTime, uT0, uSpan, uAlpha, uPx, uSize, uMaxPt, uCZ, uRad, uInvS;
varying vec4 vCol; varying vec2 vMisc;
float whaleR(float u){ return .6*pow(sin(3.14159*clamp(.08+u*.9,0.,1.)),.6)*(1.-.55*u*u); }
vec3 path(float id, float a){
  float u=.07+fract(id*.37)*.70, th0=fract(id*.71)*6.2832, s=a*.23;
  float shell=mix(.22,.98,step(.5,fract(id*.41)));
  float rad=whaleR(u)*shell+s*(.30+.35*fract(id*.91));
  float th=th0+s*(.25+.5*fract(id*.29));
  // 泳ぎ出たあとは、手前（見ている人のほう）や奥へも散っていく
  return vec3((1.6-u*2.95)*.95+s*(.25+.4*fract(id*.53))+.08*sin(s*2.+id), cos(th)*rad*.85+s*.1+.05*sin(s*1.7+id*3.), sin(th)*rad+s*(.55+.9*fract(id*.77)));
}
void main(){
  float id=aF.x, ph=aF.y;
  float te=uT0+fract(id*.618)*uSpan, age=uTime-te, a=max(age,0.);
  vec3 C=path(id,a), C2=path(id,a+.05);
  vec3 Fd=normalize(C2-C+vec3(1e-5));
  vec3 up=vec3(0.,1.,0.); vec3 sd=normalize(cross(up,Fd)+vec3(1e-4)); up=cross(Fd,sd);
  vec3 L=aLoc.xyz; L.z+=sin(uTime*11.+ph-L.x*5.)*.14*(1.-smoothstep(-.6,.2,L.x));
  vec3 p=C+(Fd*L.x+up*L.y+sd*L.z)*(.05+.025*aF.w)*uInvS;
  vec4 v=uView*uM*vec4(p,1.); gl_Position=uProj*v;
  // 鯨より手前にいるときは、ふくらんで明るく、画面から浮き出るように見せる
  float pop=clamp((v.z-uCZ)/max(uRad,.01),0.,1.);
  float al=uAlpha*step(0.,age)*smoothstep(0.,1.0,age)*(1.-smoothstep(5.5,8.5,age));
  float tw=.78+.22*sin(uTime*6.+id*1.7);
  vec3 col=mix(vec3(.62,.9,1.),vec3(1.,.97,.9),fract(id*.43))*(aLoc.w>1.5?1.45:.75)*tw;
  col=mix(col,vec3(.92,.99,1.),pop*.45)+vec3(.10,.05,.16)*pop*step(1.5,aLoc.w);
  vCol=vec4(col*vec3(.9,.97,1.05),al*(.2+.5*pop)*(aLoc.w>1.5?1.:.6)); vMisc=vec2(0.);
  gl_PointSize=clamp(uSize*(.7+.5*aF.w)*(1.+1.7*pop*pop)*uPx/-v.z,1.,uMaxPt);
}`;

let P_BG, P_P, P_FISH, P_WX, P_POST, P_BABY, P_PET;
try {
  P_BG = prog(VS_QUAD, FS_BG); P_P = prog(VS_P, FS_PB); P_FISH = prog(VS_FISH, FS_P); P_WX = prog(VS_WX, FS_P); P_POST = prog(VS_QUAD, FS_POST); P_BABY = prog(VS_BABY, FS_P); P_PET = prog(VS_PET, FS_P);
} catch (e) {
  console.error(String(e && e.message || e));
  noGL(L('この端末では光の粒の映像を準備できませんでした。景色：暗い空間で水の立方体が鯨に変わり、光にほどけて白へ。海の底から森をぬけ、白い空間に景色の立方体が浮かびます。', 'The particle animation could not be prepared on this device. Scene: in a dark space a cube of water turns into a whale and bursts into light, turning white; rising from the sea floor through a forest, a cube holding a landscape floats in a white space.'));
  return;
}
const MAXPT = Math.min(64, gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64);

/* ---------- 粒の数 ---------- */
// 粒を細かく多く。端末の大きさで上限を決める（スマホ 17万・小さめの端末 20万・タブレット 24万・パソコン 30万）
const MIN_DIM = Math.min(innerWidth, innerHeight);
const COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
const small = MIN_DIM < 700 || !!(typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4);
const N = MIN_DIM < 500 ? 170000 : small ? 200000 : COARSE ? 240000 : 300000;
let PT_BOOST = 1;

function mk() { return { pos: new Float32Array(N * 4), col: new Float32Array(N * 4), i: 0 }; }
function put(s, x, y, z, kind, size, r, g, b, a) {
  if (s.i >= N) return;
  const o = s.i * 4;
  s.pos[o] = x; s.pos[o + 1] = y; s.pos[o + 2] = z; s.pos[o + 3] = kind + Math.min(size, 9.9) / 10;
  s.col[o] = r; s.col[o + 1] = g; s.col[o + 2] = b; s.col[o + 3] = a;
  s.i++;
}
const CORNERS = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
function unitDir() { const z = R(-1, 1), a = R(0, TAU), r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; }

function sceneScatter() {
  const s = mk();
  while (s.i < N) { const d = unitDir(), r = R(2.6, 6.5); put(s, d[0] * r, d[1] * r, d[2] * r, 0, 1, 0.2, 0.45, 0.75, 0.05); }
  return s;
}
function sceneWater() {
  const s = mk();
  const nF = (N * 0.2) | 0, nS = (N * 0.02) | 0, nE = (N * 0.05) | 0;
  for (let i = 0; i < nF; i++) {
    const ax = (rnd() * 3) | 0, sg = rnd() < 0.5 ? -1 : 1;
    const p = [R(-1, 1), R(-1, 1), R(-1, 1)]; p[ax] = sg * (1 + gauss() * 0.004);
    const top = ax === 1 && sg > 0;
    const c = top ? [0.42, 0.82, 1] : mix3([0.04, 0.2, 0.5], [0.22, 0.62, 0.95], (p[1] + 1) / 2);
    put(s, p[0], p[1], p[2], 1, 1.1, c[0], c[1], c[2], top ? 0.3 : 0.18);
  }
  for (let i = 0; i < nS; i++) put(s, R(-1, 1), R(-0.6, 1), R(-1, 1), 1, 1.4, 0.85, 0.97, 1, 0.55);
  // 立方体の中を泳ぐ鯨：形は大きな鯨と同じ。体の輪郭・胸びれ・尾びれ・目・のどの筋
  const nWh = (N * 0.15) | 0;
  for (let i = 0; i < nWh; i++) { const q = whalePoint(rnd()); put(s, q[0], q[1], q[2], 15, q[3], q[4], q[5], q[6], q[7]); } // 光を足し合わせる場面なので淡く（重なって白くつぶれないように）。顔の線だけ少し濃く
  const nV = N - nE - s.i;
  for (let i = 0; i < nV; i++) {
    const y = 1 - Math.pow(rnd(), 1.25) * 2;
    const c = mix3([0.02, 0.11, 0.36], [0.13, 0.5, 0.88], (y + 1) / 2);
    put(s, R(-1, 1), y, R(-1, 1), 1, 1.2, c[0], c[1], c[2], 0.12);
  }
  while (s.i < N) {
    const e = EDGES[s.i % 12], A = CORNERS[e[0]], B = CORNERS[e[1]], u = rnd();
    put(s, lerp(A[0], B[0], u) + gauss() * 0.004, lerp(A[1], B[1], u) + gauss() * 0.004, lerp(A[2], B[2], u) + gauss() * 0.004, 8, 0.9, 0.72, 0.9, 1, 0.5);
  }
  return s;
}
const whaleR = (u) => 0.6 * Math.pow(Math.sin(Math.PI * clamp(0.08 + u * 0.9, 0, 1)), 0.6) * (1 - 0.55 * u * u);
// 小さな鯨の1粒（[x,y,z,大きさ,r,g,b,a]）。体の表面が多く、輪郭が読めるように明るい背中と暗いおなか
// 小さくても顔が読めるように、丸い鼻先（頭の先を閉じる）、口の線、目の光、のどの畝、頭の上の稜線と噴気孔を足した。
// a は、光を足し合わせる場面での最終の濃さ（体は淡く、顔の線は少し濃く）
const SW_EYE_X = (1.6 - 0.19 * 2.95) * 0.95;
function swSurf(u, ang, k) { const Rr = whaleR(u) * 0.95 * (k || 1); let y = Math.sin(ang) * Rr * 0.82; if (y < 0) y *= 0.86; return [(1.6 - u * 2.95) * 0.95, y, Math.cos(ang) * Rr]; }
function whalePoint(q) {
  if (q < 0.55) {
    let u; do { u = rnd(); } while (rnd() > whaleR(u) / 0.6);
    const ang = R(0, TAU), cy = Math.sin(ang), p = swSurf(u, ang);
    const lit = 0.5 + 0.5 * cy, c = mix3([0.22, 0.45, 0.85], [0.8, 0.96, 1], lit);
    const nearEye = ((p[0] - SW_EYE_X) / 0.08) ** 2 + ((p[1] - 0.015) / 0.06) ** 2 < 1;
    return [p[0], p[1], p[2], 1, c[0], c[1], c[2], (0.3 + 0.16 * lit) * 0.085 * (nearEye ? 0.15 : 1)];
  }
  if (q < 0.63) { // 丸い鼻先（頭の先を閉じる）。上あごは少し平たく、下あごは丸く
    const R0 = whaleR(0) * 0.95, X0 = 1.6 * 0.95, LC = R0 * 1.05, ph = Math.asin(rnd()), ang = R(0, TAU);
    const r = R0 * Math.cos(ph), x = X0 + LC * Math.sin(ph);
    let y = Math.sin(ang) * r * 0.82; if (y < 0) y *= 0.86; else y *= 0.8;
    const lit = 0.5 + 0.5 * Math.sin(ang), c = mix3([0.3, 0.55, 0.9], [0.85, 0.97, 1], lit);
    return [x, y, Math.cos(ang) * r, 1, c[0], c[1], c[2], (0.4 + 0.2 * lit) * 0.1];
  }
  if (q < 0.72) { const k = rnd(), w = (0.06 + 0.55 * k * (1 - 0.45 * k)) * (rnd() < 0.5 ? -1 : 1) * Math.sqrt(rnd()); return [(-1.16 - k * 0.3 - Math.abs(w) * 0.28) * 0.95, 0.03 * gauss() + 0.07 * k, w * 0.95, 1, 0.55, 0.85, 1, 0.042]; }
  if (q < 0.78) { const side = rnd() < 0.5 ? -1 : 1, k = rnd(), w = rnd(); return [(1.6 - 0.3 * 2.95) * 0.95 - k * 0.3 - w * 0.14 * (1 - k * 0.6), -0.2 - k * 0.2 + gauss() * 0.01, side * (0.36 + k * 0.34), 1, 0.55, 0.85, 1, 0.045]; }
  if (q < 0.84) { // のどの畝：あごの下から胸へ、何本も平行に走る筋
    const u = R(0.02, 0.46), g = Math.round(R(-5, 5)), ga = -Math.PI / 2 + g * 0.11, p = swSurf(u, ga, 1.01);
    return [p[0], p[1], p[2], 0.9, 0.72, 0.93, 1, 0.06];
  }
  if (q < 0.92) { // 口の線：鼻先の下から、目の下まで、ゆるく弧を描いて上がる
    const k = rnd(), side = rnd() < 0.5 ? -1 : 1;
    if (k < 0.18) { // 鼻先の下でつながる部分
      const R0 = whaleR(0) * 0.95, X0 = 1.6 * 0.95, ph = (1 - k / 0.18) * 1.2, r = R0 * Math.cos(ph) * 1.04, ang = -0.32 - 0.16 * (ph / 1.2);
      return [X0 + R0 * 1.05 * Math.sin(ph), Math.sin(ang) * r * 0.82 * 0.86, side * Math.cos(ang) * r, 1, 0.9, 0.98, 1, 0.22];
    }
    const kk = (k - 0.18) / 0.82, u = 0.012 + kk * 0.2, ang = -0.32 - 0.3 * Math.sin(kk * 2.2) + 0.12 * kk * kk;
    const p = swSurf(u, side > 0 ? ang : Math.PI - ang, 1.03);
    return [p[0], p[1] - 0.004, p[2], 1, 0.9, 0.98, 1, 0.22];
  }
  if (q < 0.965) { // 目：やわらかく光る小さな瞳と、そのまわりの淡いふち
    const side = rnd() < 0.5 ? -1 : 1, ring = rnd() < 0.45, a = R(0, TAU), rr = ring ? 0.06 + gauss() * 0.004 : 0.02 * Math.sqrt(rnd());
    const ex = SW_EYE_X + Math.cos(a) * rr, ey = 0.015 + Math.sin(a) * rr * 0.7;
    const eu = (1.6 - ex / 0.95) / 2.95, ez = side * Math.sqrt(Math.max(0, (whaleR(eu) * 0.95) ** 2 - (ey / 0.82) ** 2)) * 1.05;
    return ring ? [ex, ey, ez, 0.9, 0.5, 0.8, 1, 0.08] : [ex, ey, ez, 1.35, 1, 1, 0.92, 0.6];
  }
  // 頭の上の稜線（鼻先から噴気孔まで）と、噴気孔のふくらみ
  const u = R(0.0, 0.16), p = swSurf(u, Math.PI / 2 + gauss() * 0.03, 1.02);
  const blow = Math.abs(u - 0.13) < 0.015;
  return [p[0], p[1], p[2], blow ? 1.2 : 0.9, 0.8, 0.95, 1, blow ? 0.2 : 0.08];
}
function sceneWhale() {
  const s = mk();
  const nFl = (N * 0.06) | 0, nFin = (N * 0.03) | 0, nEye = 3400, nMouth = (N * 0.045) | 0, nBlow = 600; // 大写しで顔が読めるよう、目と口を濃く
  const surf = (u, ang) => { const Rr = whaleR(u) * 0.95; let y = Math.sin(ang) * Rr * 0.82; if (y < 0) y *= 0.86; return [(1.6 - u * 2.95) * 0.95, y, Math.cos(ang) * Rr]; };
  for (let i = 0; i < nMouth; i++) {
    const k = rnd(), side = rnd() < 0.5 ? -1 : 1, u = 0.015 + k * 0.23, ang = -0.29 - 0.27 * k + 0.08 * Math.sin(k * Math.PI);
    const q = surf(u, side > 0 ? ang : Math.PI - ang);
    const lo = rnd() < 0.42; put(s, q[0] + gauss() * 0.003, q[1] + gauss() * 0.003 - (lo ? 0.012 : 0), q[2] * 1.02, 2, 0.95, lo ? 0.3 : 0.62, lo ? 0.6 : 0.9, 1, (lo ? 0.2 : 0.42) * (side > 0 ? 1 : 0.5));
  }
  // 頭の先を丸く閉じる
  const R0 = whaleR(0) * 0.95, X0 = 1.6 * 0.95, LC = R0 * 0.95, nCap = (N * 0.035) | 0;
  for (let i = 0; i < nCap; i++) {
    const ph = Math.asin(rnd()), ang = R(0, TAU);
    const r = R0 * Math.cos(ph) * (1 + gauss() * 0.01), x = X0 + LC * Math.sin(ph);
    let y = Math.sin(ang) * r * 0.82; if (y < 0) y *= 0.86;
    const lit = 0.5 + 0.5 * Math.sin(ang), c = mix3([0.06, 0.3, 0.68], [0.5, 0.84, 1], lit);
    put(s, x, y, Math.cos(ang) * r, 2, 1, c[0], c[1], c[2], 0.3 + 0.1 * Math.sin(ph));
  }
  // 口の線を、鼻先の下でつなげる（左右の線が先でとぎれないように）
  for (let i = 0, m = (N * 0.006) | 0; i < m; i++) {
    const k = rnd(), side = rnd() < 0.5 ? -1 : 1, ph = k * 1.25;
    const r = R0 * Math.cos(ph) * 1.03, x = X0 + LC * Math.sin(ph) * 1.02;
    const ang = -0.29 - 0.18 * (ph / 1.25);
    put(s, x + gauss() * 0.003, Math.sin(ang) * r * 0.82 * 0.86 - 0.012 * k, side * Math.cos(ang) * r, 2, 0.95, 0.62, 0.9, 1, 0.4);
  }
  for (let i = 0; i < nBlow; i++) { const q = surf(0.13 + gauss() * 0.006, Math.PI / 2 + gauss() * 0.05); put(s, q[0], q[1] * 1.01, q[2], 2, 0.9, 0.85, 0.97, 1, 0.6); }
  // 頭の上の稜線：鼻先から噴気孔へ、まっすぐ走るかすかな峰
  for (let i = 0, m = (N * 0.006) | 0; i < m; i++) { const q = surf(R(0.0, 0.13), Math.PI / 2 + gauss() * 0.025); put(s, q[0], q[1] * 1.012, q[2], 2, 0.9, 0.7, 0.92, 1, 0.3); }
  for (let i = 0; i < nFl; i++) {
    const k = rnd(), w = (0.06 + 0.55 * k * (1 - 0.45 * k)) * (rnd() < 0.5 ? -1 : 1) * Math.sqrt(rnd());
    const x = (-1.16 - k * 0.3 - Math.abs(w) * 0.28) * 0.95, y = 0.03 * gauss() + 0.07 * k, z = w * 0.95;
    put(s, x, y, z, 2, 1, 0.3, 0.68, 1, 0.3);
  }
  for (let i = 0; i < nFin; i++) {
    const side = rnd() < 0.5 ? -1 : 1, k = rnd(), w = rnd();
    const x = (1.6 - 0.3 * 2.95) * 0.95 - k * 0.3 - w * 0.14 * (1 - k * 0.6), y = -0.2 - k * 0.2, z = side * (0.36 + k * 0.34);
    put(s, x, y + gauss() * 0.01, z, 2, 1, 0.3, 0.68, 1, 0.28);
  }
  for (let i = 0; i < nEye; i++) {
    const side = i % 2 ? -1 : 1, u = 0.19, ring = i % 5 !== 0;
    const a = R(0, TAU), rr = ring ? 0.074 + gauss() * 0.005 : 0.014 * Math.sqrt(rnd());
    const ex = (1.6 - u * 2.95) * 0.95 + Math.cos(a) * rr + (ring ? 0 : 0.023), ey = 0.015 + Math.sin(a) * rr * 0.72 + (ring ? 0 : 0.027);
    const eu = (1.6 - ex / .95) / 2.95;
    const ez = side * Math.sqrt(Math.max(0, (whaleR(eu) * 0.95) ** 2 - (ey / 0.82) ** 2)) * 1.055;
    const far = side > 0 ? 1 : 0.13; // 透けて見える向こう側の目は淡く
    put(s, ex, ey, ez, 2, ring ? 0.9 : 1.5, ring ? 0.45 : 0.9, ring ? 0.78 : 0.97, 1, (ring ? 0.5 : 0.85) * far);
  }
  while (s.i < N) {
    let u; do { u = rnd(); } while (rnd() > whaleR(u) / 0.6);
    const x = (1.6 - u * 2.95) * 0.95, Rr = whaleR(u) * 0.95, ang = R(0, TAU), q = rnd();
    const cy = Math.sin(ang), cz = Math.cos(ang);
    let r = Rr, col, a = 0.3, size = 1;
    if (q < 0.66) { r = Rr * (1 + gauss() * 0.012); const lit = 0.5 + 0.5 * cy; col = mix3([0.06, 0.3, 0.68], [0.5, 0.84, 1], lit); a = 0.29 + 0.13 * (1 - Math.abs(cz)); }
    else if (q < 0.88) { r = Rr * Math.sqrt(rnd()); col = [0.05, 0.2, 0.52]; a = 0.12; size = 1.3; }
    else {
      if (u > 0.48) { r = Rr * (1 + gauss() * 0.012); col = mix3([0.06, 0.3, 0.68], [0.5, 0.84, 1], 0.5 + 0.5 * cy); }
      else { const g = Math.round(R(-4, 4)); const ga = -Math.PI / 2 + g * 0.12; const yy = Math.sin(ga) * Rr * 0.82 * 0.86, zz = Math.cos(ga) * Rr; put(s, x, yy, zz, 2, 1, 0.62, 0.88, 1, 0.5); continue; }
    }
    let y = cy * r * 0.82; if (y < 0) y *= 0.86;
    const eyeX = (1.6-.19*2.95)*.95;
    if (((x-eyeX)/.073)**2 + ((y-.015)/.055)**2 < 1) a *= .025;
    put(s, x, y, cz * r, 2, size, col[0], col[1], col[2], a);
  }
  return s;
}
function sceneDissolve(wh) {
  const s = mk();
  for (let i = 0; i < N; i++) {
    const o = i * 4, p = [wh.pos[o], wh.pos[o + 1], wh.pos[o + 2]];
    let d = [p[0] + gauss() * 0.6, p[1] + gauss() * 0.6, p[2] + gauss() * 0.6]; const l = Math.hypot(...d) || 1; d = d.map((v) => v / l);
    const k = R(0.4, 2.3) * (rnd() < 0.2 ? 1.7 : 1);
    put(s, p[0] * 1.3 + d[0] * k, p[1] * 1.3 + d[1] * k + R(0, 1), p[2] * 1.3 + d[2] * k, 11, 1.3, 1, 0.96, 0.88, 0.16);
  }
  return s;
}
function sceneSea() {
  seed = 90210;
  const s = mk();
  const fy = (x, z) => -3.4 + 0.15 * Math.sin(x * 0.8) + 0.12 * Math.cos(z * 0.6 + 1) + 0.05 * Math.sin(x * 2.3 + z * 1.7);
  const n = (f) => (N * f) | 0;
  for (let i = 0, m = n(0.32); i < m; i++) { const x = R(-6, 6), z = R(-9, 4), c = mix3([0.5, 0.46, 0.34], [0.8, 0.74, 0.56], rnd()); put(s, x, fy(x, z) + gauss() * 0.01, z, 6, 1.8, c[0], c[1], c[2], 0.42); }
  const rocks = Array.from({ length: 12 }, () => [R(-4.5, 4.5), R(-8, 2), R(0.25, 0.7), (rnd() * 4) | 0]);
  const RC = [[0.85, 0.45, 0.42], [0.9, 0.6, 0.35], [0.55, 0.42, 0.6], [0.45, 0.55, 0.5]];
  for (let i = 0, m = n(0.06); i < m; i++) { const r = rocks[i % 12], d = unitDir(), rr = r[2] * Math.pow(rnd(), 0.35); const c = RC[r[3]]; put(s, r[0] + d[0] * rr, fy(r[0], r[1]) + Math.abs(d[1]) * rr * 0.7, r[1] + d[2] * rr, 0, 1.5, c[0], c[1], c[2], 0.4); }
  const weeds = Array.from({ length: 34 }, () => [R(-5, 5), R(-8, 3), R(0.8, 1.9)]);
  for (let i = 0, m = n(0.06); i < m; i++) { const w = weeds[i % 34], k = rnd(); put(s, w[0] + gauss() * 0.03, fy(w[0], w[1]) + k * w[2], w[1] + gauss() * 0.03, 13, 1.3, lerp(0.18, 0.4, k), lerp(0.36, 0.6, k), 0.22, 0.4); }
  for (let i = 0, m = n(0.17); i < m; i++) put(s, R(-6, 6), R(-3.3, 3.1), R(-9, 4), 0, 0.9, 0.6, 0.9, 1, 0.12);
  const rays = Array.from({ length: 9 }, () => [R(-4, 4), R(-6, 1), R(-0.6, 0.6)]);
  for (let i = 0, m = n(0.1); i < m; i++) { const r = rays[i % 9], k = rnd(), sp = 0.08 + k * 0.6; put(s, r[0] + r[2] * k * 6 + gauss() * sp, 3.1 - k * 6.4, r[1] + gauss() * sp, 7, 3, 0.75, 0.95, 1, 0.06); }
  const cols = Array.from({ length: 40 }, () => [R(-2.6, 2.6), R(-3, 2.5)]);
  for (let i = 0, m = n(0.14); i < m; i++) { const c = cols[i % 40]; put(s, c[0] + gauss() * 0.06, R(-3.4, 3.3), c[1] + gauss() * 0.06, 5, R(1.5, 3.4), 0.85, 0.96, 1, 0.45); }
  while (s.i < N) put(s, R(-7, 7), 3.2, R(-10, 5), 12, 1.5, 0.6, 0.9, 1, 0.3);
  return s;
}
/* 森の木々（立方体の中と、地上の森で同じ木を使う）
 一本ずつ見分けられる木にした。幹と枝分かれ（根元は広がる）、枝先に重なる葉のかたまり（小さな房の集まり）、
 針葉樹の垂れた枝の段、ヤシの葉、傘の形の木、低い茂み。光は右上の奥から当たり、上は明るく、下と内側は暗い。 */
const groundY = (x, z) => -0.55 + 0.05 * Math.sin(x * 2.1 + 0.3) + 0.04 * Math.cos(z * 2.6 + 1) + 0.02 * Math.sin((x + z) * 5);
const riverZ = (x) => 0.32 * Math.sin(x * 1.9 + 0.4) + 0.12 * Math.sin(x * 4.3); // 立方体の中の小川の道すじ
const nearWater = (x, z) => Math.min(Math.abs(z - riverZ(x)) - 0.075, Math.hypot((x - 0.5) / 1.3, z + 0.48) - 0.18);
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
};
const LDIR = V.norm([0.45, 0.8, -0.4]);
const LEAF = [[0.17, 0.38, 0.12], [0.25, 0.46, 0.13], [0.13, 0.31, 0.16], [0.33, 0.5, 0.14], [0.19, 0.42, 0.26], [0.42, 0.48, 0.12]];
const BARK = [[0.3, 0.21, 0.14], [0.36, 0.27, 0.19], [0.74, 0.72, 0.66], [0.4, 0.22, 0.14]];
const FLOWER = [[1, 0.62, 0.74], [1, 0.86, 0.36], [0.98, 0.95, 0.9], [0.9, 0.45, 0.32]];
function makeTree(type, x, z, h, cr) {
  const t = { type, x, z, h, cr, segs: [], clumps: [], tiers: null, fronds: null };
  t.leaf = mix3(LEAF[(rnd() * LEAF.length) | 0], LEAF[(rnd() * LEAF.length) | 0], rnd());
  t.bark = BARK[rnd() < 0.16 ? 2 : rnd() < 0.2 ? 3 : (rnd() * 2) | 0];
  t.pale = t.bark === BARK[2];
  t.flower = (type === 0 || type === 3) && rnd() < 0.18 ? FLOWER[(rnd() * FLOWER.length) | 0] : null;
  const seg = (a, b, r0, r1) => t.segs.push({ a, b, r0, r1, len: Math.hypot(...V.sub(b, a)) });
  const clump = (c, r, sq) => { const sub = []; const n = 6 + ((rnd() * 5) | 0);
    for (let k = 0; k < n; k++) { const d = unitDir(); d[1] = Math.abs(d[1]) * 0.8 + 0.1 * d[1]; const dn = V.norm(d); sub.push({ o: V.mul(dn, r * R(0.45, 0.68)), r: r * R(0.4, 0.62) }); }
    t.clumps.push({ c, r, sq: sq || 0.82, sub }); };
  const r0 = 0.009 + h * 0.011;
  if (type === 0 || type === 4) { // 広葉樹・傘の形の木
    const lean = [R(-0.05, 0.05), 0, R(-0.05, 0.05)], th = h * (type === 4 ? R(0.5, 0.6) : R(0.36, 0.5));
    const mid = [lean[0] * 0.4 + R(-0.015, 0.015), th * 0.5, lean[2] * 0.4 + R(-0.015, 0.015)], fork = [lean[0], th, lean[2]];
    seg([0, 0, 0], mid, r0, r0 * 0.84); seg(mid, fork, r0 * 0.84, r0 * 0.66);
    const nb = type === 4 ? 3 + ((rnd() * 2) | 0) : 3 + ((rnd() * 3) | 0), a0 = R(0, TAU);
    for (let i = 0; i < nb; i++) {
      const a = a0 + (i / nb) * TAU + R(-0.35, 0.35), el = type === 4 ? R(0.45, 0.7) : R(0.55, 1.05);
      const L = (h - th) * (type === 4 ? R(0.75, 0.95) : R(0.5, 0.72)) / Math.max(0.5, Math.sin(el));
      const dir = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], tip = V.add(fork, V.mul(dir, L));
      seg(fork, tip, r0 * 0.55, r0 * 0.22);
      const bp = V.add(fork, V.mul(dir, L * 0.55));
      for (let j = 0; j < 2; j++) {
        const a2 = a + (j ? 0.75 : -0.75) + R(-0.2, 0.2), el2 = el + R(0.05, 0.35), L2 = L * R(0.38, 0.55);
        const tip2 = V.add(bp, V.mul([Math.cos(a2) * Math.cos(el2), Math.sin(el2), Math.sin(a2) * Math.cos(el2)], L2));
        seg(bp, tip2, r0 * 0.3, r0 * 0.12);
        if (type === 0) clump(tip2, cr * R(0.38, 0.5), R(0.75, 0.9));
      }
      if (type === 0) clump(tip, cr * R(0.46, 0.6), R(0.75, 0.9));
      else clump([tip[0], h, tip[2]], cr * R(0.42, 0.52), 0.32);
    }
    if (type === 0) clump([fork[0], th + (h - th) * 0.78, fork[2]], cr * R(0.5, 0.62), 0.85);
    else clump([fork[0], h + 0.02, fork[2]], cr * 0.5, 0.3);
  } else if (type === 1) { // 針葉樹：まっすぐな幹と、垂れた枝の段
    seg([0, 0, 0], [0, h * 0.98, 0], r0 * 0.9, r0 * 0.15);
    const nt = 7 + ((rnd() * 4) | 0), y0 = h * R(0.12, 0.22);
    t.tiers = []; for (let k = 0; k < nt; k++) { const f = k / (nt - 1), y = lerp(y0, h * 0.96, Math.pow(f, 0.92)); t.tiers.push({ y, R: cr * Math.pow(1 - f * 0.93, 0.95) + 0.012, gap: (h - y0) / nt, ph: R(0, TAU) }); }
  } else if (type === 2) { // ヤシ：しなる幹と放射状の葉
    const bend = R(0.06, 0.14), ba = R(0, TAU), pts = [];
    for (let k = 0; k <= 4; k++) { const u = k / 4; pts.push([Math.cos(ba) * Math.sin(u * 1.3) * bend, u * h, Math.sin(ba) * Math.sin(u * 1.3) * bend]); }
    for (let k = 0; k < 4; k++) seg(pts[k], pts[k + 1], r0 * (1 - k * 0.12), r0 * (0.88 - k * 0.12));
    t.top = pts[4]; t.fronds = []; const nf = 11 + ((rnd() * 4) | 0);
    for (let k = 0; k < nf; k++) t.fronds.push({ a: (k / nf) * TAU + R(-0.15, 0.15), L: R(0.2, 0.3), up: R(-0.25, 0.5) });
  } else { // 低い茂み
    const n = 2 + ((rnd() * 3) | 0);
    for (let k = 0; k < n; k++) { const a = R(0, TAU), d = R(0, cr * 0.5); clump([Math.cos(a) * d, cr * R(0.35, 0.6), Math.sin(a) * d], cr * R(0.45, 0.65), 0.75); }
  }
  t.clumpW = t.clumps.reduce((a, c) => a + c.r * c.r, 0);
  t.segW = t.segs.reduce((a, c) => a + c.len * (c.r0 + c.r1 + 0.01), 0);
  t.w = type === 3 ? cr * 1.6 : type === 1 ? h * cr * 6 : type === 2 ? h * 0.9 : h * cr * 7;
  return t;
}
// 幹・枝の1粒
function barkPoint(t) {
  let u = rnd() * t.segW, sg = t.segs[0];
  for (const g of t.segs) { u -= g.len * (g.r0 + g.r1 + 0.01); if (u <= 0) { sg = g; break; } }
  const k = rnd(), ax = V.sub(sg.b, sg.a), d = V.norm(ax);
  const e1 = V.norm(Math.abs(d[1]) < 0.9 ? V.cross(d, [0, 1, 0]) : V.cross(d, [1, 0, 0])), e2 = V.cross(d, e1);
  const a = R(0, TAU), flare = sg.a[1] === 0 && k < 0.12 ? 1 + (0.12 - k) * 9 : 1, r = lerp(sg.r0, sg.r1, k) * flare;
  const rad = V.add(V.mul(e1, Math.cos(a)), V.mul(e2, Math.sin(a)));
  const p = V.add(V.add(sg.a, V.mul(ax, k)), V.mul(rad, r));
  const lam = 0.38 + 0.62 * Math.max(0, V.dot(rad, LDIR));
  let c = t.bark; const band = 0.86 + 0.14 * Math.sin(p[1] * 140 + a * 2);
  if (t.pale && rnd() < 0.22) c = [0.18, 0.16, 0.14];
  return [p[0], p[1], p[2], c[0] * lam * band, c[1] * lam * band, c[2] * lam * band, 0.95];
}
// 葉のかたまりの1粒：房の表面に置き、外を向く面ほど明るく、下と内側は暗く（木の形が光と影で読める）
function leafPoint(t) {
  if (t.tiers) { // 針葉樹の段
    const tr = t.tiers[(Math.pow(rnd(), 0.8) * t.tiers.length) | 0], f = Math.sqrt(rnd()), a = R(0, TAU);
    const sc = 0.84 + 0.16 * Math.sin(a * 7 + tr.ph) * f, r = tr.R * f * sc;
    const y = tr.y - Math.pow(f, 1.5) * tr.gap * 1.35 + (rnd() < 0.25 ? -tr.gap * 0.25 * rnd() : 0);
    const n = V.norm([Math.cos(a) * 0.8, 0.6 - 0.3 * f, Math.sin(a) * 0.8]), lam = Math.max(0, V.dot(n, LDIR));
    const ao = 0.45 + 0.55 * f * (0.6 + 0.4 * (tr.y / t.h));
    const c = mix3([0.03, 0.12, 0.1], [0.2, 0.4, 0.26], clamp(lam * 0.9 + 0.1, 0, 1)).map((v) => v * ao * 1.1);
    if (rnd() < 0.03 && lam > 0.5) return [Math.cos(a) * r, y, Math.sin(a) * r, 0.42, 0.62, 0.36, 0.95];
    return [Math.cos(a) * r, y, Math.sin(a) * r, c[0], c[1], c[2], 0.95];
  }
  if (t.fronds) { // ヤシの葉：中央の軸と、両側に垂れる小葉
    const fr = t.fronds[(rnd() * t.fronds.length) | 0], k = Math.pow(rnd(), 0.8), L = fr.L;
    const hx = Math.cos(fr.a), hz = Math.sin(fr.a), side = rnd() < 0.5 ? -1 : 1, lat = rnd() < 0.18 ? 0 : side * 0.075 * L * 4 * Math.sin(Math.PI * Math.min(1, k * 1.1)) * Math.sqrt(rnd());
    const y = t.top[1] + k * L * (0.45 + fr.up) - k * k * L * 1.25 - Math.abs(lat) * 0.55;
    const p = [t.top[0] + hx * k * L - hz * lat, y, t.top[2] + hz * k * L + hx * lat];
    const lam = clamp(0.35 + 0.65 * (hx * LDIR[0] + hz * LDIR[2]) * 0.5 + 0.3 * (1 - k), 0, 1);
    const c = mix3([0.07, 0.24, 0.12], [0.4, 0.62, 0.24], lam);
    if (k < 0.08 && rnd() < 0.3) return [t.top[0] + R(-0.02, 0.02), t.top[1] - R(0, 0.03), t.top[2] + R(-0.02, 0.02), 0.35, 0.25, 0.12, 0.95];
    return [p[0], p[1], p[2], c[0], c[1], c[2], 0.92];
  }
  let u = rnd() * t.clumpW, cl = t.clumps[0];
  for (const g of t.clumps) { u -= g.r * g.r; if (u <= 0) { cl = g; break; } }
  let p, d = unitDir();
  if (rnd() < 0.28) p = V.add(cl.c, V.mul(d, cl.r * (0.8 + 0.2 * Math.sqrt(rnd()))));
  else { const sb = cl.sub[(rnd() * cl.sub.length) | 0]; p = V.add(V.add(cl.c, sb.o), V.mul(d, sb.r * (0.82 + 0.18 * rnd()))); }
  p[1] = cl.c[1] + (p[1] - cl.c[1]) * cl.sq;
  const n = V.norm(V.add(V.mul(d, 0.55), V.mul(V.norm(V.sub(p, cl.c)), 0.45)));
  const lam = Math.max(0, V.dot(n, LDIR)), up = clamp((p[1] - (cl.c[1] - cl.r * cl.sq)) / (2 * cl.r * cl.sq), 0, 1);
  const ao = (0.42 + 0.58 * up) * (0.72 + 0.28 * clamp(p[1] / t.h, 0, 1)) * (0.78 + 0.22 * clamp(V.dot(V.sub(p, cl.c), V.sub(p, cl.c)) / (cl.r * cl.r), 0, 1));
  if (t.sakura !== undefined) { // 桜：花の房。木ごとに、白に近い桜から少し濃い桜まで。すきまに濃い花芯の色
    const q = rnd(), deep = mix3([0.8, 0.4, 0.55], [0.72, 0.32, 0.5], t.sakura), pale = mix3([1, 0.9, 0.94], [1, 0.78, 0.86], t.sakura);
    let f = mix3(deep, pale, clamp(lam * 0.75 + up * 0.35, 0, 1)).map((v) => v * (0.72 + 0.28 * ao));
    if (q < 0.1) f = [1, 0.96, 0.97]; else if (q < 0.15) f = [0.86, 0.3, 0.47];
    return [p[0], p[1], p[2], f[0], f[1], f[2], 0.94];
  }
  const dark = [t.leaf[0] * 0.38, t.leaf[1] * 0.42, t.leaf[2] * 0.55 + 0.02], lit = [t.leaf[0] * 1.45 + 0.07, t.leaf[1] * 1.3 + 0.06, t.leaf[2] * 1.05];
  let c = mix3(dark, lit, clamp(lam * 1.1, 0, 1)).map((v) => v * ao);
  if (rnd() < 0.035 && lam > 0.55) c = [0.62, 0.78, 0.32]; // 日に透ける葉
  if (t.flower && rnd() < 0.14 && up > 0.35) c = t.flower.map((v) => v * (0.75 + 0.25 * lam));
  return [p[0], p[1], p[2], c[0], c[1], c[2], 0.94];
}
const TREES = (() => {
  seed = 4242;
  const arr = []; let guard = 0;
  while (arr.length < 62 && guard++ < 9000) {
    const q = rnd(), type = q < 0.32 ? 0 : q < 0.58 ? 1 : q < 0.68 ? 2 : q < 0.76 ? 4 : 3;
    const h = [R(0.6, 1.02), R(0.55, 0.98), R(0.62, 0.86), R(0.12, 0.22), R(0.48, 0.66)][type];
    const cr = [R(0.17, 0.25), R(0.11, 0.16), 0.24, R(0.08, 0.13), R(0.26, 0.33)][type];
    const x = R(-0.84, 0.84), z = R(-0.84, 0.84);
    if (nearWater(x, z) < (type === 3 ? 0.02 : 0.05)) continue;
    let ok = true;
    for (const o of arr) { const d = Math.hypot(o.x - x, o.z - z), need = type === 3 || o.type === 3 ? 0.1 : (cr + o.cr) * 0.7; if (d < need) { ok = false; break; } }
    if (ok) arr.push(makeTree(type, x, z, h, cr));
  }
  let acc = 0; arr.forEach((t) => (t.cum = acc += t.w)); arr.total = acc;
  return arr;
})();
// 桜の木々（「景色を選ぶ」の桜を選んだときだけ使う）：低い所で枝分かれして、横へ広がる丸い花の房
let SAKURA = null, treeSet = TREES;
function makeSakura() {
  if (SAKURA) return SAKURA;
  seed = 3303;
  const arr = []; let guard = 0;
  while (arr.length < 24 && guard++ < 9000) {
    const big = arr.length < 13, x = R(-0.8, 0.8), z = R(-0.8, 0.8), h = big ? R(0.62, 0.96) : R(0.36, 0.56), cr = h * R(0.36, 0.44);
    if (nearWater(x, z) < 0.05 || arr.some((o) => Math.hypot(o.x - x, o.z - z) < (cr + o.cr) * 0.62)) continue;
    const t = makeTree(0, x, z, h, cr); t.sakura = R(0, 1); t.bark = [0.27, 0.18, 0.16]; t.pale = false; t.flower = null; t.w *= 1.15; arr.push(t);
  }
  let acc = 0; arr.forEach((t) => (t.cum = acc += t.w)); arr.total = acc;
  return (SAKURA = arr);
}
function pickTree() { const u = rnd() * treeSet.total; for (const t of treeSet) if (u <= t.cum) return t; return treeSet[0]; }
// 地上の森の木々。立方体の中の木を並べ直すのではなく、地上用に大きさ・形・間隔を変えた木を、手前から奥へ層にして植える。
// 手前の数本は大きく（幹と枝分かれ、葉の房の輪郭がはっきり見える）、奥ほど高く密になり、空気にかすんで奥行きが出る。
const r4aHill = (x, z) => { const dz = -z; return -0.55 - 0.0028 * x * x - 0.0015 * dz * dz * 0.25 + 0.35 * Math.max(0, Math.sin(x * 0.35 + z * 0.2)) * clamp((dz - 8) / 10, 0, 1); };
const r4aGround = (x, z) => (z > -4.5 ? groundY(x / 2.6, z / 4.5) : r4aHill(x, z));
const JTREES = (() => {
  seed = 5151;
  const arr = [];
  const add = (type, x, z, h) => {
    const cr = type === 0 ? h * R(0.27, 0.33) : type === 1 ? h * R(0.15, 0.19) : type === 2 ? 0.24 * h / 0.75 : type === 4 ? h * R(0.42, 0.5) : h * R(0.9, 1.3);
    const t = makeTree(type, x, z, h, cr);
    if (t.fronds) t.fronds.forEach((f) => (f.L *= h / 0.72));
    t.by = r4aGround(x, z) - 0.02;
    const d = Math.hypot(x, z - 3);
    t.jw = t.w * clamp(Math.pow(5 / d, 1.4), 0.16, 2.2) * (type === 3 ? 1.4 : 1);
    arr.push(t);
  };
  // 手前の列：浜と森のさかいめ。真ん中は空けて、森の奥が見えるように
  add(1, -3.1, 0.15, 2.7); add(2, -1.75, 0.45, 1.85); add(0, 1.55, 0.2, 2.05); add(4, 3.05, -0.1, 1.5); add(2, 4.2, 0.4, 1.6);
  add(0, 0.75, -0.55, 2.2); add(2, -0.7, 0.05, 1.7); // 縦長の画面でも、真ん中近くに大きな木が来るように
  [[-2.4, 0.3], [-1.2, 0.2], [0.3, 0.25], [2.3, 0.3], [-4, 0.2], [3.6, 0.35]].forEach((b) => add(3, b[0] + R(-0.2, 0.2), b[1], R(0.2, 0.3)));
  // 中ほどの列
  [[-4.6, -1.6, 0], [-2.7, -2.1, 1], [-1.1, -1.7, 0], [0.4, -2.5, 1], [1.9, -1.9, 0], [3.5, -2.3, 1], [5.2, -1.8, 4], [-0.2, -1.2, 3], [2.8, -1.1, 3]]
    .forEach((q) => add(q[2], q[0] + R(-0.25, 0.25), q[1] + R(-0.2, 0.2), q[2] === 3 ? R(0.3, 0.45) : R(1.55, 2.3)));
  // 奥の列：高く、詰まって並ぶ
  for (let i = 0; i < 11; i++) { const x = -8 + i * 1.6 + R(-0.4, 0.4), z = R(-3.6, -5.2); add(rnd() < 0.45 ? 1 : rnd() < 0.85 ? 0 : 4, x, z, R(1.9, 2.9)); }
  // いちばん奥：丘の上の、かすんだ木の並び
  for (let i = 0; i < 12; i++) { const x = -12 + i * 2.1 + R(-0.5, 0.5), z = R(-6.5, -10); add(rnd() < 0.5 ? 1 : 0, x, z, R(2.2, 3.6)); }
  let acc = 0; arr.forEach((t) => (t.cum = acc += t.jw)); arr.total = acc;
  return arr;
})();
function pickJTree() { const u = rnd() * JTREES.total; for (const t of JTREES) if (u <= t.cum) return t; return JTREES[0]; }
const treeShade = (x, z) => { let k = 1; for (const t of treeSet) { const d = Math.hypot(x - t.x, z - t.z); if (d < t.cr * 1.25) k = Math.min(k, 0.55 + 0.45 * d / (t.cr * 1.25)); } return k; };

const SUN_W = [-9, 8, -27];
const JT = [[0, 0], [1.9, -1.2], [-1.9, -1.2], [0.9, -2.8], [-0.9, -2.8], [2.8, -3.6], [-2.8, -3.6], [0, -4.6]];
function sceneLand(sx, sz, jungle, sakura) {
  treeSet = sakura ? makeSakura() : TREES;
  seed = 777;
  const s = mk();
  const ts = jungle ? 1.5 : small ? 0.74 : 0.6;
  const nW = (N * (jungle ? 0.08 : 0.045)) | 0, nG = (N * (jungle ? 0.14 : 0.17)) | 0, nSoil = (N * (jungle ? 0.05 : 0.1)) | 0, nC = (N * 0.05) | 0, nE = (N * 0.035) | 0, nDust = (N * (jungle ? 0.03 : 0.012)) | 0;
  // 地上の森：遠い空と太陽（いちばん奥なので最初に描く）
  if (jungle) for (let i = 0; i < nW; i++) {
    const q = rnd();
    if (q < 0.22) { const d = unitDir(), r = 4.5 * Math.pow(rnd(), 0.6); put(s, SUN_W[0] + d[0] * r, SUN_W[1] + d[1] * r, SUN_W[2] + d[2] * r * 0.2, 14, 3.2, 1, 0.98, 0.9, 0.64); }
    else if (q < 0.4) { const a = R(0, TAU), r = 3.2 + Math.abs(gauss()) * 7; put(s, SUN_W[0] + Math.cos(a) * r, SUN_W[1] + Math.sin(a) * r, SUN_W[2] + 0.5, 14, 6, 1, 0.92, 0.75, 0.12); }
    else {
      const x = R(-34, 34), y = R(-2, 20), dsun = Math.hypot(x - SUN_W[0], y - SUN_W[1]);
      let c = mix3([0.78, 0.9, 1], [0.36, 0.62, 0.95], clamp((y + 1) / 18, 0, 1));
      c = mix3([1, 0.94, 0.8], c, clamp(dsun / 14, 0, 1));
      put(s, x, y, R(-36, -28), 14, 7, c[0], c[1], c[2], 0.2);
    }
  }
  // 土：立方体の側面と底は地層の断面（腐葉土・ローム・粘土・砂利・岩）。地上の森では遠くの丘
  seed = 1002;
  for (let i = 0; i < nSoil; i++) {
    if (jungle) {
      const x = R(-28, 28), z = R(-30, -4.5), dz = -z;
      const yy = -0.55 - 0.0028 * x * x - 0.0015 * dz * dz * 0.25 + 0.35 * Math.max(0, Math.sin(x * 0.35 + z * 0.2)) * clamp((dz - 8) / 10, 0, 1);
      const cc = mix3(mix3([0.2, 0.4, 0.2], [0.33, 0.52, 0.28], rnd()), [0.72, 0.84, 0.92], clamp((dz - 5) / 26, 0, 1) * 0.85);
      put(s, x, yy, z, 10, 5, cc[0], cc[1], cc[2], 0.6); continue;
    }
    const side = rnd() < 0.14 ? 4 : (rnd() * 4) | 0, v = R(-0.975, 0.975);
    let px, pz, py;
    if (side === 4) { px = R(-0.975, 0.975); pz = R(-0.975, 0.975); py = -0.985; }
    else { px = side < 2 ? (side ? 0.975 : -0.975) : v; pz = side < 2 ? v : side === 2 ? 0.975 : -0.975; py = R(-0.985, groundY(px, pz)); }
    const top = groundY(px, pz), dd = top - py, wv = 0.02 * Math.sin(px * 9 + pz * 7) + 0.015 * Math.sin((px - pz) * 17);
    let c;
    if (dd < 0.05 + wv * 0.5) c = mix3([0.14, 0.09, 0.05], [0.22, 0.14, 0.08], rnd());
    else if (dd < 0.2 + wv) c = mix3([0.32, 0.2, 0.11], [0.42, 0.27, 0.15], rnd());
    else if (dd < 0.34 + wv) c = mix3([0.55, 0.34, 0.18], [0.66, 0.43, 0.24], rnd());
    else c = mix3([0.4, 0.35, 0.3], [0.52, 0.46, 0.38], rnd());
    if (rnd() < 0.07) c = c.map((x) => x * R(0.55, 1.5)); // 小石
    if (dd < 0.12 && rnd() < 0.05) c = [0.5, 0.36, 0.22]; // 根
    const sh = side === 4 ? 0.55 : side === 0 || side === 3 ? 0.72 : 0.92; // 面の向きで明るさを変える（光は右奥から）
    put(s, px, py, pz, 10, 1.1, c[0] * sh, c[1] * sh, c[2] * sh, 0.95);
  }
  // 地面：草の濃淡、木の下の影、水辺の湿った土、草の穂、落ち葉と小さな花
  const gs = jungle ? 2.4 : 0.75;
  seed = 1001;
  for (let i = 0; i < nG; i++) {
    const ux = jungle ? R(-2.4, 2.4) : R(-0.975, 0.975), uz = R(-0.975, 0.975), q = rnd(); // 地上の森では地面を左右に広げる
    const pn = 0.5 + 0.5 * Math.sin(ux * 5.1 + Math.sin(uz * 3.7) * 1.3) * Math.cos(uz * 4.3 - ux * 1.7);
    let c = mix3([0.15, 0.3, 0.1], [0.38, 0.54, 0.18], clamp(pn * 0.7 + rnd() * 0.3, 0, 1)), y = groundY(ux, uz) + gauss() * 0.004, sz = gs;
    if (sakura && q < 0.3) { c = mix3([0.96, 0.66, 0.77], [1, 0.9, 0.94], rnd()); y += 0.004; } // 散った花びらのじゅうたん
    else if (q < 0.012) c = FLOWER[(rnd() * FLOWER.length) | 0];
    else if (q < 0.06) c = mix3([0.5, 0.36, 0.16], [0.66, 0.5, 0.22], rnd());
    else if (q < 0.4 && !jungle) { const k = rnd(); y += k * k * 0.03; c = c.map((v, j) => v * (1 + k * 0.45) + (j === 1 ? k * 0.04 : 0)); }
    if (!jungle) { const nw = nearWater(ux, uz); if (nw < 0.035) c = mix3([0.36, 0.3, 0.2], [0.55, 0.5, 0.4], rnd()); c = c.map((v) => v * treeShade(ux, uz)); }
    // 地上の森：手前は砂浜（海から上がると、砂浜の向こうに森がある）。まぶしくならないよう落ち着いた砂の色に
    if (jungle && uz * sz > 0.9) { const k = clamp((uz * sz - 0.9) / 2.6, 0, 1); c = mix3(mix3([0.8, 0.72, 0.55], [0.9, 0.83, 0.66], rnd()), [0.55, 0.5, 0.4], k * k * 0.8); sz = gs * 0.55; }
    put(s, ux * sx, y, uz * sz, 10, sz, c[0], c[1], c[2], jungle ? (uz * sz > 0.9 ? 0.4 : 0.55) : 0.95);
  }
  if (jungle) {
    // 波打ちぎわと、手前の海（ゆっくり寄せては返す）
    for (let i = 0, m = (N * 0.04) | 0; i < m; i++) {
      const x = R(-6, 6), z = R(3.4, 10), foam = z < 3.9 + 0.25 * Math.sin(x * 1.3) ? 1 : 0;
      const c = foam ? [0.94, 0.97, 1] : mix3([0.16, 0.46, 0.6], [0.5, 0.78, 0.86], Math.pow(rnd(), 2));
      put(s, x, -0.62 + gauss() * 0.01, z, 12, foam ? 1.8 : 2.4, c[0], c[1], c[2], foam ? 0.55 : 0.4);
    }
  } else {
    // 小川と池、川辺の石、池の浮き葉（星空では隠すので、川は大きさ 1.25・石は 1.15 で見分ける）
    seed = 1006;
    for (let i = 0, m = (N * 0.035) | 0; i < m; i++) {
      const x = R(-0.97, 0.97), w = 0.055 + 0.025 * Math.sin(x * 3), z = clamp(riverZ(x) + (rnd() * 2 - 1) * w, -0.97, 0.97);
      const edge = Math.abs(z - riverZ(x)) / w, c = mix3([0.3, 0.56, 0.8], [0.7, 0.86, 0.95], Math.pow(rnd(), 3) * (1 - edge * 0.5));
      put(s, x, groundY(x, z) + 0.004, z, 10, 1.25, c[0], c[1], c[2], 0.9);
    }
    for (let i = 0, m = (N * 0.012) | 0; i < m; i++) {
      const a = R(0, TAU), r = 0.17 * Math.sqrt(rnd()), x = 0.5 + Math.cos(a) * r * 1.3, z = -0.48 + Math.sin(a) * r;
      const c = mix3([0.24, 0.48, 0.72], [0.78, 0.9, 0.97], Math.pow(rnd(), 4));
      put(s, x, groundY(x, z) + 0.003, z, 10, 1.25, c[0], c[1], c[2], 0.9);
    }
    const pads = Array.from({ length: 9 }, () => { const a = R(0, TAU), r = 0.13 * Math.sqrt(rnd()); return [0.5 + Math.cos(a) * r * 1.3, -0.48 + Math.sin(a) * r, R(0.014, 0.024)]; });
    for (let i = 0, m = (N * 0.003) | 0; i < m; i++) { const pd = pads[i % 9], a = R(0, TAU), r = pd[2] * Math.sqrt(rnd()); const pink = i % 9 === 2 && r < pd[2] * 0.4; put(s, pd[0] + Math.cos(a) * r, groundY(pd[0], pd[1]) + 0.006, pd[1] + Math.sin(a) * r, 10, 1.25, pink ? 1 : 0.24, pink ? 0.66 : 0.5, pink ? 0.78 : 0.2, 0.95); }
    for (let i = 0, m = (N * 0.008) | 0; i < m; i++) {
      const x = R(-0.95, 0.95), side = rnd() < 0.5 ? -1 : 1, z = riverZ(x) + side * (0.08 + 0.02 * rnd()), d = unitDir(), rr = 0.012 * rnd();
      const g = (0.5 + 0.25 * rnd()) * (0.6 + 0.4 * Math.max(0, d[1])); put(s, x + d[0] * rr, groundY(x, z) + Math.abs(d[1]) * rr, z + d[2] * rr, 10, 1.15, g, g * 0.97, g * 0.9, 0.95);
    }
  }
  // 木々：手前に描くものほど後に（重なりは奥行きの判定で正しく隠れる）
  seed = 1003;
  const nT = N - s.i - nC - (jungle ? 0 : nW) - nDust - nE;
  for (let i = 0; i < nT; i++) {
    if (jungle) { // 地上の森は、地上用の木（幹を少し多めに）
      const t = pickJTree(), share = t.type === 2 ? 0.22 : t.type === 3 ? 0.03 : t.type === 1 ? 0.09 : 0.2;
      const q = rnd() < share && t.segs.length ? barkPoint(t) : leafPoint(t);
      put(s, t.x + q[0], t.by + q[1], t.z + q[2], 3, ts, q[3] * 0.86 + 0.045, q[4] * 0.86 + 0.06, q[5] * 0.86 + 0.07, q[6]); continue; // 影にも空の光が少し回る（近くの葉が黒い点に見えないように）
    }
    const t = pickTree(); let bx = t.x * sx, bz = t.z * sz; const by = groundY(t.x, t.z);
    if (jungle) { const o = JT[(rnd() * JT.length) | 0]; bx += o[0]; bz += o[1]; if (bz > 0.6) { i--; continue; } } // 地上の森：同じ木を奥と左右にも並べる。砂浜には置かない
    const trunkShare = t.type === 2 ? 0.2 : t.type === 3 ? 0.03 : t.type === 1 ? 0.07 : 0.15;
    const q = rnd() < trunkShare && t.segs.length ? barkPoint(t) : leafPoint(t);
    let x = bx + q[0], y = by + q[1], z = bz + q[2];
    if (!jungle) { x = clamp(x, -0.965, 0.965); z = clamp(z, -0.965, 0.965); y = Math.min(y, 0.965); }
    put(s, x, y, z, 3, ts, q[3], q[4], q[5], jungle ? q[6] * 0.85 : q[6]);
  }
  seed = 1004;
  const clouds = Array.from({ length: 7 }, () => [R(-0.7, 0.7), R(0.55, 0.84), R(-0.6, 0.6), Array.from({ length: 10 }, () => [gauss() * 0.13, gauss() * 0.04, gauss() * 0.08, R(0.04, 0.085)])]);
  for (let i = 0; i < nC; i++) {
    const c = clouds[i % 7], b = c[3][(rnd() * 10) | 0];
    const x = c[0] + b[0] + gauss() * b[3], y = c[1] + b[1] + Math.abs(gauss()) * b[3] * 0.7, z = c[2] + b[2] + gauss() * b[3];
    const sh = 0.78 + 0.22 * clamp((y - c[1]) / 0.08, 0, 1);
    if (jungle) put(s, x * 9, 1.4 + (y - 0.5) * 4, -11 + z * 5, 0, 9.5, 0.97 * sh, 0.98 * sh, 1, 0.22);
    else put(s, x, y, z, 4, 1.7, 0.97 * sh, 0.98 * sh, 1, 0.42);
  }
  // 立方体の中の空の壁（見ている人の側は薄く）。重なりの判定を乱さないよう、木々の後に描く
  if (!jungle) for (let i = 0; i < nW; i++) {
    let ax = (rnd() * 3) | 0, sg = rnd() < 0.5 ? -1 : 1; if (ax === 1) sg = 1;
    const p = [R(-1, 1), R(-0.45, 1), R(-1, 1)]; p[ax] = sg * 0.985;
    put(s, p[0], p[1], p[2], 9, 1.5, 1, 1, 1, 0.34);
  }
  seed = 1005;
  for (let i = 0; i < nDust; i++) put(s, R(-0.95, 0.95) * sx, R(-0.5, 0.9), (jungle ? R(-0.95, 0) : R(-0.95, 0.95)) * sz, 0, 0.8, 1, 0.95, 0.8, jungle ? 0.12 : 0.09); // 地上の森では、カメラの近くに光の粒を置かない
  while (s.i < N) {
    const e = EDGES[s.i % 12], A = CORNERS[e[0]], B = CORNERS[e[1]], u = rnd();
    if (jungle) {
      const k = rnd(), j = 0.05 + 0.5 * k;
      const ra2 = ((s.i % 22) / 22) * TAU + 0.07 * Math.sin(s.i);
      put(s, SUN_W[0] + Math.cos(ra2) * (2.6 + k * 16) + gauss() * j, SUN_W[1] + Math.sin(ra2) * (2.6 + k * 16) + gauss() * j, SUN_W[2] + 0.3, 14, 2.5, 1, 0.95, 0.84, 0.12 * Math.pow(1 - k, 1.5));
    } else put(s, lerp(A[0], B[0], u) + gauss() * 0.0025, lerp(A[1], B[1], u) + gauss() * 0.0025, lerp(A[2], B[2], u) + gauss() * 0.0025, 8, 1, 0.98, 1, 1, 0.9);
  }
  return s;
}

/* ---------- 形を作って、GPU に渡す ---------- */
seed = 11;
const RAW = { scatter: sceneScatter(), water: sceneWater(), whale: sceneWhale() };
RAW.dissolve = sceneDissolve(RAW.whale);
RAW.sea = sceneSea();
RAW.jungle = sceneLand(2.6, 4.5, true);
RAW.cube = sceneLand(1, 1, false);
// 星空の物語で、立方体がほどけて散る先（星の粒の宇宙）と、太陽の光の粒（そこから立方体ができ直す）
RAW.space = (() => { seed = 515; const s = mk(); const TOX = [[0.83, 1, 0.47], [0.95, 0.42, 0.68], [0.49, 0.89, 0.85]];
  while (s.i < N) { const d = unitDir(), r = 2 + Math.pow(rnd(), 0.6) * 12, q = rnd(); const c = q < 0.12 ? TOX[(rnd() * 3) | 0] : mix3([0.75, 0.84, 1], [1, 0.92, 0.8], rnd()); put(s, d[0] * r, d[1] * r * 0.8, d[2] * r, 11, 1 + 1.4 * Math.pow(rnd(), 6), c[0], c[1], c[2], 0.3 + 0.5 * Math.pow(rnd(), 3)); }
  return s; })();
RAW.sunball = (() => { seed = 616; const s = mk();
  while (s.i < N) { const d = unitDir(), r = Math.pow(rnd(), 0.5); const c = mix3([1, 0.97, 0.86], [1, 0.78, 0.42], r); put(s, d[0] * r, d[1] * r, d[2] * r, 11, 1, c[0], c[1], c[2], 0.35); }
  return s; })();
const BUF = {};
for (const k in RAW) {
  const b = { pos: gl.createBuffer(), col: gl.createBuffer() };
  gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferData(gl.ARRAY_BUFFER, RAW[k].pos, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, b.col); gl.bufferData(gl.ARRAY_BUFFER, RAW[k].col, gl.STATIC_DRAW);
  BUF[k] = b;
}
for (const k in RAW) delete RAW[k];
// 桜の立方体は、はじめて選ばれたときに作る（ふだんは出さないので、読み込みを重くしない）
function ensureSakura() {
  if (BUF.sakura) return;
  const keep = seed, r = sceneLand(1, 1, false, true), b = { pos: gl.createBuffer(), col: gl.createBuffer() };
  treeSet = TREES; seed = keep;
  gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferData(gl.ARRAY_BUFFER, r.pos, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, b.col); gl.bufferData(gl.ARRAY_BUFFER, r.col, gl.STATIC_DRAW);
  BUF.sakura = b;
}
// 舞う花びら：一枚一枚を、細かな粒の集まりで作る。aE＝その花びらだけの乱数、aL＝花びらの中の粒（位置・明るさ・種類）
// 種類：0 背景の花びら／1 背景の花／2 立方体の中の花びら／3 背景に漂う細かな粒
const PETN = (() => {
  seed = 7171; const E = [], Lc = [];
  const petal = () => { const u = Math.pow(rnd(), 0.8), v = R(-1, 1), w = 0.36 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.82)), 0.8), notch = 0.17 * Math.max(0, 1 - Math.abs(v) * 2.6) * u * u; return [v * w, u - notch, 0.22 + 0.7 * u + 0.08 * rnd()]; };
  const add = (cnt, per, kind, f) => { for (let i = 0; i < cnt; i++) { const e = [rnd(), rnd(), rnd(), rnd()]; for (let j = 0; j < per; j++) { const q = f(j); E.push(...e); Lc.push(q[0], q[1], q[2], kind); } } };
  add(small ? 110 : 170, small ? 240 : 330, 0, () => { const q = petal(); return [q[0], q[1] - 0.5, q[2]]; });
  add(small ? 14 : 24, small ? 900 : 1200, 1, (j) => { if (j < 90) { const a = R(0, TAU), r = 0.16 * rnd(); return [Math.cos(a) * r, Math.sin(a) * r, -0.5 - rnd() * 0.4]; } const q = petal(), a = (j % 5) / 5 * TAU, x = q[0] * 1.02, y = 0.09 + q[1] * 0.74; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), q[2]]; });
  add(small ? 300 : 520, 26, 2, () => { const q = petal(); return [q[0], q[1] - 0.5, q[2]]; });
  add(small ? 900 : 1800, 1, 3, () => [0, 0, rnd()]);
  const n = E.length / 4, eb = gl.createBuffer(), lb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, eb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(E), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Lc), gl.STATIC_DRAW);
  return { n, eb, lb };
})();
seed = 31337;
const rndArr = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) rndArr[i] = rnd();
const rndBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rndBuf); gl.bufferData(gl.ARRAY_BUFFER, rndArr, gl.STATIC_DRAW);

// 魚：小さな光の魚の群れ
const FISHN = small ? 380 : 620, FISHP = 14;
const fishLoc = new Float32Array(FISHN * FISHP * 4), fishF = new Float32Array(FISHN * FISHP * 4);
// 1匹の形（細長い紡錘形の体と、小さな尾びれ。w：0＝体、2＝背中の光る筋、1＝目の小さな光）
const FISH_SHAPE = (() => {
  const pts = [];
  for (let j = 0; j < 9; j++) { const x = -0.5 + j * 0.13, pr = Math.pow(Math.max(0, 1 - ((x - 0.05) / 0.6) ** 2), 0.8); pts.push([x, 0.012 * pr, 0, j === 3 || j === 5 ? 2 : 0]); }
  pts.push([0.5, 0.04, 0.02, 1]);
  pts.push([-0.62, 0.09, 0, 0], [-0.62, -0.09, 0, 0], [-0.56, 0.05, 0, 0], [-0.56, -0.05, 0, 0]);
  return pts;
})();
for (let f = 0; f < FISHN; f++) {
  const ph = R(0, TAU), dir = rnd() < 0.5 ? -1 : 1, sz = rnd();
  for (let j = 0; j < FISHP; j++) {
    const o = (f * FISHP + j) * 4, q = FISH_SHAPE[j];
    fishLoc.set([q[0], q[1] + gauss() * 0.004, q[2] + gauss() * 0.004, q[3]], o); fishF.set([f, ph, dir, sz], o);
  }
}
const fishLocBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fishLocBuf); gl.bufferData(gl.ARRAY_BUFFER, fishLoc, gl.STATIC_DRAW);
const fishFBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fishFBuf); gl.bufferData(gl.ARRAY_BUFFER, fishF, gl.STATIC_DRAW);
const FISH_BACK = new Float32Array(['#8fb4cf', '#a9c6d8', '#86b9c4', '#9fb7dc', '#7fa9c9', '#b4c9d6', '#93bfd0', '#a3b4d8'].flatMap(hex));
const FISH_BELLY = new Float32Array(['#eef5fa', '#f4f1e6', '#e8f6f6', '#eef0fb', '#e6f1f8', '#f6f3ee', '#eaf6f8', '#eeeefa'].flatMap(hex));
const BABYN = small ? 220 : 360, BABYP = FISHP;
const babyLoc = new Float32Array(BABYN * BABYP * 4), babyF = new Float32Array(BABYN * BABYP * 4);
for (let f = 0; f < BABYN; f++) {
  const ph = R(0, TAU), sz = rnd();
  for (let j = 0; j < BABYP; j++) {
    const o = (f * BABYP + j) * 4, q = FISH_SHAPE[j];
    babyLoc.set([q[0], q[1] + gauss() * 0.004, q[2] + gauss() * 0.004, q[3]], o); babyF.set([f, ph, 1, sz], o);
  }
}
const babyLocBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, babyLocBuf); gl.bufferData(gl.ARRAY_BUFFER, babyLoc, gl.STATIC_DRAW);
const babyFBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, babyFBuf); gl.bufferData(gl.ARRAY_BUFFER, babyF, gl.STATIC_DRAW);

// 天気の粒
const WXC = [9000, 6200, 1200, 5000, 6500, 600];
const WXN = WXC.reduce((a, b) => a + b);
const wxP = new Float32Array(WXN * 4), wxR = new Float32Array(WXN * 4);
{ let i = 0; WXC.forEach((cnt, ty) => { for (let j = 0; j < cnt; j++, i++) { const x = R(-0.97, 0.97); const ex = rnd() < 0.5 ? -0.97 : 0.97; wxP.set([ty === 5 ? ex : x, ty === 4 ? R(0.25, 0.95) : 0, ty === 5 ? clamp(riverZ(ex), -0.95, 0.95) + (rnd() - 0.5) * 0.06 : R(-0.97, 0.97), ty], i * 4); wxR.set([rnd(), rnd(), rnd(), rnd()], i * 4); } }); }
const wxPBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wxPBuf); gl.bufferData(gl.ARRAY_BUFFER, wxP, gl.STATIC_DRAW);
const wxRBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wxRBuf); gl.bufferData(gl.ARRAY_BUFFER, wxR, gl.STATIC_DRAW);

const quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

function attr(P, name, buf, size) { const loc = P.a[name]; if (loc === undefined || loc < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); }
function resetAttrs() { const n = gl.getParameter(gl.MAX_VERTEX_ATTRIBS); for (let i = 0; i < n; i++) gl.disableVertexAttribArray(i); }

/* ---------- 画面の大きさと、仕上げ用の画 ---------- */
let W = 0, H = 0, DPR = 1, fbo = null, fboTex = null, fboDepth = null, hasDepth = false;
let contextFailed=false;
let qualityMode='auto', adaptiveScale=1;
function resize() {
  W = Math.max(1,innerWidth); H = Math.max(1,innerHeight);
  const limit=qualityMode==='high'?2:qualityMode==='eco'?1:small?1.25:COARSE?1.5:1.6;
  const budget=qualityMode==='high'?3500000:qualityMode==='eco'?750000:1800000;
  DPR=Math.min(devicePixelRatio||1,limit,Math.sqrt(budget/(W*H)))*adaptiveScale;
  DPR=Math.min(DPR,gl.getParameter(gl.MAX_TEXTURE_SIZE)/Math.max(W,H),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)/Math.max(W,H));
  cv.width = Math.max(1,Math.floor(W * DPR)); cv.height = Math.max(1,Math.floor(H * DPR));
  if (fboTex) gl.deleteTexture(fboTex);
  if (fbo) gl.deleteFramebuffer(fbo);
  fboTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, fboTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
  // 奥行きの判定：手前の木が奥の木を正しく隠すように。使えない端末では使わずに描く
  if (fboDepth) gl.deleteRenderbuffer(fboDepth);
  fboDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, fboDepth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, cv.width, cv.height);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fboDepth);
  hasDepth = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  if (!hasDepth) { gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null); gl.deleteRenderbuffer(fboDepth); fboDepth = null; }
  const complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  { // 鯨の構図：泳ぐ鯨を大写しにする。縦長の画面ほど斜め上へ泳がせ、体の太さが画面の短い向きの約4分の3になる大きさに。
    // WAX：画面の中に見える、体の軸の向きの長さの半分（鯨の単位）。これを使って、顔から尾びれまで順に画面を通す
    const asp = W / H, vw = 3.04 * Math.max(asp, 1.3), vh = vw / asp, fr = freeRect();
    const hw = vw / 2, hh = (vh / 2) * (fr.b - fr.t) / H;
    WTILT = clamp((1.25 - asp) / 0.8, 0, 1) * 1.12;
    const c = Math.cos(WTILT), sn = Math.sin(WTILT);
    const across = Math.min(hw / Math.max(sn, 1e-3), hh / Math.max(c, 1e-3));
    const lim = WTILT > 0.2 ? 0.85 * 2 * hw * sn : Infinity; // 斜めのときは、体の横幅が画面の幅の85%をこえないように
    WFIT = Math.min(0.76 * across * 2, lim) / 0.94;
    WAX = Math.min(hw / Math.max(c, 1e-3), hh / Math.max(sn, 1e-3)) / WFIT;
    SF.whale = 0.9 * clamp(Math.pow(WFIT, 0.33), 1, 1.6); // 大写しでも体の面が粒でうまるように
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if(!complete){noGL(L('映像用の描画領域を確保できませんでした。静かな水の景色を表示しています。', 'Could not prepare the drawing area for the animation. A still water scene is shown.'));contextFailed=true;}
  dirty = true;
}
let dirty = true;
let resizeTimer; window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(!contextFailed)resize();},120);});

/* ---------- 天気 ---------- */
const WX = {
  clear: { name: L('晴れ', 'Clear'), top: '#4a97e0', bot: '#cfe8fb', cloud: 0.4, dark: 0, rain: 0, snow: 0, wind: 0.15, flood: 0, light: 1, stars: 0, bolt: 0, leaves: 0, slant: 0.15,
    text: L('晴れわたる青空に、白い雲がゆっくり流れています。森は日の光を受けて明るく、木々は呼吸に合わせて小さく揺れています。やわらかな光は立方体の外にも広がっています。', 'White clouds drift slowly across a clear blue sky. The forest is bright in the sunlight, and the trees sway gently with each breath. The soft light also spreads outside the cube.') },
  rain: { name: L('雨', 'Rain'), top: '#7a8ea2', bot: '#c2ccd6', cloud: 0.85, dark: 0.35, rain: 0.5, snow: 0, wind: 0.25, flood: 0, light: 0.8, stars: 0, bolt: 0, leaves: 0, slant: 0.2,
    text: L('灰色の雲が広がり、細い雨が森と、画面全体にうすく降っています。立方体の端からは、川の水が細く流れ落ちています。光はやわらかく、葉がしっとりと揺れています。', 'Grey clouds spread and a fine rain falls on the forest, and faintly across the whole screen. A thin stream of river water pours from the edges of the cube. The light is soft and the leaves sway, wet.') },
  heavy: { name: L('大雨・洪水', 'Heavy rain / flooding'), top: '#4a5562', bot: '#87939e', cloud: 1, dark: 0.65, rain: 1, snow: 0, wind: 0.45, flood: 1, light: 0.6, stars: 0, bolt: 0.35, leaves: 0.2, slant: 0.28,
    text: L('厚い雲から激しい雨が降り、木々が揺れ、森の足もとに水があふれて、立方体の端から流れ落ち続けています。遠くの雲の中が、ときどき鈍く光ります。', 'Heavy rain falls from thick clouds, the trees sway, and water overflows at the foot of the forest and keeps pouring from the edges of the cube. Now and then the clouds glow dimly in the distance.') },
  storm: { name: L('嵐・ハリケーン', 'Storm / hurricane'), top: '#3a4552', bot: '#74818d', cloud: 1, dark: 0.75, rain: 0.85, snow: 0, wind: 1, flood: 0.3, light: 0.52, stars: 0, bolt: 0.6, leaves: 1, slant: 0.95,
    text: L('強い風が吹き、厚い雲が立方体からはみ出して速く流れ、雨が斜めに降っています。木々は立方体の外まで大きくしなり、ときどき竜巻が通り過ぎます。「雷の光」があるときは、十秒ほどおきに、画面全体が一瞬ピカッと光り、立方体の横の空に閃光が一本、上から下へ落ちます。閃光は太陽と同じ、金色のにじみをまとった白い光で、少し残ってから静かに消えます。立方体の端からは、水が流れ落ち続けています。', 'A strong wind blows, thick clouds spill out of the cube and race by, and the rain falls at a slant. The trees bend far beyond the cube, and now and then a tornado passes. With Lightning on, about every ten seconds the whole screen flashes for an instant and a single bolt falls from top to bottom in the sky beside the cube. Like the sun, it is a white light wrapped in a golden glow, and it lingers a moment before fading quietly. Water keeps pouring from the edges of the cube.') },
  snow: { name: L('雪', 'Snow'), top: '#688fba', bot: '#dce9f4', cloud: 0.52, dark: 0.12, rain: 0, snow: 1, wind: 0.2, flood: 0, light: 0.85, stars: 0, bolt: 0, leaves: 0, slant: 0.1,
    text: L('熱帯の森に、ふしぎな雪が静かに降っています。雪は立方体の中に下から積もり、やがて上まで白く埋めます。立方体の輪郭が薄れると、上から粒がほどけて雪になって散り、画面の下から雪が積もって、ゆっくり真っ白になります。立方体の角に太陽が現れ、その光の粒から昼の立方体ができ直して、雪はやみます。雪を選んだときは、晴れるとすぐ、また雪が降りはじめてくり返します（自動のときは、しばらくすると日が暮れて星空になります）。', 'A strange snow falls quietly on the tropical forest. It piles up inside the cube from the bottom until the cube is white to the top. As the outline fades, particles come loose from the top and scatter as snow, and snow piles up from the bottom of the screen until everything slowly turns white. The sun appears at a corner of the cube, the daytime cube forms again from its particles of light, and the snow stops. If you chose snow, it starts snowing again soon after the sky clears, over and over (in automatic mode, the sun sets after a while and the stars come out).') },
  night: { name: L('星空', 'Starry night'), top: '#060d28', bot: '#354477', cloud: 0.10, dark: 0.1, rain: 0, snow: 0, wind: 0.1, flood: 0, light: 0.62, stars: 1, bolt: 0, leaves: 0, slant: 0.1,
    text: L('日が暮れると、立方体の中の森は消えて星だけになり、画面いっぱいに星が散ります。やがて、どこにもない星座が浮かび、流れ星が降りしきって渦を巻き、立方体はほどけて消えます。星座の漂う空間を奥へ奥へと進むうちに、星の粒が舞って画面がゆっくり明るくなり、立方体の角があった所に太陽が現れます。太陽の光の粒が集まって、昼の立方体ができ直します。星空を選んだときは、晴れるとすぐ、また日が暮れて星空に戻り、くり返します。', 'Night falls: the forest in the cube disappears, leaving only stars, and stars fill the screen. Then constellations that exist nowhere appear, shooting stars pour down in a swirl, and the cube comes apart. Travelling deeper through a space of drifting constellations, the stars swirl like dust and the screen slowly brightens until the sun appears where a corner of the cube was. Its particles of light gather and the daytime cube forms again. If you chose the starry night, night falls again soon after the sky clears, over and over.') },
  // 自動の移り変わりには入らない。「景色を選ぶ」で選んだときだけ
  sakura: { name: L('桜', 'Cherry blossoms'), top: '#9cc4ea', bot: '#fdeaf1', cloud: 0.22, dark: 0, rain: 0, snow: 0, wind: 0.24, flood: 0, light: 1, stars: 0, bolt: 0, leaves: 0, slant: 0.1,
    text: L('森の木々が、粒のひとつひとつを組み替えるようにして、満開の桜になります。立方体の中では、細かな光の粒でできた花びらが、枝からひらひらと散って、小川と地面をうすい桜色に染めていきます。立方体の外の白い空間も、ほのかな桜色になり、大小の花びらと、ときどき花が、向きも速さもばらばらに、いつまでも舞い続けます。ほかの景色を選ぶと、花の粒はまた、もとの森へ戻ります。', 'The trees of the forest rearrange themselves, particle by particle, into cherry trees in full bloom. Inside the cube, petals made of fine grains of light flutter from the branches and tint the stream and the ground a pale pink. The white space outside turns faintly pink too, and petals large and small, with now and then a whole blossom, keep drifting, each at its own angle and pace. Choose another scene and the blossoms return to the forest they came from.') },
};
const NUM_KEYS = ['cloud', 'dark', 'rain', 'snow', 'wind', 'flood', 'light', 'stars', 'bolt', 'leaves', 'slant'];
const toState = (k) => { const w = WX[k]; const o = { top: hex(w.top), bot: hex(w.bot) }; NUM_KEYS.forEach((n) => (o[n] = w[n])); return o; };
let wxKey = 'clear';
const cur = toState('clear');
let target = toState('clear');
const AUTO_LIST = ['clear', 'rain', 'clear', 'snow', 'night'];
let auto = true, autoIdx = 0, autoTimer = 0;
const AUTO_SPAN = 30;
// 星空と雪の物語。どちらも、まぶしさが急に変わらないよう、数秒かけてゆっくり移る
//  星空：きれいな星空 → 架空の星座と流れ星が渦を巻く → 立方体がほどけて、星の奥へ進む → 画面が明るくなり、中央に太陽 → 太陽の光の粒から昼の立方体ができ直す
//  雪　：立方体が雪で白く埋まる → あふれて画面いっぱいに雪が舞い、真っ白に → 太陽が出て、光の粒から立方体ができ直し、また雪から
let ep = null; // { k: 'night' | 'snow', t0 }
const EP_END = { night: 66, snow: 60 };
const ramp = (e, a, b) => clamp((e - a) / (b - a), 0, 1);
// 太陽は画面の中央ではなく、立方体の上の角（晴れのときの太陽の位置）に、白い光の中から自然に出る。
//  雪：少し早く積もりはじめ、立方体の中が下から上まで雪で埋まる（輪郭はそのまま）→ 輪郭が薄れ、上から粒がほどけて雪になって散る
//      → 画面の下から雪が積もって画面を埋め、真っ白に → 角に太陽 → 太陽の光の粒から立方体ができ、雪がとけて、また雪から
function epNow(t) {
  const z = { calm: 0, const: 0, meteor: 0, warp: 0, out: 0, grow: 1, white: 0, warm: 0, sunC: 0, sunCR: 1, reform: 0, level: -2, scatter: 0, pile: 0, over: 0, snowBoost: 1, hidden: false };
  if (!ep || t < T_MAIN) return z;
  const e = t - ep.t0;
  if (ep.k === 'night') {
    z.const = ramp(e, 10, 24) * (1 - ramp(e, 50, 56));
    z.calm = ramp(e, 5, 9) * (1 - ramp(e, 58, 62)); // 星座や流れ星がある間は鼓動を止める
    z.meteor = 14 * easeIO(ramp(e, 16, 32)) * (1 - ramp(e, 46, 52));
    z.out = easeIO(ramp(e, 30, 40));
    z.warp = ramp(e, 35, 44) * (1 - ramp(e, 52, 58));
    z.grow = 1 + 5 * easeIO(ramp(e, 36, 54));
    z.white = 0.88 * easeIO(ramp(e, 44, 53)) * (1 - easeIO(ramp(e, 56, 64)));
    z.warm = 1;
    z.sunC = easeIO(ramp(e, 47, 54)) * (1 - easeIO(ramp(e, 58, 64)));
    z.sunCR = lerp(2.2, 1, easeIO(ramp(e, 54, 62)));
    z.reform = easeIO(ramp(e, 54, 62));
  } else {
    z.level = e < 45 ? lerp(-1.05, 1.05, easeIO(ramp(e, 3, 22))) : -2;
    z.scatter = e < 45 ? easeIO(ramp(e, 24, 36)) : 0;
    z.snowBoost = 1 + 3 * ramp(e, 22, 34) * (1 - ramp(e, 50, 56));
    z.pile = easeIO(ramp(e, 28, 43)) * (1 - easeIO(ramp(e, 51, 58)));
    z.white = easeIO(ramp(e, 41, 45)) * (1 - easeIO(ramp(e, 50, 55)));
    z.warm = ramp(e, 44, 49) * (1 - ramp(e, 55, 59));
    z.sunC = easeIO(ramp(e, 44, 49)) * (1 - easeIO(ramp(e, 55, 59)));
    z.sunCR = lerp(1.8, 1, easeIO(ramp(e, 49, 56)));
    z.hidden = e >= 45;
    z.reform = e >= 45 ? easeIO(ramp(e, 48, 56)) : 0;
  }
  return z;
}
function stepEpisode() {
  if (!ep) return;
  const e = T - ep.t0;
  if (ep.k === 'snow' && e >= 47 && !ep.dayed) { ep.dayed = true; wxKey = 'clear'; target = toState('clear'); updateLabel(); } // 太陽が出たら雪はやめて昼へ
  if (ep.k === 'night' && e >= 54 && !ep.dayed) { ep.dayed = true; wxKey = 'clear'; target = toState('clear'); updateLabel(); } // 白い光の中で、昼へ
  if (e < EP_END[ep.k]) return;
  const k = ep.k;
  ep = null;
  // 自分で選んだ雪・星空は、晴れて立方体ができ直したら、すぐまた雪（星空）に戻ってくり返す。自動の流れは今までどおり
  if (!auto && (k === 'snow' || k === 'night')) { setWeather(k); return; }
  if (k === 'snow') { toNight = 14; return; } // 自動：雪のあとは、昼の立方体を少し見せてから星空へ
  if (auto) { autoTimer = AUTO_SPAN; return; } // 自動：物語が終わったら次の景色へ
  wxKey = 'clear'; target = toState('clear'); updateLabel(); // 星空のあとは、昼の立方体のまま
}
let toNight = -1;
function setWeather(k) { toNight = -1; if (k === 'sakura') ensureSakura(); wxKey = k; target = toState(k); ep = k === 'night' || k === 'snow' ? { k, t0: Math.max(T, T_MAIN) } : null; updateLabel(); }
let sakMix = 0; // 桜への移り変わり（0＝もとの森、1＝桜）
function stepWeather(dt) {
  sakMix = clamp(sakMix + (wxKey === 'sakura' ? dt / 5 : -dt / 4), 0, 1);
  const r = 1 - Math.exp(-dt / 2.2);
  cur.top = mix3(cur.top, target.top, r); cur.bot = mix3(cur.bot, target.bot, r);
  NUM_KEYS.forEach((n) => (cur[n] = lerp(cur[n], target[n], r)));
  if (toNight >= 0) { toNight -= dt; if (toNight < 0) { if (auto) autoIdx = AUTO_LIST.indexOf('night'); setWeather('night'); } return; }
  if (auto && !ep) { autoTimer += dt; if (autoTimer > AUTO_SPAN) { autoTimer = 0; autoIdx = (autoIdx + 1) % AUTO_LIST.length; setWeather(AUTO_LIST[autoIdx]); } }
}
/* 雷：嵐のときは、まぶしい稲妻の光が画面全体を満たす。一回ずつ約0.5秒かけて明るくなり、2〜3秒かけて引く。
 次の光までは7秒以上あける（強い点滅にならない）。動きを減らす設定では、光を弱く。「雷の光」ボタンで止められる */
let boltOn = true, flash = 0, boltTimer = 4, boltAge = 99, boltSeed = 1, boltX = 0.5, boltGrow = 1, boltLine = 0, cloudOff = 0, leafPh = 0;
let rotA = 0; // 星座の渦の角度（なめらかに足していく）
let tor = 0, torT = -1, torWait = 14, torX = 0; // 竜巻（嵐のときだけ、ときどき）
function stepStorm(dt) {
  if (ep && ep.k === 'night') { const e = T - ep.t0; rotA += dt * (0.012 + 0.32 * easeIO(ramp(e, 22, 38)) * (1 - ramp(e, 44, 52))); } else rotA += dt * 0.012;
  if (torT >= 0) { torT += dt; tor = easeIO(ramp(torT, 0, 3)) * (1 - easeIO(ramp(torT, 9, 12))); torX = lerp(-0.6, 0.6, torT / 12); if (torT > 12) { torT = -1; tor = 0; } }
  else if (cur.wind > 0.7) { torWait -= dt; if (torWait <= 0) { torT = 0; torWait = R(16, 28); } }
}
function stepBolt(dt) {
  boltAge += dt;
  // 一瞬だけピカッと光り（0.05秒で明るくなり、0.2秒ほどで引く）、同時に閃光が一本、上から下へ0.2秒で落ちる。閃光は少し残って、ゆっくり消える
  flash = boltAge < 0.05 ? boltAge / 0.05 : boltAge < 3 ? Math.exp(-(boltAge - 0.05) / 0.2) : 0;
  boltGrow = clamp(boltAge / 0.2, 0, 1);
  boltLine = boltAge < 0.3 ? 1 : boltAge < 5 ? Math.exp(-(boltAge - 0.3) / 0.45) : 0;
  if (!boltOn || cur.bolt < 0.08) return;
  boltTimer -= dt;
  if (boltTimer <= 0) {
    boltAge = 0; boltSeed = Math.floor(R(1, 997));
    const tall = H > W; // 縦長の画面では、端で切れないよう少し内側に
    boltX = rnd() < 0.5 ? R(tall ? 0.16 : 0.1, 0.3) : R(0.7, tall ? 0.84 : 0.9); // 立方体に隠れないよう、左右のどちらかの空に落とす
    boltTimer = cur.bolt > 0.45 ? R(9, 12.5) : R(11, 15) / Math.sqrt(cur.bolt); // 回数は控えめに
  }
}

/* ---------- 鼓動の水滴 ---------- */
const drops = new Float32Array(64);
let dropIdx = 0, lastPh = 0, lastBeat = -99, beatN = 0, lubT = -99, dubT = -99, beatS = 1, lubS = 1, dubS = 1; // lubT・dubT：鼓動の一つめ・二つめの時刻。beatS：いまの鼓動の強さ
// 鼓動は呼吸の区切りごとに「ドクン、ドクン」と一組。吸い始め（ふつう）・止め始め（いちばん強い）・吐き始め（やわらかい）。
// [位相, 一つめ(lub)か, 強さ]
const BEATS = [[0.15 / 12, 1, 0.85], [0.85 / 12, 0, 0.85], [4.05 / 12, 1, 1.15], [4.75 / 12, 0, 1.15], [6.15 / 12, 1, 0.7], [6.9 / 12, 0, 0.7]];
// 鼓動の波の強さ：0.2秒ほどかけて立ち上がり、ゆっくり引く（1コマで最大にすると、画面が一瞬暗く見えるため）
const thump = (age) => (age <= 0 ? 0 : 1.75 * (1 - Math.exp(-age * 9)) * Math.exp(-age * 1.9));
function stepDrops(t, strength) {
  const ph = (((t % BP) + BP) % BP) / BP;
  for (const [c, isLub, k0] of BEATS) {
    if ((lastPh < c && ph >= c) || (lastPh > ph && ph >= c && c < 0.2)) {
      const n = isLub ? 5 : 3;
      for (let k = 0; k < n; k++) {
        const o = (dropIdx++ % 16) * 4;
        drops[o] = R(0.06, 0.94); drops[o + 1] = R(0.1, 0.9); drops[o + 2] = t + k * R(0.03, 0.12); drops[o + 3] = strength * k0 * (isLub ? 1 : 0.65) * R(0.45, 1);
      }
      lastBeat = t; beatN++; beatS = k0 * (isLub ? 1 : 0.8); if (isLub) { lubT = t; lubS = beatS; } else { dubT = t; dubS = beatS; }
      // 音楽（museum-bgm.js）が鼓動にあわせて鳴るように知らせる（ページの中だけ。外へは何も送らない）
      try { window.dispatchEvent(new CustomEvent('mu-beat', { detail: { lub: !!isLub } })); } catch (e) { }
    }
  }
  lastPh = ph;
}

/* ---------- 流れ（時間割） ---------- */
const PH = { appear: 3, cubeEnd: 12, whaleEnd: 19, whaleHold: 29, dissolveEnd: 34, whiteEnd: 35.5, seaIn: 38.5, riseEnd: 46, landIn: 49.5, jungleEnd: 56, main: 62 };
const T_MAIN = PH.main;
const BG = {
  dark: { top: hex('#103a4e'), bot: hex('#020910'), sun: 0, land: 0, wall: 0, caus: 0 },
  white: { top: hex('#f3f4f2'), bot: hex('#f3f4f2'), sun: 0, land: 0, wall: 1, caus: 0 },
  sea: { top: hex('#57b9c8'), bot: hex('#07334b'), sun: 0, land: 0, wall: 0, caus: 1 },
  sakura: { top: hex('#f3c3d2'), bot: hex('#f9dbe4'), sun: 0, land: 0, wall: 1, caus: 0 },
  sky: { top: hex('#3f8fdc'), bot: hex('#c4e3f7'), sun: 0, land: 1, wall: 0, caus: 0 }, // 昼の青空
};
const mixBg = (a, b, k) => ({ top: mix3(a.top, b.top, k), bot: mix3(a.bot, b.bot, k), sun: lerp(a.sun, b.sun, k), land: lerp(a.land, b.land, k), wall: lerp(a.wall, b.wall, k), caus: lerp(a.caus, b.caus, k) });
const CAM_MAIN = { eye: [0, 1.1, 40], tgt: [0, 0, 0], fov: 4.35 };
const seaCam = (u) => { u = clamp(u, 0, 1); const y = lerp(-2.6, 2.45, easeIO(u)); return { eye: [0, y, lerp(5.4, 3.8, u)], tgt: [0, y + lerp(0.3, 1.7, ease(u)), lerp(0, -1, u)], fov: 50 }; };
const jungleCam = (u) => { u = clamp(u, 0, 1); const z = lerp(6.4, 1.9, u); return { eye: [0.15 * Math.sin(u * 2), -0.4 + 0.015 * Math.sin(u * 7), z], tgt: [0, lerp(-0.3, 0.3, ease(u)), z - 4], fov: 54 }; }; // 近づくにつれ、少し見上げて木々をとらえる
const lerpCam = (a, b, k) => ({ eye: mix3(a.eye, b.eye, k), tgt: mix3(a.tgt, b.tgt, k), fov: lerp(a.fov, b.fov, k) });

// 上から見下ろす向きに傾ける（以前は下から見上げる向きで、描く順番で上から見えるように見せていた。奥行きの判定を正しくするため）
const waterM = (t, b) => M4.chain(M4.t(0, 0.04 * Math.sin(t * 0.5), 0), M4.rz(0), M4.rx(0.48), M4.ry(0.6 + 0.12 * t), M4.s(0.72));
// 鯨は回らない。ゆっくり泳ぎながら少しずつ大きく膨らみ、画面からはみ出したところで光にはじける
// 鯨は最初から大きく
// はじめは鯨の全身が画面に収まる大きさ（形がよく読める）。数秒泳いでから膨らみはじめ、画面からはみ出してはじける。
// 縦長の画面では、鯨を斜め上へ泳がせて大きく見せる（WFIT・WTILT は画面の形から決める）
let WFIT = 1, WTILT = 0, WAX = 1, turnYaw = 0, holdK = 0;
// 鯨は画面からはみ出す大きさで泳ぎ、見えている所が、顔（目・口・のどの畝）→ 胸びれと胴 → 尾びれへと移っていく。
// そのあと体の真ん中へ戻りながら膨らみ、光にはじける。whalePan は画面の中央に来る体の位置（頭の先が +1.78、尾びれの先が −1.62）
const whalePan = (t) => {
  let x0 = 1.78 - 0.84 * WAX, x1 = -1.62 + 0.84 * WAX;
  if (x1 > x0) x0 = x1 = 0.08;
  if (t < 18) return x0;
  if (t < 26) return lerp(x0, x1, easeIO((t - 18) / 8));
  return lerp(x1, 0.1, easeIO((t - 26) / 3));
};
const whaleS = (t, b) => { const swell = lerp(1, 1.3, ease((t - 26) / 3)); const pop = 1 + 0.4 * easeIO((t - 29) / 2.6); return lerp(0.9, 1, ease((t - 12) / 7)) * WFIT * swell * pop * (1 + 0.025 * b + 0.05 * holdK); };
const whaleM = (t, b) => M4.chain(M4.t(0, 0.04 * Math.sin(t * 0.42), 0), M4.rz(0.04 * Math.sin(t * 0.33) + WTILT + 0.12 * turnYaw), M4.rx(lerp(-0.1, 0.5, easeIO((t - 18) / 8)) * (1 - easeIO((t - 26) / 3) * 0.7) + 0.04 * Math.sin(t * 0.5)), M4.ry(lerp(-0.5 + 0.28 * WTILT, -0.14, easeIO((t - 15) / 12)) + turnYaw), M4.s(whaleS(t, b)), M4.t(-whalePan(t), 0, 0));
const cubeM = (t, b) => { const tm = t - T_MAIN; const zm = 1 + 0.24 * easeIO(0.5 - 0.5 * Math.cos((tm * TAU) / 44)); return M4.chain(M4.t(0, 0.07 * Math.sin(tm * 0.35), 0), M4.rz(0), M4.rx(0.48), M4.ry(0.55 + 0.035 * tm), M4.s(0.64 * zm)); };
const ID = M4.I();
// 太陽を置く角：立方体の上の4つの角のうち、いちばん高い角へなめらかに寄せた位置（晴れ・物語の太陽と、太陽の粒の出どころ）
function sunCorner(t, b) {
  const m = cubeM(t, b), ps = [2, 3, 6, 7].map((k) => { const q = CORNERS[k].map((v) => v * 1.04); return [m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12], m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13], m[2] * q[0] + m[6] * q[1] + m[10] * q[2] + m[14]]; });
  const top = Math.max(...ps.map((p) => p[1] + 0.25 * p[2] / 40)); let x = 0, y = 0, zz = 0, sw = 0;
  for (const p of ps) { const w = Math.exp((p[1] + 0.25 * p[2] / 40 - top) * 40); x += p[0] * w; y += p[1] * w; zz += p[2] * w; sw += w; }
  return [x / sw, y / sw, zz / sw];
}

function phase(t, b) {
  const s = { baby: 0, from: 'water', to: 'water', mix: 1, MF: ID, MT: ID, cam: CAM_MAIN, bg: BG.dark, add: 1, fishA: 0, fishMode: 0, ghost: 0, wxA: 0, glow: 0.6, rip: 0.9, dark: true };
  let k;
  if (t < PH.appear) { s.from = 'scatter'; s.mix = easeIO(t / PH.appear); s.MF = s.MT = waterM(t, b); s.fishA = ease((t - 1.2) / 2); }
  else if (t < PH.cubeEnd) { s.MF = s.MT = waterM(t, b); s.fishA = 1; }
  else if (t < PH.whaleEnd) { s.to = 'whale'; s.mix = easeIO((t - 12) / 7); s.MF = waterM(t, b); s.MT = whaleM(t, b); s.fishA = 1; s.fishMode = easeIO((t - 13) / 5); s.ghost = ease((t - 13) / 4); }
  else if (t < PH.whaleHold) { s.from = s.to = 'whale'; s.MF = s.MT = whaleM(t, b); s.fishA = 1 - ease((t - 27) / 2); s.fishMode = 1; s.ghost = 1; s.baby = 1; }
  else if (t < PH.dissolveEnd) {
    s.from = 'whale'; s.to = 'dissolve'; s.mix = 1 - Math.pow(1 - clamp((t - 29) / 3.2, 0, 1), 3); s.MF = s.MT = whaleM(t, b);
    s.fishA = 0; s.fishMode = 1; s.ghost = 1; s.baby = 1 - ease((t - 31) / 3);
    k = ease((t - 30.5) / 3.5); s.bg = mixBg(BG.dark, BG.white, k); s.add = 1 - k; s.glow = lerp(0.6, 0.15, k); s.dark = k < 0.5;
  }
  else if (t < PH.whiteEnd) { s.from = s.to = 'dissolve'; s.MF = s.MT = whaleM(PH.dissolveEnd, b); s.bg = BG.white; s.add = 0; s.glow = 0.15; s.dark = false; }
  else if (t < PH.seaIn) {
    k = easeIO((t - PH.whiteEnd) / (PH.seaIn - PH.whiteEnd));
    s.from = 'dissolve'; s.to = 'sea'; s.mix = k; s.MF = whaleM(PH.dissolveEnd, b);
    s.cam = lerpCam(CAM_MAIN, seaCam(0), k); s.bg = mixBg(BG.white, BG.sea, k); s.add = lerp(0, 0.65, k); s.glow = lerp(0.15, 0.45, k); s.dark = k > 0.5;
  }
  else if (t < PH.riseEnd) { s.from = s.to = 'sea'; s.cam = seaCam((t - PH.seaIn) / (PH.riseEnd - PH.seaIn)); s.bg = BG.sea; s.add = 0.65; s.glow = 0.45; s.rip = 0.6; }
  else if (t < PH.landIn) {
    k = easeIO((t - PH.riseEnd) / (PH.landIn - PH.riseEnd));
    s.from = 'sea'; s.to = 'jungle'; s.mix = k; s.cam = lerpCam(seaCam(1), jungleCam(0), k); s.bg = mixBg(BG.sea, BG.sky, k); s.add = lerp(0.65, 0, k); s.glow = lerp(0.45, 0.6, k); s.dark = true; s.rip = 0.6 * (1 - k);
  }
  else if (t < PH.jungleEnd) { s.from = s.to = 'jungle'; s.cam = jungleCam((t - PH.landIn) / (PH.jungleEnd - PH.landIn)); s.bg = BG.sky; s.add = 0; s.glow = 0.5; s.dark = true; s.rip = 0; }
  else if (t < PH.main) {
    k = easeIO((t - PH.jungleEnd) / (PH.main - PH.jungleEnd));
    s.from = 'jungle'; s.to = 'cube'; s.mix = k; s.MT = cubeM(t, b); s.cam = lerpCam(jungleCam(1), CAM_MAIN, k); s.bg = mixBg(BG.sky, BG.white, k); s.add = 0; s.glow = 0.15; s.wxA = k; s.rip = ease((k - 0.4) / 0.6); s.dark = k < 0.5; s.glow = lerp(0.6, 0.12, k);
  }
  else {
    s.from = s.to = 'cube'; s.MF = s.MT = cubeM(t, b); s.bg = BG.white; s.add = 0; s.glow = lerp(0.12, 0.55, cur.stars); s.wxA = 1; s.rip = 1; s.dark = cur.stars > 0.5;
    const z = epNow(t);
    s.ep = z;
    s.rip *= 1 - z.calm;
    const sc = sunCorner(t, b), sunM = M4.chain(M4.t(sc[0], sc[1], sc[2]), M4.ry(t * 0.2), M4.s(0.16 * z.sunCR));
    if (z.reform > 0 || z.hidden) { s.from = 'sunball'; s.to = 'cube'; s.mix = z.reform; s.MF = sunM; s.MT = cubeM(t, b); }
    else if (z.out > 0) { s.from = 'cube'; s.to = 'space'; s.mix = z.out; s.MF = cubeM(t, b); s.MT = M4.chain(M4.ry(0.55 + 0.02 * t), M4.rz(0.15 * Math.sin(t * 0.05)), M4.s(0.64 * z.grow)); s.glow = lerp(s.glow, 0.85, z.out); }
    else if (sakMix > 0) { const sk = easeIO(sakMix); s.from = 'cube'; s.to = 'sakura'; s.mix = sk; s.MF = s.MT = cubeM(t, b); s.bg = mixBg(BG.white, BG.sakura, sk); }
    s.cubeWx = (1 - z.out * (1 - z.reform)) * (z.hidden ? z.reform : 1 - z.scatter); // 立方体の中の雨・雪・水滴は、立方体がほどけている間は消す
  }
  return s;
}

/* ---------- 描く ---------- */
function u1(P, n, v) { if (P.u[n]) gl.uniform1f(P.u[n], v); }
function u3(P, n, v) { if (P.u[n]) gl.uniform3fv(P.u[n], v); }
function um(P, n, v) { if (P.u[n]) gl.uniformMatrix4fv(P.u[n], false, v); }

const SF = { scatter: 1, water: 0.8, whale: 0.9, dissolve: 1, sea: 1, jungle: 1, cube: 0.6, sakura: 0.6, space: 1, sunball: 0.8 };
function projUV(proj, view, p) { const v = M4.mul(proj, view); const x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return w > 0 ? [x / w * 0.5 + 0.5, y / w * 0.5 + 0.5] : [0.2, 0.86]; }
// 画面の中で、景色の主役を置ける場所（CSS ピクセル）。下の操作（90px）と左上の題名をよける
function freeRect() {
  const portrait = W / H < 1.05, phone = W < 600;
  const top = portrait ? (phone ? 100 : 128) : (phone ? 86 : 72), bottom = phone || portrait ? 96 : 100;
  return { l: 10, r: W - 10, t: top, b: H - bottom };
}
// 立方体の場面で、構図を合わせる強さ（鯨・海・森の場面では 0）
function fitWeight(t) {
  if (t < PH.cubeEnd) return 1;
  if (t < PH.whaleEnd) return 1 - easeIO((t - PH.cubeEnd) / (PH.whaleEnd - PH.cubeEnd));
  if (t < PH.jungleEnd) return 0;
  if (t < PH.main) { const k = easeIO((t - PH.jungleEnd) / (PH.main - PH.jungleEnd)); return k * k; }
  return 1;
}
const offWeight = (t) => (t < PH.dissolveEnd ? 1 : t < PH.whiteEnd ? 1 - easeIO((t - PH.dissolveEnd) / (PH.whiteEnd - PH.dissolveEnd)) : t < PH.jungleEnd ? 0 : fitWeight(t));
let lastPV = null, lastFit = { ppu: 200, cx: 0, cy: 0, S: 0.8 };
let parX = 0, parY = 0, parTX = 0, parTY = 0, parSeen = false;
const songs = new Float32Array(12).fill(-99); let songIdx = 0, songS = 0.8;
let musicScene = '';
function render(t, b) {
  const s = phase(t, b);
  { // 音楽に場面を知らせる（鯨がはじけて水が散る場面・海から地上へ出る場面で、音楽が明るく高まる）
    const sc = t >= PH.whaleHold - 0.5 && t < PH.whiteEnd ? 'burst' : t >= PH.riseEnd - 1 && t < PH.jungleEnd ? 'land' : 'calm';
    if (sc !== musicScene) { musicScene = sc; try { window.dispatchEvent(new CustomEvent('mu-scene', { detail: { scene: sc } })); } catch (e) { } }
  }
  // 縦長の画面（スマホ）：鯨は横幅に収まるように、立方体は大きめに見せる
  const asp = W / H, ref0 = t < PH.dissolveEnd ? 1.3 : t >= PH.jungleEnd ? lerp(0.95, 0.8, clamp((t - PH.jungleEnd) / 4, 0, 1)) : 0.95;
  // 縦長の画面では、地上の森を少し寄って見せる（木が小さくなりすぎないように）
  const jk = asp < 1 ? easeIO(clamp((t - PH.riseEnd) / (PH.landIn - PH.riseEnd), 0, 1)) * (1 - easeIO(clamp((t - PH.jungleEnd) / 3, 0, 1))) : 0;
  const ref = lerp(ref0, Math.max(0.72, asp * 1.05), jk);
  const wide = Math.max(1, ref / asp), fov = 2*Math.atan(Math.tan(s.cam.fov*Math.PI/360)*wide);
  const fitW = fitWeight(t), offW = offWeight(t);
  PT_BOOST = asp < 1 ? lerp(Math.min(1.9, Math.pow(wide, 0.55)), 1.06, Math.max(fitW, t < PH.dissolveEnd ? 0.6 : 0)) : 1;
  // わずかな視差：マウスの位置（指の端末ではゆっくりした揺らぎ）で、景色がほんの少し奥行きをもって動く
  const farCam = t < PH.dissolveEnd || t >= PH.jungleEnd ? 1 : 0.08;
  const eye = [s.cam.eye[0] + parX * 1.25 * farCam, s.cam.eye[1] + parY * 0.8 * farCam, s.cam.eye[2]];
  let proj = M4.persp(fov, asp, 0.02, 120);
  const view = M4.look(eye, s.cam.tgt, [0, 1, 0]);
  // 立方体と鯨は、遠近のゆがみ（台形）が出ないよう平行投影で描く
  const parallel = t < PH.whaleHold ? 1 : t < PH.dissolveEnd ? 1 - easeIO((t - PH.whaleHold) / (PH.dissolveEnd - PH.whaleHold)) : t >= PH.jungleEnd ? easeIO((t - PH.jungleEnd) / 3) : 0;
  if (parallel > 0) {
    const d = Math.hypot(...s.cam.eye.map((v,i)=>v-s.cam.tgt[i]));
    proj[10] = lerp(proj[10], -2*d/119.98, parallel);
    proj[14] = lerp(proj[14], -d*120.02/119.98, parallel);
    proj[11] = -(1-parallel); proj[15] = d*parallel;
  }
  // 構図：立方体が、空いている場所の真ん中に大きく収まるように拡大・移動する
  const camD = Math.hypot(eye[0] - s.cam.tgt[0], eye[1] - s.cam.tgt[1], eye[2] - s.cam.tgt[2]);
  const ppuNow = (H / 2) / (camD * Math.tan(fov / 2));
  let K = 1, OX = 0, OY = 0;
  if (offW > 0) {
    const fr = freeRect(), S = t < PH.whaleEnd ? 0.72 : 0.64 * 1.24;
    const hw = 1.42 * S, hh = 1.55 * S + 0.07, sunPx = t >= PH.jungleEnd ? Math.min(0.075 * H, 64) : 0;
    const ppu = Math.max(40, Math.min((fr.r - fr.l) * 0.5 * 0.94 / hw, ((fr.b - fr.t) * 0.92 - sunPx) / (2 * hh)));
    const cyPx = fr.t + sunPx + (fr.b - fr.t - sunPx) / 2, cxPx = (fr.l + fr.r) / 2;
    K = clamp(lerp(1, ppu / ppuNow, fitW), 0.3, 4);
    OX = offW * (cxPx / W * 2 - 1); OY = offW * -(cyPx / H * 2 - 1);
    lastFit = { ppu: ppuNow * K, cx: cxPx, cy: cyPx, S };
  } else lastFit = { ppu: ppuNow, cx: W / 2, cy: H / 2, S: 1 };
  if (K !== 1 || OX || OY) { const Nm = M4.I(); Nm[0] = K; Nm[5] = K; Nm[12] = OX; Nm[13] = OY; proj = M4.mul(Nm, proj); }
  lastPV = M4.mul(proj, view);
  const pxs = cv.height / (2 * Math.tan(fov / 2)) * PT_BOOST * K;
  const bOn = t >= T_MAIN - 6;
  const fl = bOn ? flash * (reduce ? 0.2 : 0.45) : 0; // 一瞬の光は控えめに

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.viewport(0, 0, cv.width, cv.height);
  gl.disable(gl.DEPTH_TEST);
  // 背景
  resetAttrs();
  gl.disable(gl.BLEND);
  gl.useProgram(P_BG.p); attr(P_BG, 'aQ', quadBuf, 2);
  const bg = s.bg;
  u3(P_BG, 'uTop', bg.top); u3(P_BG, 'uBot', bg.bot);
  u1(P_BG, 'uNightWall', bOn ? cur.stars * s.wxA : 0);
  if (P_BG.u.uDrop) gl.uniform4fv(P_BG.u.uDrop, drops);
  u1(P_BG, 'uSakura', bOn ? easeIO(sakMix) * s.wxA : 0); u1(P_BG, 'uRip', s.rip); u1(P_BG, 'uPulse', Math.min(1.2, Math.max(lubS * thump(t - lubT), dubS * thump(t - dubT)))); u1(P_BG, 'uLand', bg.land); u1(P_BG, 'uWall', bg.wall); u1(P_BG, 'uCaus', bg.caus);
  const solarUV = projUV(proj, view, SUN_W);
  if(P_BG.u.uSolarUV) gl.uniform2fv(P_BG.u.uSolarUV, solarUV);
  u1(P_BG, 'uSolar', bg.land*(1-bg.wall));
  u1(P_BG, 'uTime', t); u1(P_BG, 'uBreath', b); u1(P_BG, 'uAspect', asp); u1(P_BG, 'uGreyWall', bOn ? cur.dark * 0.45 * s.wxA : 0);
  const wa = bOn ? s.wxA : 0;
  const z = s.ep || epNow(-1);
  u1(P_BG, 'uConst', z.const * wa); u1(P_BG, 'uRot', rotA); u1(P_BG, 'uMeteor', bOn ? z.meteor : 0); u1(P_BG, 'uWarp', z.warp);
  u1(P_BG, 'uWxRain', cur.rain * wa); u1(P_BG, 'uWxSnow', Math.min(1.6, cur.snow * wa * z.snowBoost)); u1(P_BG, 'uWxCloud', cur.cloud * cur.dark * 1.2 * wa); u1(P_BG, 'uWxSlant', cur.slant); u1(P_BG, 'uWxWind', cur.wind);
  u1(P_BG, 'uWxFlash', fl * wa); u1(P_BG, 'uWxClear', (1 - cur.dark) * (1 - cur.stars) * (1 - cur.snow) * wa);
  // 嵐の場面だけ（大雨では出さない）。葉は風の強さに、稲妻は雷の光の山に合わせる
  const stormK = clamp((cur.bolt - 0.42) / 0.16, 0, 1) * clamp((cur.leaves - 0.5) / 0.4, 0, 1);
  const boltK = stormK * wa * (reduce ? 0.38 : 1), boltAmp = (bOn ? boltLine : 0) * boltK, boltFill = (bOn ? flash : 0) * boltK;
  u1(P_BG, 'uWxLeaf', clamp((cur.leaves - 0.5) / 0.45, 0, 1) * wa * (1 - cur.stars)); u1(P_BG, 'uBolt', boltAmp); u1(P_BG, 'uBoltSeed', boltSeed); u1(P_BG, 'uBoltX', boltX); u1(P_BG, 'uBoltGrow', boltGrow);
  if (P_BG.u.uPar) gl.uniform2f(P_BG.u.uPar, parX, parY);
  { // 漂う光の玉：海と水の場面では青白く、白い部屋ではあたたかく淡く。星空・雪の物語では出さない
    const dk = s.dark && bg.wall < 0.5 ? 1 : 0, night = bOn ? cur.stars * s.wxA : 0;
    u1(P_BG, 'uBokeh', (dk ? 0 : bg.wall * 0.35 * clamp((bg.wall - 0.5) / 0.3, 0, 1) * (1 - night)) * (1 - (z.white || 0))); // 水中の場面では出さない
    u3(P_BG, 'uBokehCol', dk ? (bg.caus > 0.5 ? [0.75, 0.95, 1] : [0.35, 0.65, 0.8]) : [1, 0.93, 0.8]);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const petals = (front) => { // 桜の花びら（奥のものは景色より先に、手前のものは最後に描く）
    const a = bOn ? easeIO(clamp((sakMix - 0.15) / 0.85, 0, 1)) * s.wxA : 0; if (a < 0.004) return;
    resetAttrs(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P_PET.p); attr(P_PET, 'aE', PETN.eb, 4); attr(P_PET, 'aL', PETN.lb, 4);
    um(P_PET, 'uProj', proj); um(P_PET, 'uView', view); um(P_PET, 'uM', s.MT); u1(P_PET, 'uTime', t); u1(P_PET, 'uA', a); u1(P_PET, 'uAspect', asp); u1(P_PET, 'uRes', H); u1(P_PET, 'uDpr', cv.height / H); u1(P_PET, 'uFront', front); u1(P_PET, 'uPx', pxs); u1(P_PET, 'uMaxPt', MAXPT); u1(P_PET, 'uAdd', 0);
    gl.drawArrays(gl.POINTS, 0, PETN.n);
  };
  petals(0);
  // 奥行きの判定は、明るさを足し合わせない場面（白い部屋・森）だけで使う
  const useDepth = hasDepth && s.add < 0.08;
  if (useDepth) { gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); }

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // 光の粒
  resetAttrs();
  gl.useProgram(P_P.p);
  attr(P_P, 'aFrom', BUF[s.from].pos, 4); attr(P_P, 'aCF', BUF[s.from].col, 4);
  attr(P_P, 'aTo', BUF[s.to].pos, 4); attr(P_P, 'aCT', BUF[s.to].col, 4);
  attr(P_P, 'aRnd', rndBuf, 4);
  um(P_P, 'uProj', proj); um(P_P, 'uView', view); um(P_P, 'uMF', s.MF); um(P_P, 'uMT', s.MT);
  u1(P_P, 'uSF', SF[s.from]); u1(P_P, 'uST', SF[s.to]); u1(P_P, 'uCloudOff', cloudOff);
  // 小さな画面でも粒が1ピクセルより細かくなって消えないように、立方体の場面では粒の大きさを下から支える
  const ppuDev0 = lastFit.ppu * cv.height / H, sizeMul = lerp(1, clamp(1.2 / (ppuDev0 * 0.0038), 1, 2.2), fitW);
  u1(P_P, 'uMix', s.mix); u1(P_P, 'uTime', t); u1(P_P, 'uBreath', b); u1(P_P, 'uPx', pxs); u1(P_P, 'uSize', 0.0105 * sizeMul); u1(P_P, 'uMaxPt', MAXPT);
  const w = bOn ? cur : WX.clear;
  u1(P_P, 'uWind', bOn ? cur.wind : 0.15); u1(P_P, 'uSnow', bOn ? cur.snow : 0); u1(P_P, 'uLight', bOn ? cur.light : 1); u1(P_P, 'uFlood', bOn ? cur.flood : 0);
  u1(P_P, 'uFlash', fl); u1(P_P, 'uCloud', bOn ? cur.cloud : 0.4); u1(P_P, 'uCloudGrey', bOn ? cur.dark : 0); u1(P_P, 'uNight', bOn ? cur.stars : 0);
  u3(P_P, 'uSkyTop', bOn ? cur.top : hex(w.top)); u3(P_P, 'uSkyBot', bOn ? cur.bot : hex(w.bot));
  u1(P_P, 'uAdd', s.add); u1(P_P, 'uEdgeTint', bOn ? s.wxA * (1 - cur.stars) : 0); u1(P_P, 'uLevel', z.level); u1(P_P, 'uScatter', z.scatter); u1(P_P, 'uHide', bOn ? clamp((cur.stars - 0.35) / 0.5, 0, 1) : 0);
  { // 被写界深度・かすみ・鯨の歌・息
    const ppuDev = lastFit.ppu * cv.height / H, closeUp = clamp((t - PH.whiteEnd) / 2, 0, 1) * (1 - clamp((t - PH.jungleEnd) / 3, 0, 1));
    const addM = clamp((s.add - 0.2) / 0.45, 0, 1); // 光を足し合わせる場面の度合い。場面の変わり目で一瞬に切り替えず、なだらかに移す（明るさが跳ばないように）
    const focusFar = camD, focusNear = t < PH.riseEnd ? 3.2 : lerp(6.2, 3.2, clamp((t - PH.landIn) / (PH.jungleEnd - PH.landIn), 0, 1)); // 森は木々にピント
    u1(P_P, 'uFocus', lerp(focusFar, focusNear, closeUp));
    u1(P_P, 'uDof', lerp(ppuDev * (t < PH.whaleHold ? 0.008 : lerp(0.0055, 0.011, addM)), cv.height * (t < PH.riseEnd ? 0.0035 : 0.0009), closeUp)); // 森の木々はくっきり
    u1(P_P, 'uBlurFloor', lerp(lerp(0.6, 0.3, closeUp), 0.14, addM));
    u1(P_P, 'uMaxCoc', 7 * cv.height / H);
    const night = bOn ? cur.stars * s.wxA : 0;
    const hzCol = mix3(mix3(mix3([0.94, 0.95, 0.95], [0.05, 0.07, 0.15], night), [0.8, 0.88, 0.95], clamp(bg.land, 0, 1)), mix3([0.01, 0.05, 0.08], [0.05, 0.2, 0.28], clamp(bg.caus, 0, 1)), addM);
    u3(P_P, 'uHazeCol', hzCol); u1(P_P, 'uHaze', lerp(lerp(0.075, 0.2 / Math.max(0.6, lastFit.S), addM), 0.024, closeUp));
    u1(P_P, 'uHold', holdK); u1(P_P, 'uTurn', turnYaw * 1.8);
    if (P_P.u.uSong) gl.uniform4fv(P_P.u.uSong, songs);
    u1(P_P, 'uSongS', songS);
    u3(P_P, 'uSongCol', s.add > 0.5 || night > 0.5 ? [0.7, 0.92, 1] : [1, 0.8, 0.42]);
    u1(P_P, 'uCut', useDepth ? 0.05 : 0);
  }
  gl.drawArrays(gl.POINTS, 0, N);
  if (useDepth) gl.depthMask(false);

  // 魚
  if (s.fishA > 0.005) {
    resetAttrs();
    gl.useProgram(P_FISH.p);
    attr(P_FISH, 'aLoc', fishLocBuf, 4); attr(P_FISH, 'aF', fishFBuf, 4);
    um(P_FISH, 'uProj', proj); um(P_FISH, 'uView', view); um(P_FISH, 'uM', M4.lerp(s.MF, s.MT, s.fishMode));
    u1(P_FISH, 'uTime', t); u1(P_FISH, 'uMode', s.fishMode); u1(P_FISH, 'uGhost', s.ghost); u1(P_FISH, 'uAlpha', s.fishA);
    u1(P_FISH, 'uInvS', 1.1 / whaleS(t, b));
    u1(P_FISH, 'uPx', pxs); u1(P_FISH, 'uSize', 0.0046); u1(P_FISH, 'uMaxPt', MAXPT); u1(P_FISH, 'uAdd', s.add * lerp(0.25, 1, s.ghost));
    if (P_FISH.u.uBack) gl.uniform3fv(P_FISH.u.uBack, FISH_BACK);
    if (P_FISH.u.uBelly) gl.uniform3fv(P_FISH.u.uBelly, FISH_BELLY);
    gl.drawArrays(gl.POINTS, 0, FISHN * FISHP);
  }
  // 鯨から泳ぎ出る小魚
  if (s.baby > 0) {
    resetAttrs();
    gl.useProgram(P_BABY.p);
    attr(P_BABY, 'aLoc', babyLocBuf, 4); attr(P_BABY, 'aF', babyFBuf, 4);
    um(P_BABY, 'uProj', proj); um(P_BABY, 'uView', view); um(P_BABY, 'uM', s.MT);
    u1(P_BABY, 'uTime', t); u1(P_BABY, 'uT0', 20.5); u1(P_BABY, 'uSpan', 9.0); u1(P_BABY, 'uAlpha', s.baby);
    { const vm = M4.mul(view, s.MT); u1(P_BABY, 'uCZ', vm[14]); u1(P_BABY, 'uRad', 0.6 * Math.hypot(vm[0], vm[1], vm[2])); }
    u1(P_BABY, 'uInvS', 1.1 / whaleS(t, b));
    u1(P_BABY, 'uPx', pxs); u1(P_BABY, 'uSize', 0.0042); u1(P_BABY, 'uMaxPt', MAXPT); u1(P_BABY, 'uAdd', s.add);
    gl.drawArrays(gl.POINTS, 0, BABYN * BABYP);
  }
  // 天気
  if (s.wxA > 0.005) {
    resetAttrs();
    gl.useProgram(P_WX.p);
    attr(P_WX, 'aP', wxPBuf, 4); attr(P_WX, 'aR', wxRBuf, 4);
    um(P_WX, 'uProj', proj); um(P_WX, 'uView', view); um(P_WX, 'uM', s.MT);
    u1(P_WX, 'uTime', t); u1(P_WX, 'uRain', cur.rain); u1(P_WX, 'uSnow', cur.snow); u1(P_WX, 'uLeaves', cur.leaves); u1(P_WX, 'uFlood', cur.flood);
    u1(P_WX, 'uStars', cur.stars); u1(P_WX, 'uWind', cur.wind); u1(P_WX, 'uSlant', cur.slant); u1(P_WX, 'uLeafPh', leafPh); u1(P_WX, 'uA', s.wxA * (s.cubeWx ?? 1)); u1(P_WX, 'uLight', cur.light);
    u1(P_WX, 'uPx', pxs); u1(P_WX, 'uSize', 0.0105); u1(P_WX, 'uMaxPt', MAXPT); u1(P_WX, 'uAdd', s.add);
    if (useDepth) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
    u1(P_WX, 'uOver', z.over); u1(P_WX, 'uBeat', lastBeat); u1(P_WX, 'uBeatN', beatN); u1(P_WX, 'uLevelW', z.level > -1.5 && z.scatter < 0.05 ? z.level : -2); u1(P_WX, 'uDrip', bOn ? (1 - cur.stars) * (z.level > -1.5 ? 0 : 1) : 0); u1(P_WX, 'uStream', bOn ? clamp(cur.rain * 1.6, 0, 1) : 0); u1(P_WX, 'uTor', tor); u1(P_WX, 'uTorX', torX);
    gl.drawArrays(gl.POINTS, 0, WXN);
  }

  petals(2); // 立方体の中を散る花びら（木のうしろでは隠れる）
  gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  petals(1);
  // 仕上げ（水の膜・水滴・やわらかな光）
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, cv.width, cv.height);
  gl.disable(gl.BLEND);
  resetAttrs();
  gl.useProgram(P_POST.p); attr(P_POST, 'aQ', quadBuf, 2);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fboTex);
  if (P_POST.u.uTex) gl.uniform1i(P_POST.u.uTex, 0);
  if (P_POST.u.uTexel) gl.uniform2f(P_POST.u.uTexel, 1 / cv.width, 1 / cv.height);
  u1(P_POST, 'uTime', t); u1(P_POST, 'uAspect', asp); u1(P_POST, 'uGlow', s.glow);
  { // 太陽の位置：立方体の上の角
    const su = projUV(proj, view, sunCorner(t, b));
    if (P_POST.u.uSunUV) gl.uniform2f(P_POST.u.uSunUV, su[0], su[1]);
    u1(P_POST, 'uSunA', bOn && t >= T_MAIN - 2 ? (1 - cur.dark) * (1 - cur.stars) * (1 - cur.snow) * (1 - cur.rain) * s.wxA * (1 - (s.ep ? s.ep.sunC : 0)) : 0);
  }
  { // 呼吸と鼓動の光の輪：立方体のまわりに三つ。縦長の画面では上下に、横長の画面では左右に重ねて並べ、どれも画面に収まる大きさに。
    // 本編でゆっくり現れ、物語（星空・雪）の山場では消える。二つめ・三つめは少し遅れて、こだまのように脈打つ
    const show = 0; // 光の輪はやめた（立方体の四角と丸が重なって落ち着かないため）。鼓動は背景の波打ちで見せる
    const ring = new Float32Array(12), ringE = new Float32Array(12);
    if (show > 0) {
      const fr = freeRect(), portrait = W / H < 1.05, cx = lastFit.cx, cy = lastFit.cy, base = lastFit.ppu * lastFit.S;
      // 真ん中の輪は立方体をかこむ大きさ。小さな二つの輪は、真ん中の輪に少し重なりながら、空いている所（上下または左右）に置く
      const R0 = Math.min(base * 1.62, portrait ? W / 2 - 10 : (fr.b - fr.t) / 2 - 6);
      const room = portrait ? Math.min(cy - fr.t, fr.b - cy) + 8 : Math.min(cx - fr.l, fr.r - cx) + 20;
      const R1 = clamp((room - R0) / 1.3, R0 * 0.2, R0 * 0.55), D = R0 + R1 * 0.3;
      const sw = 0.1 * Math.sin(t * 0.045), calm = s.ep ? s.ep.calm : 0;
      const pts = [[cx, cy, R0], [cx - D * Math.sin(sw), cy - D * Math.cos(sw), R1], [cx + D * Math.sin(sw), cy + D * Math.cos(sw), R1]];
      if (!portrait) { pts[1] = [cx - D * Math.cos(sw), cy + D * Math.sin(sw), R1]; pts[2] = [cx + D * Math.cos(sw), cy - D * Math.sin(sw), R1]; }
      for (let i = 0; i < 3; i++) {
        const dl = i * 0.22, guide = holdK > 0.001 || holdDown ? holdK : breath(t - dl);
        ring.set([pts[i][0] / W, 1 - pts[i][1] / H, pts[i][2] / H, show * (i ? 0.85 : 0.95)], i * 4);
        ringE.set([clamp(guide, 0, 1), t - lubT - dl, t - dubT - dl, 1 - calm], i * 4);
      }
    }
    if (P_POST.u.uRing) gl.uniform4fv(P_POST.u.uRing, ring);
    if (P_POST.u.uRingE) gl.uniform4fv(P_POST.u.uRingE, ringE);
  }
  if (P_POST.u.uBoltUV) gl.uniform2f(P_POST.u.uBoltUV, boltX, 0.9);
  u1(P_POST, 'uBoltFill', boltFill);
  u1(P_POST, 'uPile', z.pile); u1(P_POST, 'uWhite', z.white); u1(P_POST, 'uWhiteWarm', z.warm); u1(P_POST, 'uSunC', z.sunC); u1(P_POST, 'uSunCR', z.sunCR);
  u1(P_POST, 'uFgRain', bOn ? cur.rain * s.wxA : 0); u1(P_POST, 'uFgSnow', bOn ? Math.min(2, cur.snow * s.wxA * z.snowBoost) : 0); u1(P_POST, 'uFgSlant', cur.slant); u1(P_POST, 'uFgWind', cur.wind);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  document.body.classList.toggle('dark', s.dark);
  return s;
}

/* ---------- 画面の操作 ---------- */
const wxBtn = $('wx'), wxLabel = $('wxLabel'), chips = $('chips'), notice = $('notice');
const pauseBtn = $('pause'), boltBtn = $('bolt'), textBtn = $('textBtn'), textBox = $('text'), textBody = $('textBody'), skipBtn = $('skip');
let T = 0, paused = false, last = performance.now(), noticeTimer = null, speed = 1;

function updateLabel() {
  wxLabel.textContent = auto ? L(`景色：${WX[wxKey].name}（ゆっくり移り変わります）`, `Scene: ${WX[wxKey].name} (changes slowly)`) : L(`景色：${WX[wxKey].name}`, `Scene: ${WX[wxKey].name}`);
  chips.querySelectorAll('button[data-w]').forEach((bt) => bt.setAttribute('aria-pressed', String(auto ? bt.dataset.w === 'auto' : bt.dataset.w === wxKey)));
  updateText();
}
function phaseText() {
  if (T < PH.whaleEnd - 4) return L('深い海のような暗い空間に、無数の細かな光の粒でできた水の立方体が、少し見下ろす向きで浮かび、水面がゆっくり波打っています。立方体の中では、光でできた小さな鯨が、尾びれを上下に打ちながら円を描いて泳ぎ、そのまわりを小さな魚の群れが流れています。小さな鯨にも、丸い鼻先と、目の光、目の下へ弧を描く口の線、のどの畝があり、横を向くと顔がわかります。奥の粒はやわらかくぼけ、漂う光の玉が空間の奥行きを見せています。', 'In a dark space like the deep sea, a cube of water made of countless fine particles of light floats below us, its surface gently rippling. Inside, a small whale of light swims in a circle, beating its tail up and down, while a shoal of tiny fish streams around it. Even this small whale has a rounded snout, a glint of an eye, a mouth line curving back beneath the eye and grooves along its throat, so its face shows when it turns side-on. Distant particles blur softly, and drifting orbs of light show the depth of the space.');
  if (T < 26) return L('立方体の水がほどけて、中の鯨が大きな水の鯨になり、画面からはみ出すほど近くを泳いでいきます。はじめに顔が大きく映り、光る目と、目の下まで弧を描く口の線、頭の上の稜線、のどの畝が見えます。鯨が進むにつれて、胸びれと胴、背中が通りすぎ、最後に、上下に打つ尾びれが見えます。縦長の画面では、鯨は斜め上へ泳ぎます。体の中では透明な小魚の群れが流れています。', 'The water of the cube comes apart and the whale inside becomes a great whale of water, swimming so close that it overflows the screen. First its face fills the view: a glowing eye, the mouth line curving back beneath it, the ridge along the top of its head and the grooves of its throat. As it swims on, its flippers, flank and back glide past, and finally its tail flukes beating up and down. On a tall screen the whale swims diagonally upward. Inside it, a shoal of tiny transparent fish streams along.');
  if (T < PH.whaleHold) return L('尾びれまで通りすぎた鯨は、体の真ん中へ戻りながら、ゆっくり大きく膨らみます。', 'Having passed by to the tip of its tail, the whale drifts back to the middle of the screen and slowly swells.');
  if (T < PH.whiteEnd) return L('大きく膨らんだ鯨は、画面いっぱいで光の粒にはじけ、空間がしだいに白く明るくなっていきます。', 'Grown larger than the screen, the whale bursts into particles of light, and the space slowly turns white and bright.');
  if (T < PH.riseEnd) return L('水の底から、泡といっしょに明るい水面へとのぼっていきます。', 'Rising with the bubbles from the sea floor toward the bright surface.');
  if (T < PH.jungleEnd) return L('海から上がると、晴れた空の下に砂浜。その向こうの森へ近づいていきます。手前には大きな木が数本立ち、幹が枝分かれして、葉の房のかたまりが一つずつ見えます。高くとがった針葉樹、枝を傘のように広げた木、しなる幹のヤシ、低い茂み。木ごとに大きさも形も違い、奥へ行くほど木々は高く密に並び、空気にかすんでいきます。', 'Rising from the sea, a beach lies under a clear sky, and we move toward the forest beyond it. A few large trees stand in front: their trunks fork into branches, and each clump of leaves can be made out. Tall pointed conifers, trees that spread their branches like umbrellas, palms with curving trunks and low bushes: each tree has its own size and shape, and farther back the trees stand taller and closer together, fading into the haze.');
  return L('白い壁がゆっくり呼吸する空間に、細かな光の粒でできた景色の立方体が浮かび、ゆっくり回りながら上下しています。上から見下ろす立方体の中は、小さな森の模型のようです。幹と枝が見える広葉樹、段になった針葉樹、ヤシ、傘のような木、低い茂みが一本ずつ立ち、木々のあいだを小川が流れて池に浮き葉が浮かびます。側面には土の層の断面が見えます。立方体のまわりには、呼吸と鼓動の目安になる琥珀色の光の輪が三つ、重なって並んでいます。立方体をかこむ大きな輪と、その上下（横長の画面では左右）に小さな輪。輪は4秒かけて広がり、6秒かけて縮み、鼓動のたびに細い光の波が輪から外へ、一つずつ少し遅れてこぼれます。鼓動に合わせて画面に波紋が広がり、小川の両端から水がこぼれます。天気は立方体の外にも、うすく広がります。', 'In a space where a white wall slowly breathes, a cube of fine particles holding a landscape floats, turning slowly and rising and falling. Seen from above, the inside of the cube is like a small model of a forest: broadleaf trees with visible trunks and branches, tiered conifers, palms, umbrella-shaped trees and low bushes stand one by one, a stream runs between them, and leaves float on a pond. The layers of soil show on the sides. Around the cube, three overlapping amber rings of light guide your breathing and show the heartbeat: a large ring around the cube and two smaller rings above and below it (left and right on a wide screen). The rings widen over four seconds and narrow over six, and with each heartbeat a thin wave of light leaves each ring in turn, one slightly after another. With each heartbeat ripples spread across the screen, and water drips from both ends of the stream. The weather also reaches faintly beyond the cube. ') + WX[wxKey].text;
}
// 文が変わったときだけ書きかえる（読み上げが同じ文をくり返さないように）。映像が出せないときの案内は上書きしない
function updateText() { if (!textBox.classList.contains('show') || contextFailed || document.body.classList.contains('fallback')) return; const m = phaseText(); if (textBody.textContent !== m) textBody.textContent = m; }
function showNotice(msg, ms) {
  notice.textContent = msg; notice.classList.add('show');
  clearTimeout(noticeTimer); noticeTimer = setTimeout(() => notice.classList.remove('show'), ms);
}
wxBtn.addEventListener('click', () => {
  const open=chips.classList.toggle('show');wxBtn.setAttribute('aria-expanded',String(open));
  if(open)showNotice(L('この展示は天気のデータを読み込みません。架空の天気から景色を選べます（実際の観測・予報ではありません）。', 'This exhibit does not load weather data. You can choose an imaginary weather for the scene (not a real observation or forecast).'),3000);
});
chips.addEventListener('click', (e) => {
  const bt = e.target.closest('button[data-w]'); if (!bt) return;
  if (bt.dataset.w === 'auto') { auto = true; autoTimer = 0; setWeather(AUTO_LIST[autoIdx]); }
  else { auto = false; setWeather(bt.dataset.w); }
  if (paused) { cur.top = target.top.slice(); cur.bot = target.bot.slice(); NUM_KEYS.forEach((n) => (cur[n] = target[n])); sakMix = wxKey === 'sakura' ? 1 : 0; }
  dirty = true;
});
pauseBtn.addEventListener('click', () => {
  paused = !paused;
  pauseBtn.textContent = paused ? L('動かす', 'Play') : L('動きを止める', 'Pause');
  pauseBtn.setAttribute('aria-pressed', String(paused));
  last = performance.now(); dirty = true;
});
boltBtn.addEventListener('click', () => {
  boltOn = !boltOn; flash = 0; boltAge = 99; boltLine = 0;
  boltBtn.textContent = boltOn ? L('雷の光：あり', 'Lightning: on') : L('雷の光：なし', 'Lightning: off');
  boltBtn.setAttribute('aria-pressed', String(boltOn));
});
textBtn.addEventListener('click', () => {
  const on = !textBox.classList.contains('show');
  textBox.classList.toggle('show', on);
  textBtn.setAttribute('aria-expanded', String(on));
  updateText();
});
/* ---------- 触れる・長押し・視差 ----------
 触れる：鯨がそちらへふり向いて歌い、光の波紋が粒のあいだを広がる（森の立方体では、触れた所から木々が波打つ）。
 長押し：息を吸うように、森が少し背伸びして花が咲き、光の輪が広がる。離すと、ゆっくり吐くように戻る。 */
let holdDown = false, holdT0 = 0, turnT0 = -99, turnDir = 1;
function sing(cx, cy) {
  if (!lastPV) return;
  const inv = M4.inv(lastPV); if (!inv) return;
  const nx = cx / W * 2 - 1, ny = 1 - cy / H * 2, zc = M4.xf(lastPV, [0, 0, 0])[2];
  let src = M4.xf(inv, [nx, ny, clamp(zc, -0.99, 0.99), 1]);
  const b = breath(T);
  if (T < PH.cubeEnd) { // 水の立方体の中の鯨の頭から
    const a = T * 0.21, ya = a + turnYaw * 1.8, c = [0.3 * Math.sin(a) + 0.58 * Math.cos(ya), 0.06 * Math.sin(T * 0.37) - 0.04, 0.3 * Math.cos(a) - 0.58 * Math.sin(ya)];
    src = M4.xf(waterM(T, b), c); songS = 0.75;
  } else if (T < PH.dissolveEnd) { src = M4.xf(whaleM(T, b), [1.62, 0.02, 0]); songS = 0.8 * whaleS(T, b); }
  else if (T < PH.jungleEnd) songS = 2.2;
  else songS = 0.85;
  const o = songIdx * 4; songs[o] = src[0]; songs[o + 1] = src[1]; songs[o + 2] = src[2]; songs[o + 3] = T; songIdx = (songIdx + 1) % 3;
  turnDir = nx >= lastFit.cx / W * 2 - 1 ? 1 : -1; turnT0 = T;
  const d = (dropIdx++ % 16) * 4; drops[d] = cx / W; drops[d + 1] = 1 - cy / H; drops[d + 2] = T; drops[d + 3] = 0.9; // 画面の水の膜にも波紋
  dirty = true;
}
cv.addEventListener('pointerdown', (e) => {
  if (e.button && e.button !== 0) return;
  holdDown = true; holdT0 = performance.now();
  sing(e.clientX, e.clientY);
});
const endHold = () => { holdDown = false; };
['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => cv.addEventListener(n, endHold));
window.addEventListener('blur', endHold);
cv.addEventListener('contextmenu', (e) => e.preventDefault()); // 長押しでメニューが出ないように
window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; parSeen = true; parTX = clamp(e.clientX / W * 2 - 1, -1, 1); parTY = clamp(-(e.clientY / H * 2 - 1), -1, 1); }, { passive: true });
function stepTouch(dt) {
  const ta = (T - turnT0) / 6;
  turnYaw = ta >= 0 && ta < 1 ? turnDir * 0.55 * Math.pow(Math.sin(Math.PI * ta), 2) : 0;
  const inhaling = holdDown && performance.now() - holdT0 > 350;
  holdK = inhaling ? Math.min(1, holdK + dt / 4) : Math.max(0, holdK - dt / 6); // 4秒で吸って、6秒で吐く
  if (!parSeen) { parTX = 0.35 * Math.sin(T * 0.07); parTY = 0.22 * Math.sin(T * 0.05 + 1); }
  const k = 1 - Math.exp(-dt * 1.6); parX += (parTX - parX) * k; parY += (parTY - parY) * k;
}
function skipIntro() { T = Math.max(T, T_MAIN); lastPh = ((T % BP) + BP) % BP / BP; skipBtn.classList.add('hide'); dirty = true; }
skipBtn.addEventListener('click', skipIntro);

{ const sp = $('speed'), SP = [1, 1.25, 1.5, 2];
  sp.addEventListener('click', () => { speed = SP[(SP.indexOf(speed) + 1) % SP.length]; sp.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); sp.setAttribute('aria-pressed', String(speed !== 1)); }); }
$('quality').addEventListener('change',()=>{qualityMode=$('quality').value;adaptiveScale=1;if(!contextFailed)resize();});
// 最初から：天気の順番と待ち時間も、はじめの状態に戻す（残すと、2周目が途中の天気から始まり、昼の場面や雪・星空の物語がとぶ）
function resetScene() {
  auto = true; autoIdx = 0; autoTimer = 0; setWeather('clear'); Object.assign(cur, toState('clear')); sakMix = 0;
  boltTimer = 4; boltGrow = 1; torWait = 14; torX = 0; dropIdx = 0; beatN = 0; lubS = 1; dubS = 1; songS = 0.8; songIdx = 0; holdDown = false; lastTextAt = -1;
}
$('restart').addEventListener('click',()=>{resetScene();songs.fill(-99);holdK=0;turnT0=-99;turnYaw=0;T=0;ep=null;toNight=-1;rotA=0;tor=0;torT=-1;lastPh=0;lastBeat=-99;lubT=-99;dubT=-99;beatS=1;drops.fill(0);flash=0;boltAge=99;boltLine=0;cloudOff=0;leafPh=0;dirty=true;last=performance.now();skipBtn.classList.remove('hide');wxBtn.classList.remove('show');wxLabel.classList.remove('show');chips.classList.remove('show');wxBtn.setAttribute('aria-expanded','false');updateText();});
function immersion(on){
  // 鑑賞モードでは、景色の選択も閉じて隠す
  if(on){chips.classList.remove('show');wxBtn.setAttribute('aria-expanded','false');}
  document.body.classList.toggle('immersive',on);(on?$('restore'):$('immerse')).focus();
}
$('immerse').addEventListener('click',()=>immersion(true));$('restore').addEventListener('click',()=>immersion(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('immersive'))immersion(false);});
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) {
  T = T_MAIN + 12; lastPh = 0.2; paused = true;
  pauseBtn.textContent = L('動かす', 'Play'); pauseBtn.setAttribute('aria-pressed', 'true');
  skipBtn.classList.add('hide');
  setTimeout(() => showNotice(L('端末の「動きを減らす」設定に合わせて、止めた状態で表示しています。「動かす」で動きます。', 'Shown paused to match your device\'s "reduce motion" setting. Press "Play" to start the motion.'), 5200), 300);
}
// はじめに、まぶしさの注意を短く出す
else setTimeout(() => showNotice(L('明るさが大きく変わる場面があります。まぶしく感じたら「動きを止める」でいつでも止められます。', 'Brightness changes a lot in some scenes. If it feels too bright, press “Pause” at any time.'), 6500), 700);
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); paused = true; contextFailed=true; noGL(L('映像の表示が中断されました。静止した景色を表示しています。再読み込みで再試行できます。', 'The animation was interrupted. A still scene is shown. Reload the page to try again.')); });

/* ---------- 毎コマ ---------- */
let lastTextAt = -1, slowFrames=0, sampleFrames=0;
document.addEventListener('visibilitychange',()=>{last=performance.now();dirty=true;slowFrames=sampleFrames=0;});
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed=(now-last)/1000;
  if(document.hidden||contextFailed){last=now;return;}
  // 絵の大きさを変えた直後は、必ず描く（描かずに1コマ飛ばすと、一瞬だけ黒く見えるため）
  if(!paused && !dirty && qualityMode==='eco' && elapsed<.031)return;
  if(!paused && !dirty && qualityMode==='auto' && elapsed<.014)return;
  let dt=Math.min(.05,Math.max(0,elapsed));last=now;
  if(!paused&&qualityMode==='auto'&&elapsed<.25){sampleFrames++;if(elapsed>.042)slowFrames++;if(sampleFrames>=120){if(slowFrames>65&&adaptiveScale>.65){adaptiveScale=Math.max(.65,adaptiveScale*.85);resize();}sampleFrames=slowFrames=0;}}
  if (paused) { if (!dirty) return; dt = 0; }
  dirty = false;
  dt *= speed;
  T += dt;
  const b = breath(T);
  if (T >= T_MAIN - 6) { stepWeather(dt); stepBolt(dt); stepStorm(dt); if (T >= T_MAIN) stepEpisode(); }
  cloudOff += dt * 0.025 * (1 + cur.wind * 5); leafPh += dt * (0.8 + cur.wind * 2.5);
  stepTouch(dt);
  if (dt > 0) stepDrops(T, T >= T_MAIN - 4 ? 1 : 0.9);
  try{render(T,b);}catch(e){contextFailed=true;noGL(L('映像の描画に失敗しました。静止した景色を表示しています。', 'The animation could not be drawn. A still scene is shown.'));return;}
  if (T > T_MAIN + 4 && !wxBtn.classList.contains('show')) { wxBtn.classList.add('show'); wxLabel.classList.add('show'); updateLabel(); }
  if (T >= T_MAIN && !skipBtn.classList.contains('hide')) skipBtn.classList.add('hide');
  const sec = Math.floor(T);
  if (sec !== lastTextAt) { lastTextAt = sec; updateText(); }
}
resize();
updateLabel();
requestAnimationFrame((n) => { last = n; requestAnimationFrame(frame); });
})();
