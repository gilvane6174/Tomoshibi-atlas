// 吉岡美術館「毒と静寂」の展示に共通の動き（No. 02 から先の展示で使う）。
// 何も送らず、何も保存しない。音は使わない。明るさは何秒もかけてゆっくり変える（点滅・急な明るさの変化は使わない）。
// どの展示かは body の data-work で決める：constellations / forest / sea / window
// シュルレアリスム・ダークファンタジー・心理的な怖さ・不条理・リミナルスペースの方向へ作り直した。
// 不穏の棟だけ、白黒の手描き（チョークと鉛筆の線・細い雨の筋）に仕上げ、各展示にこちらを見る顔（starer）を足した。静寂の棟は変えていない。
//   絵の層は2枚：WebGL の背景（星雲・森・海・窓辺）と、その上の 2D の層（花・蛇・老人の舟・窓の外の名所と人）。
(function () {
  'use strict';
  const D = document;
  const B = D.body;
  const WORK = B.dataset.work;
  const EN = D.documentElement.lang === 'en';
  const L = (ja, en) => (EN ? en : ja);
  const $ = (id) => D.getElementById(id);
  const cv = $('scene');
  const fx = $('fx');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- シェーダー（共通の部品） ----------
  const COMMON = `
precision highp float;
uniform vec2 uR; uniform float uT, uB, uM, uX, uY; uniform vec4 uP[24]; uniform int uN;
uniform sampler2D uTexO; uniform float uTexOn;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*vn(p);p=m*p;a*=.5;}return s;}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float starL(vec2 p,float sc,float th,float t){vec2 g=p*sc,id=floor(g),f=fract(g)-.5;float h=h1(id);
  vec2 o=vec2(h1(id+3.1),h1(id+7.7))-.5;float d=length(f-o*.7);float tw=.55+.45*sin(t*(.6+h*1.8)+h*40.);
  return step(th,h)*tw*(.0015/(d*d+.0015))*smoothstep(.5,.15,d);}
`;
  const MAIN = `
uniform float uPost;
void main(){vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;vec3 c=scene(p);
  if(uPost<.5){vec2 v=gl_FragCoord.xy/uR-.5;c*=1.-.55*dot(v,v)*1.6;}
  c=c/(1.+c*.55);
  if(uPost<.5) c+=(h1(gl_FragCoord.xy+fract(uT))-.5)/255.;
  gl_FragColor=vec4(max(c,0.),1.);}
`;
  // ---------- No. 02 誰も知らない星座 ----------
  // uX：星座が汚い輪になる崩れ（0〜1）。色が濁り、線が震える
  const SC_CONST = `
// 星雲に暗いちりの筋と明るい芯を足して奥行きを出す。
// 星雲のどこかに、星のない丸い穴がひとつ開いていて、まわりの光をゆがめながら、ゆっくり呼吸するように大きさを変える。
vec3 scene(vec2 p){
  float t=uT; float asp=uR.x/uR.y;
  vec2 hc=vec2(.22*asp*sin(t*.011+1.),.06+.1*cos(t*.017)); float hr=(.075+.012*sin(t*.23))*(1.+max(uY,0.)*.9); // uY＞0 のとき、穴が星を飲みこもうとふくらむ
  vec2 hd=p-hc; float hl=length(hd)+.008*(fbm(vec2(atan(hd.y,hd.x)*3.,t*.1))-.5);
  vec2 pl=p-hd/max(hl,1e-3)*hr*hr*2.6/max(hl,hr*.9); // 穴のまわりで光が曲がる
  vec2 q=pl*1.5+vec2(t*.012,-t*.007);
  float w=fbm(q*1.2+t*.015);
  float n1=fbm(q+w*1.6);
  float n2=fbm(q*1.9-w*1.2+vec2(3.1,-t*.01));
  float fil=fbm(q*4.+w*2.5+5.);
  vec3 c=vec3(.012,.006,.028);
  c+=vec3(.06,.03,.12)*fbm(q*.5+1.);
  c+=vec3(.42,.95,.22)*pow(smoothstep(.25,.85,n1),2.)*.75*(.7+.6*fil);
  c+=vec3(.95,.16,.68)*pow(smoothstep(.2,.8,n2),2.2)*.85*(.75+.5*fil);
  c+=vec3(.12,.7,.78)*pow(smoothstep(.15,.7,n1*n2*1.6),2.)*.35;
  c+=vec3(1.,.9,.85)*pow(smoothstep(.62,.9,n1*.6+n2*.6),3.)*.35; // 明るい芯
  c*=.5+.5*smoothstep(.2,.7,fbm(q*2.6+7.));
  float dust=smoothstep(.48,.8,fbm(q*3.2+w*2.+11.))*smoothstep(.3,.6,n1+n2*.5);
  c*=1.-.5*dust; // 暗いちりの筋
  c+=vec3(.9,.92,1.)*starL(pl*.6+7.,30.,.9,t)*.35*(1.-dust);
  c*=.82+.18*uB;
  c=mix(c,c*vec3(.75,.7,.5)+vec3(.02,.015,0.),uX*.6);
  c+=vec3(.85,.9,1.)*(starL(pl,22.,.86,t)*.8+starL(pl+3.7,45.,.8,t*1.3)*.55+starL(pl+9.1,90.,.75,t*1.7)*.35)*(1.-dust*.7);
  // 星のない穴：中は真っ暗、縁にだけうすい光の輪
  float hole=smoothstep(hr,hr*.8,hl);
  c=mix(c,vec3(.0,.0,.004),hole);
  c+=vec3(.9,.35,.8)*exp(-pow((hl-hr)*90.,2.))*.18+vec3(.5,1.,.4)*exp(-pow((hl-hr*1.06)*120.,2.))*.08;
  vec3 Lc=vec3(0.);
  for(int i=0;i<23;i++){
    if(i+1>=uN) break;
    vec4 a=uP[i]; vec4 b=uP[i+1];
    if(floor(a.w)!=floor(b.w)) continue;
    float len=length(b.xy-a.xy); if(len>.7&&uX<.5) continue;
    float ag=smoothstep(0.,5.,t-max(a.z,b.z));
    vec2 ba=b.xy-a.xy; float hh=clamp(dot(p-a.xy,ba)/dot(ba,ba),0.,1.);
    vec2 pp=p+uX*.006*vec2(sin(hh*40.+t*9.),cos(hh*37.-t*8.));
    float d=seg(pp,a.xy,b.xy);
    vec3 lc=mix(vec3(.6,1.,.35),vec3(1.,.35,.85),.5+.5*sin(t*.35+float(i)*1.7+hh*3.));
    lc=mix(lc,vec3(.55,.45,.25),uX*.8);
    float pulse=exp(-pow(fract(hh-t*.12+float(i)*.31)-.5,2.)*90.);
    Lc+=lc*ag*(smoothstep(.0035+uX*.003,0.,d)*.45+.0016/(d+.006)*.16)*(1.+pulse*1.4*(1.-uX));
  }
  for(int i=0;i<24;i++){
    if(i>=uN) break;
    vec4 s=uP[i]; float a=smoothstep(0.,4.5,t-s.z);
    vec2 dd=p-s.xy; float d=length(dd);
    vec3 sc=mix(vec3(.75,1.,.45),vec3(1.,.48,.9),fract(s.w));
    sc=mix(sc,vec3(.7,.6,.35),uX*.7);
    float tw=.8+.2*sin(t*.9+s.w*20.);
    Lc+=sc*a*tw*(.00035/(d*d+.00012)+.07*exp(-d*13.));
    vec2 ad=abs(dd);
    Lc+=sc*a*tw*.35*(1.-uX)*(exp(-ad.y*420.)*exp(-ad.x*28.)+exp(-ad.x*420.)*exp(-ad.y*28.));
  }
  // 空の顔はやめた。かわりに、穴が星を飲みこむときだけ、穴の奥に渦が見える
  if(uY>0.){ float sw=atan(hd.y,hd.x)+6./(hl*40.+1.)-t*1.5;
    c+=vec3(.55,.5,.6)*uY*smoothstep(hr*2.2,hr,hl)*smoothstep(hr*.35,hr*.9,hl)*(.5+.5*sin(sw*5.))*.22; }
  return c+Lc;
}
`;

  // ---------- No. 03 時間のない森 ----------
  // uX：花で埋まるほど、画面が気持ちの悪い色になる（0〜1）
  const SC_FOREST = `
// 奥の明るい隙間からライム色の光の筋が差し込む、終わりのない森。
// 幹は樹皮と縁の光で立体に、何本かは根が地面に届かず宙に浮いている。木々の間の暗がりに、ときどき二つの小さな光（目）がゆっくり灯って、ゆっくり消える。
float bark(vec2 q){ return fbm(vec2(q.x*30.,q.y*4.))*.6+fbm(vec2(q.x*80.,q.y*12.))*.4; }
vec3 scene(vec2 p){
  float t=uT;
  vec2 S=vec2(.06,.02); // 奥の光源
  vec3 c=mix(vec3(.02,.045,.035),vec3(.05,.015,.06),smoothstep(-.2,.55,p.y));
  float ds=length((p-S)*vec2(.8,1.3));
  // 森の奥の光を、ゆっくり色の移るオーロラの光に（芯は黄緑、まわりは青緑、外は桃と紫）
  float hu=t*.018+p.x*.35;
  vec3 auA=vec3(.35,1.,.55), auB=vec3(.15,.8,.95), auC=vec3(.95,.3,.8), auD=vec3(.55,.35,1.);
  vec3 sc1=mix(auA,auB,.5+.5*sin(hu*2.3)), sc2=mix(auC,auD,.5+.5*sin(hu*1.7+1.3));
  c+=mix(vec3(.55,1.,.35),sc1,.7)*(.42*exp(-ds*3.))*(.85+.15*uB)+mix(sc1,sc2,.75)*.36*exp(-ds*1.5)+vec3(.7,1.,.6)*.22*exp(-ds*9.);
  c+=vec3(.9,.2,.7)*.16*exp(-length(p-vec2(-.6,.4))*2.2)+vec3(.2,.6,1.)*.12*exp(-length(p-vec2(.75,.35))*2.4);
  // オーロラの幕：木々の上のすき間に、緑・青緑・桃・紫の光の幕が、ゆっくり波打って垂れる（木と葉にさえぎられる）
  vec3 aur=vec3(0.);
  for(int k=0;k<3;k++){ float fk=float(k);
    float ax=p.x*(1.05+fk*.4)+fk*1.9;
    float cur=.1+fk*.075+.055*sin(ax*1.9+t*.06+fk*2.)+.05*(fbm(vec2(ax*1.4,t*.025+fk*3.))-.5);
    float d=p.y-cur;
    float band=smoothstep(-.015,.05,d)*exp(-max(d,0.)*(4.2-fk*.9));
    float str=.5+.5*sin(ax*31.+fbm(vec2(ax*5.,t*.04+fk))*7.); str=.35+.65*str*str;
    float hh2=fract(ax*.42+t*.006+fk*.31+.1);
    vec3 pal=hh2<.25?mix(auA,auB,hh2*4.):hh2<.5?mix(auB,auD,(hh2-.25)*4.):hh2<.75?mix(auD,auC,(hh2-.5)*4.):mix(auC,auA,(hh2-.75)*4.);
    vec3 col=mix(mix(pal,vec3(.8,1.,.85),.25*exp(-max(d,0.)*30.)),mix(auC,auD,.5+.5*sin(ax*1.3+fk)),smoothstep(.05,.3,d)*.7);
    aur+=col*band*str*(.4-.1*fk);
  }
  aur*=.8+.2*sin(t*.09);
  c+=aur*.6;
  // 光の筋：光源から放射状、木漏れの切れ目でまだら
  vec2 dv=p-S; float ang=atan(dv.y,dv.x); float rr=length(dv);
  float rays=smoothstep(.45,.85,fbm(vec2(ang*7.,t*.03)))*smoothstep(.0,.15,rr)*exp(-rr*1.4);
  vec3 rayC=mix(vec3(.55,1.,.35),mix(auB,auC,.5+.5*sin(ang*3.+t*.02)),.6);
  float occl=1.;
  for(int Li=3;Li>=0;Li--){
    float fl=float(Li); float sc=2.4/(1.+fl*.65); float off=t*.005*(fl+1.)+fl*13.7;
    vec2 q=vec2(p.x*sc+off,p.y);
    float w=.24; float id=floor(q.x/w); float h=h1(vec2(id,fl));
    float cx=(id+.5+(h-.5)*.6)*w;
    float flo=step(.8,h1(vec2(id,fl+30.)))*(.08+.1*h1(vec2(id,fl+31.)))*(1.+.2*sin(t*.15+h*9.)); // 宙に浮いた木
    float gy=-.115+fl*.03-.02*fbm(vec2(q.x*2.,fl)); // 地面を上げ、手前に広い森の床を見せる
    float tw=w*(.045+.06*h)*(1.+.9*smoothstep(gy+.2+flo,gy+flo,p.y));
    float x=q.x-cx+.016*sin(p.y*4.+h*20.)+.012*fbm(vec2(p.y*6.,id));
    float trunk=smoothstep(tw,tw*.7,abs(x))*step(.35,h)*smoothstep(gy+flo-.01,gy+flo+.02,p.y);
    // 宙に浮いた木の下に垂れる根
    float rootN=floor((x/tw)*2.5); float rx=fract((x/tw)*2.5)-.5+.15*sin(p.y*30.+rootN);
    float roots=smoothstep(.12,.04,abs(rx))*step(abs(x),tw*1.3)*step(p.y,gy+flo+.01)*smoothstep(gy+flo-.09-.05*h1(vec2(rootN,id)),gy+flo,p.y)*step(.001,flo)*step(.35,h);
    float cn=fbm(vec2(q.x*3.,p.y*2.5)+fl*4.+vec2(0.,t*.01));
    float canopy=smoothstep(0.,.16,p.y-(.24+fl*.03)+(cn-.5)*.6);
    float vx=q.x*7.+h; float vid=floor(vx);
    float vine=smoothstep(.03,0.,abs(fract(vx+.02*sin(p.y*9.+vid))-.5))*step(.62,h1(vec2(vid,fl+9.)))*smoothstep(.05,.35,p.y+.35*h1(vec2(vid,fl)));
    float gnd=smoothstep(.02,-.02,p.y-gy);
    float m=max(max(max(trunk,roots),canopy),max(vine*.85,gnd));
    vec3 fogc=mix(vec3(.24,.52,.2),vec3(.38,.16,.44),smoothstep(-.2,.5,p.y))*(.6-fl*.13);
    fogc=mix(fogc,mix(vec3(.12,.42,.5),vec3(.46,.14,.36),.5+.5*sin(q.x*1.3+fl*2.+t*.02))*(.6-fl*.13),.45); // 奥ほど青緑・桃に色づく霧
    vec3 sil=mix(fogc,vec3(.004,.01,.009),.3+fl*.23);
    // 手前の幹：樹皮の凹凸と、光源側の縁の光
    float side=clamp(x/tw,-1.,1.); float facing=sign(S.x*sc+off-q.x)*side;
    float b=bark(vec2(x/tw,p.y+id));
    vec3 tc=sil*(.6+.6*b)+vec3(.45,.9,.3)*smoothstep(.55,.95,facing)*(.25+.2*b)*(1.-fl*.2)*exp(-abs(p.x-S.x)*.8);
    vec3 colr=mix(sil,tc,max(trunk,roots)*(fl<1.5?1.:.5));
    c=mix(c,colr,m*(.6+fl*.13));
    occl*=1.-m*(.35-fl*.06);
    // 木の間の霧
    float fg=fbm(vec2(p.x*1.5+t*.02*(fl+1.),p.y*3.-t*.01)+fl*2.);
    c+=vec3(.35,.8,.3)*.08*fg*smoothstep(.2,-.4,p.y)*(1.-fl*.2);
  }
  c+=rayC*rays*.24*(.4+.6*occl);
  c+=aur*.5*(.25+.75*occl); // 木々のすき間からのぞくオーロラ
  // --- forest: 森の床（落ち葉・苔・小枝）。蛇はこの上を這う。奥の光の隙間に向かって、濡れた落ち葉が細く光る
  { float fy=-.095-.012*fbm(vec2(p.x*3.,5.));
    float fm=smoothstep(fy+.012,fy-.02,p.y);
    if(fm>0.){
      float z=.18/max(fy+.035-p.y,.008);
      vec2 g=vec2(p.x*z,z);
      float det=smoothstep(9.,3.5,z);
      float lf=0., lsh=0.;
      for(int k=0;k<3;k++){ float fk=float(k); vec2 gg=g*vec2(7.,4.)*(1.+fk*.6)+fk*3.7; vec2 id=floor(gg), f=fract(gg)-.5;
        float h=h1(id+fk*13.), an=h*6.28; vec2 o=(vec2(h1(id+2.),h1(id+5.))-.5)*.4; vec2 r=mat2(cos(an),-sin(an),sin(an),cos(an))*(f-o);
        float d=length(r*vec2(1.,2.2))+.05*sin(atan(r.y,r.x)*9.)*h; float lv=smoothstep(.43,.33,d)*det; float vein=smoothstep(.035,0.,abs(r.y))*lv;
        lsh=max(lsh*(1.-lv),smoothstep(.52,.4,length((r-vec2(.04,-.05))*vec2(1.,2.2)))*(1.-lv)*det);
        lf=mix(lf,(.35+.65*h)*(1.-vein*.4)*(.7+.3*smoothstep(-.3,.3,r.x)),lv); }
      float moss=smoothstep(.52,.78,fbm(g*.8+7.));
      // チョークの線が増えすぎないように、葉の明暗の差は小さく、やわらかく
      vec3 fc=mix(vec3(.02,.017,.012),vec3(.034,.028,.018),lf)*(1.-lsh*.18);
      fc=mix(fc,vec3(.022,.04,.018)*(.8+.4*fbm(g*7.)),moss*.6);
      fc*=.8+.4*fbm(g*1.3+2.);
      float wet=pow(lf,2.5)*exp(-abs(p.x-S.x)*1.8)*smoothstep(-.55,-.12,p.y);
      fc+=vec3(.45,.9,.3)*wet*.06;
      fc+=vec3(.3,.6,.2)*.07*exp(-length((p-S)*vec2(.55,2.4))*2.);
      fc*=.5+.5*smoothstep(-.55,-.12,p.y);
      c=mix(c,fc,fm);
    } }
  // 地面を這う酸の霧
  float gf=fbm(vec2(p.x*2.2-t*.04,p.y*7.)+fbm(p*3.+t*.02));
  c+=vec3(.5,.95,.3)*smoothstep(.45,.8,gf)*smoothstep(-.15,-.42,p.y)*.18;
  // 暗がりの目：二つの小さな光がゆっくり灯って、ゆっくり消える
  for(int k=0;k<3;k++){ float fk=float(k); float ph=t*.05+fk*2.1; float cyc=floor(ph); float u=fract(ph);
    vec2 ep=vec2((h1(vec2(cyc,fk))-.5)*1.4,-.05+.25*h1(vec2(cyc,fk+4.)));
    float a=smoothstep(.0,.2,u)*smoothstep(.6,.35,u)*step(.45,h1(vec2(cyc,fk+8.)))*(1.-uX);
    float sp=.012+.006*h1(vec2(cyc,fk+2.));
    float e=0.; for(int j=0;j<2;j++){ vec2 eq=p-ep-vec2((float(j)-.5)*sp,0.); e+=.000006/(dot(eq*vec2(1.,1.8),eq*vec2(1.,1.8))+.000004); }
    c+=vec3(.85,1.,.4)*e*a*.5; }
  // 漂う胞子
  for(int k=0;k<3;k++){
    float fk=float(k); vec2 g=p*(7.+fk*5.);
    g.y+=sin(t*.13+fk*2.)*1.6;
    g.x+=t*.03*(fk-1.);
    vec2 id=floor(g); vec2 f=fract(g)-.5; float h=h1(id+fk*11.);
    vec2 o=vec2(sin(t*.3+h*20.),cos(t*.25+h*13.))*.3;
    float d=length(f-o);
    c+=mix(vec3(.6,1.,.4),vec3(1.,.4,.9),h)*step(.72,h)*(.0012/(d*d+.0012))*.35*(.55+.45*sin(t*.8+h*30.));
  }
  // 花に埋もれるほど、黄ばんだ緑と打ち身のような紫に濁る
  float lum=dot(c,vec3(.3,.55,.15));
  vec3 sick=vec3(lum)*vec3(1.25,1.15,.45)+vec3(.05,.06,0.)+vec3(.18,.02,.16)*fbm(p*3.+t*.05);
  c=mix(c,sick,uX*.85);
  return c;
}
`;

  // ---------- No. 04 言葉を救う海 ----------
  // uX：霧（0〜1）。uY：老人のランタンの横位置（-9 で消す）
  const SC_SEA = `
// オーロラは折れ曲がるカーテンのように縦の筋を持ち、ゆっくり波打つ。
// 空いっぱいの顔はやめた。空は天の川と細かな星の色、月は海と影のある円盤と暈（かさ）、
// 海は細かなさざ波・雨の輪・波がしらの泡・月の光の道で、映画のような奥行きにする。霧の向こうの大きな人影（顔はない）は残す。
// スマホの縦長画面では水平線を上げ、海と言葉が浮かぶ範囲を画面の半分より上に収める。
// 手前（画面の下の方）は、濡れた黒い砂の波打ちぎわ。下部の文字やボタンの後ろには、主役を置かない。
// 空のオーロラは、ゆっくり垂れ下がって揺れる病んだ色のカーテン（緑・紫・青白）。月は変えない。
float H0=-.06, NE=-.3, r4eMoonK=1.; // r4eMoonK：濡れた砂に映すときは月の円盤を消す（ぼやけた光だけ別に足す）
void r4eBand(){ float k=smoothstep(.6,1.4,uR.x/uR.y); H0=mix(.22,-.06,k); NE=mix(0.,-.3,k); }
float r4eManY(){ return H0-.58*(H0-NE); }
// 波打ちぎわの線（ゆっくり寄せては返す。20秒ほどの周期）
float r4eShore(float x,float t){ return NE+.006*(fbm(vec2(x*7.,t*.03))-.5)+.007*sin(t*.3+x*1.7)+.004*sin(t*.17-x*3.1); }
vec2 moonC(){ float a=uR.x/uR.y; return vec2(min(.48,.5*a-.12),.34); }
vec3 sky(vec2 p,float t){
  float y=p.y-H0;
  vec3 c=mix(vec3(.05,.022,.08),vec3(.004,.006,.02),smoothstep(0.,.66,y));
  c+=vec3(.32,.08,.3)*exp(-y*6.)*.5+vec3(.05,.12,.12)*exp(-abs(y-.22)*7.)*.12;
  // 天の川：斜めの帯と、その中の暗いちりの筋
  float mb=exp(-pow((p.y-H0-.22-p.x*.32)*3.6,2.))*smoothstep(0.,.18,y);
  float mw=fbm(p*vec2(5.,8.)+3.)*(.5+fbm(p*15.+7.));
  c+=vec3(.26,.22,.32)*mb*mw*.4;
  c*=1.-.55*mb*smoothstep(.48,.72,fbm(p*vec2(8.,15.)+1.3));
  float sv=smoothstep(H0,H0+.2,p.y);
  c+=vec3(.95,.93,1.)*(starL(p,40.,.85,t)*.6+starL(p*1.7+4.,70.,.88,t)*.35)*sv;
  c+=vec3(1.,.8,.62)*starL(p*1.3+9.,110.,.8,t*1.2)*.3*sv*(.4+mb*1.6);
  c+=vec3(.7,.8,1.)*starL(p*.9+2.,160.,.78,t*.8)*.22*sv*(.3+mb*2.);
  // オーロラ：病んだ色のカーテン。下のふちは青白く鋭く、上へ緑、さらに上は打ち身のような紫へ溶ける。
  // 布のように折れ、ゆっくり横へ流れ、ところどころ穴があいたように暗く抜ける。明るさは何十秒もかけてしか変わらない。
  float SH=max(.5-H0,.2);
  for(int k=0;k<4;k++){ // カーテンを4枚に、明るく（オーロラらしさを強く）
    float fk=float(k);
    float sx=p.x/max(SH*1.8,.6);
    // 裾の線：大きくゆっくり折れ曲がる（布が手前に折れたところほど明るい）
    float ph=sx*(2.2+fk*.7)+t*.02*(1.+fk*.4)+fk*2.9;
    float fold=.16*sin(ph)+.07*sin(ph*2.3-t*.03+fk)+.05*(fbm(vec2(sx*2.,t*.015+fk*3.))-.5);
    float bright=.55+.45*abs(cos(ph))*.8+.2*smoothstep(.7,1.,abs(cos(ph)));
    float yc=H0+SH*(.36+fk*.17)+fold*SH*.8;
    float up=(p.y-yc)/SH;
    float xs=sx*(1.+fk*.2)+fold*1.4;
    float hem=smoothstep(-.07,.02,up+.05*(vn(vec2(xs*24.,fk*3.))-.5)); // 筋ごとに裾の長さがちがい、下はぼやけて消える
    float s1=vn(vec2(xs*70.-t*.03,fk*11.+up*.5)), s2=vn(vec2(xs*18.+t*.02,fk*5.));
    float stri=pow(s1,1.4)*(.5+.8*s2);                       // 縦に垂れる細い筋（ゆっくり横へ流れる）
    float fill=exp(-max(up,0.)*14.);                          // 裾のすぐ上だけの、うすい光の膜
    float rays=stri*exp(-max(up,0.)*(3.5+fk));                // 上へ長く垂れる光の筋
    float env=.3+.7*smoothstep(.24,.55,fbm(vec2(sx*1.1+t*.006,fk*7.3))); // カーテンは途切れ途切れ
    float rot=1.-.7*smoothstep(.45,.72,fbm(vec2(xs*2.2-t*.01,up*2.+fk*5.))); // 腐った布の穴のように暗く抜ける
    float sway=.8+.2*sin(t*.06+fk*2.3+sx);
    float A=hem*(fill*.12+rays*1.7)*env*rot*bright*sway;
    vec3 ac=mix(vec3(.66,.9,1.),vec3(.38,1.,.36),smoothstep(0.,.05,up)); // 裾は青白、すぐ上は緑
    ac=mix(ac,vec3(.7,.92,.26),smoothstep(.05,.2,up)*.4);                 // 黄ばんだ緑
    ac=mix(ac,vec3(.6,.14,.66),smoothstep(.12,.45,up));                   // 打ち身のような紫
    c+=ac*A*(1.15-fk*.2)*(.85+.15*uB);
    c+=vec3(.55,.85,.9)*exp(-pow((up+.01)/.035,2.))*env*rot*bright*sway*(.6+.4*s2)*.09; // 裾をつなぐ、ぼんやりした青白い帯
  }
  // 空全体にうすく漂う、病んだ緑のもや
  c+=vec3(.03,.07,.04)*smoothstep(.0,.35,(p.y-H0)/SH)*smoothstep(.45,.8,fbm(vec2(p.x*2.+t*.01,p.y*3.)))*.6;
  // 空の高いところまで、緑と紫の光がうっすら広がる
  { float hy=(p.y-H0)/SH; c+=mix(vec3(.05,.16,.08),vec3(.1,.04,.14),smoothstep(.2,.9,hy))*smoothstep(.05,.4,hy)*(.5+.5*fbm(vec2(p.x*.9-t*.008,hy*1.4)))*.55; }
  // 月：ふちが暗く、海（暗い模様）とクレーターがあり、まわりに暈
  vec2 mc=moonC(); vec2 mq=(p-mc)/.05; float md=length(mq);
  float disc=smoothstep(1.,.93,md);
  float limb=sqrt(max(1.-md*md,0.));
  float maria=smoothstep(.45,.7,fbm(mq*1.6+4.2))*.45+smoothstep(.55,.8,fbm(mq*3.1+1.))*.2;
  float crat=0.; for(int k=0;k<5;k++){ vec2 cp=vec2(h1(vec2(float(k),1.)),h1(vec2(float(k),2.)))*1.4-.7; float cr=.08+.12*h1(vec2(float(k),3.)); float cd=length(mq-cp)/cr; crat+=smoothstep(1.1,.9,cd)*(.25*smoothstep(.3,.9,cd)-.12)*step(cd,1.2); }
  vec3 moon=vec3(.92,.88,.98)*(.45+.55*limb)*(1.-maria)*(1.+crat)*(.92+.16*fbm(mq*9.));
  c=mix(c,moon,disc*r4eMoonK);
  c+=vec3(.85,.75,1.)*(.07*exp(-md*.3)+.05*exp(-max(md-1.,0.)*1.5))*(1.-disc)*.9*r4eMoonK;
  c+=vec3(.7,.75,1.)*exp(-pow((md*.05-.2)*55.,2.))*.035*smoothstep(H0,H0+.1,p.y); // 22度の暈
  return c;
}
vec3 scene(vec2 p){
  float t=uT; vec3 c;
  float asp=uR.x/uR.y;
  r4eBand();
  vec2 mc=moonC();
  float shoreY=r4eShore(p.x,t);
  if(p.y>H0){
    c=sky(p,t);
    // 霧の向こうに立つ、巨大な人影（ゆっくり現れて、ゆっくり消える。顔はない。うなだれて、腕を垂らしている）
    float gx=-.33*asp; float ph=.5+.5*sin(t*.021+.9); float ga=smoothstep(.35,.75,ph)*(1.-uX*.5);
    vec2 gq=(p-vec2(gx,H0))/min(.42,(.5-H0)*1.02);
    float sway=.01*sin(t*.2);
    float torso=length(vec2(gq.x-sway*gq.y,max(abs(gq.y-.35)-.3,0.)))-.075-.03*smoothstep(.45,.62,gq.y);
    float shoulder=length(vec2(max(abs(gq.x-sway)-.07,0.),gq.y-.62))-.045;
    float arm=length(vec2(abs(gq.x-sway*gq.y)-.115-.01*gq.y,max(abs(gq.y-.36)-.24,0.)))-.022;
    float neck=length(vec2(gq.x-sway-.01,max(abs(gq.y-.7)-.04,0.)))-.025;
    float head=length((gq-vec2(sway*1.1+.025,.8))*vec2(1.,.82))-.065;
    float sdf=min(min(min(torso,shoulder),min(neck,head)),arm)+.006*(fbm(gq*30.+t*.05)-.5);
    float fig=smoothstep(.006,-.006,sdf)*step(0.,gq.y);
    float rim=smoothstep(.02,.0,abs(sdf))*smoothstep(.0,.3,gq.y);
    float hz=smoothstep(.0,.5,gq.y); // 足もとは霧に沈む
    c=mix(c,vec3(.015,.01,.03),fig*ga*(.35+.45*hz));
    c+=vec3(.35,.8,.4)*rim*ga*.06*hz;
    // 水平線の霧の層
    float hm=fbm(vec2(p.x*3.+t*.02,p.y*20.));
    c=mix(c,vec3(.12,.06,.14)+vec3(.05,.04,.08)*hm,exp(-(p.y-H0)*28.)*.6);
  } else if(p.y>shoreY-.0015) {
    float dy=H0-p.y; float z=.08/max(dy,.001);
    vec2 w=vec2(p.x*z,z);
    float n=fbm(w*vec2(2.,4.)+vec2(t*.05,t*.12)); float n2=fbm(w*vec2(5.,9.)-vec2(t*.07,t*.09));
    float e=.03; float nx=fbm((w+vec2(e,0.))*vec2(2.,4.)+vec2(t*.05,t*.12))-n; float ny=fbm((w+vec2(0.,e))*vec2(2.,4.)+vec2(t*.05,t*.12))-n;
    float damp=1./(1.+z*.15);
    // 細かなさざ波（手前ほどはっきり）
    vec2 rw=w*vec2(13.,22.)+vec2(t*.3,-t*.5); float r0=vn(rw); vec2 rs=vec2(vn(rw+vec2(.15,0.))-r0,vn(rw+vec2(0.,.15))-r0)*smoothstep(4.,.6,z);
    vec2 slope=vec2(nx,ny)/e*.12*damp+vec2(0.,.06*sin(w.y*3.-t*.7))*damp+rs*.35;
    vec2 rp=vec2(p.x+slope.x*.25,H0+dy*.55+slope.y*.35+(n2-.5)*.02); rp.y=max(rp.y,H0+.001);
    vec3 r=sky(rp,t);
    float fres=.2+.8*pow(1.-clamp(dy*1.8,0.,1.),3.);
    c=vec3(.004,.01,.018)+r*(.3+.7*fres);
    // 海の中の深い色（手前ほど暗く、緑がかる）
    c+=vec3(.0,.025,.03)*smoothstep(.05,.4,dy)*(.5+n);
    // 波の背に乗るオーロラ色の照り返し
    c+=vec3(.3,.8,.35)*smoothstep(.04,.12,slope.y)*.06*fres;
    // 月の光の道：きらめきが縦に長く続く
    float px0=p.x-mc.x-slope.x*.15;
    float path=exp(-pow(px0*(3.+dy*9.),2.))*smoothstep(.55,.15,dy);
    float glit=pow(clamp(n2*1.25-.2+rs.y*2.,0.,1.),6.)*path;
    c+=vec3(.85,.8,.95)*glit*1.5*smoothstep(0.,.03,dy);
    c+=vec3(.5,.45,.65)*path*.05*smoothstep(0.,.05,dy);
    // 波がしらの泡（手前の急な波だけ）
    float foam=smoothstep(.72,.86,n2+slope.y*1.5)*smoothstep(1.5,.5,z)*(.5+.5*vn(w*vec2(40.,60.)));
    c+=vec3(.55,.55,.62)*foam*.12;
    // 波打ちぎわへ寄せる、細いレースのような白波（ゆっくり岸へ近づき、消える）
    { float ds=p.y-shoreY; float lace=.5+.5*vn(vec2(p.x*90.,ds*40.)+t*.2);
      for(int j=0;j<3;j++){ float ph=fract(t*.045+float(j)/3.); float ly=(1.-ph)*.05*(H0-NE)/.26+.002;
        c+=vec3(.6,.62,.68)*exp(-pow((ds-ly-.004*sin(p.x*11.+float(j)*2.))*260.,2.))*lace*smoothstep(0.,.25,ph)*smoothstep(1.,.7,ph)*.16; }
      c+=vec3(.7,.72,.78)*exp(-pow(ds*400.,2.))*(.4+.6*vn(vec2(p.x*120.,t*.3)))*.16; }
    // 雨の輪（海面に小さな輪が広がっては消える）
    { vec2 g=w*vec2(9.,14.); vec2 id=floor(g); vec2 f=fract(g)-.5; float h=h1(id+3.); float ph2=fract(t*.6+h*7.);
      float rr=length(f*vec2(1.,1.6)); float ring=exp(-pow((rr-ph2*.45)*40.,2.))*(1.-ph2)*step(.55,h);
      c+=vec3(.5,.5,.6)*ring*.12*smoothstep(3.,.8,z); }
    c=mix(c,vec3(.04,.03,.06),smoothstep(.06,0.,dy)*.45);
    // 夜光虫
    vec2 g=w*vec2(6.,10.)+vec2(0.,t*.2); vec2 id=floor(g); vec2 f=fract(g)-.5; float h=h1(id); float d=length(f);
    c+=mix(vec3(.2,1.,.7),vec3(.8,1.,.3),h)*step(.86,h)*(.5+.5*sin(t*.7+h*40.))*(.004/(d*d+.004))*.22*smoothstep(0.,.05,dy);
    for(int i=0;i<24;i++){
      if(i>=uN) break;
      vec4 s=uP[i];
      if(s.w<.5){
        vec2 dd=p-s.xy; float sc=max(H0-s.y,.003)*4.;
        c+=vec3(1.,.78,.45)*(.00025*sc/(dot(dd,dd)+.00008*sc));
        float rx=abs(dd.x+slope.x*.004*sc)/(sc*.5+.002); float ry=s.y-p.y;
        c+=vec3(1.,.55,.4)*exp(-rx*rx*50.)*step(0.,ry)*exp(-ry/(sc*.22+.01))*.22*(.45+.9*smoothstep(.35,.75,n2));
      } else {
        float a=t-s.z; vec2 dd=p-s.xy; dd.y*=3.2; float rr=length(dd); float R=a*.055;
        c+=vec3(.5,1.,.8)*exp(-pow((rr-R)*55.,2.))*exp(-a*.32)*.55;
        c+=vec3(1.,.4,.85)*exp(-pow((rr-R*.6)*70.,2.))*exp(-a*.4)*.3;
      }
    }
    if(uY>-8.){ float rx=abs(p.x-uY+slope.x*.01)/.012; float ry=r4eManY()-.015-p.y; c+=vec3(1.,.7,.35)*exp(-rx*rx)*step(0.,ry)*exp(-ry*9.)*.35*(.6+.4*sin(p.y*220.+t*3.))*(1.-uX); }
  } else {
    // 濡れた黒い砂の波打ちぎわ。引いた波のうすい水の膜と水たまりが、空とオーロラを鏡のように映す
    float dy=H0-p.y; float z=.08/max(dy,.001);
    vec2 w=vec2(p.x*z,z);
    float ds=shoreY-p.y;
    float film=exp(-ds*38.)*(.55+.45*sin(t*.3+p.x*1.7+1.2)); // 引き波のあとの水の膜
    float pud=smoothstep(.52,.62,fbm(w*vec2(3.,5.)+1.7))+film;
    float ripple=sin(w.y*26.+fbm(w*vec2(2.,4.))*7.)*.5+.5; // 砂の波紋
    vec2 dist=vec2(fbm(w*vec2(9.,14.)+t*.05)-.5,0.)*.02;
    r4eMoonK=0.; vec3 refl=sky(vec2(p.x+dist.x,2.*H0-p.y+dist.y*.5),t); r4eMoonK=1.;
    float wet=clamp(pud,0.,1.);
    vec3 sand=vec3(.016,.013,.016)*(.6+.5*ripple)*(.75+.5*fbm(w*vec2(14.,30.)));
    c=mix(sand,refl*1.1+vec3(.006,.008,.012),wet*.9);
    c+=refl*.12*(1.-wet)*ripple;
    // 月の光が濡れた砂に落とす、ぼんやりした照り（月の真下の方向）
    c+=vec3(.5,.48,.6)*exp(-pow((p.x-mc.x)*(3.+ds*6.),2.))*(.3+wet)*(.5+.5*ripple)*.12*exp(-ds*3.5);
    c+=vec3(.12,.11,.15)*ripple*ripple*exp(-ds*5.)*.25; // 波紋の背に月の光
    // 波打ちぎわの泡のふち
    c+=vec3(.62,.64,.72)*exp(-pow(ds*260.,2.))*(.35+.65*vn(vec2(p.x*140.,t*.25)))*.3;
    c+=vec3(.5,.52,.6)*exp(-pow((ds-.012-.004*sin(p.x*9.+t*.2))*300.,2.))*smoothstep(.3,.7,vn(vec2(p.x*60.,7.)))*film*.18; // 引き波の残した泡の筋
    // 手前ほど暗く沈む（下部の文字の後ろは静かに）
    c*=mix(1.,.35,smoothstep(.06,.4,ds));
    if(uY>-8.){ float rx=abs(p.x-uY)/.014; c+=vec3(1.,.7,.35)*exp(-rx*rx)*wet*exp(-ds*6.)*.08*(1.-uX); }
  }
  // 低い海霧（いつも少し、二層）＋ 結末の霧
  float fogN=fbm(vec2(p.x*1.6+t*.03,p.y*3.-t*.02));
  float fogN2=fbm(vec2(p.x*4.-t*.05,p.y*9.+t*.01));
  c+=vec3(.16,.1,.2)*smoothstep(.06,-.0,abs(p.y-H0))*(.4+.6*fogN)*.35;
  c+=vec3(.1,.08,.14)*smoothstep(.16,.0,abs(p.y-H0+.05))*smoothstep(.45,.75,fogN2)*.12;
  float fogA=uX*(.55+.45*fogN)*smoothstep(.65,-.1,p.y);
  c=mix(c,vec3(.36,.34,.42)*(.7+.3*fogN),clamp(fogA,0.,.96));
  // 映画のような色：暗部は青紫、明部はわずかに暖かく
  float l=dot(c,vec3(.3,.5,.2));
  c=mix(c*vec3(.92,.95,1.12),c*vec3(1.06,1.,.92),smoothstep(.05,.5,l))+vec3(.006,.003,.012);
  return c;
}
`;

  // ---------- No. 05 世界のどこかの窓辺 ----------
  // 窓の外の名所と人は 2D で描いて、テクスチャ（uTexO）として窓の中に重ねる
  const SC_WINDOW = `
void palI(float i,out vec3 tp,out vec3 md,out vec3 hz,out vec3 s1,out vec3 s2){
  if(i<.5){tp=vec3(.10,.05,.25);md=vec3(.85,.25,.45);hz=vec3(1.,.6,.25);s1=vec3(1.,.85,.5);s2=vec3(.6,1.,.3);}
  else if(i<1.5){tp=vec3(.02,.14,.2);md=vec3(.2,.72,.6);hz=vec3(.95,.45,.7);s1=vec3(1.,.55,.85);s2=vec3(.9,1.,.4);}
  else if(i<2.5){tp=vec3(.15,.02,.12);md=vec3(.55,.1,.4);hz=vec3(.95,.85,.3);s1=vec3(.75,1.,.4);s2=vec3(1.,.35,.6);}
  else {tp=vec3(.05,.04,.15);md=vec3(.35,.3,.8);hz=vec3(1.,.5,.35);s1=vec3(1.,.7,.4);s2=vec3(.4,.95,1.);}
}
void pal(out vec3 tp,out vec3 md,out vec3 hz,out vec3 s1,out vec3 s2){
  float m=mod(uM,4.); float a=floor(m); float b=mod(a+1.,4.); float f=smoothstep(0.,1.,fract(m));
  vec3 t1,m1,h1c,a1,b1,t2,m2,h2c,a2,b2; palI(a,t1,m1,h1c,a1,b1); palI(b,t2,m2,h2c,a2,b2);
  tp=mix(t1,t2,f);md=mix(m1,m2,f);hz=mix(h1c,h2c,f);s1=mix(a1,a2,f);s2=mix(b1,b2,f);
}
vec3 outside(vec2 p,float t){
  vec3 tp,md,hz,s1,s2; pal(tp,md,hz,s1,s2);
  vec3 c=mix(hz,md,smoothstep(-.16,.04,p.y)); c=mix(c,tp,smoothstep(.04,.34,p.y));
  vec2 sp1=vec2(-.11,-.06+.012*sin(t*.04)); vec2 sp2=vec2(.2,.17+.01*sin(t*.06+1.));
  float d1=length(p-sp1), d2=length(p-sp2);
  c+=s1*(smoothstep(.075,.069,d1)*1.1+.4*exp(-d1*6.5));
  c+=s2*(smoothstep(.028,.023,d2)*1.+.28*exp(-d2*11.));
  for(int k=0;k<2;k++){
    float fk=float(k);
    float f=fbm(vec2(p.x*2.2+t*.008*(fk+1.)+fk*7.,p.y*9.+fk*3.));
    float cl=smoothstep(.52,.78,f)*smoothstep(-.12,.08,p.y)*(1.-smoothstep(.25,.4,p.y));
    vec3 cc=mix(md*.45,s1*1.15,clamp(1.-length(p-sp1)*2.,0.,1.));
    c=mix(c,cc,cl*(.75-fk*.2));
  }
  if(p.y<=-.2){
    float dy=-.2-p.y; float z=.05/max(dy,.001);
    float n=fbm(vec2(p.x*z*2.,z*3.)+vec2(t*.04,t*.1));
    vec2 rp=vec2(p.x+(n-.5)*.04,-.2+dy*.8);
    vec3 rc=mix(hz,md,smoothstep(-.16,.04,rp.y));
    float rd1=length(rp-sp1);
    rc+=s1*.45*exp(-rd1*6.)*(.6+.4*n);
    float n3=fbm(vec2(p.x*z*9.,z*14.)+vec2(t*.1,t*.3));
    float gl=pow(clamp(n3*1.3-.25,0.,1.),6.)*exp(-pow((p.x-sp1.x-(n-.5)*.05)*(5.+dy*20.),2.));
    c=rc*.55+vec3(.01,.01,.03)+s1*gl*1.2;
    c=mix(c,hz*.7,exp(-dy*45.)*.5);
  }
  return c;
}
vec3 scene(vec2 p){
  float t=uT; float asp=uR.x/uR.y;
  vec3 tp,md,hz,s1,s2; pal(tp,md,hz,s1,s2);
  float hw=min(.36,.5*asp-.07); float hh=.27; vec2 wc=vec2(0.,.05);
  vec2 q=p-wc;
  // 部屋：古い壁紙と腰板、窓からの光が床に落ちる
  vec3 light=(s1*.6+s2*.25+hz*.4);
  vec2 dq=vec2(p.x*7.,p.y*7.); vec2 di=floor(dq); vec2 df=fract(dq)-.5; df.x+=step(.5,fract(di.y*.5))*.0;
  float dam=smoothstep(.2,.17,length(vec2(df.x*1.6,df.y)-vec2(0.,.0))+.06*sin(atan(df.y,df.x)*4.))*.5+smoothstep(.04,.0,abs(length(df)-.32))*.5;
  vec3 wall=mix(vec3(.04,.018,.04),vec3(.07,.035,.055),fbm(p*3.))*(.85+.25*dam);
  wall*=.8+.4*fbm(p*vec2(2.,9.)+4.); // しみ
  float wd=length((q-vec2(0.,0.))*vec2(.55,.8));
  vec3 c=wall*(.7+1.8*exp(-wd*1.8))+light*.05*exp(-wd*2.2);
  if(q.y<-hh-.06){ float wain=step(q.y,-hh-.06)*smoothstep(-hh-.065,-hh-.06,q.y); c=mix(c,vec3(.03,.018,.02),.6); c+=light*.03*wain; }
  // 床
  float fy=-.43;
  if(p.y<fy){ float dz=fy-p.y; float z=.05/max(dz,.001); float bx=p.x*z*1.2; float id=floor(bx);
    vec3 fl=mix(vec3(.04,.022,.018),vec3(.09,.05,.035),fbm(vec2(bx*.3+id,z*.6)))*(1.-.5*smoothstep(.46,.5,abs(fract(bx)-.5)));
    c=fl*(.6+.5*smoothstep(.0,.15,dz));
    c+=vec3(.6,.5,.6)*.03*pow(fbm(vec2(bx,z*4.)),3.); }
  vec2 bq=q-vec2(0.,-hh);
  if(bq.y<0.){
    float spread=hw+(-bq.y)*.55; float bx=bq.x+bq.y*.35;
    float beam=smoothstep(spread,spread*.7,abs(bx))*exp(bq.y*2.2);
    // 窓の桟の影が光の中に落ちる
    float mull=smoothstep(.012,.006,abs(bx-bq.y*.0))*.6;
    beam*=1.-mull*.5;
    c+=light*beam*.17*(.85+.15*uB);
    if(p.y<fy) c+=light*beam*.25;
    for(int k=0;k<2;k++){
      float fk=float(k); vec2 g=p*(18.+fk*12.)+vec2(t*.05,-t*.03*(fk+1.));
      vec2 id=floor(g); vec2 f=fract(g)-.5; float h=h1(id+fk*5.);
      vec2 o=vec2(sin(t*.2+h*20.),cos(t*.17+h*13.))*.3; float d=length(f-o);
      c+=light*step(.8,h)*beam*(.0012/(d*d+.0012))*.5;
    }
  }
  vec2 aq=abs(q);
  if(aq.x<hw&&aq.y<hh){
    vec2 op=q/vec2(hw,hh)*vec2(.5*hw/hh,.5)*.9+vec2(0.,.02);
    c=outside(op,t);
    if(uTexOn>.5){ vec2 tuv=vec2(q.x/hw*.5+.5,q.y/hh*.5+.5); vec4 o=texture2D(uTexO,tuv);
      // 窓の外の物は夕日を背にした影として、縁だけ光る。かすみと石や布の質感を足す
      vec2 e=vec2(2./uR.x,0.); float ax=texture2D(uTexO,tuv+e.xy).a-texture2D(uTexO,tuv-e.xy).a; float ay=texture2D(uTexO,tuv+e.yx*1.8).a-texture2D(uTexO,tuv-e.yx*1.8).a;
      vec2 sd=normalize(vec2(-.11,-.06)-q/vec2(hw,hh)*.4+1e-4); float rim=clamp(-(ax*sd.x+ay*sd.y)*2.,0.,1.);
      float tex=.8+.4*fbm(q*vec2(60.,90.));
      vec3 orgb=mix(o.rgb*.55*tex,hz*.35*o.a,.22)+s1*rim*.6*o.a;
      // 明るい色で描いたもの（通る人・ガラスの曇り）は影にせず、描いたままの明るさで見せる
      float pk=smoothstep(.12,.38,max(o.r,max(o.g,o.b))/max(o.a,.004))*o.a;
      orgb=mix(orgb,o.rgb*(.8+.12*tex)+s1*rim*.25*o.a,pk);
      c=c*(1.-o.a)+orgb; }
    // ガラスに映る、部屋の中のだれか（こちらの後ろに立っている。ゆっくり現れて、ゆっくり消える）
    float gph=.5+.5*sin(t*.017+2.3); float ga=smoothstep(.72,.95,gph);
    vec2 gq=(q-vec2(hw*.42,-hh))/(hh*1.6);
    float gs=min(length(vec2(gq.x,max(abs(gq.y-.32)-.24,0.)))-.09-.04*smoothstep(.45,.58,gq.y),length((gq-vec2(0.,.7))*vec2(1.,.85))-.07);
    float gfig=smoothstep(.01,-.02,gs);
    c=mix(c,c*.55+vec3(.01,.005,.015),gfig*ga*.55);
    c+=vec3(.6,.7,.9)*.03*smoothstep(.2,.9,fbm(q*6.+3.));
    // ガラスのうすい映りこみ（部屋の暗さ）
    c=mix(c,c*.9+vec3(.03,.02,.04),.25*smoothstep(-.2,.6,q.y-q.x*.3));
  }
  float fr=.016;
  float frame=0.;
  if(aq.x<hw+fr&&aq.y<hh+fr) frame=max(step(hw,aq.x),step(hh,aq.y));
  if(aq.x<hw&&aq.y<hh){ frame=max(frame,step(aq.x,fr*.45)); frame=max(frame,step(abs(q.y-.04),fr*.45)); }
  vec3 fc=vec3(.05,.03,.035)*(.8+.4*fbm(q*vec2(40.,4.)))+light*.12*smoothstep(fr,0.,abs(aq.x-hw))*step(aq.y,hh+fr);
  fc+=light*.08*smoothstep(fr*.45,0.,abs(q.x))*step(aq.x,fr*.45)*step(q.x,0.);
  c=mix(c,fc,frame);
  if(abs(q.x)<hw+.05&&q.y<-hh-fr&&q.y>-hh-fr-.03) c=vec3(.06,.035,.04)+light*.18*smoothstep(-hh-fr-.03,-hh-fr,q.y);
  // カーテン：やわらかい布のひだ。ひだの山は光を通して明るく、谷は影になる。すそは床へ少したまる
  for(int sdi=0;sdi<2;sdi++){
    float sg=sdi==0?-1.:1.;
    float cx=sg*q.x;
    float yy=hh+.07-q.y;
    float sway=.010*sin(t*.33+q.y*1.6+float(sdi)*2.)+.004*sin(t*.8+q.y*5.);
    float inner=hw-.075+sway*yy*1.6+.01*sin(q.y*9.+float(sdi));
    if(cx>inner&&cx<hw+.14&&q.y<hh+.07&&q.y>-hh-.2){
      float u=(cx-inner)/(hw+.14-inner);
      float ph=(cx-sway*yy)*95.+sin(q.y*2.4+t*.25+float(sdi))*1.3;
      float fold=.5+.5*sin(ph); float fold2=.5+.5*sin(ph*2.13+1.7);
      float shade=.35+.65*pow(fold,1.6)*(.85+.15*fold2);
      float back=step(cx,hw)*step(abs(q.y),hh);
      vec3 cloth=mix(vec3(.2,.13,.05),vec3(.5,.38,.17),shade); // 最初の、夕日を透かす黄色っぽい布に戻す
      vec3 trans=(s1*.5+hz*.35+s2*.3+vec3(.25,.16,.04))*back*(.3+.7*pow(fold,2.5));
      float edge=smoothstep(0.,.03,cx-inner);
      float hem=smoothstep(-hh-.2,-hh-.17,q.y);
      vec3 cc=cloth*(.55+.45*smoothstep(1.,.2,u))+trans*.6;
      c=mix(c,cc,(.72+.2*shade)*edge*hem);
      c+=vec3(.5,.45,.5)*.04*pow(fold,8.)*edge*hem;
    }
  }
  // カーテンレール
  if(abs(q.y-hh-.075)<.006&&abs(q.x)<hw+.17) c=vec3(.09,.07,.07)+light*.05;
  return c;
}
`;

  // =====================================================================
  // 静寂の棟：何も達成しなくていい、何者にもならなくていい場所。得点・達成・急な変化・罪悪感はない
  // =====================================================================
  // ---------- S-02 雪の保管部屋 ---------- uX：雪の強さ（0〜1、ゆっくり変わる）。uY：拭いた直後に外が一瞬くっきり見える（0〜1）。uP：拭いた所
  const SC_SNOWROOM = `
// シュルレアリスムの構図に作り直した。壁のない部屋：色面の空と雪原に、窓のついた壁の一片と、
//  煙突のない暖炉が立ち、地平線には大きな月、宙に吊りランプ。雪だるまは顔のない端正な雪の玉（2D）、大きな雪の結晶も 2D で描く。
// 以下は説明（暖炉・窓の結露・霜の花・風は、そのまま残している）。
// 映画のような、あたたかい冬の部屋。
//  ・漆喰の壁、板張りの腰壁と床、太い梁、麻のカーテン、ベルベットの肘掛け椅子とケーブル編みのひざ掛け。
//  ・暖炉：石積みの炉、すすけた耐火れんが、ひびの奥で光る薪、熾火の床、何枚も重なる炎の舌（中心は白い黄色→橙→深い赤）、
//    舞い上がる火の粉、うすい煙。火の明かりは何秒もかけてゆっくり揺れ、部屋をあたためる（点滅はしない）。
//  ・窓：深い窓の奥行き、結露（触れた所は拭ける。曇りは 2D で描いた濃さの地図 uTexO から読む）、水滴、しずくの筋、
//    じっとしていると窓の縁から育つ霜の花。外は夜の雪の森と遠くの一軒家、何層もの雪（近い雪は大きなボケ）、ときどき吹く風。
//  uX：雪の強さ。uY：拭いた直後に外がくっきり見える。uQ.x：暖炉をつついた明るさ（0〜1、ゆっくり）。uQ.y：霜の花（0〜1）。
//  uQ.z：風で流れた量（JS で足し合わせる）。uQ.w：いまの風の強さ。
uniform vec4 uQ;
float qq(float x){ return x*x; } // --- pow(負の数,2.) を避ける
float hs1(float n){return fract(sin(n*12.9898)*43758.5453);}
float woodG(vec2 q,float s){ float n=fbm(vec2(q.x*1.3+s,q.y*16.)); float ring=.5+.5*sin(q.y*44.+n*7.+fbm(vec2(q.x*.7+s,q.y*3.))*5.); return mix(n,ring,.42); }
vec3 r4ePaint(vec2 q,float s){ return vec3(.42,.44,.52)*(.88+.16*woodG(q,s)); } // 窓枠は灰青に塗った木
vec3 wood(vec2 q,float s){ float g=woodG(q,s); vec3 c=mix(vec3(.16,.085,.04),vec3(.42,.25,.12),g); c*=.8+.28*vn(q*vec2(6.,90.)+s); return c; }
// 炎の色：温度 v（0〜1）を、深い赤→橙→黄→白に
vec3 fireRamp(float v){ v=clamp(v,0.,1.2);
  vec3 c=mix(vec3(.28,.02,.0),vec3(.95,.2,.02),smoothstep(.0,.3,v));
  c=mix(c,vec3(1.,.5,.1),smoothstep(.25,.55,v));
  c=mix(c,vec3(1.,.78,.36),smoothstep(.5,.8,v));
  return mix(c,vec3(1.,.95,.82),smoothstep(.78,1.05,v)); }
float fir(vec2 q,float seed){ float y=q.y; if(y<0.||y>1.) return 0.;
  float w=(1.-y)*.42; float tier=fract(y*7.+seed); float ti=floor(y*7.+seed);
  w*=(.62+.45*tier)*(.8+.4*h1(vec2(ti,seed)));
  w+=.06*(vn(vec2(q.y*30.,seed))-.5)+.04*(vn(vec2(q.x*20.,q.y*40.+seed))-.5);
  return smoothstep(w,w-.03,abs(q.x+.04*(h1(vec2(ti,seed+1.))-.5)*tier)); }
// 枝の段の上に積もった雪（0〜1）
float firSnow(vec2 q,float seed){ float tier=fract(q.y*7.+seed); float w=(1.-q.y)*.42*(.7+.4*tier);
  float top=smoothstep(.45,.92,tier)*(1.-smoothstep(.97,1.,tier));
  float edge=smoothstep(.0,.25,1.-abs(q.x)/max(w,.01));
  return top*(.55+.45*edge)*(.65+.35*vn(vec2(q.x*12.+seed,q.y*9.)));
}
// ---- 窓の外 ----
float flakes(vec2 p,float t,float sc,float spd,float dens,float rad,float soft,float seed,float wind){
  vec2 g=p*sc; g.x-=uQ.z*sc*(.35+.2*seed);
  float col=floor(g.x); float ch=hs1(col*7.31+seed*3.);
  g.y+=t*spd*sc*(.7+.6*ch)+ch*37.;
  vec2 id=floor(g); vec2 f=fract(g)-.5; float h=h1(id+seed*11.);
  if(h>dens) return 0.;
  float k=h/max(dens,.001);
  vec2 o=(vec2(h1(id+seed+5.),h1(id+seed+9.))-.5)*vec2(.36,.5);
  o.x+=.12*sin(t*(.5+k*1.3)+k*40.);
  vec2 d=f-o; d.x+=d.y*wind*.6;
  float r=rad*(.45+.9*fract(k*7.3));
  float L=length(d*vec2(1.,1./(1.+wind*.3)));
  float an=atan(d.y,d.x)+t*(k-.5)*1.5+k*9.;
  float star=1.+(1.-soft)*.07*cos(an*6.)*step(.6,fract(k*3.7));
  float m=smoothstep(r*star,r*star*(.3+soft*.65),L);
  return m*(1.-soft*.55+soft*.3*smoothstep(r*.55,r,L));
}
vec3 outBase(vec2 p,float t,float detail){
  float bl=.55+.45*uX;
  vec3 c=mix(vec3(.2,.25,.36),vec3(.05,.07,.14),smoothstep(-.1,.5,p.y));
  vec2 mp=p-vec2(-.25,.32); c+=vec3(.35,.4,.55)*exp(-length(mp)*4.)*.35; // 雲の奥の月
  float hy=-.05+.05*fbm(vec2(p.x*1.6,1.));
  for(int L=0;L<3;L++){ float fl=float(L); float sc=4.+fl*3.; vec2 tq=vec2(p.x*sc+fl*3.7,0.); float id=floor(tq.x); float hh=h1(vec2(id,fl));
    float th=(.12+.13*hh)*(1.-fl*.18); float base=hy+.02-fl*.035; vec2 lq=vec2((fract(tq.x)-.5)/sc/th*1.1,(p.y-base)/th);
    float m=fir(lq,hh*7.)*step(.2,hh);
    float sn=firSnow(lq,hh*7.)*.85;
    vec3 tc=mix(vec3(.03,.05,.065),vec3(.6,.66,.8),sn);
    c=mix(c,mix(tc,c,clamp((.72-fl*.24)*bl,0.,.9)),m); }
  float gnd=smoothstep(.006,-.006,p.y-hy+.035);
  vec3 sg=mix(vec3(.36,.42,.56),vec3(.62,.68,.82),vn(p*vec2(3.,9.)))*(.88+.12*vn(p*40.)*detail);
  sg+=vec3(.6,.4,.25)*.18*exp(-length((p-vec2(.25,hy-.06))*vec2(1.,3.))*5.); // 家の明かりが雪を照らす
  c=mix(c,sg,gnd);
  // 遠くの一軒家：雪の屋根、灯のついた窓、細い煙
  vec2 hp=p-vec2(.24,hy-.012); float house=step(abs(hp.x),.035)*step(-.02,hp.y)*step(hp.y,.012);
  float roof=step(abs(hp.x),.045-(hp.y-.012)*1.1)*step(.012,hp.y)*step(hp.y,.045);
  c=mix(c,vec3(.06,.06,.08),house);
  c=mix(c,vec3(.7,.75,.86),roof);
  float win=step(abs(hp.x+.012),.007)*step(abs(hp.y+.002),.006)+step(abs(hp.x-.014),.007)*step(abs(hp.y+.002),.006);
  c=mix(c,vec3(1.,.66,.3)*1.3,win*house);
  c+=vec3(1.,.6,.28)*.0006/(dot(hp*vec2(1.,1.5),hp*vec2(1.,1.5))+.0012)*.35;
  float smk=smoothstep(.5,.8,vn(vec2(hp.x*30.-p.y*8.,p.y*12.-t*.3)))*smoothstep(.03,.06,hp.y)*smoothstep(.2,.06,hp.y)*smoothstep(.05,.0,abs(hp.x-.025-(hp.y-.04)*.5));
  c=mix(c,vec3(.32,.35,.44),smk*.5);
  // 手前の大きなもみの枝（ぼけている）
  vec2 b1=vec2((p.x+.5)/.5,(p.y+.38)/.9), b2=vec2((p.x-.55)/.45,(p.y+.34)/.8);
  float br=fir(b1,3.1)+fir(b2,5.7);
  float bs=max(firSnow(b1,3.1)*step(0.,b1.y),firSnow(b2,5.7)*step(0.,b2.y));
  c=mix(c,mix(vec3(.02,.03,.04),vec3(.42,.46,.58),bs*.8),clamp(br,0.,1.)*.92);
  // 風のベール
  float veil=fbm(vec2(p.x*2.2-uQ.z*1.6,p.y*3.+t*.05));
  c=mix(c,vec3(.6,.65,.76),smoothstep(.45,.85,veil)*.35*bl);
  return c;
}
vec3 outSnow(vec2 p,float t,float warmK){
  float bl=.4+.6*uX; float w=uQ.w;
  float s=0.; vec3 add=vec3(0.);
  s+=flakes(p,t,58.,.05,.55*bl,.16,.1,1.,w)*.35;
  s+=flakes(p+vec2(.3,.1),t,36.,.075,.45*bl,.17,.1,2.,w)*.5;
  s+=flakes(p+vec2(.7,.4),t,22.,.11,.33*bl,.18,.05,3.,w)*.7;
  float n1=flakes(p+vec2(.1,.9),t,12.,.16,.22*bl,.16,.15,4.,w);
  float bk=flakes(p+vec2(.5,.2),t,6.5,.22,.12*bl,.2,1.,5.,w*1.2); // いちばん近い雪：大きなボケ
  add+=vec3(.86,.9,1.)*s;
  add+=mix(vec3(.9,.93,1.),vec3(1.,.8,.6),warmK)*n1*.85;
  add+=mix(vec3(.75,.8,.95),vec3(1.,.72,.48),warmK*1.3)*bk*.13;
  return add;
}
vec3 scene(vec2 p){
  // シュルレアリスムの雪の保管部屋。部屋の壁はなく、夜明け前の色面の空と雪原に、
  //  窓のついた壁の一片だけが立っている（窓の向こうは、別の夜の雪の森）。少し離れて暖炉がぽつんと燃え、
  //  地平線には、ありえない大きさの月がのぼりかけている。宙には灯りのともった吊りランプが一つ浮かぶ。雪は部屋の中にも外にも降る。
  float t=uT, asp=uR.x/uR.y;
  bool port=asp<1.;
  float stir=uQ.x;
  // 火のゆらぎ：ゆっくり重なる三つの波（明るさの変化は小さく、なめらか）
  float flick=.9+.05*vn(vec2(t*.55,1.))+.035*vn(vec2(t*1.3,4.))+.02*sin(t*.37);
  flick*=1.+.28*stir;
  // 寸法（JS の snowGeom と同じ式）
  float hw=min(.26,asp*.5-.1), hh=port?.17:.2;
  vec2 W0=vec2(asp>1.?min(.16,asp*.5-hw-.12):0.,port?.08:.1);
  float fr=.038, rv=.032;
  float FY=port?-.36:-.3;
  float sF=clamp(asp*.62,.5,1.);
  vec2 F=vec2(-asp*.5+.24*sF,FY);
  vec2 LF=F+vec2(0.,.09*sF);
  vec2 dF=(p-LF)*vec2(.62,1.);
  float fireL=flick*(.75/(1.+dot(dF,dF)*7.)+.06)*sF;
  vec3 warm=vec3(1.,.56,.24);
  vec3 cool=vec3(.55,.6,.82);
  vec2 q=p-W0; vec2 aq=abs(q);
  float winL=exp(-length(max(aq-vec2(hw,hh),0.))*7.);
  vec2 C0=F+vec2(.2,.45)*sF; // ろうそく
  float cand=.012/(1.+dot(p-C0,p-C0)*260.);
  // 地平線と月、壁の一片
  float HZ=port?-.12:-.08;
  float sill=W0.y-hh-fr;
  float WB=sill-(port?.06:.1);              // 壁の一片が雪に立つ所
  float wm=port?.04:.07;
  float WL=W0.x-hw-fr-wm, WR=W0.x+hw+fr+wm, WT=W0.y+hh+fr+wm+.02;
  vec2 MC=port?vec2(.08,.36):vec2(W0.x+hw+.2,HZ+.1); float MR=port?.13:.3;
  vec2 LP=vec2(W0.x-hw-.2+.006*sin(t*.31),.27+.004*sin(t*.23)); // 宙に浮くランプ（横長の画面だけ）
  float lampL=port?0.:.006/(1.+dot(p-LP,p-LP)*60.);
  vec3 moonC=vec3(1.,.93,.82);
  vec3 lightW=warm*fireL*1.3+cool*.15+vec3(.025,.027,.036)+vec3(1.,.7,.4)*cand*(.95+.05*sin(t*.8))+vec3(1.,.72,.42)*lampL*2.;
  vec3 c;
  // ---- 空：静かな色面。上は深い藍、地平線の近くは灰色がかった薔薇色の帯 ----
  {
    float y=p.y-HZ;
    c=mix(vec3(.34,.25,.3),vec3(.13,.15,.27),smoothstep(.0,.22,y));
    c=mix(c,vec3(.03,.045,.1),smoothstep(.15,.62,y));
    c+=vec3(.06,.03,.03)*exp(-y*14.);
    c*=.94+.08*fbm(p*vec2(1.5,4.)+3.); // 絵の具のような、ごくわずかなむら
    // まばらな星（上の方だけ）
    c+=vec3(.9,.92,1.)*starL(p,26.,.9,t*.4)*.5*smoothstep(.12,.4,y);
    // 月：大きく、地平線にのぼりかけている。表面は淡い模様、ふちは少し暗い
    vec2 mq=(p-MC)/MR; float md=length(mq);
    float disc=smoothstep(1.,.995-.004/MR,md);
    float limb=sqrt(max(1.-md*md,0.));
    float mar=smoothstep(.45,.75,fbm(mq*1.4+2.2))*.22+smoothstep(.55,.8,fbm(mq*3.+6.))*.1;
    vec3 moon=moonC*(.62+.38*limb)*(1.-mar)*(.94+.08*fbm(mq*12.));
    moon=mix(moon,moon*vec3(1.05,.86,.8),smoothstep(.3,-.6,mq.y)*.5); // 地平線の近くは大気で赤みがかる
    c+=moonC*vec3(1.,.85,.8)*(.16*exp(-max(md-1.,0.)*3.5)+.05*exp(-max(md-1.,0.)*.8))*(1.-disc);
    c=mix(c,moon,disc);
    // 月の前を横切る、細長い雲（ゆっくり流れる）
    float cy=HZ+(port?.36:.2); float cl=fbm(vec2(p.x*1.6-t*.006,(p.y-cy)*9.));
    float cb=exp(-qq((p.y-cy-.03*sin(p.x*2.+1.))*(port?16.:22.)))*smoothstep(.35,.7,cl);
    vec3 cc=mix(vec3(.16,.15,.22),vec3(.6,.5,.5),exp(-max(md-.6,0.)*1.5)*.6);
    c=mix(c,cc,cb*.75);
  }
  // ---- 雪原：月を背にした長い影、暖炉の火のたまり、きらめき ----
  if(p.y<HZ){
    float dy=HZ-p.y; float Z=.28/dy; float X=p.x*Z;
    float drift=fbm(vec2(X*.35,Z*.9)); float fine=vn(vec2(X*6.,Z*14.));
    vec3 sn=mix(vec3(.36,.38,.52),vec3(.62,.62,.74),smoothstep(.0,.5,dy)*.0+drift*.6);
    sn*=.85+.15*fine;
    // 地平線に近いほど空の色にとける
    sn=mix(sn,vec3(.36,.3,.38),exp(-dy*16.)*.7);
    // 月の照り返し（月の方向へ、雪の面がつやを持つ）
    sn+=moonC*.07*exp(-qq((p.x-MC.x)*(1.2+dy*3.)))*exp(-dy*3.);
    // 長い影：月は奥にあるので、影は手前へのびる
    float sh=0.;
    { float k=(WB-p.y); if(k>0.){ float sx=p.x+k*(MC.x-W0.x)*1.6; float hx=(WR-WL)*.5+k*.25; sh=smoothstep(hx+.03+k*.25,hx-.02,abs(sx-(WL+WR)*.5))*smoothstep(.5,.02,k)*.85; } }
    { float k=(F.y-.055*sF-p.y); if(k>0.){ float sx=p.x+k*(MC.x-F.x)*1.1; sh=max(sh,smoothstep(.36*sF+k*.1,.28*sF,abs(sx-F.x))*smoothstep(.7,.02,k)*.85); } }
    sn*=1.-.55*sh;
    sn=mix(sn,sn*vec3(.7,.75,1.05),sh*.5); // 影は青い
    // 暖炉の火のたまり
    vec2 fp=vec2((p.x-F.x)/(.5*sF+.15),(p.y-F.y+.02)/(.09*sF+.04));
    float pool=exp(-dot(fp,fp)*.9)*step(p.y,F.y+.01);
    sn+=warm*pool*.55*flick;
    sn+=warm*fireL*.25;
    sn+=vec3(1.,.72,.42)*lampL*.6;
    // きらめき：結晶が光を拾う（ゆっくりまたたく）
    vec2 gq=vec2(X*40.,Z*60.); vec2 gi=floor(gq); float gh=h1(gi+3.);
    float tw=.5+.5*sin(t*(.4+gh)+gh*30.);
    float gl=step(.985,gh)*smoothstep(.35,.0,length(fract(gq)-.5))*tw*smoothstep(.0,.08,dy);
    sn+=mix(moonC,vec3(1.,.75,.5),pool)*gl*.7*(1.-sh*.7);
    c=sn;
  }
  // ---- 宙に浮く吊りランプ（横長の画面だけ）：紐は空の上へ消えていく ----
  if(!port){
    vec2 lq=p-LP;
    float cord=smoothstep(.0016,.0006,abs(lq.x-lq.y*.01))*step(.03,lq.y);
    c=mix(c,vec3(.03,.03,.04),cord*.9);
    float shade=step(0.,lq.y)*step(lq.y,.036)*step(abs(lq.x),.01+(.036-lq.y)*1.45);
    float rimS=smoothstep(.006,.0,abs(lq.y))*step(abs(lq.x),.062);
    c+=vec3(1.,.8,.5)*smoothstep(.022,.0,length(lq*vec2(1.,2.)+vec2(0.,.004)))*1.2; // 電球
    vec3 shc=mix(vec3(.05,.045,.05),vec3(.3,.2,.12),smoothstep(.03,.0,lq.y))+vec3(1.,.7,.4)*.15*smoothstep(.05,.0,abs(lq.x));
    c=mix(c,shc,shade);
    c+=vec3(1.,.82,.55)*rimS*.4;
    // 下にこぼれる光の円錐（ごく淡い）
    float cone=step(lq.y,0.)*smoothstep(.05-lq.y*.6,.0,abs(lq.x))*exp(lq.y*3.);
    c+=vec3(1.,.75,.45)*cone*.05;
    c+=vec3(1.,.75,.45)*lampL*.5;
  }
  // ---- 雪の中に立つ、窓のついた壁の一片（漆喰）。右の厚みの面には月の光 ----
  if(p.x>WL&&p.x<WR+.03&&p.y>WB-.005&&p.y<WT){
    if(p.x<WR){
      float n=fbm(p*vec2(2.,3.)); float m=fbm(p*13.+3.);
      vec3 al=mix(vec3(.7,.66,.63),vec3(.82,.78,.74),n)*(.92+.1*m+.04*vn(p*140.));
      vec3 L=warm*fireL*1.1+cool*.52+vec3(.06,.06,.07)+vec3(1.,.72,.42)*lampL*2.5;
      c=al*L;
      c+=moonC*.05*smoothstep(WR-.06,WR,p.x); // 右のふちは月の光
      c*=.7+.3*smoothstep(WB,WB+.05,p.y);    // 雪の照り返しで、下の方はやわらかく
      c+=vec3(.28,.3,.42)*.06*smoothstep(WB+.06,WB,p.y);
      c+=moonC*.08*smoothstep(.006,.0,WT-p.y); // 上のふち
    } else {
      float k=(p.x-WR)/.03; float top=WT-k*.012, bot=WB+k*.006;
      if(p.y<top&&p.y>bot){ vec3 al=vec3(.62,.58,.56)*(.9+.12*fbm(p*20.)); c=al*(moonC*.42+cool*.1)*(.8+.2*k); }
    }
    // 壁のすそに吹きだまった雪
    float dr=WB+.018+.012*fbm(vec2(p.x*12.,1.))-.01*smoothstep(.0,.05,min(p.x-WL,WR-p.x));
    if(p.y<dr) c=mix(vec3(.5,.52,.66)+warm*fireL*.35,vec3(.72,.72,.84),.3*vn(p*vec2(30.,90.)))*(.85+.15*smoothstep(dr-.02,dr,p.y));
    // 上のふちに積もった雪
    if(p.y>WT-.008&&p.y<WT+.006+.004*vn(vec2(p.x*30.,2.))&&p.x<WR) c=vec3(.78,.8,.92)*(.85+.15*vn(p*200.))+warm*fireL*.15;
  }
  if(p.y>WT&&p.y<WT+.012&&p.x>WL&&p.x<WR){ float cap=WT+.004+.006*vn(vec2(p.x*24.,5.)); if(p.y<cap) c=vec3(.8,.82,.93)*(.9+.1*vn(p*300.))+warm*fireL*.12; }
  // ---- 窓 ----
  // 壁の奥行き（窓のまわりの漆喰の面）
  if(aq.x<hw+fr+rv&&aq.y<hh+fr+rv&&(aq.x>=hw+fr||aq.y>=hh+fr)&&p.y>W0.y-hh-fr){
    float side=aq.x-hw-fr>aq.y-hh-fr?1.:0.;
    float dd=side>.5?(aq.x-hw-fr)/rv:(aq.y-hh-fr)/rv;
    vec3 al=vec3(.6,.54,.45)*(.9+.12*fbm(p*20.));
    float lit=side>.5?(q.x>0.?.55+fireL*1.6:.35):(q.y>0.?.18:.6);
    c=al*(cool*.4*(1.-dd)+cool*.15+warm*fireL*lit*.8+vec3(.03));
    c*=.55+.45*dd;
  }
  if(aq.x<hw&&aq.y<hh){
    vec2 uv=q/vec2(hw,hh);
    vec2 tuv=vec2(uv.x*.5+.5,.5-uv.y*.5);
    float fogM=uTexOn>.5?texture2D(uTexO,tuv).r:.85;
    fogM=smoothstep(.02,.92,fogM);
    float fogBase=.22+.3*fbm(uv*2.2+t*.006)+.32*smoothstep(-.1,-.9,uv.y);
    float fog=fogM*fogBase*(1.-uY*.92);
    float edgeF=smoothstep(.5,1.,max(abs(uv.x),abs(uv.y)*1.05));
    fog=max(fog,edgeF*.85*(1.-uY*.4)*fogM);
    // しずくの筋
    vec2 g2=uv*vec2(5.,2.); vec2 i2=floor(g2); vec2 f2=fract(g2)-.5; float h2=h1(i2+17.);
    float tt=t*(.03+.04*h2)+h2*9.; float yy=.6-fract(tt)*1.5; vec2 cc2=vec2((h1(i2+3.)-.5)*.5+.03*sin(tt*7.),yy);
    float on2=step(.64,h2); float dr=smoothstep(.07,.035,length((f2-cc2)*vec2(1.,1.5)))*on2;
    float trl=smoothstep(.035,.0,abs(f2.x-cc2.x))*smoothstep(cc2.y,cc2.y+.6,f2.y)*on2;
    fog*=1.-clamp(trl*.8+dr,0.,1.)*fogM;
    // 水滴
    vec2 g=uv*vec2(17.,11.); vec2 id=floor(g); vec2 f=fract(g)-.5; float hb=h1(id+2.); vec2 o=(vec2(h1(id+4.),h1(id+6.))-.5)*.6; vec2 dv=f-o; float rb=.07+.14*hb;
    float bead=smoothstep(rb,rb*.72,length(dv))*step(.72,hb)*clamp(fog*2.2-.3,0.,1.);
    vec2 op=q*1.25;
    float warmK=smoothstep(.0,-.4,uv.x)*.4+.15;
    vec3 ob=outBase(op,t,1.);
    vec3 sharp=ob+outSnow(op,t,warmK);
    vec3 fogc=vec3(.23,.24,.27)+warm*fireL*.55+cool*.08;
    vec3 blur=mix(ob*.85,vec3(dot(ob,vec3(.33))),.4);
    vec3 gl=mix(sharp,mix(blur,fogc,.62),clamp(fog,0.,1.));
    vec3 lens=mix(vec3(.5,.55,.68),vec3(.16,.18,.26),smoothstep(.6,-.6,dv.y/max(rb,.05)))+warm*fireL*.3;
    gl=mix(gl,lens,bead*.45);
    gl+=vec3(1.,.92,.8)*bead*pow(max(0.,1.-length(dv-vec2(-.3,.3)*rb)/(rb*.35)),3.)*.55;
    gl=mix(gl,sharp*1.05+.03,trl*.6*fogM);
    // 霜の花：窓の縁から、羽のような結晶がゆっくり育つ（拭いた所には付かない）
    // 枠ごとの縁からの距離（角は丸く、下ほど厚く）
    float qy=q.y+.02;
    float ex=min(abs(q.x),hw-abs(q.x));
    float eyT=qy>0.?hh-.02-qy:-qy, eyB=qy>0.?qy:hh+q.y;
    float ey=min(eyT,eyB*.55);
    float kk=18.;
    float ed=-log(exp(-kk*ex)+exp(-kk*ey))/kk; // やわらかい最小
    float pS=min(hw,hh-.02)*.5; float grow=pS*(.02+.3*uQ.y);
    float fn=ed+pS*(.3*(fbm(q*9.+3.)-.5)+.1*(vn(q*48.)-.5));
    float fz=smoothstep(grow+pS*.14,grow-pS*.06,fn)*fogM*smoothstep(.0,.25,uQ.y);
    if(fz>.001){
      vec2 pc=vec2(sign(q.x)*hw*.5,qy>0.?(hh-.02)*.5-.02:-.02-(hh-.02)*.5);
      float fea=0.;
      for(int L=0;L<2;L++){
        float sc=L==0?17.:31.;
        vec2 gq=q*sc+float(L)*7.3; vec2 ci=floor(gq);
        for(int j=0;j<4;j++){
          vec2 cc=ci+vec2(mod(float(j),2.),floor(float(j)/2.))-.5;
          vec2 cp=cc+.5+(vec2(h1(cc+1.),h1(cc+2.))-.5)*.8;
          vec2 dir=normalize(pc*sc-cp+1e-4);
          float an=atan(dir.y,dir.x)+(h1(cc+3.)-.5)*1.4;
          vec2 r=gq-cp; r=vec2(cos(an)*r.x+sin(an)*r.y,-sin(an)*r.x+cos(an)*r.y);
          r.y+=.08*r.x*r.x*(h1(cc+7.)-.5)*4.; // ゆるく曲がる
          float len=.7+.6*h1(cc+5.);
          float u=r.x/len;
          float along=smoothstep(-.1,.05,u)*smoothstep(1.,.6,u);
          float w0=mix(.035,.012,clamp(u,0.,1.));
          float stem=smoothstep(w0,w0*.3,abs(r.y))*along;
          float bl=.26*(1.-clamp(u,0.,1.))+.03;
          float br=abs(fract((r.x-abs(r.y)*.62)*17.+h1(cc+9.))-.5);
          float barb=smoothstep(.13,.03,br)*smoothstep(bl,bl*.4,abs(r.y))*along;
          fea=max(fea,(stem+barb*.6)*(L==0?1.:.55));
        }
      }
      float dens=smoothstep(grow,grow-pS*.25,fn); fea*=.3+.5*smoothstep(grow-pS*.3,grow,fn);
      float tw=.5+.5*sin(t*.6+h1(floor(q*300.))*6.283);
      float spk=pow(vn(q*300.),18.)*3.*tw;
      vec3 haze=vec3(.6,.65,.74)+warm*fireL*.22;
      vec3 fc=mix(haze,vec3(.88,.92,1.)+warm*fireL*.28,clamp(fea,0.,1.));
      fc+=vec3(1.)*spk*.3;
      gl=mix(gl,fc,fz*clamp(.1+.55*dens+.4*fea,0.,.9));
    }
    gl+=warm*fireL*.06*(1.-fog*.5);
    c=gl;
    // 桟
    float barV=smoothstep(.012,.008,abs(q.x)), barH=smoothstep(.012,.008,abs(q.y+.02));
    float bar=max(barV,barH);
    vec3 bw=barV>barH?r4ePaint(vec2(q.y*3.,q.x*2.),7.):r4ePaint(vec2(q.x*3.,q.y*2.),9.);
    float bev=barV>barH?q.x:q.y+.02;
    vec3 bl2=bw*(lightW*1.1+cool*.08)*(.75+.5*smoothstep(-.01,.01,-bev*sign(LF.x-W0.x)));
    c=mix(c,bl2,bar);
    // ガラスの縁の影と、桟に積もった雪
    c*=.82+.18*smoothstep(.0,.03,min(hw-aq.x,hh-aq.y));
  }
  // 窓枠
  if(aq.x<hw+fr&&aq.y<hh+fr&&(aq.x>=hw||aq.y>=hh)){
    bool vert=aq.x>=hw&&(aq.x-hw)>(aq.y-hh);
    vec3 wc=vert?r4ePaint(vec2(q.y*2.5,q.x*3.),3.):r4ePaint(vec2(q.x*2.5,q.y*3.),5.);
    float edge=vert?(aq.x-hw)/fr:(aq.y-hh)/fr;
    float bev=smoothstep(0.,.3,edge)*(1.-smoothstep(.7,1.,edge));
    vec3 L=lightW*(.7+.6*bev)+cool*.18*(1.-edge);
    if(vert&&q.x>0.) L+=warm*fireL*.4*bev;
    c=wc*L;
    c*=1.-.35*smoothstep(.2,.0,edge)*0.+.0;
  }
  // 窓台：上の面には外の光、前の面には火の光
  float sy=W0.y-hh-fr; float sw=hw+fr+rv+.025;
  if(abs(q.x)<sw&&p.y<sy&&p.y>sy-.03){
    float k=(sy-p.y)/.03;
    vec3 al=r4ePaint(vec2(p.x*2.,p.y*4.),11.)*1.1;
    c=al*(lightW*.8+cool*.35*(1.-k)*smoothstep(sw,sw-.1,abs(q.x)))*(.85+.3*smoothstep(.0,.15,k));
    c+=vec3(.2,.16,.12)*smoothstep(.12,.0,k)*.25;
  }
  if(abs(q.x)<sw-.005&&p.y<=sy-.03&&p.y>sy-.075){
    float k=(sy-.03-p.y)/.045;
    c=r4ePaint(vec2(p.x*2.,p.y*6.),13.)*lightW*(.5+.5*(1.-k))*(.85+.25*smoothstep(.0,.1,k));
    c+=warm*fireL*.18*smoothstep(.1,.0,k);
  }
  if(abs(q.x)<sw&&p.y<=sy-.075&&p.y>sy-.11) c*=.55+.45*smoothstep(sy-.11,sy-.075,-p.y+2.*(sy-.075)-(sy-.11)+.0);
  // ---- 煙突のない暖炉：炉棚の上から、煙だけが空へのぼる。暖炉の右の厚み ----
  { vec2 u=(p-F)/sF;
    // 煙：ゆっくり立ちのぼり、風に少し流れる
    float sy=(u.y-.47);
    if(sy>0.&&abs(u.x)<.5){ float wx=u.x-sy*(.25+.5*uQ.w)+.03*sin(sy*6.-t*.3);
      float sm=fbm(vec2(wx*7.,sy*3.-t*.25))*exp(-qq(wx/(.05+sy*.25)))*smoothstep(.0,.06,sy)*exp(-sy*1.6);
      c=mix(c,vec3(.42,.42,.5)+warm*.05,clamp(sm*.55,0.,.5)); }
    if(u.x>=.29&&u.x<.32&&u.y>=(u.x-.29)*.4&&u.y<.39+(u.x-.29)*.3){ // 暖炉の右の厚み（月の光をうける）
      float k=(u.x-.29)/.03;
      vec3 st=mix(vec3(.26,.24,.23),vec3(.38,.36,.34),vn(u*vec2(40.,18.)))*(.85+.2*fbm(u*30.));
      c=st*(moonC*.28+cool*.12+vec3(.015))*(.6+.4*k);
      if(u.y>.31) c=wood(vec2(u.y*4.,u.x*3.),19.)*(moonC*.22+vec3(.02));
    }
  }
  // ---- 暖炉 ----
  vec2 u=(p-F)/sF;
  // 炉床の石の板（床の上）
  if(abs(u.x)<.31&&u.y<0.&&u.y>-.055){
    float k=-u.y/.055;
    vec3 al=mix(vec3(.2,.19,.18),vec3(.32,.3,.27),vn(u*vec2(30.,70.)))*(.85+.2*fbm(u*30.));
    float gx=smoothstep(.006,.0,abs(fract(u.x*5.+.5)-.5)-.49);
    al*=1.-.4*gx;
    vec3 L=warm*flick*(1.1*exp(-abs(u.x)*4.)*(1.-k*.5)+.2)+vec3(.025);
    c=al*L*(k>.72?.5:1.);
    c+=vec3(1.,.5,.18)*.1*flick*exp(-abs(u.x)*9.)*(1.-k);
  }
  if(abs(u.x)<.29&&u.y>=0.&&u.y<.39){
    // 不揃いな切り石（ボロノイで石の形を作る）
    vec2 sq=u*vec2(13.,15.); vec2 si=floor(sq), sf=fract(sq);
    float d1=9., d2=9.; vec2 cid=vec2(0.);
    for(int yy=-1;yy<=1;yy++) for(int xx=-1;xx<=1;xx++){ vec2 o=vec2(float(xx),float(yy));
      vec2 pt=o+.15+.7*vec2(h1(si+o),h1(si+o+31.))-sf; pt.x*=1.25; float d=dot(pt,pt);
      if(d<d1){ d2=d1; d1=d; cid=si+o; } else if(d<d2) d2=d; }
    float eM=sqrt(d2)-sqrt(d1);
    float mort=smoothstep(.1,.03,eM+.04*(fbm(u*60.)-.5));
    float hc=h1(cid*1.7);
    vec3 st=mix(vec3(.26,.23,.2),vec3(.46,.42,.36),hc);
    st=mix(st,vec3(.34,.3,.3),step(.82,h1(cid+5.))*.6);
    st*=(.72+.42*fbm(u*22.+cid*3.))*(.9+.14*vn(u*260.));
    float bulge=smoothstep(.0,.35,eM);
    // 石の面の向き：左上が明るく、右下に影（光は炉の口と、左の明かり）
    vec2 gdir=normalize(vec2(h1(cid+2.)-.5,h1(cid+9.)-.5)+.001);
    float side=dot(gdir,normalize(vec2(-u.x,.2-u.y)+.001));
    st*=.68+.38*bulge+.12*side*(1.-bulge);
    st=mix(st,vec3(.09,.08,.07),mort);
    float fd=length((u-vec2(0.,.1))*vec2(.8,1.));
    float mouth=smoothstep(.06,.0,abs(abs(u.x)-.175))*smoothstep(.27,.0,u.y); // 口の脇の石は強く照らされる
    vec3 L=warm*flick*(.6*exp(-fd*3.4)+.16+.9*mouth)+lightW*.22+vec3(.012);
    c=st*L;
    // すす：口の上が黒ずむ
    c*=1.-.6*smoothstep(.05,.0,abs(u.x)-.13)*smoothstep(.19,.27,u.y)*smoothstep(.37,.27,u.y)*(.7+.3*fbm(u*20.));
    // 炉棚：厚い木の梁
    if(u.y>.31){
      float k=(u.y-.31)/.08;
      c=wood(vec2(u.x*1.6,u.y*4.),17.)*(.62+.5*smoothstep(.0,.2,k)-.25*smoothstep(.75,1.,k));
      c*=lightW*1.15+warm*flick*.22*smoothstep(.4,.0,k)+vec3(1.,.7,.4)*cand*5.*step(.85,k);
      c*=1.-.45*smoothstep(.12,.0,k);
    }
    float ox=.16, oy=.2;
    float archY=oy+.04*sqrt(max(0.,1.-qq(u.x/ox)));
    if(abs(u.x)<ox&&u.y<archY){
      // 炉の中：奥の壁と左右の壁（耐火れんが）、すす
      float yb=abs(u.x)<.095?.045:.045*(ox-abs(u.x))/(ox-.095);
      vec3 ib;
      vec2 cf=u-vec2(0.,.07);
      float heat=exp(-length(cf*vec2(1.,.7))*7.)*flick;
      if(u.y<yb){
        ib=vec3(.05,.042,.038)*(.6+.6*vn(u*120.))+warm*heat*.3;
      } else {
        float sidek=abs(u.x)<.095?0.:(abs(u.x)-.095)/(ox-.095);
        vec2 brq=abs(u.x)<.095?vec2(u.x*24.,(u.y-yb)*40.):vec2(sidek*3.6+sign(u.x)*.5,(u.y-yb+sidek*.012)*40.);
        float br=floor(brq.y); brq.x+=mod(br,2.)*.5; vec2 bf2=fract(brq);
        float mt=smoothstep(.08,.0,min(min(bf2.x,1.-bf2.x)*.6,min(bf2.y,1.-bf2.y)));
        vec3 al=mix(vec3(.3,.13,.07),vec3(.44,.22,.12),h1(floor(brq)))*(1.-.65*mt)*(.8+.3*vn(u*200.));
        float soot=smoothstep(.04,.18,u.y)*(.55+.45*fbm(u*16.+3.));
        al*=1.-.9*soot;
        ib=al*(warm*heat*2.2+vec3(.008))*(1.-.45*sidek);
      }
      ib*=.5+.5*smoothstep(.0,.05,ox-abs(u.x));
      // 煙：炎の上を、ゆっくり上へ
      float smk=fbm(vec2(u.x*8.,u.y*4.5-t*.4)+fbm(u*5.-t*.18))*smoothstep(.12,.2,u.y);
      ib=mix(ib,vec3(.09,.08,.075)+warm*heat*.2,smoothstep(.5,.85,smk)*.3);
      // 炎：ひとつながりの火の体から、何枚もの舌が立ちのぼる
      vec2 fq=u-vec2(0.,.05);
      float yy=fq.y;
      float n1=fbm(vec2(fq.x*11.,yy*5.2-t*1.7));
      float n2=fbm(vec2(fq.x*24.+3.,yy*11.-t*2.9));
      float n3=vn(vec2(fq.x*50.+9.,yy*26.-t*4.4));
      float xw=fq.x+(n1-.5)*.075*clamp(yy*7.,0.,1.5)+.01*sin(t*.6+yy*9.);
      float lane=.5+.5*sin(xw*52.+n1*3.5+t*.25);
      float env=smoothstep(.15,.035,abs(xw+.008));
      float Hx=(.095+.13*lane*(.5+.5*n2))*env*(1.+.35*stir)*(.9+.1*vn(vec2(t*.4,3.)));
      float I=1.-yy/max(Hx,.005)+(n2-.5)*.9+(n3-.5)*.4;
      I*=smoothstep(-.02,.02,yy)*step(.001,env);
      float fa=smoothstep(.0,.22,I);
      float Tt=clamp(I*.9*(1.25-yy*3.2)+.25*smoothstep(.06,.0,abs(fq.x))*smoothstep(.06,.0,yy),0.,1.2);
      vec3 fl=fireRamp(Tt)*fa;
      // 根もとのうすい青
      fl+=vec3(.15,.25,.8)*.12*smoothstep(.015,.0,abs(yy-.008))*env*fa;
      ib=ib*(1.-fa*.5)+fl*1.35*flick;
      // 薪：炭になった肌のひびの奥が赤く光る
      for(int j=0;j<3;j++){ float fj=float(j);
        vec2 a0=j==0?vec2(-.13,.034):j==1?vec2(-.11,.018):vec2(.135,.02);
        vec2 b0=j==0?vec2(.11,.052):j==1?vec2(.07,.074):vec2(-.035,.07);
        float r=j==0?.024:j==1?.021:.019;
        vec2 pa=u-a0, ba=b0-a0; float hh2=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
        vec2 dv=pa-ba*hh2; float d=length(dv);
        if(d<r){
          float nz=sqrt(1.-d*d/(r*r));
          float sd=dot(dv,vec2(-ba.y,ba.x))/length(ba)/r; // -1 下側, 1 上側
          vec2 lq=vec2(hh2*length(ba)*70.,asin(clamp(sd,-1.,1.))*2.);
          float bark=fbm(lq*vec2(.5,1.4)+fj*9.);
          vec3 lc=mix(vec3(.025,.018,.014),vec3(.11,.07,.045),bark)*(.35+.65*nz);
          // 炭化したひび（横と縦の網目）
          float ca=abs(fbm(lq*vec2(.32,.8)+fj*7.)-.5);
          float cb=abs(vn(lq*vec2(.75,1.5)+fj*3.+9.)-.5);
          float cr=min(ca*1.4,cb*1.1+.02);
          float glowK=(smoothstep(.7,-.5,sd)*.8+.25)*(.55+.45*vn(vec2(t*.25+fj*3.,hh2*5.)))*(1.+.7*stir);
          float crack=smoothstep(.045,.0,cr)*glowK;
          lc+=fireRamp(.3+.5*crack*glowK)*crack*1.4;
          lc+=vec3(1.,.3,.05)*.3*smoothstep(-.3,-1.,sd)*glowK;
          // 上側は炎に照らされる
          lc+=vec3(1.,.55,.2)*heat*.55*smoothstep(-.2,.9,sd)*nz;
          lc+=fl*.35*smoothstep(.2,1.,sd);
          ib=mix(ib,lc,smoothstep(r,r*.82,d));
        }
        // 切り口の年輪（手前の端）
        vec2 ec=u-a0; float er=length(ec*vec2(1.7,1.));
        if(j==1&&er<r){ float rings=sin(er/r*22.+fbm(ec*400.)*2.)*.5+.5; vec3 ecc=mix(vec3(.3,.17,.08),vec3(.5,.3,.15),rings)*(.6+.4*fbm(ec*300.));
          ecc=mix(ecc,vec3(.03,.02,.015),smoothstep(.7,.85,er/r));
          ecc+=vec3(1.,.35,.05)*smoothstep(.8,.95,er/r)*.8*(.65+.35*sin(t*.35));
          ib=mix(ib,ecc*(.35+warm*heat*.7),smoothstep(r,r*.9,er)); }
      }
      // 薪台（鉄）
      float andi=step(abs(abs(u.x)-.1),.006)*step(u.y,.06)*step(.0,u.y);
      andi=max(andi,smoothstep(.009,.006,length(vec2(abs(u.x)-.1,u.y-.062))));
      ib=mix(ib,vec3(.025,.02,.018)+vec3(1.,.45,.15)*.2*heat,andi);
      // 熾火の床：炭のかたまりのすき間が、ゆっくり息をするように光る
      if(u.y<.03){
        vec2 eq=u*vec2(70.,95.);
        float b1=vn(eq), b2=vn(eq*2.1+7.);
        float lumps=smoothstep(.42,.6,b1*.62+b2*.38);
        float breath=.6+.4*vn(vec2(eq.x*.15+t*.25,eq.y*.1));
        float hot=smoothstep(.14,.0,abs(u.x)-.015)*smoothstep(.03,.0,u.y);
        vec3 em=mix(fireRamp(.15+.45*breath*hot)*(.7+.6*hot),vec3(.03,.018,.012)+fireRamp(.1)*.25*hot,lumps);
        em+=fireRamp(.5)*pow(b2,6.)*hot*breath*.8*lumps;
        ib=mix(ib,em*(1.+.4*stir),smoothstep(.03,.015,u.y)*smoothstep(.155,.12,abs(u.x)));
      }
      // 火の粉：ゆっくり舞い上がって消える（つつくと増える）
      for(int k=0;k<12;k++){ float fk=float(k);
        if(fk>3.+8.*stir) break;
        float life=fract(t*(.08+.05*hs1(fk))+hs1(fk*3.));
        vec2 sp=vec2(-.07+.14*hs1(fk*7.)+.03*sin(t*.7+fk)+.05*life*sin(life*6.+fk),.07+life*.19);
        float dd=length((u-sp)*vec2(1.,.55));
        ib+=vec3(1.,.62,.25)*exp(-dd*dd*70000.)*(1.-life)*1.6*smoothstep(.0,.1,life);
      }
      c=ib;
      // 口の縁の影
      c*=.55+.45*smoothstep(.0,.03,min(ox-abs(u.x),archY-u.y));
    }
  }
  // 炉棚の上：ろうそく
  { vec2 cu=u-vec2(.2,.39);
    if(abs(cu.x)<.011&&cu.y>0.&&cu.y<.055){ vec3 wax=vec3(.88,.82,.7)*(.45+.65*smoothstep(.011,-.006,cu.x))*(.75+.6*smoothstep(.03,.055,cu.y)); c=wax*(lightW*.7+vec3(1.,.7,.4)*.3); }
    if(abs(cu.x)<.02&&cu.y>-.002&&cu.y<.007){ c=vec3(.3,.22,.1)*(lightW*1.2+.15)+vec3(.5,.4,.2)*.3*smoothstep(.004,.007,cu.y); }
  }
  // ろうそくの炎（揺れはごく小さく、ゆっくり）
  { vec2 cu=(p-F)/sF-vec2(.2,.452); float sw=.0025*sin(t*.9)+.0015*sin(t*2.1);
    vec2 fq=vec2((cu.x-sw*cu.y*40.)/(.0065*(1.-cu.y/.032)+.0006),cu.y/.03);
    float fm=smoothstep(1.,.6,length(vec2(fq.x,fq.y*2.-.6)))*step(-.3,fq.y)*step(fq.y,1.);
    c+=fireRamp(.98-.45*fq.y)*fm*1.3+vec3(1.,.72,.42)*.05/(1.+dot(cu,cu)*7000.); }
  // 火の明かりの中を漂うほこり
  for(int k=0;k<2;k++){ float fk=float(k); vec2 g=p*(9.+fk*6.)+vec2(t*.02,-t*(.02+fk*.008)); vec2 id=floor(g); vec2 f=fract(g)-.5; float h=h1(id+fk*7.);
    vec2 o=vec2(sin(t*.2+h*30.),cos(t*.17+h*20.))*.3; float d=length(f-o);
    c+=vec3(1.,.78,.5)*step(.88,h)*smoothstep(.05,.0,d)*(fireL*.5+winL*.08)*(.5+.5*sin(t*.3+h*40.)); }
  // 遠くの細かな雪（大きな結晶は 2D の層で描く）
  { float bl=.4+.6*uX; float w=uQ.w;
    float s=flakes(p,t,54.,.045,.5*bl,.15,.1,7.,w)*.3+flakes(p+vec2(.3,.6),t,32.,.065,.42*bl,.16,.1,8.,w)*.42;
    c+=mix(vec3(.82,.85,1.),vec3(1.,.8,.6),clamp(fireL*1.2,0.,.8))*s*(p.y<HZ?.6:1.); }
  return c;
}
`;
  // ---------- S-03 誰にも届かない灯台 ----------  uP：海に浮かべた灯火。uY：水平線の船の明かり（x、-9 で無し）
  const SC_LIGHT = `

// 月夜の凪いだ海と、岬に立つ白い灯台。光の帯は霧の中をゆっくり回る（点滅しない）。
// 灯台の中（uQ.x）：石を白く塗った丸い部屋。揺れるランプ、壁ぞいの木の螺旋階段、机の航海日誌、アーチ窓の外の夜の海。
// uQ：x 部屋（0〜1）、y ランプの明るさ（1＝ふつう、下げると外の星がよく見える）、z 航海日誌のあかり、w 予備
uniform vec4 uQ;
float qq(float x){ return x*x; } // --- pow(負の数,2.) を避ける
const float HZ=-.02;
float hs1(float n){return fract(sin(n*12.9898)*43758.5453);}
float lhX(float asp){ return min(.48,asp*.5-.2); }
float landTop(float x,float Lx){
  float dx=x-Lx;
  float y=-.095+.022*(fbm(vec2(x*5.,1.))-.5)+.006*(vn(vec2(x*30.,4.))-.5);
  y+=.012*exp(-qq((dx+.2)*14.))-.008*exp(-qq((dx-.15)*10.));
  y=mix(y,-.093,exp(-dx*dx*900.));
  y-=1.1*pow(max(-dx-.1,0.),1.4);
  y+=.02*smoothstep(.05,.3,dx);
  return y;
}
float cloudD(vec2 p,float t){ return fbm(vec2(p.x*1.1+t*.004,p.y*3.2)+.6*fbm(p*2.3+vec2(t*.003,0.))); }
// ---- 夜空の星 ----
// 星の色温度：青白 → 白 → 淡い金
vec3 r4f_tint(float h){ return h<.5?mix(vec3(.7,.8,1.),vec3(1.,.98,.95),h*2.):mix(vec3(1.,.98,.95),vec3(1.,.83,.6),(h-.5)*2.); }
// またたき：点滅させず、数秒（約3.5〜9秒）かけて明るさが柔らかく揺れる。星ごとに周期と位相をずらす
float r4f_tw(float h,float t){ float w=.7+1.1*fract(h*17.31); return .72+.2*sin(t*w+h*61.)+.08*sin(t*w*.53+h*23.); }
// 一層ぶんの星（sc 格子の細かさ、th 出る割合、rad 画素での半径、dens 天の川などで増える分）
vec3 r4f_layer(vec2 p,float sc,float th,float rad,float t,float dens,float px){
  vec2 g=p*sc; vec2 id=floor(g); vec2 f=fract(g)-.5; float h=h1(id+.37);
  if(h<th-dens) return vec3(0.);
  vec2 o=vec2(h1(id+3.1),h1(id+7.7))-.5; vec2 d=(f-o*.8)/sc;
  float hb=h1(id+11.9); float s=rad*px*(.6+.8*hb);
  float r2=dot(d,d);
  return r4f_tint(h1(id+5.3))*(exp(-r2/(s*s))+.07*exp(-sqrt(r2)/(s*2.5)))*(.3+.7*hb*hb)*r4f_tw(h,t);
}
// 明るい星：芯、にじみ、細い光芒（十字と、かすかな斜めの光）
vec3 r4f_bright(vec2 p,float t,float px){
  vec3 c=vec3(0.); float sc=5.5; vec2 b=floor(p*sc);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 id=b+vec2(float(i),float(j)); float h=h1(id+21.7);
    if(h<.66) continue;
    vec2 d=p-(id+vec2(h1(id+3.3),h1(id+8.1))*.7+.15)/sc;
    float hb=h1(id+13.1); float tw=r4f_tw(h,t);
    float r2=dot(d,d); float s=(1.1+1.5*hb)*px;
    float core=exp(-r2/(s*s))*1.4;
    float halo=exp(-sqrt(r2)/(px*(4.+8.*hb)))*.16;
    vec2 q=mat2(.993,-.118,.118,.993)*d;
    float Ls=px*(8.+30.*hb*hb)*(.85+.15*tw)*clamp(min(uR.x,uR.y)/800.,.6,1.), wS=px*.55;
    float spk=exp(-abs(q.y)/wS-abs(q.x)/Ls)+exp(-abs(q.x)/wS-abs(q.y)/Ls);
    vec2 q2=mat2(.707,-.707,.707,.707)*q;
    spk+=(exp(-abs(q2.y)/wS-abs(q2.x)/(Ls*.35))+exp(-abs(q2.x)/wS-abs(q2.y)/(Ls*.35)))*.25;
    spk*=smoothstep(.35,.7,hb)*.38;
    c+=r4f_tint(h1(id+5.9))*(core+halo+spk)*(.5+.5*hb)*tw;
  }
  return c;
}
// 夜空：天の川（淡い帯、雲のようなむら、暗いちりの裂け目、あたたかい芯）と、大きさも色も違う星々
vec3 r4f_night(vec2 p,float t,float viv,float mr){
  float px=1./uR.y; float asp=uR.x/uR.y;
  float slope=mix(1.25,.55,smoothstep(.6,1.4,asp));
  vec2 ax=normalize(vec2(1.,slope)); vec2 an=vec2(-ax.y,ax.x);
  vec2 q=p-vec2(0.,mix(.2,.12,smoothstep(.6,1.4,asp))); float u=dot(q,ax); float v=dot(q,an);
  v+=.025*sin(u*2.3+1.)+.03*(fbm(vec2(u*1.3,3.7))-.5);
  float wid=.12+.035*sin(u*1.7+2.);
  float band=exp(-v*v/(wid*wid)), core=exp(-v*v/(wid*wid*.22));
  float cloud=fbm(vec2(u*2.6,v*6.)+vec2(5.,1.));
  float clump=fbm(vec2(u*8.,v*14.)+13.);
  float rift=smoothstep(.48,.72,fbm(vec2(u*4.5,v*12.)+vec2(2.,7.)+.6*fbm(vec2(u*11.,v*18.)+4.)))*exp(-qq((v-.012)/(wid*.5)));
  float moonW=mix(.3,1.,smoothstep(.03,.3,mr));   // 月のそばでは、天の川も淡い星もかすむ
  float mw=band*(.3+.7*cloud)*(.55+.7*clump)*(1.-.65*rift)*moonW;
  vec3 mwc=mix(vec3(.5,.58,.85),vec3(1.,.84,.66),core*.65*(.5+.5*smoothstep(-.4,.4,u)));
  vec3 c=mwc*mw*(.26+.14*viv);
  c+=vec3(.95,.8,.7)*core*cloud*clump*.12*(1.-rift)*moonW*(.6+.6*viv);
  float dens=clamp(band*(.4+.6*clump)*(1.-.7*rift)+.12*(fbm(p*3.+9.)-.5),0.,1.);
  c+=r4f_layer(p,170.,.87,.55,t,dens*.3,px)*(.45+.22*viv)*moonW;
  c+=r4f_layer(p+.37,64.,.81,.75,t,dens*.12,px)*(.8+.3*viv)*(.4+.6*moonW);
  c+=r4f_layer(p+1.71,24.,.73,1.,t,dens*.06,px)*(.85+.35*viv)*(.7+.3*moonW);
  c+=r4f_bright(p,t,px)*(1.+.25*viv);
  return c;
}
vec3 sky(vec2 p,float t,float sf,vec2 mp,float viv){
  float h=max(p.y-HZ,0.);
  vec3 c=mix(vec3(.085,.12,.21),vec3(.012,.018,.048),smoothstep(0.,.5,h));
  c+=vec3(.2,.17,.2)*exp(-h*22.)*.35;           // 水平線のなごり
  c+=vec3(.1,.16,.26)*exp(-h*7.)*.25;
  vec2 md=p-mp; float mr=length(md);
  float disk=smoothstep(.034+sf,.031-sf*.5,mr)*(1.-sf*12.);
  float maria=fbm(md*70.+3.); vec3 mc=vec3(1.,.97,.9)*(.8+.2*smoothstep(.35,.65,maria))*(1.-.3*smoothstep(.015,.034,mr));
  c+=vec3(.72,.78,.92)*(.14*exp(-mr*10.)+.05*exp(-mr*2.6));
  c+=vec3(.75,.8,.95)*.03*exp(-abs(mr-.085)*45.)+vec3(.95,.8,.7)*.015*exp(-abs(mr-.11)*40.); // 月のまわりの淡い光の輪
  float cd=cloudD(p,t);
  float cl=smoothstep(.52,.8,cd)*smoothstep(HZ-.02,.22,p.y);
  // 星と天の川（海に映す分は省く）
  if(sf<.001) c+=r4f_night(p,t,viv,mr)*smoothstep(HZ,HZ+.1,p.y)*(1.-cl);
  c=mix(c,mc,disk*(1.-cl*.7));
  float edge=smoothstep(.44,.56,cd)*(1.-smoothstep(.58,.77,cd));
  vec3 cc=mix(vec3(.06,.07,.11),vec3(.19,.21,.29),smoothstep(.5,.9,cd));
  cc+=vec3(.75,.78,.9)*edge*(.12+.9*exp(-mr*4.));
  c=mix(c,cc,cl*.82);
  return c;
}
vec2 lhH(vec2 q,float t){
  float e=.02;
  float a=fbm(q*vec2(1.,2.2)+vec2(t*.05,t*.12));
  float b=fbm((q+vec2(e,0.))*vec2(1.,2.2)+vec2(t*.05,t*.12));
  float d=fbm((q+vec2(0.,e))*vec2(1.,2.2)+vec2(t*.05,t*.12));
  return vec2(b-a,d-a)/e*.18+vec2(0.,cos(q.y*3.1+q.x*.6-t*.6)*3.1*.5*.06);
}
// 海（灯台の外と、部屋の窓の外で共通）
vec3 sea(vec2 p,float t,vec2 mp,float viv,out float gl){
  float dy=HZ-p.y; float z=.07/max(dy,.0006);
  vec2 q=vec2(p.x*z,z);
  vec2 g=lhH(q*1.6,t);
  float fp=z*z*.02; g*=1./(1.+fp*4.);
  vec3 n=normalize(vec3(-g.x*.6,1.,-g.y));
  vec3 v=normalize(vec3(p.x,-dy*.9-.004,1.));
  vec3 r=reflect(v,n);
  vec2 rp=vec2(p.x+r.x*.4,HZ+max(r.y,.0)*1.2);
  vec3 refl=sky(rp,t,.03,mp,viv);
  float fres=clamp(.04+.96*pow(1.-max(dot(-v,n),0.),5.),0.,1.);
  vec3 deep=vec3(.005,.014,.028)+vec3(.01,.024,.04)*smoothstep(.4,0.,dy);
  vec3 c=mix(deep,refl,.35+.55*fres);
  float zg=max(z,.45); gl=fbm(vec2(p.x*zg*14.,zg*9.+p.y*20.)+vec2(t*.4,t*1.4))+.5*fbm(vec2(p.x*zg*40.,zg*30.+p.y*60.)-t*1.1);
  float path=exp(-qq((p.x-mp.x+r.x*.05)*(6.+8.*dy)));
  c+=vec3(.95,.92,.82)*path*smoothstep(.68,1.05,gl)*1.4*exp(-dy*1.2);
  c+=vec3(.6,.62,.7)*path*.07*exp(-dy*2.);
  c=mix(c,vec3(.11,.14,.21),exp(-dy*22.)*.55);
  return c;
}
// ---------------- 外：岬と灯台 ----------------
vec3 outside(vec2 p,float t,float asp){
  float Lx=lhX(asp); vec2 L=vec2(Lx,.21);
  vec2 mp=vec2(max(-.42,-asp*.5+.09)+.02*sin(t*.01),.27+.01*cos(t*.013));
  float viv=1.-uQ.y;
  vec3 c; float gl=0.;
  // 光の帯の向き（2本、反対向き）。正面を向くときの明るさは、ゆっくり（約2秒以上かけて）ふくらむ
  float ang=t*.42;
  float glowF=0.;
  for(int k=0;k<2;k++){ float a=ang+float(k)*3.14159; glowF+=exp(-qq(atan(sin(a+1.5708),cos(a+1.5708)))*1.4); }
  if(p.y>HZ){ c=sky(p,t,0.,mp,viv); }
  else {
    c=sea(p,t,mp,viv,gl);
    // 灯室のあかりが海に落とす、ゆらめく光の柱
    { float dyL=HZ-p.y; float rxL=(p.x-Lx+(gl-.9)*.01)/(.006+dyL*.06);
      c+=vec3(1.,.74,.42)*exp(-rxL*rxL)*smoothstep(.6,1.05,gl)*(.22+.18*glowF)*exp(-dyL*2.2);
      c+=vec3(1.,.8,.55)*exp(-qq((p.x-Lx)*2.2))*glowF*.035*smoothstep(.55,1.,gl)*exp(-dyL*1.4); }
    // 流した灯：水に映る長い光
    for(int i=0;i<24;i++){ if(i>=uN) break; vec4 s=uP[i]; vec2 dd=p-s.xy; float sc=max(HZ-s.y,.004)*4.;
      float age=t-s.z; float fade=smoothstep(0.,1.5,age);
      c+=vec3(1.,.78,.45)*(.00018*sc/(dot(dd,dd)+.00005*sc))*fade;
      float ry=s.y-p.y; float rx=(dd.x+(gl-.9)*.006*sc)/(sc*.05+.0012);
      c+=vec3(1.,.62,.3)*exp(-rx*rx)*step(0.,ry)*exp(-ry/(sc*.18+.006))*(.35+.65*smoothstep(.55,1.05,gl))*.45*fade;
      c+=vec3(1.,.6,.3)*exp(-dot(dd,dd)/(sc*sc*.02+.0002))*.08*fade; }
  }
  // 遠くの船（岬より奥）
  if(uY>-8.){ vec2 sd=p-vec2(uY,HZ+.003);
    float hull=step(abs(sd.x),.03-max(sd.y,0.)*.4)*step(-.004,sd.y)*step(sd.y,.004);
    float mast=step(abs(sd.x+.006),.0008)*step(0.,sd.y)*step(sd.y,.02);
    c=mix(c,vec3(.02,.025,.035),max(hull,mast)*.9);
    c+=vec3(1.,.85,.6)*(.00003+.00012*uM)/(dot(sd,sd)+.000015+.00002*uM);
    c+=vec3(1.,.8,.55)*uM*.12*exp(-qq((p.x-uY)*30.))*exp(-max(HZ-p.y,0.)*12.)*step(p.y,HZ); }
  // ---- 岬 ----
  float top=landTop(p.x,Lx);
  float wl=-.19+.004*sin(p.x*40.+t*.5);
  float dx=p.x-Lx;
  if(p.y<top&&p.y>wl-.01&&dx>-.42){
    float k=(top-p.y);
    // 岩肌：斜めの地層、割れ目、月の当たる面
    vec2 rq=vec2(p.x*1.,p.y*1.)+vec2(0.,p.x*.25);
    float strata=fbm(vec2(rq.x*6.,rq.y*38.))*.6+fbm(rq*vec2(22.,60.))*.4;
    float crack=smoothstep(.04,.0,abs(fbm(rq*vec2(9.,14.)+3.)-.5));
    float face=smoothstep(.35,.65,fbm(rq*vec2(14.,10.)+1.));
    vec3 rc=mix(vec3(.035,.04,.05),vec3(.13,.135,.155),strata);
    rc+=vec3(.16,.18,.24)*face*.6*(.5+.5*smoothstep(.15,-.3,dx));
    rc*=.7+.5*smoothstep(.0,.03,k)*smoothstep(.08,.02,k);   // 月に向いた面
    rc*=1.-.35*crack;
    // 波打ち際の丸い岩
    vec2 bq=vec2(p.x*38.,(p.y-wl)*60.); vec2 bi=floor(bq); vec2 bf=fract(bq)-.5;
    float bdist=length(bf-(vec2(hs1(bi.x+bi.y*7.),hs1(bi.x*3.+bi.y))-.5)*.4);
    float boul=smoothstep(.45,.3,bdist)*smoothstep(.035,.0,p.y-wl);
    vec3 boc=vec3(.07,.075,.09)*(.5+1.*smoothstep(.15,-.3,bf.x-bf.y*.7));
    rc=mix(rc,boc,boul);
    rc*=.8+.4*smoothstep(.0,.04,top-p.y)*0.+.2;
    // 上の草と土
    float grass=smoothstep(.012,.004,k+.004*(vn(vec2(p.x*300.,0.))-.5));
    vec3 gc=mix(vec3(.04,.06,.055),vec3(.12,.16,.15),vn(vec2(p.x*80.,p.y*200.)))*(.8+.5*smoothstep(.0,-.2,dx));
    gc+=vec3(.15,.17,.22)*smoothstep(.004,.0,k)*.6;
    rc=mix(rc,gc,grass);
    // 灯台からの暖かい照り返し（足もと）
    rc+=vec3(.5,.35,.2)*.05*exp(-length(vec2(dx,p.y-top)*vec2(1.,2.))*14.)*uQ.y;
    // 波打ち際：ゆっくり寄せる白い泡
    float fo=smoothstep(.016,.0,p.y-wl)*(.4+.6*smoothstep(.35,.75,fbm(vec2(p.x*50.-t*.25,p.y*90.+t*.3))));
    rc=mix(rc,vec3(.3,.33,.38),fo*.55);
    c=mix(c,rc,smoothstep(.0,.002,top-p.y));
  }
  // 岬の下の泡と、海面の暗い映り
  if(p.y<wl&&p.y>wl-.04&&dx>-.38){ float fo=exp(-(wl-p.y)*90.)*(.35+.65*smoothstep(.4,.8,fbm(vec2(p.x*36.+t*.2,t*.15+p.y*40.)))); c=mix(c,vec3(.32,.35,.4),fo*.45); c*=1.-.45*exp(-(wl-p.y)*30.)*0.; }
  // 灯台守の家
  {
    vec2 hq=p-vec2(Lx-.1,landTop(Lx-.1,Lx));
    float hwid=.04, hht=.032;
    // 輪郭をなめらかに、石の壁と板ぶきの屋根に月の明暗、窓の桟と、足もとにこぼれる明かり
    float pxh=1./uR.y;
    float body=smoothstep(hwid+pxh,hwid-pxh,abs(hq.x))*smoothstep(-.004-pxh,-.004+pxh,hq.y)*smoothstep(hht+pxh,hht-pxh,hq.y);
    float rd=hq.y-(hht+.026-abs(hq.x)*.62);
    float roof=smoothstep(pxh,-pxh,rd)*smoothstep(hht-.002-pxh,hht-.002+pxh,hq.y)*smoothstep(hwid+.007+pxh,hwid+.007-pxh,abs(hq.x));
    float chim=smoothstep(.005+pxh,.005-pxh,abs(hq.x-.022))*step(hht,hq.y)*smoothstep(hht+.03+pxh,hht+.03-pxh,hq.y);
    float bk=floor(hq.y*170.); float bj=fract(hq.x*90.+hs1(bk)*.5);
    float mortH=clamp(smoothstep(.12,.0,fract(hq.y*170.))+smoothstep(.06,.0,min(bj,1.-bj))*.6,0.,1.);
    vec3 wc=vec3(.21,.21,.22)*(.75+.25*fbm(hq*vec2(220.,320.)))*(.9+.12*hs1(bk*3.+floor(hq.x*90.)));
    wc*=1.-.3*mortH;
    wc*=.45+.65*smoothstep(.045,-.045,hq.x);          // 月は左から
    wc+=vec3(.5,.35,.2)*.05*smoothstep(.0,.04,hq.x)*smoothstep(.05,-.004,hq.y);   // 右は灯台の灯がかすかに当たる
    for(int w=0;w<2;w++){
      vec2 wq=hq-vec2(w==0?-.016:.014,.014);
      float inW=smoothstep(pxh,-pxh,max(abs(wq.x)-.0068,abs(wq.y)-.0078));
      vec3 win=vec3(1.,.7,.36)*(.9+.1*vn(vec2(t*.3,float(w)+1.)))*(.8+.25*smoothstep(-.008,.008,wq.y));
      win*=1.-.85*max(smoothstep(pxh*.9,pxh*.2,abs(wq.x)),smoothstep(pxh*.9,pxh*.2,abs(wq.y+.001)));
      wc=mix(wc,win,inW);
      float sill=smoothstep(pxh,-pxh,max(abs(wq.x)-.0082,abs(wq.y+.0088)-.0009));
      wc=mix(wc,vec3(.3,.3,.32)*(.5+.6*smoothstep(.04,-.04,hq.x))+vec3(.5,.33,.16)*.15,sill);
    }
    // 屋根：板ぶきの段と、月に向いた左の斜面、棟の明るい線
    float sh=fract((hq.y+abs(hq.x)*.62)*190.); float shc=floor((hq.y+abs(hq.x)*.62)*190.);
    vec3 rfc=vec3(.07,.065,.07)*(.8+.35*hs1(shc+floor(hq.x*120.+hs1(shc)*3.)*7.))*(1.-.35*smoothstep(.2,.0,sh));
    rfc+=vec3(.2,.22,.3)*.45*smoothstep(.01,-.03,hq.x)*(.7+.3*fbm(hq*300.));
    rfc+=vec3(.3,.33,.42)*.5*smoothstep(pxh*2.,0.,abs(rd))*smoothstep(.02,-.01,hq.x);
    c=mix(c,wc,body); c=mix(c,rfc,max(roof,chim));
    vec2 wq1=hq-vec2(-.016,.014), wq2=hq-vec2(.014,.014);
    c+=vec3(1.,.66,.32)*.0000035*(1./(dot(wq1,wq1)+.00002)+1./(dot(wq2,wq2)+.00002))*.5;
    c+=vec3(1.,.66,.32)*.06*exp(-length((hq-vec2(-.001,-.008))*vec2(1.,3.5))*38.)*step(hq.y,-.003);   // 足もとの草にこぼれる明かり
    // 煙突のけむり：ゆっくりのぼる
    vec2 sq=hq-vec2(.022,hht+.03); float sm=smoothstep(.0,.15,sq.y)*smoothstep(.25,.05,sq.y);
    float sx=sq.x-sq.y*.35-.02*sin(sq.y*20.-t*.4);
    c+=vec3(.25,.27,.33)*sm*exp(-sx*sx/(.0002+sq.y*sq.y*.05))*fbm(vec2(sx*40.,sq.y*20.-t*.25))*.45;
  }
  // ---- 灯台----
  // なめらかな裾広がりの輪郭、ずれて積まれた石、風雨の筋、あせた赤い帯、張り出しの持ち送り、
  // 逆光になる手すり、光のプリズムが重なるフレネルレンズ、緑青の銅の屋根。光は霧ににじみ、ゆっくり回る。
  float px=1./uR.y;
  vec3 warmL=vec3(1.,.78,.48), moonC=vec3(.48,.53,.7);
  vec3 Ld=normalize(vec3(-.78,.32,-.55));
  float TB=landTop(Lx,Lx)-.004, GY=.168;
  float th=GY-TB; float ty=p.y-TB; float fy=ty/th;
  float tdx=p.x-Lx;
  float hwT=.0232+.0108*pow(clamp(1.-fy,0.,1.),1.6);
  hwT+=.0032*smoothstep(.016,.012,ty);                 // 台座
  hwT=mix(hwT,.031,smoothstep(.935,1.,fy));            // 回廊を支える張り出し
  float covT=smoothstep(hwT+px,hwT-px,abs(tdx))*smoothstep(-px,px,ty)*smoothstep(GY+px,GY-px,p.y);
  if(covT>0.){
    float nx=clamp(tdx/hwT,-1.,1.); float nz=sqrt(max(1.-nx*nx,0.)); float az=asin(nx);
    vec3 N=vec3(nx,0.,-nz);
    float nl=dot(N,Ld); float dif=max(nl,0.);
    // 石積み：段ごとにずれる目地、石ごとの色のむら
    float cy=ty*108.; float ci=floor(cy); float cf=fract(cy);
    float bxs=az*5.2+hs1(ci)*6.2832; float bi=floor(bxs); float bfx=fract(bxs);
    float mort=max(smoothstep(.12,.0,cf),smoothstep(.05,.0,min(bfx,1.-bfx))*nz);
    float bt=h1(vec2(bi,ci));
    vec3 alb=vec3(.86,.84,.79)*(.9+.12*bt)*(.9+.1*fbm(vec2(az*30.,ty*300.)));
    alb*=1.-.2*mort;
    // 雨だれ：回廊と窓の下から流れる細い筋
    float streak=smoothstep(.5,.85,fbm(vec2(az*16.,ty*1.6+3.)))*(.35+.65*smoothstep(.7,1.,fy));
    streak+=exp(-qq((tdx+.003)/.004))*smoothstep(.0,.05,th*.55-.008-ty)*smoothstep(th*.15,th*.45,ty)*.6;
    alb*=1.-.15*clamp(streak,0.,1.);
    // 根もとの湿り
    float damp=smoothstep(.14,.0,fy)*(.5+.5*fbm(vec2(az*8.,ty*60.)));
    alb=mix(alb,alb*vec3(.55,.62,.56),damp*.6);
    // 赤い帯（風雨で少しあせる）
    float band=smoothstep(.696,.704,fy)*smoothstep(.849,.841,fy);
    vec3 red=vec3(.5,.085,.065)*(.8+.3*fbm(vec2(az*20.,ty*200.)))*(1.-.18*mort);
    alb=mix(alb,red,band);
    // 光：左上の月、空のあかり、灯室からこぼれる暖かい光、右の縁の青い返し
    vec3 tc=alb*moonC*(pow(dif,1.5)*1.55+.05*max(nl*.5+.5,0.));
    tc+=alb*vec3(.018,.024,.042)*(.6+.4*nz);
    tc+=alb*warmL*.2*exp(-(GY-p.y)*16.)*(.55+.45*nz)*(.75+.35*glowF)*(1.-.6*exp(-(GY-p.y)*160.));
    tc+=alb*vec3(.1,.13,.2)*pow(1.-nz,3.)*smoothstep(.0,.6,nx)*.7;
    tc*=.6+.4*pow(nz,.6);
    // 張り出しの持ち送り：石の腕のあいだの影
    float corb=smoothstep(.935,.95,fy);
    tc*=1.-corb*.55*(1.-smoothstep(.12,.3,abs(fract(az*3.)-.5)));
    tc*=1.-corb*.25*smoothstep(.96,1.,fy);
    // 窓（アーチ形）：上は灯台守の部屋のあかり、下は暗いガラス
    for(int w=0;w<2;w++){
      float wy=w==0?th*.55:th*.27; float wx=w==0?-.003:.004;
      vec2 wq=vec2(tdx-wx,ty-wy);
      float dR=max(abs(wq.x)-.0042,max(-.0065-wq.y,wq.y-.0025));
      float dW=min(dR,length(wq-vec2(0.,.0025))-.0042);
      float inW=smoothstep(px,-px,dW);
      float rim=smoothstep(px*2.5,0.,abs(dW-px*1.5));
      tc*=1.-.5*rim;
      vec3 wc;
      if(w==0){
        wc=vec3(1.,.7,.38)*(.22+.85*uQ.y)*(.75+.25*smoothstep(-.0065,.004,wq.y));
        float mu=max(smoothstep(px*.9,px*.2,abs(wq.x)),smoothstep(px*.9,px*.2,abs(wq.y+.001)));
        wc=mix(wc,vec3(.08,.05,.03),mu*.85);
      } else {
        wc=vec3(.02,.024,.035)+vec3(.12,.14,.2)*smoothstep(.0,-.004,wq.x)*.4;
      }
      tc=mix(tc,wc,inW);
      float sill=smoothstep(px,-px,abs(wq.y+.0072)-.0007)*smoothstep(.0052,.0046,abs(wq.x));
      tc=mix(tc,alb*moonC*1.3*(.6+.4*dif)+alb*warmL*.06*float(1-w),sill);
    }
    // 戸口（アーチ形の木の扉、すき間からあかり）
    { vec2 dq=vec2(tdx+.004,ty);
      float dR=max(abs(dq.x)-.0058,max(-dq.y,dq.y-.014));
      float dD=min(dR,length(dq-vec2(0.,.014))-.0058);
      float inD=smoothstep(px,-px,dD);
      vec3 dcol=vec3(.1,.06,.035)*(.7+.3*fbm(vec2(dq.x*600.,dq.y*80.)))*(.35+.65*smoothstep(.006,-.006,dq.x));
      dcol+=vec3(1.,.66,.32)*.6*uQ.y*smoothstep(px*1.2,0.,abs(dq.x-.0005))*step(dq.y,.016);
      tc=mix(tc,dcol,inD);
      tc*=1.-.45*smoothstep(px*2.,0.,abs(dD-px*1.5)); }
    c=mix(c,tc,covT);
  }
  // 窓と戸口からこぼれる光（霧にふわりとにじむ）
  { vec2 wq=p-vec2(Lx-.003,TB+th*.55); c+=vec3(1.,.7,.38)*.0000018/(dot(wq,wq)+.00001)*uQ.y;
    vec2 dq=p-vec2(Lx-.0035,TB+.006); c+=vec3(1.,.66,.32)*.0000006/(dot(dq,dq)+.000008)*uQ.y; }
  float gdx=abs(p.x-Lx);
  // ---- 灯室：台、ガラスの中のフレネルレンズ ----
  float pdC=smoothstep(.0215+px,.0215-px,gdx)*smoothstep(GY+.0035-px,GY+.0035+px,p.y)*smoothstep(GY+.009+px,GY+.009-px,p.y);
  c=mix(c,vec3(.035,.034,.037)+moonC*.12*smoothstep(.01,-.02,p.x-Lx)+warmL*.16*smoothstep(GY+.0072,GY+.009,p.y),pdC);
  vec2 lq=p-vec2(Lx,GY+.0245);
  float glC=smoothstep(.0195+px,.0195-px,abs(lq.x))*smoothstep(.0155+px,.0155-px,abs(lq.y));
  if(glC>0.){
    float gnx=clamp(lq.x/.0195,-1.,1.); float gaz=asin(gnx); float gnz=sqrt(max(1.-gnx*gnx,0.));
    vec3 gc=vec3(.5,.32,.14)*(.55+.3*glowF)*(.65+.35*gnz);       // 灯室の中の暖かい空気
    float lw=.0128*(1.-.3*qq(lq.y/.0145));
    float inL=smoothstep(lw+px,lw-px,abs(lq.x))*smoothstep(.0143,.0136,abs(lq.y));
    float lnx=clamp(lq.x/lw,-1.,1.); float lnz=sqrt(max(1.-lnx*lnx,0.));
    float prism=pow(.5+.5*cos(lq.y*1150.),3.);                  // 横に重なるプリズムの環
    float eye=exp(-dot(lq,lq)/(.0045*.0045));                    // まん中の明るい芯
    float belt=exp(-qq(lq.x/(.0035+.006*glowF)))*exp(-qq(lq.y/.003));
    vec3 lc=vec3(1.,.84,.55)*(.35+.65*prism)*(.5+.5*lnz)*(.8+.35*glowF);
    lc+=vec3(1.,.95,.86)*(eye*1.25+belt*.7)*(.75+.4*glowF);
    lc+=vec3(.45,.65,1.)*.1*smoothstep(.6,1.,abs(lnx))*prism;    // 縁にかすかな虹色
    lc+=vec3(1.,.55,.3)*.08*smoothstep(.5,1.,abs(lnx))*(1.-prism);
    gc=mix(gc,lc,inL);
    float mull=smoothstep(px*1.1,px*.3,abs(fract(gaz*1.9+.5)-.5)/1.9*.0195*gnz);
    float dg1=abs(fract((lq.x+lq.y*.75)*95.)-.5)/95., dg2=abs(fract((lq.x-lq.y*.75)*95.)-.5)/95.;
    float diag=smoothstep(px*.7,px*.15,min(dg1,dg2));
    gc=mix(gc,vec3(.05,.035,.02),max(mull*.9,diag*.45));
    gc+=vec3(.25,.3,.42)*.12*smoothstep(-.3,-1.,gnx);             // ガラスに映る月の側の空
    c=mix(c,gc,glC);
  }
  // ---- 回廊：床と持ち送り、灯を背にした手すり ----
  float galC=smoothstep(.0355+px,.0355-px,gdx)*smoothstep(GY-.0012-px,GY-.0012+px,p.y)*smoothstep(GY+.0035+px,GY+.0035-px,p.y);
  vec3 galc=vec3(.035,.036,.042)+moonC*.18*smoothstep(.0,-.03,p.x-Lx)+warmL*.05*(.6+.4*glowF);
  galc+=warmL*.32*smoothstep(GY+.0018,GY+.0035,p.y)*(.65+.35*glowF);
  c=mix(c,galc,galC);
  float rnx=(p.x-Lx)/.0335;
  if(abs(rnx)<1.&&p.y>GY+.003&&p.y<GY+.018){
    float raz=asin(rnx); float rnz=sqrt(max(1.-rnx*rnx,0.));
    float post=smoothstep(px*1.,px*.35,abs(fract(raz*2.4+.5)-.5)/2.4*.0335*rnz);
    float bal=smoothstep(px*.7,px*.2,abs(fract(raz*7.+.5)-.5)/7.*.0335*rnz)*.75;
    float topR=smoothstep(px*1.3,px*.4,abs(p.y-GY-.0165));
    float midR=smoothstep(px*.8,px*.2,abs(p.y-GY-.0105))*.8;
    float rail=clamp(max(max(post,bal),max(topR,midR)),0.,1.);
    vec3 rcol=vec3(.02,.019,.022)+warmL*.22*topR*(.6+.4*glowF)+moonC*.1*smoothstep(.0,-.8,rnx);
    c=mix(c,rcol,rail*.95);
  }
  // ---- 屋根：緑青の銅のドーム、通風の玉、避雷の針 ----
  vec2 dq=p-vec2(Lx,GY+.0405);
  float lipC=smoothstep(.0238+px,.0238-px,abs(dq.x))*smoothstep(-.0014-px,-.0014+px,dq.y)*smoothstep(.0006+px,.0006-px,dq.y);
  float ddm=length(dq*vec2(1.,1.25))-.0225;
  float domeC=smoothstep(px,-px,ddm)*smoothstep(-px,px,dq.y);
  if(domeC>0.){
    float dnx=dq.x/.0225, dny=dq.y*1.25/.0225; float dnz=sqrt(max(1.-dnx*dnx-dny*dny,0.));
    vec3 DN=normalize(vec3(dnx,dny*1.25,-dnz));
    float ddif=max(dot(DN,Ld),0.);
    float rib=smoothstep(.1,.0,abs(fract(asin(clamp(dnx/max(sqrt(1.-dny*dny),.05),-1.,1.))*2.2+.5)-.5))*.35;
    vec3 cop=mix(vec3(.13,.3,.27),vec3(.32,.19,.11),.3+.4*fbm(dq*380.+2.));
    vec3 dc=cop*(moonC*1.5*ddif+vec3(.03,.035,.05))*(1.-rib);
    dc+=vec3(.6,.7,.9)*pow(max(dot(reflect(vec3(0.,0.,1.),DN),Ld),0.),18.)*.35;
    dc+=warmL*.16*smoothstep(.007,.0,dq.y)*(.6+.4*glowF);
    c=mix(c,dc,domeC);
  }
  c=mix(c,vec3(.03,.03,.034)+warmL*.25*smoothstep(.0,-.0014,dq.y)*(.6+.4*glowF),lipC);
  { vec2 bq=p-vec2(Lx,GY+.0405+.018+.0028); float bR=length(bq)-.0031;
    float ballC=smoothstep(px,-px,bR);
    float bn=clamp(dot(normalize(vec3(bq,-sqrt(max(.0031*.0031-dot(bq,bq),0.)))),Ld),0.,1.);
    c=mix(c,vec3(.05,.05,.055)+moonC*.5*bn,ballC);
    float rodC=smoothstep(px*.9,px*.3,abs(p.x-Lx))*step(GY+.0405+.018+.0055,p.y)*smoothstep(GY+.075,GY+.072,p.y);
    c=mix(c,vec3(.05,.05,.06)+moonC*.2,rodC*.9); }
  // ---- 光：霧ににじむ光暈と、霧の中をゆっくり回る2本の光の帯 ----
  vec2 L2=vec2(Lx,GY+.0245);
  vec2 v2=p-L2; float rl=length(v2*vec2(1.,1.15));
  c+=vec3(1.,.82,.55)*(.2*exp(-rl*38.)+.09*exp(-rl*10.)+.035*exp(-rl*3.2))*(1.+.45*glowF);
  c+=vec3(1.,.8,.55)*.045*exp(-abs(v2.y)*420.)*exp(-abs(v2.x)*9.)*(.6+.4*glowF);   // 横にのびるかすかな光の筋
  for(int k=0;k<2;k++){
    float a=ang+float(k)*3.14159; float ca=cos(a), sa=sin(a);
    float sg=ca>=0.?1.:-1.;
    float along=v2.x*sg;
    float pj=max(abs(ca),.06);
    float side=v2.y+along*.018;
    float wid=.005+along*min(.075/pj,1.4);
    float fogv=fbm(vec2(along*4.-t*.06,side*18.+float(k)*3.)+vec2(0.,t*.01));
    float str=.75+.25*fbm(vec2(along*1.5,side/(wid+.001)*2.+float(k)*7.));
    float bm=smoothstep(.0,.025,along)*exp(-side*side/(wid*wid))*exp(-along*(.45+.6*pj))*(.45+.75*fogv)*str;
    float facing=.45+.55*smoothstep(.3,-.7,sa);
    c+=vec3(1.,.92,.74)*bm*.85*sqrt(pj)*facing;
  }
  // ---- 霧：岬のふもとと水平線に低くたなびき、灯台の光をやわらかく受ける ----
  float fz=smoothstep(.07,-.03,p.y)*smoothstep(-.34,-.13,p.y);
  float fn=fbm(vec2(p.x*2.2+t*.012,p.y*10.-t*.004))*.7+fbm(vec2(p.x*6.-t*.02,p.y*22.))*.3;
  float fogA=fz*smoothstep(.38,.82,fn);
  vec3 fogC=vec3(.12,.14,.19)+vec3(1.,.75,.45)*.2*exp(-length((p-vec2(Lx,-.08))*vec2(.9,2.))*4.5)*(.7+.3*glowF);
  c=mix(c,fogC,fogA*.34);
  c+=vec3(.08,.09,.12)*.2*smoothstep(.05,-.1,p.y)*fbm(vec2(p.x*3.+t*.01,p.y*8.));
  return c;
}
// ---------------- 中：灯台守の部屋 ----------------
const float RR=1.2, FF=.9, FLY=-.45, CEY=.55;
float th0(float asp){ return asp<1.?0.:.2; }
// 窓の形（u：壁ぞいの横位置、Y：高さ）。1＝ガラス、桟は 0
float winIn(float u,float Y,float wu){ return max(step(abs(u),wu)*step(-.08,Y)*step(Y,.2),step(length(vec2(u,Y-.2)),wu)*step(.2,Y)); }
float winShape(float u,float Y,float wu,out float frame){
  float bot=-.08, st=.2;
  float inS=step(abs(u),wu)*step(bot,Y)*step(Y,st);
  float inA=step(length(vec2(u,Y-st)),wu)*step(st,Y);
  float inside=max(inS,inA);
  float dB=min(min(wu-abs(u),Y-bot),Y<st?9.:wu-length(vec2(u,Y-st)));
  frame=smoothstep(.022,.0,dB)*inside;
  float mun=max(step(abs(u),.007),step(abs(Y-.07),.006));
  mun=max(mun,step(abs(Y-.25),.005)*step(st,Y)*0.);
  return inside*(1.-mun)*(1.-frame);
}
vec3 woodC(vec2 q,float s){
  float g=fbm(vec2(q.x*2.,q.y*40.)+s)*.6+fbm(vec2(q.x*6.,q.y*120.)+s*2.)*.4;
  float ring=smoothstep(.3,.0,abs(fract(g*7.)-.5))*.25;
  return mix(vec3(.26,.15,.08),vec3(.45,.29,.16),g)*(1.-ring);
}
vec3 room(vec2 p,float t,float asp){
  float T0=th0(asp); float wu=asp<1.?.15:.2;
  float lampI=uQ.y; float viv=1.-lampI;
  // ランプ：天井から鎖でゆっくり揺れる
  float sw=.07*sin(t*.5)+.025*sin(t*1.13+1.);
  vec3 hook=vec3(asp<1.?-.13:-.05,CEY,asp<1.?.85:.62);
  vec3 Lp=hook+vec3(sin(sw)*.36,-cos(sw)*.36,.02*sin(t*.37));
  float fl=.94+.04*vn(vec2(t*1.1,2.))+.02*sin(t*.7);
  vec3 warm=vec3(1.,.66,.34)*lampI*fl;
  // 外の光の帯が窓を通るときの、ほのかな明るさ
  float ang=t*.42; float beamK=0.;
  for(int k=0;k<2;k++){ float a=ang+float(k)*3.14159-1.5708-T0; beamK+=exp(-qq(atan(sin(a),cos(a)))*5.); }
  vec3 cool=vec3(.42,.5,.7)*(.32+.25*viv)+vec3(.9,.85,.7)*beamK*.12;
  // 画面の点 → 壁の角度と高さ
  float th=atan(p.x/FF); float ct=cos(th);
  float Yw=p.y*RR*ct/FF;
  vec3 c=vec3(0.);
  // 月あかりの床への落ち方（窓の形を斜めに写す）
  vec3 uA=vec3(cos(T0),0.,-sin(T0)), wA=vec3(sin(T0),0.,cos(T0));
  float kM=.62;
  if(Yw<FLY||Yw>CEY){
    // 床と天井（平面）
    bool fl0=Yw<FLY; float Y=fl0?FLY:CEY;
    float z=FF*Y/p.y; vec3 P=vec3(p.x*z/FF,Y,z);
    if(fl0){
      vec2 fq=P.xz;
      float pl=fq.x*7.+.5; float pid=floor(pl);
      vec3 al=woodC(vec2(fq.y*.6+hs1(pid)*9.,fq.x*.4),pid)*(.75+.3*hs1(pid+3.));
      float gap=smoothstep(.06,.0,min(fract(pl),1.-fract(pl)));
      float endj=smoothstep(.02,.0,abs(fract(fq.y*.9+hs1(pid)*3.)-.5)-.48);
      al*=1.-.55*gap-.4*endj;
      al*=.85+.25*smoothstep(.5,.0,length(fq-vec2(0.,.8)));   // 歩くところがすり減って明るい
      vec3 ld=Lp-P; float dd=length(ld);
      float dif=max(ld.y/dd,0.)/(1.+dd*dd*3.2);
      vec3 col=al*(warm*dif*2.2+vec3(.02,.018,.02)+cool*viv*.1);
      // 窓から落ちる月あかり
      float fw=dot(P,wA), fu=dot(P,uA);
      float fr; float wm=winShape(fu,FLY+(RR-fw)*kM,wu,fr);
      col+=al*cool*wm*.5*smoothstep(RR,RR-.6,fw)*(.6+.4*smoothstep(.0,.3,fw));
      // 壁ぎわの影
      float rr=length(fq); col*=.55+.45*smoothstep(RR,RR-.25,rr);
      c=col;
    } else {
      float an=atan(P.x,P.z); float rr=length(P.xz);
      vec3 al=woodC(vec2(rr*3.,an*2.),3.)*.8;
      float beam=smoothstep(.04,.0,abs(fract(an/.5236+.5)-.5)*rr*.52-.02);
      al=mix(al,woodC(vec2(an*8.,rr*2.),7.)*.6,beam);
      float bd=smoothstep(.04,.0,abs(fract(rr*9.)-.5)-.46)*.3; al*=1.-bd;
      vec3 ld=Lp-P; float dd=length(ld);
      c=al*(warm*max(-ld.y/dd,0.)/(1.+dd*dd*2.)*3.+vec3(.012,.012,.016));
      c*=.6+.4*smoothstep(RR,RR*.5,rr);
      if(asp>1.){
        float hu=an, hr=rr;
        float inH=step(-.67,hu)*step(hu,-.46)*step(RR-.48,hr)*step(hr,RR-.06);
        float rimH=inH*(1.-step(-.655,hu)*step(hu,-.475)*step(RR-.465,hr)*step(hr,RR-.075));
        vec3 hc=vec3(.06,.04,.02)+vec3(1.,.82,.55)*.12*(.55+.45*cos(t*.42))*smoothstep(RR-.06,RR-.3,hr);
        c=mix(c,hc,inH); c=mix(c,woodC(vec2(hu*30.,hr*5.),51.)*(warm*.5+vec3(.02)),rimH);
      }
    }
  } else {
    // 壁：白く塗った石。目地と、はがれた漆喰
    vec3 P=vec3(RR*sin(th),Yw,RR*ct);
    vec3 N=vec3(-sin(th),0.,-ct);
    float Yj=Yw+.012*(vn(vec2(th*14.,3.))-.5);
    float rowH=.075; float row=floor(Yj/rowH); float fy=fract(Yj/rowH);
    float bl=.13+.12*hs1(row); float uu=th*RR/bl+hs1(row+5.)*3.; float bid=floor(uu); float fx=fract(uu);
    float ed=min(min(fx,1.-fx)*bl,min(fy,1.-fy)*rowH)+.004*(fbm(vec2(th*70.,Yw*70.))-.5);
    float mort=smoothstep(.005,.0,ed);
    float bump=smoothstep(.0,.018,ed);
    vec3 st=mix(vec3(.36,.33,.3),vec3(.55,.5,.43),h1(vec2(bid,row)))*(.8+.3*fbm(vec2(th*40.,Yw*40.)+bid));
    float wash=smoothstep(.3,.52,fbm(vec2(th*5.,Yw*6.)+2.)+.08*h1(vec2(bid,row)));
    vec3 lime=vec3(.8,.79,.74)*(.9+.12*fbm(vec2(th*80.,Yw*80.)));
    vec3 al=mix(st,lime,wash*.85+.1);
    al*=1.-.08*smoothstep(.4,.7,fbm(vec2(th*3.,Yw*2.)+9.));
    al*=1.-.45*mort*(1.-.75*wash);
    al*=.88+.12*bump;
    al*=1.-.18*smoothstep(-.25,-.45,Yw)*fbm(vec2(th*12.,Yw*4.)); // 床ぎわの湿り
    vec3 ld=Lp-P; float dd=length(ld); vec3 l=ld/dd;
    float dif=max(dot(N,l)+.06*(bump-.5),0.)/(1.+dd*dd*7.);
    // 腰板の高さの木の帯
    float dado=smoothstep(.006,.0,abs(Yw+.2)-.012);
    al=mix(al,woodC(vec2(th*3.,Yw*9.),2.)*.9,dado);
    c=al*(warm*dif*2.3+warm*.025+vec3(.012,.014,.022)+cool*viv*.12*(.6+.4*max(dot(N,-wA),0.)));
    // 窓のまわりの壁へも月あかり
    float du=(th-T0)*RR;
    c+=al*cool*.1*exp(-abs(du)*4.)*smoothstep(-.4,.1,Yw);
    // 窓
    float frm; float wm=winShape(du,Yw,wu,frm);
    float fullw=winIn(du,Yw,wu+.06);
    // 厚い壁の窓まわり（斜めの面）
    float rev=fullw*(1.-winShape(du,Yw,wu+.002,frm))*(1.-frm);
    float frm2; winShape(du,Yw,wu,frm2);
    if(fullw>.5){
      float k=clamp(1.-(abs(du)-wu)/.06,0.,1.);
      vec3 rc=lime*(.55+.2*fbm(vec2(du*80.,Yw*80.)));
      c=rc*(warm*1.3*(1.-k*.5)/(1.+dd*dd*7.)+cool*.5*k+vec3(.015));
      c*=.75+.25*smoothstep(.0,.3,k);
    }
    float win0=winShape(du,Yw,wu,frm);
    float muntin=winIn(du,Yw,wu)*(1.-win0)*(1.-frm);
    if(frm>.0||muntin>.5){
      vec3 wc=woodC(vec2(du*4.,Yw*10.),5.)*.75;
      c=mix(c,wc*(warm*1.6*max(dot(N,l),.2)/(1.+dd*dd*7.)+cool*.12+vec3(.02)),max(frm,muntin));
    }
    if(win0>.5){
      // 外の景色：遠くの物は画面の向きどおりに見える
      vec2 w=vec2(p.x-FF*tan(T0)*1.,p.y-.02);
      w+=.0025*vec2(vn(p*40.),vn(p*40.+5.))-.00125;      // 古いガラスのゆらぎ
      vec2 mp=vec2(.07,.24);
      vec3 ov; float gl2;
      if(w.y>HZ) ov=sky(w,t,0.,mp,viv); else ov=sea(w,t,mp,viv,gl2);
      // 上から回ってくる光の帯
      for(int k=0;k<2;k++){
        float a=ang+float(k)*3.14159-1.5708-T0; a=atan(sin(a),cos(a));
        float xb=tan(clamp(a,-1.3,1.3))*.45;
        float vis=smoothstep(1.25,.7,abs(a));
        float wy=.45-w.y; float bx=(w.x-xb*(.4+wy))/(.03+wy*.22);
        ov+=vec3(1.,.93,.76)*exp(-bx*bx)*vis*smoothstep(-.02,.3,w.y)*.22*(.6+.4*fbm(vec2(w.x*8.,w.y*4.-t*.05)));
        ov+=vec3(.9,.85,.7)*exp(-qq((w.x-xb*1.2)*8.))*exp(-qq((w.y-HZ+.01)*60.))*vis*.25;
      }
      // ガラス：ランプの映り込み、下の曇り
      vec3 lv=vec3(FF*Lp.x/Lp.z,FF*Lp.y/Lp.z,0.);
      float refl=exp(-length(p-vec2(lv.x*.7+FF*tan(T0)*.3,lv.y*.8))*16.)*.4*lampI;
      float fog=smoothstep(-.02,-.08,Yw)*.35+smoothstep(.0,.12,abs(du)-wu+.08)*.15;
      ov=mix(ov,vec3(.2,.2,.24)+warm*.1,fog*(.5+.5*fbm(vec2(du*30.,Yw*20.))));
      ov+=vec3(1.,.75,.45)*refl;
      c=ov;
    }
  }
  // ---- 灯室へのぼる木の急な階段（横長の画面だけ）：壁に立てかけ、天井の上げ蓋へ ----
  if(asp>1.){
    float ctl=cos(th);
    float ta=-.66, tb=-.47;
    if(th>ta-.02&&th<tb+.02){
      // 壁の陰
      c*=1.-.35*smoothstep(.03,.0,max(ta-th,th-tb))*smoothstep(FF*FLY/(RR*ctl),FF*FLY/(RR*ctl)+.05,p.y);
      float side=max(step(abs(th-ta),.011),step(abs(th-tb),.011));
      // 側板：床（r=RR-.45）から天井（r=RR-.06）へ
      float Ybot=FLY, Ytop=CEY;
      // 画面の y から、その θ での高さ Y を求める（r が Y で変わるので数回で近づける）
      float Y=p.y*(RR-.25)*ctl/FF;
      for(int k=0;k<3;k++){ float r=RR-.06-(Ytop-Y)*.39; Y=p.y*r*ctl/FF; }
      float r=RR-.06-(Ytop-Y)*.39;
      vec3 P=vec3(r*sin(th),Y,r*ctl); vec3 ld=Lp-P; float dd=length(ld);
      float li=1./(1.+dd*dd*6.);
      if(Y>Ybot&&Y<Ytop){
        if(side>.5){
          float sx=(th-(abs(th-ta)<.011?ta:tb))/.011;
          vec3 al=woodC(vec2(Y*.8,sx*.2),31.)*1.05;
          vec3 cc=al*(warm*(.5+.5*smoothstep(1.,-1.,sx))*1.5*li+vec3(.012));
          cc*=.75+.25*(1.-abs(sx));
          c=cc;
        } else if(th>ta&&th<tb){
          // 踏み板
          float st=(Y-Ybot)/.115; float sf=fract(st); float si=floor(st);
          if(si>=0.&&sf>.72){
            vec3 al=woodC(vec2(th*12.,sf*.3+si),si+40.);
            float topF=Y<Lp.y?1.:.35;
            vec3 cc=al*(warm*topF*1.7*li+vec3(.014));
            cc*=1.-.35*smoothstep(.85,1.,sf);
            cc+=warm*.12*li*smoothstep(.04,.0,abs(sf-.73));
            c=cc;
          } else {
            // 踏み板の下の影
            c*=1.-.5*smoothstep(.72,.45,sf)*step(.0,si)*smoothstep(.0,.3,sf);
          }
        }
      }
    }
  }
  // ---- 机と、その上の物 ----
  {
    float DY=-.17; float ta=T0-.3, tb=T0+.3; float ro=RR-.02, ri=RR-.34;
    float sxa=FF*tan(ta), sxb=FF*tan(tb);
    if(p.x>sxa&&p.x<sxb){
      float ctl=cos(th);
      float yo=FF*DY/(ro*ctl), yi=FF*DY/(ri*ctl), yf=FF*(DY-.035)/(ri*ctl);
      vec3 cc=vec3(-1.);
      if(p.y<yo&&p.y>yi){
        float rr=FF*DY/(p.y*ctl);
        vec3 P=vec3(rr*sin(th),DY,rr*ctl);
        vec3 al=woodC(vec2(th*6.,rr*1.5),11.)*1.1;
        vec3 ld=Lp-P; float dd=length(ld);
        cc=al*(warm*max(ld.y/dd,0.)*2.4/(1.+dd*dd*3.)+vec3(.02));
        // 月あかり
        float fw=dot(P,wA), fu=dot(P,uA); float fr; float wm=winShape(fu,DY+(RR-fw)*kM,wu,fr);
        cc+=al*cool*wm*.55;
        // 艶
        cc+=warm*.12*pow(max(0.,1.-length(vec2(th*RR-Lp.x*1.1,rr-Lp.z-.25))*2.5),6.);
        // 航海日誌（開いた本）
        float bu=(th-(T0-.13))*RR, bv=rr-(RR-.17);
        if(abs(bu)<.14&&abs(bv)<.09){
          float pg=smoothstep(.0,.004,abs(bu)-.002);
          vec3 pc=vec3(.86,.8,.66)*(.92+.08*fbm(vec2(bu*90.,bv*90.)));
          pc*=1.-.35*smoothstep(.03,.0,abs(bu))*(1.-pg*.3);    // のどの影
          float ln=smoothstep(.25,.0,abs(fract(bv*95.)-.5))*step(abs(bv),.075)*step(.014,abs(bu))*step(abs(bu),.125);
          float ink=ln*smoothstep(.45,.6,vn(vec2(bu*160.,floor(bv*95.)*3.)))*.5;
          pc*=1.-ink;
          float edge=smoothstep(.004,.0,min(.14-abs(bu),.09-abs(bv)));
          pc=mix(pc,vec3(.3,.12,.08),edge);
          vec3 ldb=Lp-P; float ddb=length(ldb);
          cc=pc*(warm*max(ldb.y/ddb,0.)*2.4/(1.+ddb*ddb*3.)+vec3(.03)+cool*wm*.4);
          cc+=vec3(1.,.8,.5)*uQ.z*.35*(1.-ink)*smoothstep(.14,.0,abs(bu))*smoothstep(.09,.0,abs(bv));
        }
        // 机の上の影（マグカップ）
        float mu=(th-(T0+.15))*RR, mv=rr-(RR-.2);
        cc*=1.-.45*smoothstep(.05,.0,length(vec2(mu+(Lp.x>0.?-.02:.02),mv+.02)));
      }
      if(p.y<=yi&&p.y>yf){
        vec3 al=woodC(vec2(th*8.,p.y*40.),13.)*.8;
        vec3 Pf=vec3(ri*sin(th),DY,ri*ctl); vec3 ld=Lp-Pf; float dd=length(ld);
        cc=al*(warm*max(-dot(vec3(sin(th),0.,ctl),ld/dd),.0)*1.6/(1.+dd*dd*3.)+vec3(.015));
        cc*=.8+.3*smoothstep(yf,yi,p.y);
      }
      if(p.y<=yf){
        // 机の下の暗がりと、脚
        float leg=step(abs(th-ta-.03),.018)+step(abs(th-tb+.03),.018);
        float yflo=FF*FLY/(ri*ctl);
        if(p.y>yflo){ cc=mix(c*.35,woodC(vec2(th*30.,p.y*20.),17.)*(warm*.25+vec3(.01)),clamp(leg,0.,1.)); }
      }
      if(cc.x>=0.) c=cc;
    }
    // マグカップ
    {
      float tm=T0+.15; float rm=RR-.2; float cm=cos(tm);
      float mx=FF*tan(tm), my=FF*DY/(rm*cm), mh=FF*.07/(rm*cm), mwid=FF*.032/rm;
      vec2 mq=p-vec2(mx,my);
      if(abs(mq.x)<mwid&&mq.y>-mh*.02&&mq.y<mh){
        float nx=mq.x/mwid; float nz=sqrt(max(1.-nx*nx,0.));
        vec3 Pm=vec3(rm*sin(tm),DY+.03,rm*cm); vec3 ld=normalize(Lp-Pm);
        vec3 Nm=normalize(vec3(nx*cos(tm)-nz*sin(tm)*0.,0.,-nz))+vec3(nx,0.,0.)*.0;
        float dif=max(dot(vec3(nx,0.,-nz),ld),0.);
        vec3 al=vec3(.78,.74,.68);
        float stripe=step(abs(mq.y-mh*.7),mh*.06); al=mix(al,vec3(.2,.3,.5),stripe);
        vec3 mc=al*(warm*dif*1.6+vec3(.03)+cool*.1*max(-nx,0.));
        mc+=vec3(1.,.85,.6)*pow(max(0.,1.-abs(nx+.35)*6.),4.)*.25*lampI;
        c=mc;
      }
      // 取っ手
      vec2 hq=mq-vec2(mwid*1.05,mh*.5); float hr=length(hq*vec2(1.2,1.));
      if(abs(hr-mh*.26)<mh*.06&&hq.x>0.) c=vec3(.7,.66,.6)*(warm*.6+vec3(.03));
      // 口の暗い楕円
      vec2 tq=mq-vec2(0.,mh); if(length(tq*vec2(1.,3.))<mwid) c=mix(vec3(.12,.06,.03),vec3(.3,.18,.1),smoothstep(.0,mwid,length(tq*vec2(1.,3.))))*(warm*.7+.05);
    }
  }
  // ---- 壁の気圧計（真鍮）と棚の本（横長の画面だけ） ----
  if(asp>1.){
    float tb=-.3; float Yb=.2; float cb=cos(tb);
    vec2 bc=vec2(FF*tan(tb),FF*Yb/(RR*cb)); vec2 bq=p-bc; float br=length(bq*vec2(1.,1.));
    float R0=.055*FF/(RR*cb);
    if(br<R0){
      vec3 P=vec3(RR*sin(tb),Yb,RR*cb); vec3 ld=Lp-P; float dd=length(ld);
      float li=1./(1.+dd*dd*2.6);
      vec3 cc;
      if(br>R0*.8){ float a=atan(bq.y,bq.x); cc=vec3(.6,.42,.18)*(.5+.6*max(0.,cos(a-atan(Lp.y-Yb,Lp.x-P.x))))*(warm*li*1.6+vec3(.04)); }
      else {
        cc=vec3(.85,.8,.68)*(warm*li*1.4+vec3(.05));
        float a=atan(bq.y,bq.x); float tick=step(.86,fract(a*12./6.2832+.5))*smoothstep(R0*.62,R0*.7,br);
        cc*=1.-.6*tick;
        float hand=smoothstep(.0025,.0,abs(dot(bq,vec2(-sin(.6),cos(.6)))))*step(0.,dot(bq,vec2(cos(.6),sin(.6))))*step(br,R0*.6);
        cc=mix(cc,vec3(.08),hand);
        cc+=vec3(1.)*.06*smoothstep(R0*.8,.0,length(bq-vec2(-R0*.3,R0*.3)))*lampI;
      }
      c=cc;
    }
    // 右の壁の棚
    float sa=T0+.42;
    if(th>sa){
      for(int s=0;s<2;s++){
        float Ys=.0+float(s)*.19;
        float ct2=cos(th);
        float ys=FF*Ys/(RR*ct2);
        float k=(th-sa)*RR*34.; float bid=floor(k);
        float bh=.1+.05*hs1(bid+float(s)*7.); float bw=.6+.35*hs1(bid+3.);
        float yt=FF*(Ys+bh)/((RR-.03)*ct2);
        if(p.y>ys&&p.y<yt&&fract(k)<bw&&hs1(bid+11.+float(s))>.12){
          vec3 bc2=mix(vec3(.35,.08,.06),vec3(.1,.2,.28),hs1(bid+float(s)*5.));
          bc2=mix(bc2,vec3(.4,.32,.16),step(.7,hs1(bid+2.)));
          float band=step(abs((p.y-ys)/(yt-ys)-.82),.03)+step(abs((p.y-ys)/(yt-ys)-.2),.025);
          bc2=mix(bc2,vec3(.7,.55,.25),band*.6);
          float sh=.6+.4*sin(fract(k)/bw*3.1416);
          vec3 P=vec3(RR*sin(th),Ys+.05,RR*ct2); vec3 ld=Lp-P; float dd=length(ld);
          c=bc2*sh*(warm*1.6/(1.+dd*dd*2.6)*max(dot(vec3(-sin(th),0.,-ct2),ld/dd),0.)+vec3(.02));
        }
        float yb=FF*(Ys-.015)/(RR*ct2), yb2=FF*Ys/((RR-.2)*ct2);
        if(p.y>min(yb,yb2)&&p.y<ys+.004){ c=woodC(vec2(th*5.,p.y*50.),21.)*(warm*.45+vec3(.02)); }
      }
    }
  }
  // ---- ランプ：鎖、真鍮の笠、ガラスの火屋、炎 ----
  vec2 lp2=vec2(FF*Lp.x/Lp.z,FF*Lp.y/Lp.z); float sc=FF/Lp.z;
  vec2 hk=vec2(FF*hook.x/hook.z,FF*hook.y/hook.z);
  float ch=seg(p,hk,lp2+vec2(0.,.06*sc));
  float link=.6+.4*step(.5,fract(length(p-hk)*180.));
  c=mix(c,vec3(.25,.18,.1)*(warm*.5+vec3(.05))*link,smoothstep(.0028,.001,ch));
  vec2 lq=p-lp2; lq=mat2(cos(-sw),-sin(-sw),sin(-sw),cos(-sw))*lq; lq/=sc;
  // 笠
  float cap=step(abs(lq.y-.055),.012)*step(abs(lq.x),.05-(lq.y-.043)*1.6);
  float tray=step(abs(lq.y+.05),.008)*step(abs(lq.x),.045);
  float glassB=step(abs(lq.y),.043)*step(abs(lq.x),.027+.01*cos(lq.y*30.));
  float flame=smoothstep(1.,.6,length(vec2(lq.x/.008,(lq.y+.008)/.022)));
  vec3 brass=vec3(.7,.5,.22);
  if(glassB>.5){
    vec3 gcol=vec3(1.,.82,.52)*(.06+.84*lampI)+vec3(1.)*.2*smoothstep(.006,.0,abs(lq.x+.015))*lampI;
    gcol+=vec3(1.,.95,.8)*flame*(.35+1.65*lampI);
    c=mix(c,gcol,.85);
  }
  if(cap+tray>.5){ float hx=lq.x/.05; c=brass*(.25+.6*smoothstep(.5,-.6,hx))*(.3+.9*lampI)+vec3(1.,.9,.7)*.25*smoothstep(.1,.0,abs(hx+.4))*lampI; }
  // あかりのにじみ（ゆっくり）
  float ldp=length(p-lp2);
  c+=vec3(1.,.7,.38)*lampI*fl*(.22*exp(-ldp*18.)+.08*exp(-ldp*5.));
  // 窓からの青い霞と、部屋のほこり
  c+=cool*.05*exp(-length(p-vec2(FF*tan(T0),.0))*3.);
  // 航海日誌のあかり
  c+=vec3(1.,.75,.45)*uQ.z*.08*exp(-length(p-vec2(FF*tan(T0-.13),FF*-.17/((RR-.17)*cos(T0-.13))))*7.);
  // 映画のような色：暗部を少し青く、光を琥珀に
  c=mix(c,c*vec3(.9,.95,1.12),smoothstep(.15,.0,dot(c,vec3(.33))));
  return c;
}
vec3 scene(vec2 p){
  float t=uT, asp=uR.x/uR.y;
  float rk=uQ.x;
  vec3 c=vec3(0.);
  if(rk<.999) c=outside(p,t,asp);
  if(rk>.001){ vec3 r=room(p,t,asp); c=mix(c,r,rk); }
  return c;
}
`;
  // ---------- S-04 名前のない庭 ----------  土と苔だけの背景（植物と蝶は 2D）
  const SC_GARDEN = `
// 森の中の苔の庭を、地面すれすれから覗いた絵。手前はくっきり、奥はやわらかくぼける。
// 奥には木の幹と金色の光のボケ、右上から斜めの光の筋。小川が斜めに流れて、きらめきがゆっくり動く。植物と蝶は 2D。
// uQ：x 天気雨（0〜1：地面が濡れて光る）、y 虹（0〜1）、z,w 予備
uniform vec4 uQ;
float qq(float x){ return x*x; } // --- pow(負の数,2.) を避ける
float hs1(float n){return fract(sin(n*12.9898)*43758.5453);}
vec2 vor(vec2 g){ // 最も近い点までの距離と、その点の番号
  vec2 i=floor(g), f=fract(g); float md=9., id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); vec2 r=o+vec2(h1(i+o),h1(i+o+7.))*.8+.1-f; float d=dot(r,r); if(d<md){md=d; id=h1(i+o+3.);} }
  return vec2(sqrt(md),id);
}
float streamX(float gz){ return .6*sin(gz*.5+1.2)+.3*sin(gz*1.1)+.3; }
vec3 farForest(vec2 p,float t){
  // ぼけた森：幹、葉の明るい隙間、丸い光のボケ
  vec3 c=mix(vec3(.3,.34,.16),vec3(.9,.82,.55),smoothstep(.15,.6,p.y));
  c=mix(c,vec3(1.,.93,.7),smoothstep(.35,.7,p.y)*smoothstep(.45,.75,fbm(vec2(p.x*1.3,p.y*1.6)+t*.004))*.75);
  for(int k=0;k<6;k++){
    float fk=float(k); float tx=(hs1(fk*3.1)-.5)*2.2; float tw=.03+.05*hs1(fk+9.); float bl=.02+.04*hs1(fk+2.);
    float d=abs(p.x-tx-.05*sin(p.y*2.+fk))-tw;
    float tr=smoothstep(bl,-bl,d)*smoothstep(.08,.3,p.y+.1*hs1(fk));
    vec3 tc=mix(vec3(.1,.09,.06),vec3(.22,.2,.13),.5+.5*smoothstep(tw,-tw,p.x-tx+.02));
    c=mix(c,tc,tr*(.55+.3*hs1(fk+5.)));
  }
  for(int k=0;k<3;k++){ float fk=float(k); vec2 bq=p*(4.+fk*3.)+vec2(fk*7.,t*.008); vec2 bi=floor(bq); vec2 bf=fract(bq)-.5; float bh=h1(bi+fk*11.);
    vec2 bo=(vec2(h1(bi+2.),h1(bi+3.))-.5)*.5; float bd=length(bf-bo);
    float b=smoothstep(.22,.19,bd)*(.85+.15*smoothstep(.12,.2,bd))*step(.78,bh)*(.65+.35*sin(t*.15+bh*30.));
    c+=vec3(1.,.93,.68)*b*.16*(1.-fk*.25)*smoothstep(.1,.35,p.y); }
  return c;
}
vec3 scene(vec2 p){
  float t=uT, asp=uR.x/uR.y;
  float wet=uQ.x;
  float H0=.62;
  float gz=1./max(H0-p.y,.06);
  vec2 g=vec2(p.x*gz,gz*1.4);
  float blurK=smoothstep(-.05,.4,p.y);
  // 木漏れ日：ゆっくり動く葉の影
  vec2 lp=g*.8+vec2(t*.008,t*.005);
  float leaf=fbm(lp*2.+.5*fbm(lp*1.2+t*.015));
  float dap=smoothstep(.53-.04*blurK,.6+.04*blurK,leaf);
  float sun=.6+.9*dap;
  // ---- 苔：ふくらんだ小さな塊が集まる ----
  vec2 v=vor(g*2.2);
  float dome=1.-smoothstep(.0,.62,v.x);
  vec2 v2=vor(g*6.5+3.); float dome2=1.-smoothstep(.0,.6,v2.x);
  float fib=fbm(g*30.)*(1.-blurK)+fbm(g*90.)*.5*(1.-blurK)*(1.-blurK);
  float mt=fbm(g*.9+9.);
  vec3 moss=mix(vec3(.07,.15,.04),vec3(.28,.45,.1),dome*.7+.3*dome2);
  moss=mix(moss,vec3(.34,.46,.12),smoothstep(.6,.85,fbm(g*3.+3.))*.35);
  moss=mix(moss,vec3(.15,.2,.06),smoothstep(.55,.8,fbm(g*1.7+20.))*.5);
  moss*=.75+.45*fib;
  moss+=vec3(.35,.45,.12)*pow(max(fib-.55,0.)*2.2,2.)*dome2;   // 苔の先が光る
  // 光は右上から：塊の右上が明るく、左下に影
  float shade=.45+.55*dome+.25*dome2;
  moss*=shade;
  // 土と小石
  vec3 soil=mix(vec3(.13,.09,.06),vec3(.28,.2,.13),fbm(g*4.))*(.8+.35*fbm(g*24.)*(1.-blurK));
  vec2 pv=vor(g*12.); float peb=smoothstep(.32,.2,pv.x)*step(.5,pv.y)*(1.-blurK);
  soil=mix(soil,vec3(.4,.36,.3)*(.7+.5*pv.y),peb*.7);
  float mm=smoothstep(.25,.45,mt+.08*fib);
  vec3 c=mix(soil,moss,mm);
  // 石：苔の帽子をかぶった丸い石
  vec2 sg=g*1.6+5.; vec2 si=floor(sg); vec2 sf=fract(sg)-.5; float sh=h1(si+4.);
  vec2 so=(vec2(h1(si+1.),h1(si+2.))-.5)*.4; float sr=.1+.1*h1(si+3.);
  vec2 sq=(sf-so)*vec2(1.,1.1)-vec2(0.,sr*.25); float sd=length(sq);
  float rock=smoothstep(sr,sr-.015-.08*blurK,sd)*step(.8,sh);
  if(rock>0.){
    float hgt=sqrt(max(1.-sd*sd/(sr*sr),0.));
    vec3 Nr=normalize(vec3(sq.x/sr,sq.y/sr,hgt+.15));
    float lam=max(dot(Nr,normalize(vec3(.55,.6,.55))),0.);
    vec3 rc=mix(vec3(.42,.4,.36),vec3(.7,.66,.58),fbm(g*8.+si))*(.18+1.05*lam);
    rc+=vec3(1.,.95,.85)*pow(max(dot(reflect(-normalize(vec3(.55,.6,.55)),Nr),vec3(0.,0.,1.)),0.),12.)*.12;
    rc*=.85+.3*fbm(g*40.)*(1.-blurK);
    float cap=smoothstep(.05,.45,sq.y/sr+(fbm(g*6.+si)-.5)*.7)*.9;
    rc=mix(rc,moss*1.1,cap*.85);
    rc+=vec3(1.,.95,.8)*pow(hgt,6.)*wet*.25*(1.-blurK);
    c=mix(c,rc,rock);
  }
  c*=1.-.55*smoothstep(sr+.05,sr*.7,length((sf-so-vec2(-.05,-.02))*vec2(1.,1.4)))*step(.8,sh)*(1.-rock);  // 石の影
  // 落ち葉：葉脈と、日に透ける色
  vec2 lg=g*3.2; vec2 li=floor(lg); vec2 lf=fract(lg)-.5; float lh=h1(li+51.);
  float la=lh*6.28; vec2 lr=mat2(cos(la),-sin(la),sin(la),cos(la))*(lf-(vec2(h1(li+2.),h1(li+9.))-.5)*.4);
  float lshape=length(vec2(lr.x,lr.y*(2.1+1.2*lr.x*lr.x*20.)))-.16;
  float lfm=smoothstep(.015,-.01,lshape)*step(.88,lh)*(1.-blurK*.5);
  vec3 lc=mix(vec3(.5,.25,.08),vec3(.78,.55,.2),h1(li+4.));
  lc=mix(lc,vec3(.45,.38,.15),step(.6,h1(li+7.))*.6);
  lc*=1.-.35*smoothstep(.008,.0,abs(lr.y))*(1.-blurK)-.15*smoothstep(.006,.0,abs(fract(lr.x*18.+abs(lr.y)*14.)-.5)*.06)*(1.-blurK);
  lc*=.8+.4*dap;
  c=mix(c,lc,lfm*.92);
  c*=1.-.25*smoothstep(.04,-.02,lshape+.03)*step(.88,lh)*(1.-lfm);
  // 苔の中の小さな白い花
  vec2 fg=g*11.; vec2 fi=floor(fg); vec2 ff=fract(fg)-.5; float fh=h1(fi+31.);
  vec2 fo=ff-(vec2(h1(fi+5.),h1(fi+8.))-.5)*.6; float fa=atan(fo.y,fo.x);
  float pet=length(fo)-.11*(.65+.35*abs(cos(fa*2.5)));
  float fl=smoothstep(.02,-.01,pet)*step(.965,fh)*mm*(1.-blurK);
  vec3 fcol=mix(vec3(.98,.96,.9),vec3(1.,.85,.4),smoothstep(.04,.0,length(fo)));
  c=mix(c,fcol,fl*.9);
  // ---- 小川 ----
  float sx=streamX(gz); float sw=.13+.04*sin(gz*.7+1.);
  float sdist=abs(g.x-sx)-sw;
  float bank=smoothstep(.12,.0,sdist);
  c*=1.-.35*bank*(1.-smoothstep(.0,-.05,sdist));             // 岸の湿った暗がり
  float water=smoothstep(.02,-.03,sdist)*step(.6,gz);
  if(water>0.){
    float fz=gz*1.4;
    vec2 wq=vec2(g.x*2.5,fz*1.6-t*.5);
    float rip=fbm(wq*vec2(1.,2.5))+.5*fbm(wq*vec2(3.,6.)+t*.15);
    // 映り込み：空と木々が、縦に長くのびて揺れる
    vec2 rp=vec2(p.x+(rip-.75)*.04,H0+.04+(H0-p.y)*.35);
    vec3 refl=farForest(rp,t)*.6;
    refl*=.25+1.1*smoothstep(.4,.8,fbm(vec2(g.x*6.+rip*1.5,fz*.6-t*.2)));
    vec3 deep=mix(vec3(.03,.045,.025),vec3(.12,.1,.05),fbm(g*3.));
    vec2 bv=vor(g*5.); deep=mix(deep,vec3(.22,.2,.14),smoothstep(.45,.1,bv.x)*.6*(1.-blurK));  // 底の小石が透ける
    float fres=.25+.6*smoothstep(-.45,.25,p.y);
    vec3 wc=mix(deep*(.7+.8*dap),refl,fres*(.75+.25*rip));
    float gl=pow(smoothstep(.6,1.,fbm(wq*vec2(4.,7.)+vec2(0.,t*.25))),4.);
    wc+=vec3(1.,.95,.8)*gl*(.5+1.5*dap)*1.2;
    wc*=1.-.45*smoothstep(-.06,.01,sdist);
    c=mix(c,wc,water);
    float foam=smoothstep(.025,.0,abs(sdist+.012))*smoothstep(.45,.75,fbm(vec2(g.x*10.,fz*8.-t*1.)));
    c=mix(c,vec3(.85,.86,.78)*(.6+.5*dap),foam*.4);
  }
  // 岸の濡れた小石
  if(abs(sdist)<.09&&gz>.6){ vec2 kv=vor(g*vec2(9.,9.)+11.); float kp=smoothstep(.38,.22,kv.x)*smoothstep(.09,.02,abs(sdist))*step(.35,kv.y);
    vec3 kc=mix(vec3(.25,.23,.2),vec3(.5,.47,.4),kv.y)*(.6+.6*smoothstep(.38,.0,kv.x));
    kc+=vec3(1.,.95,.85)*pow(smoothstep(.3,.0,kv.x),4.)*.25;
    c=mix(c,kc,kp*(1.-blurK*.6)); }
  // 光
  c*=sun*vec3(1.08,1.,.86);
  c+=vec3(1.,.82,.45)*dap*.05;
  // 天気雨：濡れて、苔の先と葉がきらきらする
  if(wet>0.){
    c*=1.-.18*wet;
    float sp=pow(fbm(g*70.+floor(t*1.5)*.0),10.)*(1.-blurK);
    c+=vec3(1.,.96,.85)*sp*wet*4.*(.4+.6*dap);
  }
  c*=1.25;
  // ---- 奥：ぼけた森 ----
  float far=smoothstep(.1,.42,p.y);
  c=mix(c,farForest(p,t),far);
  // 光の筋（右上から斜めに、ゆっくり揺れる）
  vec2 rp2=vec2(p.x*.8+p.y*.6,p.y);
  float rays=smoothstep(.5,.9,fbm(vec2(rp2.x*3.+.2*sin(t*.03),t*.015)))*smoothstep(-.5,.55,p.y);
  rays*=1.-.4*wet;
  c+=vec3(1.,.88,.58)*rays*.16;
  // 虹：天気雨のあと、うすく
  if(uQ.y>0.){
    float rr=length(p-vec2(-.1,-.62)); float band=clamp((rr-1.)/.12,0.,1.);
    vec3 rb=clamp(vec3(abs(band*6.-1.)<1.5?1.-abs(band*6.-1.)/1.5:0.,1.-abs(band*6.-2.7)/1.6,1.-abs(band*6.-4.6)/1.5),0.,1.);
    rb=vec3(rb.x,rb.y,rb.z)*vec3(1.,.9,1.)+vec3(rb.y*.6,0.,0.);
    float ra=smoothstep(.0,.15,band)*smoothstep(1.,.75,band)*smoothstep(.18,.45,p.y)*uQ.y;
    c+=rb*ra*.13;
  }
  // ただよう花粉
  for(int k=0;k<3;k++){ float fk=float(k); vec2 q=p*(6.+fk*5.)+vec2(t*.025*(1.+fk),-t*.018+sin(t*.1+fk)*.3); vec2 id=floor(q); vec2 f=fract(q)-.5; float h=h1(id+fk*5.);
    vec2 o=vec2(sin(t*.27+h*40.),cos(t*.22+h*30.))*.3; float d=length(f-o);
    c+=vec3(1.,.95,.75)*step(.9,h)*smoothstep(.06+fk*.025,.0,d)*(.12+.7*rays+.2*dap)*.55; }
  // 映画の色：影は少し青緑、光は琥珀
  float lum=dot(c,vec3(.3,.55,.15));
  c=mix(c*vec3(.86,1.,1.06),c*vec3(1.06,1.,.88),smoothstep(.15,.7,lum));
  c=mix(vec3(lum),c,1.08);
  c*=.8+.2*smoothstep(-.62,-.3,p.y);
  return c;
}
`;
  // ---------- S-05 世界が眠っている間に ----------  uX：夜明け（0〜1）。uP：見ている窓の小さな光の輪
  const SC_SLEEP = `
// 家々の壁、瓦、煙突の煙、窓枠とカーテンまで描きこんだ。
// 丘の上から見下ろす、眠りかけの港町。三日月と天の川、月に縁どられた雲、
// 湾には月の道と遠くの港の灯。手前に向かって屋根が段々に重なり、窓の明かりがひとつずつ、ゆっくり消えていく。
float qq(float x){ return x*x; } // --- pow(負の数,2.) を避ける
float rowRoof(float x,float fl){ // 屋根の輪郭（切妻・平屋根・煙突）
  float sc=30.-fl*6.; float xx=x*sc; float i=floor(xx); float f=fract(xx); float h=h1(vec2(i,fl+3.));
  float base=-.1-fl*.085-.04*h;
  float gable=step(.45,h1(vec2(i,fl+9.)))*(.5-abs(f-.5))*(.05+fl*.025);
  float chim=step(.82,h1(vec2(i,fl+13.)))*step(abs(f-.7),.05)*.03;
  return base+gable+chim;
}
vec3 scene(vec2 p){
  float t=uT, dawn=uX, asp=uR.x/uR.y;
  float night=1.-dawn;
  // 空
  vec3 c=mix(vec3(.08,.12,.26),vec3(.01,.015,.05),smoothstep(-.05,.5,p.y));
  c+=vec3(.2,.2,.32)*exp(-max(p.y,0.)*6.)*.45;
  c+=vec3(.35,.22,.12)*exp(-max(p.y,0.)*14.)*.18*(1.-dawn);
  vec3 dc=mix(vec3(1.,.66,.48),mix(vec3(.85,.62,.65),vec3(.38,.5,.72),smoothstep(.05,.42,p.y)),smoothstep(-.02,.2,p.y));
  c=mix(c,dc,dawn*.9);
  // 天の川
  vec2 mw=vec2(p.x*.8+p.y*.6,p.y*.9-p.x*.4);
  float band=exp(-qq((mw.y-.18)*5.))*(.55+.45*fbm(mw*vec2(3.,9.)));
  float dust=smoothstep(.45,.8,fbm(mw*vec2(4.,14.)+3.));
  c+=vec3(.35,.38,.52)*band*.22*night*(1.-dust*.6);
  c+=vec3(.9,.92,1.)*(starL(p,44.,.86,t)*.6+starL(p*1.6+2.,70.,.8,t)*band*.6)*night*smoothstep(.0,.12,p.y);
  // 三日月
  vec2 mp=vec2(asp*.28,.33); float md=length(p-mp); float md2=length(p-mp-vec2(.012,.008));
  float cres=smoothstep(.028,.025,md)*smoothstep(.024,.027,md2);
  c+=vec3(1.,.95,.82)*cres*night*1.2+vec3(.5,.55,.7)*.08*exp(-md*9.)*night;
  // 雲（月に照らされた縁）
  float cd=fbm(vec2(p.x*1.2+t*.005,p.y*3.5)+.5*fbm(p*2.+t*.003));
  float cl=smoothstep(.5,.78,cd)*smoothstep(.04,.2,p.y);
  vec3 cc=mix(vec3(.06,.07,.13),vec3(.2,.22,.3),smoothstep(.55,.9,cd))+vec3(.5,.55,.7)*smoothstep(.5,.6,cd)*(1.-smoothstep(.6,.75,cd))*.3*exp(-md*2.);
  cc=mix(cc,vec3(1.,.75,.65),dawn*.6);
  c=mix(c,cc,cl*.8);
  // 遠い山（霧で重なる）
  for(int L=0;L<2;L++){ float fl=float(L); float mt=.035+.1*fbm(vec2(p.x*(1.2+fl*.8)+fl*5.,2.+fl))-fl*.035;
    float m=smoothstep(.002,-.002,p.y-mt);
    vec3 mc=mix(vec3(.04,.055,.1)+vec3(.02,.03,.05)*(1.-fl),vec3(.32,.33,.42)-fl*.05,dawn);
    mc=mix(mc,c,.25-fl*.15);
    c=mix(c,mc,m*step(0.,p.y+.0)); }
  // 湾：月の道と港の灯
  if(p.y<.0&&p.y>-.0725){
    float dy=-p.y; float z=.04/max(dy,.001);
    vec3 sea=mix(vec3(.02,.035,.07),vec3(.5,.44,.5),dawn);
    float w=fbm(vec2(p.x*z*6.,z*2.)+vec2(t*.05,t*.15));
    sea+=vec3(.25,.28,.4)*exp(-dy*40.)*.25;
    float path=exp(-qq((p.x-mp.x)*7.))*smoothstep(.55,.85,w+.1*sin(z*3.-t));
    sea+=vec3(.9,.88,.75)*path*.5*night+vec3(1.,.7,.5)*path*.3*dawn;
    for(int k=0;k<6;k++){ float fk=float(k); float hx=(h1(vec2(fk,2.))-.5)*asp*.9; float hy=-.004-.004*h1(vec2(fk,5.));
      vec2 hd=p-vec2(hx,hy); c=c; sea+=vec3(1.,.75,.4)*.000004/(dot(hd,hd)+.000003)*night;
      sea+=vec3(1.,.65,.35)*exp(-qq((p.x-hx)*300.))*exp(-(hy-p.y)*60.)*step(p.y,hy)*.35*night*smoothstep(.4,.8,w); }
    c=sea;
    // 遠くを静かに通る電車（湾にかかる橋の上）
    float ty=-.035;
    float bridge=step(abs(p.y-ty+.004),.0018); c=mix(c,vec3(.02,.025,.04)+vec3(.3,.3,.35)*dawn,bridge*.9);
    float tx=mod(t*.05,3.)-1.5; float tr=step(abs(p.y-ty),.0035)*step(abs(p.x-tx*asp),.12);
    c+=vec3(1.,.92,.7)*tr*.6*step(.5,fract(p.x*90.))*night;
    c+=vec3(1.,.85,.6)*exp(-pow(abs((p.x-tx*asp)/.14),8.))*exp(-qq((p.y-ty+.012)*120.))*.12*night;
  }
  // 港の石の防波堤（猫が歩く所）。上の面だけ月に照らされる
  if(p.y<-.072){
    float sd=-.072-p.y;
    vec2 bq=vec2(p.x*90.,p.y*260.); float row=floor(bq.y); bq.x+=h1(vec2(row,3.))*.7; vec2 bf=fract(bq);
    float mort=smoothstep(.06,.0,min(min(bf.x,1.-bf.x),min(bf.y,1.-bf.y))*1.6);
    vec3 st=mix(vec3(.04,.045,.06),vec3(.09,.09,.11),h1(floor(bq)))*(1.-.5*mort);
    st=mix(st,vec3(.38,.34,.36)*(.7+.3*h1(floor(bq))),dawn*.8);
    st+=vec3(.45,.5,.7)*exp(-sd*900.)*.5*night+vec3(1.,.75,.55)*exp(-sd*700.)*.4*dawn;
    c=st;
  }
  // 町：家の列が手前に向かって重なる
  vec3 fogC=mix(vec3(.07,.09,.15),vec3(.62,.58,.62),dawn);
  for(int L=0;L<4;L++){ float fl=float(L);
    float sc=30.-fl*6.; float xx=p.x*sc+fl*.37; float i=floor(xx); float f=fract(xx);
    float hA=h1(vec2(i,fl+3.)), hT=h1(vec2(i,fl+9.)), hC=h1(vec2(i,fl+13.)), hW=h1(vec2(i,fl+21.));
    float yE=-.1-fl*.085-.04*hA;                 // 軒の高さ
    float gH=(.045+fl*.022)*(.8+.4*hW);          // 屋根の高さ
    bool gable=hT>.45;
    float rf=gable? yE+gH*(1.-abs(f-.5)*2.) : yE+gH*.55*smoothstep(.0,.12,f)*smoothstep(1.,.88,f);
    float chx=.25+.5*hC; float chim=step(.72,hC)*step(abs(f-chx),.06)*step(p.y,yE+gH*.95+.012*(1.+fl))*step(rf-.003,p.y);
    // 列のうしろの木立（列と列のあいだ）
    float tr=yE+gH*.6+.02*(1.+fl)*(fbm(vec2(p.x*(18.-fl*3.),fl*7.))-.2);
    if(p.y<tr&&p.y>=max(rf,yE-.01)&&chim<.5&&h1(vec2(floor(p.x*4.+fl),fl+31.))>.45){
      float lf=fbm(vec2(p.x*(70.-fl*12.),p.y*(70.-fl*12.))+fl);
      vec3 tc=mix(vec3(.02,.035,.04),vec3(.06,.09,.1),lf)+vec3(.12,.15,.22)*smoothstep(.006,.0,tr-p.y)*.6*night;
      tc=mix(tc,vec3(.25,.3,.25)*(.6+.4*lf),dawn*.8);
      c=mix(c,tc,smoothstep(.0,.003,tr-p.y));
    }
    if(p.y<rf||chim>.5){
      float rd=rf-p.y;
      // 壁の色：しっくい、黄土、青灰、れんが
      vec3 wc=hW<.3?vec3(.78,.72,.6):hW<.55?vec3(.72,.58,.38):hW<.8?vec3(.5,.56,.62):vec3(.58,.32,.24);
      wc*=.85+.3*fbm(vec2(p.x*400.,p.y*400.))*(.3+.2*fl);
      float edge=min(f,1.-f);
      vec3 moonL=vec3(.16,.18,.29)*(.75+.5*smoothstep(.3,.9,f))*night;     // 月は右上から
      vec3 dawnL=vec3(1.,.82,.7)*dawn*.75;
      vec3 col=wc*(moonL+dawnL+vec3(.012,.014,.022));
      col*=.55+.45*smoothstep(.0,.06,edge);                                   // 家と家のあいだの影
      // 屋根
      float inRoof=gable?0.:step(yE,p.y);
      if(!gable&&inRoof>.5){
        float ty=(p.y-yE)/(gH*.55); float tile=fract(ty*(5.+fl*2.)); float tx=fract(f*(9.+fl*3.)+step(.5,fract(ty*(2.5+fl)))*.5);
        vec3 rcol=hC<.5?vec3(.42,.17,.11):vec3(.2,.22,.27);
        rcol*=.7+.3*smoothstep(.0,.25,tile)-.15*smoothstep(.06,.0,min(tx,1.-tx));
        col=rcol*(vec3(.16,.18,.28)*(.6+.8*ty)*night+dawnL*.9+vec3(.01));
        col+=vec3(.35,.4,.6)*exp(-rd*900.)*.4*night;
      }
      if(gable){
        // 妻側：三角の壁と、月に光る破風板
        float bd=abs(rd)*(1.+fl*.3);
        float barge=smoothstep(.004,.0015,rd)*step(yE-.002,p.y);
        col=mix(col,vec3(.06,.05,.05)+vec3(.4,.45,.65)*night*.35*step(f,.5)+dawnL*.3,barge);
        col+=vec3(.35,.4,.6)*exp(-rd*1200.)*.35*night*step(f,.5);
        // 屋根裏の小窓
        float aw=step(abs(f-.5),.06)*step(abs(p.y-(yE+gH*.35)),gH*.08);
        col=mix(col,vec3(.03,.035,.05),aw);
      }
      // 煙突と、ゆっくりのぼる煙
      if(chim>.5){ vec3 cc2=vec3(.36,.2,.15)*(moonL*1.3+dawnL+vec3(.01)); cc2*=.7+.3*smoothstep(chx-.06,chx+.06,f); col=cc2; }
      // 窓
      float wsY=.018+fl*.011; float wy=(yE-p.y)/wsY; float wr=floor(wy); float wfy=fract(wy);
      float ncol=2.+floor(hW*2.); float cx=(f-.12)/.76*ncol; float wcI=floor(cx); float wfx=fract(cx);
      float inW=step(.12,f)*step(f,.88)*step(.5,wy)*step(wr,4.)*step(p.y,yE-.006);
      if(inW>.5&&!(inRoof>.5)&&chim<.5){
        vec2 wi=vec2(i*5.+wcI,wr+fl*17.); float hw=h1(wi+fl*7.);
        float on=step(.42,hw)*(.5+.5*sin(t*.03*(.5+h1(wi+2.))+hw*50.)); on=smoothstep(.25,.85,on)*(1.-dawn*.85)*(1.-.92*uM);
        for(int i2=0;i2<24;i2++){ if(i2>=uN) break; vec4 s=uP[i2]; if(s.w<.5) continue; float a=t-s.z; on*=1.-smoothstep(.06,.03,length(p-s.xy))*smoothstep(0.,4.,a); }
        float wx0=.28, wx1=.72, wy0=.22, wy1=.78;
        float win=step(wx0,wfx)*step(wfx,wx1)*step(wy0,wfy)*step(wfy,wy1);
        float frame=step(wx0-.08,wfx)*step(wfx,wx1+.08)*step(wy0-.08,wfy)*step(wfy,wy1+.12)*(1.-win);
        float sill=step(wx0-.12,wfx)*step(wfx,wx1+.12)*step(wy1+.06,wfy)*step(wfy,wy1+.16);
        col=mix(col,col*.55+vec3(.02),frame);
        col=mix(col,wc*(moonL*1.6+dawnL)+vec3(.02),sill);
        if(win>.5){
          float u=(wfx-wx0)/(wx1-wx0), v=(wfy-wy0)/(wy1-wy0);
          vec3 inC=mix(vec3(1.,.66,.32),vec3(1.,.84,.58),h1(wi+9.));
          inC*=.75+.35*(1.-v)*(1.-abs(u-.5));                     // 部屋の奥のランプ
          float curt=smoothstep(.22,.12,u)+smoothstep(.78,.88,u);  // カーテン
          inC=mix(inC,inC*vec3(.75,.45,.3),curt*.7);
          float mul=max(step(abs(u-.5),.05),step(abs(v-.45),.05));
          vec3 lit=inC*(.35+1.25*on); lit=mix(lit,lit*.25,mul);
          vec3 dark=vec3(.02,.025,.04)+vec3(.12,.14,.22)*night*.25*(1.-v)+vec3(.5,.45,.45)*dawn*.4;
          dark+=vec3(.5,.55,.8)*.08*night*smoothstep(.3,.0,abs(u-v*.6-.2));          // ガラスに映る月
          col=mix(dark,lit,on);
        }
        // 窓の光が外の壁をうっすら照らす
        vec2 wc3=vec2(wfx-.5,(wfy-.5)*1.4); col+=vec3(1.,.66,.35)*on*exp(-dot(wc3,wc3)*5.)*.05*(1.-win);
      }
      c=col;
      // 列のあいだの夜霧（奥ほど濃い）
      c=mix(c,fogC,(.3-fl*.075)*smoothstep(.0,.05,rd+.02));
      c+=vec3(.5,.32,.16)*.03*night*(1.-.85*uM)*(1.-fl*.2);
    }
    // 煙突の煙
    float sx0=(i+chx-fl*.37)/sc; vec2 sq=p-vec2(sx0,yE+gH*.95+.012*(1.+fl));
    if(step(.72,hC)>.5&&sq.y>0.&&sq.y<.12){
      float sx=sq.x-sq.y*.3-.008*sin(sq.y*40.-t*.35);
      float sm=exp(-sx*sx/(.00003+sq.y*sq.y*.12))*smoothstep(.09,.0,sq.y)*smoothstep(.2,.7,fbm(vec2(sx*90.,sq.y*30.-t*.2)));
      c+=mix(vec3(.12,.13,.18),vec3(.26,.25,.28),dawn)*sm*.3;
    }
  }
  // 町の上にうっすらかかる、灯の色の夜霧
  if(p.y<-.07) c+=vec3(.5,.32,.16)*.04*night*(1.-.85*uM)*smoothstep(-.5,-.1,p.y)*(.6+.4*fbm(vec2(p.x*2.+t*.01,p.y*4.)));
  // 街灯（坂道に点々と）：にじむ光の輪と、足もとの明るみ
  for(int k=0;k<9;k++){ float fk=float(k); vec2 lp=vec2((h1(vec2(fk,7.))-.5)*asp*.95,-.14-.3*h1(vec2(fk,8.)));
    vec2 ld=p-lp; float l=night*(1.-.9*uM);
    float pole=step(abs(ld.x),.0012)*step(ld.y,-.002)*step(-.03,ld.y);
    c=mix(c,vec3(.02,.02,.03),pole*.8);
    c+=vec3(1.,.78,.45)*(.000014/(dot(ld,ld)+.000008)+.014*exp(-length(ld)*22.))*l;
    c+=vec3(1.,.7,.4)*exp(-qq(ld.x*60.)-qq((ld.y+.03)*200.))*.08*l; }
  // 見ている窓の小さな光の輪（タップしたところ）
  for(int i=0;i<24;i++){ if(i>=uN) break; vec4 s=uP[i]; if(s.w>.5) continue; float a=t-s.z; float d=length(p-s.xy); c+=vec3(1.,.85,.6)*exp(-qq((d-.02-a*.004)*120.))*exp(-a*.4)*.4; }
  return c;
}
`;

  // ---------- P-05 ともしびの庭 ---------- uP：灯の花（x, y, 咲いた時刻）。uX：灯が増えるほど、庭の影が濃く長くなる
  const SC_LAMPS = `
// 月のない夜の庭。灯の花が地面と生け垣を下から照らし、地面すれすれの霧が灯の色に染まる。
// 生け垣の真ん中に古いアーチの入口、そこから手前へ飛び石の小道。uQ：誰かが持つ提灯（x, y, 明るさ）。顔は消した。
uniform vec4 uQ;
float leaf(vec2 q){ vec2 g=q*vec2(26.,30.); vec2 i=floor(g),f=fract(g)-.5; float h=h1(i); vec2 o=(vec2(h1(i+3.),h1(i+7.))-.5)*.5; float d=length((f-o)*vec2(1.,1.6)); return smoothstep(.42,.12,d)*(.55+.45*h); }
vec3 scene(vec2 p){
  float t=uT, asp=uR.x/uR.y;
  float hz=.06+.025*fbm(vec2(p.x*2.,1.));
  vec3 c=mix(vec3(.022,.03,.06),vec3(.003,.005,.013),smoothstep(.02,.55,p.y));
  float band=exp(-pow((p.y-.3+p.x*.22)*4.2,2.));
  c+=vec3(.09,.08,.13)*band*fbm(p*vec2(3.,6.)+2.)*1.1+vec3(.05,.04,.07)*band*pow(fbm(p*9.),3.);
  c+=vec3(.85,.9,1.)*(starL(p,40.,.86,t)*.55+starL(p+5.,90.,.78,t*1.2)*.35*(.4+band))*smoothstep(.06,.3,p.y);
  // 遠くの木々
  float tr=hz+.09+.06*fbm(vec2(p.x*4.,3.))+.05*pow(fbm(vec2(p.x*11.,7.)),2.);
  c=mix(c,vec3(.006,.009,.014),smoothstep(.004,-.004,p.y-tr));
  // 遠くの古い温室の骨組み（右奥）。ガラスの縁だけが星明かりを拾う
  { vec2 g=p-vec2(.55,hz+.05); float hw=.16, roof=.07+.05*(1.-abs(g.x)/hw);
    float inG=step(abs(g.x),hw)*step(0.,g.y)*step(g.y,roof);
    float bars=smoothstep(.0025,.0,abs(fract(g.x*38.)-.5)/38.)+smoothstep(.002,.0,abs(g.y-.035))+smoothstep(.003,.0,abs(g.y-roof+.003));
    c=mix(c,vec3(.008,.011,.016),inG*.85); c+=vec3(.05,.06,.08)*bars*inG*.5; }
  // ランプの光（地面の座標で）
  vec3 L=vec3(0.); float Lh=0.;
  for(int i=0;i<24;i++){ if(i>=uN) break; vec4 s=uP[i]; float a=smoothstep(0.,3.,t-s.z);
    float fl=.9+.06*sin(t*1.7+s.w*9.)+.04*sin(t*3.1+s.w*3.);
    vec2 b=s.xy+vec2(0.,.06+.04*fract(s.w*7.));
    vec2 d=(p-b); float r2=dot(d,d);
    L+=vec3(1.,.68,.34)*a*fl*(.0004/(r2+.0004))*.5;
    float gz=.25/max(hz-s.y,.01), pz=.25/max(hz-p.y,.002);
    vec2 gd=vec2(p.x*pz-s.x*gz,pz-gz);
    float pool=a*fl*.02/(dot(gd,gd)+.02)*exp(-dot(gd,gd)*1.5);
    Lh+=pool; L+=vec3(1.,.6,.28)*pool*.16*step(p.y,hz);
    L+=vec3(.9,.5,.22)*a*fl*exp(-length((p-b)*vec2(.7,1.6))*3.2)*.12; }
  // 誰かが持つ提灯の光（足もとに落ちる光の輪と、まわりの淡い光）
  if(uQ.z>.001){ vec2 b=uQ.xy+vec2(0.,(.072-uQ.y)*.45); float r2=dot(p-b,p-b);
    L+=vec3(1.,.55,.25)*uQ.z*(.0003/(r2+.0003))*.5;
    float gz=.25/max(hz-uQ.y,.01), pz=.25/max(hz-p.y,.002); vec2 gd=vec2(p.x*pz-uQ.x*gz,pz-gz);
    float pool=uQ.z*.03/(dot(gd,gd)+.03)*exp(-dot(gd,gd)*1.2); Lh+=pool; L+=vec3(1.,.5,.22)*pool*.2*step(p.y,hz); }
  // 生け垣（真ん中に、古いアーチの入口が暗く口をあけている）
  float top=hz+.065+.035*fbm(vec2(p.x*6.,4.))+.012*leaf(vec2(p.x,0.));
  float archW=.035, archTop=hz+.07;
  vec2 aq=p-vec2(0.,hz-.005); float arch=step(abs(aq.x),archW)*step(0.,aq.y)*step(length(vec2(aq.x,max(aq.y-.04,0.))),archW+.0)*step(aq.y,.075);
  top=max(top,mix(top,archTop+.045,smoothstep(.09,.04,abs(p.x))));
  if(p.y<top&&p.y>hz-.01&&arch<.5){
    float lf=leaf(p)+.6*leaf(p*1.9+3.)+.4*fbm(p*40.);
    vec3 hc=mix(vec3(.004,.01,.007),vec3(.03,.06,.035),lf*.6);
    hc+=vec3(.35,.24,.12)*Lh*.0+L*vec3(.5,.55,.35)*(.25+.6*lf);
    float rim=smoothstep(top-.012,top,p.y); hc+=vec3(.04,.05,.07)*rim*.4;
    c=mix(c,hc,smoothstep(top,top-.006,p.y));
  }
  // アーチの鉄の縁と、その奥の暗がり（奥にも、もうひとつ庭があるように、かすかな灯がひとつ）
  if(arch>.5){ c=vec3(.002,.003,.005)+vec3(.05,.03,.012)*exp(-length((aq-vec2(.006,.012))*vec2(1.,1.5))*60.)*(.6+.4*sin(t*.4));
    float rim=smoothstep(.004,.0,abs(length(vec2(aq.x,max(aq.y-.04,0.)))-archW));
    c+=vec3(.09,.07,.05)*rim+L*.4*rim; }
  // 芝生と、アーチから手前へのびる飛び石の小道
  if(p.y<hz){
    float z=.25/max(hz-p.y,.002);
    vec2 g=vec2(p.x*z,z);
    float gr=fbm(g*vec2(5.,5.))*.55+.45*vn(g*vec2(70.,70.))*smoothstep(4.,.8,z);
    vec3 gc=mix(vec3(.004,.009,.006),vec3(.018,.035,.02),gr);
    gc+=L*(.25+1.1*gr*gr);
    gc+=vec3(.5,.42,.25)*pow(gr,4.)*Lh*.6;
    // 飛び石：小道の中心は少し左右にうねる
    float px=g.x-.12*sin(z*.9)-.05;
    float row=floor(z*3.2); float fz=fract(z*3.2)-.5; float sx=px+(h1(vec2(row,3.))-.5)*.07;
    float st=length(vec2(sx/.085,fz/.36))+.14*(fbm(g*9.)-.5);
    float stone=smoothstep(1.,.86,st)*step(abs(px),.3);
    vec3 sc=vec3(.05,.048,.05)*(.7+.6*fbm(g*18.))+L*(.4+.25*fbm(g*30.))*(.8+.4*smoothstep(1.,.3,st));
    sc+=vec3(.6,.5,.35)*Lh*.25*smoothstep(.7,1.,1.-st);
    gc=mix(gc,sc,stone);
    gc*=1.-.5*smoothstep(1.1,.95,st)*(1.-stone);
    c=gc;
  }
  // 地面すれすれの霧
  float fz=exp(-abs(p.y-hz+.02)*16.);
  float fg=fbm(vec2(p.x*2.2+t*.015,p.y*5.-t*.01))*fz;
  c+=(vec3(.03,.035,.05)+L*.6)*fg*1.2;
  c+=L*.25;
  // 灯が増えるほど、まわりの闇と影が濃くなる
  float vg=length(p*vec2(.7,1.1));
  c*=1.-uX*(.25+.45*smoothstep(.2,.8,vg));
  return c;
}
`;
  // ---------- P-06 呼吸する絵画 ---------- uB：呼吸。uP：押したへこみ（ゆっくり戻る）。uX：ひびの脈
  const SC_PAINT = `
// 美術館の暗い壁、額の上の灯りだけが絵を照らす。絵の表面は油絵の凹凸があり、呼吸で膨らみ、押すと肌のようにへこむ。
float FW,FH;
// uQ = (絵の中の誰かが歩いてきた度合い, 内側から押す手の強さ, 歩く位相, 手のずり落ち)。顔は消した。
uniform vec4 uQ;
// --- paint: 顔のない、黒い外套の誰か（u：足もと0〜頭1）---
float figM(vec2 u,float ph,float fw){
  float y=u.y;
  float hw=mix(.12,.095,smoothstep(.76,.5,y)); hw=mix(hw,.15,smoothstep(.5,.1,y));
  float sh=smoothstep(.8,.74,y+abs(u.x)*.35);
  float body=smoothstep(fw,-fw,abs(u.x)-hw)*smoothstep(.08-fw,.08+fw,y)*sh;
  float neck=smoothstep(fw,-fw,abs(u.x)-.035)*step(.72,y)*step(y,.86);
  float head=smoothstep(fw,-fw,length((u-vec2(.008,.905))*vec2(1.,.8))-.072);
  float s=sin(ph)*.045;
  float l1=smoothstep(fw,-fw,abs(u.x+.045-s*(1.-y/.12))-.026)*step(y,.12)*step(0.,y);
  float l2=smoothstep(fw,-fw,abs(u.x-.045+s*(1.-y/.12))-.026)*step(y,.12)*step(0.,y);
  // 長すぎる腕（膝の下まで垂れている）
  float a1=smoothstep(fw,-fw,abs(u.x+hw+.018)-.022)*step(.2,y)*step(y,.74);
  float a2=smoothstep(fw,-fw,abs(u.x-hw-.018)-.022)*step(.2,y)*step(y,.74);
  return clamp(max(max(max(body,neck),head),max(max(l1,l2),max(a1,a2))),0.,1.);
}
// --- paint: 絵の内側から押してくる二つの手（ふくらみの高さ）---
float capD(vec2 p,vec2 a,vec2 b,float r){ vec2 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
float handD(vec2 v,float sd){
  v.x*=sd;
  float d=length(v*vec2(1.,.85))-.42;
  for(int k=0;k<4;k++){ float fk=float(k); vec2 b=vec2(-.27+.18*fk,.3); float an=-.2+.13*fk; float ln=.55+.1*sin(fk*1.9+1.);
    d=min(d,capD(v,b,b+vec2(sin(an),cos(an))*ln,.085)); }
  d=min(d,capD(v,vec2(.36,-.08),vec2(.66,.32),.1));
  return d;
}
float handsH(vec2 q){
  if(uQ.y<.001) return 0.;
  float sl=uQ.w*.045;
  float kx=FW/.42, ks=mix(.72,1.,kx);
  float d1=handD((q-vec2(-.02*kx,.08-sl))/(.08*ks),-1.), d2=handD((q-vec2(.15*kx,.1-sl*1.3))/(.083*ks),1.);
  float b1=smoothstep(.15,-.3,d1), b2=smoothstep(.15,-.3,d2);
  return uQ.y*(b1*b1*(3.-2.*b1)+b2*b2*(3.-2.*b2));
}
vec3 land(vec2 q,float t){
  vec3 c=mix(vec3(.86,.66,.42),vec3(.3,.4,.55),smoothstep(-.06,.36,q.y));
  c=mix(c,vec3(1.,.86,.6),exp(-length((q-vec2(.16,.13))*vec2(1.,1.4))*7.)*.8);
  float cl=fbm(vec2(q.x*5.+t*.003,q.y*9.))*smoothstep(.04,.18,q.y);
  c=mix(c,mix(vec3(.55,.42,.42),vec3(1.,.84,.66),exp(-length(q-vec2(.16,.13))*4.)),cl*.55);
  float far=smoothstep(.006,-.006,q.y-.02-.04*fbm(vec2(q.x*4.,2.)));
  c=mix(c,vec3(.42,.46,.5),far*.8);
  float hill=smoothstep(.008,-.008,q.y+.03-.07*fbm(vec2(q.x*3.,1.)));
  vec3 hc=mix(vec3(.2,.26,.12),vec3(.52,.5,.24),fbm(q*9.));
  hc=mix(hc,vec3(.75,.62,.3),smoothstep(.0,.2,q.x-.0)*.35);
  c=mix(c,hc,hill);
  vec2 tq=(q-vec2(-.17,-.01))*vec2(1.5,1.);
  float tree=smoothstep(.015,-.015,length(tq)-.11-.05*fbm(q*16.));
  vec3 tc=mix(vec3(.08,.13,.06),vec3(.3,.36,.14),fbm(q*22.+2.)*smoothstep(-.1,.1,tq.x+tq.y));
  c=mix(c,tc,tree);
  c=mix(c,vec3(.14,.1,.07),smoothstep(.006,0.,abs(q.x+.17+.01*sin(q.y*40.)))*step(q.y,-.06)*step(-.17,q.y));
  float rv=q.y+.14+.045*sin(q.x*5.5+.6);
  float riv=smoothstep(.026,.0,abs(rv))*step(q.y,-.07);
  c=mix(c,mix(vec3(.5,.58,.66),vec3(.95,.82,.6),.5+.5*sin(q.x*20.)),riv*.8);
  // --- paint: 遠くの丘から、顔のない誰かが歩いてくる（近づくほど大きく、筆の跡も荒く）---
  { float pr=uQ.x; float fa=smoothstep(.0,.05,pr)*smoothstep(1.,.96,pr);
    if(fa>.001){ float hh=mix(.032,.62,pr*pr); vec2 ft=vec2(mix(.07,-.015,pr),mix(.018,-.42,pow(pr,1.6)));
      vec2 u=(q-ft)*vec2(FW/.42,FH/.3)/hh; u.x+=.006*sin(u.y*30.+t*.3);
      float m=figM(u,uQ.z,.012+.004/hh);
      float shd=exp(-pow(length((u-vec2(.25,.0))*vec2(.9,6.)),2.)*3.)*step(u.y,.05)*.5;
      c*=1.-shd*fa;
      vec3 fc=vec3(.05,.04,.032)*(.8+.4*fbm(q*vec2(40.,90.)))+vec3(.16,.11,.07)*smoothstep(.6,1.,u.y)*.3;
      c=mix(c,fc,m*fa); } }
  return c;
}
float surf(vec2 q,float t){
  vec2 uv=q/vec2(FW,FH);
  float h=uB*.5*(1.-dot(uv,uv)*.7);
  for(int i=0;i<24;i++){ if(i>=uN) break; vec4 s=uP[i]; float a=t-s.z; if(a<0.) continue; float d=length(q-s.xy+vec2(0.,.02)); h-=exp(-d*d*260.)*exp(-a*.3)*1.4; }
  vec2 lq=uv*vec2(.42,.3);
  h+=.22*fbm(vec2(lq.x*28.+lq.y*9.,lq.y*110.))+.05*vn(lq*300.);
  h+=handsH(q)*.85;
  return h;
}
vec3 scene(vec2 p){
  float t=uT, asp=uR.x/uR.y;
  FW=min(.42,asp*.5-.08); FH=.3;
  vec2 q=p-vec2(0.,.02); vec2 aq=abs(q);
  // 壁：古い漆喰と、ダマスク柄のかすかな浮き出し
  vec2 lp=vec2(0.,.42);
  float spot=exp(-pow(length((p-vec2(0.,.12))*vec2(.62,.9)),2.)*3.)+.15*exp(-length(p-lp)*3.);
  vec3 wall=vec3(.075,.04,.035)*(.75+.35*fbm(p*5.))+vec3(.02,.01,.008)*fbm(p*60.);
  vec2 dm=fract(p*vec2(6.,4.)+vec2(.5*step(.5,fract(p.y*2.)),0.))-.5;
  float dam=smoothstep(.04,.0,abs(length(dm*vec2(1.,1.6))-.28+.06*sin(atan(dm.y,dm.x)*6.)));
  wall+=vec3(.05,.03,.02)*dam*.5;
  vec3 c=wall*(.55+1.9*spot);
  c+=vec3(.25,.15,.07)*exp(-length((p-vec2(0.,.37))*vec2(.5,4.))*6.)*.4;
  if(aq.x<FW&&aq.y<FH){
    float e=.0015;
    float h0=surf(q,t), hx=surf(q+vec2(e,0.),t), hy=surf(q+vec2(0.,e),t);
    vec3 n=normalize(vec3(-(hx-h0)/e*.022,-(hy-h0)/e*.022,1.));
    vec2 uv=q/vec2(FW,FH);
    float br=uB*.02*(1.-dot(uv,uv)*.6);
    vec2 w=q*(1.-br);
    for(int i=0;i<24;i++){ if(i>=uN) break; vec4 s=uP[i]; float a=t-s.z; if(a<0.) continue; float d=length(q-s.xy+vec2(0.,.02)); w+=normalize(q-s.xy+.0001)*exp(-d*d*180.)*exp(-a*.35)*.03; }
    vec2 lq=w/vec2(FW,FH)*vec2(.42,.3);
    vec3 pc=land(lq,t);
    float bs=fbm(vec2(lq.x*45.+lq.y*14.,lq.y*160.)+3.); pc*=.82+.36*bs; pc+=(vec3(fbm(lq*30.),fbm(lq*30.+4.),fbm(lq*30.+8.))-.5)*.06;
    float dent=0.; for(int i=0;i<24;i++){ if(i>=uN) break; vec4 s=uP[i]; float a=t-s.z; if(a<0.) continue; float d=length(q-s.xy+vec2(0.,.02)); dent+=exp(-d*d*300.)*exp(-a*.3); }
    float dn=clamp(dent,0.,1.); pc=mix(pc,vec3(.55,.22,.2)+pc*vec3(.4,.2,.2),dn*.85);
    // --- paint: 押された絵具は引きのばされて白っぽくなり、指のまわりに細かいひび。古いニスの細かな割れ（クラクリュール）
    { float hb=clamp(handsH(q),0.,1.); pc=mix(pc,pc*1.15+vec3(.07,.055,.045),hb*.5);
      float rim=hb*(1.-hb)*4.; pc*=1.-.18*rim*smoothstep(.5,.62,vn(q*vec2(260.,190.)));
      vec2 cg=lq*vec2(70.,55.); vec2 ci=floor(cg), cf=fract(cg); float m1=9.,m2=9.;
      for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)); vec2 r=o+vec2(h1(ci+o),h1(ci+o+5.))-cf; float dd=length(r); if(dd<m1){m2=m1;m1=dd;} else if(dd<m2) m2=dd; }
      float cq=smoothstep(.0,.07,m2-m1); pc*=.92+.08*cq; }
    float sk=fbm(lq*vec2(90.,120.)); pc+=vec3(.12,.02,.02)*sk*dn;
    float crack=smoothstep(.016,0.,abs(fbm(lq*9.+3.)-.5))*smoothstep(.4,.9,fbm(lq*3.+7.));
    float pulse=.75+.25*sin(t*1.2);
    pc=mix(pc,vec3(.42,.02,.04)*(.7+.6*uX)*pulse,crack*(.25+.75*uX));
    // 絵具の垂れ：上端からゆっくり伸びる、うねりと太さのむらがある濃い赤。先端は丸くたまり、片側に照り
    float drip=0., dsh=0.; for(int k=0;k<6;k++){ float fk=float(k); if(fract(fk*.73)<.4) continue;
      float len=fract(t*.012+fk*.37)*.45; float top=.3, tip=top-len;
      float dx=-.36+fk*.14+.02*sin(fk*7.)+.004*sin(lq.y*7.+fk*2.)+.0012*(vn(vec2(lq.y*25.,fk*3.))-.5);
      float along=clamp((top-lq.y)/max(len,.001),0.,1.);
      float wd=(.003+.004*(1.-along)+.0015*vn(vec2(lq.y*40.,fk*5.)))*smoothstep(0.,.05,len);
      float xd=lq.x-dx;
      float body=smoothstep(wd,wd*.35,abs(xd))*step(tip,lq.y)*step(lq.y,top);
      float bulb=smoothstep(wd*1.9,wd*1.2,length(vec2(xd,(lq.y-tip-wd*1.2)*1.25)))*smoothstep(0.,.03,len);
      float pool=smoothstep(.022,.0,length(vec2(xd*.6,(lq.y-top)*3.)))*smoothstep(0.,.02,len);
      float m=max(max(body,bulb),pool*.8); drip=max(drip,m);
      dsh=max(dsh,m*smoothstep(-wd,wd*.6,-xd)); }
    pc=mix(pc,vec3(.22,.03,.03)+vec3(.12,.02,.02)*dsh,clamp(drip,0.,1.)*.9);
    pc+=vec3(.9,.55,.45)*pow(dsh,6.)*drip*.25;
    vec3 L=normalize(vec3(0.,.9,.55)-vec3(q*.6,0.));
    float dif=clamp(dot(n,L),0.,1.);
    float spec=pow(clamp(dot(reflect(-L,n),vec3(0.,0.,1.)),0.,1.),28.);
    pc*=.25+.95*dif;
    pc+=vec3(1.,.9,.75)*spec*.12*(.5+drip+uB*.5);
    pc*=.55+.7*spot;
    pc=mix(pc,pc*vec3(.9,.82,.65),.35);
    c=pc;
    c*=1.-.35*smoothstep(.92,1.,max(abs(uv.x),abs(uv.y)));
  }
  float fr=.065; if(aq.x<FW+fr&&aq.y<FH+fr&&(aq.x>=FW||aq.y>=FH)){
    float ex=(aq.x-FW)/fr, ey=(aq.y-FH)/fr; float ed=max(ex,ey);
    float prof=sin(ed*3.1416)*.6+.25*sin(ed*12.56)+.15*sin(ed*25.);
    float orn=(.5+.5*sin((q.x+q.y)*70.+fbm(q*20.)*3.))*(.5+.5*sin((q.x-q.y)*70.))*smoothstep(.3,.45,ed)*smoothstep(.75,.6,ed);
    vec2 dir=ex>ey?vec2(sign(q.x),0.):vec2(0.,sign(q.y));
    float facing=cos(ed*3.1416);
    float lit=.5+.5*dot(dir*facing,normalize(vec2(-.3,1.)));
    vec3 gold=mix(vec3(.09,.05,.02),vec3(.78,.56,.24),clamp(lit*.75+prof*.35+orn*.25,0.,1.));
    gold*=.75+.35*fbm(q*50.);
    gold+=vec3(1.,.85,.55)*pow(clamp(lit,0.,1.),8.)*.35;
    c=gold*(.3+.95*spot);
  }
  // 額の影（壁に落ちる）
  vec2 sq=q-vec2(0.,-.03); vec2 asq=abs(sq);
  if(!(aq.x<FW+fr&&aq.y<FH+fr)){ float sd=max(asq.x-FW-fr,asq.y-FH-fr); c*=1.-.55*smoothstep(.06,0.,sd)*step(sq.y,0.); }
  return c;
}
`;
  // ---------- P-07 音の水面 ---------- 音は出ない。uP：落とした「音」（x, y, 時刻, 高さ）。しばらくすると、波が逆に戻ってくる
  const SC_SOUND = `
// 低い位置から見た、果てのない黒い湖。空には何もないのに、水面には大きな月と星が映る。
const float HZ=.36;
// uQ = 水の下の大きな影（世界のx, 奥行きz, 濃さ, 向き）。顔は消した。
uniform vec4 uQ;
// --- sound: 水の下の影の形（細長い胴、左右のひれ、細い尾）。0〜1 ---
float shadowM(vec2 w){
  if(uQ.z<.001) return 0.;
  vec2 d=w-uQ.xy; float c=cos(uQ.w), s=sin(uQ.w); vec2 u=vec2(d.x*c+d.y*s,-d.x*s+d.y*c);
  float t=uT; u.y+=.03*sin(u.x*5.-t*1.1)*smoothstep(.1,-.4,u.x);
  float wd=.13*sqrt(max(0.,1.-pow((u.x-.05)/.42,2.)))*(1.-.35*smoothstep(.0,-.4,u.x));
  float body=smoothstep(.04,-.04,abs(u.y)-wd)*step(-.4,u.x);
  vec2 fq=vec2(u.x-.08,abs(u.y)-.12); float fin=smoothstep(.05,-.02,length(fq*vec2(1.6,1.))-.1+fq.x*.3);
  float tail=smoothstep(.03,-.02,abs(u.y)-.015-.05*smoothstep(-.42,-.62,u.x))*step(-.66,u.x)*step(u.x,-.35);
  float m=max(max(body,fin*.8),tail);
  return m*uQ.z*(.75+.25*fbm(w*3.+t*.05));
}
float swell(vec2 w,float t){ return .5*sin(w.x*1.7+t*.21)*sin(w.y*1.3-t*.17)+.35*(vn(w*vec2(2.2,3.1)+vec2(t*.05,-t*.04))-.5); }
vec2 toW(vec2 p){ float y=min(p.y,HZ-.015); float z=.34/(HZ-y); return vec2(p.x*z,z); }
float ripples(vec2 w,float t,float fp){
  float h=0.;
  for(int i=0;i<24;i++){ if(i>=uN) break; vec4 s=uP[i]; float a=t-s.z; if(a<0.) continue;
    vec2 sw=toW(s.xy); float k=sw.y; float d=length(w-sw)/k;
    float f=60.+s.w*90.; float lim=smoothstep(.5,.12,f/k*fp);
    float r1=a*.085; float e1=exp(-pow((d-r1)*15.,2.))*exp(-a*.26);
    h+=sin((d-r1)*f)*e1*lim;
    float ea=a-6.5; float r2=max(0.,.6-ea*.083);
    h+=sin((d-r2)*f)*exp(-pow((d-r2)*15.,2.))*smoothstep(0.,2.,ea)*step(ea,7.2)*.8*lim; }
  return h;
}
float H(vec2 w,float t,float fp){ float ch=(vn(w*vec2(7.,11.)+vec2(t*.35,-t*.2))+vn(w*vec2(13.,19.)-vec2(t*.3,t*.45))*.5-.75)*.022*smoothstep(.5,.12,19.*fp);
  // --- sound: 影が水を押し上げる、ゆるいふくらみ（真上の水面だけが、わずかに盛り上がって動く）
  float bulge=0.; if(uQ.z>.001){ vec2 d=w-uQ.xy-vec2(cos(uQ.w),sin(uQ.w))*.12; bulge=exp(-dot(d,d)*14.)*uQ.z*.012; }
  return swell(w,t)*.03+ch+ripples(w,t,fp)*.03+bulge; }
vec3 skyR(vec2 d,float t){
  vec3 c=mix(vec3(.04,.045,.07),vec3(.004,.005,.012),smoothstep(0.,.75,d.y));
  c+=vec3(.16,.18,.26)*exp(-d.y*6.)*.55;
  c+=vec3(.85,.9,1.)*(starL(d,26.,.88,t*.6)*.5+starL(d+4.2,58.,.82,t*.8)*.3)*smoothstep(.02,.2,d.y);
  vec2 m=(d-vec2(.2,.47))*vec2(1.,.42); float md=length(m);
  float disc=smoothstep(.036,.024,md)*(.7+.3*fbm(d*vec2(10.,60.)+t*.2));
  vec3 mc=vec3(.86,.88,.92)*(.8+.22*fbm(m*34.+3.))-vec3(.12,.1,.08)*smoothstep(.4,.7,fbm(m*12.+9.));
  c=mix(c,mc*.8,disc*.18);
  c+=vec3(.6,.65,.8)*exp(-md*9.)*.22;
  vec3 ir=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+md*3.+t*.015));
  c+=ir*exp(-abs(md-.19)*70.)*.07;
  return c;
}
vec3 scene(vec2 p){
  float t=uT;
  // --- sound: 遠い対岸の低い山なみ（空との境だけが、かすかに明るい）
  float ridge=HZ+.008+.045*pow(fbm(vec2(p.x*1.3+3.,1.)),1.6)+.012*fbm(vec2(p.x*6.,4.));
  if(p.y>=HZ){
    float y=p.y-HZ;
    vec3 c=mix(vec3(.05,.055,.075),vec3(.006,.007,.014),smoothstep(0.,.18,y));
    c+=vec3(.06,.065,.08)*fbm(vec2(p.x*2.+t*.01,y*9.))*exp(-y*12.);
    float hill=smoothstep(.002,-.002,p.y-ridge);
    c=mix(c,vec3(.012,.013,.018)+vec3(.02,.022,.03)*exp(-(ridge-p.y)*90.),hill);
    c+=vec3(.05,.055,.07)*exp(-abs(p.y-ridge)*160.)*.5*(1.-hill);
    return c;
  }
  vec2 w=toW(p); float z=w.y;
  float fp=z*max(1.,z/.34)/uR.y;
  float e=.004*z+.002;
  float h0=H(w,t,fp), hx=H(w+vec2(e,0.),t,fp), hz=H(w+vec2(0.,e),t,fp);
  vec2 g=vec2(hx-h0,hz-h0)/e;
  float sl=length(g);
  float dep=clamp((HZ-p.y)*1.25,0.,1.);
  vec2 d=vec2(p.x*.55,.05+dep*.62)+vec2(g.x*.5,-g.y)*.22;
  vec3 refl=skyR(d,t);
  float fres=.06+.94*pow(1.-dep*.62,4.);
  vec3 deep=vec3(.004,.006,.01)+vec3(.01,.015,.02)*fbm(w*.6+t*.02);
  vec3 c=mix(deep,refl,clamp(fres+.35,0.,1.));
  float sheen=clamp(.55+g.y*2.2+g.x*.6,0.,1.4);
  c+=vec3(.07,.08,.12)*sheen*exp(-dep*3.2)*.9;
  c+=vec3(.55,.58,.7)*pow(clamp(sheen-.6,0.,1.),2.)*exp(-abs(p.x-.2*1.82)*7.)*.18*smoothstep(.05,.5,dep);
  // 月の映り込み：円盤ではなく、さざ波に砕けた横長の光の帯が、縦の道になって並ぶ
  { float mx=.2/.55; float core=exp(-pow((dep-.68)/.2,2.));
    float wid=.012+.05*dep+.02*core; float col=exp(-pow((p.x-mx+g.x*.02)/wid,2.));
    float n=vn(vec2(w.x*7.,w.y*110.+h0*40.)+vec2(t*.25,-t*.5))*.6+vn(vec2(w.x*19.,w.y*230.)-vec2(t*.4,t*.3))*.4;
    float gl=smoothstep(mix(.82,.52,core),mix(.95,.75,core),n+g.y*.9);
    c+=vec3(.78,.82,.95)*gl*col*(.25+.85*core)*smoothstep(.02,.25,dep);
    c+=vec3(.25,.28,.4)*col*core*.18; }
  // --- sound: 対岸の山なみの映り込み（水面の揺れで、縁がほどける）
  { float ry=HZ-(p.y-HZ)*-1.; float my=2.*HZ-p.y+g.y*.01; float rr=HZ+.008+.045*pow(fbm(vec2(p.x*1.3+3.+g.x*.03,1.)),1.6)+.012*fbm(vec2(p.x*6.,4.));
    float rh=smoothstep(.003,-.003,my-rr)*smoothstep(.0,.03,HZ-p.y+.002)*(1.-smoothstep(.0,.12,HZ-p.y));
    c=mix(c,c*.35,rh*.8); }
  // --- sound: 水の下の大きな影。月の道も、空の映り込みも、そこだけ呑みこまれる
  { float sm=shadowM(w+g*.04); float sr=sm*(1.-sm)*4.;
    c=mix(c,c*.1+vec3(.004,.012,.016)*(.6+.8*fbm(w*9.+t*.1)),sm*.9);
    // 水を通した月の光が、影の縁と背の線だけを、かすかに青白くなぞる
    c+=vec3(.16,.22,.26)*sr*.85*(.6+.4*sin(t*.4+w.x*3.))*smoothstep(4.,1.,w.y);
    vec2 d=w-uQ.xy; float cs=cos(uQ.w), sn=sin(uQ.w); vec2 u=vec2(d.x*cs+d.y*sn,-d.x*sn+d.y*cs);
    c+=vec3(.1,.14,.17)*smoothstep(.012,.0,abs(u.y))*smoothstep(-.35,.0,u.x)*smoothstep(.4,.1,u.x)*uQ.z*.8; }
  vec2 fq=vec2(p.x+.42+.006*sin(p.y*90.+t*1.3)+g.x*.01,HZ-p.y);
  // 水ぎわに立つ人の影。頭・首・肩・腕・胴・脚が分かる、人らしい形に（顔などは描かない）
  float ax=abs(fq.x), y=fq.y, aa=.0012;
  float head=smoothstep(.0072+aa,.0072,length((fq-vec2(0.,.0835))*vec2(1.,.86)));
  float neck=smoothstep(.0026+aa,.0026,ax)*step(.071,y)*step(y,.078);
  float tw=mix(.0062,.0108,smoothstep(.046,.07,y))-.0012*smoothstep(.0705,.074,y); // 胴：腰から肩へ広がり、肩の角を丸く
  float torso=smoothstep(tw+aa,tw,ax)*smoothstep(.043,.045,y)*smoothstep(.0745,.072,y);
  float hips=smoothstep(.0074+aa,.0074,ax)*step(.038,y)*step(y,.047);
  float lx=abs(ax-.0034+.0006*smoothstep(.0,.04,y)), leg=smoothstep(.0027+aa,.0027,lx)*step(.0,y)*step(y,.041);
  float sway=.0006*sin(t*.7);
  float arm=smoothstep(.0021+aa,.0021,abs(ax-mix(.0098,.0118,smoothstep(.068,.04,y))-sway))*step(.034,y)*step(y,.071);
  float fig=max(max(max(head,neck),max(torso,hips)),max(leg,arm));
  c=mix(c,vec3(.008,.009,.013),fig*.7*smoothstep(.0,.015,fq.y));
  float rp=clamp(abs(ripples(w,t,fp))*3.2,0.,1.);
  vec3 ir=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+sl*1.6+h0*6.+w.x*.08+t*.02));
  c+=ir*rp*(.32+.3*fres)*(.4+.6*smoothstep(.05,.6,sl));
  c+=vec3(.75,.8,.95)*pow(clamp(sl*.6,0.,1.),3.)*.12*fres;
  float fog=fbm(vec2(w.x*.35+t*.012,w.y*.5-t*.008))*smoothstep(1.,6.,z);
  c=mix(c,vec3(.045,.05,.07),clamp(fog*.75+smoothstep(4.,16.,z)*.7,0.,1.));
  return c;
}
`;
  // ---------- P-08 存在しない街 ---------- uX：歩いた距離。どこまで行っても、同じ通りが続く
  const SC_TOWN = `
// 雨上がりの夕暮れの通り。濡れた路面に窓と空が映り、電線が奥へ続く。どこまで行っても同じ通り。
// 空の顔はやめた。かわりに、壁のれんが・窓枠と窓台・ベランダの手すり・室外機・雨だれのしみ・縦の看板の灯、
// 路面の水たまりと雨の輪・横断歩道・マンホール、遠くの街の影まで描きこみ、映画のような色にする。
// uY：道の果ての人影が近づいてくるとき、その人影までの距離（その奥の街灯から消えていく）。-9 でいつもどおり
const float HZ=-.02, CH=.12, XW=1.3;
float lampOn(float Zk){ return uY>-8.?1.-.94*smoothstep(uY-.2,uY+1.4,Zk):1.; }
vec3 skyT(vec2 p,float t){
  float y=p.y-HZ;
  vec3 c=mix(vec3(.62,.34,.32),vec3(.06,.055,.13),smoothstep(-.02,.42,y));
  c=mix(c,vec3(.95,.58,.36),exp(-max(y,0.)*14.)*.55);
  float cl=fbm(vec2(p.x*2.2+t*.004,y*7.))*smoothstep(.06,.25,y)*smoothstep(.55,.2,y);
  float cl2=fbm(vec2(p.x*5.+t*.006,y*16.)+3.);
  vec3 cc=mix(vec3(.25,.13,.2),vec3(.85,.45,.35),exp(-y*5.)*(.6+.6*smoothstep(.4,.8,cl2)));
  c=mix(c,cc,cl*.65);
  c+=vec3(1.,.6,.4)*pow(cl2,6.)*exp(-y*4.)*.25*smoothstep(.06,.2,y); // 雲のふちの照り
  // 遠い街の影（道の果てに低く続く）
  float sk=step(y,.012+.03*step(.6,h1(vec2(floor(p.x*160.),1.)))*h1(vec2(floor(p.x*160.),2.)))*smoothstep(.09,.0,abs(p.x));
  c=mix(c,mix(vec3(.38,.22,.25),vec3(.62,.36,.32),.6),sk*.7);
  return c;
}
float bH(float id,float sx){ return .28+.6*h1(vec2(id,sx)); }
vec3 facade(vec2 p,float sx,float Zw,float gy,float v,float id,float t,float Z){
  float near=smoothstep(9.,2.,Zw);
  vec3 bc=mix(vec3(.16,.12,.13),vec3(.32,.26,.26),h1(vec2(id,3.)));
  bc*=.8+.25*fbm(vec2(gy*3.,v*14.))+.08*vn(vec2(gy*40.,v*90.));
  // れんが（近い所だけ）
  float br=floor(v*95.); float bx=fract(gy*14.+.5*mod(br,2.)); float byy=fract(v*95.);
  float mort=max(smoothstep(.12,.0,byy),smoothstep(.06,.0,bx));
  bc*=1.-near*.28*mort*step(.5,h1(vec2(id,11.)));
  bc*=1.+near*.12*(h1(vec2(floor(gy*14.+.5*mod(br,2.)),br))-.5);
  // 雨だれのしみ（上から下へ）
  bc*=1.-.25*smoothstep(.55,.8,fbm(vec2(gy*26.,v*1.5+id)))*smoothstep(.1,.5,v);
  float fl=floor(v*11.), fy=fract(v*11.);
  vec2 wg=vec2(fract(gy*2.2),fy);
  float win=step(.22,wg.x)*step(wg.x,.78)*step(.28,wg.y)*step(wg.y,.82)*step(.09,v);
  float frame=step(.19,wg.x)*step(wg.x,.81)*step(.25,wg.y)*step(wg.y,.85)*step(.09,v)*(1.-win);
  float hid=h1(vec2(floor(gy*2.2)+id*13.,fl));
  float on=step(.72,hid);
  vec3 wl=mix(vec3(1.,.72,.42),vec3(.75,.85,1.),step(.93,hid))*(.75+.35*vn(vec2(wg.x*4.,fl)));
  float cur=smoothstep(.55,.62,abs(wg.x-.5)*2.)*.5;
  // 明かりの窓：奥の電灯のまわりが明るく、カーテンのひだが見える
  wl*=.7+.5*exp(-pow((wg.x-.5)*4.,2.)-pow((wg.y-.7)*5.,2.));
  wl*=1.-.25*near*(.5+.5*sin(wg.x*60.))*cur*2.;
  vec3 sky=skyT(vec2(p.x,HZ+.3+(wg.y-.5)*.2),t);
  vec3 wc=mix(vec3(.035,.035,.05)+sky*(.1+.12*smoothstep(.3,.8,wg.y)),wl*(1.-cur),on);
  bc=mix(bc,wc,win);
  bc=mix(bc,bc*1.35+vec3(.03),frame*near);
  // 窓台（窓の下の明るい棚）と、その下の影
  float sill=step(.19,wg.x)*step(wg.x,.81)*step(abs(wg.y-.22),.025)*step(.09,v);
  bc=mix(bc,vec3(.42,.36,.34),sill*.8); bc*=1.-.35*step(.19,wg.x)*step(wg.x,.81)*step(.14,wg.y)*step(wg.y,.195)*step(.09,v);
  bc*=1.-.5*step(.82,wg.y)*step(wg.y,.86)*step(.09,v)*(1.-near*.5);
  // ベランダの手すり（建物によって）
  if(h1(vec2(id,21.))>.5){ float bal=step(.06,wg.y)*step(wg.y,.27)*step(.1,v)*step(.12,wg.x)*step(wg.x,.88);
    float bars=step(.8,fract(gy*2.2*14.)); float rail=step(abs(wg.y-.26),.012);
    bc=mix(bc,vec3(.08,.06,.07),bal*max(bars*.85,rail)*near+bal*.12); }
  // 室外機
  float ac=step(.3,wg.x)*step(wg.x,.62)*step(.04,wg.y)*step(wg.y,.2)*step(.8,h1(vec2(floor(gy*2.2),fl+id)))*step(.15,v);
  bc=mix(bc,vec3(.45,.43,.42)*(.7+.3*step(.5,fract(gy*2.2*40.))),ac*near);
  // 雨どい
  bc*=1.-.6*step(abs(fract(gy*.5)-.015),.006)*near;
  float shop=step(v,.085);
  float shut=.5+.5*sin(v*600.);
  float lit=step(.55,h1(vec2(floor(gy*1.1),id)));
  vec3 sc=mix(vec3(.1,.1,.11)*(.8+.2*shut),vec3(.9,.75,.5)*.8*(.8+.4*smoothstep(.0,.06,v)),lit);
  // 店先のひさし
  float awn=step(abs(v-.093),.012)*lit;
  sc=mix(sc,mix(vec3(.5,.12,.12),vec3(.12,.3,.3),step(.5,h1(vec2(id,5.))))*(.6+.4*step(.5,fract(gy*12.))),awn);
  bc=mix(bc,sc,shop);
  bc=mix(bc,mix(vec3(.5,.12,.12),vec3(.12,.3,.3),step(.5,h1(vec2(id,5.))))*(.6+.4*step(.5,fract(gy*12.))),step(abs(v-.093),.012)*lit);
  float sgn=step(abs(fract(gy*.5)-.5),.11)*step(abs(v-.1),.014)*step(.4,h1(vec2(id,9.)));
  float glyph=step(.45,h1(floor(vec2(gy*60.,v*150.))));
  bc=mix(bc,vec3(.85,.16,.22)*(.35+.9*glyph),sgn);
  // 縦の看板（ネオン、ゆっくり明るさがゆらぐだけ）
  float vs=step(abs(fract(gy*.5)-.82),.035)*step(.14,v)*step(v,.42)*step(.55,h1(vec2(id,17.)));
  vec3 nc=mix(vec3(.2,.9,.8),vec3(1.,.3,.5),step(.5,h1(vec2(id,19.))));
  bc=mix(bc,nc*(.35+.8*step(.4,h1(floor(vec2(gy*40.,v*60.)))))*(.85+.15*sin(t*.4+id)),vs);
  // 街灯の光が壁に落ちる
  float dl=abs(fract(gy/3.+.5)-.5)*3.; float lgy=gy-(fract(gy/3.+.5)-.5)*3.;
  bc+=vec3(1.,.55,.25)*.22*exp(-dl*dl*1.4)*exp(-pow((v-.62)*2.4,2.))*lampOn(lgy-Z)*(1.-win*.5);
  bc*=.55+.45*step(.008,fract(gy*.5));
  return bc;
}
vec3 upper(vec2 p,float t,float Z){
  vec3 c=skyT(p,t);
  float y=p.y-HZ;
  for(int k=0;k<2;k++){ float sx=k==0?-1.:1.; float xx=p.x*sx; if(xx<.003) continue;
    float Zw=XW/xx; float gy=Zw+Z; float id=mod(floor(gy*.5),7.); float hb=bH(id,sx);
    float v=y*Zw+CH;
    if(v<hb){ vec3 bc=facade(p,sx,Zw,gy,v,id,t,Z);
      // 屋上のふち
      bc*=1.-.4*smoothstep(.012,.0,abs(v-hb+.01));
      float hz2=1.-exp(-Zw*.045);
      c=mix(bc,mix(vec3(.5,.3,.3),vec3(.75,.45,.35),exp(-y*20.)),hz2); }
    else if(v<hb+.05&&h1(vec2(id,7.))>.55&&abs(fract(gy*.5)-.35)<.08){ c=mix(c,vec3(.05,.04,.06),1.-exp(-Zw*.0)); c=mix(c,vec3(.45,.3,.32),1.-exp(-Zw*.045)); }
    // 屋上の給水塔とアンテナ
    else if(v<hb+.12&&h1(vec2(id,13.))>.6&&abs(fract(gy*.5)-.6)<.05&&v>hb){ float wt=step(v,hb+.08)*step(abs(fract(gy*.5)-.6),.035)+step(abs(fract(gy*.5)-.6),.004); c=mix(c,mix(vec3(.06,.045,.06),vec3(.45,.3,.32),1.-exp(-Zw*.045)),clamp(wt,0.,1.)); }
    // 電柱と電線
    float X=XW*.82; float Zp=X/xx; float gp=Zp+Z;
    float fp=fract(gp/3.); float sag=.06*4.*fp*(1.-fp);
    for(int w=0;w<3;w++){ float Yw=.72-float(w)*.05-sag; float yy=HZ+(Yw-CH)/Zp; float th=1.2/uR.y;
      c=mix(c,vec3(.05,.035,.05)+skyT(p,t)*.15,smoothstep(th*1.5,th*.3,abs(p.y-yy))*.85*smoothstep(.0,.02,xx)); }
  }
  for(int k=0;k<2;k++){ float sx=k==0?-1.:1.; float X=XW*.82*sx;
    for(int j=0;j<6;j++){ float Zk=3.*(float(j)+1.)-fract(Z/3.)*3.; if(Zk<.4) continue;
      float px=X/Zk; float top=HZ+(.78-CH)/Zk, bot=HZ-CH/Zk; float hw=max(.008/Zk,.6/uR.y);
      float pole=smoothstep(hw*1.4,hw*.6,abs(p.x-px))*step(bot,p.y)*step(p.y,top);
      float arm=smoothstep(.006/Zk,.002/Zk,abs(p.y-(top-.08/Zk)))*step(min(px,px-sx*.18/Zk),p.x)*step(p.x,max(px,px-sx*.18/Zk));
      vec3 pc=mix(vec3(.04,.03,.04),vec3(.5,.3,.3),1.-exp(-Zk*.045));
      c=mix(c,pc,clamp(pole+arm,0.,1.));
      vec2 lp=vec2(px-sx*.17/Zk,top-.09/Zk); float ld=length((p-lp)*uR.y);
      float on=lampOn(Zk);
      c+=vec3(1.,.55,.22)*(1.4/(1.+ld*ld*.08/max(.2,1./Zk))*.9+exp(-ld*.03*Zk)*.12)*exp(-Zk*.03)*on;
      // 街灯の下の光の円すい（雨上がりの湿った空気）
      vec2 cq=p-lp; float cone=smoothstep(.0,-.02,cq.y)*exp(-pow(cq.x/max(-cq.y*.45+.002,.001),2.))*exp(cq.y*Zk*1.2);
      c+=vec3(1.,.6,.3)*cone*.05*on*step(bot,p.y);
    }
  }
  // 道の果ての小さな人影（近づいてくる間は、2D の層で描く）
  if(uY<-8.){
  vec2 fp=p-vec2(0.,HZ+.012); float fig=smoothstep(.0035,.002,abs(fp.x)-.0028*smoothstep(.0,.02,fp.y))*step(0.,fp.y)*step(fp.y,.02)+smoothstep(.005,.0035,length(fp-vec2(0.,.024)));
  c=mix(c,vec3(.03,.02,.03),clamp(fig,0.,1.)*.9);
  }
  return c;
}
vec3 scene(vec2 p){
  float t=uT, Z=uX*8.;
  float y=p.y-HZ;
  vec3 c;
  if(y>=0.) c=upper(p,t,Z);
  else {
  float z=CH/(-y); float x=p.x*z; vec2 g=vec2(x,z+Z);
  float wet=smoothstep(.35,.7,fbm(g*vec2(1.2,.35)+3.));
  vec3 asph=vec3(.085,.075,.08)*(.75+.35*fbm(g*vec2(5.,1.5)))+vec3(.02)*vn(g*vec2(80.,20.))*smoothstep(3.,.5,z);
  // 骨材の粒と、タイヤのすり減った帯
  asph*=1.+.25*(h1(floor(g*vec2(160.,60.)))-.5)*smoothstep(2.,.4,z);
  asph*=1.-.18*exp(-pow((abs(x)-.5)*6.,2.));
  float road=step(abs(x),1.05);
  vec3 side=vec3(.11,.09,.09)*(.8+.25*fbm(g*3.))*(.85+.15*step(.05,fract(g.y*1.5)));
  side*=1.-.35*smoothstep(.04,.0,abs(fract(x*2.)-.5)-.46)*step(1.05,abs(x)); // 歩道の敷石の目地
  c=mix(side,asph,road);
  float line=step(abs(x),.025)*step(.5,fract(g.y*.25))*road;
  c=mix(c,vec3(.55,.5,.38),line*.55*(.7+.3*vn(g*vec2(30.,8.))));
  // 横断歩道（ところどころ）
  float cw=step(fract(g.y/12.),.06)*step(.5,fract(x*9.))*step(abs(x),.95)*road;
  c=mix(c,vec3(.5,.48,.46)*(.75+.25*vn(g*vec2(20.,40.))),cw*.6);
  // マンホール
  vec2 mh=vec2(x-.45,(fract(g.y/7.)-.5)*7.); float mhd=length(mh*vec2(1.,1.));
  c=mix(c,vec3(.07,.06,.065)*(.8+.4*step(.5,fract(mh.x*30.+mh.y*30.))),smoothstep(.13,.12,mhd)*road);
  float curb=smoothstep(.03,.0,abs(abs(x)-1.05)); c=mix(c,vec3(.2,.17,.16),curb*.7);
  // 水たまり：鏡のように映り、雨の輪が広がる
  float pud=smoothstep(.55,.62,fbm(g*vec2(.9,.3)+7.))*road;
  vec2 rg=g*vec2(3.,1.2); vec2 rid=floor(rg); vec2 rf=fract(rg)-.5; float rh=h1(rid); float rph=fract(t*.5+rh*9.);
  float ring=exp(-pow((length(rf*vec2(1.,z*.35+.6))-rph*.42)*30.,2.))*(1.-rph)*step(.45,rh)*(wet+pud);
  vec2 rq=vec2(p.x+.004*(fbm(g*vec2(4.,.6)+t*.05)-.5)+ring*.004,HZ-y*.98+.002*(fbm(g*3.)-.5)*(1.-pud)+ring*.006);
  vec3 refl=upper(rq,t,Z);
  float fres=mix(.42,.88,smoothstep(1.,12.,z));
  float wv=clamp(wet+pud,0.,1.);
  c=mix(c,refl*(.5+.5*wv),clamp(fres*(.35+.6*wv)*mix(.7,1.,road)+pud*.3,0.,1.));
  c+=vec3(.6,.55,.6)*ring*.14*smoothstep(6.,1.,z);
  c+=vec3(.75,.42,.34)*.07*wv*smoothstep(.2,2.,z)*road; // 濡れた路面に映る夕空の色
  c+=vec3(1.,.55,.22)*.06*exp(-pow(abs(abs(x)-.85),2.)*6.)*(.4+.6*wet)*smoothstep(.0,.5,fract(g.y/3.))*road;
  c=mix(c,vec3(.55,.33,.32),1.-exp(-z*.03));
  }
  // 地面すれすれの夕もや
  c=mix(c,vec3(.58,.36,.34),exp(-abs(y)*60.)*.18*(.6+.4*fbm(vec2(p.x*4.+t*.02,t*.01))));
  // 映画のような色：暗部は青緑、明部は橙
  float l=dot(c,vec3(.3,.5,.2));
  c=mix(c*vec3(.86,.98,1.08)+vec3(.0,.006,.012),c*vec3(1.08,.98,.88),smoothstep(.04,.45,l));
  return c;
}
`;
  const SCENES = { lamps: SC_LAMPS, paint: SC_PAINT, sound: SC_SOUND, town: SC_TOWN, constellations: SC_CONST, forest: SC_FOREST, sea: SC_SEA, window: SC_WINDOW, snowroom: SC_SNOWROOM, lighthouse: SC_LIGHT, garden: SC_GARDEN, sleepcity: SC_SLEEP };
  const FS = COMMON + (SCENES[WORK] || SC_CONST) + MAIN;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  // =====================================================================
  // 2D の絵（窓の外の名所・人・部屋の中の子ども・老人の舟・花・蛇）
  // =====================================================================
  const TAU = Math.PI * 2;
  const R = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // ---- 色の道具（陰影をつけるため） ----
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const shade = (h, k, a) => { const c = hexRgb(h).map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))); return `rgba(${c[0]},${c[1]},${c[2]},${a == null ? 1 : a})`; };

  const LANDMARKS = [
    { ja: 'パリ（フランス）・エッフェル塔', en: 'Eiffel Tower, Paris, France', d(g) { g.P([[-.44, 0], [-.27, 0], [-.15, .2], [.15, .2], [.27, 0], [.44, 0], [.22, .3], [.1, .62], [.045, 1.02], [.018, 1.22], [-.018, 1.22], [-.045, 1.02], [-.1, .62], [-.22, .3]]); g.cut(() => g.E(0, 0, .19, .17)); g.R(-.3, .2, .6, .035); g.R(-.14, .6, .28, .03); g.lit(0, 1.22, .012); } },
    { ja: '東京（日本）・東京タワー', en: 'Tokyo Tower, Japan', d(g) { g.P([[-.32, 0], [-.2, 0], [-.1, .2], [.1, .2], [.2, 0], [.32, 0], [.16, .3], [.06, .66], [.03, 1.1], [.008, 1.3], [-.008, 1.3], [-.03, 1.1], [-.06, .66], [-.16, .3]]); g.cut(() => g.E(0, 0, .13, .15)); g.R(-.13, .38, .26, .08); g.R(-.06, .78, .12, .05); g.lit(-.05, .42, .008); g.lit(.05, .42, .008); } },
    { ja: '東京（日本）・東京スカイツリー', en: 'Tokyo Skytree, Japan', d(g) { g.P([[-.14, 0], [.14, 0], [.05, .9], [.03, 1.55], [.01, 1.75], [-.01, 1.75], [-.03, 1.55], [-.05, .9]]); g.E(0, .98, .085, .045); g.E(0, 1.3, .06, .03); g.lit(0, 1.75, .01, 'rgba(255,120,120,.9)'); } },
    { ja: '静岡・山梨（日本）・富士山', en: 'Mount Fuji, Japan', d(g, ctx) { g.P([[-1.4, 0], [-.42, .62], [-.16, .78], [.14, .78], [.42, .62], [1.4, 0]]); ctx.fillStyle = 'rgba(235,235,245,.55)'; g.P([[-.42, .62], [-.16, .78], [.14, .78], [.42, .62], [.3, .55], [.2, .6], [.08, .52], [-.04, .6], [-.16, .52], [-.28, .58]]); } },
    { ja: 'ロンドン（イギリス）・ビッグ・ベン', en: 'Big Ben, London, UK', d(g) { g.R(-.13, 0, .26, .86); g.P([[-.15, .86], [.15, .86], [0, 1.18]]); g.R(.13, 0, .9, .32); g.cols(.2, .98, .32, .08, 9, .03); g.lit(0, .74, .07, 'rgba(255,225,160,.8)'); } },
    { ja: 'ローマ（イタリア）・コロッセオ', en: 'Colosseum, Rome, Italy', d(g) { g.P([[-.8, 0], [.8, 0], [.8, .32], [.6, .38], [.6, .48], [-.8, .52]]); g.cut(() => { for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) g.E(-.72 + i * .17, .06 + r * .15, .045, .05); }); } },
    { ja: 'ピサ（イタリア）・ピサの斜塔', en: 'Leaning Tower of Pisa, Italy', d(g, ctx, X, Y, U) { ctx.save(); ctx.translate(X(0), Y(0)); ctx.rotate(.07); ctx.translate(-X(0), -Y(0)); g.R(-.12, 0, .24, .82); g.R(-.1, .82, .2, .1); g.cut(() => { for (let r = 0; r < 6; r++) for (let i = 0; i < 4; i++) g.E(-.075 + i * .05, .12 + r * .12, .012, .03); }); ctx.restore(); } },
    { ja: 'アーグラ（インド）・タージ・マハル', en: 'Taj Mahal, Agra, India', d(g) { g.R(-.9, 0, 1.8, .08); g.R(-.38, .08, .76, .34); g.cut(() => g.E(0, .08, .1, .24)); g.R(-.12, .42, .24, .08); g.O(0, .5, .34, .42); g.O(-.26, .42, .12, .14); g.O(.26, .42, .12, .14); for (const x of [-.78, .78]) { g.R(x - .025, .08, .05, .72); g.O(x, .8, .07, .08); } } },
    { ja: 'ギザ（エジプト）・ピラミッド', en: 'Pyramids of Giza, Egypt', d(g, ctx) { g.P([[-1.2, 0], [-.55, .62], [.1, 0]]); g.P([[-.2, 0], [.42, .54], [1.04, 0]]); g.P([[.8, 0], [1.08, .24], [1.36, 0]]); ctx.fillStyle = 'rgba(255,190,120,.12)'; g.P([[-.55, .62], [.1, 0], [-.3, 0]]); } },
    { ja: 'ニューヨーク（アメリカ）・自由の女神像', en: 'Statue of Liberty, New York, USA', d(g) { g.P([[-.3, 0], [.3, 0], [.22, .22], [.16, .45], [-.16, .45], [-.22, .22]]); g.P([[-.09, .45], [.09, .45], [.06, .9], [.02, 1.02], [-.06, .98], [-.07, .9]]); g.E(0, 1.06, .04, .05); for (let i = -2; i <= 2; i++) g.L(0, 1.08, i * .03, 1.16, .008); g.L(.05, .92, .13, 1.18, .035); g.lit(.13, 1.22, .03, 'rgba(255,200,110,.95)'); } },
    { ja: 'サンフランシスコ（アメリカ）・ゴールデン・ゲート・ブリッジ', en: 'Golden Gate Bridge, San Francisco, USA', d(g) { g.R(-1.5, .1, 3, .04); for (const x of [-.65, .65]) { g.R(x - .05, 0, .03, .95); g.R(x + .02, 0, .03, .95); g.R(x - .05, .6, .1, .02); g.R(x - .05, .85, .1, .02); } g.Q(-.65, .93, 0, .2, .65, .93, .012); g.Q(-1.5, .25, -1.1, .3, -.65, .93, .012); g.Q(.65, .93, 1.1, .3, 1.5, .25, .012); } },
    { ja: 'シドニー（オーストラリア）・オペラハウス', en: 'Sydney Opera House, Australia', d(g, ctx) { g.R(-.9, 0, 1.8, .1); const sail = (x, h, w) => g.P([[x, .1], [x + w * .2, .1 + h * .7], [x + w * .55, .1 + h], [x + w, .1]]); sail(-.75, .42, .5); sail(-.42, .52, .55); sail(-.05, .58, .6); sail(.35, .4, .45); ctx.fillStyle = 'rgba(255,240,220,.12)'; sail(-.42, .52, .55); } },
    { ja: 'ドバイ（アラブ首長国連邦）・ブルジュ・ハリファ', en: 'Burj Khalifa, Dubai, UAE', d(g) { g.P([[-.2, 0], [.2, 0], [.16, .4], [.11, .8], [.07, 1.2], [.04, 1.5], [.012, 1.85], [-.012, 1.85], [-.04, 1.4], [-.08, 1.05], [-.13, .6], [-.17, .3]]); for (let i = 0; i < 9; i++) g.lit(R(-.1, .1), R(.1, 1.2), .006); } },
    { ja: 'クアラルンプール（マレーシア）・ペトロナスツインタワー', en: 'Petronas Towers, Kuala Lumpur, Malaysia', d(g) { for (const x of [-.25, .25]) { g.R(x - .1, 0, .2, .9); g.P([[x - .1, .9], [x + .1, .9], [x + .06, 1.1], [x - .06, 1.1]]); g.L(x, 1.1, x, 1.38, .012); } g.R(-.15, .5, .3, .03); } },
    { ja: 'モスクワ（ロシア）・聖ワシリイ大聖堂', en: "St Basil's Cathedral, Moscow, Russia", d(g) { g.R(-.55, 0, 1.1, .3); [[-.4, .3, .12, .32, .16], [-.18, .3, .1, .5, .2], [0, .3, .14, .62, .26], [.2, .3, .1, .45, .2], [.42, .3, .12, .28, .16]].forEach(([x, y, w, h, oh]) => { g.R(x - w / 2, y, w, h); g.O(x, y + h, w * 1.5, oh); }); } },
    { ja: 'バイエルン（ドイツ）・ノイシュヴァンシュタイン城', en: 'Neuschwanstein Castle, Bavaria, Germany', d(g) { g.P([[-1, 0], [-.6, .25], [.6, .3], [1, 0]]); g.R(-.45, .25, .8, .35); [[-.38, .5, .09, .4], [-.15, .55, .08, .55], [.1, .5, .1, .35], [.3, .45, .07, .5]].forEach(([x, y, w, h]) => { g.R(x - w / 2, .25, w, y + h - .25 - .1); g.P([[x - w * .65, y + h - .1], [x + w * .65, y + h - .1], [x, y + h + .14]]); }); g.lit(-.15, .7, .01); g.lit(.1, .5, .01); } },
    { ja: 'バルセロナ（スペイン）・サグラダ・ファミリア', en: 'Sagrada Família, Barcelona, Spain', d(g) { g.R(-.55, 0, 1.1, .42); [-.45, -.3, -.15, .15, .3, .45].forEach((x, i) => { const h = .9 + (i % 3 === 1 ? .25 : 0) + (i === 2 || i === 3 ? .2 : 0); g.P([[x - .05, .42], [x + .05, .42], [x + .03, h * .9], [x, h], [x - .03, h * .9]]); }); g.P([[-.06, .42], [.06, .42], [.03, 1.4], [0, 1.5], [-.03, 1.4]]); } },
    { ja: 'イースター島（チリ）・モアイ', en: 'Moai, Easter Island, Chile', d(g, ctx) { g.R(-1.1, 0, 2.2, .06); [-.75, -.3, .15, .6].forEach((x, i) => { const h = .55 + (i % 2) * .08; g.P([[x - .12, .06], [x + .12, .06], [x + .12, h * .7], [x + .1, h], [x - .1, h], [x - .13, h * .7]]); ctx.save(); ctx.globalCompositeOperation = 'destination-out'; g.R(x - .07, h * .72, .05, .03); g.R(x + .02, h * .72, .05, .03); ctx.restore(); }); } },
    { ja: 'ウィルトシャー（イギリス）・ストーンヘンジ', en: 'Stonehenge, Wiltshire, UK', d(g) { [[-.75, .3], [-.35, .34], [.05, .32], [.45, .3]].forEach(([x, h]) => { g.R(x, 0, .08, h); g.R(x + .2, 0, .08, h); g.R(x - .02, h, .32, .06); }); g.R(.85, 0, .07, .22); } },
    { ja: 'シェムリアップ（カンボジア）・アンコール・ワット', en: 'Angkor Wat, Siem Reap, Cambodia', d(g) { g.R(-.9, 0, 1.8, .12); g.R(-.7, .12, 1.4, .12); [[-.55, .24, .38], [-.28, .24, .5], [0, .24, .7], [.28, .24, .5], [.55, .24, .38]].forEach(([x, y, h]) => g.P([[x - .1, y], [x + .1, y], [x + .06, y + h * .6], [x + .02, y + h], [-.02 + x, y + h], [x - .06, y + h * .6]])); } },
    { ja: 'リオデジャネイロ（ブラジル）・コルコバードのキリスト像', en: 'Christ the Redeemer, Rio de Janeiro, Brazil', d(g) { g.P([[-1.3, 0], [-.5, .3], [-.12, .82], [.15, .78], [.6, .35], [1.3, 0]]); g.R(-.02, .82, .04, .16); g.R(-.16, .93, .32, .03); g.E(0, 1.0, .02, .025); } },
    { ja: 'キンデルダイク（オランダ）・風車群', en: 'Windmills of Kinderdijk, Netherlands', d(g, ctx, X, Y, U, t) { [[-.7, .9], [0, 1], [.7, .85]].forEach(([x, s]) => { g.P([[x - .09 * s, 0], [x + .09 * s, 0], [x + .05 * s, .45 * s], [x - .05 * s, .45 * s]]); g.P([[x - .06 * s, .45 * s], [x + .06 * s, .45 * s], [x, .54 * s]]); for (let k = 0; k < 4; k++) { const a = t * .4 * s + k * Math.PI / 2; g.L(x, .47 * s, x + Math.cos(a) * .32 * s, .47 * s + Math.sin(a) * .32 * s, .025); } }); } },
    { ja: '広島（日本）・厳島神社の大鳥居', en: 'Great Torii of Itsukushima, Hiroshima, Japan', d(g, ctx) { ctx.fillStyle = 'rgba(150,40,30,.9)'; g.R(-.32, 0, .06, .62); g.R(.26, 0, .06, .62); g.R(-.36, .5, .72, .04); g.P([[-.48, .62], [.48, .62], [.42, .7], [-.42, .7]]); g.R(-.03, .54, .06, .08); } },
    { ja: 'ツェルマット（スイス）・マッターホルン', en: 'Matterhorn, Zermatt, Switzerland', d(g, ctx) { g.P([[-1.2, 0], [-.4, .5], [-.05, 1.05], [.08, .98], [.25, .7], [1.2, 0]]); ctx.fillStyle = 'rgba(240,240,250,.45)'; g.P([[-.05, 1.05], [.08, .98], [.15, .82], [0, .84], [-.15, .78]]); } },
    { ja: 'ノーザンテリトリー（オーストラリア）・ウルル', en: 'Uluru, Northern Territory, Australia', d(g, ctx) { ctx.fillStyle = 'rgba(120,40,20,.95)'; g.P([[-1.1, 0], [-.9, .28], [-.6, .34], [.4, .36], [.85, .3], [1.1, 0]]); } },
    { ja: '北京（中国）・万里の長城', en: 'Great Wall of China, Beijing', d(g) { g.P([[-1.5, 0], [-1.5, .2], [-.9, .35], [-.5, .25], [0, .45], [.5, .3], [1, .5], [1.5, .3], [1.5, 0]]); [[-.9, .35], [0, .45], [1, .5]].forEach(([x, y]) => g.R(x - .07, y - .05, .14, .16)); } },
    { ja: 'パリ（フランス）・凱旋門', en: 'Arc de Triomphe, Paris, France', d(g) { g.R(-.4, 0, .8, .62); g.R(-.43, .62, .86, .08); g.cut(() => { g.R(-.12, 0, .24, .3); g.E(0, .3, .12, .14); }); } },
    { ja: 'アテネ（ギリシャ）・パルテノン神殿', en: 'Parthenon, Athens, Greece', d(g) { g.P([[-1, 0], [-.6, .22], [.6, .22], [1, 0]]); g.R(-.55, .22, 1.1, .04); g.cols(-.5, .5, .26, .3, 8, .05); g.R(-.56, .56, 1.12, .05); g.P([[-.56, .61], [.56, .61], [0, .74]]); } },
    { ja: 'イスタンブール（トルコ）・アヤソフィア', en: 'Hagia Sophia, Istanbul, Türkiye', d(g) { g.R(-.55, 0, 1.1, .36); g.D(0, .36, .32); g.D(-.32, .36, .14); g.D(.32, .36, .14); for (const x of [-.75, -.62, .62, .75]) { g.R(x - .02, 0, .04, .85); g.P([[x - .025, .85], [x + .025, .85], [x, .97]]); } } },
    { ja: '京都（日本）・金閣寺', en: 'Kinkaku-ji, Kyoto, Japan', d(g, ctx) { ctx.fillStyle = 'rgba(150,110,30,.95)'; g.R(-.3, 0, .6, .18); g.P([[-.42, .18], [.42, .18], [.32, .24], [-.32, .24]]); g.R(-.25, .24, .5, .14); g.P([[-.36, .38], [.36, .38], [.26, .44], [-.26, .44]]); g.R(-.16, .44, .32, .12); g.P([[-.26, .56], [.26, .56], [0, .7]]); } },
    { ja: '兵庫（日本）・姫路城', en: 'Himeji Castle, Hyogo, Japan', d(g, ctx) { g.P([[-.9, 0], [-.5, .2], [.5, .2], [.9, 0]]); ctx.fillStyle = 'rgba(215,215,220,.92)'; let y = .2; [[.62, .14], [.5, .13], [.4, .12], [.3, .11], [.2, .12]].forEach(([w, h]) => { g.R(-w / 2, y, w, h); g.P([[-w / 2 - .06, y + h], [w / 2 + .06, y + h], [w / 2 - .04, y + h + .05], [-w / 2 + .04, y + h + .05]]); y += h + .05; }); } },
    { ja: 'ベルリン（ドイツ）・ブランデンブルク門', en: 'Brandenburg Gate, Berlin, Germany', d(g) { g.R(-.55, 0, 1.1, .05); g.cols(-.5, .5, .05, .45, 6, .05); g.R(-.58, .5, 1.16, .1); g.R(-.15, .6, .3, .06); g.P([[-.1, .66], [.12, .66], [.08, .78], [-.06, .74]]); } },
    { ja: 'トロント（カナダ）・CNタワー', en: 'CN Tower, Toronto, Canada', d(g) { g.P([[-.12, 0], [.12, 0], [.04, 1.0], [-.04, 1.0]]); g.E(0, 1.02, .1, .05); g.R(-.03, 1.06, .06, .12); g.L(0, 1.18, 0, 1.6, .012); g.lit(0, 1.02, .015); } },
    { ja: 'ユカタン（メキシコ）・チチェン・イッツァ', en: 'Chichén Itzá, Yucatán, Mexico', d(g) { let w = 1.3, y = 0; for (let i = 0; i < 8; i++) { g.R(-w / 2, y, w, .065); y += .065; w -= .13; } g.R(-.12, y, .24, .12); g.cut(() => g.R(-.03, y, .06, .08)); } },
    { ja: 'クスコ（ペルー）・マチュ・ピチュ', en: 'Machu Picchu, Cusco, Peru', d(g) { g.P([[-1.3, 0], [-.6, .2], [-.2, .24], [.2, .3], [.45, .9], [.55, 1.02], [.7, .9], [.95, .4], [1.3, 0]]); for (let i = 0; i < 9; i++) g.R(-.7 + i * .11, .2 + (i % 3) * .015, .07, .05); } },
  ];
  const CITY = { ja: 'どこかの港町（名前は分かりません）', en: 'A harbor town somewhere (name unknown)', city: true };

  // ---- window：窓の外を通り過ぎる人 ----
  // 体は横を向いて歩いていくのに、頭だけはずっと正面＝見ている人のほうを向いたまま。
  // 見開いて少し飛び出した目、小さな瞳はこちらに固定され、まばたきはしない。歯をむき出した、顔の幅いっぱいの笑い。
  // 動きはコマ撮りのように少しかくかくして、歩幅もそろわない。ときどき長すぎるほど立ち止まり、首をゆっくりかしげる。
  // どの人も、この展示のためだけに考えた姿（参考にしたのは顔・雰囲気・動きの考え方だけ）。
  // 頭は一人ずつ、画素ごとに陰影と粒子をつけた画像に前もって描いておき（大きさごとにしまっておく）、瞳だけ毎回描く。
  const PEOPLE = ['salaryman', 'child', 'nurse', 'police', 'doll', 'sdf', 'hina', 'woman', 'elder'];
  const P3 = {
    salaryman: { k: 6.4, skin: '#d4b59c', hairC: '#1c1714', coat: '#2e323d', pants: '#24272f', shoe: '#14100e', teeth: '#e4dccb', gum: '#7c3238', glasses: true },
    child: { k: 4.6, skin: '#e2c4ac', hairC: '#1a1310', coat: '#c7a12c', pants: '#23304e', shoe: '#5a1c1c', teeth: '#f0ebe0', gum: '#9a4048', kid: true },
    nurse: { k: 6.6, skin: '#dcc4b4', hairC: '#2a1c16', coat: '#9fc2b8', pants: '#8fb3aa', shoe: '#e9e6e0', teeth: '#ece6d8', gum: '#8c3a44' },
    police: { k: 6.5, skin: '#cfae94', hairC: '#16120f', coat: '#1d2a43', pants: '#1a2438', shoe: '#0d0b0b', teeth: '#e0d8c4', gum: '#74303a' },
    doll: { k: 4.3, skin: '#efe7dc', hairC: '#d6b25c', coat: '#e2a0b8', pants: '#f4eef0', shoe: '#1a1214', teeth: '#f6f3ec', gum: '#c06a7a', kid: true, doll: true },
    sdf: { k: 6.5, skin: '#c9a88c', hairC: '#1b1812', coat: '#4c5a39', pants: '#465336', shoe: '#1c1a14', teeth: '#ddd3bd', gum: '#6e3036' },
    hina: { k: 4.5, skin: '#f2ede6', hairC: '#0f0b0c', coat: '#a3283a', pants: '#2a1a1a', shoe: '#2a1a1a', teeth: '#f4efe4', gum: '#a8404c', kid: true, doll: true },
    woman: { k: 6.7, skin: '#ddbfa6', hairC: '#3a2014', coat: '#a82a6a', pants: '#2a2028', shoe: '#1a1012', teeth: '#e8e1d2', gum: '#8a3442' },
    elder: { k: 6.0, skin: '#cfb09a', hairC: '#d8d6d4', coat: '#6a6672', pants: '#4a4650', shoe: '#1c1816', teeth: '#d8c9a0', gum: '#6a3436', old: true },
  };
  const R3P = { heads: new Map(), hatch: null, sc: null };
  const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // --- forest：もっと美しく、色あざやかな花 ---
  // 花びらを3重（外・中・内）に重ね、1枚ずつ「付け根の深い色 → 中ほどの鮮やかな色 → 先の淡い色」の階調、
  // 付け根の蜜標（細い筋）、葉脈、光に透ける薄い縁、重なりの影、湿ったつやをつける。真ん中には、しべ（花糸と葯）と雌しべ。
  // 形は4種：丸い花びら（round）／とがった星形（star）／縁がちぢれたフリル（frill）／先にきれこみのあるハート（notch）。
  const r4d_hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const r4d_FLOWERS = [
    // [形, 花びらの数, 付け根, 中ほど, 先, しべ, 縁のフリル]
    ['round', 6, '#4a0028', '#ff2a8c', '#ffd2ea', '#ffd84a'],
    ['star', 6, '#7a1400', '#ff6418', '#ffe25a', '#5a1a08'],
    ['notch', 5, '#160a5a', '#5b3cff', '#d6dcff', '#fff2a0'],
    ['frill', 8, '#3a0008', '#d8102c', '#fff0f2', '#ffe070'],
    ['round', 7, '#003a48', '#0fc8be', '#e6fff6', '#fff4b0'],
    ['star', 5, '#ffb400', '#b23ce6', '#f6ccff', '#ffe866'],
    ['frill', 9, '#7a1428', '#ff6870', '#ffe0cc', '#ffd040'],
    ['notch', 6, '#2a4a00', '#d8ec20', '#fffff0', '#ff8a1a'],
    ['round', 5, '#04205a', '#2a8cff', '#c8f4ff', '#ffffff'],
    ['star', 8, '#5a0034', '#ff3ab0', '#fff6fb', '#ffcf3a'],
    ['frill', 7, '#5a2a00', '#ffa21a', '#fff4c8', '#8a2a08'],
    ['notch', 8, '#3a0a4a', '#ee80ff', '#ffffff', '#ffe060'],
  ];
  function r4d_makeFlower(spec, idx) {
    const S = 256, c = D.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d'), id = x.createImageData(S, S), px = id.data;
    const [shape, n, c0, c1, c2, cs] = spec, A0 = r4d_hex(c0), A1 = r4d_hex(c1), A2 = r4d_hex(c2), AS = r4d_hex(cs);
    const mix = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k, u[2] + (v[2] - u[2]) * k];
    const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + idx * 17.3) * 43758.5453; return v - Math.floor(v); };
    const L = [-0.48, -0.62, 0.62], Ln = Math.hypot(...L); L[0] /= Ln; L[1] /= Ln; L[2] /= Ln;
    // 層：内側ほど短く、少し回して重ねる。p0/p1 は花びらの幅の形（付け根の細さ／先の丸さ）
    const P0 = shape === 'star' ? 0.55 : 0.7, P1 = shape === 'star' ? 1.25 : shape === 'round' ? 0.42 : 0.55;
    const norm = Math.pow(P0, P0) * Math.pow(P1, P1) / Math.pow(P0 + P1, P0 + P1);
    const LAY = [
      { n, rot: 0, len: 0.98, wd: shape === 'star' ? 0.3 : 0.44, cup: 0.25, lift: 0 },
      { n, rot: Math.PI / n, len: 0.76, wd: shape === 'star' ? 0.27 : 0.4, cup: 0.45, lift: 0.18 },
      { n: Math.max(4, n - 1), rot: 0.4, len: 0.5, wd: shape === 'star' ? 0.26 : 0.42, cup: 0.8, lift: 0.4 },
    ];
    const step = (l) => TAU / l.n;
    // 花びら1枚の中か：(xx, yy) は花びらの軸に沿った座標（xx：付け根 0 → 先 1）
    const hw = (xx, k) => {
      if (xx <= 0 || xx >= 1) return 0;
      let w = Math.pow(xx, P0) * Math.pow(1 - xx, P1) / norm;
      if (shape === 'frill') w *= 1 + 0.07 * Math.sin(xx * 31 + k * 2.1) + 0.04 * Math.sin(xx * 67 + k);
      return w;
    };
    const inPetal = (r, a, l, li, k) => {
      const ca = l.rot + k * step(l), d = Math.atan2(Math.sin(a - ca), Math.cos(a - ca));
      const xx = r * Math.cos(d) / l.len, yy = r * Math.sin(d) / l.len;
      let tipCut = 1;
      if (shape === 'frill') tipCut = 1 - 0.05 * (0.5 + 0.5 * Math.sin(yy * 17 + k * 1.7)) - 0.035 * (0.5 + 0.5 * Math.sin(yy * 41 + k * 3.1));
      if (shape === 'notch') tipCut = 1 - 0.16 * Math.max(0, 1 - Math.abs(yy) / 0.11);
      if (xx >= tipCut) return null;
      const w = hw(xx / tipCut, k) * l.wd; if (w <= 0) return null;
      const yn = yy / w; if (Math.abs(yn) >= 1) return { out: Math.abs(yy) - w, xx, yy, w };
      return { xx, yn, w, k, d, ca, edge: Math.min((1 - Math.abs(yn)) * w, (tipCut - xx) * 0.6) * l.len };
    };
    const NST = 16 + (idx % 3) * 6, RC = 0.09, RS = 0.2;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u = (i - S / 2 + 0.5) / (S * 0.5), v = (j - S / 2 + 0.5) / (S * 0.5), r = Math.hypot(u, v), a = Math.atan2(v, u), o = (j * S + i) * 4;
      // 雌しべと花糸・葯（花の真ん中）
      if (r < RC) {
        const nz = Math.sqrt(Math.max(0, 1 - (r / RC) ** 2)), dif = Math.max(0, (u / RC) * L[0] * 0.7 + (v / RC) * L[1] * 0.7 + nz * L[2]);
        const gr = hs(Math.floor(u * 90), Math.floor(v * 90)) > 0.5 ? 1 : 0.7, base = mix([255, 250, 210], AS, 0.4 + 0.5 * r / RC);
        const lit = (0.35 + 0.8 * dif) * gr, sp = Math.pow(Math.max(0, dif), 18) * 90;
        px[o] = Math.min(255, base[0] * lit + sp); px[o + 1] = Math.min(255, base[1] * lit + sp); px[o + 2] = Math.min(255, base[2] * lit + sp * 0.8); px[o + 3] = 255; continue;
      }
      if (r < RS + 0.03) {
        const f = a / TAU * NST, kf = Math.round(f), da = Math.abs(f - kf) * TAU / NST * r, len = RS * (0.82 + 0.3 * hs(kf, 4.4));
        const ar = Math.hypot(r * Math.cos(a - kf * TAU / NST) - len, da);
        if (ar < 0.022) { // 葯：花粉の粒
          const nz = Math.sqrt(Math.max(0, 1 - (ar / 0.022) ** 2)), lit = 0.45 + 0.7 * nz, g2 = hs(i, j) > 0.4 ? 1 : 0.78;
          px[o] = Math.min(255, AS[0] * lit * g2 + 40 * nz); px[o + 1] = Math.min(255, AS[1] * lit * g2 + 34 * nz); px[o + 2] = Math.min(255, AS[2] * lit * g2 + 20 * nz); px[o + 3] = 255; continue;
        }
        if (da < 0.006 && r < len) { const k2 = r / len; const col = mix([255, 245, 225], A1, 0.25 + 0.3 * k2); px[o] = col[0] * 0.9; px[o + 1] = col[1] * 0.9; px[o + 2] = col[2] * 0.9; px[o + 3] = 255; continue; }
      }
      // 花びら：内側の層から順に調べ、最初に当たった花びらが見える。同じ層では、らせん状に次の花びらが上に重なる
      let hit = null, li = -1, shade = 1;
      for (let q = LAY.length - 1; q >= 0 && !hit; q--) {
        const l = LAY[q], k0 = Math.round((a - l.rot) / step(l));
        let best = null;
        for (let dk = -1; dk <= 1; dk++) { const h2 = inPetal(r, a, l, q, k0 + dk); if (h2 && h2.yn !== undefined && (!best || h2.yn < best.yn)) best = h2; }
        if (best) { hit = best; li = q;
          // 上に重なる花びら（同じ層の隣・ひとつ内側の層）の影
          for (let dk = -1; dk <= 1; dk++) { const h3 = inPetal(r, a, l, q, k0 + dk); if (h3 && h3.out !== undefined && h3.out < 0.05) shade = Math.min(shade, 0.6 + 0.4 * h3.out / 0.05); }
          if (q < LAY.length - 1) { const l2 = LAY[q + 1], k2 = Math.round((a - l2.rot) / step(l2)); for (let dk = -1; dk <= 1; dk++) { const h4 = inPetal(r, a, l2, q + 1, k2 + dk); if (h4 && h4.out !== undefined && h4.out < 0.07) shade = Math.min(shade, 0.5 + 0.5 * h4.out / 0.07); } }
          if (r < RS * 1.25) shade *= 0.7 + 0.3 * smst(RC, RS * 1.25, r); // しべの影
        }
      }
      if (!hit) continue;
      const l = LAY[li], xx = hit.xx, yn = hit.yn;
      // 形の高さ（反りかえる縁・中央の折り目・おわん形）から法線を作る
      const zf = (X, Y) => l.cup * Math.sin(Math.PI * Math.min(1, X)) * 0.35 + 0.5 * Y * Y * X * (0.4 + l.lift) - 0.08 * (1 - Math.abs(Y)) * X + l.lift * (1 - X) * 0.3;
      const e1 = 0.02, dzx = (zf(xx + e1, yn) - zf(xx - e1, yn)) / (2 * e1 * l.len), dzy = (zf(xx, yn + e1) - zf(xx, yn - e1)) / (2 * e1 * hit.w * l.len);
      const ca = Math.cos(hit.ca), sa = Math.sin(hit.ca);
      let nx = -(dzx * ca - dzy * sa), ny = -(dzx * sa + dzy * ca), nzz = 1; const nl = Math.hypot(nx, ny, nzz); nx /= nl; ny /= nl; nzz /= nl;
      const dif = Math.max(0, nx * L[0] + ny * L[1] + nzz * L[2]), wrap = (dif + 0.35) / 1.35;
      const hv = [L[0], L[1], L[2] + 1], hl = Math.hypot(...hv), spec = Math.pow(Math.max(0, (nx * hv[0] + ny * hv[1] + nzz * hv[2]) / hl), 36);
      // 色：付け根の深い色 → 中ほど → 先の淡い色。内側の花びらほど付け根の色が濃く広い
      const t = clamp(xx * (1 + 0.12 * (2 - li)) - 0.05, 0, 1);
      let col = t < 0.3 ? mix(A0, A1, smst(0, 0.3, t)) : mix(A1, A2, 0.75 * smst(0.62, 1, t));
      // 蜜標：付け根から伸びる細い筋
      const guide = Math.pow(Math.max(0, Math.cos(yn * (5 + (idx % 3) * 2) * Math.PI)), 6) * (1 - smst(0.1, 0.5, xx)) * 0.55;
      col = mix(col, A0.map((q2) => q2 * 0.55), guide);
      // 葉脈と、花びらのきめ
      const vein = 0.94 + 0.06 * Math.cos(yn * 14 + Math.sin(xx * 9 + hit.k) * 1.4) + 0.03 * (hs(Math.floor(xx * 80), Math.floor(yn * 30) + hit.k) - 0.5);
      // 光に透ける薄い縁（逆光の明るさ）、先ほど透ける
      const thin = Math.pow(1 - Math.min(1, hit.edge * 14), 2) * 0.5 + Math.pow(xx, 4) * 0.25;
      const lit = (0.24 + 0.9 * wrap) * vein * shade;
      const glow = mix(A2, [255, 255, 255], 0.3);
      for (let q = 0; q < 3; q++) px[o + q] = Math.min(255, col[q] * lit + (glow[q] * 0.5 + col[q] * 0.5) * thin * 0.4 + spec * 80);
      px[o + 3] = 255 * clamp(hit.edge * S * 0.5, 0, 1);
    }
    x.putImageData(id, 0, 0);
    return c;
  }
  // 濁った花：同じ形のまま、色を抜いて黄土と茶にくすませ、縁を枯らす
  function r4d_sickFlower(src) {
    const S = src.width, c = D.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d'); x.drawImage(src, 0, 0);
    const id = x.getImageData(0, 0, S, S), p = id.data;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const o = (j * S + i) * 4; if (!p[o + 3]) continue;
      const l = (p[o] * 0.3 + p[o + 1] * 0.55 + p[o + 2] * 0.15), r = Math.hypot(i - S / 2, j - S / 2) / (S / 2), sp = hsh(Math.floor(i / 5), Math.floor(j / 5)) < 0.12 ? 0.55 : 1;
      const k = 0.65 + 0.35 * r;
      p[o] = l * (0.78 - 0.1 * r) * sp; p[o + 1] = l * (0.72 - 0.16 * r) * sp; p[o + 2] = l * (0.38 - 0.1 * r) * sp; p[o + 3] = p[o + 3] * (1 - 0.15 * k * (hsh(i, j) < 0.1 ? 1 : 0));
    }
    x.putImageData(id, 0, 0);
    return c;
  }

  // --- forest: 写実の蛇---
  // 体は「頭が通った道を、体がそのままなぞる」動き（先頭に続く）。横うねりの S 字は地面に残り、体がその上をすべっていく。
  // 鱗の帯（背の鱗・腹の大きな板・斑紋）を前もって1画素ずつ作り、光の向き16通りぶんの陰影を焼いておく。
  // 描くときは、背骨の点ごとに帯を切り取って並べ、なめらかな輪郭で切り抜く。頭も同じように、光の向き12通りぶんを焼いておく。
  const SNK = { strip: null, ghost: null, head: null, headG: null, NV: 16, NH: 12, LS: 1400, WS: 96, HWp: 320, HHp: 224 };
  const smst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // 体の太さ：首は細く、胴の前半がいちばん太く、尾は短く急に細くなる（まむしに近い、ずんぐりした体つき）
  function snTaper(u) { return (0.6 + 0.4 * smst(0, 0.14, u)) * (1 - 0.42 * smst(0.42, 0.84, u)) * (1 - 0.93 * Math.pow(smst(0.78, 1, u), 0.85)); }
  const SN_COL = { gd: [0.3, 0.27, 0.165], gf: [0.41, 0.355, 0.235], core: [0.125, 0.078, 0.05], line: [0.03, 0.024, 0.019], rim: [0.56, 0.5, 0.36], spot: [0.1, 0.068, 0.048], ven: [0.62, 0.58, 0.45] };
  // 斑紋：背には砂時計形の濃い鞍形の斑（黒い縁と淡い縁取り）、脇腹には小さな斑点。尾の先は暗く帯になる
  function snPattern(s, phi, u) {
    const P = 5.4, k = Math.round(s / P), c = k * P + (hsh(k, 3.1) - 0.5) * 1.1, ap = Math.abs(phi);
    const hl = 1.65 - 1.15 * smst(0.15, 1.05, ap) + 0.3 * (hsh(k, Math.floor(ap * 3)) - 0.5) + 0.25 * Math.sin(phi * 5 + k);
    const dd = Math.abs(s - c + 0.3 * Math.sin(phi * 3.2 + k * 1.7)) / Math.max(0.35, hl);
    let col = SN_COL.gd.map((g, i) => g + (SN_COL.gf[i] - g) * smst(0.35, 1.45, ap));
    const mot = 0.85 + 0.3 * (Math.sin(s * 0.9 + phi * 2.1) * Math.sin(s * 0.37 - phi * 3.3) * 0.5 + 0.5); col = col.map((g) => g * mot);
    // 斑の縁を、くっきりした黒い線ではなく、にじむように（切れ目のように見えて安っぽかったので）
    const mix = (a, b, t) => a.map((g, i) => g + (b[i] - g) * t);
    const wa = 1 - smst(1.02, 1.4, ap), wd = (1 - smst(0.62, 1.08, dd + 0.12 * (hsh(k, Math.floor(phi * 7 + 9)) - 0.5))) * wa;
    col = mix(col, SN_COL.core.map((g) => g * (0.85 + 0.3 * smst(0, 0.8, dd))), wd);
    col = mix(col, SN_COL.line, 0.45 * wa * Math.exp(-Math.pow((dd - 0.9) / 0.14, 2)));
    col = mix(col, SN_COL.rim, 0.35 * wa * Math.exp(-Math.pow((dd - 1.12) / 0.13, 2)));
    let dark = wd > 0.5 ? 1 : 0;
    const c2 = c + P * 0.5 + (hsh(k, 8.3) - 0.5) * 0.8, sd = Math.min(Math.hypot((s - c2) / 0.9, (ap - 1.32) / 0.2), Math.hypot((s - c) / 0.7, (ap - 1.62) / 0.14));
    const ws = (1 - smst(0.45, 1.1, sd)) * (1 - wd); if (ws > 0.01) { col = mix(col, SN_COL.spot, ws); if (ws > 0.5) dark = 1; }
    if (u > 0.82) { const b = smst(0.82, 0.95, u); col = col.map((g) => g * (1 - 0.45 * b)); if (Math.sin(s * 1.6) > 0.55) col = col.map((g) => g * (1 - 0.4 * b)); }
    return [col, dark];
  }
  function snCanvas(w, h) { const c = D.createElement('canvas'); c.width = w; c.height = h; return c; }
  function makeSnakeStrip() {
    const LS = SNK.LS, WS = SNK.WS, N = LS * WS, DPHI = 3.5 / 25;
    const alb = new Float32Array(N * 3), hg = new Float32Array(N), gls = new Float32Array(N), ao = new Float32Array(N), ghost = new Float32Array(N * 2);
    const sCol = new Float32Array(LS); let acc = 0; const rowPx = WS * 0.12;
    for (let i = 0; i < LS; i++) { sCol[i] = acc; acc += 1 / (rowPx * Math.max(0.16, snTaper(i / LS))); }
    const PS = new Float32Array(WS), PH = new Float32Array(WS);
    for (let j = 0; j < WS; j++) { const v = (j + 0.5) / WS * 2 - 1; PS[j] = Math.asin(clamp(v * 0.995, -1, 1)); PH[j] = PS[j] * 1.95 / (Math.PI / 2); }
    for (let i = 0; i < LS; i++) {
      const s = sCol[i], u = i / LS;
      for (let j = 0; j < WS; j++) {
        const o = j * LS + i, phi = PH[j];
        if (Math.abs(phi) > 1.74) { // 腹の大きな板：横に長く、後ろの縁が少し浮く。つやが強い
          const fs = s - Math.floor(s), k = Math.floor(s);
          hg[o] = 0.35 + 0.65 * Math.pow(fs, 0.55); ao[o] = 0.6 + 0.4 * smst(0, 0.25, fs);
          const tone = 0.9 + 0.12 * hsh(k, 2.2) - 0.25 * smst(1.74, 1.95, Math.abs(phi));
          const fl = hsh(Math.floor(s * 6), Math.floor(phi * 20)) < 0.12 ? 0.75 : 1;
          for (let q = 0; q < 3; q++) alb[o * 3 + q] = SN_COL.ven[q] * tone * fl;
          gls[o] = 1.25; ghost[o * 2] = 0.28 + 0.18 * (1 - smst(0, 0.18, fs)); ghost[o * 2 + 1] = 0.2;
          continue;
        }
        // 背の鱗：前の鱗の後ろの縁が、次の鱗の付け根に重なる（いちばん前の鱗が見える）。真ん中に稜（キール）
        // 鱗はひし形に並ぶ：隣の列（横の並び）は、縦に半分ずれる
        const b0 = Math.round(phi / DPHI); let bc = 1e9, bd = 9, bds = 0, bdp = 0, ba = 0, bb = 0, nd = 9, nds = 0, ndp = 0;
        for (let db = -2; db <= 2; db++) {
          const b = b0 + db, off = (b & 1) * 0.5, a0 = Math.floor(s - off);
          for (let da = -1; da <= 1; da++) {
            const a = a0 + da, cs = a + 0.5 + off, cp = b * DPHI, ds = s - cs, dp = (phi - cp) / DPHI;
            const ex = ds < 0 ? ds / 0.72 : ds / 0.8, ey = dp / (1.08 - 0.3 * Math.max(0, ds)), d = ex * ex + ey * ey;
            if (d < nd) { nd = d; nds = ds; ndp = dp; }
            if (d < 1 && (cs < bc - 1e-6 || (Math.abs(cs - bc) < 1e-6 && d < bd))) { bc = cs; bd = d; bds = ds; bdp = dp; ba = a; bb = b; }
          }
        }
        if (bc > 1e8) { bd = nd; bds = nds; bdp = ndp; bc = s; }
        const keel = 0.28 * Math.max(0, 1 - Math.abs(bdp) / 0.2) * smst(-0.6, 0.3, bds) * (1 - smst(0.55, 0.85, bds)) * (1 - smst(1.1, 1.6, Math.abs(phi)));
        const lat = 1 - smst(0.55, 1.0, Math.abs(bdp));
        hg[o] = (0.2 + 0.8 * smst(-0.78, 0.8, bds)) * Math.sqrt(Math.max(0, 1 - bd * 0.85)) * (0.55 + 0.45 * lat) + keel;
        ao[o] = (0.5 + 0.5 * smst(-0.78, -0.15, bds)) * (0.72 + 0.28 * lat);
        const cpp = phi - bdp * DPHI * 0.7, spp = s - bds * 0.7;
        const [col] = snPattern(spp, cpp, u);
        const vary = 0.86 + 0.26 * hsh(ba + 0.3, bb + 0.7), fleck = hsh(ba * 1.3, bb * 2.1) < 0.07 ? 0.62 : 1;
        const tip = 1 - 0.18 * smst(0.45, 0.85, bds);
        for (let q = 0; q < 3; q++) alb[o * 3 + q] = col[q] * vary * fleck * tip;
        gls[o] = 0.85 + 0.3 * smst(0, 0.6, bds);
        ghost[o * 2] = 0.22 + 0.55 * smst(0.75, 1, bd) + 0.2 * keel; ghost[o * 2 + 1] = 1 - col[0] * 1.6;
      }
    }
    const strips = [];
    const nrm = (o, i, j) => { // 円柱の法線に、鱗の凹凸を足す
      const hx = (hg[j * LS + Math.min(LS - 1, i + 1)] - hg[j * LS + Math.max(0, i - 1)]) * 0.5, hy = (hg[Math.min(WS - 1, j + 1) * LS + i] - hg[Math.max(0, j - 1) * LS + i]) * 0.5;
      const ps = PS[j]; let nx = -hx * 1.15, ny = Math.sin(ps) - hy * 1.15 * Math.cos(ps), nz = Math.cos(ps); const l = Math.hypot(nx, ny, nz); return [nx / l, ny / l, nz / l];
    };
    const NRM = new Float32Array(N * 3);
    for (let j = 0; j < WS; j++) for (let i = 0; i < LS; i++) { const o = j * LS + i, n = nrm(o, i, j); NRM[o * 3] = n[0]; NRM[o * 3 + 1] = n[1]; NRM[o * 3 + 2] = n[2]; }
    for (let vI = 0; vI < SNK.NV; vI++) {
      const al = vI / SNK.NV * TAU, Lx0 = Math.cos(al) * 0.62, Ly0 = Math.sin(al) * 0.62, Lz0 = 0.76, Ll = Math.hypot(Lx0, Ly0, Lz0), Lx = Lx0 / Ll, Ly = Ly0 / Ll, Lz = Lz0 / Ll;
      const Hx = Lx, Hy = Ly, Hz = Lz + 1, Hl = Math.hypot(Hx, Hy, Hz);
      const c = snCanvas(LS, WS), x = c.getContext('2d'), id = x.createImageData(LS, WS), px = id.data;
      for (let o = 0; o < N; o++) {
        const nx = NRM[o * 3], ny = NRM[o * 3 + 1], nz = NRM[o * 3 + 2];
        const nl = nx * Lx + ny * Ly + nz * Lz, wrap = clamp((nl + 0.28) / 1.28, 0, 1);
        const nh = Math.max(0, (nx * Hx + ny * Hy + nz * Hz) / Hl), sp = (Math.pow(nh, 48) * 0.72 + Math.pow(nh, 10) * 0.08) * gls[o];
        const edge = 0.5 + 0.5 * smst(0, 0.4, nz), amb = 0.16 + 0.12 * nz, lit = (amb + 0.92 * wrap) * ao[o] * edge * 0.66;
        const fr = Math.pow(1 - Math.max(0, nz), 3) * 0.1;
        px[o * 4] = Math.min(255, (alb[o * 3] * lit + sp * 0.95 + fr * 0.6) * 255);
        px[o * 4 + 1] = Math.min(255, (alb[o * 3 + 1] * lit + sp * 0.93 + fr * 0.7) * 255);
        px[o * 4 + 2] = Math.min(255, (alb[o * 3 + 2] * lit + sp * 0.86 + fr * 0.8) * 255);
        px[o * 4 + 3] = 255;
      }
      x.putImageData(id, 0, 0); strips.push(c);
    }
    // 脱け殻：半ば透ける、乳白色の薄い皮。鱗の縁と、模様の名残りだけがうっすら残る
    const gc = snCanvas(LS, WS), gx = gc.getContext('2d'), gid = gx.createImageData(LS, WS), gp = gid.data;
    for (let o = 0; o < N; o++) {
      const nz = NRM[o * 3 + 2], ny = NRM[o * 3 + 1], lit = 0.75 + 0.3 * clamp(-ny * 0.6 + nz * 0.5, -1, 1), e = ghost[o * 2], pd = clamp(ghost[o * 2 + 1], 0, 1);
      const v = (0.86 - 0.22 * e - 0.1 * pd) * lit;
      gp[o * 4] = Math.min(255, v * 240); gp[o * 4 + 1] = Math.min(255, v * 232); gp[o * 4 + 2] = Math.min(255, v * 212);
      gp[o * 4 + 3] = 255 * clamp(0.3 + 0.5 * e + 0.12 * pd + 0.3 * (1 - smst(0.1, 0.5, nz)), 0, 0.92);
    }
    gx.putImageData(gid, 0, 0);
    SNK.strip = strips; SNK.ghost = gc;
  }
  // 頭：上から斜めに見た、横に張った三角の頭。頭頂の細かな稜のある鱗、目の上の大きな板、鼻先の板、上唇の板、
  // 鼻孔、目と鼻のあいだの熱を感じる孔（ピット）、まぶたのない目と縦長の瞳、目から顎へ流れる暗い帯
  function headW(x) { // 首 → 顎の角で大きく張り → 鼻先へ丸くすぼまる（上から見た、まむしのような三角の頭）
    const t = (x + 1) / 2;
    if (t < 0.24) return lerp(0.42, 1, Math.pow(smst(0, 0.24, t), 0.8));
    const k = (t - 0.24) / 0.76;
    return Math.pow(Math.max(0, 1 - Math.pow(k, 2.3)), 0.55) * (1 - 0.18 * k) - 0.03 * Math.exp(-Math.pow((x - 0.45) / 0.12, 2));
  }
  function makeSnakeHead() {
    const HW = SNK.HWp, HH = SNK.HHp, N = HW * HH;
    const alb = new Float32Array(N * 3), hz = new Float32Array(N), gls = new Float32Array(N), ao = new Float32Array(N), am = new Float32Array(N), eyeM = new Float32Array(N), gh = new Float32Array(N);
    const segD = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };
    for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) {
      const o = j * HW + i, x = (i + 0.5) / HW * 2 - 1, y = (j + 0.5) / HH * 2 - 1, w = headW(x);
      am[o] = clamp((w - Math.abs(y)) * HH * 0.5 / 1.2, 0, 1);
      if (am[o] <= 0) continue;
      const q = clamp(y / Math.max(w, 0.01), -1, 1), aq = Math.abs(q);
      let z = Math.pow(Math.max(0, 1 - q * q), 0.4) * (0.75 - 0.3 * smst(0.15, 1, x)) * (0.75 + 0.25 * smst(-1, -0.5, x));
      let col = [SN_COL.gd[0] * 0.92, SN_COL.gd[1] * 0.92, SN_COL.gd[2] * 0.9];
      col = col.map((g, k) => g + (SN_COL.gf[k] - g) * smst(0.55, 0.95, aq));
      let g = 0.9, a = 1, gs = 0.3;
      // 頭頂の小さな稜のある鱗
      { // 小さな鱗を、少しずつ形と位置をずらして敷く（いちばん近い中心の鱗が見える）
        const cx = 0.068, cy = 0.058, X = x / cx, Y = (q * w) / cy; let bd2 = 9, bdx = 0, bdy = 0, bk = 0;
        for (let ii = -1; ii <= 1; ii++) for (let jj = -1; jj <= 1; jj++) { const ix = Math.floor(X) + ii, iy = Math.floor(Y) + jj, k2 = hsh(ix * 1.7, iy * 2.3), ox = ix + 0.5 + (k2 - 0.5) * 0.6, oy = iy + 0.5 + (hsh(ix, iy * 1.3) - 0.5) * 0.6 + (ix & 1) * 0.5; const dx = X - ox, dy = Y - oy, dd = dx * dx * 1.2 + dy * dy; if (dd < bd2) { bd2 = dd; bdx = dx; bdy = dy; bk = k2; } }
        z += 0.022 * Math.max(0, 1 - bd2 * 2.2) + 0.008 * bdx; a = 0.88 + 0.12 * smst(0.55, 0.12, bd2); col = col.map((c) => c * (0.93 + 0.12 * bk)); gs = 0.15 + 0.35 * smst(0.5, 0.1, bd2); }
      // 鼻先の大きな板
      if (x > 0.5 && aq < 0.86) { const px = (x - 0.5) / 0.13, py = (q + 1) / 0.36, fx = px - Math.floor(px), fy = py - Math.floor(py), e = Math.min(fx, 1 - fx, fy, 1 - fy);
        z += 0.04 * smst(0, 0.25, e); a = 0.55 + 0.45 * smst(0, 0.12, e); g = 1.1; col = col.map((c) => c * 1.06); gs = 0.6 * smst(0.03, 0.15, e); }
      // 目の上の大きな板（眉のように張り出す）
      for (const sg of [-1, 1]) { const ex = (x - 0.16) / 0.19, ey = (q - sg * 0.58) / 0.24, d = ex * ex + ey * ey;
        if (d < 1) { z += 0.1 * Math.sqrt(1 - d); a = 0.6 + 0.4 * smst(1, 0.7, d); g = 1.25; gs = 0.7 * smst(1, 0.75, d); col = col.map((c) => c * 0.96); } }
      // 上唇の板：淡いクリーム色
      if (aq > 0.83 && x > -0.52) { const px = (x + 0.52) / 0.11, fx = px - Math.floor(px), e = Math.min(fx, 1 - fx);
        z -= 0.03; const cream = smst(0.83, 0.9, aq); col = col.map((c, k) => c + (SN_COL.ven[k] * 1.15 - c) * cream); a = Math.min(a, 0.55 + 0.45 * smst(0, 0.15, e)); g = 1.05; gs = 0.5 * smst(0.03, 0.18, e); }
      // 口の線
      if (x > -0.48 && aq > 0.925 && aq < 0.958) a *= 0.25;
      // 頭の後ろの暗い「へ」の字の斑と、小さな点
      { // 頭の後ろの、左右に分かれた暗い斑と、細かなまだら
        for (const sg of [-1, 1]) { const d = Math.hypot((x + 0.62) / 0.2, (q - sg * 0.38) / 0.26) + 0.25 * (Math.sin(x * 23 + q * 11) * 0.5); if (d < 0.8) col = SN_COL.core.map((c) => c * 1.15); else if (d < 0.95) col = col.map((c) => c * 0.4); }
        const mt = Math.sin(x * 17 + q * 5) * Math.sin(q * 13 - x * 7); col = col.map((c) => c * (0.9 + 0.12 * mt));
        if (hsh(Math.floor(x * 14), Math.floor(q * 9)) < 0.05 && aq < 0.7) col = col.map((c) => c * 0.6); }
      // 目から顎の角へ流れる暗い帯と、その上の細い淡い線
      for (const sg of [-1, 1]) { if (sg * q < 0) continue; const d = segD(x, aq, 0.12, 0.84, -0.62, 0.95);
        if (d < 0.085 && x < 0.24) col = SN_COL.line.map((c) => c * 1.6); else if (d < 0.12 && x < 0.2 && aq < 0.9) col = col.map((c, k) => c + (SN_COL.rim[k] * 1.25 - c) * 0.8); }
      // 鼻孔
      { const d = Math.hypot((x - 0.78) / 0.035, (aq - 0.6) / 0.07); if (d < 1.6) { a *= 0.35 + 0.65 * smst(0.7, 1.4, d); z -= 0.03 * (1 - smst(0.8, 1.6, d)); } }
      // 熱を感じる孔（ピット）：目と鼻孔のあいだの、低いところ
      { const d = Math.hypot((x - 0.5) / 0.045, (aq - 0.88) / 0.07); if (d < 1.7) { a *= 0.15 + 0.85 * smst(0.75, 1.5, d); z -= 0.05 * (1 - smst(0.8, 1.7, d)); col = col.map((c) => c * (0.9 + 0.3 * smst(1.2, 1.6, d))); } }
      // 目：まぶたがなく、丸く盛り上がる。金茶色の虹彩に黒いまだら、縦長の瞳。上は眉の板の影
      for (const sg of [-1, 1]) { const ex = (x - 0.2) / 0.125, ey = (q - sg * 0.79) / 0.2, d = Math.hypot(ex, ey);
        if (d < 1.12) {
          const rim = smst(0.86, 1.08, d);
          if (d < 1) {
            z += 0.13 * Math.sqrt(Math.max(0, 1 - d * d)); eyeM[o] = 1;
            const an = Math.atan2(ey, ex), st = 0.8 + 0.25 * Math.sin(an * 23 + sg) * Math.sin(an * 7 - 1.3) + 0.1 * hsh(Math.floor(an * 18), sg);
            let ic = [0.5 * st, 0.36 * st, 0.12 * st];
            if (hsh(Math.floor(ex * 9 + 20), Math.floor(ey * 9 + 20)) < 0.2) ic = ic.map((c) => c * 0.45);
            ic = ic.map((c) => c * (1 - 0.55 * smst(0.55, 0.98, d)));
            const slit = Math.abs(ex) - 0.14 * Math.sqrt(Math.max(0, 1 - ey * ey * 0.9));
            if (slit < 0.02) ic = ic.map((c) => c * clamp(0.06 + slit * 25, 0.04, 1));
            const brow = 1 - 0.7 * smst(0.0, -0.75, sg * ey);
            col = ic.map((c) => c * brow); g = 2.6; a = 1 - rim * 0.85; gs = 0;
          } else { a *= 0.25 + 0.75 * smst(1.0, 1.12, d); }
        } }
      const edge = smst(1, 0.72, aq);
      alb[o * 3] = col[0]; alb[o * 3 + 1] = col[1]; alb[o * 3 + 2] = col[2]; hz[o] = z; gls[o] = g; ao[o] = a * (0.55 + 0.45 * edge); gh[o] = gs;
    }
    const NRM = new Float32Array(N * 3);
    for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) {
      const o = j * HW + i; if (am[o] <= 0) continue;
      const hx = (hz[j * HW + Math.min(HW - 1, i + 1)] - hz[j * HW + Math.max(0, i - 1)]) * HW * 0.5 / 2.6, hy = (hz[Math.min(HH - 1, j + 1) * HW + i] - hz[Math.max(0, j - 1) * HW + i]) * HH * 0.5 / 2.6;
      let nx = -hx, ny = -hy, nzz = 1; const l = Math.hypot(nx, ny, nzz); NRM[o * 3] = nx / l; NRM[o * 3 + 1] = ny / l; NRM[o * 3 + 2] = nzz / l;
    }
    const heads = [];
    for (let vI = 0; vI < SNK.NH; vI++) {
      const al = vI / SNK.NH * TAU, L0 = [Math.cos(al) * 0.62, Math.sin(al) * 0.62, 0.76], Ll = Math.hypot(...L0), L = L0.map((c) => c / Ll), Hh = [L[0], L[1], L[2] + 1], Hl = Math.hypot(...Hh);
      const c = snCanvas(HW, HH), x = c.getContext('2d'), id = x.createImageData(HW, HH), px = id.data;
      for (let o = 0; o < N; o++) {
        if (am[o] <= 0) continue;
        const nx = NRM[o * 3], ny = NRM[o * 3 + 1], nz = NRM[o * 3 + 2], nl = nx * L[0] + ny * L[1] + nz * L[2], wrap = clamp((nl + 0.3) / 1.3, 0, 1);
        const nh = Math.max(0, (nx * Hh[0] + ny * Hh[1] + nz * Hh[2]) / Hl);
        const sp = eyeM[o] ? Math.pow(nh, 260) * 2.4 + Math.pow(nh, 30) * 0.18 : (Math.pow(nh, 44) * 1.0 + Math.pow(nh, 9) * 0.12) * gls[o];
        const lit = (0.17 + 0.12 * nz + 0.9 * wrap) * ao[o] * 0.68;
        px[o * 4] = Math.min(255, (alb[o * 3] * lit + sp * 0.95) * 255); px[o * 4 + 1] = Math.min(255, (alb[o * 3 + 1] * lit + sp * 0.93) * 255); px[o * 4 + 2] = Math.min(255, (alb[o * 3 + 2] * lit + sp * 0.86) * 255); px[o * 4 + 3] = 255 * am[o] * smst(-0.97, -0.4, ((o % HW) + 0.5) / HW * 2 - 1); // 首の付け根は体へにじませる（継ぎ目の線を出さない）
      }
      x.putImageData(id, 0, 0); heads.push(c);
    }
    const gc = snCanvas(HW, HH), gx = gc.getContext('2d'), gid = gx.createImageData(HW, HH), gp = gid.data;
    for (let o = 0; o < N; o++) {
      if (am[o] <= 0) continue;
      const v = 0.8 - 0.25 * (1 - ao[o]) + 0.1 * NRM[o * 3 + 2] - (eyeM[o] ? 0.05 : 0);
      gp[o * 4] = v * 240; gp[o * 4 + 1] = v * 232; gp[o * 4 + 2] = v * 214; gp[o * 4 + 3] = 255 * am[o] * clamp(0.35 + 0.5 * (1 - ao[o]) + (eyeM[o] ? 0.25 : 0), 0, 0.9) * smst(-0.97, -0.4, ((o % HW) + 0.5) / HW * 2 - 1);
    }
    gx.putImageData(gid, 0, 0);
    SNK.head = heads; SNK.headG = gc;
  }
  function snEnsure() { if (!SNK.strip) makeSnakeStrip(); if (!SNK.head) makeSnakeHead(); }
  // 光の来る方向（森の奥の明るい隙間）。体の向きとの角度で、焼いておいた陰影を選ぶ（隣どうしを混ぜて、継ぎ目を出さない）
  const snLight = () => toPx(0.06, 0.32);
  function snPick(n, lx, ly, tx, ty, nx, ny) { const al = Math.atan2(lx * nx + ly * ny, lx * tx + ly * ty), f = ((al / TAU) * n % n + n) % n, a = Math.floor(f) % n; return [a, (a + 1) % n, f - Math.floor(f)]; }
  // 背骨（頭の付け根 → 尾の先）を、鱗の帯でなめらかな体にする。o: { ghost, alpha, shadow:[dx,dy,a], head:{ang,hw,lift}, uOff }
  function snDraw(ctx, sp, o) {
    snEnsure();
    if (sp.length < 3) return;
    const hd = o.head || o.neck;
    if (hd) { // 首を頭の下まで続けておく（頭のうしろは薄く消えるので、首と頭の境目に線が出ない）
      const hl0 = hd.hw * 2 * SNK.HWp / SNK.HHp, far = hl0 * 0.3, m = 5; let Lb0 = 0; for (let i = 1; i < sp.length; i++) Lb0 += Math.hypot(sp[i].x - sp[i - 1].x, sp[i].y - sp[i - 1].y);
      const du = far / Math.max(1, Lb0) * (sp[sp.length - 1].u || 1), f = [];
      for (let k = 0; k < m; k++) { const q = 1 - k / m; f.push({ x: sp[0].x + Math.cos(hd.ang) * far * q, y: sp[0].y + Math.sin(hd.ang) * far * q, u: du * (1 - q), r: sp[0].r * (1 - 0.18 * q * q) }); }
      const x0 = sp[0]; sp = f.concat(sp.map((p) => ({ x: p.x, y: p.y, u: p.u + du, r: p.r }))); sp.root = x0;
    }
    const n = sp.length;
    const tg = [], nm = [];
    for (let i = 0; i < n; i++) { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n - 1, i + 1)]; let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; tg.push([tx, ty]); nm.push([-ty, tx]); }
    const outline = () => {
      ctx.beginPath();
      const Lp = sp.map((p, i) => [p.x + nm[i][0] * p.r, p.y + nm[i][1] * p.r]), Rp = sp.map((p, i) => [p.x - nm[i][0] * p.r, p.y - nm[i][1] * p.r]);
      ctx.moveTo(Lp[0][0], Lp[0][1]);
      for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(Lp[i][0], Lp[i][1], (Lp[i][0] + Lp[i + 1][0]) / 2, (Lp[i][1] + Lp[i + 1][1]) / 2);
      const e = sp[n - 1], et = tg[n - 1], er = Math.max(e.r, 0.6);
      ctx.lineTo(Lp[n - 1][0], Lp[n - 1][1]); ctx.quadraticCurveTo(e.x + et[0] * er * 2.2, e.y + et[1] * er * 2.2, Rp[n - 1][0], Rp[n - 1][1]);
      for (let i = n - 2; i > 0; i--) ctx.quadraticCurveTo(Rp[i][0], Rp[i][1], (Rp[i][0] + Rp[i - 1][0]) / 2, (Rp[i][1] + Rp[i - 1][1]) / 2);
      ctx.lineTo(Rp[0][0], Rp[0][1]);
      // 首の付け根は丸くふさぐ（頭が上に重なる）
      const t0 = tg[0]; ctx.quadraticCurveTo(sp[0].x - t0[0] * sp[0].r * 1.6, sp[0].y - t0[1] * sp[0].r * 1.6, Lp[0][0], Lp[0][1]);
      ctx.closePath();
    };
    const al = o.alpha == null ? 1 : o.alpha;
    ctx.save();
    ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    // 地面に落ちる柔らかい影（体の下にたまる濃い影と、広く薄い影）
    if (o.shadow) {
      const [dx, dy, sa] = o.shadow;
      ctx.save(); ctx.translate(dx, dy); outline(); ctx.lineJoin = 'round';
      const rm = sp.reduce((m, p) => Math.max(m, p.r), 0);
      ctx.fillStyle = `rgba(2,4,3,${0.32 * sa * al})`; ctx.fill();
      ctx.strokeStyle = `rgba(2,4,3,${0.14 * sa * al})`; ctx.lineWidth = rm * 0.7; ctx.stroke();
      ctx.strokeStyle = `rgba(2,4,3,${0.07 * sa * al})`; ctx.lineWidth = rm * 1.6; ctx.stroke();
      ctx.restore();
      ctx.save(); outline(); ctx.strokeStyle = `rgba(0,0,0,${0.3 * sa * al})`; ctx.lineWidth = sp[0].r * 0.25; ctx.stroke(); ctx.restore();
    }
    const [lx, ly] = snLight(), LS = SNK.LS, WS = SNK.WS, uOff = o.uOff || 0;
    ctx.save(); outline(); ctx.clip();
    // 体の継ぎ目をなくす。いままでは節ごとに四角い帯を回して並べていたので、曲がるところで鱗の帯がずれ、
    //   節の境目が線になって安っぽく見えた。背骨の各点の左右（なめらかな法線）を頂点にして、帯の画像を三角形ごとに
    //   ゆがめて貼る（隣の三角形と辺を共有するので、鱗も陰影も途切れない）。三角形は少しだけふくらませて重ね、すき間の細い線も出さない
    const V = sp.map((p, i) => { const rr = p.r * 1.05; return { lx: p.x - nm[i][0] * rr, ly: p.y - nm[i][1] * rr, rx: p.x + nm[i][0] * rr, ry: p.y + nm[i][1] * rr, u: clamp((p.u + uOff) * LS, 0, LS - 1) }; });
    const tri = (img, s0x, s0y, s1x, s1y, s2x, s2y, d0x, d0y, d1x, d1y, d2x, d2y) => {
      const e1x = s1x - s0x, e1y = s1y - s0y, e2x = s2x - s0x, e2y = s2y - s0y, det = e1x * e2y - e2x * e1y; if (Math.abs(det) < 1e-6) return;
      const f1x = d1x - d0x, f1y = d1y - d0y, f2x = d2x - d0x, f2y = d2y - d0y, id = 1 / det;
      const a = (f1x * e2y - f2x * e1y) * id, c = (f2x * e1x - f1x * e2x) * id, b = (f1y * e2y - f2y * e1y) * id, d = (f2y * e1x - f1y * e2x) * id;
      const cx = (d0x + d1x + d2x) / 3, cy = (d0y + d1y + d2y) / 3, gr = (x, y) => { const l = Math.hypot(x - cx, y - cy) || 1, k = (l + 0.9) / l; return [cx + (x - cx) * k, cy + (y - cy) * k]; };
      const g0 = gr(d0x, d0y), g1 = gr(d1x, d1y), g2 = gr(d2x, d2y);
      ctx.save(); ctx.beginPath(); ctx.moveTo(g0[0], g0[1]); ctx.lineTo(g1[0], g1[1]); ctx.lineTo(g2[0], g2[1]); ctx.closePath(); ctx.clip();
      ctx.transform(a, b, c, d, d0x - (a * s0x + c * s0y), d0y - (b * s0x + d * s0y));
      const bx = Math.max(0, Math.floor(Math.min(s0x, s1x, s2x)) - 2), bw = Math.min(img.width, Math.ceil(Math.max(s0x, s1x, s2x)) + 2) - bx;
      if (bw > 0) ctx.drawImage(img, bx, 0, bw, img.height, bx, 0, bw, img.height);
      ctx.restore();
    };
    const quad = (img, A, Bq) => { // A, Bq：背骨の隣りあう二点。帯の上端＝左、下端＝右
      tri(img, A.u, 0, Bq.u, 0, A.u, WS, A.lx, A.ly, Bq.lx, Bq.ly, A.rx, A.ry);
      tri(img, Bq.u, 0, Bq.u, WS, A.u, WS, Bq.lx, Bq.ly, Bq.rx, Bq.ry, A.rx, A.ry);
    };
    for (let i = 0; i < n - 1; i++) {
      const p = sp[i], q = sp[i + 1], dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy); if (len < 0.01) continue;
      const A = V[i], Bq = V[i + 1]; if (Bq.u - A.u < 0.05) continue;
      const tx = dx / len, ty = dy / len, mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; let ldx = lx - mx, ldy = ly - my; const ll = Math.hypot(ldx, ldy) || 1; ldx /= ll; ldy /= ll;
      if (o.ghost) { ctx.globalAlpha = al; quad(SNK.ghost, A, Bq); }
      else {
        const [a, b, f] = snPick(SNK.NV, ldx, ldy, tx, ty, -ty, tx);
        ctx.globalAlpha = al; quad(SNK.strip[a], A, Bq);
        if (f > 0.03) { ctx.globalAlpha = al * f; quad(SNK.strip[b], A, Bq); }
      }
    }
    ctx.restore();
    // 頭
    if (o.head) {
      const h = o.head, hw = h.hw, hl = hw * 2 * SNK.HWp / SNK.HHp, ca = Math.cos(h.ang), sa = Math.sin(h.ang);
      const hx = sp.root.x, hy = sp.root.y;
      if (o.shadow && h.lift > 0.01) { // 持ち上げた頭の影は、地面の上で少し離れる
        const [dx, dy, s0] = o.shadow, k = 1 + h.lift * 1.8;
        ctx.save(); ctx.translate(hx + dx * k, hy + dy * k); ctx.rotate(h.ang); ctx.translate(hl * 0.38, 0); ctx.scale(1, (hw * 1.1) / (hl * 0.62)); const gs = ctx.createRadialGradient(0, 0, hl * 0.2, 0, 0, hl * 0.62); gs.addColorStop(0, `rgba(2,4,3,${0.26 * s0 * al})`); gs.addColorStop(1, 'rgba(2,4,3,0)'); ctx.fillStyle = gs; ctx.beginPath(); ctx.arc(0, 0, hl * 0.62, 0, TAU); ctx.fill(); ctx.restore();
      }
      if (h.tongue) drawTongue(ctx, hx + ca * hl * 0.86, hy + sa * hl * 0.86, h.ang + (h.tongue.ang || 0), h.tongue.len, Math.max(0.9, hw * 0.085), h.tongue.spread, h.tongue.wig, al * (o.ghost ? 0 : 1));
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(h.ang);
      const x0 = -hl * 0.12;
      if (o.ghost) { ctx.globalAlpha = al; ctx.drawImage(SNK.headG, x0, -hw, hl, hw * 2); }
      else {
        let ldx = lx - hx, ldy = ly - hy; const ll = Math.hypot(ldx, ldy) || 1; ldx /= ll; ldy /= ll;
        const [a, b, f] = snPick(SNK.NH, ldx, ldy, ca, sa, -sa, ca);
        ctx.globalAlpha = al; ctx.drawImage(SNK.head[a], x0, -hw, hl, hw * 2);
        if (f > 0.03) { ctx.globalAlpha = al * f; ctx.drawImage(SNK.head[b], x0, -hw, hl, hw * 2); }
      }
      ctx.restore();
    }
    ctx.restore();
  }
  // 舌：細く、黒みがかった暗い赤。先が二つに割れ、出しては上下にふるわせて引っこめる（嗅ぐための舌）
  function drawTongue(ctx, x0, y0, ang, len, w, spread, wig, alpha) {
    if (len < 1 || alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const ca = Math.cos(ang), sa = Math.sin(ang), fk = len * 0.34, stem = len - fk;
    const pt = (d, s) => [x0 + ca * d - sa * s, y0 + sa * d + ca * s];
    const bend = (k) => Math.sin(k * Math.PI) * wig * len * 0.06;
    const tip = pt(stem, bend(1));
    const g = ctx.createLinearGradient(x0, y0, tip[0], tip[1]); g.addColorStop(0, '#3c0a14'); g.addColorStop(0.7, '#1c0509'); g.addColorStop(1, '#0b0205');
    ctx.strokeStyle = g;
    ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 1; i <= 10; i++) { const k = i / 10, p = pt(stem * k, bend(k)); ctx.lineTo(p[0], p[1]); } ctx.stroke();
    ctx.strokeStyle = '#0d0306';
    for (const sg of [-1, 1]) { ctx.lineWidth = w * 0.62; ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); const a2 = sg * spread, e = pt(stem + fk * Math.cos(a2 * 0.6), bend(1) + fk * Math.sin(a2)), m = pt(stem + fk * 0.5, bend(1) + fk * 0.5 * Math.sin(a2 * 0.5)); ctx.quadraticCurveTo(m[0], m[1], e[0], e[1]); ctx.stroke(); }
    // 濡れた照り
    ctx.strokeStyle = 'rgba(255,200,210,.35)'; ctx.lineWidth = Math.max(0.5, w * 0.25); ctx.beginPath(); const a1 = pt(stem * 0.1, bend(0.1) - w * 0.2); ctx.moveTo(a1[0], a1[1]); for (let i = 2; i <= 7; i++) { const k = i / 10, p = pt(stem * k, bend(k) - w * 0.2); ctx.lineTo(p[0], p[1]); } ctx.stroke();
    ctx.restore();
  }
  // 舌を出す間隔：数秒おきに、すばやく2〜4回ふるわせる
  function snTongue(tg, fast) {
    if (T > tg.next) { tg.t0 = T; tg.n = 2 + Math.floor(R(0, 3)); tg.dur = 0.16 + tg.n * 0.13; tg.next = T + tg.dur + (fast ? R(0.15, 0.5) : R(1.1, 2.8)); }
    const e = T - tg.t0; if (e < 0 || e > tg.dur) return null;
    const out = smst(0, 0.07, e) * (1 - smst(tg.dur - 0.08, tg.dur, e)), osc = Math.sin(clamp((e - 0.07) / 0.13, 0, tg.n) * TAU);
    return { len: out * (0.86 + 0.14 * Math.abs(osc)), spread: 0.22 + 0.32 * (0.5 + 0.5 * osc), wig: osc };
  }

  // 手前の枝：画面の右上から張り出す太い枝。蛇はここから落ちる。落ちた瞬間、枝が少しはね返る
  const BR = { kick: -9 };
  const brX0 = () => W() * (W() < 600 ? 0.3 : 0.44);
  function branchY(x) { const w = W(), h = H(), k = clamp((w + 30 - x) / (w + 30 - brX0()), 0, 1.2), e = T - BR.kick, bob = e > 0 && e < 4 ? Math.sin(e * 9) * Math.exp(-e * 2.2) * h * 0.012 * k : 0; return h * (0.055 + 0.12 * k * k * (1.1 - 0.35 * k)) + bob + Math.sin(k * 7.1) * h * 0.006; }
  function branchR(x) { const w = W(), k = clamp((w + 30 - x) / (w + 30 - brX0()), 0, 1); return Math.max(2.5, H() * (0.034 - 0.026 * Math.pow(k, 0.8))); }
  function drawBranch(ctx) {
    const w = W(), h = H(), x0 = brX0(), n = 48, top = [], bot = [];
    for (let i = 0; i <= n; i++) { const x = lerp(w + 30, x0, i / n), y = branchY(x), r = branchR(x); top.push([x, y - r]); bot.push([x, y + r]); }
    ctx.save();
    ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]); for (const p of top) ctx.lineTo(p[0], p[1]); ctx.quadraticCurveTo(x0 - branchR(x0) * 2, branchY(x0), bot[n][0], bot[n][1]); for (let i = n; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]); ctx.closePath();
    const g = ctx.createLinearGradient(0, h * 0.02, 0, h * 0.22); g.addColorStop(0, '#2c3324'); g.addColorStop(0.45, '#12160f'); g.addColorStop(1, '#040504');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    // 樹皮の縦の溝と、苔の明るい斑
    for (let i = 0; i < 160; i++) { const x = lerp(x0, w + 20, hsh(i, 1.3)), y = branchY(x), r = branchR(x), o = (hsh(i, 2.7) - 0.5) * 1.8 * r; ctx.strokeStyle = `rgba(0,0,0,${0.35 + 0.3 * hsh(i, 4)})`; ctx.lineWidth = 0.6 + 1.4 * hsh(i, 5) * r / 20; ctx.beginPath(); ctx.moveTo(x, y + o); ctx.lineTo(x + r * (1.5 + 2 * hsh(i, 6)), branchY(x + r * 2) + o * 0.92); ctx.stroke(); }
    for (let i = 0; i < 70; i++) { const x = lerp(x0, w + 20, hsh(i, 7.7)), r = branchR(x), y = branchY(x) - r * (0.55 + 0.4 * hsh(i, 8)); const mg = ctx.createRadialGradient(x, y, 0, x, y, r * 0.7); mg.addColorStop(0, 'rgba(120,150,70,.35)'); mg.addColorStop(1, 'rgba(60,80,30,0)'); ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(x, y, r * 0.9, r * 0.45, 0, 0, TAU); ctx.fill(); }
    // 森の奥の光を受ける、下側の縁の光
    ctx.strokeStyle = 'rgba(170,220,120,.22)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i <= n; i++) { const p = bot[i]; i ? ctx.lineTo(p[0], p[1] - 1.5) : ctx.moveTo(p[0], p[1] - 1.5); } ctx.stroke();
    ctx.restore();
    // 小枝と、垂れた蔓と葉
    for (let i = 0; i < 7; i++) {
      const x = lerp(x0 + 20, w - 10, hsh(i, 9.1)), y = branchY(x), r = branchR(x), up = hsh(i, 9.7) < 0.5 ? -1 : 1, L2 = h * (0.04 + 0.05 * hsh(i, 10));
      ctx.strokeStyle = '#0b0d09'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, r * 0.35); ctx.beginPath(); ctx.moveTo(x, y + up * r * 0.5); ctx.quadraticCurveTo(x - L2 * 0.3, y + up * L2 * 0.5, x - L2 * 0.8, y + up * L2 * 0.8 + Math.sin(T * 0.6 + i) * 2); ctx.stroke();
      for (let k = 0; k < 4; k++) { const t = 0.35 + k * 0.2, lx = x - L2 * 0.8 * t, ly = y + up * L2 * 0.8 * t + Math.sin(T * 0.6 + i) * 2 * t, la = up * 0.9 + (k % 2 ? 0.7 : -0.7) + Math.sin(T * 0.8 + i + k) * 0.08, ll = L2 * 0.32;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(la); const lg = ctx.createLinearGradient(0, 0, ll, 0); lg.addColorStop(0, '#0c120a'); lg.addColorStop(1, '#27361c'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(ll * 0.5, -ll * 0.32, ll, 0); ctx.quadraticCurveTo(ll * 0.5, ll * 0.32, 0, 0); ctx.fill(); ctx.strokeStyle = 'rgba(150,200,110,.18)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ll * 0.9, 0); ctx.stroke(); ctx.restore(); }
    }
    for (let i = 0; i < 3; i++) { const x = lerp(x0 + 40, w - 30, hsh(i, 13.3)), y = branchY(x) + branchR(x) * 0.6, L2 = h * (0.08 + 0.1 * hsh(i, 14)), sw = Math.sin(T * 0.5 + i * 2) * L2 * 0.04;
      ctx.strokeStyle = 'rgba(8,10,7,.95)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sw, y + L2 * 0.5, x + sw * 2, y + L2); ctx.stroke(); }
    ctx.restore();
  }
  function hitBranch(px, py) { const x0 = brX0(); if (px < x0 - 20) return false; return Math.abs(py - branchY(px)) < branchR(px) + Math.max(22, H() * 0.03); }

  // =====================================================================
  // 画面の文字
  // =====================================================================
  const notice = $('notice');
  const showNotice = (msg, ms) => {
    if (!notice) return;
    notice.textContent = msg;
    notice.classList.add('on');
    clearTimeout(showNotice.t);
    showNotice.t = setTimeout(() => notice.classList.remove('on'), ms || 9000);
  };

  // =====================================================================
  // WebGL
  // =====================================================================
  const gl = cv && cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'default' });
  if (!gl) { B.classList.add('no-gl'); return; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) { B.classList.add('no-gl'); return; }
  const pg = gl.createProgram();
  gl.attachShader(pg, vs); gl.attachShader(pg, fs); gl.linkProgram(pg);
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { B.classList.add('no-gl'); return; }
  let lost = false; // WebGL が途中で失われたら、「文字で見る」に切りかえて止める
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; B.classList.add('no-gl'); });
  gl.useProgram(pg);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aLoc = gl.getAttribLocation(pg, 'a');
  gl.enableVertexAttribArray(aLoc);
  gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['uR', 'uT', 'uB', 'uM', 'uX', 'uY', 'uP', 'uN', 'uTexO', 'uTexOn', 'uPost'].forEach((n) => (U[n] = gl.getUniformLocation(pg, n)));
  const PBUF = new Float32Array(24 * 4);
  // 窓の外の絵（2D）を、窓の中に重ねるためのテクスチャ
  let tex = null, texC = null, texX = null;

  const fxx = fx ? fx.getContext('2d') : null;

  // =====================================================================
  // 仕上げ：映画のような仕上げを全展示に共通でかける
  //   絵（WebGL）と 2D の層を一度まとめてから、光のにじみ（ブルーム）・フィルムの光のにじみ（ハレーション）・
  //   色調・フィルムの粒子・周辺の暗さをかける。毒の棟は、色のずれ（色収差）と、ゆっくり呼吸するレンズのゆがみを足す。
  //   明るさを急に変える処理はない（どの効果も一定か、何十秒もかけてゆっくり変わる）。
  //   使えない環境（フレームバッファが作れないなど）では、いままでどおり1枚で描く。
  // =====================================================================
  // チョークの線を弱める場所（森の大蛇の口・大きく描く人）。[中心x, 中心y（0〜1、上が0）, 半径x, 半径y（画面の高さ比）, 強さ]
  //   線画のままだと、口の中の肉や人の描きこみが、輪郭線だけの「イラレの絵」に見えていた
  const INKM = { a: [0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0] };
  const POST = (function () {
    const P = { on: false, begin() {}, end() {} };
    const POSTCFG = {
      // [光のにじみ, 暖かいハレーション, 霧のような柔らかさ, 粒子] [色収差, 周辺の暗さ, 彩度, レンズの呼吸]
      // 不穏の棟だけ続きがある：[手描きの線にする強さ, 元の色を残す量, 雨の筋, 線を重ねた陰影, 線になる境目のしきい値（省略時 0.06）]
      constellations: [0.9, 0.2, 0.35, 0.05, 0.9, 0.55, 1.05, 0.6, 0.85, 0.25, 0.6, 0.8],
      forest: [0.6, 0.15, 0.45, 0.055, 0.7, 0.6, 1.12, 0.7, 0.6, 0.8, 1.0, 0.85], // 花の色が見えるように、線画の強さを少し下げて元の色を多く残す
      sea: [0.7, 0.2, 0.5, 0.05, 0.6, 0.55, 0.95, 0.5, 0.85, 0.45, 0.9, 0.8],
      window: [0.55, 0.35, 0.35, 0.05, 0.45, 0.5, 0.95, 0.0, 0.85, 0.3, 0.7, 0.85],
      lamps: [1.0, 0.5, 0.4, 0.055, 0.75, 0.65, 0.95, 0.6, 0.8, 0.4, 0.8, 0.8],
      paint: [0.55, 0.35, 0.3, 0.05, 0.5, 0.6, 0.98, 0.9, 0.7, 0.5, 0.7, 0.6, 0.2],
      sound: [0.9, 0.1, 0.4, 0.045, 0.8, 0.55, 1.05, 0.5, 0.85, 0.2, 1.0, 0.8],
      town: [0.7, 0.4, 0.5, 0.055, 0.6, 0.55, 0.9, 0.35, 0.85, 0.3, 1.0, 0.85],
      snowroom: [0.7, 0.75, 0.45, 0.035, 0, 0.4, 1.0, 0],
      lighthouse: [0.8, 0.5, 0.55, 0.035, 0, 0.4, 1.0, 0],
      garden: [0.55, 0.45, 0.5, 0.03, 0, 0.35, 1.02, 0],
      sleepcity: [0.85, 0.55, 0.5, 0.035, 0, 0.4, 1.0, 0],
    };
    const poison = B.dataset.wing === 'poison';
    const cfg = POSTCFG[WORK] || (poison ? POSTCFG.paint : POSTCFG.garden);
    try {
      const VSP = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
      const HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;\n';
      const IMG = 'uniform sampler2D tS,tO;uniform float uOn;\nvec3 img(vec2 u){vec3 c=texture2D(tS,u).rgb;if(uOn>.5){vec4 o=texture2D(tO,u);c=c*(1.-o.a)+o.rgb;}return c;}\n';
      const FS_DOWN = HEAD + IMG + `uniform vec2 px;uniform float th;
void main(){vec3 c=(img(v+px*vec2(-1.,-1.))+img(v+px*vec2(1.,-1.))+img(v+px*vec2(-1.,1.))+img(v+px*vec2(1.,1.)))*.25;
float l=dot(c,vec3(.2126,.7152,.0722));gl_FragColor=vec4(c*smoothstep(th,th+.45,l),1.);}`;
      const FS_DOWN2 = HEAD + `uniform sampler2D tB;uniform vec2 px;
void main(){vec3 c=(texture2D(tB,v+px*vec2(-1.,-1.)).rgb+texture2D(tB,v+px*vec2(1.,-1.)).rgb+texture2D(tB,v+px*vec2(-1.,1.)).rgb+texture2D(tB,v+px*vec2(1.,1.)).rgb)*.25;gl_FragColor=vec4(c,1.);}`;
      const FS_BLUR = HEAD + `uniform sampler2D tB;uniform vec2 dir;
void main(){vec3 c=texture2D(tB,v).rgb*.2270270270;
c+=(texture2D(tB,v+dir*1.3846153846).rgb+texture2D(tB,v-dir*1.3846153846).rgb)*.3162162162;
c+=(texture2D(tB,v+dir*3.2307692308).rgb+texture2D(tB,v-dir*3.2307692308).rgb)*.07027027;gl_FragColor=vec4(c,1.);}`;
      const FS_FIN = HEAD + IMG + `uniform sampler2D tB1,tB2;uniform float uT,uWing,uK,uAsp;uniform vec4 uA,uC,uInk;uniform vec2 uPx;uniform float uLt;uniform vec4 uMa,uMb;uniform vec2 uMk;
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}
float lu(vec3 c){return sqrt(max(dot(c,vec3(.2126,.7152,.0722)),0.));}
// 不穏の棟だけ：手で描き直したような線（チョークと鉛筆）、細かな雨の筋、ほぼ白黒
vec3 ink(vec3 col,vec2 uv){
  vec2 fc=gl_FragCoord.xy; float bf=floor(uT*7.);
  vec2 cell=floor(fc/36.);
  vec2 jit=(vec2(hh(cell+bf*1.7),hh(cell+bf*2.3+17.))-.5)*uPx*1.2;
  vec2 q=uv+jit; vec2 d=uPx*1.4;
  float a=lu(img(q+vec2(-d.x,d.y))),b=lu(img(q+vec2(0.,d.y))),c=lu(img(q+d));
  float m=lu(img(q-vec2(d.x,0.))),n=lu(img(q+vec2(d.x,0.)));
  float e=lu(img(q-d)),f=lu(img(q-vec2(0.,d.y))),g=lu(img(q+vec2(d.x,-d.y)));
  float gx=(c+2.*n+g)-(a+2.*m+e), gy=(a+2.*b+c)-(e+2.*f+g);
  float ed=sqrt(gx*gx+gy*gy);
  float l=lu(col);
  // 線のかすれ：細い斜線を途切れ途切れに重ねる（暗い所は黒のまま）
  mat2 r1=mat2(.5,-.866,.866,.5), r2=mat2(.866,.5,-.5,.866);
  vec2 s1=r1*fc, s2=r2*fc;
  float k1=floor(s1.x/3.2), k2=floor(s2.x/4.1);
  float st1=smoothstep(.2,.04,abs(fract(s1.x/3.2)-.5))*smoothstep(.35,.62,vv(vec2(k1*1.7,s1.y*.035+hh(vec2(k1,3.))*2.)));
  float st2=smoothstep(.2,.04,abs(fract(s2.x/4.1)-.5))*smoothstep(.4,.66,vv(vec2(k2*1.3+9.,s2.y*.03+hh(vec2(k2,8.))*2.)));
  float line=smoothstep(uLt,uLt+.24,ed)*(.5+.6*vv(fc*vec2(.35,.09)+floor(uT*2.)*3.1));
  float tone=clamp(l*1.2,0.,1.2);
  float grain=vv(fc*vec2(1.3,.07))*.6+vv(fc*vec2(.5,.03)+3.)*.4;
  float fill=smoothstep(.42,.9,tone)*(.62+.45*grain);
  float hat=st1*smoothstep(.2,.48,tone)*.5+st2*smoothstep(.34,.62,tone)*.38;
  float sh=mix(tone*tone*.7,max(fill,hat),uInk.w);
  float v=max(line*.95,sh);
  float paper=.018+.03*vv(fc*.012)+.018*vv(fc*vec2(.06,.6));
  vec3 chalk=vec3(.93,.93,.95)*v+paper;
  // 元の色をほんの少し残す
  vec3 hue=clamp(col/(max(max(col.r,col.g),col.b)+.03),0.,1.);
  chalk=mix(chalk,chalk*mix(vec3(1.),hue*1.25,smoothstep(.04,.35,l)),uInk.y);
  // 雨の筋（細く、暗く、上から下へ）
  float id=floor(fc.x/1.5+fc.y*.035);
  float ry=fc.y*.016+uT*(5.+3.*hh(vec2(id,4.)));
  float rn=step(.93,hh(vec2(id,floor(ry+hh(vec2(id,9.))*30.))))*smoothstep(0.,.3,fract(ry))*smoothstep(1.,.55,fract(ry));
  chalk+=vec3(.75,.78,.82)*rn*uInk.z*.16;
  vec2 qa=(uv-uMa.xy)*vec2(uAsp,1.)/max(uMa.zw,vec2(1e-3)), qb=(uv-uMb.xy)*vec2(uAsp,1.)/max(uMb.zw,vec2(1e-3));
  float mk=max(uMk.x*smoothstep(1.,.55,length(qa)),uMk.y*smoothstep(1.,.55,length(qb)));
  return mix(col,chalk,uInk.x*(1.-mk));
}
void main(){
  vec2 uv=v; vec2 cc=uv-.5; cc.x*=uAsp; float r2=dot(cc,cc);
  vec3 col;
  if(uWing>.5){
    float br=(.018*sin(uT*.17)+.01*sin(uT*.071+1.3))*uC.w+.012*uK;
    uv=.5+(uv-.5)*(1.-br*r2*1.6);
    uv+=vec2(sin(uT*.61)+.5*sin(uT*1.37),cos(uT*.47)+.5*sin(uT*1.13))*.00035*uC.w;
    vec2 d=(uv-.5)*(.0025+.007*uK)*uC.x*(.35+r2*2.4);
    col=vec3(img(uv+d).r,img(uv).g,img(uv-d).b);
  } else col=img(uv);
  vec3 b1=texture2D(tB1,uv).rgb, b2=texture2D(tB2,uv).rgb;
  vec3 halo=vec3(1.,.55,.32);
  col+=b1*uA.x*.6+b2*uA.x*.35;
  col+=(b1*.35+b2*.65)*halo*uA.y*.55;
  col=mix(col,col*.82+b2*1.1+b1*.25,uA.z*.35);
  float l=dot(col,vec3(.2126,.7152,.0722));
  vec3 sh,hi;
  if(uWing>.5){ sh=vec3(.98,.86,1.1); hi=vec3(.98,1.05,.86); }
  else { sh=vec3(.86,.95,1.12); hi=vec3(1.07,1.,.88); }
  col*=mix(sh,hi,smoothstep(.05,.6,l));
  float sat=uC.z*(uWing>.5?(1.-.35*uK):1.);
  col=mix(vec3(l),col,sat);
  col=clamp(col,0.,1.);
  vec3 sc=col*col*(3.-2.*col);
  col=mix(col,sc,uWing>.5?.45:.22);
  if(uWing<.5) col=col*.965+vec3(.012,.013,.02);
  if(uInk.x>0.) col=ink(col,uv);
  float vig=1.-uC.y*smoothstep(.12,1.05,r2*(uWing>.5?1.35:1.1));
  col*=vig;
  float fr=mod(floor(uT*24.),97.);
  float g=hh(gl_FragCoord.xy+fr*vec2(37.,17.))+hh(gl_FragCoord.xy*1.07+fr*vec2(11.,53.)+71.)-1.;
  col+=g*uA.w*(.35+.65*(1.-abs(l-.45)*1.6));
  col+=(hh(gl_FragCoord.yx+fr*13.)-.5)/255.;
  gl_FragColor=vec4(max(col,0.),1.);
}`;
      const mk = (fsrc) => {
        const a = sh(gl.VERTEX_SHADER, VSP), b = sh(gl.FRAGMENT_SHADER, fsrc);
        if (!a || !b) throw new Error('post shader');
        const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('post link');
        const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
        return { p, u };
      };
      const pDown = mk(FS_DOWN), pDown2 = mk(FS_DOWN2), pBlur = mk(FS_BLUR), pFin = mk(FS_FIN);
      const mkTex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
      const mkTarget = () => ({ t: mkTex(), f: gl.createFramebuffer(), w: 0, h: 0 });
      const size = (rt, w, h) => {
        if (rt.w === w && rt.h === h) return;
        rt.w = w; rt.h = h;
        gl.bindTexture(gl.TEXTURE_2D, rt.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, rt.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt.t, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo');
      };
      const S = mkTarget(), A1 = mkTarget(), A2 = mkTarget(), C1 = mkTarget(), C2 = mkTarget();
      const ovl = mkTex();
      size(S, 4, 4); size(A1, 4, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const aLocS = gl.getAttribLocation(pg, 'a');
      const attr = (loc) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); };
      const pass = (prog, rt, w, h) => { gl.useProgram(prog.p); attr(0); gl.bindFramebuffer(gl.FRAMEBUFFER, rt ? rt.f : null); gl.viewport(0, 0, w, h); };
      const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };
      let ovlOn = 0;
      P.begin = function () {
        if (!P.on) return;
        const w = cv.width, h = cv.height;
        try { size(S, w, h); } catch (e) { P.on = false; B.classList.remove('fx-in-gl'); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pg); return; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, S.f);
        gl.useProgram(pg); attr(aLocS);
      };
      P.end = function () {
        if (!P.on) return;
        const w = cv.width, h = cv.height;
        const w1 = Math.max(1, w >> 2), h1 = Math.max(1, h >> 2), w2 = Math.max(1, w >> 4), h2 = Math.max(1, h >> 4);
        size(A1, w1, h1); size(A2, w1, h1); size(C1, w2, h2); size(C2, w2, h2);
        ovlOn = 0;
        if (fx && fxx) {
          gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ovl);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fx);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          ovlOn = 1;
        }
        // 明るいところだけを 1/4 に
        pass(pDown, A1, w1, h1); bind(1, S.t, pDown.u.tS); bind(3, ovl, pDown.u.tO); gl.uniform1f(pDown.u.uOn, ovlOn);
        gl.uniform2f(pDown.u.px, 1 / w, 1 / h); gl.uniform1f(pDown.u.th, poison ? 0.32 : 0.28); gl.drawArrays(gl.TRIANGLES, 0, 3);
        pass(pBlur, A2, w1, h1); bind(1, A1.t, pBlur.u.tB); gl.uniform2f(pBlur.u.dir, 1 / w1, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        pass(pBlur, A1, w1, h1); bind(1, A2.t, pBlur.u.tB); gl.uniform2f(pBlur.u.dir, 0, 1 / h1); gl.drawArrays(gl.TRIANGLES, 0, 3);
        // さらに 1/16 にして、広く柔らかいにじみ
        pass(pDown2, C1, w2, h2); bind(1, A1.t, pDown2.u.tB); gl.uniform2f(pDown2.u.px, 1 / w1, 1 / h1); gl.drawArrays(gl.TRIANGLES, 0, 3);
        for (let k = 0; k < 2; k++) {
          pass(pBlur, C2, w2, h2); bind(1, C1.t, pBlur.u.tB); gl.uniform2f(pBlur.u.dir, (1 + k) / w2, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
          pass(pBlur, C1, w2, h2); bind(1, C2.t, pBlur.u.tB); gl.uniform2f(pBlur.u.dir, 0, (1 + k) / h2); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        // 仕上げ
        pass(pFin, null, w, h);
        bind(1, S.t, pFin.u.tS); bind(3, ovl, pFin.u.tO); bind(2, A1.t, pFin.u.tB1); bind(4, C1.t, pFin.u.tB2);
        gl.uniform1f(pFin.u.uOn, ovlOn); gl.uniform1f(pFin.u.uT, T); gl.uniform1f(pFin.u.uWing, poison ? 1 : 0);
        gl.uniform1f(pFin.u.uK, poison ? Math.min(1, Math.max(0, uX)) * 0.6 : 0); gl.uniform1f(pFin.u.uAsp, w / h);
        gl.uniform4f(pFin.u.uA, cfg[0], cfg[1], cfg[2], cfg[3]); gl.uniform4f(pFin.u.uInk, cfg[8] || 0, cfg[9] || 0, reduce ? 0 : (cfg[10] || 0), cfg[11] || 0); gl.uniform2f(pFin.u.uPx, 1 / w, 1 / h); gl.uniform1f(pFin.u.uLt, cfg[12] || 0.06); if (pFin.u.uMa) { const A = INKM.a, Bm = INKM.b; gl.uniform4f(pFin.u.uMa, A[0], 1 - A[1], A[2], A[3]); gl.uniform4f(pFin.u.uMb, Bm[0], 1 - Bm[1], Bm[2], Bm[3]); gl.uniform2f(pFin.u.uMk, A[4], Bm[4]); } gl.uniform4f(pFin.u.uC, reduce ? 0 : cfg[4], cfg[5], cfg[6], reduce ? 0 : cfg[7]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.activeTexture(gl.TEXTURE0);
        gl.useProgram(pg); attr(aLocS);
      };
      P.on = true;
      B.classList.add('fx-in-gl');
    } catch (e) {
      P.on = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(pg);
    }
    return P;
  })();

  // =====================================================================
  // 状態
  // =====================================================================
  let T = 0, paused = reduce, last = 0, speed = 1;
  let pts = [];
  let uX = 0, uY = -9;
  // 描く細かさ。重い展示（灯台・雪の部屋）は少し粗めから始め、重いと分かったらすぐ粗くする（画面が固まらないように）
  const HEAVY = (WORK === 'snowroom');
  let scale = HEAVY ? 0.6 : 0.8, quality = 'auto', slow = 0, fast = 0;
  const W = () => cv.clientWidth || window.innerWidth;
  const H = () => cv.clientHeight || window.innerHeight;
  const asp = () => W() / H();
  const toPx = (x, y) => [W() / 2 + x * H(), H() / 2 - y * H()];
  const toP = (px, py) => [(px - W() / 2) / H(), (H() / 2 - py) / H()];

  // ---------------- No. 02 星座 ----------------
  const CS = { phase: 'calm', t0: 0, calmFor: R(45, 65), base: [], group: 0, spin: 0 };

  // --- forest：最後に花を食べる大蛇。画面を覆うほど大きく、正面から口を大きく開けて迫ってくる ---
  // 正面から見た頭は、上あご（頭頂の鱗・唇の板・鼻先の板・眉の板・斑紋）と下あご（腹側の淡い板）を、
  // 1画素ずつ陰影をつけた絵として一度だけ焼いておく。口が開くと、上あごは上へ、下あごは下へ離れ、そのあいだに
  // ぬれた口の中（歯ぐき・上あごの二列の歯・のどの奥の闇・舌）と、たたみから起き上がる二本の牙、のびる唾液が見える。
  const r4d_GP = { up: null, lo: null };
  const r4d_UPR = (x) => 0.32 * Math.min(1, (x / 0.97) ** 2); // 上唇の線（口の角ほど下がる）
  const r4d_LOR = (x) => -0.28 * Math.min(1, (x / 0.97) ** 2); // 下唇の線（口の角ほど上がる）
  // 鱗：場所ごとに大きさの変わる、少しずれた格子。いちばん近い中心の鱗が見える
  function r4d_cell(x, y, sz, seed) {
    const X = x / sz, Y = y / (sz * 0.82); let bd = 9, bx = 0, by = 0, bk = 0;
    const iy0 = Math.floor(Y);
    for (let jj = -1; jj <= 1; jj++) { const iy = iy0 + jj, off = (iy & 1) * 0.5, ix0 = Math.floor(X - off);
      for (let ii = -1; ii <= 1; ii++) { const ix = ix0 + ii, k = hsh(ix * 1.3 + seed, iy * 2.1), cx = ix + 0.5 + off + (k - 0.5) * 0.3, cy = iy + 0.5 + (hsh(ix + 4.1, iy * 1.7 + seed) - 0.5) * 0.3;
        const dx = X - cx, dy = Y - cy, d = dx * dx + (dy < 0 ? dy * dy * 1.35 : dy * dy * 0.8); if (d < bd) { bd = d; bx = dx; by = dy; bk = k; } } }
    return [bd, bx, by, bk];
  }
  function r4d_bake(kind) {
    const up = kind === 'up', PX = 420, X0 = -1.12, X1 = 1.12, Y0 = up ? -1.08 : -0.32, Y1 = up ? 0.36 : 0.5;
    const Wd = Math.round((X1 - X0) * PX), Hd = Math.round((Y1 - Y0) * PX), N = Wd * Hd;
    const hz = new Float32Array(N), alb = new Float32Array(N * 3), am = new Float32Array(N), gl2 = new Float32Array(N), ao = new Float32Array(N);
    const C = { tan: [0.36, 0.3, 0.19], pale: [0.58, 0.52, 0.38], dark: [0.1, 0.07, 0.045], cream: [0.72, 0.66, 0.5] };
    const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const segD = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };
    for (let j = 0; j < Hd; j++) for (let i = 0; i < Wd; i++) {
      const o = j * Wd + i, x = X0 + (i + 0.5) / PX, y = Y0 + (j + 0.5) / PX, ax = Math.abs(x);
      let inside, edgeD;
      // 頭の横が、まっすぐ縦に切れて四角い箱に見えていた。ほおは丸くふくらませ、外側のふちは闇へにじませる（口のふちだけはくっきり）
      let outD;
      if (up) { const top = -(0.92 - 0.42 * Math.pow(ax / 1.1, 2.6)) - 0.05 * Math.exp(-(((ax - 0.68) / 0.16) ** 2)), bot = ax < 0.97 ? r4d_UPR(x) : 0.34, xs = 1.1 - 0.12 * Math.pow(clamp((y + 0.08) / 0.42, -1, 1), 4); inside = y > top && y < bot && ax < xs; edgeD = bot - y; outD = Math.min(y - top, xs - ax); }
      else { const top = ax < 0.97 ? r4d_LOR(x) : -0.3, bot = 0.46 * Math.pow(Math.max(0, 1 - (x / 1.06) ** 2), 1.15) - 0.02, xs = 1.06 - 0.1 * Math.pow(clamp((y + 0.16) / 0.15, -1, 1), 2); inside = y > top && y < bot && ax < xs; edgeD = y - top; outD = Math.min(bot - y, xs - ax); }
      if (!inside) continue;
      am[o] = clamp(edgeD * PX / 1.5, 0, 1) * smst(0, 0.05, outD);
      let z, col, g = 0.8, a = 1;
      if (up) {
        const rim = ax < 0.97 ? r4d_UPR(x) : 0.34, dr = rim - y; // 唇の線からの高さ
        z = 0.75 * Math.sqrt(Math.max(0, 1 - (x / 1.12) ** 2)) + 0.35 * Math.exp(-(x * x / 0.3 + (y - 0.05) ** 2 / 0.2)) - 0.12 * (y + 1) * 0;
        const sz = 0.042 + 0.05 * smst(0.05, 0.9, dr) * (0.7 + 0.3 * smst(0.2, 0.9, ax));
        let [bd, bx, by, bk] = r4d_cell(x, y, sz, 3);
        col = mixc(C.tan, C.pale, 0.25 * smst(0.3, 0.9, ax));
        // 唇の板：唇の線に沿って並ぶ大きな淡い板
        if (dr < 0.11 && ax < 0.97) { const px2 = (x + 1) / 0.125, f = px2 - Math.floor(px2), e = Math.min(f, 1 - f) * 0.125, ev = Math.min(e, dr * 0.9, 0.11 - dr); bd = 0.55 - 0.5 * smst(0, 0.03, ev); bx = 0; by = (0.055 - dr) / 0.06; col = mixc(mixc(C.cream, C.pale, 0.3 + 0.4 * hsh(Math.floor(px2), 9)), C.tan, 0.35 + 0.25 * hsh(Math.floor(px2), 5)); col = mixc(col, [0.42, 0.2, 0.2], 0.45 * smst(0.04, 0, dr)); g = 0.75; } // 唇の板は一色の明るい帯にしない（板ごとにくすみ、口の内側へ向かって湿った赤みに沈む）
        // 鼻先の板（真ん中）
        // 眉の板（目の上に張り出す）
        for (const sg of [-1, 1]) { const ex = (x - sg * 0.66) / 0.24, ey = (y - (-0.5)) / 0.1, d = ex * ex + ey * ey; if (d < 1) { bd = 0.6 * d; bx = ex * 0.3; by = ey * 0.4; z += 0.08 * (1 - d); col = mixc(C.tan, C.pale, 0.2); g = 1.1; } }
        // 斑紋：頭頂の左右の濃い斑、目から口の角へ流れる暗い帯と、その上の淡い線
        for (const sg of [-1, 1]) {
          const d1 = Math.hypot((x - sg * 0.3) / 0.26, (y + 0.78) / 0.2) + 0.2 * Math.sin(x * 19 + y * 13);
          if (d1 < 1) col = mixc(col, C.dark, 0.85 * smst(1, 0.7, d1));
          const d2 = segD(x, y, sg * 0.66, -0.38, sg * 1.02, 0.3);
          if (d2 < 0.085) col = mixc(col, C.dark, 0.9 * smst(0.085, 0.06, d2)); else if (d2 < 0.11 && y < 0.15) col = mixc(col, C.cream, 0.6 * smst(0.11, 0.09, d2) * (sg * x < 0 ? 0 : 1) * (y < -0.38 + (sg * x - 0.66) * 1.9 ? 1 : 0));
        }
        if (hsh(Math.floor(x * 40), Math.floor(y * 40)) < 0.06 && dr > 0.12) col = col.map((q) => q * 0.6);
        // 鼻孔と、熱を感じる孔（ピット）：くぼみ
        for (const sg of [-1, 1]) { const dn = Math.hypot((x - sg * 0.16) / 0.035, (y + 0.07) / 0.024); if (dn < 1.4) { a *= 0.15 + 0.85 * smst(0.7, 1.4, dn); z -= 0.03 * (1 - smst(0.7, 1.4, dn)); }
          const dp = Math.hypot((x - sg * 0.42) / 0.045, (y + 0.08) / 0.04); if (dp < 1.5) { a *= 0.06 + 0.94 * smst(0.8, 1.5, dp); z -= 0.05 * (1 - smst(0.8, 1.5, dp)); } }
        // 目のくぼみ（目そのものは、あとで重ねる）
        for (const sg of [-1, 1]) { const de = Math.hypot((x - sg * 0.7) / 0.17, (y + 0.31) / 0.135); if (de < 1.25) { a *= 0.3 + 0.7 * smst(0.95, 1.25, de); } }
        const ridge = Math.max(0, 1 - bd);
        z += 0.045 * Math.sqrt(ridge) * (1 + 0.25 * by) + 0.006 * Math.max(0, 1 - Math.abs(bx) / 0.1) * smst(-0.5, 0.3, by);
        a *= 0.3 + 0.7 * smst(1.0, 0.5, bd);
        a *= 0.35 + 0.65 * smst(0, 0.16, outD); // ほおの外側は影に沈んで、闇にとける
        col = col.map((q) => q * (0.88 + 0.22 * bk));
      } else {
        const rim = ax < 0.97 ? r4d_LOR(x) : -0.3, dr = y - rim;
        z = 0.6 * Math.sqrt(Math.max(0, 1 - (x / 1.06) ** 2)) - 0.4 * dr;
        const sz = 0.045 + 0.03 * smst(0.1, 0.4, dr);
        let [bd, bx, by, bk] = r4d_cell(x, y, sz, 11);
        col = mixc(C.cream, C.pale, 0.4 + 0.3 * bk);
        if (dr < 0.075 && ax < 0.97) { const px2 = (x + 1) / 0.1 + 0.3 * Math.sin(x * 23), f = px2 - Math.floor(px2), e = Math.min(f, 1 - f) * 0.1, ev = Math.min(e, dr, 0.075 - dr); bd = 0.7 - 0.45 * smst(0, 0.02, ev); bx = 0; by = 0; g = 1.1; col = mixc(mixc(C.cream, [0.9, 0.86, 0.72], 0.3 * hsh(Math.floor(px2), 3)), C.pale, 0.3 + 0.3 * hsh(Math.floor(px2), 6)); col = mixc(col, [0.42, 0.2, 0.2], 0.45 * smst(0.035, 0, dr)); g = 0.8; }
        else if (dr < 0.24 && Math.hypot(x / 0.13, dr / 0.24) < 1) { const dq = Math.hypot(x / 0.13, dr / 0.24), ev = Math.min((1 - dq) * 0.09, Math.abs(x) < 0.006 ? 0 : 1); bd = 0.7 - 0.4 * smst(0, 0.025, ev); bx = 0; by = 0; g = 1; } // あごの下の板は、四角ではなく丸みのある盾の形に
        if (hsh(Math.floor(x * 30), Math.floor(y * 30) + 7) < 0.08) col = col.map((q) => q * 0.75);
        z += 0.035 * Math.sqrt(Math.max(0, 1 - bd));
        a *= 0.35 + 0.65 * smst(1.0, 0.5, bd);
        a *= 1 - 0.75 * smst(0.05, 0.42, dr); // 下へ行くほど、頭の影に沈む
        a *= 0.3 + 0.7 * smst(0, 0.14, outD); // 外側のふちは影に沈んで、闇にとける
      }
      hz[o] = z; alb[o * 3] = col[0]; alb[o * 3 + 1] = col[1]; alb[o * 3 + 2] = col[2]; gl2[o] = g; ao[o] = a;
    }
    const c = snCanvas(Wd, Hd), x2 = c.getContext('2d'), id = x2.createImageData(Wd, Hd), px = id.data;
    const L = [-0.42, -0.62, 0.66], Ll = Math.hypot(...L); L[0] /= Ll; L[1] /= Ll; L[2] /= Ll; const Hh = [L[0], L[1], L[2] + 1], Hl = Math.hypot(...Hh);
    for (let j = 0; j < Hd; j++) for (let i = 0; i < Wd; i++) {
      const o = j * Wd + i; if (am[o] <= 0) continue;
      const hx = (hz[j * Wd + Math.min(Wd - 1, i + 1)] - hz[j * Wd + Math.max(0, i - 1)]) * PX * 0.5, hy = (hz[Math.min(Hd - 1, j + 1) * Wd + i] - hz[Math.max(0, j - 1) * Wd + i]) * PX * 0.5;
      let nx = -hx, ny = -hy, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), wrap = (dif + 0.25) / 1.25, nh = Math.max(0, (nx * Hh[0] + ny * Hh[1] + nz * Hh[2]) / Hl);
      const sp = (Math.pow(nh, 40) * 0.7 + Math.pow(nh, 8) * 0.06) * gl2[o], lit = (0.12 + 0.95 * wrap) * ao[o];
      px[o * 4] = Math.min(255, (alb[o * 3] * lit + sp * 0.95) * 255); px[o * 4 + 1] = Math.min(255, (alb[o * 3 + 1] * lit + sp * 0.92) * 255); px[o * 4 + 2] = Math.min(255, (alb[o * 3 + 2] * lit + sp * 0.85) * 255); px[o * 4 + 3] = 255 * am[o];
    }
    x2.putImageData(id, 0, 0);
    return { c, X0, Y0, w: X1 - X0, h: Y1 - Y0 };
  }
  // 口の中の肉の絵（一度だけ焼く）。上が天井（横に走るひだ）、真ん中より少し下がのどの奥、下が口の床
  let r4d_MT = null;
  function r4d_mouthTex() {
    if (r4d_MT) return r4d_MT;
    const TW = 300, TH = 300, c = D.createElement('canvas'); c.width = TW; c.height = TH; const x = c.getContext('2d'), id = x.createImageData(TW, TH), px = id.data;
    const vn = (X, Y) => { const ix = Math.floor(X), iy = Math.floor(Y), fx = X - ix, fy = Y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return lerp(lerp(hsh(ix, iy), hsh(ix + 1, iy), ux), lerp(hsh(ix, iy + 1), hsh(ix + 1, iy + 1), ux), uy); };
    const fbm = (X, Y) => { let v = 0, a = 0.5; for (let k = 0; k < 4; k++) { v += a * vn(X, Y); X = X * 2.03 + 17.1; Y = Y * 1.97 + 9.3; a *= 0.5; } return v; };
    const HF = new Float32Array(TW * TH), CO = new Float32Array(TW * TH * 3);
    const C = [[0.01, 0, 0.004], [0.17, 0.02, 0.06], [0.42, 0.08, 0.15], [0.62, 0.22, 0.28], [0.74, 0.44, 0.48]];
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
      const o = j * TW + i, X = (i + 0.5) / TW * 2.2 - 1.1, Y = ((j + 0.5) / TH - 0.53) * 2, w1 = fbm(X * 2.2 + 3, Y * 2.2), w2 = fbm(X * 5 + 11, Y * 5 - 4);
      const r = Math.hypot((X + 0.06 * (w1 - 0.5)) / 1.25, (Y + 0.05 * (w1 - 0.5)) / 0.85), dep = smst(0.04, 0.78, r), ang = Math.atan2(Y, X);
      // 色：奥の闇 → 黒い葡萄色 → ワインの赤 → くすんだばら色
      const t4 = clamp(dep * 4, 0, 3.999), k4 = Math.floor(t4), f4 = t4 - k4;
      let col = [0, 1, 2].map((q) => lerp(C[k4][q], C[k4 + 1][q], f4));
      const mot = 0.72 + 0.5 * w2; col = col.map((g) => g * mot);
      // 天井の横ひだ（ふぞろいに曲がり、途中で切れる）
      const wR = smst(-0.1, -0.42, Y) * (1 - smst(0.5, 0.95, Math.abs(X))), rug = Math.sin(Y * 30 + (w1 - 0.5) * 9 + Math.abs(X) * 4.5) * smst(0.25, 0.6, fbm(X * 3 + 40, Y * 6));
      // のどへ集まるしわ（左右でちがう）
      const wF = Math.exp(-Math.pow((r - 0.42) / 0.3, 2)), fold = Math.sin(ang * 9 + (w1 - 0.5) * 7 + r * 4 + (X > 0 ? 0.6 : 0));
      // 血管（細く枝分かれした暗い筋）
      const vr = 1 - Math.abs(fbm(X * 3.4 + 70, Y * 3.4 - 20) * 2 - 1), vein = Math.pow(vr, 9) * smst(0.25, 0.7, dep) * 0.6; // 血管は紫の線にせず、粘膜の下に沈む暗い赤のにじみに
      col = [col[0] * (1 - 0.4 * vein), col[1] * (1 - 0.55 * vein), col[2] * (1 - 0.4 * vein)];
      // 床：舌の鞘のまわりは少し明るい肉色
      const fl = smst(0.25, 0.6, Y) * (1 - smst(0.3, 0.85, Math.abs(X))) * 0.25; col = col.map((g, q) => g + [0.18, 0.06, 0.08][q] * fl);
      HF[o] = wR * rug * 0.55 + wF * fold * 0.45 * dep + (w2 - 0.5) * 0.35 + 0.25 * smst(0.3, 1, dep);
      CO[o * 3] = col[0]; CO[o * 3 + 1] = col[1]; CO[o * 3 + 2] = col[2];
    }
    // 凹凸に光を当てる：ひだの谷は暗く、山はぬれて光る（光は左上の手前から）
    const Lx = -0.45, Ly = -0.6, Lz = 0.66;
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
      const o = j * TW + i, hx = (HF[j * TW + Math.min(TW - 1, i + 1)] - HF[j * TW + Math.max(0, i - 1)]) * TW * 0.012, hy = (HF[Math.min(TH - 1, j + 1) * TW + i] - HF[Math.max(0, j - 1) * TW + i]) * TH * 0.012;
      let nx = -hx, ny = -hy, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const di = clamp(nx * Lx + ny * Ly + nz * Lz, 0, 1), hX = Lx, hY = Ly, hZ = Lz + 1, hl = Math.hypot(hX, hY, hZ), sp = Math.pow(Math.max(0, (nx * hX + ny * hY + nz * hZ) / hl), 60);
      const X = (i + 0.5) / TW * 2.2 - 1.1, Y = ((j + 0.5) / TH - 0.53) * 2, dep = smst(0.04, 0.78, Math.hypot(X / 1.25, Y / 0.85));
      const lit = (0.5 + 0.85 * di) * (0.22 + 0.78 * Math.pow(dep, 0.7)), wet = sp * (0.15 + 0.85 * dep) * 0.8;
      px[o * 4] = Math.min(255, (CO[o * 3] * lit + wet * 0.95) * 255); px[o * 4 + 1] = Math.min(255, (CO[o * 3 + 1] * lit + wet * 0.85) * 255); px[o * 4 + 2] = Math.min(255, (CO[o * 3 + 2] * lit + wet * 0.9) * 255); px[o * 4 + 3] = 255;
    }
    x.putImageData(id, 0, 0); r4d_MT = c; return c;
  }
  function r4d_gapeEnsure() { if (!r4d_GP.up) { r4d_GP.up = r4d_bake('up'); r4d_GP.lo = r4d_bake('lo'); } }
  // いまの大蛇の姿：e は口を開けはじめてからの秒
  // 顔の動きを自然に。周期のそろわないゆっくりした揺れを重ね、あごは「少し開く→ためらう→舌をふるわせる→大きく開いて少し戻る」。
  // 目（瞳）は、指やマウスのほうへ、ゆっくり寄っていく
  function r4d_gapeState(sn) {
    const gp = sn.gape, e = T - gp.t0, w = W(), h = H();
    const U0 = gp.U0, U1 = Math.max(w, h) * 1.45, k = smst(1.3, 5.4, e);
    const mv = smst(0, 3.2, e);
    const sway = Math.sin(e * 0.61 + 0.4) * 0.6 + Math.sin(e * 1.33 + 2.1) * 0.3 + Math.sin(e * 2.71 + 0.9) * 0.1;
    const bob = Math.sin(e * 0.87 + 1.1) * 0.7 + Math.sin(e * 2.17 + 0.3) * 0.3;
    const o1 = 0.2 * smst(0.3, 1.1, e), o2 = smst(1.8, 3.7, e), over = 0.05 * Math.sin(clamp((e - 3.3) / 1.3, 0, 1) * Math.PI);
    const open = Math.max(0, o1 + 0.8 * o2 + over - 0.012 * (0.5 + 0.5 * Math.sin(e * 6.3)) * o2);
    const cx = lerp(gp.x0, w * 0.5, mv) + sway * w * 0.022 * (1 - k * 0.85), cy = lerp(gp.y0, h * 0.42, mv) + bob * h * 0.016 * (1 - k * 0.9);
    // 視線：指が近くで動いていればそちらへ、なければ、ゆっくりさまよう
    const act = FO.mt > T - 2.5, tlx = act ? clamp((FO.mx - cx) / (w * 0.5), -1, 1) : 0.35 * Math.sin(e * 0.45), tly = act ? clamp((FO.my - cy) / (h * 0.5), -1, 1) : 0.2 * Math.sin(e * 0.37 + 1);
    gp.lx = gp.lx == null ? tlx : gp.lx + (tlx - gp.lx) * 0.04; gp.ly = gp.ly == null ? tly : gp.ly + (tly - gp.ly) * 0.04;
    return {
      e, U: U0 * Math.pow(U1 / U0, k) * (1 + 0.012 * Math.sin(e * 1.55)), cx, cy, open,
      tilt: (0.075 * sway + 0.03 * bob) * (1 - k * 0.6) + 0.04 * Math.sin(e * 0.33) * (1 - mv),
      a: ease(e / 0.8), body: 1 - smst(1.6, 3.4, e), dark: smst(4.6, 6.4, e), lx: gp.lx, ly: gp.ly,
    };
  }
  // ぬれた光の点（ゆっくり形と位置が変わる。点滅はしない）
  function r4d_glint(ctx, x, y, rx, ry, a, rot) {
    if (a <= 0.005) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,250,252,${a.toFixed(3)})`); g.addColorStop(0.35, `rgba(255,225,235,${(a * 0.45).toFixed(3)})`); g.addColorStop(1, 'rgba(255,210,225,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore();
  }
  // 唾液の糸：両端が太く、まん中が細くのびる、透けた糸。しずくが糸をすべり落ちる
  function r4d_strand(ctx, x0, y0, x1, y1, sag, wd, a, e, sd) {
    if (a <= 0.01) return;
    const mx = (x0 + x1) / 2 + sag * 0.15, mY = (y0 + y1) / 2 + sag, N = 18, P = [];
    for (let i = 0; i <= N; i++) { const u = i / N, x = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * mY + u * u * y1; P.push([x, y, wd * (0.25 + 1.6 * Math.pow(Math.abs(u - 0.5) * 2, 2.2))]); }
    ctx.beginPath(); for (let i = 0; i <= N; i++) { const [x, y, r] = P[i]; i ? ctx.lineTo(x - r, y) : ctx.moveTo(x - r, y); } for (let i = N; i >= 0; i--) { const [x, y, r] = P[i]; ctx.lineTo(x + r, y); } ctx.closePath();
    const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(235,200,215,${(0.55 * a).toFixed(3)})`); g.addColorStop(0.5, `rgba(225,235,245,${(0.32 * a).toFixed(3)})`); g.addColorStop(1, `rgba(235,205,215,${(0.55 * a).toFixed(3)})`);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${(0.5 * a).toFixed(3)})`; ctx.lineWidth = wd * 0.3; ctx.beginPath(); for (let i = 2; i <= N - 2; i++) { const [x, y, r] = P[i]; i > 2 ? ctx.lineTo(x - r * 0.4, y) : ctx.moveTo(x - r * 0.4, y); } ctx.stroke();
    for (let j = 0; j < 2; j++) { // 糸をすべるしずく
      const uu = 0.12 + 0.76 * ((e * (0.16 + 0.05 * j) + sd * 0.37 + j * 0.5) % 1);
      const i = Math.round(uu * N), [bx, by] = P[i], rb = wd * (1.3 + 0.5 * Math.sin(e * 1.7 + j + sd));
      ctx.fillStyle = `rgba(232,236,245,${(0.55 * a).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(bx, by + rb * 0.3, rb, rb * 1.35, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${(0.8 * a).toFixed(3)})`; ctx.beginPath(); ctx.arc(bx - rb * 0.35, by - rb * 0.1, rb * 0.32, 0, TAU); ctx.fill();
    }
  }
  // 垂れるしずく：先にふくらんで糸を引き、離れて落ちる（時間だけで決まるので、状態を持たない）
  function r4d_drip(ctx, x, y, L, wd, e, per, off, a, col) {
    const u = ((e + off) / per) % 1, grow = ease(u / 0.72), len = L * (0.15 + 0.85 * grow);
    ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(x, y, x, y + len); g.addColorStop(0, `rgba(${col},${(0.25 * a).toFixed(3)})`); g.addColorStop(1, `rgba(${col},${(0.6 * a).toFixed(3)})`);
    ctx.strokeStyle = g; ctx.lineWidth = wd * (u < 0.72 ? 0.55 : 0.35 * (1 - (u - 0.72) / 0.28)); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + wd * 0.6 * Math.sin(e * 1.3 + off), y + len * 0.5, x, y + (u < 0.72 ? len : L * 0.3)); ctx.stroke();
    let dy = y + len, rr = wd * (1 + 0.8 * grow);
    if (u >= 0.72) { const f = (u - 0.72) / 0.28; dy = y + L + f * f * L * 3.2; rr = wd * 1.6 * (1 - 0.3 * f); }
    ctx.fillStyle = `rgba(${col},${(0.6 * a).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(x, dy - rr * 2.2); ctx.quadraticCurveTo(x + rr * 1.1, dy - rr * 0.2, x, dy + rr); ctx.quadraticCurveTo(x - rr * 1.1, dy - rr * 0.2, x, dy - rr * 2.2); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${(0.85 * a).toFixed(3)})`; ctx.beginPath(); ctx.arc(x - rr * 0.35, dy - rr * 0.35, rr * 0.3, 0, TAU); ctx.fill();
  }
  function r4d_drawGape(ctx, st, tg, inner) {
    r4d_gapeEnsure();
    const base = ctx.getTransform ? ctx.getTransform() : null;
    const o = st.open, ec = st.e || 0, yu = -(0.04 + 0.6 * o), yl = 0.04 + 0.86 * o, UP = r4d_GP.up, LO = r4d_GP.lo;
    // 口を開くほど、上あごと下あごは口の角で大きく曲がる（楕円の口になる）。焼いた絵も細い縦の帯に切って、同じだけ曲げて描く
    // 左右で少しだけ違う曲がり（生き物らしい、わずかなゆがみ）
    const kU = 1.15 * o, asym = (x) => 1 + 0.06 * x * Math.sin(ec * 0.7 + 0.5), bU = (x) => 0.32 * kU * Math.min(1, (x / 0.97) ** 2) * asym(x), bL = (x) => -0.28 * kU * Math.min(1, (x / 0.97) ** 2) * asym(-x);
    const uR = (x) => yu + r4d_UPR(x) + bU(x), lR = (x) => yl + r4d_LOR(x) + bL(x);
    // 帯ごとに上下へずらすだけだと、ふちが階段になって切れ目が見えた。帯の両端の曲がりを結ぶ傾き（斜めのゆがみ）で貼り、隣とぴったりつなぐ
    const bent = (S2, y0, bf) => { const NS = 48, cw = S2.c.width / NS, dw = S2.w / NS; for (let i = 0; i < NS; i++) { const xa = S2.X0 + i * dw, xb = xa + dw, ya = bf(xa), sl = (bf(xb) - ya) / dw; ctx.save(); ctx.transform(1, sl, 0, 1, 0, ya - sl * xa); ctx.drawImage(S2.c, i * cw, 0, cw, S2.c.height, xa, y0 + S2.Y0, dw + 0.004, S2.h); ctx.restore(); } };
    ctx.save(); ctx.translate(st.cx, st.cy); ctx.rotate(st.tilt); ctx.scale(st.U, st.U); ctx.globalAlpha = st.a;
    ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    // 首と体の影
    let gr = ctx.createRadialGradient(0, 0.5, 0.2, 0, 0.55, 1.7); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(-1.9, -1.5, 3.8, 3.8);
    // ---- 口の中----
    const NP = 24, ym = (uR(0.97) + lR(0.97)) / 2, mouth = () => { ctx.beginPath(); for (let i = 0; i <= NP; i++) { const x = -0.97 + 1.94 * i / NP; i ? ctx.lineTo(x, uR(x)) : ctx.moveTo(x, uR(x)); } ctx.bezierCurveTo(1.0, uR(0.97) + 0.05, 0.88, ym, 0.9, ym); ctx.bezierCurveTo(0.88, ym, 1.0, lR(0.97) - 0.05, 0.97, lR(0.97)); for (let i = NP; i >= 0; i--) { const x = -0.97 + 1.94 * i / NP; ctx.lineTo(x, lR(x)); } ctx.bezierCurveTo(-1.0, lR(0.97) - 0.05, -0.88, ym, -0.9, ym); ctx.bezierCurveTo(-0.88, ym, -1.0, uR(0.97) + 0.05, -0.97, uR(0.97)); ctx.closePath(); };
    const my = (yu + yl) * 0.5 + 0.05, hgt = Math.max(0.05, yl - yu);
    ctx.save(); mouth(); ctx.clip();
    // 口の中を、同心円のグラデーションではなく、焼いておいた肉の絵で（粘膜のむら・天井の横ひだ・のどへ集まるしわ・
    //   血管・ぬれた照り・奥へ沈む暗さ）。口の開きに合わせて上下にのび、ゆっくり呼吸するように少しふくらむ
    const MT = r4d_mouthTex(), yT = yu - 0.15, yB = yl + 0.15, br = 1 + 0.012 * Math.sin(ec * 0.9);
    ctx.save(); ctx.translate(0, (yT + yB) / 2); ctx.scale(br, br); ctx.drawImage(MT, -1.1, -(yB - yT) / 2, 2.2, yB - yT); ctx.restore();
    // 天井の影（上あごの下は、さらに暗く沈む）
    gr = ctx.createLinearGradient(0, uR(0), 0, my); gr.addColorStop(0, 'rgba(14,0,6,.5)'); gr.addColorStop(1, 'rgba(14,0,6,0)'); ctx.fillStyle = gr; ctx.fillRect(-1.2, uR(0) - 0.4, 2.4, my - uR(0) + 0.4);
    // のどの奥の闇：ゆがんで、ゆっくり飲みこむように動く（線は使わない）
    const th0 = (0.12 + 0.1 * o) * (1 + 0.05 * Math.sin(ec * 1.1)), tcx = 0.015 * Math.sin(ec * 0.5), tcy = my + 0.03 + 0.01 * Math.sin(ec * 0.7);
    ctx.save(); ctx.translate(tcx, tcy); ctx.rotate(0.12 * Math.sin(ec * 0.33)); ctx.scale(1.35, 0.88); gr = ctx.createRadialGradient(0.02, 0.015, 0, 0, 0, th0 * 1.45); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(2,0,1,.96)'); gr.addColorStop(0.75, 'rgba(12,0,5,.45)'); gr.addColorStop(1, 'rgba(20,0,8,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, th0 * 1.45, 0, TAU); ctx.fill(); ctx.restore();
    // 上あご：二本の淡い盛り上がり（内側の歯列が並ぶ）と、真ん中の溝
    for (const sg of [-1, 1]) {
      const x0 = sg * 0.3, y0 = uR(0.3) + 0.06, x1 = sg * 0.08, y1 = my - 0.1;
      gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(205,140,155,.34)'); gr.addColorStop(1, 'rgba(120,40,60,0)');
      ctx.strokeStyle = gr; ctx.lineWidth = 0.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(sg * 0.22, (y0 + y1) / 2, x1, y1); ctx.stroke();
      for (let i = 0; i < 9; i++) { const hz = hsh(i, sg + 40); if (hz < 0.1) continue; // ところどころ抜けている
        const u = i / 8, x = lerp(x0, x1, u) + sg * 0.02 * Math.sin(u * 3) + (hz - 0.5) * 0.012, y = lerp(y0, y1, u), s2 = 0.038 * (1 - 0.55 * u) * (0.4 + 0.6 * o) * (0.65 + 0.7 * hsh(i, sg + 41)), lean = (hsh(i, sg + 42) - 0.5) * 0.5;
        gr = ctx.createLinearGradient(x, y, x, y + s2); gr.addColorStop(0, `rgba(${150 + 40 * hz | 0},${110 + 40 * hz | 0},95,.9)`); gr.addColorStop(0.6, `rgba(245,${225 + 20 * hz | 0},${190 + 40 * hz | 0},.95)`); gr.addColorStop(1, 'rgba(225,232,236,.75)'); ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(x - s2 * 0.3, y - s2 * 0.1); ctx.quadraticCurveTo(x - s2 * 0.2, y + s2 * 0.6, x - sg * s2 * 0.25 + lean * s2, y + s2 * 1.05); ctx.quadraticCurveTo(x + s2 * 0.12, y + s2 * 0.5, x + s2 * 0.3, y - s2 * 0.1); ctx.closePath(); ctx.fill(); }
    }
    ctx.strokeStyle = 'rgba(40,4,16,.5)'; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(0, uR(0) + 0.05); ctx.quadraticCurveTo(0.01, (uR(0) + my) / 2, 0, my - 0.12); ctx.stroke();
    // 下あごの床：舌の鞘のふくらみ（つやのある肉色）
    gr = ctx.createRadialGradient(0, yl - 0.12, 0, 0, yl - 0.12, 0.38); gr.addColorStop(0, 'rgba(205,120,140,.62)'); gr.addColorStop(0.6, 'rgba(150,60,85,.3)'); gr.addColorStop(1, 'rgba(110,40,60,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, yl - 0.12, 0.42, 0.17, 0, 0, TAU); ctx.fill();
    // 中にあるもの（のみこまれていく人など）は、口の中の闇の上、歯とあごの下に描く
    if (inner && base) { ctx.save(); ctx.setTransform(base); inner(ctx); ctx.restore(); }
    // 歯ぐき（唇の内側の厚い肉）
    ctx.lineJoin = 'round';
    for (const [fn, sgn] of [[uR, 1], [lR, -1]]) {
      // 歯ぐきは一定の太さの線ではなく、厚みがふぞろいにふくらむ肉の帯（内側へ暗く沈み、ふちだけぬれて光る）
      const NG = 48, th = (x) => 0.05 + 0.028 * Math.sin(x * 9.3 + sgn * 1.7) * Math.sin(x * 4.1 - 0.6) + 0.016 * hsh(Math.floor(x * 14 + 20), sgn + 3);
      ctx.beginPath(); for (let i = 0; i <= NG; i++) { const x = -0.96 + 1.92 * i / NG; i ? ctx.lineTo(x, fn(x) - sgn * 0.012) : ctx.moveTo(x, fn(x) - sgn * 0.012); } for (let i = NG; i >= 0; i--) { const x = -0.96 + 1.92 * i / NG; ctx.lineTo(x, fn(x) + sgn * th(x)); } ctx.closePath();
      const gy0 = fn(0), gg = ctx.createLinearGradient(0, gy0 - sgn * 0.01, 0, gy0 + sgn * 0.09); gg.addColorStop(0, 'rgba(150,62,80,.97)'); gg.addColorStop(0.45, 'rgba(112,36,54,.95)'); gg.addColorStop(1, 'rgba(46,6,18,.9)'); ctx.fillStyle = gg; ctx.fill();
      ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) { const x = -0.9 + 1.8 * hsh(i, sgn + 7), y = fn(x) + sgn * th(x) * 0.35, rr = 0.03 + 0.04 * hsh(i, sgn + 8); const q = ctx.createRadialGradient(x, y, 0, x, y, rr); q.addColorStop(0, 'rgba(230,140,160,.16)'); q.addColorStop(1, 'rgba(230,140,160,0)'); ctx.fillStyle = q; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      ctx.restore();
    }
    // 外側の歯列：細く、のどの方へ反り返った歯（上と下）。半ば透ける象牙色
    // 歯は一本ずつ、大きさ・向き・色（象牙色〜黄ばみ）がふぞろい。ところどころ欠けて、根元は歯ぐきの影に沈む
    const row = (fn, dir, x0, x1, n, sz) => { for (let i = 0; i < n; i++) { const hz = hsh(i + n, x0 * 7 + dir); if (hz < 0.08) continue;
      const u = i / (n - 1), x = lerp(x0, x1, u) + (hsh(i, x0 * 3) - 0.5) * 0.02, y = fn(x) + dir * 0.035, s2 = sz * (0.4 + 0.6 * o) * (0.55 + 0.75 * hsh(i, x0 + 5)), back = -Math.sign(x) * s2 * (0.2 + 0.35 * hsh(i, x0 + 9)), yel = hsh(i, x0 + 13);
      gr = ctx.createLinearGradient(x, y, x, y + dir * s2); gr.addColorStop(0, `rgba(${120 + 50 * yel | 0},${80 + 40 * yel | 0},70,.95)`); gr.addColorStop(0.25, `rgba(${215 + 20 * yel | 0},${195 + 15 * yel | 0},${150 + 40 * (1 - yel) | 0},.97)`); gr.addColorStop(0.7, `rgba(252,${246 - 30 * yel | 0},${226 - 50 * yel | 0},.97)`); gr.addColorStop(1, 'rgba(220,234,240,.8)'); ctx.fillStyle = gr;
      const tipC = hz < 0.2 ? 0.7 : 1; // 欠けた歯
      ctx.beginPath(); ctx.moveTo(x - s2 * 0.22, y); ctx.quadraticCurveTo(x - s2 * 0.15, y + dir * s2 * 0.6, x + back * tipC, y + dir * s2 * tipC); if (tipC < 1) ctx.lineTo(x + back * tipC + s2 * 0.08, y + dir * s2 * tipC * 0.92); ctx.quadraticCurveTo(x + s2 * 0.08, y + dir * s2 * 0.45, x + s2 * 0.22, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(40,6,14,.35)'; ctx.beginPath(); ctx.ellipse(x, y + dir * s2 * 0.06, s2 * 0.26, s2 * 0.08, 0, 0, TAU); ctx.fill(); } };
    for (const sg of [-1, 1]) { row(uR, 1, sg * 0.9, sg * 0.42, 9, 0.05); row(lR, -1, sg * 0.9, sg * 0.18, 13, 0.055); }
    if (tg && tg.len > 0.01) {
      const L2 = tg.len, sp2 = tg.spread, y0 = yl - 0.1;
      ctx.lineCap = 'round'; ctx.strokeStyle = '#2a0711'; ctx.lineWidth = 0.028; ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(tg.wig * 0.06, y0 + L2 * 0.5, tg.wig * 0.02, y0 + L2 * 0.8); ctx.stroke();
      ctx.lineWidth = 0.016; for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.moveTo(tg.wig * 0.02, y0 + L2 * 0.8); ctx.quadraticCurveTo(s2 * sp2 * 0.08, y0 + L2 * 0.92, s2 * sp2 * 0.17, y0 + L2); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,190,200,.3)'; ctx.lineWidth = 0.006; ctx.beginPath(); ctx.moveTo(-0.006, y0 + 0.02); ctx.quadraticCurveTo(tg.wig * 0.06 - 0.006, y0 + L2 * 0.5, tg.wig * 0.02 - 0.006, y0 + L2 * 0.75); ctx.stroke();
    }
    // ぬれた光：歯ぐきと唇のふちに沿った、細長いやわらかな照り。ゆっくりずれて動く（明滅はしない）
    ctx.globalCompositeOperation = 'lighter';
    const dr = 0.012 * Math.sin(ec * 0.8), sl2 = (fn, x) => Math.atan2(fn(x + 0.02) - fn(x - 0.02), 0.04);
    for (const [gx, up, rx2, ry2, a2] of [[-0.6, 1, 0.2, 0.03, 0.26], [0.52, 1, 0.18, 0.026, 0.22], [-0.36, 0, 0.22, 0.03, 0.24], [0.4, 0, 0.16, 0.024, 0.2], [-0.08, 0, 0.12, 0.022, 0.16]]) {
      const fn = up ? uR : lR, gy = fn(gx) + (up ? 0.11 : -0.1);
      r4d_glint(ctx, gx + dr, gy + dr * 0.4, rx2, ry2, a2 * Math.min(1, o * 2), sl2(fn, gx));
    }
    r4d_glint(ctx, -0.1 + dr, tcy - th0 * 1.5, 0.14, 0.03, 0.12 * Math.min(1, o * 2), 0);
    ctx.globalCompositeOperation = 'source-over';
    // 口の角：のびた頬の皮膜（暗く、しわが寄る）
    for (const sg of [-1, 1]) {
      const xa = sg * 0.97, ya = uR(0.97), yb = lR(0.97);
      gr = ctx.createLinearGradient(sg * 0.7, 0, xa, 0); gr.addColorStop(0, 'rgba(36,4,14,0)'); gr.addColorStop(1, 'rgba(36,4,14,.88)'); ctx.fillStyle = gr; ctx.fillRect(Math.min(sg * 0.7, xa), -1.6, 0.27, 3.2);
      for (let q = 0; q < 3; q++) { const yy = lerp(ya, yb, 0.28 + q * 0.22); ctx.strokeStyle = 'rgba(0,0,0,.24)'; ctx.lineWidth = 0.01; ctx.beginPath(); ctx.moveTo(xa, yy); ctx.quadraticCurveTo(sg * 0.9, yy + 0.03, sg * 0.83, yy + 0.01); ctx.stroke(); }
    }
    ctx.restore();
    // 頬の外側（上あごと下あごのあいだの、口の角の外）
    for (const sg of [-1, 1]) { gr = ctx.createLinearGradient(sg * 0.9, 0, sg * 1.1, 0); gr.addColorStop(0, '#2a1a14'); gr.addColorStop(1, '#060403'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(sg * 0.97, uR(0.97) - 0.02); ctx.bezierCurveTo(sg * 1.12, uR(0.97) + 0.02, sg * 1.1, lR(0.97) - 0.02, sg * 0.98, lR(0.97) + 0.03); ctx.bezierCurveTo(sg * 1.0, lR(0.97) - 0.05, sg * 0.9, ym, sg * 0.9, ym); ctx.bezierCurveTo(sg * 0.9, ym, sg * 1.0, uR(0.97) + 0.05, sg * 0.97, uR(0.97) - 0.02); ctx.fill(); }
    // ---- 唾液：上下の歯ぐきのあいだにのびる糸。開くほど細くなり、ひとつずつ切れて、上の歯から垂れるしずくになる ----
    if (o > 0.06) {
      ctx.save(); mouth(); ctx.clip();
      const SL = [[-0.7, -0.6, 0.012, 9], [-0.42, -0.3, 0.008, 0.7], [0.12, 0.2, 0.006, 0.55], [0.46, 0.56, 0.01, 0.85], [0.76, 0.68, 0.008, 9]];
      SL.forEach(([xu, xl, w2, brk], i) => {
        const a = 1 - smst(brk - 0.08, brk, o);
        if (a > 0.01) r4d_strand(ctx, xu, uR(xu) + 0.05, xl, lR(xl) - 0.05, 0.1 + 0.14 * o, w2 * (1.25 - 0.6 * o), a, ec, i);
        const hang = smst(brk - 0.08, brk + 0.05, o);
        if (hang > 0.01) r4d_drip(ctx, xu, uR(xu) + 0.06, 0.14 + 0.16 * hsh(i, 5), w2 * 1.3, ec, 2.6 + 0.8 * hsh(i, 6), i * 0.61, hang, '232,232,242');
      });
      ctx.restore();
    }
    // ---- 牙：上あごの前から、たたんでいた牙が起き上がる。鞘の肉、細い溝、半ば透ける先、毒のしずく ----
    for (const sg of [-1, 1]) {
      const bx = sg * 0.3, by = uR(0.3) + 0.01, L = 0.07 + 0.55 * o, tx = sg * (0.27 - 0.05 * o), ty = by + L, wB = 0.045;
      gr = ctx.createRadialGradient(bx, by + 0.03, 0, bx, by + 0.03, 0.1); gr.addColorStop(0, 'rgba(200,110,130,.95)'); gr.addColorStop(1, 'rgba(150,60,85,.0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(bx, by + 0.04, 0.075, 0.06 + 0.06 * o, 0, 0, TAU); ctx.fill();
      gr = ctx.createLinearGradient(bx - wB, 0, bx + wB, 0); gr.addColorStop(0, '#857862'); gr.addColorStop(0.35, '#f1eadb'); gr.addColorStop(0.55, '#fffdf6'); gr.addColorStop(1, '#a29678');
      const fang = () => { ctx.beginPath(); ctx.moveTo(bx - wB, by); ctx.bezierCurveTo(bx - wB * 0.9, by + L * 0.45, tx - sg * 0.01, ty - L * 0.25, tx, ty); ctx.bezierCurveTo(tx + sg * 0.012, ty - L * 0.3, bx + wB * 0.9, by + L * 0.4, bx + wB, by); ctx.closePath(); };
      ctx.fillStyle = gr; fang(); ctx.fill();
      ctx.save(); fang(); ctx.clip(); gr = ctx.createLinearGradient(0, by, 0, ty); gr.addColorStop(0, 'rgba(120,60,50,.35)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(0.8, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(190,225,235,.55)'); ctx.fillStyle = gr; ctx.fillRect(bx - 0.2, by, 0.4, L + 0.02); ctx.restore();
      ctx.strokeStyle = 'rgba(70,50,30,.35)'; ctx.lineWidth = 0.004; ctx.beginPath(); ctx.moveTo(bx + sg * 0.006, by + 0.03); ctx.quadraticCurveTo(bx + sg * 0.004, by + L * 0.55, tx + sg * 0.002, ty - L * 0.1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.78)'; ctx.lineWidth = 0.006; ctx.beginPath(); ctx.moveTo(bx - sg * 0.016, by + 0.02); ctx.quadraticCurveTo(bx - sg * 0.014, by + L * 0.5, tx - sg * 0.005, ty - L * 0.15); ctx.stroke();
      // 牙の先から、毒のしずくが糸を引いて垂れ、落ちる
      if (o > 0.35) r4d_drip(ctx, tx, ty - 0.004, 0.06 + 0.09 * o, 0.012, ec, 2.1, sg > 0 ? 0.9 : 0, smst(0.35, 0.7, o), '226,222,170');
    }
    // ---- 下あご・上あご（焼いておいた絵）----
    bent(LO, yl, bL); bent(UP, yu, bU);
    // 下唇のふちに、細い唾液のつやと、こぼれるしずく
    if (o > 0.3) { ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(230,235,245,${(0.22 * smst(0.3, 0.8, o)).toFixed(3)})`; ctx.lineWidth = 0.008; ctx.beginPath(); for (let i = 0; i <= 16; i++) { const x = -0.8 + 1.6 * i / 16; i ? ctx.lineTo(x, lR(x) - 0.012) : ctx.moveTo(x, lR(x) - 0.012); } ctx.stroke();
      for (const [xx, pp, oo] of [[-0.6, 2.7, 0.2], [0.42, 3.1, 1.4]]) r4d_drip(ctx, xx, lR(xx) + 0.02, 0.1, 0.009, ec, pp, oo, 0.75 * smst(0.3, 0.8, o), '232,232,242'); }
    // ---- 目：まぶたのない金色の目、縦長の瞳（口を開くほど細く）。瞳は、ゆっくり見る方向へ寄る ----
    for (const sg of [-1, 1]) {
      const ex = sg * 0.7, ey = yu - 0.3 + bU(0.7), rx = 0.135, ry = 0.105, rot = sg * 0.22, pxo = (st.lx || 0) * rx * 0.28, pyo = (st.ly || 0) * ry * 0.18;
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, rot, 0, TAU); ctx.clip();
      gr = ctx.createRadialGradient(ex - sg * 0.02, ey + 0.02, 0, ex, ey, rx); gr.addColorStop(0, '#f0c040'); gr.addColorStop(0.5, '#b07818'); gr.addColorStop(0.88, '#503008'); gr.addColorStop(1, '#140a02'); ctx.fillStyle = gr; ctx.fillRect(ex - rx, ey - ry, rx * 2, ry * 2);
      for (let q = 0; q < 40; q++) { const an = q / 40 * TAU + hsh(q, sg) * 0.1, r0 = 0.25 + 0.2 * hsh(q, 3); ctx.strokeStyle = q % 3 ? 'rgba(70,36,6,.45)' : 'rgba(255,225,130,.3)'; ctx.lineWidth = 0.004; ctx.beginPath(); ctx.moveTo(ex + Math.cos(an) * rx * r0, ey + Math.sin(an) * ry * r0); ctx.lineTo(ex + Math.cos(an) * rx * 0.96, ey + Math.sin(an) * ry * 0.96); ctx.stroke(); }
      for (let q = 0; q < 9; q++) { ctx.fillStyle = 'rgba(40,18,2,.5)'; ctx.beginPath(); ctx.arc(ex + (hsh(q, 7 + sg) - 0.5) * rx * 1.4, ey + (hsh(q, 9 + sg) - 0.5) * ry * 1.4, 0.008 + 0.01 * hsh(q, 2), 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#010000'; ctx.beginPath(); ctx.ellipse(ex + pxo, ey + pyo, 0.014 + 0.016 * (1 - o), ry * 0.95, rot, 0, TAU); ctx.fill();
      gr = ctx.createLinearGradient(0, ey - ry, 0, ey + 0.01); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(ex - rx, ey - ry, rx * 2, ry * 1.1);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,248,.92)'; ctx.beginPath(); ctx.ellipse(ex - sg * 0.045, ey - 0.02, 0.026, 0.013, -0.5 * sg, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,248,.5)'; ctx.beginPath(); ctx.arc(ex + sg * 0.05, ey + 0.05, 0.007, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(8,5,2,.95)'; ctx.lineWidth = 0.016; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, rot, 0, TAU); ctx.stroke();
      // 眉の板が、目の内側へ低くかぶさる（にらむ目つき）
      gr = ctx.createLinearGradient(ex, ey - ry * 1.6, ex, ey); gr.addColorStop(0, 'rgba(70,58,36,1)'); gr.addColorStop(0.7, 'rgba(30,24,14,.95)'); gr.addColorStop(1, 'rgba(10,8,4,.0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(ex + sg * rx * 1.25, ey - ry * 1.5); ctx.lineTo(ex - sg * rx * 1.35, ey - ry * 1.1); ctx.quadraticCurveTo(ex - sg * rx * 1.2, ey - ry * 0.1, ex - sg * rx * 0.75, ey - ry * 0.15); ctx.quadraticCurveTo(ex, ey - ry * 0.75, ex + sg * rx * 1.05, ey - ry * 0.95); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(200,180,130,.35)'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(ex + sg * rx * 1.2, ey - ry * 1.48); ctx.lineTo(ex - sg * rx * 1.3, ey - ry * 1.1); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------- No. 03 森 ----------------
  const FL = [];
  const FS_SPR = [], FS_SICK = [];
  const FO = { start: 0, next: 1, snake: null, drop: null, dropNext: R(9, 15), skin: null, mx: -1, my: -1, mt: -9, loop: 1, per: null, shoe: null, pet: [], far: null, farNext: R(8, 14), shake: -9 }; // 周回・奥の人・遠くで落ちる影
  {
    r4d_FLOWERS.forEach((c, i) => { const f = r4d_makeFlower(c, i); FS_SPR.push(f); FS_SICK.push(r4d_sickFlower(f)); }); // もっと美しく、色あざやかな花
    snEnsure(); r4d_gapeEnsure(); // 正面から見た大蛇の頭も、先に焼いておく
    cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); FO.mx = e.clientX - r.left; FO.my = e.clientY - r.top; FO.mt = T; });
  }
  const fScale = () => Math.min(W(), H()) / 800;
  function addFlower(px, py) {
    const u = Math.random(), s = fScale();
    const r = (u < 0.5 ? R(10, 24) : u < 0.8 ? R(26, 46) : u < 0.94 ? R(52, 86) : R(96, 142)) * s; // 大きさをばらばらに。ときどき大きな花も咲く
    FL.push({ x: px, y: py, r, rot: R(0, TAU), spin: R(-0.05, 0.05), spr: Math.floor(R(0, FS_SPR.length)), t0: T, state: 0, eat: 0, wilt: 0 });
  }
  function coverage() { let a = 0; for (const f of FL) if (!f.state) a += Math.PI * f.r * f.r * 0.62; return a / (W() * H()); }
  // --- forest: 地を這う蛇（先頭に続く動き）---
  // 体の長さ・太さは画面の短い辺に合わせる。手前（画面の下）ほど少し大きく見える
  const snLb = () => Math.max(W(), H()) * r4d_GIANT; // 花を食べに来る蛇は、画面を覆うほど巨大に（体の長さは画面の長い辺の何倍も）
  const r4d_GIANT = 2.6, r4d_SPD = 0.085; // 巨体なので、体の長さに比べてゆっくり這う
  const snK = (y) => 0.84 + 0.32 * clamp(y / H(), 0, 1);
  const snSafe = () => { const w = W(), h = H(), m = snLb() * 0.08; return { x0: Math.max(w * 0.16, m * 2), x1: w - Math.max(w * 0.16, m * 2), y0: Math.max(h * 0.58, 150), y1: h - 90 - m * 2.4 }; };
  const angW = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  function snMove(sn, dt) {
    const Lb = snLb(), k = snK(sn.y), tx = sn.wp[sn.wi][0], ty = sn.wp[sn.wi][1];
    const want = Math.atan2(ty - sn.y, tx - sn.x), turn = 1.05 * (0.35 + sn.v / (r4d_SPD * Lb));
    sn.th += clamp(angW(want - sn.th), -turn * dt, turn * dt);
    sn.v += (sn.vT - sn.v) * (1 - Math.exp(-dt / 0.75)); // 重さのある加速と減速
    sn.dist += sn.v * dt;
    const lam = 0.4 * Lb, A = 0.52 * (sn.tree ? lerp(0.1, 1, smst(H() * 0.26, H() * 0.5, sn.y)) : 1), ph = sn.th + A * Math.sin(TAU * sn.dist / lam); // 大木の上では、枝に沿って小さくうねる
    sn.x += Math.cos(ph) * sn.v * k * dt; sn.y += Math.sin(ph) * sn.v * k * dt;
    const last = sn.trail[sn.trail.length - 1];
    if (!last || Math.hypot(sn.x - last.x, sn.y - last.y) > Math.max(1.2, Lb / 1500)) sn.trail.push({ x: sn.x, y: sn.y, k });
    return Math.hypot(tx - sn.x, ty - sn.y);
  }
  // 道（頭の通った跡）を後ろへたどり、体の長さぶんの背骨を取り出す
  function snSpine(trail, Lb, R0, n, from) {
    const sp = []; let j = trail.length - 1, acc = 0, need = 0, i = 0;
    const step = Lb / (n - 1);
    let px = from ? from.x : trail[j].x, py = from ? from.y : trail[j].y, pk = trail[j].k;
    sp.push({ x: px, y: py, u: 0, r: R0 * pk * snTaper(0) }); i = 1; need = step;
    for (j = trail.length - 2; j >= 0 && i < n; j--) {
      const q = trail[j], seg = Math.hypot(q.x - px, q.y - py) / ((q.k + pk) / 2);
      while (i < n && acc + seg >= need) { const t = (need - acc) / (seg || 1); const x = px + (q.x - px) * t, y = py + (q.y - py) * t, kk = pk + (q.k - pk) * t; const u = i / (n - 1); sp.push({ x, y, u, r: R0 * kk * snTaper(u) }); i++; need += step; }
      acc += seg; px = q.x; py = q.y; pk = q.k;
    }
    return sp;
  }
  function snStart() {
    const w = W(), h = H(), Lb = snLb(), side = 1, S = snSafe();
    // 大蛇は、手前の大木（右上から張り出す太い枝）を伝って現れ、地面へ降りてくる。この木は大蛇だけが使う
    const R0 = Lb * 0.034 * 0.86, ex = w + Lb * 0.03, ey = branchY(w + 30) - R0 * 0.35;
    const bx = Math.max(brX0() + (w - brX0()) * 0.3, w * 0.58);
    // 巨体は、画面の手前を大きく横切って花を食べ、まん中で止まって、こちらへ口を開ける
    const wp = [[bx, branchY(bx) - R0 * 0.35, 1], [bx - w * 0.05, h * 0.5, 1], [w * R(0.6, 0.7), h * R(0.68, 0.8)], [w * R(0.42, 0.58), h * R(0.5, 0.62)]];
    wp.push([side > 0 ? -Lb * 1.6 : w + Lb * 1.6, h * 0.7]);
    const sn = { t0: T, x: 0, y: 0, th: 0, v: r4d_SPD * Lb, vT: r4d_SPD * Lb, dist: 0, trail: [], wp, wi: 0, mode: 'move', mT: 0, look: 0, lift: 0, lunge: [0, 0], strike: -9, sx: 0, sy: 0, ang: 0, tg: { next: T + 0.6, t0: -9, n: 0, dur: 0 }, lick: null, shot: null, side, tree: true };
    // 画面の外（大木の枝の先）から入ってくる：先に、外側で体ぶんの道を作っておく
    const back = Lb * 1.25 * 1.1;
    sn.x = ex + side * back; sn.y = ey; sn.th = Math.atan2(ey - sn.y, ex - sn.x);
    sn.wp.unshift([ex, ey]);
    BR.kick = T;
    let guard = 0; while (Math.hypot(ex - sn.x, ey - sn.y) > 8 && guard++ < 4000) snMove(sn, 1 / 60);
    sn.wi = 1;
    FO.snake = sn;
  }
  function snMouth(sn) { const hw = snR(sn) * 1.45, hl = hw * 2 * SNK.HWp / SNK.HHp; return [sn.hx + Math.cos(sn.ang) * hl * 0.8, sn.hy + Math.sin(sn.ang) * hl * 0.8, hl]; }
  const snR = (sn) => snLb() * 0.03 * snK(sn.y) * (1 + 0.1 * sn.lift);
  function snStep(sn, dt) {
    const Lb = snLb(), e = T - sn.t0;
    // ポインターが頭の近くに来たら、止まって首をもたげ、そちらを見る
    const near = FO.mt > T - 0.6 && Math.hypot(FO.mx - sn.x, FO.my - sn.y) < Lb * 0.22;
    if (near && sn.mode === 'move' && sn.wi < sn.wp.length - 1) { sn.mode = 'watch'; sn.mT = T; }
    if (sn.mode === 'watch') { sn.vT = 0; if (near) sn.mT = Math.max(sn.mT, T - 1); if (T - sn.mT > 3.2) sn.mode = 'move'; }
    else if (sn.mode === 'strike') { sn.vT = 0; if (T - sn.strike > 2.2) sn.mode = 'move'; }
    else if (sn.mode === 'pause') { sn.vT = 0; if (T - sn.mT > 2.4) { if (sn.wi === sn.wp.length - 2 && !sn.gape) { sn.mode = 'gape'; const hw = snR(sn) * 1.45; sn.gape = { t0: T, x0: sn.hx, y0: sn.hy, U0: hw * 1.05, tilt: 0 }; } else { sn.mode = 'move'; sn.wi = Math.min(sn.wp.length - 1, sn.wi + 1); } } }
    else if (sn.mode === 'gape') sn.vT = 0;
    let dist = 1e9;
    if (sn.mode === 'move') { sn.vT = r4d_SPD * Lb; }
    dist = snMove(sn, dt);
    if (sn.mode === 'move' && sn.wi < sn.wp.length - 1 && sn.wp[sn.wi][2]) { if (dist < Lb * 0.05) sn.wi += 1; } // 大木から降りる途中の目印では止まらない
    else if (sn.mode === 'move' && sn.wi < sn.wp.length - 1) {
      if (dist < Lb * 0.1) sn.vT = r4d_SPD * Lb * smst(0.01, 0.1, dist / Lb) + 0.012 * Lb;
      if (dist < Lb * 0.025) { sn.mode = 'pause'; sn.mT = T; sn.lick = { t0: T + 0.5, ang: snDense(sn) }; if (sn.wi === sn.wp.length - 2) sn.shot = snSpine(sn.trail, Lb, Lb * 0.034, 64).map((p) => ({ ...p })), sn.shotTrail = sn.trail.slice(-3000), sn.shotAng = sn.ang; }
    }
    // 首をもたげる・見る・打つ
    const lookOn = sn.mode === 'watch' || sn.mode === 'strike';
    sn.lift += ((lookOn ? 1 : 0) - sn.lift) * (1 - Math.exp(-dt / 0.35));
    let tgtLook = 0;
    if (lookOn) { const ax = sn.mode === 'strike' ? sn.sx : FO.mx, ay = sn.mode === 'strike' ? sn.sy : FO.my; tgtLook = clamp(angW(Math.atan2(ay - sn.y, ax - sn.x) - (sn.base == null ? sn.th : sn.base)), -1.1, 1.1); }
    sn.look += (tgtLook - sn.look) * (1 - Math.exp(-dt / 0.3));
    if (sn.mode === 'strike') {
      const s = T - sn.strike, hl = snR(sn) * 3.3;
      const back = -smst(0, 0.55, s) * (1 - smst(0.55, 0.62, s)) * 0.5, out = smst(0.55, 0.66, s) * (1 - smst(0.8, 1.6, s)) * 1.1;
      const a = sn.base + sn.look; sn.lunge = [Math.cos(a) * hl * (back + out), Math.sin(a) * hl * (back + out)];
    } else { sn.lunge[0] *= Math.exp(-dt * 6); sn.lunge[1] *= Math.exp(-dt * 6); }
    // 花を食べる：口の近くの花は、口へ吸いこまれる
    const [mx, my, hl] = snMouth(sn);
    for (const f of FL) if (!f.state && Math.hypot(f.x - mx, f.y - my) < hl * 0.55 + f.r * 0.5) f.state = 1;
    // 止まったとき、舌を長く伸ばして遠くの花をなめとる
    if (sn.lick) {
      const s = T - sn.lick.t0, L2 = Math.min(W(), H()) * 0.42 * Math.sin(Math.PI * smst(0, 1.6, s)), sw = Math.sin(clamp(s / 1.6, 0, 1) * Math.PI * 2) * 0.45, a = sn.ang + clamp(angW(sn.lick.ang - sn.ang), -0.8, 0.8) + sw;
      sn.lick.len = Math.max(0, L2); sn.lick.a = a;
      if (s > 0 && L2 > 0) for (const f of FL) if (!f.state) { const dx = f.x - mx, dy = f.y - my, al = dx * Math.cos(a) + dy * Math.sin(a), pr = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (al > 0 && al < L2 && pr < f.r * 0.6 + 10) f.state = 1; }
      if (s > 1.7) sn.lick = null;
    }
    uX = clamp(uX - dt * 0.06, 0, 1);
    // 最後の目印（画面の外）へ向かい始めたら、残りの花はしおれていく
    if (sn.wi === sn.wp.length - 1) for (const f of FL) if (!f.state && Math.random() < dt * 0.6) f.state = 3;
    const sp = snSpine(sn.trail, Lb, Lb * 0.034, 64);
    sn.sp = sp;
    const w = W(), h = H(), m = Lb * 0.1;
    const off = sp.every((p) => p.x < -m || p.x > w + m || p.y < -m || p.y > h + m) && (sn.x < -m || sn.x > w + m);
    // 口を開けて迫るあいだ、残りの花はすべて口の中へ吸いこまれる。画面が口の中の闇になったら、蛇は消え、闇がゆっくり晴れる
    if (sn.gape) {
      const ge = T - sn.gape.t0;
      for (const f of FL) if (!f.state && Math.random() < dt * (0.3 + 2.4 * smst(1.2, 4.2, ge))) f.state = 1;
      if (ge > 6.4) { for (const f of FL) f.state = 2; FO.r4dDark = T; }
    }
    if ((sn.wi === sn.wp.length - 1 && off) || e > 90 || (sn.gape && T - sn.gape.t0 > 6.4)) {
      FL.length = 0; FO.snake = null; FO.start = T; FO.next = T + 2; uX = 0;
      FO.loop += 1; perPlan(); // 次の周へ
      if (sn.shot) FO.skin = { trail: sn.shotTrail, t0: T + 1.2, crawl: -1, off: 0 }; // 脱け殻を残していく
    }
    if (sn.trail.length > 4000) sn.trail.splice(0, sn.trail.length - 4000);
  }
  // 花がいちばん多い方向
  function snDense(sn) { let bx = 0, by = 0; for (const f of FL) if (!f.state) { const dx = f.x - sn.x, dy = f.y - sn.y, d = Math.hypot(dx, dy) || 1; bx += dx / d / (1 + d / 300); by += dy / d / (1 + d / 300); } return Math.atan2(by, bx); }
  // 頭の向き：道の向き（首の少し後ろから頭へ）
  // 体の S 字のうねりを、頭まではそのまま伝えない（首の先と少し後ろの向きを混ぜ、時間でなめらかにする）。本物の蛇のように、頭は落ち着いて進む
  function snHeadPose(sn, dt) {
    const sp = sn.sp; if (!sp || sp.length < 10) return;
    const a = sp[0], b = sp[3], c2 = sp[9], near = Math.atan2(a.y - b.y, a.x - b.x), far = Math.atan2(a.y - c2.y, a.x - c2.x);
    const base = near + angW(far - near) * 0.55, k = 1 - Math.exp(-(dt || 1 / 60) / 0.2);
    sn.base = sn.base == null ? base : sn.base + angW(base - sn.base) * k;
  }
  // 首を見る方向へ曲げ、打つときは前へ伸ばす。持ち上げた首は、少し太く見える
  function snPose(sn) {
    const sp = sn.sp.map((p) => ({ ...p })), m = 9;
    if (Math.abs(sn.look) > 0.002 || Math.hypot(sn.lunge[0], sn.lunge[1]) > 0.1 || sn.lift > 0.01) {
      for (let j = m - 1; j >= 0; j--) {
        const k = (m - j) / m, o = sn.sp[j], p = sn.sp[j + 1], dx = o.x - p.x, dy = o.y - p.y, a = sn.look * k * k, c = Math.cos(a), s = Math.sin(a);
        sp[j].x = sp[j + 1].x + dx * c - dy * s; sp[j].y = sp[j + 1].y + dx * s + dy * c;
      }
      for (let j = 0; j < m; j++) { const k = Math.pow((m - j) / m, 2); sp[j].x += sn.lunge[0] * k; sp[j].y += sn.lunge[1] * k; sp[j].r *= 1 + 0.12 * sn.lift * k; }
    }
    return sp;
  }
  function stepForest(dt) {
    const sn = FO.snake;
    if (!sn) {
      const age = T - FO.start;
      if (T > FO.next) { for (let k = 0; k < 5; k++) { const fx2 = R(0, W()), fy2 = R(H() * 0.08, H() * 0.98); if (perFree(fx2, fy2)) { addFlower(fx2, fy2); break; } } FO.next = T + Math.max(0.12, 1.5 * Math.exp(-age / 30)); } // 咲く間隔を短く（時間の進みを速く）。奥の人の上には咲かせない
      const cov = coverage(), thr = W() < 700 ? 0.76 : 0.92, P = FO.per;
      uX = clamp((cov - 0.3) / (W() < 700 ? 0.8 : 1.0), 0, 1) * 0.85; // 濁りは控えめに（花の色を残す）
      // 花が咲き誇った周（3周目〜の奇数の周）は、先に奥の人が走ってくる。のみこまれたあとで、大蛇が大木を伝って来る
      if (P && P.kind === 'run' && P.ph !== 'done') { if (P.ph === 'wait' && cov > thr * 0.93) perRunStart(); }
      else if (cov > thr && (!P || P.kind !== 'run' || T - P.tDone > 2.5)) snStart(); // 花で埋まった：大木を伝って、蛇が花を食べに来る（細い画面は早めに）
    } else snStep(sn, dt);
    perStep(dt);
    { // いまの場面を音（bgm.js）へ知らせる。calm（花が咲く）・bloom（花で埋まりかけ）・snake・gape（口を開けて迫る）・run（人が走ってくる）・eat（のみこまれる）
      const s3 = FO.snake, P3 = FO.per; let md = 'calm';
      if (P3 && P3.kind === 'run' && (P3.ph === 'run' || P3.ph === 'plead')) md = 'run';
      else if (P3 && P3.kind === 'run' && P3.ph === 'eaten') md = 'eat';
      else if (s3 && s3.gape) md = 'gape';
      else if (s3) md = 'snake';
      else if (T - FO.start > 25) md = 'bloom';
      if (B.dataset.forest !== md) B.dataset.forest = md;
    }
    if (FO.snake && FO.snake.sp) { snHeadPose(FO.snake, dt); const s2 = FO.snake; s2.hx = s2.sp[0].x + s2.lunge[0]; s2.hy = s2.sp[0].y + s2.lunge[1]; s2.ang = (s2.base || 0) + s2.look; }
    const snn = FO.snake, gst = snn && snn.gape ? r4d_gapeState(snn) : null, mo = gst ? [gst.cx, gst.cy + gst.U * 0.1] : snn && snn.hx != null ? snMouth(snn) : [W() / 2, H() / 2];
    { // 大きく描く口の中と、こちらへ走ってくる人の上では、チョークの線を弱め、描きこんだ肉や布の陰影を見せる（ゆっくり変える）
      const hh = H() || 1, ia = INKM.a, ib = INKM.b, P4 = FO.per, ea = (v, t) => v + (t - v) * Math.min(1, dt * 2.5);
      if (gst) { ia[0] = gst.cx / (W() || 1); ia[1] = (gst.cy + gst.U * 0.12) / hh; ia[2] = gst.U * 1.25 / hh; ia[3] = gst.U * 1.05 / hh; }
      ia[4] = ea(ia[4], gst ? 0.68 * gst.a * (1 - gst.dark) : 0);
      const pg = P4 && P4.kind === 'run' && P4.ph !== 'wait' && P4.ph !== 'done' ? P4.g : null;
      if (pg) { ib[0] = pg.x / (W() || 1); ib[1] = (pg.fy - pg.h * 0.55) / hh; ib[2] = pg.h * 0.34 / hh; ib[3] = pg.h * 0.62 / hh; }
      ib[4] = ea(ib[4], pg ? 0.62 * smst(hh * 0.12, hh * 0.4, pg.h) : 0);
    }
    for (const f of FL) {
      if (f.state === 1) { f.eat += dt / 0.7; f.x = lerp(f.x, mo[0], Math.min(1, dt * 5)); f.y = lerp(f.y, mo[1], Math.min(1, dt * 5)); if (f.eat >= 1) f.state = 2; }
      else if (f.state === 3) { f.wilt += dt / 2.4; if (f.wilt >= 1) f.state = 2; }
    }
    for (let i = FL.length - 1; i >= 0; i--) if (FL[i].state === 2) FL.splice(i, 1);
    // 手前の大木からは、もう蛇は落ちない（大木は大蛇だけのもの）。かわりに、奥の木々のあいだの遠くで、ときどき小さな黒い影が下へ落ちる
    const busy = (FO.snake && FO.snake.gape) || (FO.per && FO.per.kind === 'run' && FO.per.ph !== 'wait' && FO.per.ph !== 'done');
    if (!FO.far && T > FO.farNext && !busy) { FO.far = farMake(); FO.farNext = T + R(13, 26); }
    if (FO.far && FO.far.done) FO.far = null;
    // 脱け殻：触れると、中身がないまま、ひとりでに這って去っていく
    const sk = FO.skin;
    if (sk) {
      if (sk.crawl > 0) sk.off += dt * snLb() * 0.22 * smst(0, 1.5, T - sk.crawl);
      const age = T - sk.t0;
      if (age > 45 || (sk.crawl > 0 && T - sk.crawl > 14)) FO.skin = null;
    }
  }
  function skinSpine(sk) {
    // 道の先を、まっすぐ前へのばしておき、そこへ向かって脱け殻がすべっていく
    const tr = sk.trail; if (!tr || tr.length < 2) return null;
    if (!sk.ext) { const a = tr[tr.length - 1], b = tr[Math.max(0, tr.length - 30)], an = Math.atan2(a.y - b.y, a.x - b.x), ext = []; for (let i = 1; i < 900; i++) { const d = i * 4, cu = Math.sin(d / 180) * 0.25; ext.push({ x: a.x + Math.cos(an + cu) * d, y: a.y + Math.sin(an + cu) * d, k: a.k }); } sk.ext = tr.concat(ext); sk.base = tr.length - 1; }
    // off（進んだ距離）ぶんだけ、道の先の点から背骨を取り出す
    let j = sk.base, acc = 0;
    while (j < sk.ext.length - 1 && acc < sk.off) { acc += Math.hypot(sk.ext[j + 1].x - sk.ext[j].x, sk.ext[j + 1].y - sk.ext[j].y); j++; }
    return snSpine(sk.ext.slice(0, j + 1), snLb(), snLb() * 0.03, 110);
  }
  function drawForest(ctx) {
    const sick = uX;
    const shk = FO.shake > 0 ? Math.max(0, 1 - (T - FO.shake) / 0.5) : 0; // のみこむ瞬間だけ、画面が小さくゆれる（明るさは変えない）
    if (shk > 0 && !reduce) { ctx.save(); ctx.translate(Math.sin(T * 61) * W() * 0.006 * shk, Math.cos(T * 47) * H() * 0.006 * shk); }
    if (FO.far) farDraw(ctx, FO.far);
    for (const f of FL) {
      const g0 = ease((T - f.t0) / 0.95), grow = g0 * (1 + 0.07 * Math.sin(Math.PI * clamp((T - f.t0) / 1.3, 0, 1))) * (f.state === 1 ? 1 - f.eat : f.state === 3 ? 1 - f.wilt * 0.6 : 1); // 速く、ふわりと開く
      if (grow <= 0) continue;
      const r = f.r * grow;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot + T * f.spin + (1 - g0) * 0.9 + (f.state === 3 ? f.wilt * 0.6 : 0));
      const fade = f.state === 3 ? 1 - f.wilt : 1;
      ctx.globalAlpha = (1 - sick * 0.85) * fade * (f.state === 3 ? 1 - f.wilt * 0.7 : 1); ctx.drawImage(FS_SPR[f.spr], -r, -r, r * 2, r * 2);
      if (sick > 0 || f.state === 3) { ctx.globalAlpha = Math.max(sick, f.state === 3 ? f.wilt : 0) * fade; ctx.drawImage(FS_SICK[f.spr], -r, -r, r * 2, r * 2); }
      ctx.restore();
    }
    // 脱け殻
    const sk = FO.skin;
    if (sk && T > sk.t0) {
      const sp = skinSpine(sk);
      if (sp && sp.length > 3) {
        const a = smst(0, 2.5, T - sk.t0) * (1 - smst(35, 45, T - sk.t0)) * 0.42;
        const b = sp[3], ang = Math.atan2(sp[0].y - b.y, sp[0].x - b.x);
        // 抜け殻は別の紙に不透明で描いてから、まとめて薄く重ねる（帯の継ぎ目が二重に濃くならないように）
        const cw = ctx.canvas.width, ch = ctx.canvas.height, d2 = cw / W();
        if (!FO.skc) FO.skc = snCanvas(1, 1);
        const sc = FO.skc; if (sc.width !== cw || sc.height !== ch) { sc.width = cw; sc.height = ch; }
        const c2 = sc.getContext('2d'); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, cw, ch); c2.setTransform(d2, 0, 0, d2, 0, 0);
        // 頭と首の境目に線が出ないように：体は頭の下へ向かって薄く消し、頭は首のほうへ薄く消して、足し合わせる
        const hw = sp[0].r / snTaper(0) * 1.45;
        snDraw(c2, sp, { ghost: true, alpha: 1, neck: { ang, hw } });
        const hl = hw * 2 * SNK.HWp / SNK.HHp, fadeN = (cx, f0, f1, dir) => {
          cx.save(); cx.translate(sp[0].x, sp[0].y); cx.rotate(ang); cx.globalCompositeOperation = 'destination-out';
          const gn = cx.createLinearGradient(hl * f0, 0, hl * f1, 0); for (let k = 0; k <= 8; k++) { const v = ease(k / 8); gn.addColorStop(k / 8, `rgba(0,0,0,${(dir > 0 ? v : 1 - v).toFixed(3)})`); }
          cx.fillStyle = gn; cx.beginPath(); cx.rect(dir > 0 ? hl * f0 : -hl * 0.4, -hw * 2.2, hl * 1.7, hw * 4.4); cx.fill(); cx.restore();
        };
        fadeN(c2, -0.1, 0.26, 1);
        if (!FO.skh) FO.skh = snCanvas(1, 1);
        const hc = FO.skh; if (hc.width !== cw || hc.height !== ch) { hc.width = cw; hc.height = ch; }
        const c3 = hc.getContext('2d'); c3.setTransform(1, 0, 0, 1, 0, 0); c3.clearRect(0, 0, cw, ch); c3.setTransform(d2, 0, 0, d2, 0, 0);
        c3.save(); c3.translate(sp[0].x, sp[0].y); c3.rotate(ang); c3.drawImage(SNK.headG, -hl * 0.12, -hw, hl, hw * 2); c3.restore();
        fadeN(c3, -0.1, 0.26, -1);
        c2.save(); c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'lighter'; c2.drawImage(hc, 0, 0); c2.restore();
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.drawImage(sc, 0, 0); ctx.restore();
      }
    }
    perDrawAll(ctx); // 奥の人・散る花びら・靴（抜け殻より手前）
    const sn = FO.snake;
    if (sn && sn.sp && sn.sp.length > 3) {
      const sp = snPose(sn), R0 = snR(sn), hw = R0 * 1.45, hl = hw * 2 * SNK.HWp / SNK.HHp;
      let tg = null;
      if (sn.lick && sn.lick.len > 1) tg = { len: sn.lick.len, spread: 0.35 + 0.15 * Math.sin(T * 30), wig: Math.sin(T * 9), ang: sn.lick.a - sn.ang };
      else { const t2 = snTongue(sn.tg, sn.mode !== 'move'); if (t2) tg = { len: t2.len * hl * 0.95, spread: t2.spread, wig: t2.wig }; }
      sp[0].x = sn.hx; sp[0].y = sn.hy;
      const sh = R0 * (0.32 + 0.35 * sn.lift), gst = sn.gape ? r4d_gapeState(sn) : null;
      if (!gst || gst.body > 0.01) snDraw(ctx, sp, { alpha: gst ? gst.body : 1, shadow: [sh * 0.35, sh, 1], head: gst && gst.a > 0.55 ? null : { ang: sn.ang, hw, lift: sn.lift, tongue: gst ? null : tg } });
    }
    drawBranch(ctx);
    perDrawEat(ctx);
    // 正面から口を開けて迫る大蛇と、口の中の闇（闇は何秒もかけて深まり、何秒もかけて晴れる）
    let dark = FO.r4dDark > 0 ? 1 - ease((T - FO.r4dDark) / 3.4) : 0;
    if (sn && sn.gape) {
      const gst = r4d_gapeState(sn), t2 = snTongue(sn.tg, true);
      r4d_drawGape(ctx, gst, t2 && gst.open < 0.7 ? { len: t2.len * 0.5, spread: t2.spread, wig: t2.wig } : null);
      dark = Math.max(dark, gst.dark);
    }
    if (dark > 0.002) {
      const w = W(), h = H(), g = ctx.createRadialGradient(w / 2, h * 0.48, 0, w / 2, h * 0.48, Math.hypot(w, h) * 0.6);
      g.addColorStop(0, `rgba(2,0,1,${dark})`); g.addColorStop(0.7, `rgba(10,2,5,${dark})`); g.addColorStop(1, `rgba(34,8,14,${dark})`);
      ctx.fillStyle = g; ctx.fillRect(-20, -20, w + 40, h + 40);
    }
    if (shk > 0 && !reduce) ctx.restore();
  }
  // =====================================================================
  // 森の奥で落ちる小さな影、周回と森の奥の人
  // =====================================================================
  // 奥の木々のあいだの遠くで、小さな黒い影（遠くの蛇）が、少しぶら下がってから、下へ落ちて霧に消える
  function farMake() {
    const w = W(), h = H(), lx = w / 2 + h * 0.06, sd = Math.random() < 0.5 ? -1 : 1;
    const x = clamp(lx + sd * R(0.04, 0.26) * Math.min(w, h * 1.7), w * 0.06, w * 0.94);
    return { t0: T, x, y0: h * R(0.2, 0.3), len: h * R(0.034, 0.05), spin: R(-1.4, 1.4), ph: R(0, TAU), vx: R(-0.012, 0.012) * h, hang: R(0.8, 1.6), done: false };
  }
  function farDraw(ctx, d) {
    const h = H(), e = T - d.t0, ft = e - d.hang;
    const y = d.y0 + (ft > 0 ? 0.5 * h * 0.34 * ft * ft : 0), x = d.x + (ft > 0 ? d.vx * ft : 0), gy = h * 0.6;
    const a = smst(0, 0.5, e) * (1 - smst(gy - h * 0.07, gy, y + d.len * 0.5));
    if (ft > 0 && y > gy) { d.done = true; return; }
    if (a <= 0.01) return;
    const n = 10, L = d.len, rot = Math.PI / 2 + (ft > 0 ? d.spin * ft + 0.3 * Math.sin(ft * 5) : 0.15 * Math.sin(e * 2.2));
    const pts = [];
    for (let i = 0; i < n; i++) { const u = i / (n - 1), sw = ft > 0 ? 0.2 : 0.1; pts.push([u * L - (ft > 0 ? L * 0.5 : 0), Math.sin(u * 5.2 - e * (ft > 0 ? 9 : 4) + d.ph) * L * sw * (0.3 + u)]); }
    // 奥の光の霧：黒い影が闇に沈まないよう、背後をうっすら明るく（輪郭線は作らない）
    { const gl2 = ctx.createRadialGradient(x, y, 0, x, y, d.len * 1.5); gl2.addColorStop(0, `rgba(120,220,200,${(0.22 * a).toFixed(3)})`); gl2.addColorStop(1, 'rgba(120,220,200,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl2; ctx.beginPath(); ctx.arc(x, y, d.len * 1.5, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 霧ににじむ影と、細い芯。尾は細く、頭はわずかに太い
    for (const [k, al] of [[2.6, 0.16], [1, 0.9]]) {
      for (let i = 0; i < n - 1; i++) { const u = i / (n - 1), wdt = Math.max(0.7, L * 0.075 * (1 - 0.7 * u)) * k; ctx.strokeStyle = `rgba(4,6,7,${(al * a).toFixed(3)})`; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke(); }
    }
    if (ft <= 0) { ctx.strokeStyle = `rgba(4,6,7,${(0.5 * a).toFixed(3)})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(pts[n - 1][0], pts[n - 1][1]); ctx.lineTo(pts[n - 1][0] + L * 0.25, pts[n - 1][1]); ctx.stroke(); }
    ctx.restore();
  }
  // 周回の決まり：2周目（とその後の偶数の周）は、奥を歩いて去る人。3周目（とその後の奇数の周）は、走ってきて、のみこまれる人
  function perPlan() {
    const lp = FO.loop; FO.per = null; FO.shoe = null; FO.pet.length = 0;
    if (lp >= 2 && lp % 2 === 0) {
      // 歩く道は、すでに咲いている花の少ない側を選ぶ
      const cnt = (sd) => { let c = 0; for (const f of FL) { const g = perWalkGeo({ side: sd }, 0.5); if (Math.abs(f.x - g.x) < f.r + g.h * 0.5 && f.y < g.fy + f.r && f.y > g.fy - g.h - f.r) c++; } return c; };
      FO.per = { kind: 'walk', ph: 'wait', t0: T + R(2.5, 4.5), side: cnt(-1) <= cnt(1) ? -1 : 1, dur: 17 };
    } else if (lp >= 3) FO.per = { kind: 'run', ph: 'wait', x0: W() * (0.5 + R(-0.08, 0.08)) };
  }
  const perHz = () => H() * 0.56; // 奥の地面の少し上（遠近の消える高さ）
  // 歩いて去る人：奥の光のほうへ、だんだん遠ざかる（z が大きいほど遠い）
  function perWalkGeo(P, k) {
    const w = W(), h = H(), z = lerp(1, 2.8, k), lx = w / 2 + h * 0.06, X0 = P.side * Math.min(w * 0.16, h * 0.3);
    return { x: lx + X0 * (1 - 0.7 * k) / z, fy: perHz() + h * 0.05 / z, h: h * 0.15 / z, z };
  }
  // 走ってくる人：奥から、こちらへ（z が小さいほど近い）
  function perRunGeo(P, z) {
    const w = W(), h = H(), off = (P.x0 - w / 2) * clamp((z - 0.04) / 0.96, 0, 1);
    const big = Math.min(h, w * 1.9); // 細長い画面でも、顔が画面からはみ出さない大きさに
    return { x: w / 2 + off / Math.max(z, 0.04) * 0.5 + (P.dx || 0), fy: perHz() + big * 0.035 / z, h: big * 0.05 / z, z };
  }
  function perFree(x, y) {
    const P = FO.per; if (!P || P.ph === 'wait' || P.ph === 'done') return true;
    const g = P.g; if (!g) return true;
    return !(Math.abs(x - g.x) < g.h * 0.45 + 30 && y < g.fy + 30 && y > g.fy - g.h * 1.05 - 30);
  }
  function perRunStart() { const P = FO.per; P.ph = 'run'; P.t1 = T; P.dur = 5.8; }
  function perStep(dt) {
    const P = FO.per;
    if (P) {
      if (P.kind === 'walk') {
        if (P.ph === 'wait' && T > P.t0) { P.ph = 'go'; P.t1 = T; }
        if (P.ph === 'go') { const k = (T - P.t1) / P.dur; P.g = perWalkGeo(P, clamp(k, 0, 1)); P.g.k = k; if (k >= 1) P.ph = 'done'; }
      } else if (P.kind === 'run') {
        if (P.ph === 'run') {
          const u = clamp((T - P.t1) / P.dur, 0, 1), z = 1 / lerp(1, 25, Math.pow(u, 1.15));
          P.dx = Math.sin((T - P.t1) * 2.3) * W() * 0.012 * (1 - u); // よろめきながら
          P.g = perRunGeo(P, z); P.g.u = u;
          // 花をかき分ける：体のまわりの花は、左右へ押しのけられ、花びらが散る
          const g = P.g;
          for (const f of FL) if (!f.state) {
            const dx = f.x - g.x; if (Math.abs(dx) < g.h * 0.32 + f.r * 0.6 && f.y < g.fy + f.r && f.y > g.fy - g.h * 1.02 - f.r) {
              const sd = dx < 0 ? -1 : 1; f.x += sd * dt * (g.h * 1.6 + 120); f.rot += sd * dt * 2;
              if (Math.random() < dt * 4 && FO.pet.length < 90) FO.pet.push({ x: f.x - sd * f.r * 0.3, y: f.y, vx: sd * R(40, 160), vy: R(-180, -40), r: f.r * R(0.18, 0.3), spr: f.spr, rot: R(0, TAU), vr: R(-5, 5), t0: T });
            }
          }
          if (u >= 1) { P.ph = 'plead'; P.t2 = T; }
        } else if (P.ph === 'plead') {
          const e = T - P.t2; P.g = perRunGeo(P, lerp(0.04, 0.034, smst(0, 2.8, e))); P.g.u = 1;
          if (e > 2.9) { P.ph = 'eaten'; P.t3 = T; P.fx = P.g.x; P.ffy = P.g.fy; P.fh = P.g.h; }
        } else if (P.ph === 'eaten') {
          const e = T - P.t3;
          if (e > 1.14 && !P.gone) {
            P.gone = true; FO.shake = T;
            const big = Math.min(H(), W() * 1.9);
            FO.shoe = { x: P.fx + P.fh * 0.06, y: Math.min(H() * 0.93, P.ffy - P.fh * 0.06), s: big * 0.05, rot: -0.35, t0: T };
            for (let i = 0; i < 26; i++) { const f = FS_SPR.length ? Math.floor(R(0, FS_SPR.length)) : 0; FO.pet.push({ x: P.fx + R(-0.3, 0.3) * P.fh * 0.5, y: H() * R(0.55, 0.9), vx: R(-260, 260), vy: R(-320, -60), r: big * R(0.008, 0.02), spr: f, rot: R(0, TAU), vr: R(-6, 6), t0: T }); }
          }
          if (e > 3.3) { P.ph = 'done'; P.tDone = T; }
        }
      }
    }
    for (const q of FO.pet) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 240 * dt; q.vx *= Math.exp(-dt * 0.8); q.rot += q.vr * dt; }
    for (let i = FO.pet.length - 1; i >= 0; i--) if (T - FO.pet[i].t0 > 2.6 || FO.pet[i].y > H() + 40) FO.pet.splice(i, 1);
  }
  // 人の絵。外套を着た人。森の奥の光（オーロラ）を背に受けるので、体の多くは影になり、縁だけが色づく。
  //   体は線ではなく、太さの変わる肉づきのある形（太もも・すね・上腕・前腕）に、布のしわと縁の光をのせる。
  //   front：こちらへ走ってくる人（顔をこちらへ）。それ以外は、背を向けて奥へ歩いていく人
  // o = { x, fy, h, front, ph（歩幅の位相）, run（0〜1）, a（不透明度）, m（口の形 {w, o, t}）, fear, look, plead, dark, lean, halo, noShadow, shakeHead }
  const PER_RIM_L = [110, 230, 200], PER_RIM_R = [240, 120, 210];
  // 太さの変わる手足：a から b へ。断面の明暗（片側に縁の光）をつけて塗る
  function perLimb(ctx, ax, ay, bx, by, w0, w1, base, rim) {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-3, an = Math.atan2(dy, dx), nx = -dy / l, ny = dx / l, bul = (w0 + w1) * 0.56;
    ctx.beginPath(); ctx.moveTo(ax + nx * w0, ay + ny * w0);
    ctx.quadraticCurveTo((ax + bx) / 2 + nx * bul, (ay + by) / 2 + ny * bul, bx + nx * w1, by + ny * w1);
    ctx.arc(bx, by, w1, an + Math.PI / 2, an - Math.PI / 2, true);
    ctx.quadraticCurveTo((ax + bx) / 2 - nx * bul, (ay + by) / 2 - ny * bul, ax - nx * w0, ay - ny * w0);
    ctx.arc(ax, ay, w0, an - Math.PI / 2, an + Math.PI / 2, true); ctx.closePath();
    const wm = Math.max(w0, w1), mx = (ax + bx) / 2, my = (ay + by) / 2, g = ctx.createLinearGradient(mx + nx * wm, my + ny * wm, mx - nx * wm, my - ny * wm);
    const lc = nx < 0 ? PER_RIM_L : PER_RIM_R, rc = nx < 0 ? PER_RIM_R : PER_RIM_L, r = rim == null ? 1 : rim, c = base;
    const mixc = (k, rc2, t) => `rgb(${Math.round(c[0] * k + rc2[0] * t)},${Math.round(c[1] * k + rc2[1] * t)},${Math.round(c[2] * k + rc2[2] * t)})`;
    g.addColorStop(0, mixc(0.7, lc, 0.38 * r)); g.addColorStop(0.16, mixc(0.85, lc, 0.06 * r)); g.addColorStop(0.42, mixc(1.15, lc, 0)); g.addColorStop(0.8, mixc(0.62, rc, 0)); g.addColorStop(1, mixc(0.55, rc, 0.3 * r));
    ctx.fillStyle = g; ctx.fill();
  }
  // 手：s は大きさ。open で指を開く（手のひらをこちらへ）、閉じると握りこぶし
  function perHand(ctx, x, y, ang, s, open, light) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const sk = (k) => `rgb(${Math.round(150 * k * light)},${Math.round(118 * k * light)},${Math.round(110 * k * light)})`;
    let g = ctx.createRadialGradient(-s * 0.15, s * 0.35, s * 0.1, 0, s * 0.45, s * 0.85); g.addColorStop(0, sk(1.05)); g.addColorStop(0.7, sk(0.72)); g.addColorStop(1, sk(0.42));
    ctx.fillStyle = g;
    if (open) {
      ctx.beginPath(); ctx.moveTo(-s * 0.36, 0); ctx.quadraticCurveTo(-s * 0.46, s * 0.45, -s * 0.34, s * 0.78); ctx.lineTo(s * 0.34, s * 0.8); ctx.quadraticCurveTo(s * 0.44, s * 0.42, s * 0.36, 0); ctx.closePath(); ctx.fill();
      const fl = [[-0.27, 0.62, -0.16], [-0.09, 0.78, -0.05], [0.09, 0.74, 0.05], [0.25, 0.56, 0.17]];
      for (const [fx, fl2, fa] of fl) { perLimb(ctx, fx * s, s * 0.74, fx * s + Math.sin(fa) * s * fl2 * 0.9, s * 0.74 + Math.cos(fa) * s * fl2 * 0.95, s * 0.095, s * 0.075, [150 * light | 0, 118 * light | 0, 110 * light | 0], 0.5); }
      perLimb(ctx, -s * 0.32, s * 0.28, -s * 0.62, s * 0.62, s * 0.11, s * 0.08, [140 * light | 0, 108 * light | 0, 100 * light | 0], 0.5); // 親指
      ctx.fillStyle = 'rgba(40,20,22,.28)'; ctx.beginPath(); ctx.ellipse(s * 0.02, s * 0.42, s * 0.22, s * 0.16, 0.3, 0, TAU); ctx.fill(); // 手のひらのくぼみ
    } else {
      ctx.beginPath(); ctx.moveTo(-s * 0.36, 0); ctx.quadraticCurveTo(-s * 0.52, s * 0.5, -s * 0.3, s * 0.88); ctx.quadraticCurveTo(0, s * 1.02, s * 0.32, s * 0.86); ctx.quadraticCurveTo(s * 0.5, s * 0.45, s * 0.36, 0); ctx.closePath(); ctx.fill();
      for (let k = 0; k < 4; k++) { const kx = -s * 0.27 + k * s * 0.18; g = ctx.createRadialGradient(kx, s * 0.78, 0, kx, s * 0.78, s * 0.13); g.addColorStop(0, `rgba(255,220,210,${(0.18 * light).toFixed(3)})`); g.addColorStop(1, 'rgba(255,220,210,0)'); ctx.fillStyle = g; ctx.fillRect(kx - s * 0.13, s * 0.65, s * 0.26, s * 0.26); }
      ctx.fillStyle = 'rgba(30,14,16,.35)'; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.ellipse(-s * 0.36 + k * s * 0.18, s * 0.82, s * 0.018, s * 0.1, 0, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  let PER_OFF = null; // 口の奥へ引きこまれる人を暗くするための下書き用。暗さが人の形の外（口の中）に四角くはみ出さないように
  function perDraw(ctx, o) {
    const h = o.h; if (h < 2 || o.a <= 0.01) return;
    if (o.dark && !o.off && ctx.getTransform && ctx.canvas) {
      const cw = ctx.canvas.width, ch = ctx.canvas.height;
      if (!PER_OFF) PER_OFF = D.createElement('canvas');
      if (PER_OFF.width !== cw || PER_OFF.height !== ch) { PER_OFF.width = cw; PER_OFF.height = ch; }
      const ox = PER_OFF.getContext('2d'); ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, cw, ch); ox.setTransform(ctx.getTransform());
      perDraw(ox, Object.assign({}, o, { off: true }));
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(PER_OFF, 0, 0); ctx.restore();
      return;
    }
    const run = o.run || 0, ph = o.ph || 0, bob = Math.abs(Math.cos(ph)) * h * 0.018 * (0.4 + run), fr = !!o.front, det = h > 60;
    ctx.save(); ctx.globalAlpha = o.a; ctx.translate(o.x, o.fy - bob);
    if (o.lean) ctx.rotate(o.lean);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 背の光：人の後ろに、オーロラの色のにじみ（人の形が闇に沈まないように）
    if (o.halo) { ctx.globalCompositeOperation = 'lighter'; const gH = ctx.createRadialGradient(0, -h * 0.6, 0, 0, -h * 0.6, h * 0.75); gH.addColorStop(0, `rgba(110,230,190,${(0.42 * o.halo).toFixed(3)})`); gH.addColorStop(0.45, `rgba(160,100,220,${(0.14 * o.halo).toFixed(3)})`); gH.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gH; ctx.fillRect(-h * 0.8, -h * 1.4, h * 1.6, h * 1.6); ctx.globalCompositeOperation = 'source-over'; }
    if (!o.noShadow) { ctx.save(); ctx.scale(1, 0.19); const g0 = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.2); g0.addColorStop(0, 'rgba(0,0,0,.45)'); g0.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(0, 0, h * 0.2, 0, TAU); ctx.fill(); ctx.restore(); }
    const hipY = -h * 0.48, shY = -h * 0.785, shW = h * 0.108, TR = [34, 32, 40], CT = [30, 27, 36];
    // ---- 脚：太もも・すね・靴。走る人は膝を高く上げ、こちらへ来る脚は大きく、短く見える（遠近）。後ろの脚はかかとが跳ね上がる ----
    const legs = [-1, 1].map((sd) => {
      const f = Math.sin(ph + (sd > 0 ? 0 : Math.PI)) * (0.35 + 0.65 * run), fw = Math.max(0, f), bw = Math.max(0, -f);
      const hx = sd * h * 0.052, Lt = h * 0.235, Ls = h * 0.235, persp = fr ? 1 + 0.16 * f * run : 1 - 0.08 * f;
      const kx = hx + sd * h * (0.008 + 0.012 * fw), ky = hipY + Lt * Math.cos(fw * (fr ? 1.15 : 0.5) + bw * 0.45) * (fr ? 1 : 1 - 0.06 * fw);
      const fold = bw * (0.35 + 1.15 * run), ax = kx + sd * h * 0.004, ay = ky + Ls * Math.cos(fold) * (fr ? 1 : 1 - 0.1 * bw);
      return { sd, f, hx, kx, ky, ax, ay, persp };
    }).sort((p, q) => p.f - q.f); // 後ろの脚から
    for (const L of legs) {
      const k = L.persp, dim = L.f < 0 ? 0.7 : 1, base = TR.map((v) => v * dim);
      perLimb(ctx, L.hx, hipY, L.kx, L.ky, h * 0.05 * k, h * 0.037 * k, base, dim);
      perLimb(ctx, L.kx, L.ky, L.ax, L.ay, h * 0.037 * k, h * 0.026 * k, base, dim);
      if (det) { ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = h * 0.006; ctx.beginPath(); ctx.moveTo(L.kx - h * 0.03 * k, L.ky - h * 0.01); ctx.quadraticCurveTo(L.kx, L.ky + h * 0.012, L.kx + h * 0.028 * k, L.ky - h * 0.006); ctx.stroke(); ctx.lineWidth = h * 0.004; ctx.beginPath(); ctx.moveTo(L.kx - h * 0.02 * k, L.ky + h * 0.04); ctx.quadraticCurveTo(L.kx + h * 0.004, L.ky + h * 0.05, L.kx + h * 0.022 * k, L.ky + h * 0.036); ctx.stroke(); }
      // 靴：正面からは、つま先の丸みが見える。背中側からは、かかと
      const sw = h * 0.034 * k, sh2 = h * 0.022 * k, gS = ctx.createLinearGradient(0, L.ay - sh2, 0, L.ay + sh2); gS.addColorStop(0, `rgb(${46 * dim | 0},${38 * dim | 0},${36 * dim | 0})`); gS.addColorStop(1, '#050405'); ctx.fillStyle = gS;
      ctx.beginPath(); ctx.moveTo(L.ax - sw, L.ay - sh2 * 0.3); ctx.quadraticCurveTo(L.ax - sw * 1.05, L.ay + sh2 * (fr ? 1.25 : 0.9), L.ax, L.ay + sh2 * (fr ? 1.35 : 0.95)); ctx.quadraticCurveTo(L.ax + sw * 1.05, L.ay + sh2 * (fr ? 1.25 : 0.9), L.ax + sw, L.ay - sh2 * 0.3); ctx.quadraticCurveTo(L.ax, L.ay - sh2 * 0.8, L.ax - sw, L.ay - sh2 * 0.3); ctx.fill();
      if (det) { ctx.fillStyle = 'rgba(200,230,230,.12)'; ctx.beginPath(); ctx.ellipse(L.ax - sw * 0.3, L.ay + sh2 * 0.2, sw * 0.35, sh2 * 0.25, 0, 0, TAU); ctx.fill(); }
    }
    // ---- 外套：なで肩、腰を絞ったロングコート。前が開いて中のセーターがのぞき、襟が立つ。すそは走るとひるがえる ----
    const flap = Math.sin(ph * 2 + 0.6) * h * 0.02 * run, hem = -h * 0.29;
    const coat = () => {
      ctx.beginPath(); ctx.moveTo(-h * 0.035, -h * 0.83);
      ctx.bezierCurveTo(-shW * 0.7, -h * 0.825, -shW * 1.08, shY - h * 0.005, -shW * 1.1, shY + h * 0.05);
      ctx.bezierCurveTo(-shW * 1.06, -h * 0.66, -shW * 0.92, -h * 0.55, -shW * 0.93, -h * 0.5);
      ctx.bezierCurveTo(-shW * 1.02, -h * 0.42, -shW * 1.22 - flap, -h * 0.34, -shW * 1.3 - flap, hem);
      for (let i = 1; i <= 9; i++) { const u = i / 9, xx = lerp(-shW * 1.3 - flap, shW * 1.3 + flap, u), yy = hem + h * 0.012 * Math.sin(u * 9.4 + ph * 0.5 * run) - h * 0.02 * Math.sin(u * Math.PI); ctx.lineTo(xx, yy); }
      ctx.bezierCurveTo(shW * 1.22 + flap, -h * 0.34, shW * 1.02, -h * 0.42, shW * 0.93, -h * 0.5);
      ctx.bezierCurveTo(shW * 0.92, -h * 0.55, shW * 1.06, -h * 0.66, shW * 1.1, shY + h * 0.05);
      ctx.bezierCurveTo(shW * 1.08, shY - h * 0.005, shW * 0.7, -h * 0.825, h * 0.035, -h * 0.83); ctx.closePath();
    };
    let gC = ctx.createLinearGradient(0, shY, 0, hem); gC.addColorStop(0, `rgb(${CT})`); gC.addColorStop(1, '#09080c'); ctx.fillStyle = gC; coat(); ctx.fill();
    ctx.save(); coat(); ctx.clip();
    if (fr) { // 前の開き：中の濃い灰色のセーター（編み目の明暗）
      const ins = () => { ctx.beginPath(); ctx.moveTo(-h * 0.036, -h * 0.825); ctx.lineTo(h * 0.036, -h * 0.825); ctx.quadraticCurveTo(h * 0.03, -h * 0.66, h * 0.018 + flap * 0.3, -h * 0.5); ctx.lineTo(h * 0.05 + flap, hem); ctx.lineTo(-h * 0.04 + flap * 0.5, hem); ctx.lineTo(-h * 0.016, -h * 0.5); ctx.quadraticCurveTo(-h * 0.03, -h * 0.66, -h * 0.036, -h * 0.825); ctx.closePath(); };
      const gI = ctx.createLinearGradient(-h * 0.04, 0, h * 0.04, 0); gI.addColorStop(0, '#2a2a30'); gI.addColorStop(0.5, '#46454c'); gI.addColorStop(1, '#1c1c22'); ctx.fillStyle = gI; ins(); ctx.fill();
      if (det) { ctx.save(); ins(); ctx.clip(); for (let k = 0; k < 7; k++) { const xx = -h * 0.04 + k * h * 0.013; const gK = ctx.createLinearGradient(xx - h * 0.006, 0, xx + h * 0.006, 0); gK.addColorStop(0, 'rgba(0,0,0,0)'); gK.addColorStop(0.5, 'rgba(0,0,0,.22)'); gK.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gK; ctx.fillRect(xx - h * 0.006, -h * 0.83, h * 0.012, h * 0.56); } const gW = ctx.createLinearGradient(0, -h * 0.62, 0, -h * 0.5); gW.addColorStop(0, 'rgba(0,0,0,0)'); gW.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = gW; ctx.fillRect(-h * 0.06, -h * 0.62, h * 0.12, h * 0.12); ctx.restore(); }
      // 襟の折り返し（ラペル）：縁がわずかに光る
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sd * h * 0.036, -h * 0.83); ctx.lineTo(sd * h * 0.085, -h * 0.79); ctx.lineTo(sd * h * 0.062, -h * 0.735); ctx.lineTo(sd * h * 0.082, -h * 0.72); ctx.lineTo(sd * h * 0.022, -h * 0.55); ctx.quadraticCurveTo(sd * h * 0.03, -h * 0.68, sd * h * 0.036, -h * 0.83); ctx.closePath();
        const gL = ctx.createLinearGradient(sd * h * 0.02, 0, sd * h * 0.085, 0); gL.addColorStop(0, `rgba(${sd < 0 ? PER_RIM_L : PER_RIM_R},.22)`); gL.addColorStop(0.3, '#26222c'); gL.addColorStop(1, '#141218'); ctx.fillStyle = gL; ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.moveTo(sd * h * 0.082, -h * 0.72); ctx.lineTo(sd * h * 0.022, -h * 0.55); ctx.lineTo(sd * h * 0.03, -h * 0.55); ctx.lineTo(sd * h * 0.09, -h * 0.71); ctx.fill();
      }
      for (let k = 0; k < 3; k++) { const bx = -h * 0.034 + flap * 0.2, by = -h * 0.5 + k * h * 0.07; ctx.fillStyle = '#060508'; ctx.beginPath(); ctx.arc(bx - h * 0.012, by, h * 0.008, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(200,220,230,.18)'; ctx.beginPath(); ctx.arc(bx - h * 0.014, by - h * 0.003, h * 0.003, 0, TAU); ctx.fill(); }
    } else if (det) { // 背中の縫い目
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = h * 0.005; ctx.beginPath(); ctx.moveTo(0, -h * 0.8); ctx.quadraticCurveTo(h * 0.004, -h * 0.55, flap * 0.5, hem); ctx.stroke();
    }
    // 縁の光（線ではなく、にじみで）：左は青緑、右は桃色
    let gR = ctx.createLinearGradient(-shW * 1.3, 0, shW * 1.3, 0); gR.addColorStop(0, 'rgba(110,230,200,.34)'); gR.addColorStop(0.14, 'rgba(110,230,200,0)'); gR.addColorStop(0.86, 'rgba(240,120,210,0)'); gR.addColorStop(1, 'rgba(240,120,210,.28)'); ctx.fillStyle = gR; ctx.fillRect(-shW * 1.5, shY - h * 0.06, shW * 3, h * 0.62);
    // 布のしわ：腰の絞りから、すそへ流れる柔らかな明暗。肩から胸へのたるみ
    const fold = (x0, y0, x1, y1, w, a, lt) => { const g2 = ctx.createLinearGradient(x0 - w, 0, x0 + w, 0); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.5, lt ? `rgba(120,120,150,${a})` : `rgba(0,0,0,${a})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(x0 - x1, y1 - y0)); ctx.translate(-x0, -y0); ctx.fillStyle = g2; ctx.fillRect(x0 - w, y0, w * 2, Math.hypot(x1 - x0, y1 - y0)); ctx.restore(); };
    for (const [x0, x1, a, lt] of [[-0.075, -0.115, 0.38, 0], [-0.055, -0.07, 0.1, 1], [0.06, 0.1, 0.34, 0], [0.08, 0.125, 0.09, 1], [-0.02, -0.035, 0.22, 0], [0.025, 0.05, 0.2, 0]]) fold(h * x0, -h * 0.5, h * x1 + flap * (x0 < 0 ? -1 : 1), hem, h * 0.018, a, lt);
    for (const sd of [-1, 1]) { fold(sd * h * 0.07, -h * 0.79, sd * h * 0.05, -h * 0.62, h * 0.014, 0.25, 0); }
    ctx.restore();
    // 立てた襟（首のうしろ）
    // 四角い黒い板に見えないよう、首を包むように丸く立ち、上のふちだけ光を受け、内側は暗い裏地
    { ctx.beginPath(); ctx.moveTo(-h * 0.058, -h * 0.79); ctx.bezierCurveTo(-h * 0.07, -h * 0.83, -h * 0.062, -h * 0.858, -h * 0.044, -h * 0.868); ctx.quadraticCurveTo(0, -h * 0.852, h * 0.044, -h * 0.868); ctx.bezierCurveTo(h * 0.062, -h * 0.858, h * 0.07, -h * 0.83, h * 0.058, -h * 0.79); ctx.quadraticCurveTo(0, -h * 0.81, -h * 0.058, -h * 0.79); ctx.closePath();
      const gCl = ctx.createLinearGradient(0, -h * 0.87, 0, -h * 0.79); gCl.addColorStop(0, '#2c2734'); gCl.addColorStop(0.18, '#15121a'); gCl.addColorStop(1, '#08070a'); ctx.fillStyle = gCl; ctx.fill();
      const gCs = ctx.createLinearGradient(-h * 0.07, 0, h * 0.07, 0); gCs.addColorStop(0, `rgba(${PER_RIM_L},.22)`); gCs.addColorStop(0.2, 'rgba(0,0,0,0)'); gCs.addColorStop(0.8, 'rgba(0,0,0,0)'); gCs.addColorStop(1, `rgba(${PER_RIM_R},.18)`); ctx.fillStyle = gCs; ctx.fill(); }
    // ---- 腕：袖の上腕と前腕、肘で曲がる。走る腕は前後に大きく振り、前の手は手前に来て大きく見える ----
    const arm = (sd) => {
      const sx = sd * shW * 0.96, sy = shY + h * 0.03;
      let ex, ey, hx, hy, ha, hs = h * 0.03, open = false, dim = 1;
      if (o.plead) {
        const up = sd > 0, tr = Math.sin(T * 7 + sd) * h * 0.004;
        if (up) { ex = sd * h * 0.2; ey = -h * 0.7; hx = sd * h * 0.17 + tr; hy = -h * 0.86; ha = Math.PI + 0.18; hs = h * 0.036; open = true; }
        else { ex = sd * h * 0.16; ey = -h * 0.6; hx = sd * h * 0.1 + tr; hy = -h * 0.56; ha = -0.4; hs = h * 0.04; open = true; }
      } else if (fr) {
        const g = -Math.sin(ph + (sd > 0 ? 0 : Math.PI)) * (0.3 + 0.7 * run), gf = Math.max(0, g), gb = Math.max(0, -g);
        ex = sx + sd * h * (0.035 + 0.035 * gb * run + 0.015 * gf * run); ey = sy + h * (0.15 - 0.045 * gf * run - 0.035 * gb * run);
        hx = ex - sd * h * (0.02 + 0.075 * gf) * run + sd * h * 0.01 * (1 - run); hy = ey + h * (0.13 * (1 - run) + run * (0.06 - 0.13 * gf + 0.03 * gb)); ha = Math.PI * (0.5 * gf * run) * -sd * 0 - sd * (0.3 + 1.2 * gf) * run; hs = h * 0.03 * (1 + 0.3 * gf * run - 0.1 * gb); dim = 1 - 0.25 * gb;
      } else {
        const g = -Math.sin(ph + (sd > 0 ? 0 : Math.PI)) * 0.3;
        ex = sx + sd * h * 0.022; ey = sy + h * 0.15; hx = ex + sd * h * 0.006 - g * h * 0.01; hy = ey + h * 0.135 - Math.abs(g) * h * 0.01; ha = 0.1 * g; dim = 0.85;
      }
      const base = CT.map((v) => v * dim);
      perLimb(ctx, sx, sy, ex, ey, h * 0.036, h * 0.03, base, dim);
      perLimb(ctx, ex, ey, hx, hy, h * 0.031, h * 0.024, base, dim);
      if (det) { ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = h * 0.005; ctx.beginPath(); ctx.moveTo(ex - h * 0.02, ey - h * 0.008); ctx.quadraticCurveTo(ex, ey + h * 0.01, ex + h * 0.02, ey - h * 0.006); ctx.stroke(); }
      if (h > 26) perHand(ctx, hx, hy, ha, hs, open, fr ? 0.95 * dim : 0.6);
    };
    arm(-1); arm(1);
    // 足もとの霧：手前に走ってくる人の脚とすそを、にじませて森の地面に溶かす
    if (fr) { ctx.save(); ctx.translate(0, -h * 0.04); ctx.scale(1, 0.62); const gM = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.5); gM.addColorStop(0, 'rgba(18,28,28,.7)'); gM.addColorStop(0.5, 'rgba(24,38,36,.4)'); gM.addColorStop(1, 'rgba(26,40,38,0)'); ctx.fillStyle = gM; ctx.beginPath(); ctx.arc(0, 0, h * 0.5, 0, TAU); ctx.fill(); ctx.restore(); }
    // ---- 首と頭 ----
    const hy0 = -h * 0.918 + (o.shakeHead ? Math.sin(T * 23) * h * 0.0015 : 0), hx0 = o.shakeHead ? Math.sin(T * 17) * h * 0.002 : 0, rx = h * 0.055, ry = h * 0.071;
    perLimb(ctx, hx0 * 0.5, -h * 0.83, hx0, hy0 + ry * 0.5, h * 0.028, h * 0.024, fr ? [96, 76, 74] : [44, 34, 34], 0.8);
    if (fr && det) { ctx.strokeStyle = 'rgba(30,16,18,.35)'; ctx.lineWidth = h * 0.004; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx0 + sd * h * 0.014, hy0 + ry * 0.85); ctx.quadraticCurveTo(sd * h * 0.008, -h * 0.82, sd * h * 0.002, -h * 0.8); ctx.stroke(); } }
    if (!fr) perBackHead(ctx, hx0, hy0, rx, ry, h); else perFace(ctx, hx0, hy0, rx, ry, o);
    if (o.dark) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(20,2,8,${o.dark.toFixed(3)})`; ctx.fillRect(-h, -h * 1.1, h * 2, h * 1.2); ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore();
  }
  // 髪の房：根元から毛先へ、太さの変わる細い束を何本も重ねる
  function perHair(ctx, x, y, rx, ry, n, seed, back) {
    for (let i = 0; i < n; i++) {
      const u = hsh(i, seed), a0 = Math.PI * (back ? 0.75 + 1.5 * u : 1.02 + 0.96 * u), r0 = 0.55 + 0.2 * hsh(i, seed + 1);
      const sx = x + Math.cos(a0) * rx * r0 * 0.6, sy = y - ry * 0.55 + Math.sin(a0) * ry * r0 * 0.5;
      const len = ry * (back ? 0.9 + 0.5 * hsh(i, seed + 2) : 0.55 + 0.55 * hsh(i, seed + 2)), side = Math.cos(a0);
      const ex = sx + side * rx * (back ? 0.5 : 0.35) + (hsh(i, seed + 3) - 0.5) * rx * 0.5, ey = sy + len * (back ? 0.9 : (0.3 + 0.55 * (1 - Math.abs(side))));
      const cx = (sx + ex) / 2 + side * rx * 0.35, cy = Math.min(sy, ey) - ry * 0.08;
      const lt = hsh(i, seed + 4), w = rx * (0.05 + 0.08 * hsh(i, seed + 5));
      ctx.strokeStyle = lt > 0.82 ? `rgba(${70 + 40 * lt | 0},${60 + 30 * lt | 0},${58 + 20 * lt | 0},.55)` : `rgba(${8 + 18 * lt | 0},${6 + 12 * lt | 0},${7 + 10 * lt | 0},.92)`;
      ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
    }
  }
  // 奥へ歩いていく人の頭（後ろ姿）：後頭部の髪の房、耳、うなじ
  function perBackHead(ctx, x, y, rx, ry, h) {
    for (const sd of [-1, 1]) { ctx.fillStyle = '#3a2c2c'; ctx.beginPath(); ctx.ellipse(x + sd * rx * 0.98, y + ry * 0.05, rx * 0.17, ry * 0.26, sd * 0.2, 0, TAU); ctx.fill(); }
    const gB = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.3, 0, x, y, ry * 1.2); gB.addColorStop(0, '#2a2022'); gB.addColorStop(1, '#070506');
    ctx.fillStyle = gB; ctx.beginPath(); ctx.ellipse(x, y - ry * 0.05, rx * 1.04, ry * 0.98, 0, 0, TAU); ctx.fill();
    if (h > 50) { ctx.lineCap = 'round'; perHair(ctx, x, y, rx, ry, 30, 61, true); }
    const gE = ctx.createLinearGradient(x - rx * 1.1, 0, x + rx * 1.1, 0); gE.addColorStop(0, 'rgba(110,230,200,.38)'); gE.addColorStop(0.25, 'rgba(110,230,200,0)'); gE.addColorStop(0.8, 'rgba(240,120,210,0)'); gE.addColorStop(1, 'rgba(240,120,210,.2)'); ctx.fillStyle = gE; ctx.beginPath(); ctx.ellipse(x, y - ry * 0.05, rx * 1.06, ry, 0, 0, TAU); ctx.fill();
  }
  // おびえた顔（逆光）：顔の多くは影、冷たい光がわずかに当たる。見開いた目（黒目の上に白目がのぞく）、内側が上がって寄った眉、
  //   額のしわ、鼻、ほうれい線、唇と歯、涙と汗の照り。口の形（に・げ・て）
  function perFace(ctx, x, y, rx, ry, o) {
    const m = o.m || { w: 0.5, o: 0.1, t: 0 }, fear = o.fear == null ? 1 : o.fear, small = rx < 7;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // あごの下の影が首に落ちる（首が棒のように見えないように）
    if (!small) { const gN = ctx.createRadialGradient(x, y + ry * 1.0, 0, x, y + ry * 1.0, rx * 0.75); gN.addColorStop(0, 'rgba(10,4,8,.75)'); gN.addColorStop(1, 'rgba(10,4,8,0)'); ctx.fillStyle = gN; ctx.beginPath(); ctx.ellipse(x, y + ry * 1.05, rx * 0.75, ry * 0.42, 0, 0, TAU); ctx.fill(); }
    // 後ろ髪
    { const gHb = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.7, 0, x, y - ry * 0.1, ry * 1.3); gHb.addColorStop(0, '#231a1c'); gHb.addColorStop(0.6, '#0d0a0b'); gHb.addColorStop(1, '#040303'); ctx.fillStyle = gHb; } ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.9 + 1.2 * i / 20), r = 1.16 + 0.1 * Math.sin(i * 2.7) + 0.06 * hsh(i, 41); const px2 = x + Math.cos(a) * rx * r, py2 = y - ry * 0.1 + Math.sin(a) * ry * r * 0.98; i ? ctx.lineTo(px2, py2) : ctx.moveTo(px2, py2); }
    ctx.lineTo(x + rx * 1.1, y + ry * 0.45); ctx.lineTo(x - rx * 1.1, y + ry * 0.45); ctx.closePath(); ctx.fill();
    // 耳
    for (const sd of [-1, 1]) {
      const ex = x + sd * rx * 0.97, ey = y + ry * 0.02; let g = ctx.createRadialGradient(ex - sd * rx * 0.04, ey, 0, ex, ey, ry * 0.3); g.addColorStop(0, '#8a6c66'); g.addColorStop(1, '#3a2828'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ex, ey, rx * 0.17, ry * 0.27, sd * 0.15, 0, TAU); ctx.fill();
      if (!small) { ctx.fillStyle = 'rgba(40,18,20,.55)'; ctx.beginPath(); ctx.ellipse(ex + sd * rx * 0.02, ey + ry * 0.02, rx * 0.07, ry * 0.14, sd * 0.15, 0, TAU); ctx.fill(); }
    }
    // 顔の形：額は広く、頬骨、細いあご
    const face = () => { ctx.beginPath(); ctx.moveTo(x - rx * 0.95, y - ry * 0.3); ctx.bezierCurveTo(x - rx * 0.98, y + ry * 0.2, x - rx * 0.8, y + ry * 0.62, x - rx * 0.42, y + ry * 0.9); ctx.quadraticCurveTo(x, y + ry * 1.08, x + rx * 0.42, y + ry * 0.9); ctx.bezierCurveTo(x + rx * 0.8, y + ry * 0.62, x + rx * 0.98, y + ry * 0.2, x + rx * 0.95, y - ry * 0.3); ctx.bezierCurveTo(x + rx * 0.94, y - ry * 1.02, x - rx * 0.94, y - ry * 1.02, x - rx * 0.95, y - ry * 0.3); ctx.closePath(); };
    let g = ctx.createRadialGradient(x - rx * 0.22, y - ry * 0.1, rx * 0.08, x, y + ry * 0.1, ry * 1.15); g.addColorStop(0, '#b29a92'); g.addColorStop(0.5, '#7e6763'); g.addColorStop(1, '#2e2327');
    ctx.fillStyle = g; face(); ctx.fill();
    ctx.save(); face(); ctx.clip();
    const blob = (bx, by, r1, r2, col, a, rot) => { ctx.save(); ctx.translate(bx, by); ctx.rotate(rot || 0); ctx.scale(1, r2 / r1); const q = ctx.createRadialGradient(0, 0, 0, 0, 0, r1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = q; ctx.fillRect(-r1, -r1, r1 * 2, r1 * 2); ctx.restore(); };
    // こけた頬・こめかみの影、頬骨とあごの照り、青ざめたくちびるのまわり
    for (const sd of [-1, 1]) { blob(x + sd * rx * 0.62, y + ry * 0.38, rx * 0.42, ry * 0.3, '28,16,24', 0.42); blob(x + sd * rx * 0.85, y - ry * 0.35, rx * 0.3, ry * 0.3, '28,16,24', 0.35); blob(x + sd * rx * 0.48, y + ry * 0.12, rx * 0.22, ry * 0.12, '220,200,190', 0.16); }
    blob(x, y + ry * 0.86, rx * 0.25, ry * 0.12, '220,200,190', 0.14); blob(x, y + ry * 0.62, rx * 0.45, ry * 0.25, '90,100,120', 0.18);
    // 肌の下の血の色（頬・鼻・耳たぶのあたりがわずかに赤らむ）と、顔の面の向き（額・頬・あごの下）
    for (const sd of [-1, 1]) blob(x + sd * rx * 0.45, y + ry * 0.28, rx * 0.36, ry * 0.2, '170,80,78', 0.16);
    blob(x + rx * 0.03, y + ry * 0.2, rx * 0.16, ry * 0.2, '175,90,86', 0.14);
    blob(x - rx * 0.18, y - ry * 0.55, rx * 0.5, ry * 0.25, '215,200,195', 0.12);
    { const gJ = ctx.createLinearGradient(0, y + ry * 0.55, 0, y + ry * 1.08); gJ.addColorStop(0, 'rgba(20,8,14,0)'); gJ.addColorStop(1, 'rgba(20,8,14,.55)'); ctx.fillStyle = gJ; ctx.fillRect(x - rx, y + ry * 0.55, rx * 2, ry * 0.6); }
    { const gV = ctx.createRadialGradient(x - rx * 0.1, y, ry * 0.55, x, y, ry * 1.1); gV.addColorStop(0, 'rgba(16,8,12,0)'); gV.addColorStop(1, 'rgba(16,8,12,.6)'); ctx.fillStyle = gV; ctx.fillRect(x - rx * 1.1, y - ry * 1.1, rx * 2.2, ry * 2.3); } // 輪郭は線にせず、影に沈める
    // 逆光の縁（左は青緑、右は桃色）
    g = ctx.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, 'rgba(120,235,205,.5)'); g.addColorStop(0.15, 'rgba(120,235,205,0)'); g.addColorStop(0.86, 'rgba(245,130,210,0)'); g.addColorStop(1, 'rgba(245,130,210,.38)'); ctx.fillStyle = g; ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2.1);
    ctx.restore();
    if (!small) {
      // 額のしわ（恐怖で眉が上がると深くなる）：影の溝と、その下の照り
      for (let k = 0; k < 3; k++) {
        const yy = y - ry * (0.62 - k * 0.09), ww = rx * (0.42 - k * 0.04), cv = ry * 0.05;
        ctx.strokeStyle = `rgba(40,22,26,${(0.3 * fear).toFixed(3)})`; ctx.lineWidth = Math.max(0.6, rx * 0.028); ctx.beginPath(); ctx.moveTo(x - ww, yy + cv * 0.3); ctx.quadraticCurveTo(x - ww * 0.3, yy - cv, x, yy - cv * 0.4); ctx.quadraticCurveTo(x + ww * 0.3, yy - cv * 1.1, x + ww, yy + cv * 0.2); ctx.stroke();
        ctx.strokeStyle = `rgba(230,210,200,${(0.1 * fear).toFixed(3)})`; ctx.lineWidth = Math.max(0.5, rx * 0.018); ctx.beginPath(); ctx.moveTo(x - ww * 0.8, yy + ry * 0.025); ctx.quadraticCurveTo(x, yy - cv * 0.4 + ry * 0.025, x + ww * 0.8, yy + ry * 0.02); ctx.stroke();
      }
      for (const sd of [-1, 1]) {
        const ex = x + sd * rx * 0.37, ey = y - ry * 0.08, ew = rx * 0.23, eh = ry * (0.062 + 0.042 * fear); // まんがの丸い目にならないよう、少し細く
        // くぼんだ目のまわりの影
        blob(ex, ey + eh * 0.2, ew * 1.8, eh * 2.6, '24,12,18', 0.6);
        const eye = () => { ctx.beginPath(); ctx.moveTo(ex - sd * ew, ey + eh * 0.15); ctx.bezierCurveTo(ex - sd * ew * 0.5, ey - eh * 1.25, ex + sd * ew * 0.45, ey - eh * 1.3, ex + sd * ew, ey - eh * 0.05); ctx.bezierCurveTo(ex + sd * ew * 0.5, ey + eh * 1.15, ex - sd * ew * 0.4, ey + eh * 1.2, ex - sd * ew, ey + eh * 0.15); ctx.closePath(); };
        ctx.save(); eye(); ctx.clip();
        g = ctx.createLinearGradient(0, ey - eh, 0, ey + eh); g.addColorStop(0, '#3a3230'); g.addColorStop(0.4, '#a49a92'); g.addColorStop(1, '#6a605c'); ctx.fillStyle = g; ctx.fillRect(ex - ew, ey - eh * 1.5, ew * 2, eh * 3);
        blob(ex + sd * ew * 0.7, ey, ew * 0.5, eh, '150,60,60', 0.35); // 充血した目じり
        const ix = ex + (o.look || 0) * ew * 0.2 + Math.sin(T * 9 + sd) * ew * 0.03, iy = ey + eh * 0.2, ir = Math.min(eh * 0.86, ew * 0.5);
        g = ctx.createRadialGradient(ix, iy, 0, ix, iy, ir); g.addColorStop(0, '#060303'); g.addColorStop(0.3, '#1a0e09'); g.addColorStop(0.7, '#4c3624'); g.addColorStop(0.92, '#2a1c14'); g.addColorStop(1, '#120a08'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(120,90,60,.35)'; ctx.lineWidth = Math.max(0.4, ir * 0.06); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * ir * 0.4, iy + Math.sin(a) * ir * 0.4); ctx.lineTo(ix + Math.cos(a) * ir * 0.85, iy + Math.sin(a) * ir * 0.85); ctx.stroke(); }
        ctx.fillStyle = 'rgba(0,0,0,.95)'; ctx.beginPath(); ctx.arc(ix, iy, ir * 0.3, 0, TAU); ctx.fill(); // 恐怖で小さくなった瞳
        ctx.fillStyle = 'rgba(225,250,255,.85)'; ctx.beginPath(); ctx.arc(ix - ir * 0.36, iy - ir * 0.38, ir * 0.16, 0, TAU); ctx.fill();
        g = ctx.createLinearGradient(0, ey - eh * 1.2, 0, ey - eh * 0.4); g.addColorStop(0, 'rgba(20,10,12,.6)'); g.addColorStop(1, 'rgba(20,10,12,0)'); ctx.fillStyle = g; ctx.fillRect(ex - ew, ey - eh * 1.3, ew * 2, eh); // 上まぶたの影
        ctx.restore();
        // まぶた：上は濃く厚い縁（まつげ）、下はぬれたふち
        ctx.fillStyle = 'rgba(12,6,8,.9)'; ctx.beginPath(); ctx.moveTo(ex - sd * ew * 1.02, ey + eh * 0.15); ctx.bezierCurveTo(ex - sd * ew * 0.5, ey - eh * 1.25, ex + sd * ew * 0.45, ey - eh * 1.3, ex + sd * ew * 1.04, ey - eh * 0.05); ctx.bezierCurveTo(ex + sd * ew * 0.45, ey - eh * 1.05, ex - sd * ew * 0.5, ey - eh * 1.0, ex - sd * ew * 1.02, ey + eh * 0.15); ctx.fill();
        ctx.strokeStyle = 'rgba(40,20,24,.5)'; ctx.lineWidth = Math.max(0.5, rx * 0.022); ctx.beginPath(); ctx.moveTo(ex - sd * ew * 0.85, ey - eh * 1.1); ctx.quadraticCurveTo(ex, ey - eh * 2.0, ex + sd * ew * 0.9, ey - eh * 0.9); ctx.stroke(); // 二重のくぼみ
        ctx.strokeStyle = 'rgba(210,150,150,.35)'; ctx.lineWidth = Math.max(0.5, rx * 0.02); ctx.beginPath(); ctx.moveTo(ex - sd * ew * 0.8, ey + eh * 0.55); ctx.quadraticCurveTo(ex, ey + eh * 1.25, ex + sd * ew * 0.8, ey + eh * 0.45); ctx.stroke();
        blob(ex, ey + eh * 1.9, ew * 0.9, eh * 0.6, '40,24,34', 0.35); // 目の下のくま
        // 眉：毛の向きのある、内側の太い眉。恐怖で内側が上がって寄る
        const bi = [ex - sd * ew * 0.95, ey - eh - ry * (0.16 + 0.1 * fear)], bm = [ex + sd * ew * 0.05, ey - eh - ry * (0.2 + 0.04 * fear)], bo = [ex + sd * ew * 1.1, ey - eh - ry * 0.05];
        ctx.fillStyle = 'rgba(16,10,11,.9)'; ctx.beginPath(); ctx.moveTo(bi[0], bi[1] + ry * 0.05); ctx.quadraticCurveTo(bm[0], bm[1] + ry * 0.04, bo[0], bo[1]); ctx.quadraticCurveTo(bm[0], bm[1] - ry * 0.02, bi[0], bi[1] - ry * 0.02); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(16,10,11,.6)'; ctx.lineWidth = Math.max(0.4, rx * 0.015); for (let k = 0; k < 6; k++) { const u = k / 6, px2 = lerp(bi[0], bo[0], u), py2 = lerp(bi[1], bo[1], u) - Math.sin(u * Math.PI) * ry * 0.04; ctx.beginPath(); ctx.moveTo(px2, py2 + ry * 0.03); ctx.lineTo(px2 + sd * rx * 0.06, py2 - ry * 0.02); ctx.stroke(); }
      }
      // 眉間の縦じわ
      ctx.strokeStyle = 'rgba(36,20,24,.45)'; ctx.lineWidth = Math.max(0.6, rx * 0.024); ctx.beginPath(); ctx.moveTo(x - rx * 0.06, y - ry * 0.36); ctx.quadraticCurveTo(x - rx * 0.08, y - ry * 0.27, x - rx * 0.05, y - ry * 0.19); ctx.moveTo(x + rx * 0.06, y - ry * 0.36); ctx.quadraticCurveTo(x + rx * 0.08, y - ry * 0.27, x + rx * 0.05, y - ry * 0.19); ctx.stroke();
      // 鼻：鼻筋の照り、右側の影、鼻先、小鼻、鼻の穴
      g = ctx.createLinearGradient(x - rx * 0.1, 0, x + rx * 0.14, 0); g.addColorStop(0, 'rgba(220,200,190,.22)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,16,20,.35)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - rx * 0.07, y - ry * 0.2); ctx.lineTo(x + rx * 0.07, y - ry * 0.2); ctx.lineTo(x + rx * 0.16, y + ry * 0.3); ctx.lineTo(x - rx * 0.14, y + ry * 0.3); ctx.closePath(); ctx.fill();
      blob(x + rx * 0.01, y + ry * 0.28, rx * 0.12, ry * 0.08, '215,190,180', 0.3);
      for (const sd of [-1, 1]) { blob(x + sd * rx * 0.13, y + ry * 0.33, rx * 0.08, ry * 0.06, '40,20,24', 0.5); ctx.fillStyle = 'rgba(14,6,8,.8)'; ctx.beginPath(); ctx.ellipse(x + sd * rx * 0.075, y + ry * 0.38, rx * 0.045, ry * 0.022, sd * 0.4, 0, TAU); ctx.fill(); }
      // ほうれい線（恐怖でひきつる）
      ctx.strokeStyle = `rgba(36,18,22,${(0.25 + 0.2 * fear).toFixed(3)})`; ctx.lineWidth = Math.max(0.6, rx * 0.03);
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * rx * 0.2, y + ry * 0.33); ctx.quadraticCurveTo(x + sd * rx * 0.36, y + ry * 0.5, x + sd * rx * (0.3 + 0.12 * m.w), y + ry * 0.72); ctx.stroke(); }
    }
    // 口：横の広がり（w）、開き（o）、歯（t）。声は出ない
    const mx = x, my = y + ry * 0.6, mw = rx * (0.22 + 0.26 * m.w), mo = ry * (0.025 + 0.3 * m.o);
    const lip = () => { ctx.beginPath(); ctx.moveTo(mx - mw, my); ctx.bezierCurveTo(mx - mw * 0.5, my - mo * 0.95, mx + mw * 0.5, my - mo * 0.95, mx + mw, my); ctx.bezierCurveTo(mx + mw * 0.5, my + mo * 1.7, mx - mw * 0.5, my + mo * 1.7, mx - mw, my); ctx.closePath(); };
    // 唇（上唇は山形、下唇は厚く、乾いた照り）
    const lw2 = ry * 0.07;
    ctx.fillStyle = '#5e3338'; ctx.beginPath(); ctx.moveTo(mx - mw * 1.08, my); ctx.bezierCurveTo(mx - mw * 0.6, my - mo * 0.95 - lw2 * 0.8, mx - mw * 0.15, my - mo * 0.95 - lw2 * 1.1, mx, my - mo * 0.9 - lw2 * 0.75); ctx.bezierCurveTo(mx + mw * 0.15, my - mo * 0.95 - lw2 * 1.1, mx + mw * 0.6, my - mo * 0.95 - lw2 * 0.8, mx + mw * 1.08, my); ctx.lineTo(mx - mw * 1.08, my); ctx.fill();
    g = ctx.createLinearGradient(0, my, 0, my + mo * 1.7 + lw2 * 1.4); g.addColorStop(0, '#6a3a3e'); g.addColorStop(0.6, '#86545a'); g.addColorStop(1, '#4a2a2e'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(mx - mw * 1.05, my); ctx.bezierCurveTo(mx - mw * 0.5, my + mo * 1.7 + lw2 * 1.5, mx + mw * 0.5, my + mo * 1.7 + lw2 * 1.5, mx + mw * 1.05, my); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#100305'; lip(); ctx.fill();
    if (!small && m.o > 0.05) {
      ctx.save(); lip(); ctx.clip();
      if (m.t > 0) { // 上の歯：一本ずつ
        for (let k = -3; k <= 3; k++) { const tx2 = mx + k * mw * 0.26, tw = mw * 0.12, ty = my - mo * 0.85; const gT = ctx.createLinearGradient(0, ty, 0, ty + mo * 0.55); gT.addColorStop(0, `rgba(160,150,138,${(0.9 * m.t).toFixed(3)})`); gT.addColorStop(1, `rgba(215,208,196,${(0.9 * m.t).toFixed(3)})`); ctx.fillStyle = gT; ctx.beginPath(); ctx.moveTo(tx2 - tw, ty); ctx.lineTo(tx2 + tw, ty); ctx.quadraticCurveTo(tx2 + tw, ty + mo * 0.55, tx2, ty + mo * 0.6); ctx.quadraticCurveTo(tx2 - tw, ty + mo * 0.55, tx2 - tw, ty); ctx.fill(); }
      }
      g = ctx.createRadialGradient(mx, my + mo * 1.2, 0, mx, my + mo * 1.2, mw * 0.7); g.addColorStop(0, 'rgba(140,56,66,.8)'); g.addColorStop(1, 'rgba(90,30,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(mx, my + mo * 1.15, mw * 0.65, mo * 0.5, 0, 0, TAU); ctx.fill(); // 舌
      ctx.restore();
    }
    if (!small) {
      ctx.strokeStyle = 'rgba(255,230,230,.22)'; ctx.lineWidth = Math.max(0.5, ry * 0.02); ctx.beginPath(); ctx.moveTo(mx - mw * 0.35, my + mo * 1.6 + lw2 * 0.8); ctx.quadraticCurveTo(mx, my + mo * 1.7 + lw2 * 1.0, mx + mw * 0.3, my + mo * 1.6 + lw2 * 0.8); ctx.stroke();
      // 涙と汗：冷たい光を受ける、細いぬれた筋としずく
      for (const [sd, ln] of [[-1, 0.7], [1, 0.45]]) { const tx = x + sd * rx * 0.46; g = ctx.createLinearGradient(0, y + ry * 0.05, 0, y + ry * ln); g.addColorStop(0, 'rgba(190,235,255,.45)'); g.addColorStop(1, 'rgba(190,235,255,.08)'); ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.6, rx * 0.035); ctx.beginPath(); ctx.moveTo(tx, y + ry * 0.05); ctx.quadraticCurveTo(tx + sd * rx * 0.08, y + ry * ln * 0.5, tx + sd * rx * 0.03, y + ry * ln); ctx.stroke(); ctx.fillStyle = 'rgba(210,245,255,.55)'; ctx.beginPath(); ctx.ellipse(tx + sd * rx * 0.03, y + ry * ln + ry * 0.02, rx * 0.03, ry * 0.035, 0, 0, TAU); ctx.fill(); }
      for (let k = 0; k < 4; k++) { ctx.fillStyle = 'rgba(220,245,255,.3)'; ctx.beginPath(); ctx.arc(x + (hsh(k, 71) - 0.5) * rx * 1.1, y - ry * (0.5 + 0.25 * hsh(k, 72)), rx * 0.025, 0, TAU); ctx.fill(); }
    }
    // 前髪：額にかかる乱れた束（汗でところどころ額に張りつく）。塗りは平らな黒にせず、つやの濃淡を
    { const gHf = ctx.createLinearGradient(x - rx, y - ry * 1.1, x + rx * 0.6, y - ry * 0.3); gHf.addColorStop(0, '#2c2224'); gHf.addColorStop(0.45, '#120d0e'); gHf.addColorStop(1, '#060404'); ctx.fillStyle = gHf; } ctx.beginPath(); ctx.moveTo(x - rx * 1.04, y - ry * 0.15);
    ctx.bezierCurveTo(x - rx * 1.12, y - ry * 1.12, x + rx * 1.12, y - ry * 1.15, x + rx * 1.04, y - ry * 0.18);
    for (let i = 0; i <= 8; i++) { const u = 1 - i / 8, px2 = x + lerp(-rx * 1.0, rx * 1.0, u), py2 = y - ry * (0.62 + 0.08 * Math.sin(i * 2.3)) + (i % 2 ? ry * 0.12 * (0.6 + 0.4 * hsh(i, 43)) : -ry * 0.03); ctx.quadraticCurveTo(px2 + rx * 0.06, py2 - ry * 0.1, px2, py2); }
    ctx.closePath(); ctx.fill();
    if (!small) { perHair(ctx, x, y, rx, ry, 46, 37, false); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.5; perHair(ctx, x - rx * 0.05, y + ry * 0.02, rx * 0.96, ry, 14, 53, false); ctx.globalAlpha *= 2; ctx.globalCompositeOperation = 'source-over'; } // 細い毛先のつや
    g = ctx.createLinearGradient(x - rx * 1.1, 0, x + rx * 1.1, 0); g.addColorStop(0, 'rgba(120,235,205,.3)'); g.addColorStop(0.2, 'rgba(120,235,205,0)'); g.addColorStop(0.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(245,130,210,.16)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - ry * 0.6, rx * 1.12, ry * 0.58, 0, Math.PI, TAU); ctx.fill();
  }
  // 口の形の流れ：（息をのむ）→ に → げ → （舌が歯に触れる）→ て → 開いたまま震える
  function perMouth(e) {
    const K = [[0, { w: 0.35, o: 0.3, t: 0 }], [0.35, { w: 0.35, o: 0.3, t: 0 }], [0.55, { w: 1, o: 0.16, t: 1 }], [0.95, { w: 1, o: 0.16, t: 1 }], [1.15, { w: 0.8, o: 0.6, t: 0.3 }], [1.6, { w: 0.8, o: 0.6, t: 0.3 }], [1.72, { w: 0.7, o: 0.06, t: 1 }], [1.82, { w: 0.7, o: 0.06, t: 1 }], [1.98, { w: 0.82, o: 0.5, t: 0.4 }], [2.4, { w: 0.82, o: 0.5, t: 0.4 }], [2.7, { w: 0.55, o: 0.72, t: 0 }]];
    let i = 0; while (i < K.length - 1 && e > K[i + 1][0]) i++;
    const [t0, a] = K[i], [t1, b] = K[Math.min(i + 1, K.length - 1)], k = t1 > t0 ? ease((e - t0) / (t1 - t0)) : 1;
    const tr = e > 2.4 ? 0.04 * Math.sin(T * 19) : 0;
    return { w: lerp(a.w, b.w, k), o: lerp(a.o, b.o, k) + tr, t: lerp(a.t, b.t, k) };
  }
  // 花より奥：歩いて去る人／花より手前：走ってくる人。散る花びらと、残された靴
  function perDrawAll(ctx) {
    const P = FO.per;
    if (P && P.kind === 'walk' && P.ph === 'go' && P.g) {
      const g = P.g, a = smst(0, 0.08, g.k) * (1 - smst(0.72, 1, g.k)) * 0.95;
      perDraw(ctx, { x: g.x, fy: g.fy, h: g.h, front: false, ph: (T - P.t1) * 5.2, run: 0, a, noShadow: g.k > 0.6, halo: 1 });
      // 霧が足もとを包む
      // （ふちまで薄く消える丸いにじみで。四角く塗ると、線画の処理で人のまわりに四角い線が出る）
      ctx.save(); ctx.translate(g.x, g.fy - g.h * 0.04); ctx.scale(1, 0.32); const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, g.h * 0.5); fg.addColorStop(0, `rgba(40,70,60,${(0.35 * a).toFixed(3)})`); fg.addColorStop(0.5, `rgba(40,70,60,${(0.14 * a).toFixed(3)})`); fg.addColorStop(1, 'rgba(40,70,60,0)'); ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, g.h * 0.5, 0, TAU); ctx.fill(); ctx.restore();
    }
    if (P && P.kind === 'run' && (P.ph === 'run' || P.ph === 'plead' || (P.ph === 'eaten' && T - P.t3 < 0.78)) && P.g) perDrawRun(ctx, P, P.g);
    for (const q of FO.pet) { const a = 1 - smst(1.6, 2.6, T - q.t0); if (a <= 0 || !FS_SPR[q.spr]) continue; ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.scale(1, 0.55); ctx.drawImage(FS_SPR[q.spr], -q.r, -q.r, q.r * 2, q.r * 2); ctx.restore(); }
    const sh = FO.shoe;
    if (sh) {
      const a = smst(0, 0.6, T - sh.t0), s2 = sh.s, dy = (1 - smst(0, 0.5, T - sh.t0)) * -s2 * 2;
      ctx.save(); ctx.globalAlpha = a * 0.95; ctx.translate(sh.x, sh.y + dy); ctx.rotate(sh.rot);
      const gS = ctx.createLinearGradient(0, -s2 * 0.4, 0, s2 * 0.3); gS.addColorStop(0, '#2a2422'); gS.addColorStop(1, '#090707');
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(s2 * 0.1, s2 * 0.32, s2 * 1.1, s2 * 0.16, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = gS; ctx.beginPath(); ctx.moveTo(-s2, s2 * 0.25); ctx.quadraticCurveTo(-s2 * 1.05, -s2 * 0.25, -s2 * 0.55, -s2 * 0.32); ctx.lineTo(-s2 * 0.2, -s2 * 0.55); ctx.quadraticCurveTo(s2 * 0.1, -s2 * 0.6, s2 * 0.2, -s2 * 0.3); ctx.quadraticCurveTo(s2 * 0.95, -s2 * 0.15, s2, s2 * 0.12); ctx.quadraticCurveTo(s2 * 0.2, s2 * 0.32, -s2, s2 * 0.25); ctx.fill();
      ctx.strokeStyle = 'rgba(150,240,210,.25)'; ctx.lineWidth = Math.max(0.8, s2 * 0.04); ctx.stroke();
      ctx.strokeStyle = 'rgba(210,200,190,.5)'; ctx.lineWidth = Math.max(0.6, s2 * 0.03); ctx.beginPath(); ctx.moveTo(-s2 * 0.35, -s2 * 0.35); ctx.lineTo(-s2 * 0.05, -s2 * 0.42); ctx.moveTo(-s2 * 0.3, -s2 * 0.25); ctx.lineTo(0, -s2 * 0.3); ctx.stroke();
      ctx.restore();
    }
  }
  function perDrawRun(ctx, P, g, dark) {
    const pl = P.ph === 'plead' || P.ph === 'eaten', e2 = pl ? T - P.t2 : 0;
    perDraw(ctx, { x: g.x, fy: g.fy, h: g.h, front: true, ph: pl ? 0.2 + Math.sin(T * 3) * 0.1 : (T - P.t1) * 9.5, run: pl ? 0 : 1, a: smst(0, 0.5, T - P.t1), plead: pl, shakeHead: pl, fear: 1, m: pl ? perMouth(e2) : { w: 0.5, o: 0.45 + 0.1 * Math.sin(T * 13), t: 0 }, look: 0, lean: pl ? Math.sin(T * 2.1) * 0.01 : 0.04 * Math.sin((T - P.t1) * 4.75), dark, noShadow: g.fy > H(), halo: dark ? 0 : 1 - smst(0.4, 1, g.u || 0) });
  }
  // のみこむ：大木のほう（右上）から、大蛇の頭が降りてきて口を大きく開け、人を口の奥へ。あごが閉じ、頭は木の上へ戻っていく
  function perDrawEat(ctx) {
    const P = FO.per; if (!P || P.kind !== 'run' || P.ph !== 'eaten') return;
    const e = T - P.t3, w = W(), h = H(), mx = Math.max(w, h);
    const tx = P.fx, ty = P.ffy - P.fh * 0.78, Ut = P.fh * 0.5;
    const ap = smst(0, 0.7, e), ret = smst(2.1, 3.2, e), lunge = smst(0.75, 1.05, e) * (1 - smst(1.2, 1.7, e));
    const U = lerp(lerp(mx * 0.22, Ut, ap) * (1 + 0.1 * lunge) * (1 + 0.035 * Math.sin(clamp((e - 1.2) / 0.7, 0, 1) * Math.PI)), mx * 0.2, ret);
    const cx = lerp(lerp(w * 1.15, tx, ap), w * 1.2, ret), cy = lerp(lerp(-h * 0.35, ty, ap), -h * 0.5, ret) + lunge * Ut * 0.08;
    const open = smst(0.05, 0.55, e) * (1 - smst(1.0, 1.14, e)) * 1.02;
    const st = { e: e + 3, U, cx, cy, open, tilt: lerp(-0.35, 0, ap) + 0.05 * Math.sin(e * 3) * (1 - ret) + 0.25 * ret, a: smst(0, 0.25, e) * (1 - smst(2.8, 3.2, e)), lx: 0, ly: 0.2 };
    const inner = e > 0.7 && e < 1.16 ? (c2) => {
      // 口の奥へ引きこまれていく（暗く、小さく）
      const k = smst(0.72, 1.12, e), my = cy + U * 0.18, g2 = { x: lerp(P.fx, cx, k), fy: lerp(P.ffy, my + P.fh * 0.1 * (1 - k), k), h: P.fh * (1 - 0.8 * k) };
      perDrawRun(c2, P, g2, 0.85 * k);
    } : null;
    r4d_drawGape(ctx, st, null, inner);
  }
  // 森の触れ方：枝に触れると蛇が落ちる／蛇に触れると、首をもたげて、触れた所へ打ちかかる／脱け殻に触れると、ひとりでに這っていく
  function r3ForestAct(px, py) {
    if (px === undefined) return false;
    if (hitBranch(px, py)) { BR.kick = T; return true; } // 大木に触れると、枝が揺れるだけ（蛇は落ちてこない）
    const sn = FO.snake;
    if (sn && sn.sp && sn.mode !== 'strike' && sn.mode !== 'gape') {
      const hit = Math.hypot(px - sn.hx, py - sn.hy) < snR(sn) * 3 || sn.sp.some((p) => Math.hypot(px - p.x, py - p.y) < p.r * 1.8);
      if (hit) { sn.mode = 'strike'; sn.strike = T; sn.sx = px; sn.sy = py; sn.tg.next = T; return true; }
    }
    const sk = FO.skin;
    if (sk && sk.crawl < 0 && T > sk.t0) { const sp = skinSpine(sk); if (sp && sp.some((p) => Math.hypot(px - p.x, py - p.y) < p.r * 2.2 + 8)) { sk.crawl = T; return true; } }
    return false;
  }

  // --- hooks: 森・ともしびの庭・呼吸する絵画・音の水面の、新しい仕掛けの入口---
  const R3_W = new Set(['forest', 'lamps', 'paint', 'sound']);
  function r3Act(x, y, px, py) {
    if (!R3_W.has(WORK)) return false;
    return r3ForestAct(px, py);
    return r3NewAct(x, y, px, py);
  }
  function r3Seed() {
    { FO.skin = null; FO.drop = null; FO.far = null; FO.farNext = R(8, 14); BR.kick = -9; }
  }
  // --- lamps/paint/sound: 新しい仕掛けの状態---
  // lastIn：最後に触れた／動かした時刻。「目をはなしている間だけ動くもの」に使う
  const R3 = { lastIn: -99, lan: null, lanNext: 14, prints: [], fig: 0, figPh: 0, hands: 0, handsOn: false, slide: 0, sh: null, shNext: 5, q: [0, 0, 0, 0] };
  let R3_UQ;
  cv.addEventListener('pointermove', () => { if (R3_W.has(WORK) && WORK !== 'forest') R3.lastIn = T; });

  function r3Step(dt) {

  }

  function r3Uniforms() {
    if (!R3_W.has(WORK) || WORK === 'forest') return;
    if (R3_UQ === undefined) R3_UQ = gl.getUniformLocation(pg, 'uQ');
    if (!R3_UQ) return;
    let q = [0, 0, 0, 0];

    gl.uniform4f(R3_UQ, q[0], q[1], q[2], q[3]);
  }
  function r3NewAct(x, y, px, py) {
    R3.lastIn = T;

    return false;
  }

  // ---------------- No. 04 海 ----------------
  const boatsEl = $('boats');
  const AUTO_WORDS = EN
    ? ['the thank-you I never said', 'a letter left unanswered', 'a notification I never opened', 'read, but never replied', 'a rumour I almost believed', 'the news I scrolled past at 3 a.m.']
    : ['言えなかったありがとう', '返さなかった手紙', '開かなかった通知', '既読のままの夜', '信じかけたうわさ', '午前三時に流し見たニュース'];
  const AUTO_AT = [2, 10, 19, 30, 44, 62]; // 自動の言葉は少しずつ間があき、やがて流れてこなくなる
  const SEA = { autoI: 0, man: null, manNext: 13, side: -1, words: 0, userWords: 0, ending: null };
  // 海の帯。hz＝水平線、ne＝波打ちぎわ（SC_SEA の r4eBand と同じ式）。縦長の画面では海を画面の半分より上に収める
  function r4eBand() { const k = smst(0.6, 1.4, asp()), hz = lerp(0.22, -0.06, k), ne = lerp(0, -0.3, k); return { k, hz, ne, dep: hz - ne }; }

  function addBoat(text, user) {
    const a = Math.min(asp(), 1.6), bd = r4eBand();
    const p = { x: R(-0.28, 0.28) * a * lerp(0.78, 1, bd.k), y: bd.ne + 0.01 * bd.dep, t0: T, w: 0, sp: R(0.85, 1.15), caught: 0, txt: text, user }; // 沈んだ言葉を覚えておく
    if (boatsEl) { const el = D.createElement('span'); el.className = 'boat'; el.textContent = text; boatsEl.appendChild(el); p.el = el; }
    pts.push(p);
    if (user) SEA.userWords++;
    seaLitter(); // 自動で流れてくる言葉でも、浜にごみが少しずつたまる
    trimSea();
  }
  // 言葉を海へ流すたびに、少しして浜にごみが打ち上がる。流すほど、浜はごみでいっぱいになっていく（最初からやり直すまで残る）
  const LITTER = [];
  function seaLitter() {
    const n = 2 + Math.floor(R(0, 3));
    for (let k = 0; k < n && LITTER.length < 140; k++) {
      const kind = ['paper', 'bottle', 'can', 'bag', 'paper', 'cup', 'net'][Math.floor(R(0, 7))];
      LITTER.push({ kind, u: R(-0.5, 0.5), v: Math.pow(R(0, 1), 0.8), t0: T + R(3.5, 9), rot: R(-1.2, 1.2), sd: Math.floor(R(1, 9999)), hue: R(0, 1) });
    }
  }

  function trimSea() { while (pts.length > 24) { const i = pts.findIndex((q) => q.w > 0.5); const r = pts.splice(i >= 0 ? i : 0, 1)[0]; if (r.el) r.el.remove(); } }

  // ---------------- No. 05 窓辺 ----------------
  const WN = { cur: -1, prev: -1, slide: 1, views: 0, moodT: 0, mood: 0, next: 45, out: null, room: null, boyAge: 0, recent: [] };
  const OUT_AT = new Set([4, 10, 15, 22, 27, 35, 41, 48]);

  const placeEl = $('place'), clockEl = $('clock');

  function winRect() {
    const a = asp(), hw = Math.min(0.36, 0.5 * a - 0.07), hh = 0.27;
    return { hw, hh, cy: 0.05 };
  }

  // --- window: 通る人の動き（コマ撮り）・長すぎる立ち止まり・首のかしげ・「ガラスをたたく」 ---
  // 人に触れると、その人は立ち止まって首をかしげ、ガラスのすぐ前まで来て息を吹きかけ、
  // 曇ったガラスに、向こう側から指で字を書いていく（こちらからは鏡文字に見える）。字はしばらく残って、ゆっくり消える。
  const R3W = { next: 7, fog: null, fogC: null };

  // 人に触れたら「ガラスをたたく」（ほかの触れ方は、いままでどおり別の窓辺へ）
  cv.addEventListener('pointerdown', (ev) => {
    return;
    const o = WN.out; if (!o || o.knock != null || o.knocked || o.lx == null || T < o.t0) return;
    const r = cv.getBoundingClientRect(), [px, py] = toP(ev.clientX - r.left, ev.clientY - r.top);
    const { hw, hh, cy } = winRect(), qx = px, qy = py - cy;
    if (Math.abs(qx) > hw || Math.abs(qy) > hh) return;
    const tw = texC.width, th = texC.height, u = (qx / hw * 0.5 + 0.5) * tw, v = (1 - (qy / hh * 0.5 + 0.5)) * th;
    if (Math.abs(u - o.lx) < o.lh * 0.22 && v > o.lfeet - o.lh * 1.02 && v < o.lfeet) {
      o.knock = T; if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      const sr = $('lineSr'); if (sr) sr.textContent = L('窓の外の人が立ち止まり、ガラスに近づいてきました。', 'The person outside stopped and came up to the glass.');
    }
  });
  // --- constellations: 星のない穴が星を飲みこみ、道化の形の星座を吐き出す ---
  const R3C = { swal: null, spr: {} };
  function r3Hole() { const a = asp(); return [0.22 * a * Math.sin(T * 0.011 + 1), 0.06 + 0.1 * Math.cos(T * 0.017), 0.075 + 0.012 * Math.sin(T * 0.23)]; }

  // 道化の絵（顔はひび割れたおしろい、ぬれた目、ずれた笑い、ひだ襟、衣装のしわ）。ぼかさず、画面の解像度で一度だけ描いておく
  const R3C_PAL = [
    { suit: ['#5a1620', '#93303a', '#22080c'], dot: '#d8c890', hair: ['#9a3a16', '#e0823a'], hat: 0 },
    { suit: ['#173640', '#2f6872', '#071418'], dot: '#e0d8b0', hair: ['#4e5e22', '#a8b060'], hat: 1 },
    { suit: ['#4a3a10', '#8a742c', '#181204'], dot: '#b02838', hair: ['#6e2652', '#c060a0'], hat: 2 },
    { suit: ['#2e1a44', '#5c3c7c', '#0c0616'], dot: '#e0c060', hair: ['#a08460', '#e8d0a8'], hat: 0 },
  ];

  // 星のない穴に触れると、星が吸いこまれる
  cv.addEventListener('pointerdown', (ev) => {
    return;
    const r = cv.getBoundingClientRect(), [x, y] = toP(ev.clientX - r.left, ev.clientY - r.top), [hx, hy, hr] = r3Hole();
    if (Math.hypot(x - hx, y - hy) > hr * 1.3) return;
    R3C.swal = { t0: T, calm: CS.calmFor }; CS.calmFor = 1e9; if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
    const sr = $('lineSr'); if (sr) sr.textContent = L('星のない穴が、まわりの星を飲みこみはじめました。', 'The starless hole began to swallow the stars around it.');
    if (paused) render();
  });

  // --- sea: 月に触れると、月の光の道を通って瓶が流れてくる ---
  const R3S = { b: null, lost: [] };
  const R3S_TXT = EN ? ['I am still here.', 'No need to reply.', 'Please read this in your own voice.'] : ['まだ、ここにいます', '返事は、いりません', 'あなたの声で、読んでください'];
  const r3Moon = () => [Math.min(0.48, 0.5 * asp() - 0.12), 0.34];

  // 月に触れると、瓶が流れてくる（沈んでいった言葉が、ほかの誰かの字で戻ってくることがある）
  cv.addEventListener('pointerdown', (ev) => {
    return;
    const r = cv.getBoundingClientRect(), [x, y] = toP(ev.clientX - r.left, ev.clientY - r.top), [mx, my] = r3Moon();
    if (Math.hypot(x - mx, y - my) > 0.08) return;
    const w = R3S.lost.length ? R3S.lost.shift() : null;
    R3S.b = { t0: T, txt: w ? (EN ? `“${w}” — you said that, didn't you.` : `「${w}」って、言いましたよね。`) : R3S_TXT[Math.floor(R(0, R3S_TXT.length))] };
    if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
    const sr = $('lineSr'); if (sr) sr.textContent = L('月の光が海に一本の道をつくり、遠くから瓶が流れてきます。', 'The moonlight laid a path on the sea, and a bottle began drifting in.');
    if (paused) render();
  });

  // --- town: 道の果ての人影に触れると、こちらへ歩いてくる。後ろの街灯から消えていく ---
  const R3T = { f: null };
  const r3TownZ = () => NW.walk * 8;

  function r3DrawTown(ctx) {
    const f = R3T.f; if (!f) return;
    const Z = Math.max(f.Z, 1.05), hz = -0.02, feetY = hz - 0.12 / Z + 0.033 * clamp((Z - 1) / 5, 0, 1), hh = 0.17 / Z;
    const [px, py] = toPx(0, feetY), hp = hh * H(), al = f.mode === 'fade' ? 1 - ease((T - f.t1) / 3.5) : ease((T - f.t0) / 0.6);
    if (al <= 0.01 || hp < 2) return;
    const st = f.mode === 'walk' ? f.step : 0, sw = f.mode === 'walk' ? Math.sin(st * 1.1) : 0, s = f.mode !== 'walk' ? T - f.t1 : 0;
    const tilt = f.mode === 'walk' ? 0 : Math.min(0.42, ease((s - 2.5) / 5) * 0.42), wave = f.mode === 'walk' ? 0 : ease((s - 5) / 3) * (1 - ease((s - 10) / 2));
    ctx.save(); ctx.globalAlpha = al; ctx.translate(px, py);
    const u = hp / 100, dk = '#060407';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const rf of [1, 0]) { // ぬれた地面への映り込み（さかさまに、うすく）→ 本体
    ctx.save(); if (rf) { ctx.globalAlpha = al * 0.22; ctx.scale(1, -0.55); }
    // 脚（細い。正面から歩いてくる：左右の脚が交互に短くなる）
    for (const sg of [-1, 1]) { const lift = Math.max(0, sg * sw) * 5 * u; ctx.strokeStyle = dk; ctx.lineWidth = 4.2 * u; ctx.beginPath(); ctx.moveTo(sg * 4.5 * u, -34 * u); ctx.quadraticCurveTo(sg * 5.5 * u, -18 * u, sg * 4.8 * u, -2 * u - lift); ctx.stroke(); ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(sg * 4.8 * u, -2 * u - lift); ctx.lineTo(sg * 7.5 * u, -1 * u - lift); ctx.stroke(); }
    // 腕：ひざの下まで届くほど長く、指も長い
    const arm = (sg, up) => {
      ctx.strokeStyle = dk; ctx.lineWidth = 3.2 * u; ctx.beginPath(); ctx.moveTo(sg * 10.5 * u, -78 * u);
      let hx2, hy2;
      if (up > 0) { hx2 = sg * (19 - up * 3) * u; hy2 = -(44 + up * 52) * u; ctx.quadraticCurveTo(sg * 22 * u, -70 * u - up * 8 * u, hx2, hy2); }
      else { hx2 = sg * (15.5 + sg * sw * 1.2) * u; hy2 = -16 * u; ctx.quadraticCurveTo(sg * 16.5 * u, -52 * u, hx2, hy2); }
      ctx.stroke(); ctx.lineWidth = 0.9 * u;
      for (let k = 0; k < 4; k++) { const fa = (up > 0 ? -Math.PI / 2 : Math.PI / 2) + (k - 1.5) * 0.22 * sg; ctx.beginPath(); ctx.moveTo(hx2, hy2); ctx.quadraticCurveTo(hx2 + Math.cos(fa) * 3 * u, hy2 + Math.sin(fa) * 3 * u, hx2 + Math.cos(fa + 0.25 * sg) * 6.5 * u, hy2 + Math.sin(fa + 0.25 * sg) * 6.5 * u); ctx.stroke(); }
    };
    arm(-1, 0); arm(1, wave);
    // 胴（なで肩の、すその広がった長いコート。すそは少し破れている）
    ctx.fillStyle = dk; ctx.beginPath(); ctx.moveTo(-3.5 * u, -86 * u); ctx.quadraticCurveTo(-9.5 * u, -85 * u, -11 * u, -78 * u); ctx.quadraticCurveTo(-13 * u, -55 * u, -15.5 * u, -31 * u);
    for (let k = 0; k <= 8; k++) ctx.lineTo((-15.5 + k * 3.875) * u, (-31 + (k % 2 ? 2.2 : 0) + hsh(k, 21) * 1.5) * u);
    ctx.quadraticCurveTo(13 * u, -55 * u, 11 * u, -78 * u); ctx.quadraticCurveTo(9.5 * u, -85 * u, 3.5 * u, -86 * u); ctx.closePath(); ctx.fill();
    // コートの合わせとしわ（ふちの光の色で、ごく細く）
    ctx.strokeStyle = 'rgba(120,80,60,.35)'; ctx.lineWidth = Math.max(0.5, 0.6 * u); ctx.beginPath(); ctx.moveTo(-1 * u, -84 * u); ctx.lineTo(1.5 * u, -32 * u); ctx.moveTo(-6 * u, -70 * u); ctx.quadraticCurveTo(-8 * u, -50 * u, -10 * u, -33 * u); ctx.moveTo(7 * u, -66 * u); ctx.quadraticCurveTo(8 * u, -48 * u, 9 * u, -34 * u); ctx.stroke();
    // 頭（少し小さすぎる）。ゆっくり首をかしげる
    ctx.save(); ctx.translate(0, -85 * u); ctx.rotate(tilt); ctx.fillStyle = dk; ctx.fillRect(-2.2 * u, -4 * u, 4.4 * u, 5 * u); ctx.beginPath(); ctx.ellipse(0, -9.5 * u, 5.6 * u, 7.4 * u, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,90,.55)'; ctx.lineWidth = Math.max(0.6, 1 * u); ctx.beginPath(); ctx.ellipse(0, -9.5 * u, 5.6 * u, 7.4 * u, 0, -1.2, 0.3); ctx.stroke(); ctx.restore();
    // 街灯からのふちの光（左右の灯で、ふちが橙に光る）
    ctx.strokeStyle = 'rgba(255,160,80,.45)'; ctx.lineWidth = Math.max(0.6, 1.1 * u);
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * 11 * u, -78 * u); ctx.quadraticCurveTo(sg * 13 * u, -55 * u, sg * 15.5 * u, -31 * u); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sg * 6.5 * u, -30 * u); ctx.lineTo(sg * 7 * u, -3 * u); ctx.stroke(); }
    ctx.restore(); }
    ctx.restore();
  }
  // 道の果ての人影に触れる
  cv.addEventListener('pointerdown', (ev) => {
    return;
    const r = cv.getBoundingClientRect(), [x, y] = toP(ev.clientX - r.left, ev.clientY - r.top);
    if (Math.abs(x) > 0.05 || y < -0.04 || y > 0.06) return;
    R3T.f = { t0: T, mode: 'walk', W: r3TownZ() + 6, Z: 6, step: 0, fr: -1, hold: 0 };
    if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
    const sr = $('lineSr'); if (sr) sr.textContent = L('道の果ての人影が、こちらへ歩きはじめました。後ろの街灯から消えていきます。', 'The figure at the end of the street began walking toward you. The lamps behind it go out.');
    if (paused) render();
  });
  // この四つの作品の、新しいしかけの進み方とはじまり
  function r3Update(dt) {  }
  function r3SeedC1() {
    if (R3C.swal) CS.calmFor = R(45, 65); R3C.swal = null; R3S.lost = []; if (R3S.b && R3S.b.el) R3S.b.el.remove(); R3S.b = null; R3T.f = null;
    R3W.next = 7; R3W.fog = null;
  }

  // ---- window：ガラスに書かれる言葉・部屋の中で年をとる人・口と白い息 ----
  // ガラスの曇りに書かれる短い言葉（日本語と英語は同じ順に対応させる）。毎回ちがう言葉を選び、少し前に出た言葉は避ける。
  const R4W_WORDS = [
    ['みてたよ', 'I SAW YOU'], ['なかにいれて', 'LET ME IN'], ['こっちみて', 'LOOK AT ME'], ['うしろにいる', 'BEHIND YOU'],
    ['あけて', 'OPEN UP'], ['おかえり', 'WELCOME HOME'], ['まだおきてる？', 'STILL AWAKE?'], ['しってるよ', 'I KNOW'],
    ['ここ、さむい', 'IT IS COLD HERE'], ['なまえよんで', 'SAY MY NAME'], ['もういっかい', 'ONCE MORE'], ['ずっといっしょ', 'ALWAYS TOGETHER'],
    ['めがあったね', 'OUR EYES MET'], ['わすれないで', 'DON’T FORGET ME'], ['あしたもくるね', 'SEE YOU TOMORROW'], ['かおみせて', 'SHOW ME YOUR FACE'],
    ['だれといるの', 'WHO IS WITH YOU'], ['そこにすわって', 'SIT RIGHT THERE'], ['ないてるの？', 'ARE YOU CRYING?'], ['ねえ', 'HEY'],
    ['へんじして', 'ANSWER ME'], ['わらって', 'SMILE'], ['ひとりたりない', 'ONE IS MISSING'], ['つめたいね', 'SO COLD'],
    ['まだいるよ', 'STILL HERE'], ['まばたきした', 'YOU BLINKED'], ['あそぼ', 'PLAY WITH ME'], ['おなじかお', 'SAME FACE'],
  ];
  const R4W = { last: [], el: null, q: null, btn: null, sr: -1, sc: null, shown: 0, foc: false };

  // 部屋の中を通る人：外を通る人と同じ顔（見開いた目・小さな瞳・歯をむいた笑い）、同じコマ撮りの足どり。
  // 来るたびに年をとる：子ども → 少し大きな子ども → 若い大人 → 大人 → 髪が白くなりかけた人 → 老人。
  Object.assign(P3, {
    r4w_0: { k: 4.4, skin: '#dcc0a8', hairC: '#17110e', coat: '#4a2a30', pants: '#252a3a', shoe: '#1e1414', teeth: '#f0ebe0', gum: '#9a4048', kid: true, hs: 'child' },
    r4w_1: { k: 5.2, skin: '#d8bba2', hairC: '#17110e', coat: '#3e2a34', pants: '#23283a', shoe: '#1a1212', teeth: '#ece6d8', gum: '#94404a', kid: true, hs: 'child' },
    r4w_2: { k: 6.3, skin: '#d6b89e', hairC: '#17110e', coat: '#3a3440', pants: '#26242c', shoe: '#121010', teeth: '#e8e1d2', gum: '#8a3442', hs: 'salaryman' },
    r4w_3: { k: 6.5, skin: '#d2b398', hairC: '#231c18', coat: '#34303c', pants: '#24222a', shoe: '#121010', teeth: '#e2d9c6', gum: '#823440', hs: 'salaryman' },
    r4w_4: { k: 6.4, skin: '#ccad94', hairC: '#86827e', coat: '#403c46', pants: '#2c2a30', shoe: '#141110', teeth: '#ddd0b0', gum: '#7a3438', hs: 'salaryman' },
    r4w_5: { k: 6.0, skin: '#cfb09a', hairC: '#dcdad8', coat: '#4a4650', pants: '#3a3640', shoe: '#1c1816', teeth: '#d8c9a0', gum: '#6a3436', old: true, hs: 'elder' },
  });
  const R4W_AGES = [{ t: 'r4w_0', h: 0.52 }, { t: 'r4w_1', h: 0.64 }, { t: 'r4w_2', h: 0.84 }, { t: 'r4w_3', h: 0.9 }, { t: 'r4w_4', h: 0.9 }, { t: 'r4w_5', h: 0.86 }];
  const R4W_T0 = 15, R4W_GAP = 27; // 最初に通る時刻と、次に通るまでの間（秒）
  // 最後の場面の時刻（老人が現れてからの秒）
  const R4W_E = { stop: 6, near: 9, face: 15, open: 19, dive: 23, breath: 27, veil: 34, word: 38.5, run: 42.5 };
  const R4W_SR = [
    ['部屋の中を、子どもが、こちらを見つめたまま通っていきます。', 'A child crosses the room, staring at you the whole time.'],
    ['同じ子どもが、少し大きくなって、また通ります。', 'The same child passes again, a little older.'],
    ['大人になったその人が、また通ります。目は、あのときのままです。', 'Grown up now, they pass again. The eyes have not changed.'],
    ['大人が、部屋の真ん中で立ち止まり、こちらを見ています。', 'The grown-up stops in the middle of the room and looks at you.'],
    ['髪が白くなりかけたその人が、また通ります。', 'Their hair is turning gray. They pass again.'],
    ['年老いたその人が、立ち止まり、こちらへ近づいてきます。', 'Old now, they stop and come toward you.'],
    ['口が、ゆっくりと開いていきます。中から白い息があふれてきます。', 'The mouth slowly opens. White breath pours out of it.'],
  ];

  // ---------------- 毒の棟 P-05〜P-08 ----------------
  const NW = { mouseX: 0.5, mouseY: 0.5, shadow: null, presses: 0, walk: 0, target: 0, steps: 0 };

  cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); NW.mouseX = (e.clientX - r.left) / r.width; NW.mouseY = (e.clientY - r.top) / r.height; });
  // ---------------- 窓辺の「逃げる」 ----------------
  const ESC = { timers: [] };
  function escLater(ms, fn) { ESC.timers.push(setTimeout(fn, ms)); }
  function escClear() { ESC.timers.forEach(clearTimeout); ESC.timers = []; }
  function openEscape() {
    const box = $('escape'); if (!box || !box.hidden) return;
    escClear(); box.className = ''; box.hidden = false; setPaused(true); r4wPitOpen(); // 扉の下の深い穴
    requestAnimationFrame(() => box.classList.add('s1'));
    escLater(500, () => box.classList.add('s2'));
    escLater(2700, () => box.classList.add('s3'));
    escLater(4700, () => { box.classList.add('s4'); const b = box.querySelector('.esc-btns button'); if (b) b.focus(); });
  }
  if ($('escBtn')) {
    $('escBtn').addEventListener('click', openEscape);
    $('escape').querySelectorAll('.esc-btns button').forEach((b) => b.addEventListener('click', () => {
      const box = $('escape');
      if (b.dataset.c === 'yes') { escClear(); box.hidden = true; box.className = ''; const r = $('restart'); if (r) r.click(); setPaused(false); const e = $('escBtn'); if (e) e.focus(); return; }
      box.classList.add('falling'); r4wPitFall(); // 穴へ落ちていく
      escLater(5200, () => { box.classList.add('gone'); });
      escLater(6800, () => { const a = box.querySelector('.esc-top'); if (a) a.focus(); });
    }));
  }
  // ---- window：扉の下に口を開けた、底の見えない穴 ----
  // 真っ暗でも分かるように、輪郭（割れた床板のふち・冷たい光のすじ）と動き（吸いこまれる塵と紙きれ、崩れて落ちる板）で見せる。
  // 「逃げられない」を選ぶと、穴が近づいてきて、その中へ落ちていく（まわりの壁が後ろへ流れ去る）。
  const R4P = { cv: null, open: -1, fall: -1, raf: 0 };
  function r4wPitCanvas() {
    if (R4P.cv) return R4P.cv;
    const c = D.createElement('canvas'); c.className = 'r4w-pit'; c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none', opacity: '1' });
    R4P.cv = c; return c;
  }
  function r4wPitOpen() {
    const box = $('escape'); if (!box) return;
    const c = r4wPitCanvas(), btns = box.querySelector('.esc-btns');
    c.style.transition = 'none'; c.style.opacity = '1';
    if (btns) box.insertBefore(c, btns); else box.appendChild(c); // 扉の上、ボタンの下
    R4P.open = performance.now(); R4P.fall = -1;
    r4wPitKick();
  }
  function r4wPitFall() {
    const box = $('escape'); if (!box || !R4P.cv) return;
    const top = box.querySelector('.esc-top');
    if (top) box.insertBefore(R4P.cv, top); else box.appendChild(R4P.cv); // 落ちていくあいだは、いちばん手前に
    R4P.fall = performance.now();
    r4wPitKick();
    escLater(5200, () => { if (R4P.cv) { R4P.cv.style.transition = 'opacity 2.5s ease'; R4P.cv.style.opacity = '0'; } });
  }
  function r4wPitKick() { if (reduce) { r4wPitFrame(0); return; } if (!R4P.raf) R4P.raf = requestAnimationFrame(r4wPitFrame); }
  // 扉の位置（CSS の大きさと同じ計算。動いている途中は、実際の位置を使う）
  function r4wDoor(box, Wd, Hd) {
    const d = box.querySelector('.esc-door'), r = d && d.getBoundingClientRect ? d.getBoundingClientRect() : null;
    if (r && r.width > 4 && r.width < Wd * 0.9) return { x: r.left, y: r.top, w: r.width, h: r.height };
    const w = Math.min(220, Wd * 0.42), h = w / 0.48;
    return { x: (Wd - w) / 2, y: (Hd - h) / 2, w, h };
  }
  function r4wPitFrame(now) {
    R4P.raf = 0;
    const box = $('escape'), c = R4P.cv;
    if (!box || box.hidden || !c) return;
    const Wd = c.clientWidth || W(), Hd = c.clientHeight || H(), K = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(Wd * K)), ch = Math.max(1, Math.round(Hd * K));
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const x = c.getContext('2d'); x.setTransform(K, 0, 0, K, 0, 0); x.clearRect(0, 0, Wd, Hd);
    const t = reduce ? 9 : (now - R4P.open) / 1000, f = R4P.fall >= 0 ? (reduce ? 3 : (now - R4P.fall) / 1000) : -1;
    const dr = r4wDoor(box, Wd, Hd);
    if (f < 0 || f < 1.9) r4wPitDraw(x, Wd, Hd, dr, t, f);
    if (f >= 1.2) r4wShaft(x, Wd, Hd, f);
    if (!reduce && f < 8.5) R4P.raf = requestAnimationFrame(r4wPitFrame);
  }
  // 穴のふち（割れた板の段差でぎざぎざ）。u：0〜1 で一周、返すのは中心からの倍率
  function r4wRim(u, t) {
    const k = Math.floor(u * 22), fr = u * 22 - k;
    const step = 0.86 + 0.2 * hsh(k, 61) + (fr < 0.18 ? 0.07 * hsh(k, 62) : 0); // 板一枚ずつ、折れた長さがちがう
    const crumb = 0.04 * Math.sin(u * TAU * 9 + hsh(k, 63) * 6) * hsh(k, 64);
    return step + crumb + 0.05 * ease((t - 4 - hsh(k, 65) * 14) / 2.5); // ときどき、ふちが崩れて広がる
  }
  function r4wPitDraw(x, Wd, Hd, dr, t, f) {
    // 扉の前には穴はない。扉が開いてはじめて、戸口の向こうの床に穴が見える
    const a0 = ease((t - 3.5) / 2.2); if (a0 <= 0) return;
    const cx = dr.x + dr.w / 2, y0 = dr.y + dr.h, grow = 1 + 0.1 * ease((t - 5) / 14);
    const hw = dr.w * 0.4 * grow, hh = dr.w * 0.13 * grow, hy = dr.y + dr.h * 0.8; // 穴の中心：戸口の向こうの床（敷居より奥）
    // 落ちはじめ：穴がこちらへ迫り、画面の真ん中に来る
    const fz = f >= 0 ? ease(f / 1.8) : 0, Z = 1 + 9 * fz * fz;
    x.save();
    x.globalAlpha = a0;
    x.translate(lerp(cx, Wd / 2, fz), lerp(hy, Hd / 2, fz)); x.scale(Z, Z); x.translate(-cx, -hy);
    // 床：扉からもれる冷たい光が、手前の床板をかすかに照らす
    const vpY = dr.y + dr.h * 0.42;
    let g = x.createRadialGradient(cx, y0, 0, cx, y0, dr.w * 2.6);
    g.addColorStop(0, 'rgba(130,138,170,.24)'); g.addColorStop(0.5, 'rgba(80,84,110,.1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(cx - dr.w * 3, y0, dr.w * 6, Hd);
    x.strokeStyle = 'rgba(170,176,205,.16)'; x.lineWidth = 1;
    for (let k = -9; k <= 9; k++) { const bx = cx + k * dr.w * 0.34, s0 = (bx - cx) / (Hd * 1.4 - vpY); x.beginPath(); x.moveTo(cx + s0 * (y0 - vpY), y0); x.lineTo(bx + s0 * (Hd * 1.4 - Hd), Hd * 1.4); x.stroke(); }
    // 板の継ぎ目（一枚ごとに、ずれた位置で）
    for (let k = -9; k < 9; k++) for (let m = 0; m < 3; m++) {
      const yy = y0 + (Hd * 1.4 - y0) * Math.pow((m + 0.35 + 0.5 * hsh(k * 3 + m, 59)) / 3.4, 1.6), dd = (yy - vpY) / (Hd * 1.4 - vpY);
      const xa = cx + (k * dr.w * 0.34) * dd, xb = cx + ((k + 1) * dr.w * 0.34) * dd;
      x.strokeStyle = `rgba(160,164,190,${0.1 + 0.1 * dd})`; x.beginPath(); x.moveTo(xa, yy); x.lineTo(xb, yy); x.stroke();
    }
    // 敷居：かすかに光る一本の線（右の端は折れて、穴の中へ垂れている）
    x.strokeStyle = 'rgba(214,200,176,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(dr.x - dr.w * 0.12, y0 + 1); x.lineTo(dr.x + dr.w * 0.08, y0 + 1); x.lineTo(dr.x + dr.w * 0.22, y0 + dr.w * 0.1); x.moveTo(dr.x + dr.w * 0.8, y0 + dr.w * 0.16); x.lineTo(dr.x + dr.w * 0.94, y0 + 1); x.lineTo(dr.x + dr.w * 1.12, y0 + 1); x.stroke();
    // 落ちる前は、穴は戸口の中だけに見える（扉の枠で切りとる）
    const inDoor = fz < 0.02; if (inDoor) { x.save(); x.beginPath(); x.rect(dr.x + 3, dr.y + 3, dr.w - 6, dr.h - 3); x.clip(); }
    // 穴の形
    const N = 88, pts = [];
    for (let i = 0; i < N; i++) { const u = i / N, an = u * TAU, m = r4wRim(u, t); pts.push([cx + Math.cos(an) * hw * m, hy + Math.sin(an) * hh * m]); }
    const hole = () => { x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); };
    // 穴のまわりの床が沈んで見える影
    x.save(); x.translate(cx, hy); x.scale(1.22, 1.3); x.translate(-cx, -hy); hole(); x.fillStyle = 'rgba(0,0,0,.55)'; x.fill(); x.restore();
    hole(); x.fillStyle = '#000'; x.fill();
    x.save(); hole(); x.clip();
    // 奥の縁の、割れた床の厚み（冷たい光が当たる）
    g = x.createLinearGradient(0, hy - hh, 0, hy - hh * 0.2);
    g.addColorStop(0, 'rgba(120,112,104,.55)'); g.addColorStop(0.35, 'rgba(60,54,50,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(cx - hw * 1.4, hy - hh * 1.3, hw * 2.8, hh * 1.2);
    x.lineWidth = 1;
    for (let k = 0; k < 26; k++) {
      const u = 0.53 + 0.94 * (k / 25), m = r4wRim(u % 1, t), px0 = cx + Math.cos(u * TAU) * hw * m, py0 = hy + Math.sin(u * TAU) * hh * m;
      const g2 = x.createLinearGradient(px0, py0, cx, hy + hh * 1.2);
      g2.addColorStop(0, `rgba(170,165,160,${0.32 + 0.15 * hsh(k, 60)})`); g2.addColorStop(0.55, 'rgba(120,118,120,0)');
      x.strokeStyle = g2; x.beginPath(); x.moveTo(px0, py0); x.lineTo(lerp(px0, cx, 0.75), lerp(py0, hy + hh * 1.2, 0.75)); x.stroke();
    }
    // 底へ向かって続く輪（奥へ奥へと流れていき、どこまでも底が見えない）
    const ph = reduce ? 0.3 : (t * 0.22) % 1;
    for (let k = 0; k < 9; k++) {
      const q = (k + 1 - ph) / 9.5, sc = Math.pow(q, 1.7), al = 0.3 * q * (1 - q) * 4 * (0.6 + 0.4 * hsh(k, 66));
      if (sc <= 0.02) continue;
      x.strokeStyle = `rgba(150,160,195,${al})`; x.lineWidth = 0.8 + q;
      x.setLineDash([4 + 10 * hsh(k, 67), 6 + 12 * hsh(k, 68)]);
      x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, m = 0.95 + 0.06 * Math.sin(u * 31 + k); x.lineTo(cx + Math.cos(u * TAU) * hw * sc * m, hy + hh * 0.18 * (1 - sc) + Math.sin(u * TAU) * hh * sc * m); } x.stroke();
    }
    x.setLineDash([]);
    g = x.createRadialGradient(cx, hy + hh * 0.12, 0, cx, hy + hh * 0.12, hw * 0.55);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(cx - hw, hy - hh * 1.2, hw * 2, hh * 2.6);
    x.restore();
    // ふち：奥ほど光り、折れた板のささくれが穴の中へ突き出る
    for (let i = 0; i < N; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % N], an = (i / N) * TAU, lit = 0.38 + 0.45 * Math.max(0, -Math.sin(an));
      x.strokeStyle = `rgba(205,210,232,${lit})`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
      if (hsh(i, 69) < 0.3) { const ln = dr.w * (0.04 + 0.1 * hsh(i, 70)); x.strokeStyle = `rgba(190,180,165,${lit * 0.8})`; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + (cx - ax) * ln / hw + (hsh(i, 71) - 0.5) * 4, ay + (hy - ay) * ln / hw * 2.2); x.stroke(); }
    }
    // 吸いこまれていく塵：床の上をらせんを描いて近づき、ふちを越えると小さくなって消える
    for (let j = 0; j < 70; j++) {
      const L = 3.5 + 3.5 * hsh(j, 72), u = (((reduce ? 0.6 : t) / L) + hsh(j, 73)) % 1, an0 = hsh(j, 74) * TAU, an = an0 + u * 2.4;
      const rr = (1 - u) * (1.25 + 1.1 * hsh(j, 75)), inside = rr < 0.9;
      const px = cx + Math.cos(an) * hw * rr, py = hy + Math.sin(an) * hh * rr + (inside ? (0.9 - rr) * hh * 0.4 : 0);
      const sz = (0.8 + 1.8 * hsh(j, 76)) * Math.max(1, dr.w / 180) * (inside ? rr / 0.9 : 1), al = 0.75 * ease(u / 0.15) * (inside ? rr / 0.9 : 1);
      x.fillStyle = `rgba(210,212,226,${al})`; x.beginPath(); x.arc(px, py, sz, 0, TAU); x.fill();
    }
    // 紙きれ：床をすべってきて、ふちでめくれ、くるくる回りながら落ちていく
    for (let j = 0; j < 8; j++) {
      const L = 5 + 3 * hsh(j, 80), u = (((reduce ? 2 : t) / L) + hsh(j, 81)) % 1, an = hsh(j, 82) * TAU + u * 1.4;
      const rr = u < 0.6 ? lerp(1.9 + 0.4 * hsh(j, 83), 1.0, u / 0.6) : lerp(1.0, 0.05, (u - 0.6) / 0.4), fall = u > 0.6;
      const px = cx + Math.cos(an) * hw * rr, py = hy + Math.sin(an) * hh * rr, sz = dr.w * 0.07 * (fall ? rr : 1), spin = (reduce ? 1 : t) * (2 + 3 * hsh(j, 84)) + j;
      x.save(); x.translate(px, py); x.rotate(spin * (fall ? 1 : 0.15)); x.scale(fall ? Math.cos(spin * 1.7) : 1, fall ? 1 : 0.45);
      x.globalAlpha = a0 * (fall ? 0.25 + 0.6 * rr : 0.8) * ease(u / 0.1);
      x.fillStyle = '#e2dac6'; x.fillRect(-sz / 2, -sz * 0.65, sz, sz * 1.3);
      x.strokeStyle = 'rgba(60,50,40,.6)'; x.lineWidth = 0.6; for (let l = 0; l < 3; l++) { x.beginPath(); x.moveTo(-sz * 0.35, -sz * 0.35 + l * sz * 0.3); x.lineTo(sz * 0.35, -sz * 0.35 + l * sz * 0.3); x.stroke(); }
      x.restore();
    }
    x.globalAlpha = a0;
    // 崩れて落ちる板のかけら（ふちから折れて、回りながら小さくなる）
    for (let j = 0; j < 4; j++) {
      const L = 4.2 + j * 0.9, u = (((reduce ? 3 : t) - 2) / L + hsh(j, 90)) % 1; if (u < 0 || (reduce && j)) continue;
      const an = hsh(j, 91) * Math.PI + Math.PI * 1.05, ux = Math.cos(an), uy = Math.sin(an), k = ease(u), rr = lerp(1, 0.08, k);
      const px = cx + ux * hw * rr, py = hy + uy * hh * rr + k * hh * 0.3, sz = dr.w * 0.22 * rr;
      x.save(); x.translate(px, py); x.rotate(u * 5 * (j % 2 ? 1 : -1) + an); x.globalAlpha = a0 * (1 - k * 0.8);
      x.fillStyle = '#1a1410'; x.fillRect(-sz / 2, -sz * 0.09, sz, sz * 0.18);
      x.strokeStyle = 'rgba(200,190,170,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-sz / 2, -sz * 0.09); x.lineTo(sz / 2, -sz * 0.09); x.lineTo(sz * 0.42, sz * 0.09); x.stroke();
      x.restore();
    }
    if (inDoor) x.restore();
    x.restore();
  }
  // 落ちていく：見下ろした縦穴の壁が、次々にこちらへ迫って後ろへ流れ去る。いっしょに落ちる紙きれと塵
  function r4wShaft(x, Wd, Hd, f) {
    const a = ease((f - 1.2) / 0.8), cx = Wd / 2, cy = Hd / 2, M = Math.max(Wd, Hd);
    x.save(); x.globalAlpha = a;
    x.fillStyle = '#000'; x.fillRect(0, 0, Wd, Hd);
    const sp = reduce ? 0 : f * (1.1 + 0.25 * f), dim = 1 - 0.75 * ease((f - 4) / 3);
    for (let k = 0; k < 16; k++) {
      const q = ((k + sp) % 16) / 16, r = M * 0.02 * Math.exp(q * 4.4), al = (0.08 + 0.42 * q) * (1 - ease((q - 0.85) / 0.15)) * dim;
      if (r < 2) continue;
      const kk = k + Math.floor((k + sp) / 16) * 16;
      x.strokeStyle = `rgba(170,176,200,${al})`; x.lineWidth = 0.6 + 2.2 * q;
      x.beginPath();
      for (let i = 0; i <= 48; i++) { const u = i / 48, m = 1 + 0.08 * (hsh(Math.floor(u * 12) + kk * 13, 93) - 0.5) + 0.03 * Math.sin(u * 40 + kk); x.lineTo(cx + Math.cos(u * TAU) * r * m * 1.15, cy + Math.sin(u * TAU) * r * m); }
      x.stroke();
      // 壁の板目（縦のすじ）
      x.strokeStyle = `rgba(150,150,170,${al * 0.5})`; x.lineWidth = 0.6 + q;
      for (let i = 0; i < 10; i++) { const an = hsh(i + kk * 10, 94) * TAU, r2 = r * (1.25 + 0.3 * q); x.beginPath(); x.moveTo(cx + Math.cos(an) * r * 1.15, cy + Math.sin(an) * r); x.lineTo(cx + Math.cos(an) * r2 * 1.15, cy + Math.sin(an) * r2); x.stroke(); }
    }
    // 下から上へすれちがう塵（速く落ちているので、外へ向かって流れる線になる）
    for (let j = 0; j < 90; j++) {
      const u = ((reduce ? 0.5 : f * (0.5 + 0.5 * hsh(j, 95))) + hsh(j, 96)) % 1, an = hsh(j, 97) * TAU, r = M * 0.03 * Math.exp(u * 3.6), ln = r * 0.12 * u;
      x.strokeStyle = `rgba(210,212,226,${0.5 * u * dim})`; x.lineWidth = 0.5 + 1.2 * u;
      x.beginPath(); x.moveTo(cx + Math.cos(an) * r * 1.15, cy + Math.sin(an) * r); x.lineTo(cx + Math.cos(an) * (r + ln) * 1.15, cy + Math.sin(an) * (r + ln)); x.stroke();
    }
    // いっしょに落ちていく紙きれ（ほとんど動かず、ゆっくり回る）
    for (let j = 0; j < 5; j++) {
      const ff = reduce ? 2 : f, px = cx + (hsh(j, 98) - 0.5) * Wd * 0.7 + Math.sin(ff * 0.7 + j) * 12, py = cy + (hsh(j, 99) - 0.5) * Hd * 0.6 + Math.cos(ff * 0.5 + j) * 10, sz = 10 + 16 * hsh(j, 100), sp2 = ff * (1 + hsh(j, 101)) + j;
      x.save(); x.translate(px, py); x.rotate(sp2 * 0.6); x.scale(Math.cos(sp2), 1); x.globalAlpha = a * 0.6 * dim;
      x.fillStyle = '#cfc6b0'; x.fillRect(-sz / 2, -sz * 0.65, sz, sz * 1.3); x.restore();
    }
    // 真ん中は、底の見えない黒
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, M * 0.12); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, Wd, Hd);
    x.restore();
  }
  // ---------------- 静寂の棟 ----------------
  const NOTICE_TXT = () => (QUIET_W.has(WORK) ? L('明るさはゆっくり変わります。「動きを止める」でいつでも止められます。', 'Brightness changes slowly. You can press “Pause” at any time.') : L('暗い画面に、強い色の光がゆっくり動きます。まぶしく感じたら「動きを止める」でいつでも止められます。', 'Strong colors of light move slowly on a dark screen. Press “Pause” at any time if it feels too bright.'));
  const NEW_W = new Set(['lamps', 'paint', 'sound', 'town']);
  const QUIET_W = new Set(['snowroom', 'lighthouse', 'garden', 'sleepcity']);
  const QUIET = { birds: [], birdNext: R(20, 40), ship: null, shipNext: R(40, 80), plants: [], flies: [], line: null };
  const SLEEP_LINES = EN ? [
    'Someone washing rice for tomorrow.', 'Someone closing a half-read novel.', 'Someone who cannot sleep, drinking a warm coffee.', 'Someone who did nothing today and ended the day anyway.',
    'Someone ironing a shirt for an interview.', 'Someone listening to the rain they cannot hear from here.', 'Someone folding a child’s small socks.', 'Someone rereading an old message and smiling.',
    'Someone feeding a cat that came back late.', 'Someone writing a letter they may never send.', 'Someone on a night shift, eating a cold rice ball.', 'Someone watering a plant they forgot this morning.',
    'Someone deciding to rest tomorrow.', 'Someone counting the ceiling’s stains again.', 'Someone humming a song from long ago.', 'Someone waiting for the kettle to boil.',
    'Someone practicing a speech in a whisper.', 'Someone who finally cried, and then slept.', 'Someone fixing a broken umbrella.', 'Someone reading the same page for the third time.',
    'Someone turning off the TV and listening to the quiet.', 'Someone stroking a dog’s ear until it sleeps.', 'Someone putting away the last plate.', 'Someone looking at the same window you are.',
    'Someone wrapping a present early.', 'Someone stretching a stiff back.', 'Someone writing tomorrow’s to-do list, then crossing out half.', 'Someone who is just breathing, and that is enough.',
    'Someone peeling a mandarin in the dark.', 'Someone listening to an old radio program.', 'Someone sewing a button back on.', 'Someone who took a long bath and forgot the time.',
    'Someone checking that the baby is breathing.', 'Someone translating a poem, one word at a time.', 'Someone lying awake, planning a trip they may never take.', 'Someone who said sorry today.',
    'Someone drawing in a sketchbook nobody will see.', 'Someone eating ice cream straight from the tub.', 'Someone baking bread for the morning.', 'Someone switching off the light at last.',
  ] : [
    '明日のために、米を研いでいる人。', '読みかけの小説を閉じた人。', '眠れずに、温かい珈琲を飲んでいる人。', '今日は何もせず、一日を終えた人。',
    '面接のために、シャツにアイロンをかけている人。', '雨の音を聞きながら、目を閉じている人。', '子どもの小さな靴下をたたんでいる人。', '古いメッセージを読み返して、少し笑った人。',
    '遅く帰ってきた猫に、ごはんをあげている人。', '出すかどうか分からない手紙を書いている人。', '夜勤の休憩に、冷めたおにぎりを食べている人。', '朝あげ忘れた植木に、水をやっている人。',
    '明日は休もうと決めた人。', '天井のしみを、また数えている人。', '昔の歌を、小さく口ずさんでいる人。', 'やかんのお湯が沸くのを待っている人。',
    '小さな声で、あいさつの練習をしている人。', 'やっと泣けて、そのまま眠った人。', '壊れた傘を直している人。', '同じページを三回読んでいる人。',
    'テレビを消して、静けさを聞いている人。', '犬の耳をなでて、寝かしつけている人。', '最後のお皿をしまった人。', 'あなたと同じ窓を見ている人。',
    '少し早めに、贈り物を包んでいる人。', 'こわばった背中を伸ばしている人。', '明日のやることを書いて、半分を消した人。', 'ただ息をしているだけの人。それで十分な人。',
    '暗い部屋で、みかんをむいている人。', '古いラジオの番組を聞いている人。', 'とれたボタンを付け直している人。', '長風呂をして、時間を忘れた人。',
    '赤ちゃんの寝息を確かめている人。', '詩を一語ずつ訳している人。', '行けるか分からない旅の計画を立てている人。', '今日、ごめんねと言えた人。',
    '誰にも見せないスケッチを描いている人。', 'アイスを容器のまま食べている人。', '朝のパンを焼いている人。', 'やっと明かりを消した人。',
  ];
  // --- quiet: 静寂の棟の4展示に共通の小さな道具 ---
  //   uQ（vec4）：各展示が自由に使う4つの値。stepQuiet の最後に送る。曇りの地図などの小さなテクスチャは uTexO を使う。
  const QV = [0, 0, 0, 0];
  let qLoc;

  const dprK = () => (fx && fx.width ? fx.width / W() : Math.min(window.devicePixelRatio || 1, 2));
  function quietSeed() {
    QV[0] = QV[1] = QV[2] = QV[3] = 0;
    SNOW.stirT = -99; SNOW.stir = 0; SNOW.cheek = 0; SNOW.frost = 0; SNOW.lastTouch = 0; SNOW.windOff = 0; SNOW.wob = [-99, -99]; SNOW.drag = null; if (SNOW.mask) snowMaskReset();
    LH.lampOff = false; LH.lamp = 1; LH.logI = -1; LH.logT = -99; LH.leaveT = -99; if (LH.line) { LH.line.el.remove(); LH.line = null; }
    GD.puffs = []; GD.drops = []; GD.wet = 0; GD.bow = 0; GD.showerT = -1; GD.showerNext = R(70, 110); GD.dusk = 0; GD.duskOn = false;
    SL.shoot = []; SL.shootN = 0; SL.lanterns = [];
  }
  function quietTap(x, y, px, py) {

    return false;
  }
  // ---------------- S-02 雪の保管部屋 ----------------
  // 部屋の寸法は SC_SNOWROOM の scene() と同じ式。
  const SNOW = { target: 0.6, next: 0, clear: 0, book: null, sprites: null, lastLine: -1, open: false, stirT: -99, stir: 0, cheek: 0, frost: 0, lastTouch: 0, windOff: 0, wob: [-99, -99], drag: null, mask: null, mx: null, dirty: false, fadeT: 0 };
  function snowGeom() {
    const a = asp(), port = a < 1, hw = Math.min(0.26, a * 0.5 - 0.1), hh = port ? 0.17 : 0.2, w0x = a > 1 ? Math.min(0.16, a * 0.5 - hw - 0.12) : 0, w0y = port ? 0.08 : 0.1, fr = 0.038; // 雪原に立つ壁の一片の窓
    const sF = clamp(a * 0.62, 0.5, 1), FY = port ? -0.36 : -0.3;
    return { hw, hh, w0x, w0y, sill: w0y - hh - fr, sF, FY, fx: -a * 0.5 + 0.24 * sF };
  }
  // ---- 曇りの地図（白＝曇り、黒＝拭いた所）。ゆっくり白に戻る ----
  function snowMaskReset() { const m = SNOW.mx; m.globalCompositeOperation = 'source-over'; m.fillStyle = '#fff'; m.fillRect(0, 0, SNOW.mask.width, SNOW.mask.height); SNOW.dirty = true; }

  // ---- 編み目の見えるぬいぐるみ。画面の画素の細かさで作るので、くっきり見える ----
  function snowRng(seed) { let k = (seed * 2654435761) >>> 0 || 1; return () => { k = (Math.imul(k, 1664525) + 1013904223) >>> 0; return k / 4294967296; }; }
  const rgbS = (c, b, a) => `rgba(${Math.round(clamp(c[0] * b, 0, 255))},${Math.round(clamp(c[1] * b, 0, 255))},${Math.round(clamp(c[2] * b, 0, 255))},${a == null ? 1 : a})`;
  // 光：左手前の暖炉（暖かい）と、うしろの窓（冷たい縁取り）
  const KEY = (() => { const v = [-0.72, 0.22, 0.65], l = Math.hypot(...v); return v.map((a) => a / l); })();

  // ---- 雪だるまは、顔も帽子もない、なめらかな二つの雪の玉と、細い毛糸のマフラーだけにした ----
  //  左の暖炉から暖かい光、うしろの月から冷たいふちの光。表面には細かな雪の粒。
  function r4eSnowman(H0, scarf, seed) {
    const k = dprK(), r1 = H0 * 0.3, r2 = r1 * 0.66, cw = H0 * 0.95, ch = H0 * 1.06;
    const c = D.createElement('canvas'); c.width = Math.ceil(cw * k); c.height = Math.ceil(ch * k); const x = c.getContext('2d'); x.scale(k, k);
    const cx = cw / 2, by = ch - r1 * 0.97 - 2, hy = by - r1 * 0.9 - r2 * 0.78, rnd = snowRng(seed);
    const ball = (bx, byy, r, sq) => {
      x.save(); x.translate(bx, byy); x.scale(1, sq);
      // 下地：影の側は青く、光の側は少し暖かい白
      let g = x.createRadialGradient(-r * 0.42, -r * 0.38, r * 0.05, -r * 0.1, -r * 0.05, r * 1.15);
      g.addColorStop(0, 'rgb(236,214,192)'); g.addColorStop(0.4, 'rgb(186,182,196)'); g.addColorStop(0.78, 'rgb(110,116,150)'); g.addColorStop(1, 'rgb(64,70,104)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
      x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip();
      // 雪の照り返し（下からのやわらかい光）
      g = x.createLinearGradient(0, r, 0, r * 0.2); g.addColorStop(0, 'rgba(170,180,220,.35)'); g.addColorStop(1, 'rgba(170,180,220,0)'); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r);
      // 月のふちの光（右うしろ）
      g = x.createRadialGradient(r * 1.25, -r * 0.35, r * 0.55, r * 1.25, -r * 0.35, r * 1.05); g.addColorStop(0, 'rgba(255,240,215,0)'); g.addColorStop(0.78, 'rgba(255,240,215,.42)'); g.addColorStop(1, 'rgba(255,240,215,0)');
      x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r);
      // 細かな雪の粒（ざらりとした質感）
      for (let i = 0; i < r * r * 0.5; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, px = Math.cos(a) * d, py = Math.sin(a) * d, lit = 0.5 - (px + py) / (4 * r);
        x.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${(0.1 + 0.2 * lit).toFixed(3)})` : `rgba(70,80,120,${(0.05 + 0.08 * (1 - lit)).toFixed(3)})`; x.fillRect(px, py, 0.7 + rnd() * 0.8, 0.7 + rnd() * 0.8); }
      // ところどころ光る結晶
      for (let i = 0; i < r * 0.5; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.9, px = Math.cos(a) * d, py = Math.sin(a) * d; if (px + py > r * 0.2) continue; x.fillStyle = 'rgba(255,252,245,.8)'; x.fillRect(px, py, 0.9, 0.9); }
      x.restore(); x.restore();
    };
    // 体と、頭の下に落ちる影
    ball(cx, by, r1, 0.97);
    const sh = x.createRadialGradient(cx, by - r1 * 0.88, 0, cx, by - r1 * 0.88, r2 * 1.05); sh.addColorStop(0, 'rgba(40,46,80,.45)'); sh.addColorStop(1, 'rgba(40,46,80,0)');
    x.fillStyle = sh; x.beginPath(); x.ellipse(cx, by - r1 * 0.86, r2 * 1.05, r2 * 0.4, 0, 0, TAU); x.fill();
    ball(cx, hy, r2, 1);
    // マフラー：細い毛糸の帯（細かな畝が見える）と、片側に垂れた端
    const ny = hy + r2 * 0.86, bw = r2 * 0.92, bh = r2 * 0.2, col = scarf;
    const band = (yy, rx, ry, th) => { x.beginPath(); x.ellipse(cx, yy, rx, ry, 0, 0, Math.PI); x.ellipse(cx, yy - th, rx, ry, 0, Math.PI, 0, true); x.closePath(); };
    let g = x.createLinearGradient(cx - bw, 0, cx + bw, 0); g.addColorStop(0, rgbS(col, 1.25)); g.addColorStop(0.35, rgbS(col, 1.05)); g.addColorStop(0.85, rgbS(col, 0.55)); g.addColorStop(1, rgbS(col, 0.75));
    band(ny, bw, bh * 0.9, bh); x.fillStyle = g; x.fill();
    x.save(); band(ny, bw, bh * 0.9, bh); x.clip(); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 0.6;
    for (let i = -12; i <= 12; i++) { const xx = cx + (i / 12) * bw; x.beginPath(); x.moveTo(xx, ny - bh * 1.3); x.lineTo(xx + bw * 0.02, ny + bh); x.stroke(); }
    x.restore();
    // 垂れた端（左前へ、少しゆれて）
    const tx = cx - bw * 0.38, tw = r2 * 0.26, tl = r1 * 0.72;
    g = x.createLinearGradient(tx - tw, 0, tx + tw, 0); g.addColorStop(0, rgbS(col, 1.2)); g.addColorStop(1, rgbS(col, 0.6));
    x.fillStyle = g; x.beginPath(); x.moveTo(tx - tw * 0.5, ny - bh * 0.2); x.quadraticCurveTo(tx - tw * 0.9, ny + tl * 0.5, tx - tw * 0.55, ny + tl); x.lineTo(tx + tw * 0.5, ny + tl * 0.96); x.quadraticCurveTo(tx + tw * 0.35, ny + tl * 0.45, tx + tw * 0.55, ny - bh * 0.1); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 0.6; for (let i = 1; i < 5; i++) { const u = i / 5; x.beginPath(); x.moveTo(lerp(tx - tw * 0.5, tx + tw * 0.55, u), ny); x.lineTo(lerp(tx - tw * 0.55, tx + tw * 0.5, u), ny + tl * 0.95); x.stroke(); }
    x.strokeStyle = rgbS(col, 0.9); x.lineWidth = 0.8; for (let i = 0; i < 6; i++) { const u = i / 5, fx0 = lerp(tx - tw * 0.55, tx + tw * 0.5, u); x.beginPath(); x.moveTo(fx0, ny + tl * 0.97); x.lineTo(fx0 + (rnd() - 0.5) * 1.5, ny + tl + r1 * 0.06); x.stroke(); }
    return { img: c, k, w: cw, h: ch, base: by + r1 * 0.97, cheeks: [[-r2 * 0.6, hy - (by + r1 * 0.97)], [-r1 * 0.62, by - r1 * 0.2 - (by + r1 * 0.97)]], r2 };
  }

  // 雪片の位置は時間から決める（止めた絵でも同じ形）。z：奥行き（0 奥〜1 手前）
  const R4E_FL = (() => { const r = snowRng(7), a = []; for (let i = 0; i < 110; i++) a.push({ x: r(), y: r(), z: Math.pow(r(), 1.6), v: Math.floor(r() * 6), ph: r() * TAU, sw: 0.4 + r() * 0.9, rs: (r() - 0.5) * 0.5, sp: 0.75 + r() * 0.5 }); return a; })();

  function makeBook(Wb) {
    const k = dprK(), cw = Math.ceil(Wb * 1.1), ch = Math.ceil(Wb * 0.42);
    const c = D.createElement('canvas'); c.width = Math.ceil(cw * k); c.height = Math.ceil(ch * k); const x = c.getContext('2d'); x.scale(k, k);
    const cx = cw / 2, base = ch * 0.86, th = Wb * 0.11;
    x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(cx + Wb * 0.04, base + Wb * 0.035, Wb * 0.55, Wb * 0.04, 0, 0, TAU); x.fill();
    x.fillStyle = '#4a2416'; x.beginPath(); x.moveTo(cx - Wb * 0.5, base); x.lineTo(cx + Wb * 0.5, base); x.lineTo(cx + Wb * 0.48, base + Wb * 0.03); x.lineTo(cx - Wb * 0.48, base + Wb * 0.03); x.fill();
    const pageStack = (x0, x1, h) => { const g = x.createLinearGradient(0, base - h, 0, base); g.addColorStop(0, '#ecdfc2'); g.addColorStop(1, '#a8946c'); x.fillStyle = g; x.fillRect(Math.min(x0, x1), base - h, Math.abs(x1 - x0), h); x.strokeStyle = 'rgba(90,70,40,.3)'; x.lineWidth = 0.4; for (let yy = base - h + 1.2; yy < base; yy += 1.3) { x.beginPath(); x.moveTo(Math.min(x0, x1), yy); x.lineTo(Math.max(x0, x1), yy); x.stroke(); } };
    pageStack(cx - Wb * 0.48, cx, th * 0.45); pageStack(cx, cx + Wb * 0.48, th);
    const curve = (sg, h) => { const g = x.createLinearGradient(cx, 0, cx + sg * Wb * 0.48, 0); g.addColorStop(0, '#a8946c'); g.addColorStop(0.2, '#efe4ca'); g.addColorStop(0.85, '#e6d8b8'); g.addColorStop(1, '#cdbb94'); x.fillStyle = g; x.beginPath(); x.moveTo(cx, base - h * 0.2); x.bezierCurveTo(cx + sg * Wb * 0.1, base - h - Wb * 0.06, cx + sg * Wb * 0.3, base - h - Wb * 0.05, cx + sg * Wb * 0.48, base - h); x.lineTo(cx + sg * Wb * 0.48, base - h + 2); x.bezierCurveTo(cx + sg * Wb * 0.3, base - h - Wb * 0.03, cx + sg * Wb * 0.1, base - h - Wb * 0.03, cx, base - h * 0.1); x.fill(); x.strokeStyle = 'rgba(70,50,30,.22)'; x.lineWidth = 0.5; for (let i = 0; i < 7; i++) { x.beginPath(); const yy = base - h - Wb * 0.02 + i * 1.4; x.moveTo(cx + sg * Wb * 0.12, yy - Wb * 0.025); x.lineTo(cx + sg * Wb * 0.42, yy); x.stroke(); } };
    curve(-1, th * 0.45); curve(1, th);
    x.strokeStyle = '#7a1e1e'; x.lineWidth = Math.max(1.2, Wb * 0.012); x.beginPath(); x.moveTo(cx + 1, base - th * 0.5); x.quadraticCurveTo(cx + Wb * 0.02, base + Wb * 0.04, cx - Wb * 0.04, base + Wb * 0.08); x.stroke();
    return { img: c, k, w: cw, h: ch };
  }
  function snowSprites() {
    const k = dprK(), key = Math.round(H()) + 'x' + Math.round(W()) + 'k' + k.toFixed(2);
    if (SNOW.sprites && SNOW.sprites.key === key) return SNOW.sprites;
    const g = snowGeom(), hh = H(), Hb = hh * 0.2;
    const Hs = Math.min(hh * g.hh * 0.95, hh * g.hw * 0.85); // 窓の高さに合わせた大きさ
    SNOW.sprites = { key, big: r4eSnowman(Hs, [138, 36, 42], 11), small: r4eSnowman(Hs * 0.7, [54, 84, 96], 23), book: makeBook(Math.min(W() * 0.16, hh * 0.2)), g };
    return SNOW.sprites;
  }
  function bookRect() {
    const sp = snowSprites(), g = sp.g, [bx, by] = toPx(g.w0x + g.hw * 0.52, g.sill);
    return { x: bx - sp.book.w / 2, y: by - sp.book.h * 0.9, w: sp.book.w, h: sp.book.h };
  }

  function openBook() {
    const box = $('book'); if (!box || SNOW.open) return;
    const lines = Array.isArray(window.SNOW_BOOK) ? window.SNOW_BOOK.filter((v) => v && typeof v.ja === 'string' && typeof v.en === 'string') : [];
    let i = lines.length ? Math.floor(R(0, lines.length)) : -1; if (lines.length > 1 && i === SNOW.lastLine) i = (i + 1) % lines.length; SNOW.lastLine = i;
    const txt = i >= 0 ? (EN ? lines[i].en : lines[i].ja) : (EN ? 'The pages are blank tonight.' : '今夜は、白いページのままです。');
    const r = bookRect();
    box.style.setProperty('--bx', `${r.x + r.w / 2 - W() / 2}px`); box.style.setProperty('--by', `${r.y + r.h / 2 - H() / 2}px`);
    const t = $('bookText'); t.textContent = '';
    txt.split('\n').forEach((ln, k) => { if (k) t.appendChild(D.createElement('br')); t.appendChild(D.createTextNode(ln)); });
    box.hidden = false; box.classList.remove('closing'); SNOW.open = true; B.classList.add('book-open');
    requestAnimationFrame(() => box.classList.add('on'));
    setTimeout(() => { const c = $('bookClose'); if (c) c.focus(); }, 600);
  }
  function closeBook() {
    const box = $('book'); if (!box || !SNOW.open) return;
    box.classList.remove('on'); box.classList.add('closing');
    setTimeout(() => { box.hidden = true; box.classList.remove('closing'); SNOW.open = false; B.classList.remove('book-open'); const b = $('bookBtn'); if (b) b.focus(); }, 900);
  }
  if ($('bookBtn')) { $('bookBtn').addEventListener('click', openBook); $('bookClose').addEventListener('click', closeBook); D.addEventListener('keydown', (e) => { if (e.key === 'Escape' && SNOW.open) closeBook(); }); }
  // --- garden: 名前のない庭。植物は一本ずつ絵にして持っておき、伸びるときは下から起き上がるように描く ---
  const GD = { puffs: [], showerT: -1, showerNext: 90, dusk: 0, duskOn: false, drops: [], wet: 0, bow: 0, lastSay: -99 };

  // --- R4d garden: 花は、内側から光る（花びらは薄く透けて、芯から燐光がにじむ。光はゆっくり脈打つ。点滅はしない）---
  const R4D_GHUE = [188, 168, 282, 312, 46, 212, 148, 330, 258, 24]; // 燐光の色（青緑・翡翠・菫・桃・琥珀…）

  // ---------------- S-03 灯台：流した灯が星座に／灯台守の部屋 ----------------
  // --- lighthouse: 岬の寸法と部屋の寸法は SC_LIGHT の lhX / landTop / room と同じ式 ---
  const LH = { stars: [], ans: 0, ansT: -99, room: false, roomT: -99, leaveT: -99, lampOff: false, lamp: 1, logI: -1, logT: -99, line: null, motes: [] };
  const LH_LOG = EN ? [
    'Nov 3. Calm sea. A bright moon; two ships passed in the light.',
    'Wind from the west. At dusk a gull rested on the rail for a while.',
    'Topped up the oil and wiped the glass. A good night for stars.',
    'A ship far out flashed its light back at me, once.',
    'No one came today. I lit the lamp all the same.',
    'Fog. In fog the beam turns slowly, as if it were walking.',
    'Made tea. The steam clouded a corner of the window.',
    'I counted the waves until I grew sleepy.',
    'One shooting star. I will not write down the wish.',
    'Four hours to dawn. The light is turning well tonight.',
  ] : [
    '十一月三日。凪。月が明るく、光の中を船が二隻とおった。',
    '風は西から。夕方、カモメが一羽、手すりでしばらく休んでいった。',
    '灯油を足して、ガラスを拭いた。星のよく見える夜。',
    '沖の船が一度だけ、光を返してくれた。',
    '今日は誰も来なかった。それでも、灯はともす。',
    '霧。霧の中で、光はゆっくり歩くように回る。',
    '紅茶をいれた。湯気で窓のすみが少しくもった。',
    '波の音を数えていたら、眠くなった。',
    '流れ星をひとつ見た。願いごとは、書かないでおく。',
    '夜明けまで、あと四時間。今夜も灯はよく回っている。',
  ];

  function enterRoom() { LH.room = true; LH.roomT = T; B.classList.add('in-room'); const b = $('roomBack'); if (b) { b.hidden = false; setTimeout(() => b.focus(), 300); } const sr = $('lineSr'); if (sr) sr.textContent = EN ? 'You are inside the lighthouse keeper’s room. A lamp sways slowly, a cup steams on the desk, and the night sea shows through the arched window.' : '灯台守の部屋に入りました。ランプがゆっくり揺れ、机の上でカップが湯気を立てています。アーチの窓の向こうに、夜の海が見えます。'; }
  function leaveRoom() { if (LH.room) LH.leaveT = T; LH.room = false; B.classList.remove('in-room'); if (LH.line) { LH.line.el.remove(); LH.line = null; } const b = $('roomBack'); if (b) b.hidden = true; }
  if ($('roomBack')) $('roomBack').addEventListener('click', leaveRoom);
  if ($('roomBtn')) $('roomBtn').addEventListener('click', enterRoom);

  // ---------------- S-05 眠る街：おやすみの灯消し／屋根の猫 ----------------
  const SL = { off: [], all: 0, allT: -1, last: null, cat: { x: -0.2, dir: 1, sleep: -1, next: 0 } };

  // --- sleep: 空に触れると流れ星。三つ流れると、町のあちこちから灯籠がのぼる ---
  const SL_SKY_LINES = EN ? ['A slow shooting star slid across the sky.', 'A star drifted down behind the hills.', 'Another star fell, quietly.'] : ['ゆっくりと、流れ星がひとつ。', '星がひとつ、山の向こうへ流れていきました。', 'またひとつ、静かに星が流れました。'];

  // =====================================================================
  // 描く
  // =====================================================================
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, HEAVY ? 1.5 : 2);
    const base = quality === 'eco' ? Math.min(0.42, scale) : quality === 'high' ? 1 : scale;
    const w = Math.max(1, Math.round(W() * dpr * base)), h = Math.max(1, Math.round(H() * dpr * base));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (fx) { const d2 = POST.on ? w / W() : Math.min(dpr, 2), fw = POST.on ? w : Math.round(W() * d2), fh = POST.on ? h : Math.round(H() * d2); if (fx.width !== fw || fx.height !== fh) { fx.width = fw; fx.height = fh; } fxx.setTransform(d2, 0, 0, d2, 0, 0); }
  }
  function render() {
    resize();

    POST.begin();
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.uR, cv.width, cv.height);
    gl.uniform1f(U.uPost, POST.on ? 1 : 0);
    gl.uniform1f(U.uT, T);
    gl.uniform1f(U.uB, 0.5 + 0.5 * Math.sin((T * Math.PI * 2) / 10));
    gl.uniform1f(U.uM, ((WN.mood)));
    gl.uniform1f(U.uX, uX);
    gl.uniform1f(U.uY, uY);
    PBUF.fill(0);
    pts.slice(-24).forEach((q, i) => { PBUF[i * 4] = q.x + (q.side || 0); PBUF[i * 4 + 1] = q.y; PBUF[i * 4 + 2] = q.t0; PBUF[i * 4 + 3] = q.w; });
    gl.uniform4fv(U.uP, PBUF);
    gl.uniform1i(U.uN, Math.min(pts.length, 24));
    r3Uniforms(); // ともしびの庭・呼吸する絵画・音の水面の仕掛け（uQ）
    if (tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.uTexO, 0); gl.uniform1f(U.uTexOn, 1); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (fxx) {
      fxx.clearRect(0, 0, W(), H());
      drawForest(fxx);
    }
    if (fxx && WORK === 'town') r3DrawTown(fxx); // 近づいてくる人影（町）
    POST.end();
    placeBoats();
  }
  function placeBoats() {
    return;
    const w = W(), h = H();
    for (const q of pts) {
      if (!q.el) continue;
      const bd = r4eBand(), d = Math.max(bd.hz - q.y, 0), u = d / bd.dep, s = Math.max(0.15, Math.min(1, u * lerp(1.0, 0.72, bd.k) * 1.02)) * (q.caught ? 1 - q.caught * 0.9 : 1);
      const px = w / 2 + q.x * h, py = h / 2 - q.y * h - 16 * s;
      q.el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%) scale(${s.toFixed(3)})`;
      q.el.style.opacity = String(Math.min(1, (T - q.t0) / 3) * Math.min(1, u * 2.2) * (q.caught ? 1 - q.caught : 1));
    }
  }
  function update(dt) {
    if (R3_W.has(WORK) && WORK !== 'forest') r3Step(dt); // ともしびの庭・呼吸する絵画・音の水面の仕掛け
    stepForest(dt);
    r3Update(dt); // 星座・海・町の新しいしかけ
  }
  function frame(now) {
    if (lost) return;
    const gap = last ? (now - last) / 1000 : 0.016; // 実際にかかった時間（重さの判定に使う）
    const dt0 = Math.min(gap, 0.05);
    last = now;
    if (!paused && !D.hidden) {
      const dt = dt0 * speed;
      T += dt;
      update(dt);
      render();
      if (quality !== 'high') { // 「軽い」は約30コマで動くので、遅いと見なす境目も変える
        const E = quality === 'eco';
        // 1コマに0.12秒以上かかったら、待たずにすぐ粗くする（重い端末で固まったように見えないように）。タブを戻した直後の長い間は数えない
        if (HEAVY && gap > 0.12 && gap < 3) { scale = Math.max(0.3, scale * 0.7); slow = fast = 0; }
        else if (gap > (E ? 0.052 : 0.03)) slow++; else if (gap < (E ? 0.036 : 0.018)) fast++;
        if (slow > (HEAVY ? 20 : 40)) { scale = Math.max(HEAVY ? 0.3 : 0.4, scale * 0.85); slow = fast = 0; }
        else if (fast > 240) { scale = Math.min(1, scale * 1.08); slow = fast = 0; }
      }
    } else {}
    requestAnimationFrame(frame);
  }

  // =====================================================================
  // 操作
  // =====================================================================
  let lastTap = -10;
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const [x, y] = toP(px, py);
    act(x, y, px, py, T - lastTap > 4);
    lastTap = T;
    if (paused) render();
  });
  function act(x, y, px, py, fresh) {
    if (r3Act(x, y, px, py)) return; // 4つの展示の新しい仕掛け（触れた所が仕掛けなら、ここで受けとめる）
    if (QUIET_W.has(WORK) && quietTap(x, y, px, py)) return; // --- quiet: 静寂の棟の触れ方は quietTap で
    { if (!FO.snake) addFlower(px, py); }
  }
  const addBtn = $('add');
  if (addBtn) addBtn.addEventListener('click', () => {
    const a = Math.min(asp(), 1.7);
    { if (!FO.snake) addFlower(R(0, W()), R(H() * 0.1, H() * 0.95)); }
    lastTap = T;
    if (paused) render();
  });
  const word = $('word'), send = $('send');
  const sendWord = () => {
    if (SEA.ending) return;
    const v = (word.value || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!v) return;
    addBoat(v, true);
    word.value = '';
    if (paused) render();
  };
  if (word && send) {
    send.addEventListener('click', sendWord);
    word.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); sendWord(); } });
  }
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); last = 0; };
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  $('restart').addEventListener('click', () => { if (SEA.ending) return; seed(); if (paused) { T = 40; warm(); render(); } });
  const textBtn = $('textBtn'), textSec = $('text');
  textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  $('quality').addEventListener('change', (e) => { quality = e.target.value; if (paused) render(); });
  $('immerse').addEventListener('click', () => B.classList.add('immersive'));
  $('restore').addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });
  window.addEventListener('resize', () => paused && render());

  // =====================================================================
  // はじまり
  // =====================================================================
  function seed() {
    r3Seed(); // 4つの展示の新しい仕掛けを最初に戻す
    if (QUIET_W.has(WORK)) quietSeed(); // --- quiet
    pts.forEach((q) => q.el && q.el.remove());
    pts = []; T = 0; uX = 0; uY = -9;
    { FL.length = 0; FO.snake = null; FO.start = 0; FO.next = 1; FO.drop = null; FO.dropNext = R(12, 22); FO.r4dDark = -99; FO.loop = 1; FO.per = null; FO.shoe = null; FO.pet.length = 0; FO.far = null; FO.farNext = R(8, 14); FO.shake = -9; }
    r3SeedC1(); //
  }
  // 止めた絵から始めるときに、いくらか進めた状態にする
  function warm() { const t1 = T; T = 0; while (T < t1) { T += 0.1; update(0.1); } }
  seed();
  const gate = $('gate');
  if (gate && B.dataset.wing === 'poison') {
    // 毒の棟：入る前に、毎回たずねる（保存しないので、毎回）
    B.classList.add('gated'); gate.hidden = false; paused = true;
    $('gateEnter').addEventListener('click', () => {
      gate.hidden = true; B.classList.remove('gated');
      if (!reduce) showNotice(NOTICE_TXT(), 9000);
      if (reduce) { T = 40; warm(); setPaused(true); render(); } else { setPaused(false); }
      pauseBtn.focus();
    });

    render();
    requestAnimationFrame(frame);
    $('gateEnter').focus();
    return;
  }
  if (reduce) {
    T = 40; warm();
    setPaused(true);
    render();
    showNotice(L('動きを減らす設定に合わせて、止めた状態で表示しています。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. Press “Resume” to start.'), 12000);
  } else {
    setPaused(false);
    const extra = (((L('花が増えると、画面の色がゆっくり濁ります。', 'As flowers spread, the colors slowly turn murky.'))));
    showNotice(NOTICE_TXT() + (extra ? ' ' + extra : ''), 11000);
  }

  requestAnimationFrame(frame);
})();
