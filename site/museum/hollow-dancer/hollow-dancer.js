// 吉岡美術館 毒の棟 P-09「踊り続ける空っぽのおじさん」（新しく作り、絵柄を作り直し、
// 「からっぽ」に改めた題を、「踊り続ける空っぽのおじさん」に戻した展示）
// どこまでも平らな白い地面と、低すぎる地平線。空から吊られた蛍光灯が一本だけ灯り、その下で、
// 少し大きすぎる背広のおじさんが、少しずれた拍子で、いつまでも踊っている。顔は空っぽで、目は穴のよう。
// 光の粒の層（museum-paint）を外し、鉛筆と木炭で古い紙に描いたような絵にした。
// 輪郭は筆圧の強弱・かすれ・少しずれた二度描きの線、暗いところは斜線の重ね塗り、紙の目と繊維。
// 扉はたたくたびに同じおじさんを一人ずつ出し、画面がいっぱいになると、もう出さない。何人かが定期的に
// 走って逃げていくので、人数はちょうどよく保たれ、いつまでも続く。ときどき一人か二人の影だけが起きあがり、
// 頭を抱えて苦しむ（本人は踊りつづける）。
// 影は、ありえないほど長く、地平線の白い円（光）のほうへ伸び、本人より少し遅れて踊る。
// 絵はすべて手続き的に描く（WebGL のシェーダー1枚）。おじさんは関節のある骨組みを毎こま計算し、
// 部品ごとの平らな形を重ねて、線と鉛筆の調子で描く。
// 何も送らず、何も保存しない。音は使わない。明るさは何秒もかけてゆっくり変える（点滅・急な明るさの変化はしない）。
// stillness.js は読み込まない（この展示だけで動く）。
(function () {
  'use strict';
  const D = document;
  const B = D.body;
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  const L = (ja, en) => (EN ? en : ja);
  const $ = (id) => D.getElementById(id);
  const cv = $('scene');
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ease = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);

  // ---------------------------------------------------------------------
  // 画面の文字
  // ---------------------------------------------------------------------
  const notice = $('notice');
  let noticeT = 0;
  const showNotice = (msg, ms) => {
    if (!notice) return;
    notice.textContent = msg;
    notice.classList.add('on');
    clearTimeout(noticeT);
    noticeT = setTimeout(() => notice.classList.remove('on'), ms || 8000);
  };

  // ---------------------------------------------------------------------
  // シェーダー（白黒の印画紙のような、平らな絵）
  // ---------------------------------------------------------------------
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define NL __NL__
uniform vec2 uR; uniform float uT;
uniform vec4 uCam;            // f（焦点）, 地平線の高さ, 目の高さ, 1こまの大きさ
uniform vec4 uJ[24];          // おじさんの関節（足もとが原点、単位はメートル、z は手前が正）
uniform vec4 uS[12];          // 影の関節（少し遅れて踊る）。二つずつ詰めてある
uniform vec4 uS2[11];         // 頭を抱えて苦しむ影の関節（ときどき、一人か二人の影だけがこうなる）
uniform vec4 uHd;             // 頭の向き, うつむき, かしげ, 笑み
uniform vec4 uBod;            // 体の向き cos, 腕時計, 固まり, 伸び
uniform vec4 uFi; uniform vec4 uGi; uniform float uN; uniform vec4 uF[NL]; uniform vec4 uG[NL]; // 並ぶ人（と、扉・オルゴールの描く順番）：F=x,z,大きさ,濃さ  G=左右,見る,扉の子（8=扉、9=オルゴール）,本人
uniform vec4 uTube;           // 蛍光灯 x,y,z,明るさ
uniform vec4 uDoor;           // 扉 x,z,開き,中の白さ
uniform vec4 uBox;            // オルゴール x,z,ハンドルの角度
uniform vec4 uRip[6];         // 地面の輪 x,z,始まり,強さ
uniform vec4 uMood;           // 長押し, 伸び, 頭を抱える影の度合い, 見る
uniform vec4 uSh;             // 影の向き, 影の長さ, おじさんの x, z
uniform vec4 uGhost;          // 二重写しの顔 x,y,大きさ,濃さ
uniform vec4 uSky;            // 宙の階段 x,y,大きさ / 白い円の x
uniform vec4 uK[24];          // 鞄の人と、追いかける人の関節（ほかの人とは別の動き）
uniform vec4 uPp[14];         // 宙にばらまかれた書類：x,y（画面）,向き,大きさ
uniform vec4 uPq[14];         // 書類：回り（裏返ると負）,灰色の濃さ,反り,奥行き×20＋寝ている度合い
uniform vec4 uClk;            // 左上の時計：x,y,半径,濃さ
uniform vec4 uClkA;           // 時計の針：時,分,秒（角度）
uniform sampler2D uTx;        // 時計の文字盤（英語の文字）

`;
  const UTIL = `float FF,HY,CHh,PX;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){s+=a*vn(p);p=m*p;a*=.5;}return s;}
float sq(float x){return x*x;}
vec2 proj(vec3 P){return vec2(FF*P.x/P.z,HY+FF*(P.y-CHh)/P.z);}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float sdSeg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-9),0.,1.);return length(pa-ba*h);}
// 遠くに立つ、二本の細い柱（何のためのものかは、わからない）
vec3 poleAt(int k){float asp=uR.x/uR.y;float sx=k==0?-.38*asp:.42*asp;float Z=k==0?22.:46.;return vec3(sx*Z/FF,Z,k==0?5.2:6.);}
float sdBox(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cap(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-9),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float qd,qs;
void qe(vec2 p,vec2 a,vec2 b){vec2 e=b-a,w=p-a;vec2 c=w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.);qd=min(qd,dot(c,c));
  bvec3 k=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))qs=-qs;}
float quad(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){qd=dot(p-a,p-a);qs=1.;qe(p,a,b);qe(p,b,c);qe(p,c,d);qe(p,d,a);return qs*sqrt(qd);}
float pent(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d,vec2 e){qd=dot(p-a,p-a);qs=1.;qe(p,a,b);qe(p,b,c);qe(p,c,d);qe(p,d,e);qe(p,e,a);return qs*sqrt(qd);}
// ---- 鉛筆：筆圧の強弱・かすれ・重ね描き（定規で引いたような、太さの一定な線にしない） ----
vec2 PG;                      // 紙の目の座標（画面の画素に固定）
float TO;                     // 紙の目（1画素に一度だけ計算して、線や斜線で使い回す）
float tooth(){vec2 r=rot(PG,.5);return vn(r*vec2(.22,.7))*.6+vn(r*vec2(.6,1.2)+9.)*.4;}
// n：筆圧のゆらぎを測る座標、d：線の中心からの距離（画面の単位）、w：基本の太さ、sd：線ごとのたね
float pen(vec2 n,float d,float w,float sd){
  float pr=.45+.85*vn(n+sd*3.1);                          // 筆圧：ゆっくり強くなったり弱くなったり
  float a=smoothstep(w*pr+PX*.5,w*pr*.2,abs(d));
  float o=w*(1.2+1.6*(vn(n*.7+sd*1.7)-.5));               // 重ね描き：少しずれた、もう一本
  float a2=smoothstep(w*.75+PX*.4,w*.1,abs(d-o))*.55*smoothstep(.3,.62,vn(n*.9+sd*2.3));
  float sk=smoothstep(.16,.36,vn(n*1.7+sd*5.3));          // ところどころ、かすれて切れる
  float g=smoothstep(.28,.62,TO);                    // 紙の目に、黒が乗りきらない
  return clamp(max(a,a2)*(.4+.6*g)*(.3+.7*sk)*(.5+.5*pr),0.,1.);
}
// 鉛筆の斜線（ハッチング）：一本ずつ長さと濃さが違い、端は抜ける
float hatch(vec2 p,float ang,float fr,float sd){
  vec2 r=rot(p,ang)*fr;
  r.x+=.9*(vn(r*vec2(.035,.05)+sd)-.5);
  float id=floor(r.x),f=fract(r.x)-.5;
  float pr=.35+.65*h1(vec2(id,sd));
  float ln=smoothstep(.12+.13*pr,.02,abs(f));
  float v=r.y*.028+h1(vec2(id,sd+4.));float sg=fract(v);
  ln*=smoothstep(0.,.1,sg)*smoothstep(1.,.82,sg)*step(.22,h1(vec2(id+floor(v)*7.,sd+9.)));
  return ln*pr*(.55+.45*smoothstep(.25,.6,TO));
}
`;
  const FACE = `// ---- 顔：だ円の頭の中の座標 h（-1..1）。目は底のない穴、口は笑っているようで笑っていない ----
float faceTone(vec2 h,float yaw,float pit,float sm,float lk){
  float r=length(h);
  float cy=cos(yaw),sy=sin(yaw);
  float t=.82-.3*pow(clamp(r,0.,1.),3.)+.05*h.y;
  t-=.06*(vn(h*6.+3.)-.5)+.03*(vn(h*19.)-.5);
  float fr=smoothstep(-.3,.35,cy);
  for(int k=0;k<2;k++){
    float sd=k==0?-1.:1.;
    float th=yaw+sd*.5;
    float vis=smoothstep(0.,.35,cos(th))*fr;
    vec2 ec=vec2(sin(th)*.93,.06-.4*sin(pit));
    vec2 e=(h-ec)/vec2(.23*max(cos(th),0.)+.04,.12);
    e.y+=.3*max(e.x*sd,0.)-.12*e.x*e.x;
    float de=length(e)-1.;
    t-=.3*vis*exp(-max(de,0.)*.9)*(.75+.25*vn(h*9.));
    vec2 bg=(h-ec-vec2(0.,-.2))/vec2(.2*max(cos(th),0.)+.04,.07);
    t-=.09*vis*smoothstep(.3,0.,abs(length(bg)-1.))*step(h.y,ec.y-.12);
    float hole=smoothstep(.1,-.2,de+(vn(h*23.+float(k)*7.)-.5)*.35);
    t=mix(t,.012,hole*vis);
    t+=.22*lk*vis*smoothstep(.16,.04,length(e-vec2(.1*sd,.05)));
    t-=.08*vis*exp(-(sq((h.x-ec.x*1.15)/.22)+sq((h.y+.28)/.16)));
  }
  float nx=sin(yaw)*.9,nv=smoothstep(-.1,.4,cy);
  t-=.09*nv*exp(-sq((h.x-nx-.07*sign(sy+1e-3))/.05))*smoothstep(.1,-.05,h.y)*smoothstep(-.42,-.25,h.y);
  t-=.12*nv*exp(-(sq((h.x-nx)/.13)+sq((h.y+.34)/.045)));
  float mv=smoothstep(0.,.3,cy);
  float mx=sin(yaw)*.85,w=.36*cy+.02;
  float u=(h.x-mx)/w;
  float yl=-.54-.35*sin(pit)+.012*u*u+sm*.09*pow(abs(u),6.);
  float ml=mv*smoothstep(.034,.01,abs(h.y-yl))*smoothstep(1.04,.8,abs(u))*(.75+.25*vn(h*30.));
  t=mix(t,.13,ml);
  t-=.05*mv*smoothstep(.1,.0,abs(h.y-yl+.07))*smoothstep(.9,.3,abs(u));
  for(int k=0;k<2;k++){
    float yy=.34+.09*float(k)+.07*sq(h.x-sy*.4);
    t-=.045*fr*smoothstep(.022,0.,abs(h.y-yy))*smoothstep(.5,.15,abs(h.x-sy*.4));
  }
  float hx=h.x-sy*.35;
  float hl=mix(-.62,.26+.52*(1.-hx*hx),smoothstep(-.12,.25,cy));
  float hm=smoothstep(hl-.04,hl+.07,h.y+(vn(h*13.)-.5)*.14);
  float strand=smoothstep(.34,.5,abs(fract(h.y*10.+h.x*1.2+vn(h*4.)*.5)-.5));
  float thin=smoothstep(.5,.95,h.y)*smoothstep(-.2,.6,cy)*.65;
  t=mix(t,mix(.3,.22,strand)+.05*(vn(h*20.)-.5),hm*(1.-thin*(1.-strand)));
  return clamp(t,0.,1.);
}

`;
  const MASK = `// ---- 影のための、簡単な形（関節だけ） ----
// ag=1 のときは、頭を抱えて苦しむ影（本人は踊っているのに）
float figMask(vec2 q,float ag){
  vec4 SS[11];for(int i=0;i<11;i++)SS[i]=ag>.5?uS2[i]:uS[i];
  vec2 j0=SS[0].xy,j1=SS[0].zw,j2=SS[1].xy,j3=SS[1].zw,j4=SS[2].xy,j5=SS[2].zw,j6=SS[3].xy,j7=SS[3].zw,j8=SS[4].xy,j9=SS[4].zw,j10=SS[5].xy,j11=SS[5].zw;
  vec2 j12=SS[6].xy,j13=SS[6].zw,j14=SS[7].xy,j15=SS[7].zw,j16=SS[8].xy,j17=SS[8].zw,j18=SS[9].xy,j19=SS[9].zw,j20=SS[10].xy,j21=SS[10].zw;
  float d=min(cap(q,j12,j13,.1,.09),cap(q,j13,j14,.09,.1));d=min(d,cap(q,j14,j15,.05,.04));
  d=min(d,min(cap(q,j16,j17,.1,.09),cap(q,j17,j18,.09,.1)));d=min(d,cap(q,j18,j19,.05,.04));
  d=min(d,quad(q,j4,j8,j21,j20)-.07);
  d=min(d,min(cap(q,j4,j5,.084,.072),cap(q,j5,j6,.072,.084)));d=min(d,min(cap(q,j6,j7,.03,.042),cap(q,j7,j7+(j7-j6)*.42,.042,.01)));
  d=min(d,min(cap(q,j8,j9,.084,.072),cap(q,j9,j10,.072,.084)));d=min(d,min(cap(q,j10,j11,.03,.042),cap(q,j11,j11+(j11-j10)*.42,.042,.01)));
  d=min(d,cap(q,j1,j2,.05,.045));
  d=min(d,(length((q-j3)/vec2(.1,.128))-1.)*.1);
  return d;
}

`;
  // 絵は5枚の小さなシェーダーに分けて描く（1枚の大きなシェーダーで画面の全部の点に全員ぶんを計算すると、
  // パソコンによっては画面ごと固まるため）。地面と空 → 奥の人から順に、その人のいる四角だけ → 最後に光と紙の仕上げ
  const SRC = {
    bg: `${HEAD}${UTIL}${MASK}// ---- 地面：どこまでも平らな、白っぽい石灰の地面 ----
float groundT(vec2 p){
  float dd=HY-p.y;
  float Z=FF*CHh/max(dd,1e-4),X=p.x*Z/FF;
  float g=mix(.66,.37,smoothstep(0.,.42,dd));
  g+=.055*(fbm(vec2(p.x*3.2,p.y*44.)+3.)-.5)+.03*(vn(vec2(X*.8,Z*.22))-.5);
  g+=.025*(vn(vec2(p.x*60.,p.y*9.))-.5)*smoothstep(.0,.2,dd);
  g+=.09*exp(-dd*70.);
  vec3 tb=uTube.xyz;
  g+=(1.-g)*.3*uTube.w*exp(-(sq(X-tb.x)+sq(Z-tb.z))*.5);
  // 地面の輪（石なのに、水のように揺れる）
  float rip=0.;vec2 dis=vec2(0.);
  for(int i=0;i<6;i++){
    vec4 r=uRip[i];
    float age=uT-r.z;
    if(r.w<=0.||age<0.)continue;
    vec2 v=vec2(X,Z)-r.xy;float dl=length(v);float R=age*.85;
    float fade=exp(-age*.2)*r.w*smoothstep(0.,.6,age);
    float x=(dl-R)*5.5;float w=exp(-x*x)*fade;
    float s=sin((dl-R)*24.);
    rip+=s*w;dis+=v/max(dl,1e-3)*s*w*.05;
  }
  g+=rip*.07;
  g-=.13*smoothstep(.55,.95,rip);
  vec2 Wp=vec2(X,Z)+dis;
  float dxw=uSh.x,k=uSh.y;
  float sh=0.;
  for(int i=0;i<NL;i++){
    vec4 F=uF[i];vec4 G=uG[i];
    if(F.w<.01||G.z>1.5)continue;
    float fs=abs(F.z),ag=step(F.z,0.);
    float ly=(Wp.y-F.y)/(k*fs);
    float lx=(Wp.x-F.x-dxw*(Wp.y-F.y))/fs*G.x;
    if(ag>.5){
      // 苦しむ影は、地面から起きあがる：足もとから、起きあがった影の足もとへ、暗いすじがつながる
      vec2 an=F.xy+vec2(.55,.5)*fs,v=Wp-F.xy,e=an-F.xy;
      float hh=clamp(dot(v,e)/dot(e,e),0.,1.);
      float cn=smoothstep(.2*fs,.05*fs,length(v-e*hh))*uMood.z;
      cn=max(cn,smoothstep(.36*fs,.1*fs,length((Wp-an)*vec2(1.,1.8)))*uMood.z);
      sh=max(sh,cn*F.w*.9);
    }
    if(ly<-.06||ly>2.6)continue;
    if(abs(lx)>1.3)continue;
    float soft=.012+.035*max(ly,0.);
    float m;
    if(G.w<2.5&&(abs(G.w-1.)<.5||F.y<13.)){float d=figMask(vec2(lx,ly),0.);m=smoothstep(soft,-soft,d+(vn(vec2(lx*9.,ly*5.))-.5)*soft*1.4);}
    else m=smoothstep(.24,.12,abs(lx))*smoothstep(1.9,1.4,ly)*step(0.,ly)*.85;
    m*=1.-.92*ag*uMood.z;  // 長い影は、起きあがったぶんだけ地面から消える
    sh=max(sh,m*F.w*(.55+.45*exp(-ly*.6)));
  }
  {
    float Dz=uDoor.y;float ly=(Wp.y-Dz)/k;float lx=Wp.x-uDoor.x-dxw*(Wp.y-Dz);
    float soft=.015+.035*max(ly,0.);
    float outer=max(max(abs(lx)-.53,ly-2.13),-ly);
    float inner=max(abs(lx)-.45,ly-2.05);
    float m=smoothstep(soft,-soft,outer)*(1.-smoothstep(soft,-soft,inner)*clamp(uDoor.z*1.6,0.,1.)*.45);
    sh=max(sh,m*(.55+.45*exp(-ly*.6)));
    float dz=Dz-Wp.y;
    if(dz>0.){float wd=.45+.3*dz;
      g+=(1.-g)*uDoor.w*.6*smoothstep(wd,wd-.2,abs(Wp.x-uDoor.x+.1))*exp(-dz*.4)*smoothstep(0.,.2,dz)*clamp(uDoor.z*1.5,0.,1.);}
  }
  {
    float ly=(Wp.y-uBox.y)/k;float lx=Wp.x-uBox.x-dxw*(Wp.y-uBox.y);
    float soft=.01+.03*max(ly,0.);
    sh=max(sh,smoothstep(soft,-soft,max(max(abs(lx)-.13,ly-.17),-ly))*.5*exp(-ly*16.));
  }
  for(int j=0;j<2;j++){
    vec3 pl=poleAt(j);float ly=(Wp.y-pl.y)/k;float lx=Wp.x-pl.x-dxw*(Wp.y-pl.y);
    float soft=.02+.02*max(ly,0.);
    float pw=.45+.03*max(ly,0.);sh=max(sh,smoothstep(pw+soft,pw-soft,abs(lx))*step(0.,ly)*smoothstep(pl.z,pl.z-.4,ly)*.7);
  }
  float cs=exp(-(sq(Wp.x-uSh.z)*4.5+sq(Wp.y-uSh.w)*8.));
  g*=1.-.42*cs;
  // 影は、鉛筆の斜線を重ねて塗ったように
  float h0=hatch(p,.38,150.,2.);
  float hs=h0*.6+hatch(p,-.95,135.,5.)*.4*smoothstep(.4,.8,sh);
  g*=1.-sh*(.5+.24*hs);
  g-=.05*h0*smoothstep(.0,.3,sh)*(1.-sh);
  return g;
}

// ---- 空：低い地平線、木炭でこすったような雲、光の方へ伸びる影の行き先にある白い円 ----
float skyT(vec2 p){
  float h=p.y-HY;
  float t=mix(.72,.1,pow(clamp(h/.6,0.,1.),.5));
  // 低く平たい雲の層：上の縁は光り、下はこすったように暗い
  vec2 cq=vec2(p.x*.9+uT*.0035,p.y*4.6);
  float c=fbm(cq+vec2(0.,3.))*.65+fbm(cq*2.6+1.7)*.35;
  float band=smoothstep(.04,.12,h)*smoothstep(.5,.2,h);
  float cl=smoothstep(.52,.66,c)*band;
  float rim=smoothstep(.52,.66,c)-smoothstep(.52,.66,fbm(cq+vec2(0.,3.08))*.65+fbm(cq*2.6+vec2(1.7,1.82))*.35);
  t=mix(t,t+.2,cl);
  t+=.12*max(rim,0.)*band;
  t-=.1*smoothstep(.45,.7,fbm(cq*1.7+5.))*smoothstep(.06,.35,h);
  // 木炭で斜めにこすった跡
  t+=.035*(vn(rot(p,.5)*vec2(9.,120.))-.5)*smoothstep(.02,.2,h);
  t+=.03*(vn(vec2(p.x*2.,p.y*70.))-.5)*smoothstep(.0,.15,h);
  // 地平線に並ぶ、同じ形の扉（すき間から白い光）
  float sp=.083;float id=floor((p.x+.013)/sp);
  float lx=p.x+.013-(id+.5)*sp+(h1(vec2(id,2.))-.5)*.028;
  float hg=.011+.004*h1(vec2(id,5.)),wd=.0038;
  float inD=step(abs(lx),wd)*step(p.y,HY+hg)*step(HY-.001,p.y)*step(.35,h1(vec2(id,11.)));
  float op=.15+.5*h1(vec2(id,8.));
  t=mix(t,.36,inD);
  t=mix(t,.9,inD*step(wd*(1.-2.*op),lx));
  // 白い円：影はみな、この光のほうへ伸びている
  vec2 dc=vec2(uSky.w,HY+.046);
  float dr=length(p-dc),R=.031;
  t+=(1.-t)*(.35*exp(-dr/.05)+.14*exp(-dr/.2));
  t-=.1*exp(-sq((dr-R-.007)/.005));
  t=mix(t,.985,smoothstep(R+PX*1.2,R-PX*1.2,dr));
  // 宙に浮かんで、どこにも着かない階段
  vec2 sc=uSky.xy+vec2(sin(uT*.021)*.03,sin(uT*.033)*.008);float sz=uSky.z;
  vec2 s=rot((p-sc)/sz,.08);
  if(abs(s.x)<1.3&&abs(s.y)<1.1){
    float n=7.;float u=(s.x+1.)*.5*n;float i=floor(u);
    float top=-.62+(i+1.)*(1.24/n);
    float bot=-.62+u*(1.24/n)-.3;
    float ins=step(0.,u)*step(u,n)*step(s.y,top)*step(bot,s.y);
    float lwS=max(PX/sz*1.3,.012);
    float hatch=smoothstep(.3,.5,abs(fract(s.y*34.+vn(s*6.)*.6)-.5));
    float st=.27+.06*hatch-.05*smoothstep(.0,.3,top-s.y);
    st=mix(st,.62,smoothstep(.05,.0,top-s.y));
    float edge=min(min(abs(s.y-top),abs(s.y-bot)),abs(fract(u)-0.)*(2./n));
    st=mix(st,.08,smoothstep(lwS,0.,edge)*.8);
    t=mix(t,st,ins*.92);
  }
  return t;
}

void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
  FF=uCam.x;HY=uCam.y;CHh=uCam.z;PX=uCam.w;
  PG=gl_FragCoord.xy/max(1.,uR.y/760.);TO=tooth();
  float t;
  if(p.y<HY){t=groundT(p);}else{t=skyT(p);}
  float hb=smoothstep(PX*1.5,-PX*1.5,p.y-HY);
  if(abs(p.y-HY)<PX*2.)t=mix(skyT(p),groundT(p-vec2(0.,PX*2.)),hb);
  for(int j=0;j<2;j++){
    vec3 pl=poleAt(j);vec2 b=proj(vec3(pl.x,0.,pl.y));float sc=FF/pl.y;
    float w=max(.07*sc,PX*.9);
    float on=smoothstep(w+PX,w-PX,abs(p.x-b.x))*step(b.y,p.y)*step(p.y,b.y+pl.z*sc);
    float cb=smoothstep(PX*1.5,0.,abs(p.y-b.y-pl.z*sc*.93))*step(abs(p.x-b.x),.45*sc);
    t=mix(t,.2,max(on,cb)*.85);
  }
  t+=(h1(gl_FragCoord.xy+.5)-.5)/255.;
  gl_FragColor=vec4(vec3(clamp(t,0.,1.)),1.);
}`,
    fig: `${HEAD}${UTIL}${FACE}// ---- おじさん：部品ごとの形を重ね、いちばん手前の部品で塗る ----
float bZ,bD,bT,bId,uD;
void put(float d,float z,float t,float id){uD=min(uD,d);if(d<0.&&z>bZ){bZ=z;bD=d;bT=t;bId=id;}}
void leg(vec2 q,vec4 hp,vec4 kn,vec4 an,vec4 to,float wob){
  float d=smin(cap(q,hp.xy,kn.xy,.092,.078),cap(q,kn.xy,an.xy,.076,.094),.06);
  float z=(hp.z+an.z)*.5;
  put(cap(q,an.xy+vec2(0.,-.03),to.xy,.05,.038)+wob*.4,z-.05,.06,3.);
  put(d+wob,z,.21,1.);
}
void arm(vec2 q,vec4 sh,vec4 el,vec4 wr,vec4 hd,float wob){
  float d=smin(cap(q,sh.xy,el.xy,.07,.06),cap(q,el.xy,wr.xy,.058,.072),.045);
  float z=(sh.z+wr.z)*.5+.04;
  // 手：丸いだけでなく、先が少しとがる
  vec2 tip=hd.xy+(hd.xy-wr.xy)*.42;
  put(smin(cap(q,wr.xy,hd.xy,.024,.033),cap(q,hd.xy,tip,.033,.007),.014)+wob*.3,z-.004,.62,7.);
  put(d+wob,z,.18,6.);
}
// 布のしわ：関節のそばに、短く曲がった線を数本
float crease(vec2 q,vec2 c,vec2 dir,float w,float n,float sp){
  vec2 nd=vec2(-dir.y,dir.x);vec2 r=q-c;float a=dot(r,dir),b=dot(r,nd);
  float m=0.;
  for(int i=0;i<3;i++){float fi=float(i);if(fi>=n)break;
    float y=a-.012-fi*sp-.45*b*b/w;
    m=max(m,smoothstep(.0042,.001,abs(y))*smoothstep(w,w*.25,abs(b+.01*fi))*(1.-fi*.25));}
  return m;
}
// 輪郭の向きを知るための、簡単な形（いま踊っている姿）
float figD(vec2 q){
  float d=min(cap(q,uJ[12].xy,uJ[13].xy,.092,.078),cap(q,uJ[13].xy,uJ[14].xy,.076,.094));
  d=min(d,min(cap(q,uJ[16].xy,uJ[17].xy,.092,.078),cap(q,uJ[17].xy,uJ[18].xy,.076,.094)));
  d=min(d,quad(q,uJ[4].xy,uJ[8].xy,uJ[21].xy,uJ[20].xy)-.07);
  d=min(d,min(cap(q,uJ[4].xy,uJ[5].xy,.07,.06),cap(q,uJ[5].xy,uJ[6].xy,.058,.072)));
  d=min(d,min(cap(q,uJ[8].xy,uJ[9].xy,.07,.06),cap(q,uJ[9].xy,uJ[10].xy,.058,.072)));
  d=min(d,(length((q-uJ[3].xy)/vec2(.1,.128))-1.)*.1);
  return d;
}
vec3 fig(vec2 q,float pxl,float lk,float isMain,float bag){
  bZ=-99.;bD=0.;bT=0.;bId=-1.;uD=9.;
  float wob=(vn(q*26.+7.)-.5)*.0045+(vn(q*120.)-.5)*.002;
  leg(q,uJ[12],uJ[13],uJ[14],uJ[15],wob);
  leg(q,uJ[16],uJ[17],uJ[18],uJ[19],wob);
  vec2 sA=uJ[4].xy,sB=uJ[8].xy,sd=sA-sB;float sl=length(sd);vec2 so=sl>1e-4?sd/sl:vec2(1.,0.);
  vec2 nb=mix(uJ[1].xy,uJ[2].xy,.18);
  float dj=pent(q,sA+so*.025-vec2(0.,.015),nb,sB-so*.025-vec2(0.,.015),uJ[21].xy,uJ[20].xy)-.045;
  put(dj+wob,uJ[1].z+.02,.22,5.);
  arm(q,uJ[4],uJ[5],uJ[6],uJ[7],wob);
  arm(q,uJ[8],uJ[9],uJ[10],uJ[11],wob);
  put(cap(q,mix(uJ[1].xy,uJ[2].xy,.4),uJ[2].xy,.043,.04)+wob*.3,uJ[1].z-.06,.52,8.);
  put(cap(q,mix(uJ[1].xy,uJ[2].xy,.12),mix(uJ[1].xy,uJ[2].xy,.3),.052,.048)+wob*.3,uJ[1].z-.055,.86,12.);
  // ビジネス鞄：手に提げる（bag=1）／足もとに置いて口が開いている（bag=2）
  if(bag>.5){
    vec2 hh=uJ[7].xy;float hz=uJ[6].z+.09;
    vec2 bc=bag>1.5?vec2(.34,.11):hh+vec2(.0,-.15);
    if(bag>1.5)hz=-.2;
    float bd=sdBox(q-bc,vec2(.17,.11))-.012;
    put(bd+wob*.5,hz,.1,13.);
    if(bag<1.5)put(abs(length((q-hh-vec2(0.,-.035))/vec2(1.,.75))-.045)-.009,hz+.01,.08,14.);
    else put(sdBox(rot(q-bc-vec2(-.05,.15),.5),vec2(.16,.012))-.004,hz+.01,.12,13.);
  }
  if(isMain>.5&&uBod.y>.05){vec2 wc=mix(uJ[6].xy,uJ[7].xy,.22);put(length(q-wc)-.04*sqrt(uBod.y),uJ[6].z+.1,.94,11.);}
  vec2 hq=rot(q-uJ[3].xy,-uHd.z)/vec2(.1,.128);
  float yaw=mix(uHd.x,0.,lk),pit=mix(uHd.y,.1,lk);
  put((length(hq)-1.)*.1+wob*.25,50.,.8,9.);
  for(int k=0;k<2;k++){
    float sdn=k==0?-1.:1.;float th=yaw+sdn*1.5708;float c=cos(th);
    vec2 e=(hq-vec2(sin(th)*.96,-.04))/vec2(.1+.08*max(c,0.),.24);
    put((length(e)-1.)*.01,c>.25?50.5:49.5,.5,10.);
  }
  if(bId<0.&&uD>pxl*2.5)return vec3(0.,0.,exp(-uD/.05));
  float fz=(vn(q*70.)-.5)*.007+(h1(q*900.)-.5)*.004;
  float aa=smoothstep(pxl*1.6+.004,-pxl*1.4,uD+wob*.3+fz);
  if(bId<0.)return vec3(.07,aa,1.);
  float t=bT;
  float lw=max(.0055,pxl*1.5)*(.8+.4*vn(q*18.));
  if(bId<7.)t+=.07*(fbm(q*7.+3.)-.5)+.03*(vn(q*40.)-.5);
  float hv=smoothstep(.008,.0035,pxl);
  if(bId<7.){
    // 鉛筆の斜線を重ねて塗った背広（一本ずつ長さと濃さが違う）
    t+=.08*hv;
    t-=.15*hatch(q,.78,80.,bId)*hv*(.45+.55*vn(q*3.+1.));
    t-=.1*hatch(q,-.62,95.,bId+5.)*hv*smoothstep(.4,.7,vn(q*2.2+4.));
    t+=.06*(vn(rot(q,.3)*vec2(9.,70.))-.5);
    float cr=0.;
    if(bId==1.){
      cr=max(crease(q,uJ[14].xy+vec2(0.,.02),vec2(0.,1.),.075,3.,.032),crease(q,uJ[18].xy+vec2(0.,.02),vec2(0.,1.),.075,3.,.032));
      cr=max(cr,max(crease(q,uJ[13].xy,normalize(uJ[12].xy-uJ[13].xy+1e-5),.05,2.,.03),crease(q,uJ[17].xy,normalize(uJ[16].xy-uJ[17].xy+1e-5),.05,2.,.03)));
    }
    if(bId==6.){
      cr=max(crease(q,uJ[5].xy,normalize(uJ[4].xy-uJ[5].xy+1e-5),.05,2.,.028),crease(q,uJ[9].xy,normalize(uJ[8].xy-uJ[9].xy+1e-5),.05,2.,.028));
      cr=max(cr,max(crease(q,uJ[6].xy,normalize(uJ[5].xy-uJ[6].xy+1e-5),.065,2.,.03),crease(q,uJ[10].xy,normalize(uJ[9].xy-uJ[10].xy+1e-5),.065,2.,.03)));
    }
    t=mix(t,.05,cr*.55*smoothstep(.012,.004,pxl));
  }
  if(bId==5.){
    float cyB=uBod.x;
    vec2 cl=uJ[22].xy,bl=uJ[23].xy;
    float fv=smoothstep(.05,.35,cyB);
    float tv=(cl.y-q.y)/max(cl.y-bl.y,.05);
    float cx=mix(cl.x,bl.x,clamp(tv,0.,1.));
    float w=.088*(1.-tv)*max(cyB,0.);
    w=max(w,.088*max(cyB,0.)*step(tv,0.));
    float inV=step(-.6,tv)*step(tv,1.)*smoothstep(.004,-.004,abs(q.x-cx)-w);
    float tie=smoothstep(.004,-.002,abs(q.x-cx)-(.014+.01*max(tv,0.)+.012*smoothstep(.13,0.,tv))*max(cyB,0.))*step(tv,.93)*step(-.08,tv);
    float st=mix(.9-.12*smoothstep(-.01,.0,abs(q.x-cx)-w+.012),.07,tie);
    t=mix(t,st,inV*fv);
    t=mix(t,.05,fv*smoothstep(lw*1.2,0.,abs(abs(q.x-cx)-w))*step(-.02,tv)*step(tv,1.1)*.8);
    t=mix(t,.06,fv*smoothstep(.017,.011,length(q-bl-vec2(0.,-.07))));
    float pk=smoothstep(lw,0.,abs(q.y-(uJ[0].y-.07)))*step(abs(abs(q.x-mix(uJ[20].x,uJ[21].x,.5))-.13*abs(cyB)),.06);
    t=mix(t,.05,pk*.7);
    // ボタンの下で前身ごろが左右に開き、ズボンがのぞく
    vec2 bt=bl+vec2(0.,-.07);
    float cut=(bt.y-q.y)*.55*max(cyB,0.)+.004;
    float inCut=fv*step(q.y,bt.y)*smoothstep(.004,-.004,abs(q.x-bt.x)-cut);
    t=mix(t,.15+.05*(vn(q*30.)-.5),inCut);
    t=mix(t,.05,fv*step(q.y,bt.y)*smoothstep(lw*1.1,0.,abs(abs(q.x-bt.x)-cut))*.75);
    // 大きすぎる上着が、脇の下からたるんで落ちる
    for(int k=0;k<2;k++){float sx=mix(uJ[1].x,uJ[0].x,.5)+(k==0?-1.:1.)*.16*abs(cyB);
      t-=.05*exp(-sq((q.x-sx-.02*sin(q.y*9.))/.022))*smoothstep(uJ[1].y-.05,uJ[1].y-.25,q.y);}
    float bv=smoothstep(-.05,-.35,cyB);
    t=mix(t,.06,bv*smoothstep(lw,0.,abs(q.x-mix(uJ[1].x,uJ[0].x,.6)))*step(q.y,uJ[1].y-.05)*.7);
  }
  if(bId==9.)t=faceTone(hq,yaw,pit,uHd.w,lk);
  if(bId==10.)t=.5-.12*smoothstep(.9,.2,length((hq-vec2(sign(hq.x)*.96,-.04))/vec2(.12,.24)))+.04*(vn(hq*12.)-.5);
  if(bId==13.){t=.1+.05*(vn(q*40.)-.5)+.04*smoothstep(.3,.5,abs(fract(q.y*30.)-.5));}
  if(bId==14.)t=.08;
  if(bId==11.){float wr=length(q-mix(uJ[6].xy,uJ[7].xy,.22));t=mix(.97,.6,smoothstep(.012,.032,wr));t=mix(t,.06,smoothstep(.006,.0,abs(wr-.031))*.9);}
  // 白い円のほうからの逆光：輪郭の片側だけが、にじむように光る
  if(pxl<.009||(isMain>.5&&pxl<.02)){
    float e=.012;float d0=figD(q);
    vec2 n=vec2(figD(q+vec2(e,0.))-d0,figD(q+vec2(0.,e))-d0);n/=max(length(n),1e-5);
    float rim=smoothstep(.045,.0,-uD)*smoothstep(-.2,.9,dot(n,normalize(vec2(1.,.35))));
    t+=(1.-t)*.5*rim*(.6+.4*vn(q*30.));
  }
  // 輪郭は鉛筆の線：筆圧の強弱、かすれ、少しずれた二度描き
  float ink=pen(q*7.,-bD+wob*.4-lw*.75,lw*.8,bId*1.3);
  t=mix(t,bId>8.5&&bId<10.5?.25:.05,ink*(bId>8.5&&bId<10.5?.6:.78));
  return vec3(clamp(t,0.,1.),aa,1.);
}

void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
  FF=uCam.x;HY=uCam.y;CHh=uCam.z;PX=uCam.w;
  PG=gl_FragCoord.xy/max(1.,uR.y/760.);TO=tooth();
  vec4 F=uFi,G=uGi;float fs=abs(F.z),sc=FF*fs/F.y;
  if(G.z>1.5){
    vec2 db=proj(vec3(uDoor.x,0.,uDoor.y));float dsc=FF/uDoor.y;vec2 dl=(p-db)/dsc;
    float inD=step(sdBox(dl-vec2(0.,1.025),vec2(.45,1.025)),0.)*step(-.45+.9*cos(uDoor.z)+.01,dl.x)*clamp(uDoor.z*1.6,0.,1.);
    if(inD<.5)discard;
  }
  vec2 q=(p-proj(vec3(F.x,0.,F.y)))/sc;q.x*=G.x;
  float bag=abs(G.w-2.)<.5||abs(G.w-4.)<.5?1.:abs(G.w-5.)<.5?2.:0.;
  vec3 r=fig(q,PX/sc,G.y,step(abs(G.w-1.),.5),bag);
  if(G.z>1.5){float wd=clamp(G.z-2.,0.,1.);r.x=mix(r.x,.985,wd*wd);}
  float al=r.y*F.w,a=(1.-.07*r.z*F.w*(1.-r.y))*(1.-al);
  gl_FragColor=vec4(vec3(r.x*al),1.-a);
}`,
    prop: `${HEAD}${UTIL}vec2 M(vec2 t,float c,float k){return t*(1.-k)+c*k;}
void put2(vec2 t){float b=t.x,a=t.y-t.x;if(b<0.){a+=b;b=0.;}gl_FragColor=vec4(vec3(b),clamp(1.-a,0.,1.));}
// 角から少しはみ出す、手で引いた一辺（l：その物の座標、sc：画面での大きさ、e：はみ出し）
// いくつもの辺のうち、いちばん近い一辺だけを鉛筆で引く（線ごとに筆圧のたねは違う。重い線の計算は一度だけ）
float eD,eS,eK;vec2 eN;
void edge(vec2 l,vec2 a,vec2 b,float e,float sc,float sd,float k){
  vec2 dv=b-a;float L=max(length(dv),1e-4);dv/=L;vec2 nv=vec2(-dv.y,dv.x);
  vec2 a2=a-dv*e*(.3+.9*h1(vec2(sd,1.)))+nv*e*.25*(h1(vec2(sd,2.))-.5);
  vec2 b2=b+dv*e*(.2+.9*h1(vec2(sd,3.)))+nv*e*.25*(h1(vec2(sd,4.))-.5);
  float d=sdSeg(l,a2,b2)*sc;
  if(d<eD){eD=d;eS=sd;eK=k;eN=l*(3./max(L,.05));}
}

${MASK}// ---- 扉：平らな地面に一枚だけ立つ。開くと、中はまっ白 ----
// 鉛筆で描いた扉：枠も板も、斜線を重ねて塗り、輪郭は角から少しはみ出す二度描きの線
vec2 drawDoor(vec2 p,vec2 t){
  vec2 b=proj(vec3(uDoor.x,0.,uDoor.y));float sc=FF/uDoor.y;
  vec2 l=(p-b)/sc;float lw=max(.0017,PX*1.3);
  float ang=uDoor.z,gw=uDoor.w,ca=cos(ang),sa=sin(ang);
  float ex=-.45+.9*ca;
  float op=clamp(ang*1.5,0.,1.);
  vec2 dd=max(abs(l-vec2((ex+.45)*.5,1.025))-vec2(max((.45-ex)*.5,0.),1.025),0.);
  t+=(1.-t)*gw*op*(.5*exp(-length(dd)/.3)+.15*exp(-length(dd)/1.2));
  if(abs(l.x)>.8||l.y<-.12||l.y>2.4)return t;
  float fD=sdBox(l-vec2(0.,1.065),vec2(.53,1.065));
  float iD=sdBox(l-vec2(0.,1.025),vec2(.45,1.025));
  // 枠：二方向の斜線を重ねて塗る（ところどころ紙の白が残る）
  float fh=.5-.3*hatch(p,.95,140.,11.)-.22*hatch(p,-.55,125.,12.)+.05*(vn(l*14.)-.5);
  t=M(t,fh,step(fD,0.));
  // 中：閉じているときは、鉛筆を何度も重ねた黒。開くと、まっ白
  float dk=.44-.24*hatch(p,.95,140.,13.)-.2*hatch(p,-.55,140.,14.)-.16*hatch(p,1.5,120.,15.);
  t=M(t,mix(dk,.985,gw),step(iD,0.));
  // 枠の輪郭（外と内）：一辺ずつ、角から少しはみ出して引く
  eD=9.;eS=0.;eK=1.;eN=vec2(0.);
  edge(l,vec2(-.53,0.),vec2(.53,0.),.07,sc,21.,1.);
  edge(l,vec2(.53,0.),vec2(.53,2.13),.07,sc,22.,1.);
  edge(l,vec2(.53,2.13),vec2(-.53,2.13),.07,sc,23.,1.);
  edge(l,vec2(-.53,2.13),vec2(-.53,0.),.07,sc,24.,1.);
  edge(l,vec2(-.45,2.05),vec2(.45,2.05),.05,sc,25.,.8);
  edge(l,vec2(.45,2.05),vec2(.45,0.),.05,sc,26.,.8);
  edge(l,vec2(-.45,0.),vec2(-.45,2.05),.05,sc,27.,.8);
  t=M(t,.07,pen(eN,eD,lw,eS)*eK*.92);
  // 扉の板：開いた角度だけ、手前へ振れる
  float u=(l.x+.45)/max(.9*ca,1e-3);
  float top=2.05+.16*sa*u,bot=-.04*sa*u;
  float pD=max(max(-(l.x+.45),l.x-ex),max(l.y-top,bot-l.y));
  if(ca>.02&&pD<lw*3.){
    float pt=.56-.24*hatch(p,1.25,130.,16.)-.12*hatch(p,-.3,150.,17.)*smoothstep(.3,.7,vn(l*3.))+.04*(vn(l*13.)-.5);
    vec2 pu=vec2(u,(l.y-bot)/max(top-bot,.1));
    float ip=min(abs(sdBox(pu-vec2(.5,.3),vec2(.3,.17))),abs(sdBox(pu-vec2(.5,.72),vec2(.3,.19))));
    pt=mix(pt,.14,pen(pu*vec2(4.,9.),ip*sc*max(.9*ca,.05),lw*.8,18.)*.75);
    pt-=.1*hatch(p,-.3,170.,19.)*step(min(sdBox(pu-vec2(.5,.3),vec2(.3,.17)),sdBox(pu-vec2(.5,.72),vec2(.3,.19))),0.);
    pt=mix(pt,.08,smoothstep(.035,.02,length((pu-vec2(.86,.5))*vec2(max(.9*ca,.05),2.05))));
    t=M(t,pt,step(pD,0.));
    t=M(t,.06,pen(l*3.,pD*sc,lw,20.)*.9);
  }
  // 閉じた扉の下の、すき間からもれる光
  t=M(t,.88,(1.-op)*smoothstep(.035,.0,l.y)*step(0.,l.y)*step(abs(l.x),.43)*.55);
  // 足もとに、こすったような影
  t-=.08*smoothstep(.12,.0,abs(l.y+.02))*step(abs(l.x),.6)*hatch(p,.2,160.,28.);
  return t;
}

// ---- オルゴール：小さな箱と、ひとりでに回るハンドル（鉛筆で描く） ----
vec2 drawBox(vec2 p,vec2 t){
  vec2 b=proj(vec3(uBox.x,0.,uBox.y));float sc=FF/uBox.y;
  vec2 l=(p-b)/sc;float lw=max(.0014,PX*1.15);
  if(abs(l.x)>.34||l.y>.34||l.y<-.06)return t;
  float fD=sdBox(l-vec2(0.,.065),vec2(.12,.065));
  vec2 tl=l-vec2(.0,.13);tl.x-=tl.y*1.1;
  float tD=sdBox(tl-vec2(0.,.022),vec2(.12,.022));
  vec2 sl=l-vec2(.12,0.);sl.y-=sl.x*.9;
  float sD=sdBox(sl-vec2(.0242,.065),vec2(.0242,.065));
  // 面ごとに、線の向きと重ね方を変えて塗る（横は暗く、上は薄く）
  t=M(t,.42-.2*hatch(p,.75,175.,31.)-.16*hatch(p,-.4,175.,32.),step(sD,0.));
  t=M(t,.78-.14*hatch(p,1.35,175.,33.),step(tD,0.));
  t=M(t,.6-.22*hatch(p,.1,175.,34.)+.05*(vn(l*45.)-.5),step(fD,0.));
  // 前の飾り枠と、ふたの合わせ目
  t=M(t,.18,pen(l*20.,abs(sdBox(l-vec2(0.,.065),vec2(.09,.038)))*sc,lw*.75,35.)*.55);
  t=M(t,.2,pen(l*20.,abs(l.y-.118)*sc,lw*.6,36.)*step(abs(l.x),.12)*.5);
  eD=9.;eS=0.;eK=1.;eN=vec2(0.);
  edge(l,vec2(-.12,0.),vec2(.12,0.),.02,sc,41.,1.);
  edge(l,vec2(.12,0.),vec2(.12,.13),.02,sc,42.,1.);
  edge(l,vec2(-.12,.13),vec2(.12,.13),.02,sc,43.,1.);
  edge(l,vec2(-.12,.13),vec2(-.12,0.),.02,sc,44.,1.);
  edge(l,vec2(-.12,.13),vec2(-.0716,.174),.015,sc,45.,1.);
  edge(l,vec2(-.0716,.174),vec2(.1684,.174),.02,sc,46.,1.);
  edge(l,vec2(.12,.13),vec2(.1684,.174),.015,sc,47.,1.);
  edge(l,vec2(.12,0.),vec2(.1684,.0436),.015,sc,48.,1.);
  edge(l,vec2(.1684,.0436),vec2(.1684,.174),.02,sc,49.,1.);
  t=M(t,.06,pen(eN,eD,lw,eS)*eK*.9);
  // ハンドル
  vec2 pv=vec2(.17,.075);vec2 en=pv+.065*vec2(cos(uBox.z),sin(uBox.z));
  t=M(t,.08,pen(l*25.,sdSeg(l,pv,en)*sc,lw*1.2,50.));
  t=M(t,.75,smoothstep(.018,.01,length(l-en)));
  t=M(t,.06,pen(l*25.,abs(length(l-en)-.016)*sc,lw,51.));
  // 箱の下の、こすったような影
  t-=.1*smoothstep(.03,.0,abs(l.y+.005))*step(-.13,l.x)*step(l.x,.2)*(.5+.5*hatch(p,.15,180.,52.));
  return t;
}

// ---- 蛍光灯：空からどこまでも続く二本の吊り線 ----
vec2 drawTube(vec2 p,vec2 t,vec3 P,float rx,float inten){
  vec2 c=proj(P);float sc=FF/P.z;float L=.3*sc;
  float d=sdSeg(p,c-vec2(L,0.),c+vec2(L,0.));
  vec2 a2=proj(vec3(rx-.27,12.,P.z)),b2=proj(vec3(rx+.27,12.,P.z));
  float wd=min(sdSeg(p,c+vec2(-L*.9,0.),a2),sdSeg(p,c+vec2(L*.9,0.),b2));
  t=M(t,.07,smoothstep(PX*1.2,PX*.2,wd)*.6*min(inten*1.5,1.));
  t+=(1.-t)*inten*(.32*exp(-d/(.06*sc))+.16*exp(-d/(.45*sc)));
  float th=.018*sc;
  t=M(t,.14,smoothstep(PX,-PX,sdBox(p-c-vec2(0.,th*1.7),vec2(L*1.03,th*.85)))*min(inten*1.5,1.));
  t=M(t,.995,smoothstep(th+PX,th-PX,d)*min(inten*1.5,1.));
  return t;
}

void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
  FF=uCam.x;HY=uCam.y;CHh=uCam.z;PX=uCam.w;
  PG=gl_FragCoord.xy/max(1.,uR.y/760.);TO=tooth();
  vec2 t=vec2(0.,1.);vec4 F=uFi,G=uGi;
  if(G.z>8.5)t=drawBox(p,t);
  else if(G.z>7.5)t=drawDoor(p,t);
  else{
    float fs=abs(F.z);
    if(G.z<.5&&(G.w<.5||abs(G.w-2.)<.5)){vec2 u=drawTube(p,t,vec3(F.x,2.3*fs,F.y-.15),F.x,.75);t=mix(t,u,F.w);}
    // 本人は踊っているのに、起きあがった影だけが、頭を抱えて苦しんでいる
    if(F.z<0.&&uMood.z>.01){
      float az=F.y+.5*fs,asc=FF*fs/az;
      vec2 qs=(p-proj(vec3(F.x+.55*fs,0.,az)))/asc;qs.y/=1.12;
      if(abs(qs.x)<1.2&&qs.y>-.1&&qs.y<2.4){
        float dsm=figMask(vec2(qs.x*G.x,qs.y),1.);
        float sf=.012+.01*qs.y;
        float ms=smoothstep(sf,-sf,dsm+(vn(qs*vec2(9.,5.)+uT*.3)-.5)*.03);
        float st=.13+.05*(vn(qs*5.)-.5)-.05*hatch(p,.38,150.,7.)+.04*smoothstep(-.06,0.,dsm);
        t=M(t,st,ms*.85*uMood.z*F.w*smoothstep(-.1,.15,qs.y+.1));
      }
    }
  }
  put2(t);
}`,
    paper: `${HEAD}${UTIL}vec2 M(vec2 t,float c,float k){return t*(1.-k)+c*k;}
void put2(vec2 t){float b=t.x,a=t.y-t.x;if(b<0.){a+=b;b=0.;}gl_FragColor=vec4(vec3(b),clamp(1.-a,0.,1.));}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
  FF=uCam.x;HY=uCam.y;CHh=uCam.z;PX=uCam.w;
  PG=gl_FragCoord.xy/max(1.,uR.y/760.);TO=tooth();
  // 宙にばらまかれた書類：ふつうの紙。少し反って、反りに沿って明るさが変わり、下にうすい影を落とす。
  // うすい罫線と、鉛筆で書いたような、かすれた文字の行（長さはまちまち）。裏返ると、裏から文字がうっすら透ける。
  // 落ちていくうちに、少しずつ灰色にくすんでいく。地面に落ちると、寝て見える
  {
    vec4 P=uFi;vec4 Q=uGi;vec2 t=vec2(0.,1.);
    float pz=floor(Q.w*.5);Q.w-=pz*2.;pz*=.1;
    vec2 l=rot(p-P.xy,-P.z)/P.w;
    if(abs(l.x)>.85||abs(l.y)>1.)discard;
    float fk=uN;
    float sx=max(abs(Q.x),.1);
    float gy=Q.y;
    // 影：宙ではうすく、地面に寝るほど濃く、紙のすぐ下に
    vec2 ls=l-rot(vec2(.05,-.09)*mix(1.,.45,Q.w),-P.z);
    ls.x/=sx;ls.y/=mix(1.,.4,Q.w);ls.y-=Q.z*(ls.x*ls.x-.12);
    float sdS=sdBox(ls,vec2(.42,.58))-.02;
    t*=1.-mix(.1,.26,Q.w)*smoothstep(.1,-.06,sdS);
    l.x/=sx;l.y/=mix(1.,.4,Q.w);
    l.y-=Q.z*(l.x*l.x-.12);
    // 角は、ほんの少しだけ丸く、ふちは手でちぎったようにわずかに揺れる
    float pd=sdBox(l,vec2(.405,.565))-.015+.006*(vn(l*vec2(19.,23.)+fk*3.)-.5);
    if(pd>.05){put2(t);return;}
    float lwp=max(.035,PX/P.w*1.2);
    // 紙の地：反りの山は明るく、ふちと谷はわずかに暗い。くすむと、灰色に
    float pt=mix(.96,.6,gy)-.035*(vn(l*6.+fk)-.5)-.02*(vn(l*31.+fk)-.5);
    pt-=.09*Q.z*sign(Q.x)*l.x+.05*smoothstep(.3,.41,abs(l.x))+.04*smoothstep(.45,.565,abs(l.y));
    pt-=.06*gy*smoothstep(.18,.41,max(abs(l.x)*1.1,abs(l.y)*.8))*vn(l*9.+fk);
    float fs=step(0.,Q.x);
    // 罫線：ごくうすく、紙のはしまで届かない
    float ry=(.46-l.y)/.085;float ri=floor(ry);float rf=fract(ry)-.5;
    float rule=smoothstep(.06,.0,abs(rf+.42))*step(-.36,l.x)*step(l.x,.37)*step(0.,ry)*step(ry,11.);
    pt-=mix(.035,.012,gy)*rule*(.6+.4*fs);
    // 文字の行：一行目は見出し。あとは長さがまちまちで、ことばの切れ目があり、ところどころかすれる
    float ll=ri<.5?.5:.18+.55*h1(vec2(ri,fk));
    float wd=step(.2,fract(l.x*3.6+h1(vec2(ri,fk+3.))*3.))*step(.15,vn(vec2(l.x*14.,ri*3.+fk)));
    float row=smoothstep(ri<.5?.22:.15,.04,abs(rf+.05))*step(-.32,l.x)*step(l.x,-.32+ll)*wd*step(0.,ry)*step(ry,10.);
    row*=(.45+.55*vn(vec2(l.x*40.,ri+fk*7.)))*(1.-.55*gy);
    pt=mix(pt,mix(.38,.6,gy),row*mix(.18,.62,fs));
    // 紙のふち：細い鉛筆の線を一本だけ
    t=M(t,pt,smoothstep(lwp,-lwp,pd));
    t=M(t,.16+.2*gy,pen(l*3.+fk,abs(pd)*P.w*sx,max(.0009,PX*.75),fk+60.)*.7);
      put2(t);
  }
}`,
    fin: `${HEAD}uniform sampler2D uPic;
${UTIL}${FACE}// ---- 蛍光灯：空からどこまでも続く二本の吊り線 ----
float drawTube(vec2 p,float t,vec3 P,float rx,float inten){
  vec2 c=proj(P);float sc=FF/P.z;float L=.3*sc;
  float d=sdSeg(p,c-vec2(L,0.),c+vec2(L,0.));
  vec2 a2=proj(vec3(rx-.27,12.,P.z)),b2=proj(vec3(rx+.27,12.,P.z));
  float wd=min(sdSeg(p,c+vec2(-L*.9,0.),a2),sdSeg(p,c+vec2(L*.9,0.),b2));
  t=mix(t,.07,smoothstep(PX*1.2,PX*.2,wd)*.6*min(inten*1.5,1.));
  t+=(1.-t)*inten*(.32*exp(-d/(.06*sc))+.16*exp(-d/(.45*sc)));
  float th=.018*sc;
  t=mix(t,.14,smoothstep(PX,-PX,sdBox(p-c-vec2(0.,th*1.7),vec2(L*1.03,th*.85)))*min(inten*1.5,1.));
  t=mix(t,.995,smoothstep(th+PX,th-PX,d)*min(inten*1.5,1.));
  return t;
}

void main(){
  vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
  FF=uCam.x;HY=uCam.y;CHh=uCam.z;PX=uCam.w;
  PG=gl_FragCoord.xy/max(1.,uR.y/760.);TO=tooth();
  float t=texture2D(uPic,gl_FragCoord.xy/uR).r;
  // 蛍光灯と、その下のぼんやりした光
  vec2 tc=proj(uTube.xyz);float tsc=FF/uTube.z;
  float cy=tc.y-p.y;
  if(cy>0.){float spr=.3*tsc+cy*.42;t+=(1.-t)*.07*uTube.w*smoothstep(spr,spr*.3,abs(p.x-tc.x))*smoothstep(0.,.06,cy)*exp(-cy*1.6);}
  t=drawTube(p,t,uTube.xyz,uSh.z+.12,uTube.w);
  // 光の中の、ゆっくり漂う埃
  for(int k=0;k<2;k++){
    vec2 c=p*vec2(46.,46.)+vec2(float(k)*13.1,uT*(.06+.03*float(k)));
    vec2 id=floor(c);vec2 fc=fract(c)-.5;float hs=h1(id+float(k)*7.);
    vec2 off=(vec2(h1(id+3.1),h1(id+7.3))-.5)*.6+.12*vec2(sin(uT*.2+hs*30.),cos(uT*.17+hs*20.));
    float m=step(.94,hs)*smoothstep(.09,.0,length(fc-off));
    float beam=smoothstep(.3*tsc+max(cy,0.)*.42,0.,abs(p.x-tc.x))*step(0.,cy)*exp(-cy*1.5);
    t+=(1.-t)*m*beam*.5*uTube.w;
  }
  // 左上の時計：音楽よりずっと速く、針が回りつづける
  if(uClk.w>.01){
    vec2 cl=(p-uClk.xy)/uClk.z;float cr=length(cl);
    if(cr<1.25){
      float lwc=max(.025,PX/uClk.z*1.3);
      float face=smoothstep(1.+lwc,1.-lwc,cr);
      float ct=mix(.86,.7,cr*cr)+.04*(vn(cl*8.)-.5);
      float tx=texture2D(uTx,cl*.5+.5).r;
      ct=mix(ct,.06,tx*.95);
      ct=mix(ct,.05,smoothstep(lwc*1.6,0.,abs(cr-1.))*.9);
      ct=mix(ct,.07,smoothstep(lwc*1.2,0.,abs(cr-1.09))*.5);
      for(int k=0;k<12;k++){float an=float(k)*.5236;vec2 dv=vec2(sin(an),cos(an));
        ct=mix(ct,.08,smoothstep(lwc,0.,sdSeg(cl,dv*.86,dv*.95))*.8);}
      vec2 hd=vec2(sin(uClkA.x),cos(uClkA.x)),md=vec2(sin(uClkA.y),cos(uClkA.y)),sd=vec2(sin(uClkA.z),cos(uClkA.z));
      ct=mix(ct,.05,smoothstep(lwc*2.2,lwc*.6,sdSeg(cl,-hd*.08,hd*.48)));
      ct=mix(ct,.05,smoothstep(lwc*1.5,lwc*.3,sdSeg(cl,-md*.1,md*.78)));
      ct=mix(ct,.2,smoothstep(lwc*.9,0.,sdSeg(cl,-sd*.15,sd*.85))*.9);
      ct=mix(ct,.05,smoothstep(.07,.05,cr));
      t=mix(t,ct,face*uClk.w);
      t*=1.-.15*uClk.w*smoothstep(1.25,1.05,cr)*(1.-face);
    }
  }
  // 目をそらしたあとも、写真に残る二重写しの顔
  if(uGhost.w>.004){
    vec2 hq=(p-uGhost.xy)/(uGhost.z*vec2(.1,.128));float r=length(hq);
    if(r<1.4){float m=smoothstep(1.05,.85,r)*(.75+.25*vn(hq*4.+uT*.05));t=mix(t,faceTone(hq,0.,.1,.6,1.),m*uGhost.w*.42);}
  }
  // ---- 仕上げ：鉛筆と木炭で描いた、古い紙。紙の繊維と目、焼き込んだような周辺、うすい汚れ ----
  float hold=uMood.x;
  t=clamp(t,0.,1.);
  t=mix(t,t*t*(3.-2.*t),.4);
  t*=1.-.2*hold;
  vec2 uv=gl_FragCoord.xy/uR;
  t+=.03*(fbm(p*vec2(150.,40.))-.5)+.02*(vn(p*vec2(430.,120.))-.5);
  // 紙の目：暗いところほど、鉛筆の黒が紙の凹みに乗らず、白く点々と抜ける
  float dk=1.-t,to=TO;
  t+=dk*.045*smoothstep(.55,.85,to)*smoothstep(.45,.85,dk);
  t-=.015*smoothstep(.45,.15,to)*(1.-dk);
  // 黒鉛の照り：暗いところに、ごく細い筋
  t+=.03*dk*dk*(vn(rot(p,.4)*vec2(30.,700.))-.5);
  float gs=max(1.,uR.y/760.);
  float gr=h1(floor(gl_FragCoord.xy/gs)+17.)-.5;
  t+=gr*.012*(.3+.7*(4.*t*(1.-t)));
  vec2 v=uv-.5;
  t*=1.-.55*pow(length(v*vec2(1.,.92))*1.32,2.6);
  t*=.92+.11*fbm(p*1.2+3.);
  // 消しゴムでこすったような、うすい跡と、指のこすれ
  for(int k=0;k<3;k++){
    float fk=float(k);
    float xs=(h1(vec2(fk,9.))-.5)*uR.x/uR.y*.9+.012*sin(p.y*3.+fk*2.);
    float sc=exp(-abs(p.x-xs)*uR.y*.25)*smoothstep(.6,.85,vn(vec2(fk*7.,p.y*3.+fk*3.)));
    t+=.035*sc*(k==2?-1.:1.);
  }
  vec2 dq=p*85.;vec2 di=floor(dq);float hs=h1(di+5.);
  float sp=smoothstep(.12+.1*h1(di+2.),.0,length(fract(dq)-.5-(vec2(h1(di+1.),h1(di+4.))-.5)*.5));
  if(hs>.998)t=mix(t,.2,sp*.35);
  float bd=min(min(uv.x,1.-uv.x)*uR.x,min(uv.y,1.-uv.y)*uR.y)/uR.y;
  t*=.3+.7*smoothstep(.004,.012,bd+(vn(p*vec2(40.,40.))-.5)*.006);
  t=clamp(t,0.,1.);
  vec3 col=vec3(t)*mix(vec3(.95,.975,1.02),vec3(1.035,.99,.905),clamp(smoothstep(.05,.75,t)*(.5+.5*hold)+.15*hold,0.,1.));
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`,
  };

  // ---------------------------------------------------------------------
  // WebGL
  // ---------------------------------------------------------------------
  // 文字で見るは、絵の準備ができる前から開けるようにする
  function bindText() {
    const textBtn = $('textBtn'), textSec = $('text');
    if (!textBtn || !textSec) return;
    textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  }
  bindText();
  // 毒の棟の入口の確認は、絵の準備（シェーダーの組み立て）を待たずに、すぐ出す
  const gate = $('gate'), gateEnter = $('gateEnter');
  let entered = !(gate && gateEnter && B.dataset.wing === 'poison'), onEnter = null;
  if (!entered) {
    B.classList.add('gated'); gate.hidden = false;
    gateEnter.addEventListener('click', () => { gate.hidden = true; B.classList.remove('gated'); entered = true; if (onEnter) onEnter(); });
    if (gateEnter.focus) gateEnter.focus();
  }
  // 動く絵が出せない端末でも真っ暗にしない。止まった絵（hollow-dancer.css の下地）を出して、そう知らせる
  const NOGL_MSG = L('この端末では動く絵を出せなかったので、止まった絵を表示しています。「文字で見る」で景色を読めます。', 'This device could not show the moving picture, so a still picture is shown. You can read the scene with “Read as text”.');
  const noGL = (msg) => { B.classList.remove('hd-live'); B.classList.add('no-gl'); D.getElementById('notice')?.classList.add('err'); showNotice(msg || NOGL_MSG, 12000); setTimeout(() => D.getElementById('notice')?.classList.remove('err'), 12000); };
  const gl = cv && cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'default' });
  if (!gl) { noGL(); return; }
  // 描けた1こまを確かめる：紙の白っぽい絵なので、真っ黒なら描けていない（端末によっては、黙って黒を返す）
  let liveChecks = 0;
  const PXB = new Uint8Array(4 * 9);
  const checkLive = () => {
    if (B.classList.contains('hd-live') || B.classList.contains('no-gl') || lost) return;
    let sum = 0, k = 0;
    for (let iy = 1; iy <= 3; iy++) for (let ix = 1; ix <= 3; ix++) {
      gl.readPixels(Math.floor(cv.width * ix / 4), Math.floor(cv.height * iy / 4), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, PXB.subarray(k, k + 4)); k += 4;
    }
    for (let i = 0; i < PXB.length; i += 4) sum += PXB[i] + PXB[i + 1] + PXB[i + 2];
    if (sum > 9 * 3 * 24) B.classList.add('hd-live');
    else if (++liveChecks >= 6) noGL();
  };
  // 並ぶ人（おじさん・扉から来た人・遠くに増える同じ人）の数
  const NI = 12;
  const CAP = NI - 1;            // おじさんのほかに、画面に入りきる人数
  const NFAR = Math.min(4, CAP); // 遠くに増える、自分の蛍光灯を吊られた人の数
  const NL = NI + 2;            // 並びには、扉とオルゴールも入る
  // シェーダーは、組み立てが終わるのを待つあいだ画面を固めないように、できる端末では裏で組み立てる
  // （KHR_parallel_shader_compile）。終わってから、絵を動かしはじめる
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const vs = sh(gl.VERTEX_SHADER, VS), PG = {};
  for (const n in SRC) {
    const p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, SRC[n].replace('__NL__', String(NL)))); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    PG[n] = p;
  }
  const PL = Object.values(PG);
  const pcx = gl.getExtension('KHR_parallel_shader_compile');
  let lost = false;
  cv.addEventListener('webglcontextlost', (e) => {
    if (e.preventDefault) e.preventDefault();
    lost = true;
    noGL(L('映像の表示が中断されました。「文字で見る」で景色を読めます。再読み込みで再試行できます。', 'The animation was interrupted. You can read the scene with “Read as text”. Reload the page to try again.'));
  });
  const ready = () => {
    if (lost) return;
    if (PL.some((p) => !gl.getProgramParameter(p, gl.LINK_STATUS))) { noGL(); return; }
    boot();
  };
  if (pcx) {
    const t0 = Date.now();
    const wait = () => { if (lost) return; if (PL.every((p) => gl.getProgramParameter(p, pcx.COMPLETION_STATUS_KHR)) || Date.now() - t0 > 60000) ready(); else requestAnimationFrame(wait); };
    requestAnimationFrame(wait);
  } else ready();

  function boot() {
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // 同じ値を、それを使うシェーダーだけに渡す
  const UN = ['uR', 'uT', 'uCam', 'uJ', 'uS', 'uS2', 'uHd', 'uBod', 'uF', 'uG', 'uFi', 'uGi', 'uN', 'uTube', 'uDoor', 'uBox', 'uRip', 'uMood', 'uSh', 'uGhost', 'uSky', 'uClk', 'uClkA', 'uTx', 'uPic'];
  const UL = {};
  for (const n in PG) { UL[n] = {}; UN.forEach((u) => { UL[n][u] = gl.getUniformLocation(PG[n], u) || gl.getUniformLocation(PG[n], u + '[0]'); }); }
  const send = (names, u, fn) => { for (const n of names) if (UL[n][u]) { gl.useProgram(PG[n]); fn(UL[n][u]); } };
  const ALL = Object.keys(PG);
  const u4 = (u, a, b, c, d) => send(ALL, u, (l) => gl.uniform4f(l, a, b, c, d));
  const u4v = (u, v) => send(ALL, u, (l) => gl.uniform4fv(l, v));
  // 途中の絵を置いておく場所：地面と空の上に、人を重ねた絵
  const target = () => {
    const t = gl.createTexture(), b = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { t, b, w: 0, h: 0 };
  };
  gl.activeTexture(gl.TEXTURE1);
  const PIC = target();
  const sizeTo = (r, w, h) => {
    if (r.w === w && r.h === h) return;
    r.w = w; r.h = h;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, r.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.b);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.t, 0);
  };

  // 時計の文字盤の文字（英語）。この中で一度だけ描いて、絵の具として使う（外から読み込まない）
  (function clockFace() {
    const c = D.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const W12 = ['TWELVE', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN'];
    W12.forEach((w, i) => {
      const an = i * Math.PI / 6, r = 168;
      x.save(); x.translate(256 + Math.sin(an) * r, 256 - Math.cos(an) * r); x.rotate(an);
      x.font = 'bold ' + (w.length > 4 ? 30 : 34) + 'px Georgia, "Times New Roman", serif'; x.fillText(w, 0, 0); x.restore();
    });
    x.font = 'italic 26px Georgia, "Times New Roman", serif'; x.fillText('never late', 256, 330);
    const tx = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    send(['fin'], 'uTx', (l) => gl.uniform1i(l, 0)); send(['fin'], 'uPic', (l) => gl.uniform1i(l, 1));
  })();

  // ---------------------------------------------------------------------
  // 状態
  // ---------------------------------------------------------------------
  const W = () => cv.clientWidth || window.innerWidth;
  const H = () => cv.clientHeight || window.innerHeight;
  let paused = true, speed = 1, quality = 'auto', scale = 0.5, slow = 0, fast = 0, last = 0, cost = 0, skip = 0; // 小さめから始めて、余裕がある端末だけ細かくする
  let T = 0;
  const S = {};
  function seed() {
    T = 0;
    S.beat = 0; S.beatS = -0.5; S.turn = 0.6; S.look = 0; S.lookOn = false; S.lookSince = 0; S.smile = 0.18;
    S.hold = 0; S.stretch = 0; S.holding = false;
    S.lastInput = 0; S.copies = []; S.copyLook = 0; S.copyLookT = -99; S.copyLookUntil = -99; S.nextCopy = 0; S.copyNotice = false;
    S.door = { t0: -99, ang: 0, glow: 0, look: 0, openUntil: -99, lastOut: -99, n: 0 };
    S.autoDoorAt = 40 + Math.random() * 10;
    // 走って逃げていく人たち・頭を抱える影
    S.fl = null; S.fleeAt = 20 + Math.random() * 8; S.flNotice = false;
    S.ag = null; S.agAt = 24 + Math.random() * 14; S.agNotice = false;
    S.box = { x: null, z: null, wind: 0, crank: 0 };
    S.tube = { x: 0, v: 0, tx: 0 };
    S.rip = [];
    S.ghost = { a: 0, X: 0, Y: 0, Z: 1 };
    S.freezeAt = 38 + Math.random() * 14; S.freeze = 0; S.freezePh = 0; S.shadowNotice = false;
    S.watchAt = 22 + Math.random() * 8; S.watch = 0;
    // 鞄の人が書類をばらまいて逃げる出来事・宙の書類・左上の時計
    S.fz = null; S.fzAt = 22 + Math.random() * 8; S.papers = []; S.fzNotice = false;
    S.clock = Math.random() * 40;
  }

  // ---------------------------------------------------------------------
  // 画面の組み立て（縦長・横長で、主役が下の 90px と左上の題名にかからないように）
  // 地平線は低く、影の行き先（白い円）は右の地平線の上
  // ---------------------------------------------------------------------
  const CH = 1.08; // 目の高さ
  function layout() {
    const a = W() / H();
    const port = a < 0.9;
    const f = 1.2 * clamp(a / 0.55, 0.9, 1);
    const h0 = -0.03;
    const mz = 4.0;
    const mx = port ? 0 : clamp((a - 1) * 0.55, 0, 0.42);
    const dz = 10.5;
    const dx = -clamp(a * 0.26, 0.11, 0.44) * dz / f - (port ? 0.15 : 0.2);
    const vpX = port ? clamp(a * 0.3, 0.1, 0.22) : clamp(f * mx / mz + 0.45, 0.3, a / 2 - 0.12);
    const stairs = port ? [clamp(a * 0.16, 0.06, 0.12), 0.31, 0.085 + 0.04 * clamp(a - 0.45, 0, 0.4)] : [clamp(a * 0.27, 0.28, 0.6), 0.25, 0.13];
    return { a, f, h0, mz, mx, dz, dx, port, vpX, stairs };
  }

  // ---------------------------------------------------------------------
  // 骨組み（手続き的な動き）
  // ---------------------------------------------------------------------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a) => Math.sqrt(dot(a, a));
  const nrm = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
  const madd = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  function ik(hip, foot, l1, l2, bend) {
    const d = sub(foot, hip); let Ld = len(d); const dir = mul(d, 1 / (Ld || 1));
    Ld = Math.min(Ld, (l1 + l2) * 0.998);
    const along = (l1 * l1 - l2 * l2 + Ld * Ld) / (2 * Ld); const hgt = Math.sqrt(Math.max(l1 * l1 - along * along, 0));
    const pb = nrm(sub(bend, mul(dir, dot(bend, dir))));
    return [add(add(hip, mul(dir, along)), mul(pb, hgt)), add(hip, mul(dir, Ld))];
  }
  // ずれた拍子：七拍で一小節。四拍目だけ長く、終わりの二拍はつんのめる
  const BEATS = [1, 1, 1, 1.45, 1, 0.82, 0.73];
  const CUM = BEATS.reduce((acc, b, i) => { acc.push((acc[i] || 0) + b); return acc; }, [0]);
  function warpBeat(bt) {
    const bar = Math.floor(bt / 7), u = bt - bar * 7;
    let k = 0; while (k < 6 && u >= CUM[k + 1]) k++;
    let ph = bar * 7 + k + (u - CUM[k]) / BEATS[k];
    // 六小節に一度、こま撮りのようにかくかく動く
    if (bar % 6 === 5) ph = Math.floor(ph * 3) / 3;
    return ph;
  }
  // ph：拍、turnV：体の向き、shadow：影のとき（影は腕時計も見ず、固まりもしない）
  function pose(ph, turnV, shadow) {
    const st = S.stretch, kL = 1 + 0.32 * st, kA = 1 + 0.38 * st, kS = 1 + 0.22 * st;
    const sw = Math.sin(Math.PI * ph);
    const dip = Math.pow(Math.abs(Math.cos(Math.PI * ph)), 3);
    const Y = turnV + 0.34 * Math.sin(Math.PI * ph / 2 + 0.6);
    const F = [Math.sin(Y), 0, Math.cos(Y)], Sd = [Math.cos(Y), 0, -Math.sin(Y)], UP = [0, 1, 0];
    const gF = !shadow && S.freeze > 0 ? 1 : 0;
    const watch = shadow ? 0 : S.watch;
    const dlook = shadow ? 0 : S.door.look;
    // 骨盤・背骨
    const hipH = 0.95 * kL;
    const pel = madd(madd([0, hipH - 0.035 * dip, 0], Sd, 0.055 * sw), F, -0.02);
    const lean = 0.13 + 0.04 * Math.sin(Math.PI * ph) - 0.05 * st;
    const side = 0.07 * Math.sin(Math.PI * (ph - 0.3));
    const spine = nrm(add(add(mul(UP, 1), mul(F, lean)), mul(Sd, side)));
    const chs = madd(pel, spine, 0.5 * kS);
    const shrug = 0.022 * Math.max(0, Math.cos(Math.PI * (ph - 0.25) * 2));
    const shA = madd(madd(madd(chs, Sd, -0.19), UP, -0.05 + shrug), F, -0.025);
    const shB = madd(madd(madd(chs, Sd, 0.19), UP, -0.05 + shrug * 0.4), F, -0.025);
    const neckLen = 0.13 + 0.36 * st;
    const nTop = madd(madd(chs, UP, neckLen), F, 0.045 + 0.03 * st);
    const head = madd(madd(nTop, UP, 0.105), F, 0.025);
    // 腕：体より半拍遅れて、糸で吊られたように揺れる
    const arm = (sh, s) => {
      const ap = ph - 0.62 + (s > 0 ? 1 : 0);
      let e = 0.7 + 0.5 * (0.5 + 0.5 * Math.sin(Math.PI * ap));
      let az = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(Math.PI * ap * 0.5 + s));
      let b = 0.95 + 0.65 * (0.5 + 0.5 * Math.sin(Math.PI * ap + 1.1));
      if (s < 0 && watch > 0) { const w = watch; e = mix(e, 1.3, w); az = mix(az, 1.5, w); b = mix(b, 2.25, w); }
      if (s > 0 && gF) b = -1.05;
      const upper = nrm(add(mul(UP, -Math.cos(e)), mul(add(mul(Sd, s * Math.cos(az)), mul(F, Math.sin(az))), Math.sin(e))));
      const el = madd(sh, upper, 0.3 * kA);
      let bd = add(mul(F, 0.6), mul(UP, 0.8));
      bd = nrm(sub(bd, mul(upper, dot(bd, upper))));
      const fore = nrm(add(mul(upper, Math.cos(b)), mul(bd, Math.sin(b))));
      const wr = madd(el, fore, 0.27 * kA);
      const hand = madd(wr, nrm(add(add(mul(fore, 0.45), mul(UP, -0.9)), mul(Sd, s * 0.12))), 0.15 * kA);
      return [el, wr, hand];
    };
    const [elA, wrA, hdA] = arm(shA, -1), [elB, wrB, hdB] = arm(shB, 1);
    // 脚：すべるような足さばき
    const leg = (s) => {
      const c = ((ph + (s > 0 ? 1 : 0)) % 2 + 2) % 2;
      let lift = 0, slide;
      if (c < 1) { lift = Math.pow(Math.sin(Math.PI * c), 2) * 0.05; slide = -Math.cos(Math.PI * c); } else slide = Math.cos(Math.PI * (c - 1));
      const hip = madd(madd(pel, Sd, s * 0.1), UP, -0.03);
      const base = [pel[0] * 0.4, 0, pel[2] * 0.4];
      let ank = madd(madd(base, Sd, s * (0.13 + 0.03 * slide)), F, 0.08 * slide);
      ank = [ank[0], 0.085 + lift, ank[2]];
      let bend = add(F, mul(Sd, s * 0.25));
      if (gF && s < 0) bend = mul(F, -1);
      const [kn, an] = ik(hip, ank, 0.46 * kL, 0.45 * kL, bend);
      const toe = [an[0] + F[0] * 0.2 + Sd[0] * s * 0.05, 0.03, an[2] + F[2] * 0.2 + Sd[2] * s * 0.05];
      return [hip, kn, an, toe];
    };
    const LA = leg(-1), LB = leg(1);
    // 上着の裾（大きすぎて、腿の半ばまである）・襟もと・みぞおち
    const hemA = madd(madd(pel, Sd, -0.175), UP, -0.22), hemB = madd(madd(pel, Sd, 0.175), UP, -0.22);
    const collar = madd(madd(chs, F, 0.1), UP, 0.03), belly = madd(madd(pel, F, 0.12), UP, 0.17);
    // 頭の向き
    let yawH = Y + 0.28 * Math.sin(Math.PI * ph / 2 + 2.1), pitchH = 0.1 + 0.07 * dip, roll = 0.15 * Math.sin(Math.PI * (ph - 0.4));
    if (watch > 0) { yawH = mix(yawH, Y - 0.55, watch); pitchH = mix(pitchH, 0.62, watch); }
    if (dlook > 0) { yawH = mix(yawH, -0.95, dlook); pitchH = mix(pitchH, 0.05, dlook); }
    if (gF) roll = 1.05;
    const J = [pel, chs, nTop, head, shA, elA, wrA, hdA, shB, elB, wrB, hdB, LA[0], LA[1], LA[2], LA[3], LB[0], LB[1], LB[2], LB[3], hemA, hemB, collar, belly];
    return { J, Y, yawH, pitchH, roll };
  }

  // 鞄の人の動き：しゃがんで鞄をあさる（dig）・書類を眺める（read）・ばらまく（throw）・走る（run）
  // 横向き（右向き）で作り、左へ逃げるときは画面の中で裏返す
  function poseAlt(mode, tt) {
    const F = [1, 0, 0], Sd = [0, 0, -1], UP = [0, 1, 0];
    const run = mode === 'run', ph = tt * (run ? 9 : 1);
    const jit = (k) => (Math.sin(tt * 41 + k) * 0.035 + Math.sin(tt * 27 + k * 2.3) * 0.025);
    const lean = run ? 0.42 : mode === 'dig' ? 0.75 : mode === 'read' ? -0.04 : -0.2;
    const bob = run ? 0.05 * Math.abs(Math.sin(ph)) : 0;
    const pel = [0, (mode === 'dig' ? 0.74 : 0.94) + bob, 0];
    const spine = nrm(add(UP, mul(F, lean)));
    const chs = madd(pel, spine, 0.5);
    const shA = madd(madd(chs, Sd, -0.19), UP, -0.05), shB = madd(madd(chs, Sd, 0.19), UP, -0.05);
    const nTop = madd(madd(chs, spine, 0.13), F, 0.04);
    const head = madd(madd(nTop, UP, 0.105), F, mode === 'dig' ? 0.06 : 0.025);
    const arm = (sh, s) => {
      let tg, bend;
      if (mode === 'dig') { tg = [0.34 + jit(s) * 2, 0.2 + Math.abs(jit(s + 5)) * 3, s * 0.06]; bend = [-0.3, 0.2, s * 0.6]; }
      else if (mode === 'read') { tg = madd(madd(madd(head, F, 0.27), UP, -0.06 + jit(s) * 1.6), Sd, s * 0.1 + jit(s + 3)); bend = [0, -1, s * 0.4]; }
      else if (mode === 'throw') { const k = Math.min(1, tt * 3); tg = madd(madd(madd(head, UP, 0.42 * k), F, 0.12), Sd, s * (0.1 + 0.28 * k)); bend = [-0.4, -0.3, s * 0.8]; }
      else { const c = ph + (s > 0 ? Math.PI : 0); tg = madd(madd(sh, F, 0.3 * Math.sin(c)), UP, -0.36 + 0.12 * Math.cos(c)); bend = [-1, 0, s * 0.2]; }
      const [el, wr] = ik(sh, tg, 0.3, 0.27, bend);
      const hand = madd(wr, nrm(sub(wr, el)), 0.13);
      return [el, wr, hand];
    };
    const [elA, wrA, hdA] = arm(shA, -1), [elB, wrB, hdB] = arm(shB, 1);
    const leg = (s) => {
      const hip = madd(madd(pel, Sd, s * 0.1), UP, -0.03);
      let ank;
      if (run) { const c = ph + (s > 0 ? Math.PI : 0); ank = [0.36 * Math.sin(c), 0.085 + Math.max(0, Math.cos(c)) * 0.2, s * 0.1]; }
      else ank = [mode === 'dig' ? 0.05 * s : 0.03 * s, 0.085, s * 0.14];
      const [kn, an] = ik(hip, ank, 0.46, 0.45, F);
      const toe = [an[0] + 0.2, Math.max(0.03, an[1] - 0.05), an[2]];
      return [hip, kn, an, toe];
    };
    const LA = leg(-1), LB = leg(1);
    const hemA = madd(madd(pel, Sd, -0.175), UP, -0.22), hemB = madd(madd(pel, Sd, 0.175), UP, -0.22);
    const collar = madd(madd(chs, F, 0.1), UP, 0.03), belly = madd(madd(pel, F, 0.12), UP, 0.17);
    return [pel, chs, nTop, head, shA, elA, wrA, hdA, shB, elB, wrB, hdB, LA[0], LA[1], LA[2], LA[3], LB[0], LB[1], LB[2], LB[3], hemA, hemB, collar, belly];
  }

  // 頭を抱えて苦しむ影の形（本人は踊っている）。前かがみで膝が折れ、両手で頭を抱え、首を振る
  function poseAgony(tt) {
    const F = [0, 0, 1], Sd = [1, 0, 0], UP = [0, 1, 0];
    const sway = Math.sin(tt * 1.7) * 0.16, shake = Math.sin(tt * 6.1) * 0.05 + Math.sin(tt * 9.7) * 0.025;
    const pel = [sway * 0.3, 0.74 + 0.03 * Math.sin(tt * 3.4), 0];
    const spine = nrm(add(add(UP, mul(F, 0.55)), mul(Sd, sway * 0.9)));
    const chs = madd(pel, spine, 0.48);
    const nTop = madd(madd(chs, spine, 0.08), Sd, shake * 0.5);
    const head = madd(madd(madd(nTop, UP, 0.03), F, 0.1), Sd, shake);
    const shA = madd(madd(chs, Sd, -0.19), UP, -0.02), shB = madd(madd(chs, Sd, 0.19), UP, -0.02);
    const arm = (sh, s) => {
      // 手は頭のてっぺんを押さえ、肘は横へ張り出す
      const tg = madd(madd(head, Sd, s * 0.075), UP, 0.07 + 0.02 * Math.sin(tt * 5 + s));
      const [el, wr] = ik(sh, tg, 0.3, 0.27, add(mul(Sd, s), mul(UP, -0.25)));
      const hand = madd(wr, nrm(add(mul(UP, 0.4), mul(Sd, -s))), 0.11);
      return [el, wr, hand];
    };
    const [elA, wrA, hdA] = arm(shA, -1), [elB, wrB, hdB] = arm(shB, 1);
    const leg = (s) => {
      const hip = madd(madd(pel, Sd, s * 0.1), UP, -0.03);
      const ank = [s * 0.2, 0.085, 0.05];
      const [kn, an] = ik(hip, ank, 0.46, 0.45, add(F, mul(Sd, -s * 0.22)));
      return [hip, kn, an, [an[0] + s * 0.06, 0.03, an[2] + 0.18]];
    };
    const LA = leg(-1), LB = leg(1);
    const hemA = madd(madd(pel, Sd, -0.175), UP, -0.2), hemB = madd(madd(pel, Sd, 0.175), UP, -0.2);
    return [pel, chs, nTop, head, shA, elA, wrA, hdA, shB, elB, wrB, hdB, LA[0], LA[1], LA[2], LA[3], LB[0], LB[1], LB[2], LB[3], hemA, hemB];
  }

  // ---------------------------------------------------------------------
  // 遠くに増えていく、同じ人たちの立つ場所
  // ---------------------------------------------------------------------
  const SPOTS = [[-2.6, 9.5], [2.9, 12], [-0.9, 16], [4.6, 19], [-4.8, 21.5], [1.6, 25], [-3.2, 30], [6.2, 33]];
  // 扉から来た人の立つ場所：[画面の左右（-1..1）, 奥行き]。扉と、手前のおじさんを避けて、画面いっぱいに散らばる
  const DSPOTS = [[0.62, 6.4], [-0.3, 7.0], [0.9, 8.6], [-0.88, 8.0], [0.38, 10.4], [-0.2, 12.0], [0.74, 13.0], [-0.76, 14.2], [0.12, 15.6], [-0.46, 17.2], [0.96, 18.4]];
  const EM_IN = 2.4, EM_WALK = 7.4; // 扉の奥から戸口まで／戸口から自分の場所まで（秒）

  // ---------------------------------------------------------------------
  // 毎こまの更新
  // ---------------------------------------------------------------------
  const lay = { cur: layout() };
  function update(dt) {
    const ly = lay.cur;
    if (S.box.x === null) { S.box.x = ly.mx + (ly.port ? 0.45 : 0.8); S.box.z = ly.mz - 0.55; }
    // 長押しで、オルゴールがほどけるように遅くなり、体が伸びる
    if (PT.down && !PT.drag && PT.moved < 14 && nowS() - PT.real > 0.48) S.holding = true;
    S.hold = ease(S.hold, S.holding ? 1 : 0, S.holding ? 0.45 : 0.8, dt);
    S.stretch = ease(S.stretch, S.holding ? 1 : 0, S.holding ? 0.35 : 0.6, dt);
    S.box.wind = Math.max(0, S.box.wind - dt * 0.08);
    const tempo = 1.08 * (1 - 0.78 * S.hold) * (1 + 0.55 * S.box.wind);
    // ときどき、こま止めのように固まる（ありえない関節の曲がり）。影だけは踊りつづける
    if (S.freeze > 0) { S.freeze -= dt; if (S.freeze <= 0) { S.freeze = 0; S.freezeAt = T + 40 + Math.random() * 25; } }
    else if (T > S.freezeAt && S.hold < 0.1) {
      S.freeze = 1.9; S.freezePh = warpBeat(S.beat);
      if (!S.shadowNotice && T > 20) { S.shadowNotice = true; showNotice(L('彼が固まっても、長い影だけは踊りつづけています。', 'He has frozen, but his long shadow keeps on dancing.'), 6500); }
    }
    if (S.freeze <= 0) S.beat += dt * tempo;
    // 影は半拍遅れて踊り、固まらない。ずれは、ゆっくり半拍に戻る
    S.beatS += dt * tempo + (S.beat - 0.5 - S.beatS) * Math.min(1, dt * 0.06);
    S.box.crank += dt * tempo * 2.2;
    S.turn += dt * TAU / 46 * (1 - 0.6 * S.hold);
    // 腕時計を見る（針のない時計）
    const wt = T - S.watchAt;
    S.watch = wt > 0 && wt < 4 ? sstep(0, 0.8, wt) * sstep(4, 3.1, wt) : 0;
    if (wt >= 4) S.watchAt = T + 26 + Math.random() * 12;
    // こちらを見る
    S.look = ease(S.look, S.lookOn ? 1 : 0, S.lookOn ? 0.9 : 0.55, dt);
    const lookedFor = S.lookOn ? T - S.lookSince : 0;
    S.smile = ease(S.smile, S.lookOn ? 0.45 + 0.4 * sstep(4, 20, lookedFor) : 0.18, 0.25, dt);
    // 目をそらしたあとの、二重写しの顔は、ゆっくり薄れる
    S.ghost.a = Math.max(0, S.ghost.a - dt / 13);
    // 扉：たたくたびに、扉の奥から、同じおじさんがもう一人、踊りながら出てくる
    const dr = S.door, dtm = T - dr.t0;
    const emerging = S.copies.some((c) => c.kind === 'door' && T - c.t0 < EM_WALK);
    if (T < dr.openUntil || emerging) { dr.ang = ease(dr.ang, 0.82, 0.6, dt); dr.glow = ease(dr.glow, 1, 0.45, dt); }
    else { // 閉じている扉。ときどき、ひとりでに少しだけ開いて、すき間から白い光がもれる
      if (!reduce && T > (dr.peekAt || 0)) { if (dr.peekAt && T > dr.openUntil + 6) dr.peekTo = T + 3.6; dr.peekAt = T + 13 + 11 * Math.random(); }
      const pk = T < (dr.peekTo || 0); dr.ang = ease(dr.ang, pk ? 0.34 : 0, pk ? 1.1 : 0.45, dt); dr.glow = ease(dr.glow, pk ? 0.9 : 0, pk ? 0.9 : 0.3, dt);
    }
    dr.look = dtm > 0.6 && dtm < 5 ? ease(dr.look, 1, 1.2, dt) : ease(dr.look, 0, 0.8, dt);
    // 誰も触らないでいると、ときどき扉がひとりでに開いて、一人出てくる（いつまでも続く）
    const idle = T - S.lastInput;
    if (!reduce && idle > 22 && T > S.autoDoorAt) {
      S.autoDoorAt = T + 20 + Math.random() * 12;
      if (S.copies.filter((c) => c.kind === 'door').length < 5) knock(true);
    }
    // 誰も触らないでいると、遠くに同じ人が増えていく（自分の蛍光灯を吊られて）
    const nFar = S.copies.filter((c) => c.kind === 'far').length;
    if (idle > 18 && nFar < NFAR && S.copies.length < CAP && T > S.nextCopy && !reduce) {
      const si = freeSpot('far');
      if (si >= 0) S.copies.push({ kind: 'far', si, a: 0, out: false, bag: si % 3 !== 0, dx: 0, dz: 0, code: 0, m: 1, s: 1, t0: T });
      S.nextCopy = T + 5.5;
      if (S.copies.length >= 3 && !S.copyNotice) { S.copyNotice = true; showNotice(L('遠くでも、誰かが同じ踊りを踊っています。', 'Far away, someone else is dancing the same dance.'), 7000); }
    }
    S.copyLook = ease(S.copyLook, T < S.copyLookUntil ? 1 : 0, T < S.copyLookUntil ? 2.2 : 0.5, dt);
    for (const c of S.copies) {
      if (c.out) c.a = Math.max(0, c.a - dt / 5); else c.a = Math.min(1, c.a + dt / (c.kind === 'door' ? 0.8 : 4.5));
    }
    if (S.copyLookT > 0 && T > S.copyLookUntil + 2) {
      // 見つめ終わったら、遠くの人から一人ずつ消える
      const live = S.copies.filter((c) => !c.out && c.kind === 'far' && !c.code);
      if (live.length && T > S.copyLookT) { live[live.length - 1].out = true; S.copyLookT = T + 2.6; }
      if (!live.length) S.copyLookT = -99;
    }
    S.copies = S.copies.filter((c) => !(c.out && c.a <= 0));
    updateFlee(dt, ly);
    updateAgony();
    updateFrenzy(dt, ly);
    // 時計は、音楽よりずっと速く回る（踊りの速さにつれて、もっと速く）
    S.clock += dt * tempo * 0.9;
    // 蛍光灯は、指やマウスの方へ、ゆっくり振り子のように揺れる
    const tb = S.tube;
    tb.v += (-(tb.x - tb.tx) * 1.1 - tb.v * 0.9) * dt; tb.x += tb.v * dt;
    S.rip = S.rip.filter((r) => T - r[2] < 14);
  }

  // 鞄の人：ときどき、取りつかれたように鞄から書類を出して眺め、宙にばらまき、ほかの人に追いかけられて画面の外へ逃げる
  // 人のいる場所。遠くの人は決まった場所に、扉から来た人は、扉の奥 → 戸口 → 自分の場所へ
  function memberPos(c) {
    const ly = lay.cur;
    if (c.kind === 'far') { const xs = clamp(ly.a / 1.6, 0.42, 1.15), sp = SPOTS[c.si % SPOTS.length]; return [ly.mx + sp[0] * xs + c.dx, sp[1] + c.dz]; }
    const sp = DSPOTS[c.si % DSPOTS.length], hw = ly.port ? ly.a / 2 : ly.a / 2 - 0.07;
    const hx = sp[0] * hw * sp[1] / ly.f, hz = sp[1];
    const tt = T - c.t0, ex = ly.dx + 0.05, ez = ly.dz;
    if (tt < EM_IN) { const k = sstep(0, 1, tt / EM_IN); return [ex, mix(ez + 2.4, ez - 0.14, k)]; }
    if (tt < EM_WALK) { const k = sstep(EM_IN, EM_WALK, tt); return [mix(ex, hx, k), mix(ez - 0.14, hz, k)]; }
    return [hx + c.dx, hz + c.dz];
  }
  const spotOf = memberPos;
  function freeSpot(kind) {
    const used = new Set(S.copies.filter((c) => c.kind === kind).map((c) => c.si));
    const n = kind === 'far' ? Math.min(SPOTS.length, NFAR) : Math.min(DSPOTS.length, CAP);
    for (let i = 0; i < n; i++) if (!used.has(i)) return i;
    return -1;
  }
  const onScreen = (c) => { const ly = lay.cur, sp = memberPos(c); return Math.abs(ly.f * sp[0] / sp[1]) < ly.a / 2 + 0.3; };
  // 何人かが、定期的に、急に走って画面の外へ逃げていく。だから人数は、ちょうどよく保たれる
  function updateFlee(dt, ly) {
    const fl = S.fl;
    if (!fl) {
      // 扉から人が出てくるあいだと、その少しあとは逃げない（いっぱいになるところを見せる）
      if (reduce || S.fz || T < S.fleeAt || T < S.door.lastOut + EM_WALK + 5) return;
      const cand = S.copies.filter((c) => !c.out && !c.code && c.a > 0.95 && (c.kind === 'far' || T - c.t0 > EM_WALK + 1.5));
      const n = S.copies.filter((c) => !c.out).length;
      // 少ないうちは逃げない（人数が、ちょうどよく保たれるように）
      if (cand.length < 2 || n < Math.max(4, Math.ceil(CAP * 0.6))) { S.fleeAt = T + 4; return; }
      // 鞄を持った人がいれば、書類をばらまいてから逃げる（逃げるのと書類は、ひと続き）
      if (Math.random() < 0.75 && startFrenzy(ly)) { S.fleeAt = T + 12 + Math.random() * 8; return; }
      // 扉から来た人を先に。いっぱいに近いほど、二人いっしょに
      cand.sort((p, q) => (p.kind === 'door' ? 0 : 1) - (q.kind === 'door' ? 0 : 1) + (Math.random() - 0.5) * 1.2);
      const k = n >= CAP - 1 ? 2 : n >= 5 && Math.random() < 0.5 ? 2 : 1;
      const who = cand.slice(0, k);
      who.forEach((c, i) => { const sx = memberPos(c)[0]; c.fdir = sx > ly.mx ? 1 : -1; c.fdel = i * 0.45; });
      S.fl = { who, t0: T };
      S.fleeAt = T + (n >= CAP - 1 ? 8 : 15) + Math.random() * 7;
      if (!S.flNotice) { S.flNotice = true; showNotice(L('何人かが、急に走って逃げていきました。', 'Some of them suddenly ran away.'), 6000); }
      return;
    }
    const tt = T - fl.t0;
    fl.mt = tt;
    fl.who.forEach((c) => {
      if (tt < c.fdel) return;
      c.code = c.bag ? 4 : 3; c.m = c.fdir;
      c.dx += c.fdir * 3.5 * dt * Math.min(1, (tt - c.fdel) * 2);
      c.dz += 0.25 * dt;
    });
    if (fl.who.every((c) => !onScreen(c)) || tt > 18) {
      S.copies = S.copies.filter((c) => fl.who.indexOf(c) < 0);
      S.fl = null;
    }
  }
  // ときどき、一人か二人のおじさんは踊りつづけているのに、その影だけが頭を抱えて苦しむ
  function updateAgony() {
    const ag = S.ag;
    if (ag) {
      ag.k = sstep(0, 1.6, T - ag.t0) * sstep(ag.dur, ag.dur - 1.8, T - ag.t0);
      ag.who = ag.who.filter((c) => S.copies.indexOf(c) >= 0 && !c.code);
      if (T - ag.t0 > ag.dur || (!ag.main && !ag.who.length)) { S.ag = null; S.agAt = T + 22 + Math.random() * 22; }
      return;
    }
    if (reduce || T < S.agAt) return;
    const near = S.copies.filter((c) => !c.out && !c.code && c.a > 0.95 && (c.kind === 'far' ? memberPos(c)[1] < 16 : T - c.t0 > EM_WALK));
    const two = Math.random() < 0.5;
    let main = false; const who = [];
    if (!near.length || Math.random() < 0.4) main = true;
    else who.push(near.splice((Math.random() * near.length) | 0, 1)[0]);
    if (two) { if (!main && Math.random() < 0.5) main = true; else if (near.length) who.push(near.splice((Math.random() * near.length) | 0, 1)[0]); }
    S.ag = { main, who, t0: T, dur: 9 + Math.random() * 4, k: 0 };
    if (!S.agNotice) { S.agNotice = true; showNotice(L('彼は踊りつづけているのに、その影は、頭を抱えて苦しんでいます。', 'He keeps on dancing, but his shadow is clutching its head in pain.'), 7500); }
  }
  // 鞄を持った一人が、書類を宙にばらまいて逃げ、ほかの人に追いかけられる（逃げるのと書類は、いつもひと続き）
  function startFrenzy(ly) {
    const live = S.copies.filter((c) => !c.out && !c.code && c.a > 0.95 && (c.kind === 'far' || T - c.t0 > EM_WALK + 1) && onScreen(c));
    const bags = live.filter((c) => c.bag);
    if (!bags.length || live.length < 2) return false;
    // よく見えるように、なるべく手前で、手前のおじさんの体に隠れない人が書類をばらまく
    const mxs = ly.f * ly.mx / ly.mz;
    const score = (c) => { const sp = memberPos(c), sx = ly.f * sp[0] / sp[1]; return sp[1] + (Math.abs(sx - mxs) < 0.26 ? 9 : 0) + (Math.abs(sx) > ly.a / 2 - 0.08 ? 4 : 0); };
    bags.sort((p, q) => score(p) - score(q));
    const r = bags[Math.random() < 0.7 ? 0 : (Math.random() * bags.length) | 0];
    const others = live.filter((c) => c !== r).sort((p, q) => Math.abs(memberPos(p)[1] - memberPos(r)[1]) - Math.abs(memberPos(q)[1] - memberPos(r)[1]));
    // 追いかける人：人が多いほど二人、少ないときは一人か、だれも追わない（人数が減りすぎないように）
    const ch = others.slice(0, live.length >= 5 ? 2 : live.length >= 3 ? 1 : 0);
    const sx = spotOf(r)[0];
    S.fz = { r, ch, t0: T, dir: sx > ly.mx ? 1 : -1, thrown: false, run: [0, 0, 0] };
    return true;
  }
  function updateFrenzy(dt, ly) {
    // 書類：ひらひら舞って、地面に落ちて、しばらくして消える
    for (const pp of S.papers) {
      if (pp.pin) continue;
      if (pp.Y > 0.01) {
        pp.vy -= 2.0 * dt; pp.vx *= 1 - dt * 0.9; pp.vz *= 1 - dt * 0.9; pp.vy *= 1 - dt * 0.6;
        pp.vx += Math.sin(T * 3 + pp.ph) * dt * 1.4;
        pp.X += pp.vx * dt; pp.Y = Math.max(0, pp.Y + pp.vy * dt); pp.Z += pp.vz * dt; pp.ang += pp.va * dt;
      } else { pp.life -= dt; pp.va = 0; pp.fl = Math.min(1, pp.fl + dt * 3); }
      // 落ちていくうちに、少しずつ灰色にくすんでいく
      pp.g = Math.min(1, pp.g + dt / 3.6);
    }
    S.papers = S.papers.filter((pp) => pp.life > 0);
    const F = S.fz;
    if (!F) {
      if (reduce || S.fl || T < S.fzAt || T < S.door.lastOut + EM_WALK + 2) return;
      if (!startFrenzy(ly)) S.fzAt = T + 3;
      return;
    }
    const tt = T - F.t0, all = [F.r].concat(F.ch);
    F.r.m = F.dir;
    if (tt < 1.4) { F.mode = 'dig'; F.r.code = 5; }
    else if (tt < 3.7) { F.mode = 'read'; F.r.code = 5; }
    else if (tt < 4.4) { F.mode = 'throw'; F.r.code = 5; }
    else { F.mode = 'run'; F.r.code = 4; }
    F.mt = tt < 1.4 ? tt : tt < 3.7 ? tt - 1.4 : tt < 4.4 ? tt - 3.7 : tt - 4.4;
    // 眺めているあいだは、両手に一枚ずつ
    S.papers = S.papers.filter((pp) => !pp.pin);
    const rp = spotOf(F.r);
    if (F.mode === 'read') for (const s of [-1, 1]) S.papers.push({ pin: 1, X: rp[0] + F.dir * 0.3, Y: 1.55 + Math.sin(T * 30 + s) * 0.03, Z: rp[1] - 0.05 + s * 0.06, ang: s * 0.2 + Math.sin(T * 25 + s) * 0.25, life: 1 });
    if (F.mode === 'throw' && tt > 3.85 && !F.thrown) {
      F.thrown = true;
      for (let i = 0; i < 12; i++) S.papers.push({ X: rp[0] + F.dir * 0.1, Y: 1.9, Z: rp[1], vx: (Math.random() - 0.5) * 3, vy: 1.6 + Math.random() * 2.2, vz: (Math.random() - 0.5) * 1.6, ang: Math.random() * 6, va: (Math.random() - 0.5) * 9, ph: Math.random() * 9, fr: 1.5 + Math.random() * 2.5, life: 7 + Math.random() * 3, t0: T, g: 0, fl: 0 });
      S.papers = S.papers.slice(-14);
      if (!S.fzNotice) { S.fzNotice = true; showNotice(L('遠くの一人が、鞄の書類を宙にばらまきました。', 'Far away, one of them has thrown the papers from his briefcase into the air.'), 6500); }
    }
    if (F.mode === 'run') {
      F.r.dx += F.dir * 3.4 * dt * Math.min(1, F.mt * 2);
      F.ch.forEach((c, k) => {
        if (tt > 4.9 + k * 0.4) {
          c.code = c.bag ? 4 : 3; c.m = F.dir;
          c.dx += F.dir * 3.7 * dt; const cz = spotOf(c)[1], rz = spotOf(F.r)[1]; c.dz += clamp(rz - cz, -1, 1) * dt * 0.6;
        }
      });
      F.rt = (F.rt || 0) + dt;
      const off = (c) => { const sp = spotOf(c); return Math.abs(ly.f * sp[0] / sp[1]) > ly.a / 2 + 0.3; };
      if (all.every(off) || F.rt > 20) {
        S.copies = S.copies.filter((c) => all.indexOf(c) < 0);
        S.fz = null; S.fzAt = T + 28 + Math.random() * 16; S.fleeAt = Math.max(S.fleeAt, T + 10);
      }
    }
  }

  // ---------------------------------------------------------------------
  // 描く
  // ---------------------------------------------------------------------
  const KBUF = new Float32Array(96), PBUF = new Float32Array(56), QBUF = new Float32Array(56), S2BUF = new Float32Array(44), FBUF = new Float32Array(NL * 4), GBUF = new Float32Array(NL * 4), RBUF = new Float32Array(24), JBUF = new Float32Array(96), SBUF = new Float32Array(48);
  let curPose = null;
  // 描く画素の数に上限を設ける（大きな画面・高い画素密度のパソコンでも、1こまの仕事が増えすぎないように）
  // スマホ・タブレット（指で操作する端末）は、自動のときの上限を下げて軽くする（見た目の構図は同じ）
  const TOUCH = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const PIX = { auto: TOUCH ? 640000 : 1150000, eco: 420000, high: 2400000 };
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, W()), ch = Math.max(1, H());
    const k = Math.min(dpr, Math.sqrt((PIX[quality] || PIX.auto) / (cw * ch))) * (quality === 'auto' ? scale : Math.max(scale, slow > 4 ? 0.5 : 1));
    const w = Math.max(1, Math.round(cw * k)), h = Math.max(1, Math.round(ch * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  function render() {
    resize();
    const ly = lay.cur = layout();
    if (S.box.x === null) update(0);
    const ph = S.freeze > 0 ? S.freezePh : warpBeat(S.beat);
    const P = curPose = pose(ph, S.turn, false);
    const PS = pose(warpBeat(S.beatS), S.turn - 0.2, true);
    const J = P.J;
    for (let i = 0; i < 24; i++) { JBUF[i * 4] = J[i][0]; JBUF[i * 4 + 1] = J[i][1]; JBUF[i * 4 + 2] = J[i][2]; JBUF[i * 4 + 3] = 0; }
    for (let i = 0; i < 24; i++) { SBUF[i * 2] = PS.J[i][0]; SBUF[i * 2 + 1] = PS.J[i][1]; }
    const mx = ly.mx, mz = ly.mz;
    send(ALL, 'uR', (l) => gl.uniform2f(l, cv.width, cv.height));
    send(ALL, 'uT', (l) => gl.uniform1f(l, T));
    u4('uCam', ly.f, ly.h0, CH, 1 / cv.height);
    u4v('uS', SBUF);
    // 頭を抱えて苦しむ影：踊る影から、ゆっくり苦しむ形へ移り、また戻る
    const agk = S.ag ? S.ag.k : 0;
    if (agk > 0.001) { const AJ = poseAgony(T - S.ag.t0); for (let i = 0; i < 22; i++) { S2BUF[i * 2] = mix(PS.J[i][0], AJ[i][0], agk); S2BUF[i * 2 + 1] = mix(PS.J[i][1], AJ[i][1], agk); } }
    else for (let i = 0; i < 22; i++) { S2BUF[i * 2] = PS.J[i][0]; S2BUF[i * 2 + 1] = PS.J[i][1]; }
    u4v('uS2', S2BUF);
    // 顔は、ときどき、首ごと真横に折れ曲がる（みんな同時に）
    const bc = T / 8.3, bu = (bc - Math.floor(bc)) * 8.3, bsg = Math.floor(bc) % 2 ? 1 : -1;
    const bend = reduce ? 0 : bsg * 1.35 * (bu < 0.3 ? sstep(0, 0.3, bu) : sstep(2.7, 1.7, bu)) * (1 + 0.04 * Math.sin(T * 40));
    u4('uHd', P.yawH, P.pitchH, P.roll + bend, S.smile);
    const KA = S.fz ? poseAlt(S.fz.mode || 'dig', S.fz.mt || 0) : S.fl ? poseAlt('run', S.fl.mt || 0) : P.J;
    for (let i = 0; i < 24; i++) { KBUF[i * 4] = KA[i][0]; KBUF[i * 4 + 1] = KA[i][1]; KBUF[i * 4 + 2] = KA[i][2]; KBUF[i * 4 + 3] = 0; }
    PBUF.fill(0); QBUF.fill(0);
    S.papers.slice(-14).forEach((pp, i) => {
      if (pp.Z < 0.5) return;
      const al = Math.min(1, pp.life / 1.5);
      PBUF[i * 4] = ly.f * pp.X / pp.Z; PBUF[i * 4 + 1] = ly.h0 + ly.f * (pp.Y + 0.02 - CH) / pp.Z; PBUF[i * 4 + 2] = pp.ang; PBUF[i * 4 + 3] = ly.f * 0.34 / pp.Z * al;
      // 回り（裏返ると負）・灰色・反り・寝ている度合い
      const fl = pp.pin ? 1 : pp.fl || 0;
      const spin = pp.pin ? 0.95 : mix(Math.cos(T * (pp.fr || 2) + (pp.ph || 0)), 1, fl);
      QBUF[i * 4] = Math.abs(spin) < 0.08 ? (spin < 0 ? -0.08 : 0.08) : spin;
      QBUF[i * 4 + 1] = pp.pin ? 0 : pp.g || 0;
      QBUF[i * 4 + 2] = mix(0.16 * Math.sin(T * 2.3 + (pp.ph || 0) * 3), 0.04, fl);
      QBUF[i * 4 + 3] = Math.round(pp.Z * 10) * 2 + (pp.pin ? 0 : Math.min(fl, 0.999));
    });
    const cr = ly.port ? 0.06 : 0.075;
    u4('uClk', -ly.a / 2 + cr + 0.05, 0.5 - cr - (ly.port ? 0.17 : 0.16), cr, 1);
    const cm = S.clock * TAU / 1.4;
    u4('uClkA', cm / 12, cm, cm * 7.3, 0);
    u4('uBod', Math.cos(P.Y), S.watch, S.freeze > 0 ? 1 : 0, S.stretch);
    // 並ぶ人（奥から手前の順）
    const items = [];
    const ag = S.ag && S.ag.k > 0.001 ? S.ag : null;
    items.push({ x: mx, z: mz, s: 1, a: 1, m: 1, lk: S.look, kid: 0, main: 1, ag: !!(ag && ag.main), first: 1 });
    for (const c of S.copies) {
      const sp = memberPos(c), code = c.code || (c.bag ? 2 : 0), agc = !!(ag && ag.who.indexOf(c) >= 0);
      if (c.kind === 'far') { items.push({ x: sp[0], z: sp[1], s: 1, a: c.a, m: c.code >= 3 ? c.m : 1, lk: S.copyLook, kid: 0, main: code, ag: agc }); continue; }
      // 扉から来た人：扉より奥にいるあいだは、扉の白い戸口の中だけに、白くにじんで見える
      const behind = T - c.t0 < EM_IN && sp[1] > ly.dz - 0.02, wh = clamp((sp[1] - ly.dz) / 2.4, 0, 1);
      items.push({ x: sp[0], z: sp[1], s: c.s, a: c.a, m: c.code >= 3 ? c.m : c.mm, lk: Math.max(S.look, S.copyLook), kid: behind ? 2 + wh : 1, main: code, ag: agc });
    }
    const seq = items.filter((it) => it.a > 0.01 || it.first).sort((p, q) => (q.first || 0) - (p.first || 0)).slice(0, NI);
    // 扉とオルゴールも並びに入れる。扉の奥を歩く人は、扉を描いたすぐあとに（扉の内側だけに）描く
    seq.forEach((it) => { it.oz = it.kid >= 2 ? ly.dz - 0.001 : it.z; });
    seq.push({ x: 0, z: ly.dz, oz: ly.dz, s: 1, a: 1, m: 1, lk: 0, kid: 8, main: 0, ag: false });
    seq.push({ x: 0, z: S.box.z, oz: S.box.z, s: 1, a: 1, m: 1, lk: 0, kid: 9, main: 0, ag: false });
    seq.sort((p, q) => q.oz - p.oz);
    FBUF.fill(0); GBUF.fill(0);
    seq.forEach((it, i) => { FBUF[i * 4] = it.x; FBUF[i * 4 + 1] = it.z; FBUF[i * 4 + 2] = it.ag ? -it.s : it.s; FBUF[i * 4 + 3] = it.a; GBUF[i * 4] = it.m; GBUF[i * 4 + 1] = it.lk; GBUF[i * 4 + 2] = it.kid; GBUF[i * 4 + 3] = it.main; });
    u4v('uF', FBUF); u4v('uG', GBUF);
    const tubeX = mx + 0.12 + S.tube.x, tubeY = 2.32 + 0.06 * S.stretch, tubeZ = mz - 0.28;
    u4('uTube', tubeX, tubeY, tubeZ, 1 - 0.3 * S.hold);
    u4('uDoor', ly.dx, ly.dz, S.door.ang, S.door.glow);
    u4('uBox', S.box.x, S.box.z, S.box.crank, 0);
    RBUF.fill(0);
    S.rip.slice(-6).forEach((r, i) => { RBUF[i * 4] = r[0]; RBUF[i * 4 + 1] = r[1]; RBUF[i * 4 + 2] = r[2]; RBUF[i * 4 + 3] = r[3]; });
    u4v('uRip', RBUF);
    u4('uMood', S.hold, S.stretch, agk, S.look);
    // 影：地平線の白い円のほうへ、ありえないほど長く伸びる。長押しで、もっと長く
    u4('uSh', ly.vpX / ly.f, 15 + 12 * S.hold, mx, mz);
    const g = S.ghost;
    if (g.a > 0.004) { const s = toScreen(g.X, g.Y, g.Z); u4('uGhost', (s[0] - W() / 2) / H(), (H() / 2 - s[1]) / H(), ly.f / g.Z, g.a); }
    else u4('uGhost', 0, 0, 1, 0);
    u4('uSky', ly.stairs[0], ly.stairs[1], ly.stairs[2], ly.vpX);
    draw(ly, seq);
    checkLive();
  }

  // 1こまを描く。人・扉・オルゴール・書類は、それがある四角だけを描く
  const box = (x0, y0, x1, y1) => { // 画面の座標（高さを1とする。まんなかが原点）
    const h = cv.height, w = cv.width, a = Math.floor(clamp(x0 * h + w / 2, 0, w)), b = Math.floor(clamp(y0 * h + h / 2, 0, h));
    const c = Math.ceil(clamp(x1 * h + w / 2, 0, w)) - a, d = Math.ceil(clamp(y1 * h + h / 2, 0, h)) - b;
    if (c < 1 || d < 1) return false;
    gl.scissor(a, b, c, d); return true;
  };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  let jNow = null;
  const joints = (b) => { if (jNow === b) return; jNow = b; gl.uniform4fv(UL.fig.uJ, b); };
  const span = (b) => { let x0 = 9, x1 = -9, y1 = 0; for (let i = 0; i < 24; i++) { x0 = Math.min(x0, b[i * 4]); x1 = Math.max(x1, b[i * 4]); y1 = Math.max(y1, b[i * 4 + 1]); } return [x0 - 0.32, x1 + 0.32, y1 + 0.32]; };
  function draw(ly, seq) {
    sizeTo(PIC, cv.width, cv.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, PIC.b);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    gl.useProgram(PG.bg); tri();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
    const f = ly.f, py = (Y, Z) => ly.h0 + f * (Y - CH) / Z;
    // 書類も、奥行きの順に人のあいだへ入れる（手前の人の後ろにある紙は、人に隠れる）
    const pp = []; for (let k = 0; k < 14; k++) if (PBUF[k * 4 + 3] > 0) pp.push([Math.floor(QBUF[k * 4 + 3] / 2) * 0.1, k]);
    pp.sort((a, b) => b[0] - a[0]);
    const paper = (k) => {
      const x = PBUF[k * 4], y = PBUF[k * 4 + 1], r = PBUF[k * 4 + 3] * 1.35;
      if (!box(x - r, y - r, x + r, y + r)) return;
      gl.useProgram(PG.paper);
      const q = QBUF[k * 4 + 3];
      gl.uniform4f(UL.paper.uFi, x, y, PBUF[k * 4 + 2], PBUF[k * 4 + 3]); gl.uniform4f(UL.paper.uGi, QBUF[k * 4], QBUF[k * 4 + 1], QBUF[k * 4 + 2], q); gl.uniform1f(UL.paper.uN, k);
      tri();
    };
    const sJ = span(JBUF), sK = span(KBUF);
    jNow = null;
    seq.forEach((it, i) => {
      while (pp.length && pp[0][0] > it.oz + 0.25) paper(pp.shift()[1]);
      const F = FBUF.subarray(i * 4, i * 4 + 4), G = GBUF.subarray(i * 4, i * 4 + 4);
      const prop = () => { gl.useProgram(PG.prop); gl.uniform4fv(UL.prop.uFi, F); gl.uniform4fv(UL.prop.uGi, G); tri(); };
      if (it.kid === 9) { const z = S.box.z, c = f * S.box.x / z, r = f * 0.36 / z; if (box(c - r, py(0, z) - r * 0.3, c + r, py(0, z) + r)) prop(); return; }
      if (it.kid === 8) { const z = ly.dz, c = f * ly.dx / z, r = f / z; if (box(c - r * 2.6, py(0, z) - r * 1.2, c + r * 2.6, py(0, z) + r * 4)) prop(); return; }
      if (it.a < 0.01) return;
      const sc = f * it.s / it.z, cx = f * it.x / it.z, y0 = py(0, it.z);
      if (it.kid < 0.5 && (it.main < 0.5 || it.main === 2) && box(cx - sc * 1.2, py(1.2 * it.s, it.z), cx + sc * 1.2, 0.5)) prop();
      else if (it.ag && box(cx - sc * 1.9, y0 - sc * 0.3, cx + sc * 1.9, y0 + sc * 2.9)) prop();
      const alt = it.main >= 3, sp = alt ? sK : sJ, L0 = it.m < 0 ? -sp[1] : sp[0], R0 = it.m < 0 ? -sp[0] : sp[1];
      if (!box(cx + sc * L0, y0 - sc * 0.15, cx + sc * R0, y0 + sc * sp[2])) return;
      gl.useProgram(PG.fig); joints(alt ? KBUF : JBUF);
      gl.uniform4fv(UL.fig.uFi, F); gl.uniform4fv(UL.fig.uGi, G); tri();
    });
    pp.forEach((x) => paper(x[1]));
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, PIC.t);
    gl.useProgram(PG.fin); tri();
  }

  // 1こまにかかった時間を、描き終わるまで待って測る。終わる前に次を頼まないので、重い端末でも仕事がたまって固まらない
  const ONE = new Uint8Array(4);
  function timed() {
    const a = performance.now();
    render();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, ONE);
    cost = performance.now() - a;
    if (cost > 250) { scale = Math.max(0.2, scale * 0.6); slow = 9; fast = 0; } // とても重い：すぐに粗くする
    else if (cost > 26) { if (++slow > 3) { scale = Math.max(0.2, scale * 0.85); slow = quality === 'auto' ? 0 : slow; } fast = 0; }
    else if (cost < 12) { slow = 0; if (++fast > 24) { scale = Math.min(1, scale * 1.1); fast = 0; } }
    skip = cost > 60 ? Math.min(12, Math.round(cost / 30)) : cost > 26 ? 1 : 0; // 重いときは、こまを休んでブラウザに手をあける
  }

  function frame(now) {
    if (lost) return;
    const dt0 = Math.min(last ? (now - last) / 1000 : 0.016, 0.1);
    last = now;
    if (D.hidden) { last = 0; requestAnimationFrame(frame); return; }
    if (!paused) {
      T += dt0 * speed;
      update(dt0 * speed);
      if (skip > 0) skip--; else timed();
    }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------------
  // 画面の座標と、床・おじさん・オルゴールの当たり
  // ---------------------------------------------------------------------
  function toP(px, py) { return [(px - W() / 2) / H(), (H() / 2 - py) / H()]; }
  function toScreen(X, Y, Z) { const ly = lay.cur; const x = ly.f * X / Z, y = ly.h0 + ly.f * (Y - CH) / Z; return [W() / 2 + x * H(), H() / 2 - y * H()]; }
  function floorAt(px, py) {
    const ly = lay.cur; const [x, y] = toP(px, py);
    if (y >= ly.h0 - 0.01) return null;
    const Z = ly.f * CH / (ly.h0 - y); return [x * Z / ly.f, Z];
  }
  function hitMan(px, py) {
    if (!curPose) return false;
    const ly = lay.cur; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const j of curPose.J) { const s = toScreen(ly.mx + j[0], j[1], ly.mz); x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); }
    const pad = 26;
    return px > x0 - pad && px < x1 + pad && py > y0 - pad * 2.2 && py < y1 + pad;
  }
  // 絵の扉（少し広めに押せる）
  function hitDoor(px, py) {
    const ly = lay.cur, a = toScreen(ly.dx - 0.53, 2.13, ly.dz), b = toScreen(ly.dx + 0.53, 0, ly.dz), pad = 14, mx = (a[0] + b[0]) / 2, hw = Math.max(24, (b[0] - a[0]) / 2 + pad);
    return Math.abs(px - mx) < hw && py > a[1] - pad && py < b[1] + pad;
  }
  // おじさんの顔と胴（腕や脚をのばしているときは、扉のほうを先に）
  function hitBody(px, py) {
    if (!curPose) return false; const ly = lay.cur, J = curPose.J; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < Math.min(5, J.length); i++) { const s = toScreen(ly.mx + J[i][0], J[i][1], ly.mz); x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); }
    const pad = 16; return px > x0 - pad && px < x1 + pad && py > y0 - pad * 2 && py < y1 + pad;
  }
  function hitBox(px, py) {
    if (S.box.x === null) return false;
    const s = toScreen(S.box.x, 0.07, S.box.z);
    return Math.hypot(px - s[0], py - s[1]) < Math.max(30, 0.16 * lay.cur.f / S.box.z * H());
  }

  // ---------------------------------------------------------------------
  // 操作
  // ---------------------------------------------------------------------
  const PT = { down: false, t0: 0, x: 0, y: 0, drag: false, moved: 0, id: null, real: 0 };
  const nowS = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  function input() {
    if (S.copies.some((c) => !c.out) && T - S.lastInput > 15) {
      // 戻ってきたあなたを、遠くの全員がいっせいに見る
      S.copyLookUntil = T + 7; S.copyLookT = T + 9;
      showNotice(L('あなたが戻ると、遠くの全員が、いっせいにこちらを見ました。', 'When you came back, every one of them, far away, turned to look at you at once.'), 8000);
    }
    S.lastInput = T; S.nextCopy = Math.max(S.nextCopy, T);
  }
  function toggleLook(force) {
    const on = force === undefined ? !S.lookOn : force;
    if (on === S.lookOn) return;
    S.lookOn = on;
    if (on) { S.lookSince = T; showNotice(L('彼が、こちらを見ました。踊りは止まりません。', 'He has turned to look at you. He does not stop dancing.'), 6000); }
    else {
      // 目をそらしても、こちらを見た顔が、写真に二重写しのように残る
      if (curPose && S.look > 0.4) { const ly = lay.cur, h = curPose.J[3]; S.ghost = { a: Math.min(1, S.look), X: ly.mx + h[0], Y: h[1], Z: ly.mz }; }
      showNotice(L('彼は目をそらしました。絵には、こちらを見た顔が、二重写しのように残っています。', 'He looks away. In the picture, the face that looked at you stays behind, like a double exposure.'), 7000);
    }
  }
  function ripple(fx, fz, amp) { S.rip.push([fx, fz, T, amp]); if (S.rip.length > 6) S.rip.shift(); }
  // 扉をたたくたびに、扉の奥から、同じおじさんがもう一人、踊りながら出てくる。
  // 画面がいっぱいなら、扉は開いても、もう誰も出てこない
  function knock(auto) {
    auto = auto === true;
    if (!auto) input();
    const dr = S.door;
    dr.t0 = T; dr.openUntil = T + 3.4;
    const si = S.copies.length < CAP ? freeSpot('door') : -1;
    if (si < 0) {
      if (reduce) {
        // 動きを減らす設定では、誰も走って逃げないので、いちばん前からいる一人が、静かに扉の奥へ帰る
        const old = S.copies.find((c) => c.kind === 'door' && !c.out && !c.code);
        if (old) old.out = true;
      }
      if (!auto) showNotice(L('扉は開きましたが、もう誰も出てきません。ここは、いっぱいです。', 'The door opened, but no one else came out. There is no more room.'), 6000);
    } else {
      const t0 = Math.max(T, dr.lastOut + 1.3);
      dr.lastOut = t0; dr.n++;
      S.copies.push({ kind: 'door', si, a: 0, out: false, bag: dr.n % 3 !== 1, dx: 0, dz: 0, code: 0, m: 1, mm: dr.n % 2 ? -1 : 1, s: 0.92 + 0.08 * Math.random(), t0 });
      const nD = S.copies.filter((c) => c.kind === 'door').length;
      showNotice(auto ? L('扉が、ひとりでに開きました。奥から、また彼が踊りながら出てきます。', 'The door opened by itself. Another him comes dancing out from deep inside.')
        : nD === 1 ? L('扉が、ひとりでに開きました。奥のまっ白な中から、同じ彼が踊りながら出てきます。', 'The door opened by itself. From the pure white inside, the same him comes dancing out.')
          : L(`扉の奥から、また彼が出てきました（扉から来た人：${nD}人）。`, `Another him came out of the door (${nD} from the door).`), 6000);
    }
    if (paused) render();
  }
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    input();
    PT.down = true; PT.x = px; PT.y = py; PT.t0 = T; PT.real = nowS(); PT.moved = 0; PT.id = e.pointerId;
    PT.drag = hitBox(px, py);
    try { if (cv.setPointerCapture && e.pointerId !== undefined) cv.setPointerCapture(e.pointerId); } catch (err) { /* 何もしない */ }
  });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    S.tube.tx = clamp((px / W() - 0.5) * 0.9, -0.45, 0.45);
    if (cv.style) cv.style.cursor = PT.drag ? 'grabbing' : hitBox(px, py) ? 'grab' : hitDoor(px, py) && !hitBody(px, py) ? 'pointer' : 'crosshair';
    if (!PT.down) return;
    PT.moved = Math.max(PT.moved, Math.hypot(px - PT.x, py - PT.y));
    if (PT.drag) {
      const ly = lay.cur, fp = floorAt(px, py);
      if (fp) {
        // 下の 90px と、おじさんの足もとには置けない
        const zMin = Math.max(ly.mz - 1.6, floorAt(W() / 2, H() - 96) ? floorAt(W() / 2, H() - 96)[1] : 2.4);
        S.box.z = clamp(fp[1], zMin, 9);
        const halfW = (W() / 2 - 40) / H() * S.box.z / ly.f;
        S.box.x = clamp(fp[0], -halfW, halfW);
        if (Math.abs(S.box.x - ly.mx) < 0.45 && Math.abs(S.box.z - ly.mz) < 0.45) S.box.x = ly.mx + (S.box.x < ly.mx ? -0.45 : 0.45);
      }
      if (paused) render();
    }
  });
  const endPointer = (e, cancel) => {
    if (!PT.down) return;
    const r = cv.getBoundingClientRect(), px = (e && e.clientX !== undefined ? e.clientX - r.left : PT.x), py = (e && e.clientY !== undefined ? e.clientY - r.top : PT.y);
    const dur = nowS() - PT.real;
    const wasHold = S.holding;
    PT.down = false; S.holding = false;
    if (cancel) { PT.drag = false; return; }
    if (PT.drag) {
      if (PT.moved < 10) { S.box.wind = 1; showNotice(L('オルゴールのねじを巻きました。踊りが少し速くなります。', 'You wound the music box. The dance speeds up a little.'), 5000); }
      PT.drag = false;
    } else if (!wasHold && dur < 0.6 && PT.moved < 16) {
      if (hitDoor(px, py) && !hitBody(px, py)) knock(false); // 絵の扉に触れると、扉が開く
      else if (hitMan(px, py)) toggleLook();
      else { const fp = floorAt(px, py); if (fp) ripple(fp[0], fp[1], 1); }
    }
    if (paused) render();
  };
  cv.addEventListener('pointerup', (e) => endPointer(e, false));
  cv.addEventListener('pointercancel', (e) => endPointer(e, true));
  cv.addEventListener('pointerleave', (e) => { if (PT.down && !PT.drag) endPointer(e, true); });
  // キーを押すと、遠くの扉が開く（ボタンや入力欄の上では何もしない）
  D.addEventListener('keydown', (e) => {
    const t = e.target, tag = t && t.tagName ? t.tagName : '';
    if (e.key === 'Escape') { B.classList.remove('immersive'); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['BUTTON', 'SELECT', 'INPUT', 'TEXTAREA', 'A', 'SUMMARY'].includes(tag)) return;
    if (B.classList.contains('gated')) return;
    if (!e.key || e.key.length !== 1 && e.key !== 'Enter') return;
    if (e.key === ' ' && e.preventDefault) e.preventDefault();
    knock();
  });

  // ---------------------------------------------------------------------
  // ボタン
  // ---------------------------------------------------------------------
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); last = 0; };
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const lookBtn = $('look');
  if (lookBtn) lookBtn.addEventListener('click', () => { input(); toggleLook(); if (paused) render(); });
  const doorBtn = $('door');
  if (doorBtn) doorBtn.addEventListener('click', () => knock(false));
  $('restart').addEventListener('click', () => { seed(); if (paused) { T = 30; warm(); render(); } });
  $('quality').addEventListener('change', (e) => { quality = e.target.value; if (paused) render(); });
  $('immerse').addEventListener('click', () => B.classList.add('immersive'));
  $('restore').addEventListener('click', () => B.classList.remove('immersive'));
  window.addEventListener('resize', () => { lay.cur = layout(); if (paused) render(); });


  // ---------------------------------------------------------------------
  // はじまり
  // ---------------------------------------------------------------------
  function warm() { const t1 = T; T = 0; S.lastInput = 0; while (T < t1) { T += 0.1; S.lastInput = T; update(0.1); } }
  seed();
  const NOTICE = L('どこまでも平らな地面の上に、蛍光灯が一本だけ吊られています。明るさはゆっくり変わります。「動きを止める」でいつでも止められます。', 'A single fluorescent tube hangs over an endless flat ground. Brightness changes slowly. You can press “Pause” at any time.');
  const go = () => {
    if (reduce) { T = 30; warm(); setPaused(true); render(); showNotice(L('動きを減らす設定に合わせて、止めた状態で表示しています。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. Press “Resume” to start.'), 12000); }
    else { showNotice(NOTICE, 9000); setPaused(false); }
  };
  if (!entered) {
    // 毒の棟：入る前に、毎回たずねる（保存しないので、毎回）。入口の確認のうしろに、止まった絵を出しておく
    paused = true; T = 12; warm(); timed();
    onEnter = () => { go(); if (pauseBtn.focus) pauseBtn.focus(); };
    requestAnimationFrame(frame);
    return;
  }
  go();
  requestAnimationFrame(frame);
  }
})();
