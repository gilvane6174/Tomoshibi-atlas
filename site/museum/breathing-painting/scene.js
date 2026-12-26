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
  c+=vec3(.55,1.,.35)*(.55*exp(-ds*3.)+.25*exp(-ds*9.))*(.85+.15*uB);
  c+=vec3(.9,.2,.7)*.16*exp(-length(p-vec2(-.6,.4))*2.2);
  // 光の筋：光源から放射状、木漏れの切れ目でまだら
  vec2 dv=p-S; float ang=atan(dv.y,dv.x); float rr=length(dv);
  float rays=smoothstep(.45,.85,fbm(vec2(ang*7.,t*.03)))*smoothstep(.0,.15,rr)*exp(-rr*1.4);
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
  c+=vec3(.55,1.,.35)*rays*.22*(.4+.6*occl);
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
// （G）：uQ2＝(背伸び, 絵の中の朝日, 手のずり落ち, 絵が倒れる)、uQ3＝絵の中の人の位置(x, y, 高さ, 濃さ)、uQ4＝(絵の空が青くなる, 吸うと絵が近づく, 止めるとふるえる, 0)
uniform vec4 uQ2,uQ3,uQ4;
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
// （B7）：手形を作り直した。手のひら・指（先が細くなる）・親指をなめらかにつなぎ、指先の指紋、手のひらのしわ、
//   まわりへにじむ淡い光をつける（均一な線では描かない）。uQ.y：手の強さ、uQ2.z：下へずり落ちる量
float tcap(vec2 p,vec2 a,vec2 b,float ra,float rb){ vec2 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(ra,rb,h); }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
vec4 fingerG(int k){ // 指のつけ根(xy)と、向き・長さ
  if(k==0) return vec4(-.25,.27,-.17,.55);
  if(k==1) return vec4(-.08,.31,-.05,.65);
  if(k==2) return vec4(.09,.29,.07,.6);
  return vec4(.24,.22,.21,.45);
}
float handD(vec2 v,float sd){
  v.x*=sd;
  vec2 pv=v-vec2(.0,-.06); pv.x*=1.+.22*clamp(-pv.y*1.8,0.,1.);
  float d=length(pv*vec2(1.,.84))-.39;
  for(int k=0;k<4;k++){ vec4 g=fingerG(k); vec2 dir=vec2(sin(g.z),cos(g.z));
    float r0=k==3?.072:.088, r1=k==3?.052:.062;
    d=smin(d,tcap(v,g.xy,g.xy+dir*g.w,r0,r1),.05); }
  d=smin(d,min(tcap(v,vec2(.27,-.1),vec2(.5,.07),.12,.095),tcap(v,vec2(.5,.07),vec2(.66,.3),.095,.072)),.06);
  return d;
}
// 指紋（x）・しわ（y）
vec2 handT(vec2 v,float sd){
  v.x*=sd;
  float rg=0.;
  for(int k=0;k<5;k++){
    vec2 tip; float rr;
    if(k<4){ vec4 g=fingerG(k); tip=g.xy+vec2(sin(g.z),cos(g.z))*(g.w-.07); rr=.1; } else { tip=vec2(.63,.25); rr=.1; }
    vec2 w=v-tip; float r=length(w*vec2(1.3,1.)); float m=smoothstep(rr,rr*.35,r);
    float ph=r*150.+2.2*vn(w*24.+float(k)*3.)+atan(w.y,w.x)*.35;
    rg=max(rg,m*smoothstep(.25,.85,.5+.5*sin(ph)));
  }
  float cr=0.;
  float x=v.x;
  float hl=abs(v.y-(.2-.55*(x+.02)*(x+.02)+.05*x+.012*sin(x*40.))); cr=max(cr,smoothstep(.024,.006,hl)*smoothstep(.36,.2,abs(x+.03)));
  float hd=abs(v.y-(.03-.2*x-.25*x*x+.01*sin(x*31.))); cr=max(cr,smoothstep(.022,.005,hd)*step(-.33,x)*step(x,.2)*.85);
  float lf=abs(length((v-vec2(.33,-.12))*vec2(1.,.78))-.3+.012*sin(v.y*35.)); cr=max(cr,smoothstep(.024,.006,lf)*step(x,.16)*step(v.y,.16)*step(-.44,v.y)*.9);
  for(int k=0;k<4;k++){ vec4 g=fingerG(k); vec2 dir=vec2(sin(g.z),cos(g.z)), nr=vec2(dir.y,-dir.x); vec2 w=v-g.xy; float a=dot(w,dir), b=dot(w,nr);
    for(int j=1;j<3;j++){ float ja=g.w*(float(j)*.36); cr=max(cr,smoothstep(.016,.003,abs(a-ja+.006*sin(b*70.)))*smoothstep(.085,.05,abs(b))*.75); } }
  return vec2(rg,cr);
}
void handXF(vec2 q,out vec2 v1,out vec2 v2,out float s1,out float s2){
  float sl=uQ.w*.045+uQ2.z, kx=FW/.42, ks=mix(.72,1.,kx);
  s1=.098*ks; s2=.102*ks;
  v1=(q-vec2(-.02*kx,.08-sl))/s1; v2=(q-vec2(.15*kx,.1-sl*1.3))/s2;
}
float handsH(vec2 q){
  if(uQ.y<.001) return 0.;
  vec2 v1,v2; float s1,s2; handXF(q,v1,v2,s1,s2);
  float kx=FW/.42, ks=mix(.72,1.,kx), sl=uQ.w*.045+uQ2.z;
  float d1=handD(v1,-1.), d2=handD(v2,1.);
  float b1=smoothstep(.12,-.26,d1), b2=smoothstep(.12,-.26,d2);
  float tr=0.; if(uQ2.z>.002){ float r=.04*ks; float t1=capD(q,vec2(-.02*kx,.08),vec2(-.02*kx,.08-sl),r), t2=capD(q,vec2(.15*kx,.1),vec2(.15*kx,.1-sl*1.3),r);
    tr=smoothstep(.012,-.02,min(t1,t2))*(.55+.45*vn(vec2(q.x*260.,q.y*7.)))*smoothstep(0.,.1,uQ2.z); }
  return uQ.y*(b1*b1*(3.-2.*b1)+b2*b2*(3.-2.*b2)+tr);
}
// 色の側：指紋・しわ（x,y）と、まわりへにじむ光（z）、ふちのやわらかな沈み（w）
vec4 handsC(vec2 q){
  if(uQ.y<.001) return vec4(0.);
  vec2 v1,v2; float s1,s2; handXF(q,v1,v2,s1,s2);
  float d1=handD(v1,-1.), d2=handD(v2,1.);
  vec2 a=handT(v1,-1.)*smoothstep(.02,-.08,d1), b=handT(v2,1.)*smoothstep(.02,-.08,d2);
  float dm=min(d1,d2), nz=vn(q*vec2(140.,90.));
  float halo=exp(-max(dm,0.)*4.)*smoothstep(-.1,.04,dm);
  float ao=smoothstep(.16,.0,abs(dm-.02))*(.5+.5*nz); // ふちの外側の、やわらかな沈み（線ではなく、にじんだ影）
  return vec4(max(a,b),halo,ao)*uQ.y;
}
vec3 land(vec2 q,float t){
  vec3 c=mix(vec3(.86,.66,.42),vec3(.3,.4,.55),smoothstep(-.06,.36,q.y));
  c=mix(c,vec3(1.,.86,.6),exp(-length((q-vec2(.16,.13))*vec2(1.,1.4))*7.)*.8);
  float cl=fbm(vec2(q.x*5.+t*.003,q.y*9.))*smoothstep(.04,.18,q.y);
  c=mix(c,mix(vec3(.55,.42,.42),vec3(1.,.84,.66),exp(-length(q-vec2(.16,.13))*4.)),cl*.55);
  if(uQ4.x>0.){ vec3 bl=mix(vec3(.78,.86,.95),vec3(.28,.5,.86),smoothstep(-.02,.3,q.y)); float cw=smoothstep(.45,.75,fbm(vec2(q.x*4.+t*.01,q.y*10.)));
    bl=mix(bl,vec3(.97,.97,.95),cw*.75*smoothstep(.05,.2,q.y)); c=mix(c,bl,uQ4.x); }
  if(uQ2.y>0.){ float sk=uQ2.y; vec2 sp=vec2(.16,mix(-.01,.16,sk)); float sd=length((q-sp)*vec2(1.,1.1));
    c=mix(c,c*vec3(1.2,1.1,.95)+vec3(.22,.16,.07),sk*.7);
    c+=vec3(1.,.82,.5)*exp(-sd*7.)*sk*.9+vec3(1.,.97,.86)*smoothstep(.034,.026,sd)*sk*1.6; }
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
  { float pr=uQ.x; float fa=smoothstep(.0,.05,pr)*smoothstep(1.,.96,pr); float hh=mix(.032,.62,pr*pr); vec2 ft=vec2(mix(.07,-.015,pr),mix(.018,-.42,pow(pr,1.6)));
    if(uQ3.w>.001){ fa=uQ3.w; hh=uQ3.z; ft=uQ3.xy; }
    if(fa>.001){
      vec2 u=(q-ft)*vec2(FW/.42,FH/.3)/hh; u.x+=.006*sin(u.y*30.+t*.3);
      // 背伸び：腰から上が、ありえないほどうしろへ反り、引きのばされる（すぐにもとへ戻る）
      if(uQ2.x>.001){ float bk=uQ2.x, kk=smoothstep(.1,.9,u.y); vec2 v=u-vec2(0.,.13); float an=bk*.62*kk, cs=cos(an), sn=sin(an);
        v=vec2(v.x*cs-v.y*sn,v.x*sn+v.y*cs); v.y/=1.+.7*bk*kk; v.x/=1.-.25*bk*kk; u=vec2(0.,.13)+v; }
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
  h+=handsH(q)*.42;
  return h;
}
vec3 scene(vec2 p){
  float t=uT, asp=uR.x/uR.y;
  FW=min(.42,asp*.5-.08); FH=.3;
  p/=1.+uQ4.y; // 吸うと、絵がこちらへ少し近づく
  vec2 q=p-vec2(0.,.02);
  if(uQ4.z>0.) q+=vec2(sin(t*41.),cos(t*37.))*.0016*uQ4.z; // 息を止めている間、かすかにふるえる
  float ff=uQ2.w, ck=max(cos(ff*1.5708),.025), yb=-FH-.065;
  if(ff>0.){ float hy=clamp((q.y-yb)/(2.*(FH+.065)),0.,1.); q.y=yb+(q.y-yb)/ck; q.x/=1.-.22*ff*hy; }
  vec2 aq=abs(q);
  // 壁：古い漆喰と、ダマスク柄のかすかな浮き出し
  vec2 lp=vec2(0.,.42);
  float spot=exp(-pow(length((p-vec2(0.,.12))*vec2(.62,.9)),2.)*3.)+.15*exp(-length(p-lp)*3.); spot*=.86+.26*uB; // 絵画灯も、息にあわせて明るくなる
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
    { float hb=clamp(handsH(q),0.,1.);
      vec4 ht=handsC(q); // 指紋としわは、押しつけた絵具の盛り上がりの細かな凹凸。まわりには淡い光がにじむ
      pc=mix(pc,pc*.45+vec3(.56,.47,.38),hb*.72); // 内側から押された所は、光が透けたような淡い肌色に
      pc*=1.-.34*ht.x*hb*smoothstep(.35,.8,hb);
      pc=mix(pc,pc*vec3(.5,.36,.32),ht.y*hb*.85);
      pc*=1.-.42*ht.w; pc+=vec3(1.,.78,.5)*ht.z*(1.-ht.w)*.3*(.75+.25*uB)+vec3(1.,.88,.7)*hb*(1.-hb)*.9*uQ.y+vec3(.5,.36,.24)*ht.x*hb*.25;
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
    pc*=(.55+.7*spot)*(1.+.55*uQ2.y)*(1.-.75*ff);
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
    c=gold*(.3+.95*spot)*(1.-.6*ff);
  }
  c+=vec3(1.,.78,.5)*uQ2.y*.3*exp(-length((p-vec2(.05,.05))*vec2(.8,1.))*2.4); // 絵の中の朝日が、部屋の壁まで照らす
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

  // --- forest: 写実の蛇---
  // 体は「頭が通った道を、体がそのままなぞる」動き（先頭に続く）。横うねりの S 字は地面に残り、体がその上をすべっていく。
  // 鱗の帯（背の鱗・腹の大きな板・斑紋）を前もって1画素ずつ作り、光の向き16通りぶんの陰影を焼いておく。
  // 描くときは、背骨の点ごとに帯を切り取って並べ、なめらかな輪郭で切り抜く。頭も同じように、光の向き12通りぶんを焼いておく。
  const SNK = { strip: null, ghost: null, head: null, headG: null, NV: 16, NH: 12, LS: 1400, WS: 96, HWp: 320, HHp: 224 };
  const smst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const SN_COL = { gd: [0.3, 0.27, 0.165], gf: [0.41, 0.355, 0.235], core: [0.125, 0.078, 0.05], line: [0.03, 0.024, 0.019], rim: [0.56, 0.5, 0.36], spot: [0.1, 0.068, 0.048], ven: [0.62, 0.58, 0.45] };

  // 手前の枝：画面の右上から張り出す太い枝。蛇はここから落ちる。落ちた瞬間、枝が少しはね返る
  const BR = { kick: -9 };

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
  const POST = (function () {
    const P = { on: false, ink: 1, begin() {}, end() {} }; // ink：手描きの線の強さにかける数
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
      const FS_FIN = HEAD + IMG + `uniform sampler2D tB1,tB2;uniform float uT,uWing,uK,uAsp;uniform vec4 uA,uC,uInk;uniform vec2 uPx;uniform float uLt;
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
  return mix(col,chalk,uInk.x);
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
        gl.uniform4f(pFin.u.uA, cfg[0], cfg[1], cfg[2], cfg[3]); gl.uniform4f(pFin.u.uInk, (cfg[8] || 0) * P.ink, cfg[9] || 0, reduce ? 0 : (cfg[10] || 0), cfg[11] || 0); gl.uniform2f(pFin.u.uPx, 1 / w, 1 / h); gl.uniform1f(pFin.u.uLt, cfg[12] || 0.06); gl.uniform4f(pFin.u.uC, reduce ? 0 : cfg[4], cfg[5], cfg[6], reduce ? 0 : cfg[7]);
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

  function addStar(x, y, fresh) {
    if (CS.phase !== 'calm' || R3C.swal) return; // 穴が星を飲みこんでいる間は、星を置けない
    if (fresh) CS.group++;
    pts.push({ x, y, t0: T, w: CS.group + Math.random() * 0.99, vx: R(-1, 1) * 0.004, vy: R(-1, 1) * 0.004, side: 0 });
    if (pts.length > 23) pts.shift();
  }

  // --- forest：最後に花を食べる大蛇。画面を覆うほど大きく、正面から口を大きく開けて迫ってくる ---
  // 正面から見た頭は、上あご（頭頂の鱗・唇の板・鼻先の板・眉の板・斑紋）と下あご（腹側の淡い板）を、
  // 1画素ずつ陰影をつけた絵として一度だけ焼いておく。口が開くと、上あごは上へ、下あごは下へ離れ、そのあいだに
  // ぬれた口の中（歯ぐき・上あごの二列の歯・のどの奥の闇・舌）と、たたみから起き上がる二本の牙、のびる唾液が見える。
  const r4d_GP = { up: null, lo: null };

  // ---------------- No. 03 森 ----------------
  const FL = [];
  const FS_SPR = [], FS_SICK = [];
  const FO = { start: 0, next: 1, snake: null, drop: null, dropNext: R(9, 15), skin: null, mx: -1, my: -1, mt: -9 };

  const fScale = () => Math.min(W(), H()) / 800;

  const r4d_GIANT = 2.6, r4d_SPD = 0.085; // 巨体なので、体の長さに比べてゆっくり這う

  // --- hooks: 森・ともしびの庭・呼吸する絵画・音の水面の、新しい仕掛けの入口---
  const R3_W = new Set(['forest', 'lamps', 'paint', 'sound']);
  function r3Act(x, y, px, py) {
    if (!R3_W.has(WORK)) return false;

    return r3NewAct(x, y, px, py);
  }
  function r3Seed() {
    { R3.lastIn = -99; R3.lan = null; R3.lanNext = 14; R3.prints = []; R3.fig = 0; R3.figPh = 0; R3.hands = 0; R3.handsOn = false; R3.slide = 0; R3.sh = null; R3.shNext = 5; }
    bpReset(); //
  }
  // --- lamps/paint/sound: 新しい仕掛けの状態---
  // lastIn：最後に触れた／動かした時刻。「目をはなしている間だけ動くもの」に使う
  const R3 = { lastIn: -99, lan: null, lanNext: 14, prints: [], fig: 0, figPh: 0, hands: 0, handsOn: false, slide: 0, sh: null, shNext: 5, q: [0, 0, 0, 0] };
  let R3_UQ;
  cv.addEventListener('pointermove', () => { if (R3_W.has(WORK) && WORK !== 'forest') R3.lastIn = T; });
  const r3Idle = () => T - R3.lastIn;
  // --- lamps: 白熱電球（ガラス・真鍮の口金・ゆらぐフィラメント。フィラメントは指のほうへ少し傾く）---
  function r3Bulb(ctx, bx, by, r, fl, q) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const hg = ctx.createRadialGradient(bx, by, 0, bx, by, r * 3.4);
    hg.addColorStop(0, `rgba(255,170,80,${0.24 * fl})`); hg.addColorStop(0.35, `rgba(255,125,45,${0.08 * fl})`); hg.addColorStop(1, 'rgba(255,100,30,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(bx, by, r * 3.4, 0, TAU); ctx.fill(); ctx.restore();
    const cy = by - r * 0.12, R0 = r * 0.9, a0 = 0.62;
    const pear = () => { ctx.beginPath(); ctx.arc(bx, cy, R0, Math.PI / 2 + a0, Math.PI / 2 - a0 + TAU); ctx.quadraticCurveTo(bx + r * 0.36, by + r * 0.7, bx + r * 0.3, by + r * 0.92); ctx.lineTo(bx - r * 0.3, by + r * 0.92); ctx.quadraticCurveTo(bx - r * 0.36, by + r * 0.7, bx - R0 * Math.sin(a0), cy + R0 * Math.cos(a0)); ctx.closePath(); };
    // ガラス：中は温かく、縁は古いガラスの緑と茶。少しだけ曇っている
    const g = ctx.createRadialGradient(bx, cy + r * 0.1, r * 0.05, bx, cy, R0 * 1.05);
    g.addColorStop(0, `rgba(255,236,190,${0.75 * fl})`); g.addColorStop(0.4, `rgba(255,190,110,${0.5 * fl})`); g.addColorStop(0.82, `rgba(200,120,60,${0.35 * fl})`); g.addColorStop(1, 'rgba(110,95,60,.55)');
    pear(); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,150,.35)'; ctx.lineWidth = Math.max(0.6, r * 0.05); ctx.stroke();
    // 傾き：指（またはマウス）のほうへ、ほんの少し
    const dx = NW.mouseX * W() - bx, dy = NW.mouseY * H() - by, dl = Math.hypot(dx, dy) || 1, lean = Math.min(1, 200 / (dl + 60));
    const fx = bx + (dx / dl) * r * 0.16 * lean, fy = cy - r * 0.05 + (dy / dl) * r * 0.1 * lean, tilt = (dx / dl) * 0.35 * lean;
    // ガラスの支柱と2本の導線
    ctx.fillStyle = 'rgba(230,210,180,.28)'; ctx.beginPath(); ctx.moveTo(bx - r * 0.16, by + r * 0.9); ctx.lineTo(bx - r * 0.05, by + r * 0.25); ctx.lineTo(bx + r * 0.05, by + r * 0.25); ctx.lineTo(bx + r * 0.16, by + r * 0.9); ctx.fill();
    const ca = Math.cos(tilt), sa = Math.sin(tilt), hw = r * 0.34, e1x = fx - hw * ca, e1y = fy - hw * sa, e2x = fx + hw * ca, e2y = fy + hw * sa;
    ctx.strokeStyle = 'rgba(70,55,40,.8)'; ctx.lineWidth = Math.max(0.5, r * 0.035);
    ctx.beginPath(); ctx.moveTo(bx - r * 0.05, by + r * 0.3); ctx.lineTo(e1x, e1y); ctx.moveTo(bx + r * 0.05, by + r * 0.3); ctx.lineTo(e2x, e2y); ctx.stroke();
    // フィラメント：細かいコイル。橙のにじみの上に、白に近い芯
    const coil = (wd, col) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); const n = 18; for (let i = 0; i <= n; i++) { const u = i / n, ox = (u - 0.5) * 2 * hw, oy = Math.sin(u * n * Math.PI) * r * 0.055 - Math.sin(u * Math.PI) * r * 0.08; const xx = fx + ox * ca - oy * sa, yy = fy + ox * sa + oy * ca; if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); };
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    coil(Math.max(1.5, r * 0.22), `rgba(255,120,30,${0.22 * fl})`); coil(Math.max(0.9, r * 0.09), `rgba(255,190,90,${0.6 * fl})`); coil(Math.max(0.5, r * 0.035), `rgba(255,250,225,${0.95 * fl})`);
    ctx.restore();
    // 口金：真鍮のねじ山と、黒いガラスの絶縁
    const ny = by + r * 0.9, nh = r * 0.46, nw = r * 0.62;
    const bg = ctx.createLinearGradient(bx - nw / 2, 0, bx + nw / 2, 0);
    bg.addColorStop(0, '#2a1d0e'); bg.addColorStop(0.3, '#8a6a34'); bg.addColorStop(0.45, '#d8b878'); bg.addColorStop(0.7, '#6a4f24'); bg.addColorStop(1, '#1c130a');
    ctx.fillStyle = bg; ctx.fillRect(bx - nw / 2, ny, nw, nh);
    ctx.strokeStyle = 'rgba(20,12,5,.7)'; ctx.lineWidth = Math.max(0.5, r * 0.04);
    for (let k = 1; k < 4; k++) { const yy = ny + (nh * k) / 4; ctx.beginPath(); ctx.moveTo(bx - nw / 2, yy - r * 0.04); ctx.quadraticCurveTo(bx, yy + r * 0.05, bx + nw / 2, yy - r * 0.02); ctx.stroke(); }
    ctx.fillStyle = '#120d0a'; ctx.beginPath(); ctx.moveTo(bx - nw * 0.4, ny + nh); ctx.lineTo(bx + nw * 0.4, ny + nh); ctx.lineTo(bx + nw * 0.16, ny + nh + r * 0.18); ctx.lineTo(bx - nw * 0.16, ny + nh + r * 0.18); ctx.fill();
    // ガラスの映り込み（左上に細い弧と、右下に淡い照り返し）
    ctx.strokeStyle = 'rgba(255,255,245,.5)'; ctx.lineWidth = Math.max(0.7, r * 0.08); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(bx, cy, R0 * 0.78, Math.PI * 1.08, Math.PI * 1.38); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,170,.18)'; ctx.lineWidth = Math.max(0.6, r * 0.05);
    ctx.beginPath(); ctx.arc(bx, cy, R0 * 0.82, Math.PI * 0.05, Math.PI * 0.32); ctx.stroke();
  }

  // --- paint: 絵の中の誰か（見ていない間だけ、こちらへ歩いてくる。着くと、内側から手が押してくる）---
  function paintRect() { const asp0 = W() / H(), FW = Math.min(0.42, asp0 * 0.5 - 0.08), FH = 0.3; const [x0, y0] = toPx(-FW, 0.02 + FH), [x1, y1] = toPx(FW, 0.02 - FH); return { x0, y0, x1, y1 }; }
  function paintStep(dt) {
    const idle = r3Idle();
    if (!R3.handsOn && R3.hands <= 0.001) {
      if (idle > 6) { R3.fig = Math.min(1, R3.fig + dt / 42); R3.figPh += dt * 4.2; }
      if (R3.fig >= 1) { R3.handsOn = true; R3.slide = 0; }
    }
    if (R3.handsOn) { R3.hands = Math.min(1, R3.hands + dt / 3); R3.slide = Math.min(1, R3.slide + dt / 60); }
    else if (R3.hands > 0) { R3.hands = Math.max(0, R3.hands - dt / 1.6); if (R3.hands <= 0) R3.fig = 0; }
  }

  // --- paint: 額の上の真鍮の絵画灯と、光の中の埃、額の下の小さな札 ---
  function paintDeco(ctx) {
    const r = paintRect(), cx = (r.x0 + r.x1) / 2, fr = 0.065 * H(), top = r.y0 - fr, s = H() / 800;
    // 光の中を漂う埃
    bpDust(ctx);
    // 絵画灯：壁から腕がのび、横長の笠
    const lw = (r.x1 - r.x0) * 0.42, ly = top - 34 * s;
    ctx.strokeStyle = '#2a1e10'; ctx.lineWidth = Math.max(1.2, 3 * s);
    ctx.beginPath(); ctx.moveTo(cx, top - 6 * s); ctx.quadraticCurveTo(cx, ly - 10 * s, cx, ly); ctx.stroke();
    const bg = ctx.createLinearGradient(0, ly - 8 * s, 0, ly + 8 * s); bg.addColorStop(0, '#3a2a14'); bg.addColorStop(0.35, '#b48a48'); bg.addColorStop(0.55, '#e6c98c'); bg.addColorStop(1, '#2a1c0c');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(cx - lw, ly - 5 * s); ctx.lineTo(cx + lw, ly - 5 * s); ctx.quadraticCurveTo(cx + lw + 6 * s, ly + 4 * s, cx + lw - 4 * s, ly + 8 * s); ctx.lineTo(cx - lw + 4 * s, ly + 8 * s); ctx.quadraticCurveTo(cx - lw - 6 * s, ly + 4 * s, cx - lw, ly - 5 * s); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createLinearGradient(0, ly + 6 * s, 0, ly + 14 * s); lg.addColorStop(0, 'rgba(255,220,160,.55)'); lg.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = lg; ctx.fillRect(cx - lw + 4 * s, ly + 6 * s, lw * 2 - 8 * s, 8 * s); ctx.restore();
    // 札（真鍮の小さな板。文字は彫られているが、読めないほど摩耗している）
    const py = r.y1 + fr + 16 * s, pw = 64 * s, ph = 16 * s;
    if (py + ph < H() - 96) {
      const pg = ctx.createLinearGradient(cx - pw / 2, py, cx + pw / 2, py + ph); pg.addColorStop(0, '#5a4422'); pg.addColorStop(0.45, '#b89658'); pg.addColorStop(1, '#4a3618');
      ctx.fillStyle = pg; ctx.fillRect(cx - pw / 2, py, pw, ph);
      ctx.fillStyle = 'rgba(30,20,8,.55)'; for (let k = 0; k < 2; k++) for (let j = 0; j < 7; j++) ctx.fillRect(cx - pw * 0.38 + j * pw * 0.11, py + ph * (0.3 + k * 0.32), pw * (0.07 + 0.03 * ((j * 7 + k) % 3) / 2), Math.max(0.6, ph * 0.1));
    }
  }

  // =====================================================================
  // 呼吸する絵画：20261214_93の絵に戻し、文字を出さずに、動きだけで「吸って・止めて・吐いて」（4-7-8）を伝える。
  //   吸う：絵がこちらへ少し近づいてふくらみ、絵画灯が明るくなり、光の中の埃が絵に吸いこまれていく
  //   止める：埃が空中でぴたりと止まり、絵がかすかにふるえ、絵の具の下の赤いひびが浮かぶ
  //   吐く：絵がしぼみ、白い息が絵からゆっくり流れ出し、埃が外へ散っていく
  //   4回（ふつう → 速く → ゆっくり → ふつう）のあいだに：絵の中の人の背伸び／内側から二つの手が押して、べたあっとずり落ちる／絵の中の朝日
  //   4回のあと：布団が落ちてきて、絵ごとうしろへ倒れる。絵のうしろの壁には窓がある（青空と朝日は窓の中だけ。画面全体が晴れることはない）。
  //   小鳥が窓辺に降り、こちらを見て羽を広げたところを、窓の外の大きな手がつかむ。手がこちらへ飛んできて、暗くなる。
  // 「小鳥を助ける」「トップへ」。助ける：絵の隅の小鳥を、絵の中の人が来る前に指で絵の外へ逃がす。
  //   4回助けると、小鳥はさえずって、絵の中の青空へ飛んでいく（青くなるのは絵の中の空だけ）。そのあとも絵は静かに呼吸をつづける。
  // =====================================================================
  const BP_CYC = [[4, 7, 8], [3, 5, 5.5], [5.5, 9, 10.5], [4, 7, 8]];
  const BP_ST = [];
  (function () { let t = 0; BP_CYC.forEach((c, ci) => c.forEach((d, pi) => { BP_ST.push({ ci, pi, t0: t, d }); t += d; })); BP_ST.total = t; })();
  const bpAt = (ci, pi, f) => { const s = BP_ST[ci * 3 + pi]; return s.t0 + s.d * (f || 0); };
  const BP = { phase: 'breath', pt: 0, b: 0, pi: 0, ci: 0, k: 0, key: '', hold: 0, crack: 0, zoom: 0, q2: [0, 0, 0, 0], q3: [0, 0, 0, 0], q4: [0, 0, 0, 0],
    handsCut: false, dust: [], mist: [], drops: [], feathers: [], fx: {}, game: null, saved: 0, sky: 0, freeBird: null, warming: false, mistT: 0, fw: null, locked: false, endDone: false, lockWall: 0 };
  const bpEmit = (t, v) => { try { window.dispatchEvent(new CustomEvent('mu-breath', { detail: { t, v: v == null ? 0 : v, sp: speed } })); } catch (e) { } };
  // いまの息（cyc＝true：4回の決まった流れ。false：ふつうの4-7-8をくり返す）
  function bpBreath(t, cyc) {
    let s;
    if (cyc) s = BP_ST.find((q) => t >= q.t0 && t < q.t0 + q.d) || BP_ST[BP_ST.length - 1];
    else { const Lc = 19, u = ((t % Lc) + Lc) % Lc, d = [4, 7, 8]; let a = 0, pi = 0; while (pi < 2 && u >= a + d[pi]) { a += d[pi]; pi++; } s = { ci: Math.floor(t / Lc), pi, t0: t - u + a, d: d[pi] }; }
    const k = clamp((t - s.t0) / s.d, 0, 1);
    const b = s.pi === 0 ? 0.5 - 0.5 * Math.cos(k * Math.PI) : s.pi === 1 ? 1 : 0.5 + 0.5 * Math.cos(k * Math.PI);
    return { s, k, b };
  }
  // 絵の座標（q：絵の中心が原点、1＝画面の高さ）→ 画面の px（吸うときに絵が近づく分も入れる）
  const bpFW = () => Math.min(0.42, asp() * 0.5 - 0.08), BP_FH = 0.3, BP_FR = 0.065;
  const bpPx = (qx, qy) => { const z = 1 + BP.zoom; return toPx(qx * z, (qy + 0.02) * z); };
  function bpInner() { const FW = bpFW(), [x0, y0] = bpPx(-FW, BP_FH), [x1, y1] = bpPx(FW, -BP_FH); return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }

  function bpPhase(p) {
    BP.phase = p; BP.pt = 0; BP.key = '';
    bpChooseUI();
    bpEmit('phase-' + p);
  }
  function bpReset() {
    BP.phase = 'breath'; BP.pt = 0; BP.key = ''; BP.b = 0; BP.hold = 0; BP.crack = 0; BP.zoom = 0; BP.handsCut = false; BP.fx = {};
    BP.game = null; BP.saved = 0; BP.sky = 0; BP.freeBird = null; BP.mist = []; BP.drops = []; BP.feathers = []; BP.fw = null;
    if (typeof bpEndClear === 'function') bpEndClear(); POST.ink = 1;
    BP.q2 = [0, 0, 0, 0]; BP.q3 = [0, 0, 0, 0]; BP.q4 = [0, 0, 0, 0];
    BP.dust = []; for (let i = 0; i < 46; i++) BP.dust.push({ x: R(-0.38, 0.38), y: R(-0.3, 0.42), vx: 0, vy: 0, r: 0.6 + (i % 3) * 0.4, ph: R(0, TAU) });
    bpChooseUI();
  }
  // ---- 1コマ進める。の「見ていない間に歩いてくる人」を止めて、こちらの流れで動かすときは true ----
  function bpStep(dt) {
    if (BP.warming) return BP.phase !== 'after';
    BP.pt += dt;
    const ph = BP.phase, q2 = BP.q2, q3 = BP.q3, q4 = BP.q4;
    q2[0] = q2[1] = q2[2] = 0; q3[3] = 0;
    if (ph === 'breath' || ph === 'game' || ph === 'after') {
      const br = bpBreath(BP.pt, ph === 'breath');
      BP.b = br.b; BP.pi = br.s.pi; BP.ci = br.s.ci; BP.k = br.k;
      const key = ph + ':' + br.s.ci + ':' + br.s.pi;
      if (key !== BP.key) { BP.key = key; bpEmit(['in', 'hold', 'out'][br.s.pi], br.s.d); }
    } else BP.b = Math.max(0, BP.b - dt / 1.5);
    const holding = (ph === 'breath' || ph === 'after') && BP.pi === 1;
    BP.hold = lerp(BP.hold, holding ? 1 : 0, Math.min(1, dt * (holding ? 1.2 : 3)));
    BP.crack = BP.hold * 0.85;
    BP.zoom = (ph === 'finale' || ph === 'choose') ? 0 : 0.042 * BP.b;
    q4[1] = BP.zoom; q4[2] = reduce ? 0 : BP.hold;
    bpDustStep(dt);
    if (ph === 'breath') {
      const t = BP.pt;
      // 1回目：丘の上に人が立っている。止めている間に一瞬だけ、腰を痛めそうなほど背伸びして、何事もなかったように戻る
      const e0 = bpAt(0, 2, 1), fa = ease(t / 3) * (1 - ease((t - (e0 - 2.5)) / 2.5));
      if (fa > 0.001) { q3[0] = 0.13; q3[1] = -0.04; q3[2] = 0.15; q3[3] = fa; R3.figPh = 0; }
      const se = (t - bpAt(0, 1, 0.3)) / 2.2;
      if (se > 0 && se < 1) q2[0] = Math.pow(Math.sin(se * Math.PI), 0.6);
      if (se > 0 && !BP.fx.stretch) { BP.fx.stretch = 1; bpEmit('stretch'); }
      // 2回目：絵の内側から二つの手が押してきて、吐くときに、べたあっと下へずり落ちる
      const h0 = bpAt(1, 0), h2 = bpAt(1, 2), h3 = bpAt(1, 2, 1);
      if (t > h0 && t < h3 + 3 && !BP.handsCut) {
        R3.handsOn = true; R3.slide = 0;
        R3.hands = ease((t - h0) / 2.4) * (1 - ease((t - h3 + 0.3) / 2.6));
        q2[2] = t > h2 ? Math.pow(clamp((t - h2) / (h3 - h2), 0, 1), 1.7) * 0.3 : 0;
        if (t > h2 && !BP.fx.hfall) { BP.fx.hfall = 1; bpEmit('handsfall', h3 - h2); }
        if (q2[2] > 0.27 && !BP.fx.splat) { BP.fx.splat = 1; bpEmit('splat'); bpSplat(); }
      } else { R3.handsOn = false; R3.hands = Math.max(0, R3.hands - dt / 1.2); if (BP.handsCut && t > h2) q2[2] = 0; }
      // 3回目：絵の中で朝日がのぼり、まぶしく輝いて、部屋の壁まで照らす
      const s0 = bpAt(2, 0), s1 = bpAt(2, 2, 0.35), s2 = bpAt(2, 2, 1);
      q2[1] = (reduce ? 0.55 : 1) * ease((t - s0) / 4.5) * (1 - ease((t - s1) / (s2 - s1)));
      if (t > s0 && !BP.fx.sun) { BP.fx.sun = 1; bpEmit('sun'); }
      if (t >= BP_ST.total) bpPhase('finale');
    } else if (ph === 'finale') {
      const e = BP.pt;
      R3.hands = 0; R3.handsOn = false;
      // 布団はかけない。絵がきしみ、そのまま、うしろへ倒れる（下のふちを軸に、奥へ）。着くと、すこし弾む
      const land = e - 2.9, fe = clamp((e - 0.8) / 2.1, 0, 1);
      q2[3] = e < 0.8 ? Math.sin(clamp((e - 0.3) / 0.5, 0, 1) * Math.PI / 2) * 0.035 : e < 2.9 ? 0.035 + 0.965 * fe * fe : 1 - (land < 0.6 ? Math.abs(Math.sin(land / 0.6 * Math.PI)) * 0.06 * (1 - land / 0.6) : 0);
      const evs = [[0.3, 'creak'], [2.9, 'fall'], [3.7, 'bird'], [BPF.look + 0.2, 'chirp'], [BPF.grip, 'grab'], [reduce ? 99 : BPF.slap, 'slap']];
      for (const [at, n] of evs) if (e > at && !BP.fx['f' + n]) { BP.fx['f' + n] = 1; bpEmit(n); }
      if (e > BPF.choose) { bpPhase('choose'); }
    } else if (ph === 'choose') {
      q2[3] = 1;
    } else if (ph === 'game') {
      q2[3] = 0; bpGameStep(dt);
    } else if (ph === 'after' || ph === 'emerge') {
      // 小鳥を助けたあと、絵の中の人がこちらへ歩いてきて（after）、絵から抜け出して近づく（emerge）
      q2[3] = 0; BP.sky = Math.min(1, BP.sky + dt / 6); q2[1] = 0.28 * BP.sky;
      const fb = BP.freeBird; if (fb && T - fb.t0 > 7) BP.freeBird = null;
      const [fx0, fy0, fh0] = bpWalkQ(ph === 'after' ? BP.pt : BP_WALK);
      q3[0] = fx0; q3[1] = fy0; q3[2] = fh0; q3[3] = ph === 'after' ? 1 : 1 - ease(BP.pt / 0.5);
      R3.figPh += dt * (ph === 'after' ? 4.2 : 3.6); R3.handsOn = false; R3.hands = 0;
      const sn = Math.floor(R3.figPh / Math.PI); if (sn !== BP.fx.stepN) { BP.fx.stepN = sn; bpEmit('step', ph === 'after' ? BP.pt / BP_WALK : 1); }
      if (ph === 'after' && BP.pt >= BP_WALK) bpPhase('emerge');
      else if (ph === 'emerge') {
        if (!BP.fx.emerge) { BP.fx.emerge = 1; bpEmit('emerge', BP_EMERGE); }
        if (BP.pt >= BP_EMERGE) { bpPhase('end'); BP.endT = 0; bpEndBuild(); bpEndBox.classList.add('on'); bpLock(true); bpEmit('dark'); }
      }
    } else if (ph === 'end') {
      // 真っ暗。言葉と、戻る系のボタン（上の BPE の時刻）。「速さ」を変えても、ここは実際の秒で数える（戻れない時間が短くも長くもならない）
      BP.endT = (BP.endT || 0) + dt / (speed || 1); const e = BP.endT;
      if (e >= BPE.m1) bpEndStage(1);
      if (e >= BPE.m1off) bpEndStage(1.5);
      if (e >= BPE.m2) bpEndStage(2);
      if (e >= BPE.open && !BP.endDone) bpEndFinish();
      bpLockCheck();
    }
    q4[0] = BP.sky;
    // 白い息（吐くとき）と、絵の具のしずく
    BP.mistT -= dt;
    if ((ph === 'breath' || ph === 'after' || ph === 'game') && BP.pi === 2 && BP.k < 0.8 && BP.mistT <= 0) { BP.mistT = 0.06; bpMist(); }
    bpParticles(dt);
    // 窓の場面では、手描きの線の仕上げを弱めて、光とにじみを見せる（ゆっくり変える）
    const inkT = ph === 'finale' && BP.pt > 1 ? 0.42 : ph === 'after' ? 0.8 : ph === 'emerge' ? 0.3 * (1 - clamp(BP.pt / BP_EMERGE, 0, 1)) : ph === 'end' ? 0 : 1;
    POST.ink = lerp(POST.ink == null ? 1 : POST.ink, inkT, Math.min(1, dt * 1.2));
    return true;
  }

  function bpMist() {
    const r = bpInner(), cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, a = R(0, TAU), u = R(0.15, 0.48);
    const x = cx + Math.cos(a) * r.w * u, y = cy + Math.sin(a) * r.h * u * 0.9;
    const s = H() / 800, sp = R(14, 34) * s * (1 + BP.b);
    BP.mist.push({ x, y, vx: Math.cos(a) * sp * 1.2, vy: Math.sin(a) * sp * 0.6 + 8 * s, t0: T, life: R(2.6, 4), r: R(14, 30) * s, rot: R(0, TAU) });
    if (BP.mist.length > 80) BP.mist.shift();
  }
  function bpSplat() {
    const r = bpInner(), s = H() / 800, FW = bpFW();
    for (const hx of [-0.02, 0.15]) {
      const [x] = bpPx(hx / 0.42 * FW, 0);
      for (let i = 0; i < 6; i++) BP.drops.push({ x: x + R(-16, 16) * s, y: r.y1 + R(-4, 2) * s, vx: R(-10, 10) * s, vy: R(0, 30) * s, t0: T, r: R(1.4, 3.6) * s, col: Math.random() < 0.6 ? '150,40,30' : '220,200,170' });
    }
  }
  function bpParticles(dt) {
    for (const m of BP.mist) { m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 1 - dt * 0.35; m.vy *= 1 - dt * 0.3; m.r += dt * 10 * (H() / 800); }
    for (let i = BP.mist.length - 1; i >= 0; i--) if (T - BP.mist[i].t0 > BP.mist[i].life) BP.mist.splice(i, 1);
    for (const d of BP.drops) { d.vy += 260 * (H() / 800) * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    for (let i = BP.drops.length - 1; i >= 0; i--) if (T - BP.drops[i].t0 > 2.4) BP.drops.splice(i, 1);
    bpFeatherStep(dt);
  }
  // 光の中の埃：吸うと絵へ吸いこまれ、止めると空中で止まり、吐くと外へ散る
  function bpDustStep(dt) {
    const breathing = BP.phase === 'breath' || BP.phase === 'after' || BP.phase === 'game';
    for (const d of BP.dust) {
      const cx = d.x, cy = d.y - 0.02, r = Math.hypot(cx, cy) || 1;
      let ax = 0, ay = 0, damp = 1.2;
      if (breathing && BP.pi === 0) { ax = -cx / r * 0.11 - cy * 0.25 + (-cx) * 0.2; ay = -cy / r * 0.11 + cx * 0.25 + (-cy) * 0.2; damp = 1.6; }
      else if (breathing && BP.pi === 1) { damp = 9; }
      else if (breathing && BP.pi === 2) { ax = cx / r * 0.07; ay = cy / r * 0.05 - 0.012; damp = 1.4; }
      else { ax = Math.sin(T * 0.3 + d.ph) * 0.01; ay = -0.006; }
      d.vx += ax * dt; d.vy += ay * dt; d.vx *= Math.exp(-damp * dt); d.vy *= Math.exp(-damp * dt);
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (r < 0.03 || Math.abs(d.x) > 0.75 || d.y < -0.45 || d.y > 0.55) { d.x = R(-0.36, 0.36); d.y = R(0.3, 0.44); d.vx = d.vy = 0; d.born = T; }
    }
  }
  function bpDust(ctx) {
    const s = H() / 800;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const d of BP.dust) {
      const [x, y] = bpPx(d.x, d.y - 0.02), fade = d.born ? ease((T - d.born) / 2) : 1;
      const a = (0.24 + 0.18 * Math.sin(T * 0.4 + d.ph) ** 2) * fade * (1 + 0.6 * BP.hold);
      ctx.fillStyle = `rgba(255,228,185,${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(x, y, d.r * s * 1.4 + 0.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // 白い息と、絵の具のしずく
  function bpMistDraw(ctx) {
    if (!BP.mist.length) return;
    ctx.save();
    for (const m of BP.mist) {
      const e = (T - m.t0) / m.life, a = Math.sin(clamp(e, 0, 1) * Math.PI) * 0.34;
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, `rgba(236,238,244,${a.toFixed(3)})`); g.addColorStop(0.55, `rgba(220,224,234,${(a * 0.45).toFixed(3)})`); g.addColorStop(1, 'rgba(220,224,234,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(m.x, m.y, m.r * 1.5, m.r * 0.75, m.rot, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function bpDropsDraw(ctx) {
    for (const d of BP.drops) { const a = 1 - (T - d.t0) / 2.4; ctx.fillStyle = `rgba(${d.col},${(0.9 * a).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * 0.8, d.r * 1.3, 0, 0, TAU); ctx.fill(); }
    bpFeatherDraw(ctx);
  }
  // 何回目の呼吸か：額の下の4つの真鍮の鋲（文字は出さない）
  function bpStuds(ctx) {
    if (BP.phase !== 'breath') return;
    const FW = bpFW(), [cx, y] = bpPx(0, -BP_FH - BP_FR - 0.022), s = H() / 800, gap = Math.min(26 * s, FW * H() * 0.12);
    for (let i = 0; i < 4; i++) {
      const x = cx + (i - 1.5) * gap, on = i < BP.ci ? 0.55 : i === BP.ci ? 0.55 + 0.45 * BP.b : 0.08, r = 3.2 * s + 0.8;
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); g.addColorStop(0, '#f2d79a'); g.addColorStop(0.6, '#9a7434'); g.addColorStop(1, '#3a2810');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      if (on > 0.1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const h = ctx.createRadialGradient(x, y, 0, x, y, r * 4); h.addColorStop(0, `rgba(255,200,120,${(0.35 * on).toFixed(3)})`); h.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = h; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, TAU); ctx.fill(); ctx.restore(); }
    }
  }
  // =====================================================================
  // 最後の場面を作り直した。
  //   布団（カーテンのように見えた）はやめた。4回の呼吸のあと、絵がそのまま、うしろへ倒れる（下のふちを軸に、奥へ）。
  //   絵のうしろの壁には、もともと窓がある（倒れるにつれて上から見えてくる。窓が別に現れることはない）。
  //   開いた窓の窓辺へ小鳥がやってくる。小鳥・窓・手は、深呼吸の間と同じく、光の粒・にじみ・陰影で描く（均一な線は使わない）。
  //   羽は羽軸と羽枝のある羽で、ひらひら回りながら散る。
  //   小鳥を4回助けると、絵の中の人がこちらへ歩いてきて、絵から抜け出し、さらに近づいて、画面が真っ暗になる。
  //   暗い中に「あなたは誰かを助けられる」。しばらく戻る系のボタンが消え、「あなたは　自分を助けた？」のあとで戻る。
  // =====================================================================
  const bpH = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }; // 決まった乱数（毎コマ同じ）
  // ---- 絵のうしろの窓（青空と朝日は、この窓の中だけ） ----
  function bpWinRect() { const FW = bpFW(); const [x0, y0] = bpPx(-FW * 0.8, BP_FH * 0.86), [x1, y1] = bpPx(FW * 0.8, -BP_FH * 0.72); return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }
  // 倒れていく絵の上のふち（画面の y）。窓は、ここより上だけ見える
  function bpFallTop() { const yb = -BP_FH - BP_FR, ck = Math.max(Math.cos(BP.q2[3] * Math.PI / 2), 0.025), topQ = yb + (BP_FH + BP_FR - yb) * ck; return bpPx(0, topQ + 0.002)[1]; }
  function bpSoft(ctx, x, y, r, col, a) { if (r <= 0.3 || a <= 0.002) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.5, `rgba(${col},${(a * 0.45).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  function bpWindow(ctx) {
    const ff = BP.q2[3]; if (ff <= 0.001) return;
    const w = bpWinRect(), s = H() / 800, clipY = bpFallTop(), lt = clamp((clipY - w.y0) / w.h, 0, 1);
    const rv = w.w * 0.07, cx = (w.x0 + w.x1) / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W(), Math.max(0, clipY)); ctx.clip();
    // 外の光が、窓のまわりの古い漆喰にやわらかく広がる
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    bpSoft(ctx, cx, (w.y0 + w.y1) / 2, w.w * 1.1, '255,214,160', 0.08 * (0.4 + 0.6 * lt));
    ctx.restore();
    // 窓の奥行き（厚い壁）：上は暗く、左の面は外の光で明るい、右は影
    const face = (pts, c0, c1, gx0, gy0, gx1, gy1) => { const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
    face([[w.x0 - rv, w.y0 - rv], [w.x1 + rv, w.y0 - rv], [w.x1, w.y0], [w.x0, w.y0]], '#1b1210', '#3a2a22', 0, w.y0 - rv, 0, w.y0);
    face([[w.x0 - rv, w.y0 - rv], [w.x0, w.y0], [w.x0, w.y1], [w.x0 - rv, w.y1 + rv * 0.4]], '#2a1c16', '#8a6c52', w.x0 - rv, 0, w.x0, 0);
    face([[w.x1 + rv, w.y0 - rv], [w.x1, w.y0], [w.x1, w.y1], [w.x1 + rv, w.y1 + rv * 0.4]], '#120b09', '#3c2b22', w.x1 + rv, 0, w.x1, 0);
    // 窓の外（窓の中だけ）
    ctx.save(); ctx.beginPath(); ctx.rect(w.x0, w.y0, w.w, w.h); ctx.clip();
    let g = ctx.createLinearGradient(0, w.y0, 0, w.y1); g.addColorStop(0, '#2f5f9c'); g.addColorStop(0.5, '#5f93c8'); g.addColorStop(0.82, '#b7b9b0'); g.addColorStop(1, '#c9ae86');
    ctx.fillStyle = g; ctx.fillRect(w.x0, w.y0, w.w, w.h);
    const sx = w.x0 + w.w * 0.73, sy = w.y0 + w.h * 0.3;
    // 雲：やわらかな筆の点を重ねる（日の当たる側は暖かく）
    for (let i = 0; i < 5; i++) {
      const cx0 = w.x0 + ((((bpH(i) * 1.3 + T * 0.004 * (0.6 + bpH(i + 9))) % 1.3) + 1.3) % 1.3 - 0.15) * w.w, cy0 = w.y0 + w.h * (0.12 + 0.34 * bpH(i + 3));
      for (let k = 0; k < 12; k++) {
        const ox = (bpH(i * 31 + k) - 0.5) * w.w * 0.2, oy = (bpH(i * 17 + k * 3) - 0.6) * w.h * 0.06, rr = w.w * (0.025 + 0.035 * bpH(i * 7 + k));
        const warm = clamp(1 - Math.hypot(cx0 + ox - sx, cy0 + oy - sy) / (w.w * 0.5), 0, 1);
        bpSoft(ctx, cx0 + ox, cy0 + oy, rr, warm > 0.3 ? '250,226,196' : '214,226,240', 0.26 + 0.16 * bpH(i + k * 5));
      }
    }
    // 朝の日：芯と、大きなにじみ
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    bpSoft(ctx, sx, sy, w.w * 0.5, '255,206,150', 0.2);
    bpSoft(ctx, sx, sy, w.w * 0.12, '255,236,200', 0.55);
    bpSoft(ctx, sx, sy, w.w * 0.035, '255,250,236', 0.9);
    ctx.restore();
    // 遠い丘（かすみ）と木立（筆の点。日の当たる側は黄緑、影は青緑）
    for (let b = 0; b < 2; b++) {
      ctx.fillStyle = b ? 'rgba(112,140,150,.75)' : 'rgba(150,172,184,.6)';
      ctx.beginPath(); ctx.moveTo(w.x0, w.y1);
      for (let i = 0; i <= 24; i++) { const u = i / 24; ctx.lineTo(w.x0 + u * w.w, w.y1 - w.h * (0.14 + b * -0.05 + 0.05 * Math.sin(u * 5 + b * 2) + 0.02 * Math.sin(u * 17 + b))); }
      ctx.lineTo(w.x1, w.y1); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      const u = (i + 0.5) / 26 + 0.012 * Math.sin(i * 7), bx = w.x0 + u * w.w, by = w.y1 - w.h * (0.03 + 0.07 * bpH(i + 40)), tr = w.w * (0.03 + 0.025 * bpH(i + 50));
      for (let k = 0; k < 4; k++) {
        const kx = bx + (bpH(i * 9 + k) - 0.5) * tr * 1.2, ky = by - k * tr * 0.38 + (bpH(i * 5 + k) - 0.5) * tr * 0.4, lit = clamp(0.5 + (kx - bx) / tr * 0.4 - k * 0.05, 0, 1);
        const tg = ctx.createRadialGradient(kx - tr * 0.2, ky - tr * 0.3, 0, kx, ky, tr * 0.7);
        tg.addColorStop(0, `rgba(${Math.round(lerp(60, 170, lit))},${Math.round(lerp(98, 176, lit))},${Math.round(lerp(92, 96, lit))},.9)`); tg.addColorStop(1, 'rgba(34,62,66,0)');
        ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(kx, ky, tr * 0.7, 0, TAU); ctx.fill();
      }
    }
    // 外を舞う光の粒
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const px = w.x0 + ((bpH(i + 70) + T * 0.01 * (0.5 + bpH(i))) % 1) * w.w, py = w.y0 + ((bpH(i + 80) + Math.sin(T * 0.3 + i) * 0.03) % 1) * w.h; bpSoft(ctx, px, py, (2 + 3 * bpH(i + 90)) * s, '255,244,210', 0.5 * (0.5 + 0.5 * Math.sin(T * 1.3 + i * 2))); }
    ctx.restore();
    ctx.restore();
    // 部屋の内側へ開いた、左右の窓（ガラスに空が映る）
    for (const sd of [-1, 1]) {
      const ex = sd < 0 ? w.x0 : w.x1, ox = ex + sd * w.w * 0.13, t0 = w.y0 - w.h * 0.05, t1 = w.y1 + w.h * 0.04;
      const pane = [[ex, w.y0], [ox, t0], [ox, t1], [ex, w.y1]];
      const pg = ctx.createLinearGradient(ex, 0, ox, 0); pg.addColorStop(0, 'rgba(90,120,160,.3)'); pg.addColorStop(0.6, 'rgba(150,150,150,.12)'); pg.addColorStop(1, 'rgba(200,180,150,.22)');
      ctx.fillStyle = pg; ctx.beginPath(); pane.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      const gl0 = ctx.createLinearGradient(ex, w.y0, ox, w.y1); gl0.addColorStop(0.3, 'rgba(255,255,255,0)'); gl0.addColorStop(0.45, 'rgba(255,250,236,.32)'); gl0.addColorStop(0.55, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl0; ctx.fillRect(Math.min(ex, ox), t0, Math.abs(ox - ex), t1 - t0); ctx.restore();
      // 木の窓枠（光の当たる縁だけ明るい。太さに強弱）
      const fw = Math.max(2, 5 * s);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(46,30,20,.95)'; ctx.lineWidth = fw; ctx.beginPath(); pane.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,214,160,.45)'; ctx.lineWidth = Math.max(0.6, 1.2 * s); ctx.beginPath(); ctx.moveTo(ox - sd * fw * 0.3, t0 + fw); ctx.lineTo(ox - sd * fw * 0.3, t1 - fw); ctx.stroke();
      ctx.strokeStyle = 'rgba(46,30,20,.9)'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.beginPath(); ctx.moveTo(ex, (w.y0 + w.y1) / 2); ctx.lineTo(ox, (t0 + t1) / 2); ctx.stroke();
    }
    // 窓台（内側）：上の面に外の光
    const sh = Math.max(6, 13 * s), sg = ctx.createLinearGradient(0, w.y1, 0, w.y1 + sh); sg.addColorStop(0, '#c9a37a'); sg.addColorStop(0.25, '#7a5a40'); sg.addColorStop(1, '#22160e');
    ctx.fillStyle = sg; ctx.fillRect(w.x0 - rv * 1.5, w.y1, w.w + rv * 3, sh);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; bpSoft(ctx, cx, w.y1 + 2 * s, w.w * 0.45, '255,220,170', 0.12 * lt); ctx.restore();
    ctx.restore();
    // 窓から暗い部屋へ斜めに落ちる光の帯と、その中を漂う光の粒（見えている窓の分だけ）
    if (lt > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createLinearGradient(0, w.y1, 0, H()); bg.addColorStop(0, `rgba(255,226,180,${(0.09 * lt).toFixed(3)})`); bg.addColorStop(1, 'rgba(255,226,180,0)');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(w.x0, w.y1); ctx.lineTo(w.x1, w.y1); ctx.lineTo(w.x1 - w.w * 0.15, H()); ctx.lineTo(w.x0 - w.w * 0.45, H()); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 26; i++) {
        const u = bpH(i + 120), v = ((bpH(i + 140) - T * 0.012 * (0.4 + bpH(i + 160))) % 1 + 1) % 1, yy = w.y1 + v * (H() - w.y1), xx = lerp(w.x0, w.x1, u) - (yy - w.y1) / (H() - w.y1) * w.w * 0.3 * (1 - u * 0.4) + Math.sin(T * 0.4 + i) * 6 * s;
        bpSoft(ctx, xx, yy, (1.5 + 2.5 * bpH(i + 180)) * s, '255,236,200', lt * (0.35 + 0.3 * Math.sin(T * 0.9 + i * 1.7)));
      }
      ctx.restore();
    }
  }
  // ---- 羽：羽軸と羽枝、根もとの綿毛。先にいくつか描いておき、散るときはそれを回して重ねる ----
  const BP_FEA = [];
  function bpFeatherSprite(k) {
    if (BP_FEA[k]) return BP_FEA[k];
    const cols = [['74,128,190', '184,214,242'], ['60,96,150', '150,186,224'], ['236,150,80', '255,214,160'], ['238,232,220', '255,252,246'], ['92,110,140', '196,210,228'], ['246,240,230', '255,255,255']][k % 6];
    const Lh = 150, Wd = 64, c = D.createElement('canvas'); c.width = Wd; c.height = Lh;
    const x = c.getContext('2d'); if (!x) return null;
    const down = k % 6 === 3 || k % 6 === 5, bend = (bpH(k + 3) - 0.5) * 10, wl = down ? 16 : 13 + 8 * bpH(k), wr = down ? 18 : 20 + 6 * bpH(k + 1);
    const sx = (t) => Wd / 2 + bend * t * t, sy = (t) => Lh - 8 - t * (Lh - 16);
    x.lineCap = 'round';
    const [c0, c1] = cols;
    // 羽弁の面（やわらかな面。小さく描いても羽の形に読めるように）
    if (!down) for (const sd of [-1, 1]) {
      const wv = sd < 0 ? wl : wr; x.beginPath(); x.moveTo(sx(0.2), sy(0.2));
      for (let i = 0; i <= 20; i++) { const t = 0.2 + 0.8 * i / 20, vn = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.03)), 0.55) * (0.92 + 0.12 * bpH(k * 9 + i + (sd > 0 ? 40 : 0))); x.lineTo(sx(t) + sd * vn * wv * 0.95, sy(t) - vn * wv * 0.45); }
      x.lineTo(sx(1), sy(1)); x.closePath();
      const gf = x.createLinearGradient(sx(0.5), sy(0.5), sx(0.5) + sd * wv, sy(0.5)); gf.addColorStop(0, `rgba(${c0},.78)`); gf.addColorStop(0.75, `rgba(${c1},.5)`); gf.addColorStop(1, `rgba(${c1},.12)`);
      x.fillStyle = gf; x.fill();
    }
    // 羽枝：根もとは綿毛、上は羽弁（ところどころ裂け目）
    for (let i = 0; i < 70; i++) {
      const t = 0.06 + 0.92 * (i / 70); if (!down && bpH(k * 50 + i) < 0.06) continue;
      const vane = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.6);
      for (const sd of [-1, 1]) {
        const ln = (sd < 0 ? wl : wr) * vane * (0.85 + 0.25 * bpH(i + sd * 7 + k)), fluffy = down || t < 0.22;
        const ang = (fluffy ? 0.9 : 0.62) - t * 0.25, ex = sx(t) + sd * Math.sin(ang) * ln, ey = sy(t) - Math.cos(ang) * ln * (fluffy ? 0.6 : 1);
        const lit = clamp(0.25 + t * 0.6 + (sd > 0 ? 0.1 : 0), 0, 1);
        const grd = x.createLinearGradient(sx(t), sy(t), ex, ey); grd.addColorStop(0, `rgba(${fluffy ? c1 : c0},${fluffy ? 0.5 : 0.6})`); grd.addColorStop(1, `rgba(${c1},${(fluffy ? 0.22 : 0.5) * lit})`);
        x.strokeStyle = grd; x.lineWidth = fluffy ? 1.3 : 1.2;
        x.beginPath(); x.moveTo(sx(t), sy(t)); x.quadraticCurveTo(sx(t) + sd * ln * 0.45, sy(t) - ln * 0.15 + (fluffy ? 4 * Math.sin(i) : 0), ex, ey); x.stroke();
      }
    }
    // 羽弁の裂け目（数本、すき間を抜く）
    if (!down) { x.globalCompositeOperation = 'destination-out'; x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineWidth = 1.6;
      for (let q = 0; q < 3; q++) { const t = 0.35 + 0.5 * bpH(k * 7 + q), sd = bpH(k * 3 + q) < 0.5 ? -1 : 1, ln = (sd < 0 ? wl : wr) * 1.1; x.beginPath(); x.moveTo(sx(t) + sd * ln * 0.3, sy(t) - ln * 0.12); x.lineTo(sx(t) + sd * ln * 1.05, sy(t) - ln * 0.55); x.stroke(); }
      x.globalCompositeOperation = 'source-over'; }
    // 羽軸（根もとの羽柄は透ける白、先へ細く）
    for (let i = 0; i < 24; i++) { const t0 = i / 24, t1 = (i + 1) / 24; x.strokeStyle = `rgba(250,246,236,${(0.9 - t0 * 0.4).toFixed(2)})`; x.lineWidth = 2.4 * (1 - t0 * 0.85); x.beginPath(); x.moveTo(sx(t0), sy(t0)); x.lineTo(sx(t1), sy(t1)); x.stroke(); }
    BP_FEA[k] = c; return c;
  }
  // 羽を散らす（色の組：kinds）
  function bpFeatherBurst(x, y, n, sz, kinds, up) {
    const s = H() / 800;
    for (let i = 0; i < n; i++) {
      const a = R(0, TAU), sp = R(70, 210) * s;
      BP.feathers.push({ x: x + R(-6, 6) * s, y: y + R(-6, 6) * s, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - R(20, 70) * s * (up || 1), t0: T, life: R(6, 9), L: sz * R(0.55, 1.15), k: kinds[i % kinds.length], rot: R(-0.8, 0.8), sw: R(0, TAU), swf: R(1.4, 2.4), fl: R(0, TAU), flv: R(1.5, 4), tv: R(32, 50) * s });
    }
    while (BP.feathers.length > 60) BP.feathers.shift();
  }
  function bpFeatherStep(dt) {
    const s = H() / 800;
    for (const f of BP.feathers) {
      f.vy += (f.tv - f.vy) * Math.min(1, dt * 1.6); f.vx *= Math.exp(-dt * 1.4);
      f.x += (f.vx + Math.cos(T * f.swf + f.sw) * 26 * s) * dt; f.y += f.vy * dt;
      f.fl += f.flv * dt; f.rot += Math.sin(T * f.swf + f.sw) * dt * 1.6;
    }
    for (let i = BP.feathers.length - 1; i >= 0; i--) if (T - BP.feathers[i].t0 > BP.feathers[i].life) BP.feathers.splice(i, 1);
  }
  function bpFeatherDraw(ctx) {
    for (const f of BP.feathers) {
      const sp = bpFeatherSprite(f.k); if (!sp) continue;
      const e = (T - f.t0) / f.life, a = Math.min(1, (T - f.t0) * 4) * (1 - ease((e - 0.7) / 0.3)), fx = Math.cos(f.fl);
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot + Math.sin(T * f.swf + f.sw) * 0.55); ctx.scale((Math.abs(fx) * 0.65 + 0.35) * (fx < 0 ? -1 : 1), 1);
      ctx.globalAlpha = Math.max(0, a); const hh = f.L, ww = hh * 64 / 150;
      // うすい影を落として、明るい空の前でも、暗い部屋の前でも、羽の形が読めるように
      ctx.shadowColor = 'rgba(20,12,8,.45)'; ctx.shadowBlur = Math.max(2, hh * 0.06); ctx.shadowOffsetY = hh * 0.02;
      ctx.drawImage(sp, -ww / 2, -hh * 0.5, ww, hh); ctx.restore();
    }
  }
  // ---- 小鳥（ルリビタキのような、青い背と、白いおなか、だいだいの脇）。光の筆の点と、細い羽毛の筆致で描く ----
  //   look：こちらを向く（0：横顔、1：正面）。wings：羽を広げる（0〜1）。flap：はばたき（0〜1）
  const BP_BS = []; // 羽毛の筆致（一度だけ決める）
  (function () { for (let i = 0; i < 90; i++) { const a = bpH(i + 500) * TAU, r = Math.sqrt(bpH(i + 600)); BP_BS.push({ x: Math.cos(a) * r * 0.5 + 0.02, y: Math.sin(a) * r * 0.42 + 0.02, l: 0.06 + 0.07 * bpH(i + 700), w: 0.012 + 0.014 * bpH(i + 800), b: (bpH(i + 900) - 0.5) * 0.5 }); } })();
  function bpBird(ctx, x, y, s, look, wings, dir, flap) {
    look = clamp(look || 0, 0, 1); wings = clamp(wings || 0, 0, 1);
    const fl = flap == null ? wings : flap;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir || 1, 1);
    // 足もとの淡い影と、まわりの光
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; bpSoft(ctx, 0, -s * 0.1, s * 1.25, '255,220,170', 0.16); ctx.restore();
    if (wings < 0.5) { ctx.fillStyle = 'rgba(10,6,4,.28)'; ctx.beginPath(); ctx.ellipse(0, s * 0.6, s * 0.5, s * 0.07, 0, 0, TAU); ctx.fill(); }
    // 尾（細い羽を扇に）
    for (let i = 0; i < 5; i++) {
      const an = Math.PI + 0.12 + (i - 2) * 0.07 + 0.1 * wings, L = s * (0.62 + 0.05 * (2 - Math.abs(i - 2)));
      ctx.save(); ctx.translate(-s * 0.38, s * 0.12); ctx.rotate(an);
      const tg = ctx.createLinearGradient(0, 0, L, 0); tg.addColorStop(0, '#2f5d96'); tg.addColorStop(1, 'rgba(70,110,160,.85)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(0, -s * 0.035); ctx.quadraticCurveTo(L * 0.6, -s * 0.06, L, -s * 0.01); ctx.quadraticCurveTo(L * 0.6, s * 0.05, 0, s * 0.035); ctx.fill();
      ctx.strokeStyle = 'rgba(190,220,248,.35)'; ctx.lineWidth = Math.max(0.5, s * 0.008); ctx.beginPath(); ctx.moveTo(s * 0.05, 0); ctx.lineTo(L * 0.95, 0); ctx.stroke();
      ctx.restore();
    }
    const wingShape = (sd, back) => {
      // 肩を軸に、たたんだ羽 → 広げた羽（風切羽が一枚ずつ開く）
      const op = wings * (0.75 + 0.25 * Math.sin(fl * Math.PI)), base = sd < 0 ? -0.15 : 0;
      ctx.save(); ctx.translate(s * (0.02 + base * 0.3), -s * 0.08); ctx.rotate(op * (back ? 1.0 : 2.55) + Math.PI * 0.05); // 広げると、奥の羽は左上へ、手前の羽は右上へ（両側にひらく）
      const n = 6;
      for (let i = n - 1; i >= 0; i--) {
        const fan = (i / (n - 1)), an = Math.PI - 0.2 + fan * (0.3 + op * 0.55), L = s * (0.5 + 0.22 * (1 - fan)) * (0.95 + 0.6 * op), fwid = 1 + 1.15 * op;
        ctx.save(); ctx.rotate(an);
        const fg = ctx.createLinearGradient(0, 0, L, 0); fg.addColorStop(0, back ? '#24456f' : '#3c6fae'); fg.addColorStop(0.7, back ? '#2a4b78' : '#2e5a92'); fg.addColorStop(1, back ? 'rgba(40,70,110,.8)' : 'rgba(46,82,130,.9)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(0, -s * 0.05 * fwid); ctx.quadraticCurveTo(L * 0.55, -s * 0.075 * fwid, L, -s * 0.012); ctx.quadraticCurveTo(L * 0.6, s * 0.05 * fwid, 0, s * 0.045 * fwid); ctx.fill();
        if (!back) { ctx.strokeStyle = 'rgba(200,228,252,.32)'; ctx.lineWidth = Math.max(0.5, s * 0.009); ctx.beginPath(); ctx.moveTo(L * 0.1, -s * 0.04); ctx.quadraticCurveTo(L * 0.55, -s * 0.06, L * 0.97, -s * 0.012); ctx.stroke(); }
        ctx.restore();
      }
      // 雨覆（小さな羽のうろこ。淡い縁）
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
        const px = -s * (0.08 + i * 0.07 + r * 0.03), py = s * (0.01 + r * 0.06), rr = s * (0.07 - r * 0.012);
        const cg = ctx.createRadialGradient(px + rr * 0.3, py - rr * 0.4, 0, px, py, rr * 1.2); cg.addColorStop(0, back ? 'rgba(58,100,150,.7)' : 'rgba(127,178,226,.75)'); cg.addColorStop(0.6, back ? 'rgba(42,76,120,.6)' : 'rgba(63,120,184,.6)'); cg.addColorStop(1, 'rgba(40,80,130,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(px, py, rr * 1.3, rr, -0.3, 0, TAU); ctx.fill();
      }
      // 風切羽の上の、細い羽毛の筆致
      ctx.lineCap = 'round';
      for (let i = 0; i < 14; i++) { const px = -s * (0.04 + 0.3 * bpH(i + 960)), py = s * (0.12 * bpH(i + 980) - 0.03); ctx.strokeStyle = bpH(i + 990) > 0.5 ? 'rgba(170,210,246,.35)' : 'rgba(20,46,90,.3)'; ctx.lineWidth = Math.max(0.5, s * 0.012); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - s * 0.08, py + s * 0.02); ctx.stroke(); }
      ctx.restore();
    };
    if (wings > 0.05) wingShape(-1, true);
    // からだ＋頭（ひとつの形として、層を重ねる）
    const hx = s * lerp(0.3, 0.2, look), hy = -s * 0.28, hr = s * 0.31;
    const body = () => { ctx.beginPath(); ctx.ellipse(0, s * 0.04, s * 0.56, s * 0.47, -0.08, 0, TAU); ctx.moveTo(hx + hr, hy); ctx.arc(hx, hy, hr, 0, TAU); };
    body(); const bg = ctx.createRadialGradient(s * 0.1, s * 0.2, 0, 0, 0, s * 0.7); bg.addColorStop(0, '#f6efdf'); bg.addColorStop(0.6, '#e6dac2'); bg.addColorStop(1, '#bfae90');
    ctx.save(); ctx.shadowColor = 'rgba(70,120,180,.55)'; ctx.shadowBlur = s * 0.1; ctx.fillStyle = bg; ctx.fill(); ctx.restore(); // ふちを、羽毛のようにぼかす
    ctx.save(); body(); ctx.clip();
    // 青い背と頭（境目はにじませる）
    const blue = (bx, by, r, a) => { const g2 = ctx.createRadialGradient(bx, by, 0, bx, by, r); g2.addColorStop(0, `rgba(58,112,186,${a})`); g2.addColorStop(0.55, `rgba(66,124,196,${a * 0.85})`); g2.addColorStop(1, 'rgba(70,130,200,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill(); };
    blue(-s * 0.18, -s * 0.32, s * 0.62, 1); blue(hx + s * 0.02, hy - s * 0.18, s * 0.38, 0.95); blue(-s * 0.4, -s * 0.02, s * 0.32, 0.8);
    // 脇のだいだい（ふんわり）
    const og = ctx.createRadialGradient(-s * 0.06, s * 0.12, 0, -s * 0.06, s * 0.12, s * 0.3); og.addColorStop(0, 'rgba(246,150,70,.85)'); og.addColorStop(1, 'rgba(246,160,80,0)');
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(-s * 0.06, s * 0.12, s * 0.3, 0, TAU); ctx.fill();
    // 細い羽毛の筆致（流れにそって、明るさと色をすこしずつ変える）
    ctx.lineCap = 'round';
    for (const b of BP_BS) {
      const bx = b.x * s * 1.05, by = b.y * s, isBlue = by < -s * 0.04 + bx * 0.25 || bx < -s * 0.3, isOr = !isBlue && Math.hypot(bx + s * 0.06, by - s * 0.12) < s * 0.24;
      ctx.strokeStyle = isBlue ? (b.b > 0 ? 'rgba(150,196,240,.35)' : 'rgba(30,64,120,.3)') : isOr ? 'rgba(255,190,120,.4)' : (b.b > 0 ? 'rgba(255,255,250,.5)' : 'rgba(190,176,150,.3)');
      ctx.lineWidth = Math.max(0.5, b.w * s);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - b.l * s * 0.5, by + b.b * b.l * s, bx - b.l * s, by + b.b * b.l * s * 0.3); ctx.stroke();
    }
    // 白いのどと、目のまわりの白いふち（正面を向くほど、顔の中心へ）
    bpSoft(ctx, hx + s * lerp(0.16, 0.02, look), hy + s * 0.2, s * 0.17, '255,252,244', 0.85);
    // 背から当たる窓の光（ふちの明るみ）
    ctx.globalCompositeOperation = 'lighter';
    const rim = ctx.createLinearGradient(-s * 0.6, -s * 0.7, s * 0.2, s * 0.1); rim.addColorStop(0, 'rgba(255,226,170,.42)'); rim.addColorStop(0.5, 'rgba(255,226,170,.1)'); rim.addColorStop(1, 'rgba(255,230,180,0)');
    ctx.strokeStyle = rim; ctx.lineWidth = s * 0.07; body(); ctx.stroke();
    ctx.restore();
    // ふちの綿毛（形のふちを、やわらかくぼかす）
    ctx.strokeStyle = 'rgba(236,240,250,.28)'; ctx.lineWidth = Math.max(0.5, s * 0.012);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, ex = Math.cos(a) * s * 0.56, ey = s * 0.04 + Math.sin(a) * s * 0.47; ctx.beginPath(); ctx.moveTo(ex * 0.96, ey * 0.96); ctx.lineTo(ex * 1.05 + Math.sin(i * 3) * s * 0.02, ey * 1.05 + s * 0.01); ctx.stroke(); }
    wingShape(1, false);
    // 目（つやのある黒。大きな光と、小さな光）
    const eye = (ex, ey, a) => {
      if (a <= 0.01) return; ctx.globalAlpha = a;
      bpSoft(ctx, ex, ey, s * 0.12, '255,255,255', 0.5);
      const eg = ctx.createRadialGradient(ex - s * 0.015, ey - s * 0.015, 0, ex, ey, s * 0.066); eg.addColorStop(0, '#3a3044'); eg.addColorStop(0.7, '#120e16'); eg.addColorStop(1, '#0a080c');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(ex, ey, s * 0.062, s * 0.068, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(ex - s * 0.02, ey - s * 0.025, s * 0.022, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(ex + s * 0.022, ey + s * 0.02, s * 0.01, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    };
    eye(hx + s * lerp(0.12, 0.1, look), hy - s * 0.02, 1);
    eye(hx + s * lerp(0.3, -0.1, look), hy - s * 0.02, look);
    // くちばし（横顔：前へ、正面：小さく下へ）
    const bx0 = hx + s * lerp(0.28, 0.01, look), by0 = hy + s * lerp(0.04, 0.09, look), bl = s * lerp(0.16, 0.07, look);
    const kg = ctx.createLinearGradient(bx0, by0 - s * 0.04, bx0, by0 + s * 0.04); kg.addColorStop(0, '#4a4040'); kg.addColorStop(1, '#1e1818');
    ctx.fillStyle = kg; ctx.beginPath();
    if (look < 0.5) { ctx.moveTo(bx0, by0 - s * 0.04); ctx.quadraticCurveTo(bx0 + bl * 0.7, by0 - s * 0.02, bx0 + bl, by0 + s * 0.005); ctx.quadraticCurveTo(bx0 + bl * 0.5, by0 + s * 0.03, bx0, by0 + s * 0.035); }
    else { ctx.moveTo(bx0 - s * 0.045, by0 - s * 0.01); ctx.quadraticCurveTo(bx0, by0 - s * 0.03, bx0 + s * 0.045, by0 - s * 0.01); ctx.quadraticCurveTo(bx0 + s * 0.01, by0 + bl * 0.6, bx0, by0 + bl); ctx.quadraticCurveTo(bx0 - s * 0.01, by0 + bl * 0.6, bx0 - s * 0.045, by0 - s * 0.01); }
    ctx.fill(); ctx.fillStyle = 'rgba(255,240,230,.35)'; ctx.beginPath(); ctx.arc(bx0 + bl * 0.2 * (1 - look), by0 - s * 0.015, s * 0.012, 0, TAU); ctx.fill();
    // ほおの淡い桃色
    bpSoft(ctx, hx + s * lerp(0.05, -0.08, look), hy + s * 0.08, s * 0.08, '255,150,160', 0.4); if (look > 0.3) bpSoft(ctx, hx + s * 0.16, hy + s * 0.08, s * 0.08, '255,150,160', 0.4 * look);
    // 足（細い小枝のような、つま先で窓台をつかむ）
    if (wings < 0.6) {
      ctx.strokeStyle = 'rgba(70,52,48,.9)'; ctx.lineWidth = Math.max(0.8, s * 0.03); ctx.lineCap = 'round';
      for (const fx0 of [-0.08, 0.1]) { ctx.beginPath(); ctx.moveTo(fx0 * s, s * 0.44); ctx.lineTo((fx0 - 0.01) * s, s * 0.6); ctx.moveTo((fx0 - 0.07) * s, s * 0.61); ctx.lineTo((fx0 + 0.07) * s, s * 0.61); ctx.stroke(); }
    }
    ctx.restore();
  }
  // ---- 不気味な大きな手（陰影とにじみで描く。輪郭の線は引かない） ----
  //   s：大きさ、rot：向き、grip：にぎる（0〜1）、o.palm：手のひらを見せる、o.back：窓の光を背にする（影の手、ふちだけ光る）
  let bpHC = null, bpHR = null;
  function bpHandGeo(s, grip) {
    // 指ごと：つけ根の位置、長さ、向き、太さ、ひらいた時の自然な曲がり（指は一本ずつ少しずつ違う）
    const FG = [[-0.3, 0.6, -0.95, 0.092, 0.3], [-0.17, 0.92, -0.2, 0.07, 0.07], [-0.03, 1.02, -0.04, 0.072, 0.05], [0.11, 0.95, 0.1, 0.068, 0.08], [0.24, 0.74, 0.27, 0.058, 0.11]];
    return FG.map(([bx, ln, a0, wd, cu], i) => {
      const L = s * ln, segs = i === 0 ? [0.48, 0.3, 0.22] : [0.44, 0.31, 0.25], by0 = i === 0 ? 0.42 : 0.2 + 0.03 * Math.abs(i - 2.2), pts = [[s * bx, s * by0]]; let ang = a0 * (1 - grip) + (i === 0 ? 0.5 : 0.15) * grip, px0 = s * bx, py0 = s * by0;
      for (let k = 0; k < 3; k++) { ang += grip * (i === 0 ? 0.5 : 0.85) + cu * (k ? 1 : 0.4) * (i === 0 ? 1 : 1 - 0.3 * k) + 0.04 * Math.sin(i * 3 + k); px0 += Math.sin(ang) * L * segs[k]; py0 -= Math.cos(ang) * L * segs[k]; pts.push([px0, py0]); }
      return { pts, w: s * wd };
    });
  }
  function bpHandSil(x, s, F) {
    // 手のひら＋手首
    x.beginPath(); x.moveTo(-s * 0.19, s * 1.5); x.bezierCurveTo(-s * 0.22, s * 1.05, -s * 0.5, s * 0.78, -s * 0.4, s * 0.4); x.bezierCurveTo(-s * 0.34, s * 0.2, -s * 0.24, s * 0.1, -s * 0.1, s * 0.12); x.quadraticCurveTo(s * 0.12, s * 0.06, s * 0.33, s * 0.18);
    x.bezierCurveTo(s * 0.44, s * 0.5, s * 0.36, s * 0.95, s * 0.23, s * 1.5); x.closePath(); x.fill();
    // 指（関節でふくらみ、先が細い）
    const TP = [1.22, 0.98, 0.84, 0.62];
    for (const f of F) {
      const P = f.pts, L0 = [], R0 = [];
      for (let k = 0; k < 4; k++) {
        const a = P[Math.max(0, k - 1)], b = P[Math.min(3, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl, ww = f.w * TP[k] * (k === 1 || k === 2 ? 1.04 : 1);
        L0.push([P[k][0] + nx * ww, P[k][1] + ny * ww]); R0.push([P[k][0] - nx * ww, P[k][1] - ny * ww]);
      }
      x.beginPath(); x.moveTo(L0[0][0], L0[0][1]); for (let k = 1; k < 4; k++) x.lineTo(L0[k][0], L0[k][1]);
      const tp = P[3], tq = P[2], ta = Math.atan2(tp[1] - tq[1], tp[0] - tq[0]);
      x.arc(tp[0], tp[1], f.w * TP[3], ta + Math.PI / 2, ta - Math.PI / 2, true);
      for (let k = 3; k >= 0; k--) x.lineTo(R0[k][0], R0[k][1]); x.closePath(); x.fill();
    }
  }
  function bpHand(ctx, x, y, s, rot, grip, palm, back) {
    // 下書きの大きさ（大きな手は、粗く描いて引きのばす：にじんだ近さになる）
    const rs = Math.min(s, 320), k = rs / s, cw = Math.ceil(2.3 * rs) + 4, ch = Math.ceil(3.2 * rs) + 4, ox = cw / 2, oy = 1.62 * rs;
    if (!bpHC) { bpHC = D.createElement('canvas'); bpHR = D.createElement('canvas'); }
    if (!bpHC.getContext) return;
    for (const c of [bpHC, bpHR]) { if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } }
    const o = bpHC.getContext('2d'), r = bpHR.getContext('2d'); if (!o || !r) return;
    const F = bpHandGeo(rs, grip);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, cw, ch);
    o.translate(ox, oy); o.fillStyle = '#fff'; bpHandSil(o, rs, F);
    // 肌：青白く、手首は闇に溶ける
    o.globalCompositeOperation = 'source-in';
    const sk = o.createLinearGradient(0, -rs * 1.3, 0, rs * 1.5);
    if (back) { sk.addColorStop(0, '#3a3532'); sk.addColorStop(0.5, '#24201e'); sk.addColorStop(1, '#070505'); }
    else { sk.addColorStop(0, '#a49c92'); sk.addColorStop(0.45, '#8a837a'); sk.addColorStop(0.8, '#4e4844'); sk.addColorStop(1, '#0c0909'); }
    o.fillStyle = sk; o.fillRect(-ox, -oy, cw, ch);
    o.globalCompositeOperation = 'source-atop';
    // 指の丸み：指ごとに、横切る向きの明暗
    for (const f of F) {
      const P = f.pts;
      for (let kk = 0; kk < 3; kk++) {
        const a = P[kk], b = P[kk + 1], dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl * f.w * 1.15, ny = dx / dl * f.w * 1.15, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const g = o.createLinearGradient(mx - nx, my - ny, mx + nx, my + ny);
        g.addColorStop(0, 'rgba(10,8,8,.55)'); g.addColorStop(0.3, 'rgba(10,8,8,0)'); g.addColorStop(0.55, back ? 'rgba(255,240,220,.04)' : 'rgba(236,226,210,.2)'); g.addColorStop(0.75, 'rgba(10,8,8,0)'); g.addColorStop(1, 'rgba(10,8,8,.6)');
        o.strokeStyle = g; o.lineCap = 'round'; o.lineWidth = f.w * 2.4; o.beginPath(); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); o.stroke();
      }
      // 関節の影としわ（細く、強弱のある短い筆致）
      for (let kk = 1; kk < 3; kk++) {
        const [jx, jy] = P[kk], [ax, ay] = P[kk - 1], an = Math.atan2(jy - ay, jx - ax) + Math.PI / 2;
        const jg = o.createRadialGradient(jx, jy, 0, jx, jy, f.w * 1.3); jg.addColorStop(0, back ? 'rgba(0,0,0,.2)' : 'rgba(40,30,30,.28)'); jg.addColorStop(1, 'rgba(40,30,30,0)'); o.fillStyle = jg; o.fillRect(jx - f.w * 1.3, jy - f.w * 1.3, f.w * 2.6, f.w * 2.6);
        for (let q = 0; q < 3; q++) { const d = (q - 1) * f.w * 0.28, cxx = jx + Math.cos(an - Math.PI / 2) * d, cyy = jy + Math.sin(an - Math.PI / 2) * d; o.strokeStyle = `rgba(30,20,20,${(0.38 - Math.abs(q - 1) * 0.12).toFixed(2)})`; o.lineWidth = Math.max(0.6, rs * (0.006 - Math.abs(q - 1) * 0.002)); o.beginPath(); o.moveTo(cxx + Math.cos(an) * f.w * 0.7, cyy + Math.sin(an) * f.w * 0.7); o.quadraticCurveTo(cxx + Math.cos(an - 0.4) * f.w * 0.05, cyy + Math.sin(an - 0.4) * f.w * 0.05, cxx - Math.cos(an) * f.w * 0.65, cyy - Math.sin(an) * f.w * 0.65); o.stroke(); }
      }
      // 爪（黒ずんだ、長い爪。つやの細い光）
      if (!palm) {
        const [tx, ty] = P[3], [qx, qy] = P[2], na = Math.atan2(ty - qy, tx - qx), nxp = tx - Math.cos(na) * f.w * 0.3, nyp = ty - Math.sin(na) * f.w * 0.3;
        o.fillStyle = 'rgba(26,18,20,.92)'; o.beginPath(); o.ellipse(nxp, nyp, f.w * 0.75, f.w * 0.42, na, 0, TAU); o.fill();
        o.strokeStyle = 'rgba(230,220,210,.35)'; o.lineWidth = Math.max(0.5, f.w * 0.12); o.beginPath(); o.ellipse(nxp, nyp, f.w * 0.5, f.w * 0.22, na, Math.PI * 1.1, Math.PI * 1.6); o.stroke();
      }
    }
    // 手のひら：中央のくぼみ、しわ（生命線・頭脳線・感情線）、つけ根のふくらみ
    if (palm) {
      const cg = o.createRadialGradient(0, rs * 0.55, 0, 0, rs * 0.55, rs * 0.4); cg.addColorStop(0, 'rgba(30,24,24,.35)'); cg.addColorStop(1, 'rgba(30,24,24,0)'); o.fillStyle = cg; o.fillRect(-rs, -rs * 0.2, rs * 2, rs * 1.5);
      const hg = o.createRadialGradient(-rs * 0.2, rs * 0.85, 0, -rs * 0.2, rs * 0.85, rs * 0.3); hg.addColorStop(0, 'rgba(220,206,190,.22)'); hg.addColorStop(1, 'rgba(220,206,190,0)'); o.fillStyle = hg; o.fillRect(-rs, 0, rs * 2, rs * 1.5);
      const lines = [[[-0.3, 0.42], [0, 0.3], [0.3, 0.46]], [[-0.32, 0.62], [-0.02, 0.5], [0.26, 0.7]], [[0.16, 1.05], [-0.18, 0.75], [-0.28, 0.36]]];
      for (const [a, b, c] of lines) for (let q = 0; q < 3; q++) { o.strokeStyle = `rgba(36,24,24,${(0.45 - q * 0.13).toFixed(2)})`; o.lineWidth = Math.max(0.7, rs * (0.012 - q * 0.003)); o.beginPath(); o.moveTo(a[0] * rs, a[1] * rs + q * rs * 0.006); o.quadraticCurveTo(b[0] * rs, b[1] * rs + q * rs * 0.008, c[0] * rs, c[1] * rs + q * rs * 0.004); o.stroke(); }
      for (let q = 0; q < 26; q++) { const px = (bpH(q + 300) - 0.5) * rs * 0.6, py = rs * (0.3 + 0.8 * bpH(q + 330)); o.strokeStyle = 'rgba(40,30,30,.16)'; o.lineWidth = Math.max(0.5, rs * 0.004); o.beginPath(); o.moveTo(px, py); o.lineTo(px + rs * 0.05 * (bpH(q + 360) - 0.5), py + rs * 0.04); o.stroke(); }
    } else {
      // 手の甲の、浮いた骨と血管（淡く）
      for (const [a0, b0] of [[-0.12, -0.16], [0.02, -0.02], [0.15, 0.12]]) { o.strokeStyle = back ? 'rgba(0,0,0,.25)' : 'rgba(60,70,84,.28)'; o.lineWidth = Math.max(0.8, rs * 0.018); o.beginPath(); o.moveTo(rs * a0 * 0.6, rs * 1.2); o.bezierCurveTo(rs * (a0 + 0.06), rs * 0.8, rs * (b0 - 0.04), rs * 0.5, rs * b0, rs * 0.24); o.stroke(); }
    }
    // ふちを内側から沈める（形の丸み）：周りの闇を、内側へ少しにじませる
    const eg = o.createRadialGradient(0, rs * 0.3, rs * 0.3, 0, rs * 0.3, rs * 1.4); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(0,0,0,.5)'); o.fillStyle = eg; o.fillRect(-ox, -oy, cw, ch);
    // ふちの光（光の側にずらした形との差）
    r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, cw, ch);
    r.translate(ox, oy); r.fillStyle = '#fff'; bpHandSil(r, rs, F);
    r.globalCompositeOperation = 'destination-out'; r.translate(rs * 0.012, rs * (back ? 0.022 : 0.015)); bpHandSil(r, rs, F);
    r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = back ? 'rgba(255,224,170,1)' : 'rgba(255,222,186,.55)'; r.fillRect(0, 0, cw, ch);
    // ふちの光は均一な線にしない：指先ほど明るく、手首へ消え、ところどころ途切れる
    r.globalCompositeOperation = 'destination-in'; r.translate(ox, oy);
    const rg = r.createLinearGradient(0, -rs * 1.2, 0, rs * 1.2); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.45, 'rgba(0,0,0,.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); r.fillStyle = rg; r.fillRect(-ox, -oy, cw, ch);
    r.globalCompositeOperation = 'destination-out';
    for (let q = 0; q < 9; q++) { const f = F[q % 5], P = f.pts, t = 0.3 + 0.5 * bpH(q + 1400), kq = Math.min(2, Math.floor(t * 3)), a = P[kq], b = P[kq + 1], fr = t * 3 - kq, gx = lerp(a[0], b[0], fr), gy = lerp(a[1], b[1], fr), gr = f.w * (1.2 + bpH(q + 1410)); const gg = r.createRadialGradient(gx, gy, 0, gx, gy, gr); gg.addColorStop(0, 'rgba(0,0,0,.85)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); r.fillStyle = gg; r.fillRect(gx - gr, gy - gr, gr * 2, gr * 2); }
    // 画面へ：やわらかな影 → 手 → ふちの光（にじむ）
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const sc = s / rs;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = s * 0.12; ctx.shadowOffsetY = s * 0.04;
    ctx.drawImage(bpHC, -ox * sc, -oy * sc, cw * sc, ch * sc); ctx.restore();
    const big = s > 320 ? Math.min(1, (s - 320) / 500) : 0;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (back ? 0.5 : 0.35) * (1 - 0.45 * big);
    ctx.shadowColor = back ? 'rgba(255,190,130,.8)' : 'rgba(255,210,170,.5)'; ctx.shadowBlur = s * (0.07 + 0.05 * big);
    ctx.drawImage(bpHR, -ox * sc, -oy * sc, cw * sc, ch * sc);
    // ふちのまわりに漂う光の粒（指の光の当たる側）
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const f = F[i % 5], P = f.pts, kq = 1 + (i % 3), [px, py] = P[kq], dd = f.w * (1.4 + 1.4 * bpH(i + 1200)); bpSoft(ctx, (px - dd) * sc, (py - dd * 0.4) * sc, (1.5 + 2.5 * bpH(i + 1210)) * sc * rs / 200, '255,214,160', (back ? 0.35 : 0.2) * (0.5 + 0.5 * Math.sin(T * 1.7 + i))); }
    ctx.restore();
  }
  // ---- 最後：倒れた絵のうしろの窓辺に小鳥。窓の外の手。こちらへ飛んでくる手 ----
  //   時刻（BP.pt）：0.3 きしむ／0.8〜2.9 絵が倒れる／3.6 小鳥が来る／5.0 窓辺／5.4 こちらを見る／6.4 羽を広げる
  //                 6.9 窓の外から手／7.4 つかむ（羽が散る）／7.6〜8.3 引きこむ／8.8 手が飛んでくる／9.5 貼りつく／暗くなる
  const BPF = { land: 5.0, look: 5.4, spread: 6.4, hand: 6.9, grip: 7.4, pull: 7.6, fly: 8.8, slap: 9.5, choose: 11.6 };
  function bpFinale(ctx) {
    const e = BP.pt, w = bpWinRect(), bs = Math.max(w.w * 0.17, Math.min(w.w * 0.26, w.h * 0.12)), sill = { x: w.x0 + w.w * 0.44, y: w.y1 };
    if (e > 3.6 && e < BPF.pull + 0.8) {
      const k = ease((e - 3.6) / (BPF.land - 3.6));
      let bx = lerp(w.x0 + w.w * 0.86, sill.x, k), by = lerp(w.y0 + w.h * 0.18, sill.y - bs * 0.62, k) - Math.sin(k * Math.PI) * w.h * 0.12;
      const hop = e > BPF.land && e < BPF.land + 0.35 ? Math.sin((e - BPF.land) / 0.35 * Math.PI) * bs * 0.12 : 0;
      const bob = e > BPF.look + 0.2 && e < BPF.spread ? Math.abs(Math.sin((e - BPF.look) * 5)) * bs * 0.04 : 0;
      by -= hop + bob;
      const look = ease((e - BPF.look) / 0.45), spread = e > BPF.spread ? ease((e - BPF.spread) / 0.6) : 0;
      const flying = k < 1, wings = flying ? 0.55 + 0.45 * Math.abs(Math.sin(T * 15)) : spread * (e > BPF.grip ? 1 - ease((e - BPF.grip) / 0.25) * 0.5 : 1);
      const sz = bs * lerp(0.4, 1, ease(k * 1.15));
      const pull = e > BPF.pull ? ease((e - BPF.pull) / 0.7) : 0; by += pull * w.h * 0.9;
      ctx.save(); if (pull > 0) { ctx.beginPath(); ctx.rect(w.x0, 0, w.w, sill.y + 1); ctx.clip(); }
      bpBird(ctx, bx, by, sz, look * (1 - pull), wings, -1, flying ? Math.abs(Math.sin(T * 15)) : spread); ctx.restore();
      if (e > BPF.grip && !BP.fx.feaBurst) { BP.fx.feaBurst = 1; bpFeatherBurst(bx, by - bs * 0.1, 18, bs * 1.35, [0, 1, 2, 3, 4, 5]); }
    }
    if (e > BPF.hand && e < BPF.pull + 0.8) {
      const up = e < BPF.grip - 0.15 ? ease((e - BPF.hand) / (BPF.grip - 0.15 - BPF.hand)) : e < BPF.pull ? 1 : 1 - ease((e - BPF.pull) / 0.7);
      const grip = e > BPF.grip - 0.1 ? ease((e - BPF.grip + 0.1) / 0.25) : 0, hs = bs * 2.12;
      ctx.save(); ctx.beginPath(); ctx.rect(w.x0, w.y0, w.w, w.h); ctx.clip();
      bpHand(ctx, sill.x + bs * 0.05, sill.y + hs * 1.4 - up * hs * 1.55, hs, 0.08, grip, false, true);
      ctx.restore();
    }
    if (!reduce && e > BPF.fly) {
      const k = ease(Math.min(1, (e - BPF.fly) / (BPF.slap - BPF.fly))), sz = lerp(Math.min(W(), H()) * 0.06, Math.max(W(), H()) * 0.6, Math.pow(k, 2.2));
      const sq = e > BPF.slap ? Math.min(1, (e - BPF.slap) / 0.14) : 0, sx = lerp(W() * 1.05, W() * 0.5, k), sy = lerp(H() * 1.1, H() * 0.42, k);
      ctx.save(); ctx.translate(sx, sy); ctx.scale(1 + sq * 0.07, 1 - sq * 0.06); bpHand(ctx, 0, -sz * 0.2, sz, -0.25 * (1 - k) + 0.06, 0, true, true); ctx.restore();
    }
    const bk = ease((e - (reduce ? BPF.fly : BPF.slap + 0.1)) / (reduce ? 1.6 : 1.1));
    if (bk > 0) { ctx.fillStyle = `rgba(0,0,0,${bk.toFixed(3)})`; ctx.fillRect(0, 0, W(), H()); }
  }
  // ---- 小鳥を4回助けたあと：絵の中の人がこちらへ歩いてきて、絵から抜け出し、さらに近づいて、真っ暗になる ----
  //   BP.fw：歩きはじめの位置（絵の座標 x, y と高さ h）。'after'：絵の中を歩く（6.5秒）→ 'emerge'：抜け出して近づく（4.6秒）→ 'end'
  const BP_WALK = 6.5, BP_EMERGE = 4.6;
  function bpWalkQ(t) { const f = BP.fw, p = ease(t / BP_WALK), pp = Math.pow(p, 1.5); return [lerp(f.x, 0.02, p), lerp(f.y, -0.27, pp), lerp(f.h, 0.56, pp)]; }
  // 2D の人影（u：足もと0〜頭1。シェーダーの figM と同じ形）。ph：歩く位相
  function bpFigure(ctx, cx, fy, hh, ph, a) {
    if (a <= 0.003 || hh <= 1) return;
    const u = (x, y) => [cx + x * hh, fy - y * hh];
    ctx.save(); ctx.globalAlpha = a;
    const sw = Math.sin(ph) * 0.04, bob = Math.abs(Math.cos(ph)) * 0.006;
    const M = (x, y) => { const [px, py] = u(x, y + bob); ctx.moveTo(px, py); }, Lt = (x, y) => { const [px, py] = u(x, y + bob); ctx.lineTo(px, py); };
    const Q = (x1, y1, x, y) => { const [a1, b1] = u(x1, y1 + bob), [a2, b2] = u(x, y + bob); ctx.quadraticCurveTo(a1, b1, a2, b2); };
    const shape = () => {
      ctx.beginPath();
      // 外套：なで肩から、すこしくびれて、すそは広がり、ほつれている
      M(-0.034, 0.835); Q(-0.06, 0.8, -0.118, 0.765); Q(-0.142, 0.74, -0.128, 0.66); Q(-0.1, 0.52, -0.112, 0.4); Q(-0.13, 0.25, -0.152, 0.11);
      for (let i = 0; i <= 8; i++) { const x = -0.152 + i * 0.038, y = 0.1 + 0.014 * Math.sin(i * 2.3 + ph * 0.5) - (i % 2) * 0.012; Lt(x, y); }
      Q(0.13, 0.25, 0.112, 0.4); Q(0.1, 0.52, 0.128, 0.66); Q(0.142, 0.74, 0.118, 0.765); Q(0.06, 0.8, 0.034, 0.835); ctx.closePath();
      // 頭（すこし前へかしぐ、顔のない楕円）
      const [hx, hy] = u(0.012, 0.905 + bob); ctx.moveTo(hx + 0.068 * hh, hy); ctx.ellipse(hx, hy, 0.068 * hh, 0.088 * hh, 0.08, 0, TAU, true); // 向きをそろえる（重なりに穴があかないように）
      M(-0.03, 0.87); Lt(-0.03, 0.8); Lt(0.03, 0.8); Lt(0.03, 0.87); ctx.closePath();
      // 長すぎる腕：肩から膝の下まで、細く垂れ、先に長い指
      for (const sd of [-1, 1]) {
        const swing = sd * 0.012 * Math.sin(ph + sd);
        if (sd > 0) { M(0.112, 0.75); Q(0.162, 0.5, 0.15 + swing, 0.2); Lt(0.168 + swing, 0.2); Q(0.182, 0.5, 0.138, 0.76); }
        else { M(-0.138, 0.76); Q(-0.182, 0.5, -0.168 + swing, 0.2); Lt(-0.15 + swing, 0.2); Q(-0.162, 0.5, -0.112, 0.75); }
        ctx.closePath();
        for (let f = 0; f < 4; f++) {
          const fx = sd * (0.148 + f * 0.007) + swing, ty0 = 0.11 + f * 0.008;
          if (sd > 0) { M(fx, 0.205); Q(fx + 0.004, 0.16, fx + 0.002 + f * 0.004, ty0); Lt(fx + 0.006 + f * 0.004, ty0 + 0.002); Q(fx + 0.01, 0.16, fx + 0.006, 0.205); }
          else { M(fx - 0.006, 0.205); Q(fx - 0.01, 0.16, fx - 0.006 - f * 0.004, ty0 + 0.002); Lt(fx - 0.002 - f * 0.004, ty0); Q(fx - 0.004, 0.16, fx, 0.205); }
          ctx.closePath();
        }
      }
      // 脚（歩く）
      for (const sd of [-1, 1]) { const lx = sd * 0.045 + (sd > 0 ? -sw : sw); M(sd * 0.045 - 0.022, 0.13); Lt(lx - 0.018, 0.0); Lt(lx + 0.018, 0.0); Lt(sd * 0.045 + 0.022, 0.13); ctx.closePath(); }
    };
    // 煙のようににじむ外側 → 体（深い黒に、かすかな茶）→ 絵画灯の光が頭と肩のふちに
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = Math.min(60, hh * 0.05); ctx.fillStyle = 'rgba(4,3,3,.6)'; shape(); ctx.fill(); ctx.restore();
    const [, ty] = u(0, 1), [, by2] = u(0, 0);
    const g = ctx.createLinearGradient(0, ty, 0, by2); g.addColorStop(0, '#17110e'); g.addColorStop(0.45, '#0c0807'); g.addColorStop(1, '#040202');
    ctx.fillStyle = g; shape(); ctx.fill();
    ctx.save(); shape(); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) { const x0 = (bpH(i + 400) - 0.5) * 0.24, y0 = 0.12 + 0.72 * bpH(i + 420), [px, py] = u(x0, y0); ctx.strokeStyle = `rgba(120,96,80,${(0.04 + 0.05 * bpH(i + 440)).toFixed(3)})`; ctx.lineWidth = Math.max(0.6, hh * 0.005); ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + hh * 0.006, py + hh * 0.06, px + hh * 0.002, py + hh * 0.13); ctx.stroke(); }
    const [lx, ly] = u(-0.05, 1.12); const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, hh * 0.42); lg.addColorStop(0, 'rgba(255,196,136,.09)'); lg.addColorStop(1, 'rgba(255,196,136,0)'); ctx.fillStyle = lg; ctx.fillRect(lx - hh * 0.42, ly - hh * 0.42, hh * 0.84, hh * 0.84);
    ctx.restore();
    // ほどけていく闇（外套のふちから、細い煙が上へ）
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 14; i++) {
      const sd = i % 2 ? 1 : -1, y0 = 0.15 + 0.6 * bpH(i + 460), x0 = sd * (0.13 + 0.03 * bpH(i + 470)), rise = ((T * 0.25 + bpH(i + 480)) % 1);
      const [px, py] = u(x0 + sd * rise * 0.05, y0 + rise * 0.12);
      const rr = hh * (0.02 + 0.025 * rise); const sg = ctx.createRadialGradient(px, py, 0, px, py, rr); sg.addColorStop(0, `rgba(6,4,4,${(0.35 * (1 - rise)).toFixed(3)})`); sg.addColorStop(1, 'rgba(6,4,4,0)'); ctx.fillStyle = sg; ctx.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
    ctx.restore();
  }
  function bpAfterDraw(ctx) {
    const ph = BP.phase;
    if (ph === 'after') bpFreeDraw(ctx);
    if (ph !== 'emerge') return;
    const e = BP.pt, [qx, qy, qh] = bpWalkQ(BP_WALK), FW = bpFW(), z = 1 + BP.zoom;
    const [fx0, fy0] = bpPx(qx * FW / 0.42, qy), h0 = qh * H() * z;
    const k = Math.pow(e / BP_EMERGE, 1.7), grow = Math.exp(k * 2.0) - 1; // 近づくほど急に大きく
    const hh = h0 * (1 + grow * 1.35), cx = lerp(fx0, W() / 2, ease(e / 2.5)), fy = fy0 + (hh - h0) * 0.82;
    const r = bpInner(), clipK = ease((e - 0.25) / 0.9);
    // 抜け出す瞬間：はじめは絵の中だけ、やがて額をこえる（越えるところに、金の粉と絵具のしずく）
    ctx.save();
    if (clipK < 1) { ctx.beginPath(); ctx.rect(r.x0 - (r.x0) * clipK, r.y0 - r.y0 * clipK, r.w + (W() - r.w) * clipK, r.h + (H() - r.h) * clipK); ctx.clip(); }
    bpFigure(ctx, cx, fy, hh, R3.figPh, 1);
    ctx.restore();
    if (e > 0.5 && e < 2.4 && !BP.fx['emd' + Math.floor(e * 4)]) {
      BP.fx['emd' + Math.floor(e * 4)] = 1; const s = H() / 800;
      for (let i = 0; i < 4; i++) BP.drops.push({ x: cx + R(-0.12, 0.12) * hh, y: Math.min(r.y1, fy) + R(-4, 4) * s, vx: R(-14, 14) * s, vy: R(10, 40) * s, t0: T, r: R(1.6, 3.4) * s, col: Math.random() < 0.6 ? '40,26,20' : '200,160,90' });
    }
    // 画面がゆっくり暗くなる（人影の外套の闇に、のまれるように）
    const dk = ease((e - 1.6) / (BP_EMERGE - 1.6));
    if (dk > 0) { ctx.fillStyle = `rgba(0,0,0,${dk.toFixed(3)})`; ctx.fillRect(0, 0, W(), H()); }
  }
  // ---- 暗転のあとの言葉と、戻る系のボタン ----
  //   'end' に入ると、戻る系のボタン（← 吉岡美術館・English・最初から・トップへ）を隠す（body.bp-lock）。
  //   1.2秒：「あなたは誰かを助けられる」 → 7秒で消える → 10.4秒：「あなたは　自分を助けた？」 → 11.8秒：戻る系が戻る。
  //   戻れない時間は必ず有限：(1) 絵の時間（BP.pt）で 11.8 秒、(2) 動きが止まっても、実時間の setTimeout で 14 秒、
  //   (3) タブを戻したとき・画面に触れたとき・キーを押したときに実時間が 14 秒をこえていれば、(4)「動きを止める」を押したらすぐ、戻す。
  const BPE = { m1: 1.2, m1off: 7.0, m2: 10.4, open: 11.8, wall: 14000 };
  let bpEndBox = null, bpEndTimer = 0;
  function bpEndBuild() {
    if (bpEndBox) return;
    bpEndBox = D.createElement('div'); bpEndBox.id = 'bpEnd';
    const p1 = D.createElement('p'); p1.className = 'bp-m1'; p1.setAttribute('role', 'status'); p1.setAttribute('aria-live', 'polite');
    const p2 = D.createElement('p'); p2.className = 'bp-m2'; p2.setAttribute('role', 'status'); p2.setAttribute('aria-live', 'polite');
    const a = D.createElement('a'); a.className = 'bp-top'; a.href = EN ? '../index.en.html' : '../index.html'; a.textContent = L('トップへ', 'Back to the top'); a.hidden = true;
    bpEndBox.appendChild(p1); bpEndBox.appendChild(p2); bpEndBox.appendChild(a); B.appendChild(bpEndBox);
    bpEndBox.p1 = p1; bpEndBox.p2 = p2; bpEndBox.a = a;
  }
  function bpLock(on) {
    BP.locked = !!on; B.classList.toggle('bp-lock', !!on);
    if (on) { BP.lockWall = (window.performance && performance.now) ? performance.now() : Date.now(); clearTimeout(bpEndTimer); bpEndTimer = setTimeout(() => bpEndFinish(), BPE.wall); }
    else { clearTimeout(bpEndTimer); bpEndTimer = 0; }
  }
  function bpEndStage(n) {
    bpEndBuild(); const bx = bpEndBox;
    if (n >= 1 && !bx.p1.textContent) { bx.p1.textContent = L('あなたは誰かを助けられる', 'You can help someone.'); bx.p1.classList.add('on'); bpEmit('msg', 1); }
    if (n >= 1.5) bx.p1.classList.remove('on');
    if (n >= 2 && !bx.p2.textContent) { bx.p2.textContent = L('あなたは　自分を助けた？', 'And you — did you help yourself?'); bx.p2.classList.add('on'); bpEmit('msg', 2); }
  }
  function bpEndFinish() {
    if (!BP.locked && BP.endDone) return;
    bpEndBuild(); bpEndStage(1.5); bpEndStage(2);
    BP.endDone = true; bpLock(false);
    bpEndBox.a.hidden = false; bpEndBox.classList.add('open');
    setTimeout(() => { try { bpEndBox.a.focus(); } catch (e) { } }, 300);
  }
  function bpEndClear() {
    bpLock(false); BP.endDone = false;
    if (!bpEndBox) return;
    bpEndBox.className = ''; bpEndBox.p1.textContent = ''; bpEndBox.p2.textContent = ''; bpEndBox.p1.classList.remove('on'); bpEndBox.p2.classList.remove('on'); bpEndBox.a.hidden = true;
  }
  function bpLockCheck() { if (BP.locked) { const now = (window.performance && performance.now) ? performance.now() : Date.now(); if (now - BP.lockWall >= BPE.wall) bpEndFinish(); } }
  {
    D.addEventListener('visibilitychange', bpLockCheck);
    ['pointerdown', 'keydown'].forEach((t) => D.addEventListener(t, bpLockCheck, true));
    const pb = $('pause'); if (pb) pb.addEventListener('click', () => { if (BP.locked) bpEndFinish(); });
  }
  // ---- 「小鳥を助ける」：絵の隅の小鳥を、絵の中の人が来る前に、絵の外へ逃がす（4回） ----
  const BP_CORNER = [[0.1, 0.84, 1], [0.9, 0.82, -1], [0.11, 0.58, 1], [0.89, 0.62, -1]];
  function bpGameStart(round) {
    const c = BP_CORNER[round % 4];
    BP.game = { round, cu: c[0], cv: c[1], dir: c[2], px: null, py: null, drag: null, t0: T, dur: [9, 7.5, 6.2, 5.2][round] || 5, fail: -1, ok: -1, flyX: 0, flyY: 0 };
    showNotice(L(`絵の中の人が来る前に、隅の小鳥を指で絵の外へ逃がしてください（${round + 1}/4）。「絵を押す」でも逃がせます。`, `Before the figure in the painting reaches it, drag the little bird in the corner out of the painting (${round + 1}/4). “Press the painting” also frees it.`), 7000);
    bpEmit('round', round + 1);
  }
  function bpBirdPos() { const g = BP.game, r = bpInner(); if (g.px != null) return [g.px, g.py]; return [r.x0 + r.w * g.cu, r.y0 + r.h * g.cv]; }
  function bpGameStep(dt) {
    const g = BP.game; if (!g) return;
    const FW = bpFW(), k = clamp((T - g.t0) / g.dur, 0, 1), q3 = BP.q3;
    // 鳥の位置（絵の座標 lq：x −0.42〜0.42、y −0.3〜0.3）
    const tqx = (g.cu - 0.5) * 2 * 0.42, tqy = (0.5 - g.cv) * 2 * 0.3;
    const sx = g.dir * 0.28, sy = 0.025;
    if (g.fail < 0 && g.ok < 0 && !g.drag) { R3.figPh += dt * 4.6; }
    const kk = g.ok >= 0 ? clamp((T - g.t0) / g.dur, 0, 1) : k;
    q3[0] = lerp(sx, tqx + g.dir * 0.05, kk); q3[1] = lerp(sy, tqy - 0.012, kk); q3[2] = lerp(0.07, 0.17 + 0.12 * (0.5 - tqy / 0.6) * 0.6, kk);
    q3[3] = ease((T - g.t0) / 1.2) * (g.ok >= 0 ? (BP.saved >= 4 ? 1 : 1 - ease((T - g.ok) / 1.2)) : g.fail >= 0 ? 1 - ease((T - g.fail - 1.2) / 1) : 1); // 4回目は、人は消えずに、こちらへ来る
    if (g.fail < 0 && g.ok < 0 && k >= 1) {
      g.fail = T; g.drag = null; const [bx, by] = bpBirdPos();
      bpFeatherBurst(bx, by, 9, bpInner().w * 0.05, [0, 2, 3, 4], 0.6);
      showNotice(L('間に合わなかった。もう一度。', 'Too late. Once more.'), 3000); bpEmit('caught');
    }
    if (g.fail >= 0 && T - g.fail > 2.6) bpGameStart(g.round);
    if (g.ok >= 0 && T - g.ok > 1.7) {
      if (BP.saved >= 4) { BP.freeBird = { x: g.flyX, y: g.flyY, t0: T }; BP.fw = { x: BP.q3[0], y: BP.q3[1], h: BP.q3[2] }; bpPhase('after'); BP.sky = 0; bpEmit('free'); showNotice(L('小鳥は、さえずりながら、絵の中の青空へ飛んでいきました。', 'Singing, the little bird flew away into the blue sky inside the painting.'), 9000); }
      else bpGameStart(g.round + 1);
    }
  }
  function bpGameDraw(ctx) {
    const g = BP.game; if (!g) return;
    const r = bpInner(), bs = r.w * 0.06;
    if (g.fail >= 0) return;
    if (g.ok >= 0) { const e = T - g.ok, x = g.flyX + e * W() * 0.28 * (g.flyX < W() / 2 ? -1 : 1), y = g.flyY - e * H() * 0.32 - Math.sin(e * 6) * 6; bpBird(ctx, x, y, bs, 1, Math.abs(Math.sin(T * 19)), g.flyX < W() / 2 ? -1 : 1); return; }
    const [bx, by] = bpBirdPos(), k = clamp((T - g.t0) / g.dur, 0, 1), shake = k > 0.6 ? Math.sin(T * 30) * bs * 0.04 * (k - 0.6) / 0.4 : 0;
    bpBird(ctx, bx + shake, by, bs, 0.5 + 0.5 * Math.sin(T * 2), g.drag ? Math.abs(Math.sin(T * 16)) * 0.8 : 0, g.dir);
  }
  function bpFreeDraw(ctx) {
    const fb = BP.freeBird; if (!fb) return;
    const e = (T - fb.t0) / 6, r = bpInner(); if (e >= 1) return;
    const tx = r.x0 + r.w * 0.66, ty = r.y0 + r.h * 0.32, x = lerp(fb.x, tx, ease(e)), y = lerp(fb.y, ty, ease(e)) - Math.sin(e * Math.PI) * r.h * 0.25, s = r.w * 0.06 * (1 - 0.85 * e);
    ctx.save(); if (e > 0.45) { ctx.beginPath(); ctx.rect(r.x0, r.y0, r.w, r.h); ctx.clip(); }
    bpBird(ctx, x, y, s, 1, Math.abs(Math.sin(T * 18)), tx > fb.x ? 1 : -1); ctx.restore();
  }
  function bpFree(viaBtn) {
    const g = BP.game; if (!g || g.fail >= 0 || g.ok >= 0) return false;
    const [bx, by] = bpBirdPos(), r = bpInner();
    g.flyX = viaBtn ? (g.cu < 0.5 ? r.x0 - 10 : r.x1 + 10) : bx; g.flyY = viaBtn ? by : by;
    g.ok = T; g.drag = null; BP.saved++; bpEmit('saved', BP.saved);
    showNotice(L(`逃げられた（${BP.saved}/4）。`, `It got away (${BP.saved}/4).`), 2500);
    return true;
  }
  function bpDown(px, py, id) {
    const ph = BP.phase;
    if (ph === 'finale' || ph === 'choose' || ph === 'after' || ph === 'emerge' || ph === 'end') return true;
    if (ph !== 'game' || !BP.game) return false;
    const g = BP.game; if (g.fail >= 0 || g.ok >= 0) return true;
    const [bx, by] = bpBirdPos(), bs = bpInner().w * 0.06;
    if (Math.hypot(px - bx, py - by) < Math.max(30, bs * 1.6)) { g.drag = { dx: bx - px, dy: by - py, id }; g.px = bx; g.py = by; bpEmit('lift'); try { if (id != null) cv.setPointerCapture(id); } catch (e) { } }
    return true;
  }
  function bpMove(e) {
    const g = BP.game; if (BP.phase !== 'game' || !g || !g.drag || (g.drag.id != null && e.pointerId !== g.drag.id)) return;
    const r = cv.getBoundingClientRect(); g.px = e.clientX - r.left + g.drag.dx; g.py = e.clientY - r.top + g.drag.dy;
    if (paused) render();
  }
  function bpUp(e) {
    const g = BP.game; if (BP.phase !== 'game' || !g || !g.drag || (g.drag.id != null && e.pointerId !== g.drag.id)) return;
    g.drag = null; const r = bpInner();
    if (g.px < r.x0 || g.px > r.x1 || g.py < r.y0 || g.py > r.y1) bpFree(false);
    else { g.px = null; g.py = null; } // 絵の中に戻すと、隅へ戻る
  }
  { cv.addEventListener('pointerdown', (e) => { BP.pid = e.pointerId; }); cv.addEventListener('pointermove', bpMove); cv.addEventListener('pointerup', bpUp); cv.addEventListener('pointercancel', bpUp); }
  function bpAddButton() {

    if (BP.phase === 'finale' || BP.phase === 'choose' || BP.phase === 'after' || BP.phase === 'emerge' || BP.phase === 'end') return true;
    if (BP.phase === 'game') { bpFree(true); return true; }
    return false;
  }
  // ---- 「小鳥を助ける」「トップへ」（文字は DOM のボタン。HTML文字列の差し込みは使わない） ----
  let bpBox = null;
  function bpChooseUI() {

    if (!bpBox) { bpBox = D.createElement('div'); bpBox.id = 'bpChoose'; bpBox.setAttribute('role', 'group'); bpBox.setAttribute('aria-label', L('このあと', 'What next')); B.appendChild(bpBox); }
    while (bpBox.firstChild) bpBox.removeChild(bpBox.firstChild);
    const on = BP.phase === 'choose'; bpBox.className = on ? 'on' : ''; B.classList.toggle('bp-dark', on);
    if (!on) return;
    const b1 = D.createElement('button'); b1.type = 'button'; b1.textContent = L('小鳥を助ける', 'Save the little bird');
    b1.addEventListener('click', () => { BP.saved = 0; BP.q2[3] = 0; BP.feathers.length = 0; bpPhase('game'); bpGameStart(0); if (paused) render(); });
    const a = D.createElement('a'); a.href = EN ? '../index.en.html' : '../index.html'; a.textContent = L('トップへ', 'Back to the top');
    bpBox.appendChild(b1); bpBox.appendChild(a);
    setTimeout(() => { try { b1.focus(); } catch (e) { } }, 500);
  }
  function bpDraw(ctx) {
    const ph = BP.phase;
    if (ph === 'choose' || ph === 'end') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W(), H()); return; }
    if (ph === 'finale') bpWindow(ctx);
    paintDeco(ctx);
    bpMistDraw(ctx); bpDropsDraw(ctx); bpStuds(ctx);
    if (ph === 'finale') bpFinale(ctx);
    if (ph === 'game') bpGameDraw(ctx);
    if (ph === 'after' || ph === 'emerge') bpAfterDraw(ctx);
  }
  function bpUniforms() {
    if (!BP.loc) BP.loc = { q2: gl.getUniformLocation(pg, 'uQ2'), q3: gl.getUniformLocation(pg, 'uQ3'), q4: gl.getUniformLocation(pg, 'uQ4') };
    const l = BP.loc, a = BP.q2, b = BP.q3, c = BP.q4;
    if (l.q2) gl.uniform4f(l.q2, a[0], a[1], a[2], a[3]);
    if (l.q3) gl.uniform4f(l.q3, b[0], b[1], b[2], b[3]);
    if (l.q4) gl.uniform4f(l.q4, c[0], c[1], c[2], c[3]);
  }

  function r3Step(dt) {
    { if (!bpStep(dt)) paintStep(dt); }
  }
  function r3Draw(ctx) {
    bpDraw(ctx);
  }
  function r3Uniforms() {
    if (!R3_W.has(WORK) || WORK === 'forest') return;
    if (R3_UQ === undefined) R3_UQ = gl.getUniformLocation(pg, 'uQ');
    if (!R3_UQ) return;
    let q = [0, 0, 0, 0];
    { q = [R3.fig, ease(R3.hands), R3.figPh, R3.slide]; bpUniforms(); }
    gl.uniform4f(R3_UQ, q[0], q[1], q[2], q[3]);
  }
  function r3NewAct(x, y, px, py) {
    R3.lastIn = T;

    {
      if (bpDown(px, py, BP.pid)) return true; // 最後の場面と「小鳥を助ける」
      if (R3.handsOn && R3.hands > 0.5) { const r = paintRect(); if (px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1) { R3.handsOn = false; BP.handsCut = true; return true; } }
      return false;
    }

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
  function stepNew(dt) {
    {
      NW.presses = Math.max(0, NW.presses - dt * 0.05); uX = Math.max(Math.min(1, NW.presses / 10), BP.crack); // 息を止めると、赤いひびが浮かぶ
      for (let i = pts.length - 1; i >= 0; i--) if (T - pts[i].t0 > 20) pts.splice(i, 1);
    }
  }
  function drawNew(ctx) {
    return;
    const s = fScale();
    for (const q of pts) {
      const a = ease((T - q.t0) / 3), [gx, gy] = toPx(q.x, q.y), [bx, by] = toPx(q.x, q.y + (0.06 + 0.04 * ((q.w * 7) % 1)) * a);
      // 茎と二枚の葉（灯に下から照らされる）
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1d2a12'; ctx.lineWidth = Math.max(1.2, 2.4 * s); ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 7 * s, (gy + by) / 2, bx, by + 9 * s); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,170,90,.35)'; ctx.lineWidth = Math.max(0.6, 0.9 * s); ctx.beginPath(); ctx.moveTo(gx + 0.8 * s, gy); ctx.quadraticCurveTo(gx + 7.8 * s, (gy + by) / 2, bx + 0.8 * s, by + 9 * s); ctx.stroke();
      for (const sg of [-1, 1]) {
        const lx = gx + (bx - gx) * 0.45 + 2 * s, ly = gy + (by - gy) * 0.45, ll = (9 + 4 * q.w) * s * a;
        const lg = ctx.createLinearGradient(lx, ly, lx + sg * ll, ly - ll * 0.5); lg.addColorStop(0, '#16220e'); lg.addColorStop(1, 'rgba(120,90,40,.9)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx + sg * ll * 0.5, ly - ll * 0.75, lx + sg * ll, ly - ll * 0.45); ctx.quadraticCurveTo(lx + sg * ll * 0.45, ly - ll * 0.05, lx, ly); ctx.fill();
      }
      const r = (11 + 6 * q.w) * s * a + 1, fl = 0.92 + 0.05 * Math.sin(T * 1.7 + q.w * 9);
      r3Bulb(ctx, bx, by, r, fl, q); // 目のような芯をやめ、本物の白熱電球のフィラメントに（芯は今も、見ている人のほうへ傾く）
      // 灯のまわりを回る蛾（羽の形と、薄い影）
      for (let k = 0; k < 2; k++) {
        const ma = T * (2.2 + k * 0.7) + q.w * 20 + k * 3, mx = bx + Math.cos(ma) * r * 2.4, my = by + Math.sin(ma * 1.3) * r * 1.7, fw = 0.55 + 0.45 * Math.abs(Math.sin(T * 14 + k + q.w * 5));
        ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.sin(ma) * 0.5);
        ctx.fillStyle = 'rgba(235,215,180,.7)';
        for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sg * 2.6 * s * fw, 0, 2.8 * s * fw + 0.4, 1.9 * s + 0.4, sg * 0.4, 0, TAU); ctx.fill(); }
        ctx.fillStyle = 'rgba(60,40,25,.85)'; ctx.fillRect(-0.5 * s - 0.3, -2 * s, s + 0.6, 4 * s); ctx.restore();
      }
    }
    if (NW.shadow) {
      // 背の高い細い影：輪郭が少しにじみ、ほんのわずかに揺れる
      const sh = NW.shadow, a = sh.gone ? 1 - ease((T - sh.gone) / 1.5) : ease((T - sh.t0) / 8) * 0.78, [x, y] = toPx(sh.x, 0.05), h = H() * 0.4, sw = Math.sin(T * 0.4) * h * 0.012;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#010102'; ctx.strokeStyle = '#010102'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = h * 0.04;
      ctx.beginPath(); ctx.moveTo(x - h * 0.045, y); ctx.quadraticCurveTo(x - h * 0.03 + sw, y - h * 0.45, x - h * 0.03 + sw * 2, y - h * 0.8); ctx.lineTo(x + h * 0.03 + sw * 2, y - h * 0.8); ctx.quadraticCurveTo(x + h * 0.03 + sw, y - h * 0.45, x + h * 0.045, y); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + sw * 2.3, y - h * 0.86, h * 0.04, h * 0.062, 0, 0, TAU); ctx.fill();
      ctx.lineWidth = h * 0.014; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - h * 0.032 + sw * 2, y - h * 0.74); ctx.quadraticCurveTo(x - h * 0.07, y - h * 0.5, x - h * 0.06, y - h * 0.22); ctx.moveTo(x + h * 0.032 + sw * 2, y - h * 0.74); ctx.quadraticCurveTo(x + h * 0.07, y - h * 0.5, x + h * 0.06, y - h * 0.22); ctx.stroke();
      ctx.restore();
    }
  }
  function actNew(x, y, px, py) {
    { pts.push({ x, y, t0: T, w: 0 }); if (pts.length > 24) pts.shift(); NW.presses += 1; }
  }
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
  function setQ() {
    if (!gl) return;
    if (qLoc === undefined) qLoc = gl.getUniformLocation(pg, 'uQ');
    if (!qLoc) return;
    gl.useProgram(pg); gl.uniform4f(qLoc, QV[0], QV[1], QV[2], QV[3]);
  }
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

  // --- sleep ここまで ---
  function stepQuiet(dt) {

     // --- lighthouse
     // --- garden
     // --- sleep
    setQ(); // --- quiet: uQ を送る
  }

  function drawQuiet(ctx) {
     // --- garden: 植物・蝶・花粉・天気雨
     // --- sleep: 流れ星と灯籠（猫と最後の窓はこのあと上に描く）

    if (NEW_W.has(WORK) && R3_W.has(WORK)) { drawNew(ctx); r3Draw(ctx); return; } // ともしびの庭・呼吸する絵画・音の水面
    if (NEW_W.has(WORK)) { drawNew(ctx); return; }
    const w = W(), h = H();

  }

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
    gl.uniform1f(U.uB, (BP.b)); // 絵は 4-7-8 の息でふくらむ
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
      drawQuiet(fxx);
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
    if (QUIET_W.has(WORK)) stepQuiet(dt);
    else if (NEW_W.has(WORK)) stepNew(dt);
    else {}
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
    if (NEW_W.has(WORK)) actNew(x, y, px, py);
    else {}
  }
  const addBtn = $('add');
  if (addBtn) addBtn.addEventListener('click', () => {
    if (bpAddButton()) { lastTap = T; if (paused) render(); return; } // 小鳥を助ける場面では、小鳥を逃がす
    const a = Math.min(asp(), 1.7);
    if (NEW_W.has(WORK)) { const px = R(W() * 0.15, W() * 0.85), py = R(H() * ((0.3)), H() * 0.85), [x, y] = toP(px, py); actNew(x, y, px, py); }
    else if (QUIET_W.has(WORK)) { const px = R(W() * 0.15, W() * 0.85), py = R(H() * 0.3, H() * 0.85), [x, y] = toP(px, py); act(x, y, px, py, true); }
    else addStar(R(-0.6, 0.6) * a, R(-0.38, 0.38), T - lastTap > 4);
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
    if (NEW_W.has(WORK)) { pts = []; NW.shadow = null; NW.presses = 0; NW.walk = NW.target = 0; NW.steps = 0; uX = 0;  }
    else if (QUIET_W.has(WORK)) { LH.stars = []; LH.ansT = -99; leaveRoom(); SL.allT = -1; SL.all = 0; SL.last = null; SL.cat.sleep = -1; if (SNOW.open) closeBook(); QUIET.birds = []; QUIET.ship = null; QUIET.flies = []; QUIET.plants = []; if (QUIET.line) { QUIET.line.el.remove(); QUIET.line = null; }  }
    else {}
    r3SeedC1(); //
  }
  // 止めた絵から始めるときに、いくらか進めた状態にする
  function warm() { const t1 = T; T = 0; BP.warming = true; while (T < t1) { T += 0.1; update(0.1); } BP.warming = false; }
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
    const extra = ((('')));
    showNotice(NOTICE_TXT() + (extra ? ' ' + extra : ''), 11000);
  }

  requestAnimationFrame(frame);
})();
