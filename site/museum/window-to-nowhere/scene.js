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
  // ---- 名所のシルエット：単位座標（y は上向き、地面 0、高さ 1 ≒ U ピクセル）で描く ----
  function G(ctx, cx, gy, U, col) {
    const X = (x) => cx + x * U, Y = (y) => gy - y * U;
    const g = {
      P(pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.closePath(); ctx.fill(); },
      R(x, y, w, h) { ctx.fillRect(X(x), Y(y + h), w * U, h * U); },
      E(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(X(x), Y(y), Math.abs(rx * U), Math.abs(ry * U), 0, 0, TAU); ctx.fill(); },
      // 玉ねぎ形の屋根（中心 x、つけね y、幅 w、高さ h）
      O(x, y, w, h) { ctx.beginPath(); ctx.moveTo(X(x - w / 2), Y(y)); ctx.bezierCurveTo(X(x - w * 0.75), Y(y + h * 0.45), X(x - w * 0.05), Y(y + h * 0.6), X(x), Y(y + h)); ctx.bezierCurveTo(X(x + w * 0.05), Y(y + h * 0.6), X(x + w * 0.75), Y(y + h * 0.45), X(x + w / 2), Y(y)); ctx.closePath(); ctx.fill(); },
      D(x, y, r) { ctx.beginPath(); ctx.arc(X(x), Y(y), r * U, Math.PI, 0); ctx.closePath(); ctx.fill(); },
      cut(fn) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; fn(); ctx.restore(); },
      L(x1, y1, x2, y2, w) { ctx.save(); ctx.lineWidth = w * U; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke(); ctx.restore(); },
      Q(x1, y1, qx, qy, x2, y2, w) { ctx.save(); ctx.lineWidth = w * U; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.quadraticCurveTo(X(qx), Y(qy), X(x2), Y(y2)); ctx.stroke(); ctx.restore(); },
      lit(x, y, r, c) { ctx.save(); ctx.fillStyle = c || 'rgba(255,214,150,.85)'; ctx.beginPath(); ctx.arc(X(x), Y(y), Math.max(0.7, r * U), 0, TAU); ctx.fill(); ctx.restore(); },
      cols(x0, x1, y, h, n, w) { for (let i = 0; i < n; i++) g.R(lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5) - w / 2, y, w, h); },
    };
    g.X = X; g.Y = Y;
    ctx.fillStyle = col;
    return g;
  }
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
  function drawCity(ctx, w, gy, U, seed) {
    let s = seed;
    const rr = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let x = 0; x < w; ) {
      const bw = U * (0.04 + rr() * 0.07), bh = U * (0.08 + rr() * 0.22 + (rr() > 0.85 ? 0.25 : 0));
      ctx.fillStyle = 'rgba(14,8,18,.96)'; ctx.fillRect(x, gy - bh, bw, bh);
      for (let k = 0; k < bh / 6; k++) if (rr() > 0.82) { ctx.fillStyle = rr() > 0.5 ? 'rgba(255,200,140,.8)' : 'rgba(190,255,150,.7)'; ctx.fillRect(x + rr() * (bw - 3), gy - rr() * bh, 2, 2); }
      x += bw + U * 0.005;
    }
  }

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
  // 窓の外の人を、毎回ちがう姿で作る（体つき・背・髪・服・持ち物・職業をばらばらに組み合わせる）
  // 郵便屋さん・看護師・料理人・工事の人・学生・お年寄り・会社員・医者・配達の人・農家・買い物帰り・風船の子ども……。人形のような者も、まれに混じる
  const R5_SKIN = ['#ffeadc', '#f8dcc6', '#eecbae', '#e0b898', '#ca9b7c', '#a87a5a', '#865c42', '#644432']; // 絵の影が濃いので、そのぶん明るめの色にしてある（描き方は変えない）
  const R5_HAIR = ['#141012', '#1c1714', '#2a1c16', '#3e2618', '#5a3a22', '#7a5230', '#8c8a88', '#d8d6d4', '#6a2418', '#b89a5a'];
  const R5_JOBS = [
    ['suit', 3], ['mail', 2], ['nurse', 2], ['chef', 2], ['worker', 2], ['student', 2], ['elder', 2], ['police', 1], ['doctor', 2],
    ['delivery', 2], ['farmer', 1.5], ['shopper', 2], ['balloon', 1], ['jogger', 1.5], ['flowers', 1], ['umbrella', 1.5], ['odd', 1.2],
  ];
  const R5 = { n: 0, keys: [], bag: [], tone: -1, last: [], odd: 9 };
  const r5Tone = (c) => { const i = R5_SKIN.indexOf(c); return i < 3 ? 0 : i < 5 ? 1 : 2; }; // 明るめ・中間・暗め
  // 肌の色：8色を1回ずつ混ぜて順に出す（どの色も同じ回数。明るめ・中間・暗めの同じ仲間は、続けて出さない）
  function r5Skin() {
    if (!R5.bag.length) { let b, ok; do { b = R5_SKIN.slice(); for (let i = 7; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } ok = b.every((c, i) => r5Tone(c) !== (i ? r5Tone(b[i - 1]) : R5.tone)); } while (!ok); R5.bag = b; }
    const c = R5.bag.shift(); R5.tone = r5Tone(c); return c;
  }
  const r5Far = (a, b) => { const p = hexRgb(a), q = hexRgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  // 直前の5人との似かた（0＝どこも似ていない）。仕事・髪型・服の色は5人前まで、体つきと年ごろは1人前とだけ比べる
  function r5Alike(P) {
    let n = 0; const p = R5.last[R5.last.length - 1]; for (const q of R5.last) n += (q.job === P.job ? 5 : 0) + (q.hs === P.hs ? 4 : 0) + (r5Far(q.coat, P.coat) < 30 ? 4 : 0);
    if (p) n += (p.wt === P.wt ? 2 : 0) + (p.age === P.age && P.age !== 1 ? 3 : 0) + (p.hat && p.hat === P.hat ? 1 : 0); return n;
  }
  const r5Hex = (h, k) => '#' + hexRgb(h).map((v) => Math.round(clamp(k >= 0 ? v + (255 - v) * k : v * (1 + k), 0, 255)).toString(16).padStart(2, '0')).join(''); // 色をすこし変えても #rrggbb のまま
  function r5Pick(a) { return a[Math.floor(R(0, a.length))]; }
  function r5Job() { let t = 0; for (const j of R5_JOBS) t += j[1]; let r = R(0, t); for (const j of R5_JOBS) { r -= j[1]; if (r <= 0) return j[0]; } return 'suit'; }
  function r5Person() {
    const job = r5Job();
    if (job === 'odd' && R5.odd > 2) { const o = r5Pick(['doll', 'sdf', 'hina', 'child', 'woman'].filter((t) => t !== R5.oddWas)); R5.odd = 0; R5.oddWas = o; return o; } // 前からいる、気味の悪い者たちも、ときどき（続けては出さない）
    R5.odd++;
    const key = 'r5_' + (++R5.n); let best = null, score = 1e9;
    for (let i = 0; i < 80 && score > 0; i++) { const P = r5Make(i ? r5Job() : job); if (!P) continue; const v = r5Alike(P); if (v < score) { best = P; score = v; } }
    best.skin = r5Skin(); P3[key] = best; R5.last.push(best); if (R5.last.length > 5) R5.last.shift(); R5.keys.push(key);
    while (R5.keys.length > 6) { const o = R5.keys.shift(); if (!WN.out || WN.out.type !== o) delete P3[o]; }
    return key;
  }
  function r5Make(job) {
    if (job === 'odd') return null;
    const skin = R5_SKIN[0], old = job === 'elder' || (job === 'farmer' && Math.random() < 0.5) || (job === 'shopper' && Math.random() < 0.3);
    const hairC = old ? r5Pick(['#d8d6d4', '#b4b2b0', '#8c8a88', '#eceae6']) : r5Pick(R5_HAIR);
    const kid = job === 'balloon' || (job === 'student' && Math.random() < 0.45);
    const fem = Math.random() < 0.5;
    const hsList = kid ? ['child', 'bob', 'pony', 'buzz', 'curly'] : old ? ['elder', 'bald', 'bun', 'buzz', 'elder'] : fem ? ['woman', 'bun', 'pony', 'bob', 'curly', 'salaryman'] : ['salaryman', 'buzz', 'bald', 'curly', 'salaryman', 'bob'];
    const P = { k: kid ? R(4.4, 5.0) : R(6.0, 7.0), skin, hairC, teeth: r5Pick(['#e4dccb', '#ece6d8', '#ddd3bd', '#f0ebe0']), gum: r5Pick(['#7c3238', '#8c3a44', '#6e3036', '#9a4048']), shoe: r5Pick(['#14100e', '#2a1a12', '#e9e6e0', '#3a2a22', '#1a1a24']),
      r5: true, job, base: kid ? 'child' : old ? 'elder' : fem && Math.random() < 0.5 ? 'woman' : 'salaryman', kid, old, hs: r5Pick(hsList), sd: 20 + R5.n * 7,
      wb: kid ? R(0.85, 1.1) : r5Pick([R(0.8, 0.95), R(0.95, 1.1), R(1.12, 1.4)]), hk: kid ? R(0.66, 0.8) : old ? R(0.84, 0.95) : R(0.88, 1.06),
      glasses: !kid && Math.random() < 0.28, mus: !kid && !fem && Math.random() < 0.3, beard: !kid && !fem && Math.random() < 0.18, freck: Math.random() < 0.2 };
    const C = (a) => r5Pick(a);
    if (job === 'suit') { P.coat = C(['#2e323d', '#3a3430', '#1e2228', '#4a4a52', '#2a3040']); P.pants = r5Hex(P.coat, -0.15); P.bag = 'brief'; }
    else if (job === 'mail') { P.coat = C(['#3a4e78', '#8a2a24', '#4a5a3a']); P.pants = C(['#2a3044', '#30302e']); P.hat = 'cap'; P.hatC = r5Hex(P.coat, -0.2); P.bag = 'mail'; }
    else if (job === 'nurse') { P.coat = C(['#9fc2b8', '#e6b8c6', '#a8c0dc', '#f2f0ea']); P.pants = P.coat; P.hat = Math.random() < 0.5 ? 'nursecap' : null; P.shoe = '#e9e6e0'; }
    else if (job === 'chef') { P.coat = '#ecebe6'; P.pants = C(['#2a2826', '#3a3a3a']); P.hat = 'toque'; P.apron = C(['#f4f2ec', '#2a2a2e', '#6a3a2a']); }
    else if (job === 'worker') { P.coat = C(['#3a4458', '#5a5a3a', '#4a3a30']); P.pants = C(['#3a4458', '#4a4636']); P.hat = 'helmet'; P.hatC = C(['#e8c020', '#f2f0ea', '#e07020']); P.vest = C(['#f07a1a', '#d8e030']); P.shoe = '#3a2a1a'; }
    else if (job === 'student') { P.coat = C(['#1a2030', '#20283e', '#2a2a2e', '#3a2a4a']); P.pants = kid ? C(['#23304e', '#2a2a2e']) : P.coat; P.bag = kid ? 'randoseru' : 'pack'; P.packC = C(['#8c2020', '#1a1a1a', '#2a4a8a', '#c07a2a']); if (!kid && Math.random() < 0.5) P.sailor = true; }
    else if (job === 'elder') { P.coat = C(['#6a6672', '#5a4a3a', '#4a5a5a', '#7a6a5a']); P.pants = C(['#4a4650', '#3a3430']); P.hat = Math.random() < 0.5 ? C(['beret', 'fedora', 'beanie']) : null; P.hatC = C(['#3a3030', '#5a4a3a', '#2a2a30', '#7a2a2a']); P.bag = 'cane'; }
    else if (job === 'police') { P.coat = '#1d2a43'; P.pants = '#1a2438'; P.hat = 'police'; P.police = true; }
    else if (job === 'doctor') { P.coat = '#eeeeea'; P.pants = C(['#3a4458', '#2a2a2e', '#9fc2b8']); P.hem = 0.3; P.steth = true; P.glasses = Math.random() < 0.5; }
    else if (job === 'delivery') { P.coat = C(['#3a2a20', '#1e3a2a', '#2a3a5a', '#5a4a2a']); P.pants = '#2a2622'; P.hat = 'cap'; P.hatC = r5Hex(P.coat, 0.15); P.bag = 'box'; }
    else if (job === 'farmer') { P.coat = C(['#5a6a4a', '#6a5a4a', '#4a5a6a']); P.pants = C(['#3a3a4a', '#4a4030']); P.hat = 'straw'; P.towel = true; P.shoe = '#2a3a2a'; }
    else if (job === 'shopper') { P.coat = C(['#a82a6a', '#3a5a4a', '#c08a40', '#5a3a6a', '#8a8a8a']); P.pants = C(['#2a2028', '#2a3040', '#4a3a30']); P.bag = 'groc'; if (fem) { P.base = 'woman'; } }
    else if (job === 'balloon') { P.coat = C(['#c7a12c', '#d86a8a', '#4a8ac0', '#6ab06a']); P.pants = C(['#23304e', '#7a2a2a']); P.bag = 'balloon'; P.balC = C(['#d02a2a', '#e8c020', '#3a7ad0', '#e85aa0']); P.hat = Math.random() < 0.4 ? 'beanie' : null; P.hatC = C(['#d02a2a', '#2a5a9a', '#e8c020']); }
    else if (job === 'jogger') { P.coat = C(['#8a2a3a', '#2a2a2e', '#3a6a9a', '#6a6a6a']); P.pants = C(['#1a1a20', '#3a3a40']); P.hat = Math.random() < 0.6 ? 'hood' : 'cap'; P.hatC = P.coat; P.shoe = C(['#e9e6e0', '#d84a2a']); }
    else if (job === 'flowers') { P.coat = C(['#4a3a5a', '#2e323d', '#7a5a3a']); P.pants = '#24272f'; P.bag = 'flowers'; }
    else { P.coat = C(['#2a2a30', '#3a2a30', '#4a3a2a', '#2a3a3a']); P.pants = '#26262a'; P.bag = 'umb'; P.umbC = C(['#1a1a1e', '#7a1a2a', '#2a3a6a', '#dcdcd4']); }
    P.coat = r5Hex(P.coat, R(-0.12, 0.12));
    P.wt = P.wb < 0.95 ? 0 : P.wb < 1.12 ? 1 : 2; P.age = kid ? 0 : old ? 2 : 1; return P;
  }
  const R3P = { heads: new Map(), hatch: null, sc: null };
  const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  function r3Hatch() {
    // 細いチョークの線を何本も重ねた模様（人の上にだけかける）
    if (R3P.hatch) return R3P.hatch;
    const c = D.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    for (let i = 0; i < 520; i++) {
      const px = hsh(i, 1) * 256, py = hsh(i, 2) * 256, l = 6 + hsh(i, 3) * 22, a = -0.9 + (hsh(i, 4) - 0.5) * 0.25, dark = hsh(i, 5) < 0.55;
      x.strokeStyle = dark ? `rgba(0,0,0,${0.05 + hsh(i, 6) * 0.12})` : `rgba(255,255,255,${0.04 + hsh(i, 6) * 0.08})`; x.lineWidth = 0.6 + hsh(i, 7) * 0.9;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); }
    }
    R3P.hatch = c; return c;
  }
  // 円柱のような陰影の帯（腕・脚・胴）
  function r3Limb(ctx, x1, y1, x2, y2, w1, w2, col, lightK) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const g = ctx.createLinearGradient(x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1);
    const k = lightK == null ? 0 : lightK;
    g.addColorStop(0, shade(col, -0.62 + k)); g.addColorStop(0.3, shade(col, -0.15 + k)); g.addColorStop(0.55, shade(col, 0.16 + k)); g.addColorStop(0.8, shade(col, -0.2 + k)); g.addColorStop(1, shade(col, -0.7 + k));
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(x1 + nx * w1, y1 + ny * w1); ctx.lineTo(x2 + nx * w2, y2 + ny * w2); ctx.arc(x2, y2, w2, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1); ctx.arc(x1, y1, w1, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, true); ctx.fill();
  }
  // 頭の画像（正面）。px は顔の幅（画素）
  function r3Head(type, px) {
    const key = type + '|' + px;
    let hc = R3P.heads.get(key); if (hc) return hc;
    if (R3P.heads.size > 36) R3P.heads.clear();
    const P = P3[type] || P3.salaryman, S = Math.ceil(px * 2.3), c = D.createElement('canvas'); c.width = S; c.height = S;
    const x = c.getContext('2d'), cx = S / 2, cy = S * 0.56, a = px / 2, b = px * 0.64;
    const sd = P.sd || PEOPLE.indexOf(type) + 1, bh = P.r5 ? P.hs : type; // 毎回ちがう人は、髪型から後ろ髪を決める
    x.lineCap = 'round'; x.lineJoin = 'round';
    const ell = (ex, ey, rx, ry, rot) => { x.beginPath(); x.ellipse(ex, ey, Math.abs(rx), Math.abs(ry), rot || 0, 0, TAU); };
    // 後ろ髪
    if (bh === 'hina') { x.fillStyle = P.hairC; x.beginPath(); x.moveTo(cx - a * 1.25, cy - b * 0.5); x.quadraticCurveTo(cx - a * 1.3, cy + b * 1.6, cx - a * 1.05, cy + b * 1.95); x.lineTo(cx + a * 1.05, cy + b * 1.95); x.quadraticCurveTo(cx + a * 1.3, cy + b * 1.6, cx + a * 1.25, cy - b * 0.5); x.fill(); }
    if (bh === 'woman') { x.fillStyle = P.hairC; ell(cx, cy + b * 0.15, a * 1.32, b * 1.2); x.fill(); }
    if (bh === 'pony' || bh === 'bob') { x.fillStyle = shade(P.hairC, -0.15); ell(cx, cy - b * 0.05, a * (bh === 'bob' ? 1.22 : 1.1), b * (bh === 'bob' ? 0.85 : 0.9)); x.fill(); }
    if (type === 'doll') { for (const sg of [-1, 1]) for (let k = 0; k < 4; k++) { const rx = cx + sg * a * (1.0 + 0.08 * k), ry = cy - b * 0.1 + k * b * 0.42, rg = x.createRadialGradient(rx - a * 0.1, ry - a * 0.1, 0, rx, ry, a * 0.3); rg.addColorStop(0, shade(P.hairC, 0.35)); rg.addColorStop(1, shade(P.hairC, -0.5)); x.fillStyle = rg; ell(rx, ry, a * 0.26, b * 0.24); x.fill(); } }
    // 耳
    for (const sg of [-1, 1]) { const eg = x.createRadialGradient(cx + sg * a * 0.95, cy + b * 0.02, 0, cx + sg * a * 0.95, cy + b * 0.02, a * 0.22); eg.addColorStop(0, shade(P.skin, -0.05)); eg.addColorStop(1, shade(P.skin, -0.55)); x.fillStyle = eg; ell(cx + sg * a * 0.95, cy + b * 0.02, a * 0.15, b * 0.2, sg * 0.15); x.fill(); }
    // 顔の形（あごは笑いのぶんだけ広い）
    const face = () => { x.beginPath(); x.moveTo(cx, cy - b); x.bezierCurveTo(cx + a * 0.72, cy - b, cx + a * 1.0, cy - b * 0.55, cx + a * 0.98, cy - b * 0.05); x.bezierCurveTo(cx + a * 0.98, cy + b * 0.42, cx + a * 0.8, cy + b * 0.78, cx + a * 0.42, cy + b * 0.96); x.quadraticCurveTo(cx, cy + b * 1.06, cx - a * 0.42, cy + b * 0.96); x.bezierCurveTo(cx - a * 0.8, cy + b * 0.78, cx - a * 0.98, cy + b * 0.42, cx - a * 0.98, cy - b * 0.05); x.bezierCurveTo(cx - a * 1.0, cy - b * 0.55, cx - a * 0.72, cy - b, cx, cy - b); x.closePath(); };
    const fg = x.createRadialGradient(cx - a * 0.3, cy - b * 0.4, a * 0.05, cx, cy, a * 1.25);
    fg.addColorStop(0, shade(P.skin, 0.32)); fg.addColorStop(0.45, P.skin); fg.addColorStop(0.82, shade(P.skin, -0.35)); fg.addColorStop(1, shade(P.skin, -0.68));
    x.fillStyle = fg; face(); x.fill();
    x.save(); face(); x.clip();
    // 頬骨の下のくぼみ・こめかみ・あごの下の影、額と鼻すじの光
    const blob = (ex, ey, rx, ry, col, al) => { const g = x.createRadialGradient(ex, ey, 0, ex, ey, Math.max(rx, ry)); g.addColorStop(0, col.replace('A', al)); g.addColorStop(1, col.replace('A', 0)); x.fillStyle = g; ell(ex, ey, rx, ry); x.fill(); };
    for (const sg of [-1, 1]) { blob(cx + sg * a * 0.62, cy + b * 0.28, a * 0.32, b * 0.22, 'rgba(60,24,30,A)', 0.35); blob(cx + sg * a * 0.9, cy - b * 0.35, a * 0.25, b * 0.3, 'rgba(50,25,30,A)', 0.3); blob(cx + sg * a * 0.5, cy + b * 0.08, a * 0.22, b * 0.1, 'rgba(255,240,225,A)', 0.28); }
    blob(cx - a * 0.15, cy - b * 0.62, a * 0.45, b * 0.22, 'rgba(255,245,235,A)', 0.3);
    blob(cx, cy + b * 0.98, a * 0.75, b * 0.25, 'rgba(40,15,20,A)', 0.5);
    if (P.doll) { x.strokeStyle = 'rgba(70,40,40,.55)'; x.lineWidth = Math.max(0.8, a * 0.012); x.beginPath(); x.moveTo(cx + a * 0.55, cy - b * 0.15); x.lineTo(cx + a * 0.62, cy + b * 0.05); x.lineTo(cx + a * 0.58, cy + b * 0.16); x.lineTo(cx + a * 0.7, cy + b * 0.3); x.stroke(); blob(cx - a * 0.55, cy + b * 0.3, a * 0.2, b * 0.09, 'rgba(230,110,130,A)', 0.35); blob(cx + a * 0.55, cy + b * 0.3, a * 0.2, b * 0.09, 'rgba(230,110,130,A)', 0.35); }
    // 額のしわ（眉を上げすぎている）
    x.strokeStyle = 'rgba(70,34,36,.38)'; x.lineWidth = Math.max(0.8, a * 0.018);
    for (let k = 0; k < (P.old ? 5 : 3); k++) { const yy = cy - b * (0.48 + k * 0.1); x.beginPath(); x.moveTo(cx - a * (0.5 - k * 0.04), yy + b * 0.03); x.quadraticCurveTo(cx, yy - b * (0.05 + 0.02 * Math.sin(k + sd)), cx + a * (0.48 - k * 0.03), yy + b * 0.04); x.stroke(); }
    // 目のくぼみ（深く、暗い）
    const er = a * (P.kid ? 0.31 : 0.27), ey = cy - b * 0.1, exs = a * 0.43;
    for (const sg of [-1, 1]) { blob(cx + sg * exs, ey + er * 0.1, er * 1.9, er * 1.6, 'rgba(25,8,14,A)', 0.72); blob(cx + sg * exs, ey + er * 1.25, er * 1.1, er * 0.4, 'rgba(30,10,18,A)', 0.45); }
    // 鼻
    blob(cx + a * 0.05, cy + b * 0.24, a * 0.16, b * 0.07, 'rgba(50,20,26,A)', 0.55);
    blob(cx - a * 0.02, cy + b * 0.05, a * 0.05, b * 0.2, 'rgba(255,240,228,A)', 0.35);
    x.fillStyle = 'rgba(30,8,12,.75)'; ell(cx - a * 0.08, cy + b * 0.26, a * 0.04, b * 0.025, 0.3); x.fill(); ell(cx + a * 0.11, cy + b * 0.26, a * 0.04, b * 0.025, -0.3); x.fill();
    // 口：顔の幅いっぱいに引きつった笑い。歯は一本ずつ。左右の高さが少しちがう
    const my = cy + b * 0.52, mw = a * (P.kid ? 0.74 : 0.8), lc = [cx - mw, my - b * 0.14], rc = [cx + mw, my - b * 0.19];
    const mouth = () => { x.beginPath(); x.moveTo(lc[0], lc[1]); x.quadraticCurveTo(cx, my - b * 0.0, rc[0], rc[1]); x.quadraticCurveTo(cx + mw * 0.55, my + b * 0.3, cx, my + b * 0.32); x.quadraticCurveTo(cx - mw * 0.6, my + b * 0.3, lc[0], lc[1]); x.closePath(); };
    // 口のまわりの張りつめた皮膚
    blob(cx, my + b * 0.12, mw * 1.25, b * 0.3, 'rgba(70,25,30,A)', 0.3);
    x.fillStyle = '#140507'; mouth(); x.fill();
    x.save(); mouth(); x.clip();
    const upY = (t) => { const u = (t + 1) / 2; return (1 - u) * (1 - u) * lc[1] + 2 * u * (1 - u) * my + u * u * rc[1]; };
    x.fillStyle = P.gum; x.beginPath(); for (let i = 0; i <= 20; i++) { const t = -1 + i / 10, xx = cx + t * mw; i ? x.lineTo(xx, upY(t) + b * 0.035) : x.moveTo(xx, upY(t) + b * 0.035); } x.lineTo(rc[0], rc[1] - b * 0.1); x.lineTo(lc[0], lc[1] - b * 0.1); x.closePath(); x.fill();
    const nT = P.kid ? 10 : 12, midY = (t) => upY(t) + b * (0.13 - 0.04 * t * t);
    for (let row = 0; row < 2; row++) for (let i = 0; i < nT; i++) {
      const t0 = -1 + (i + 0.06) * 2 / nT, t1 = -1 + (i + 0.94) * 2 / nT, tm = (t0 + t1) / 2;
      if (P.kid && !P.doll && row === 0 && i === 3) continue; // 子どもは前歯が一本抜けている
      if (P.old && hsh(i + row * 20, sd) < 0.18) continue;
      const x0 = cx + t0 * mw, x1 = cx + t1 * mw, w = x1 - x0;
      const top = row === 0 ? upY(tm) + b * 0.03 : midY(tm) + b * 0.025, bot = row === 0 ? midY(tm) - b * 0.008 * (1 + hsh(i, sd)) : top + b * (0.12 - 0.05 * tm * tm);
      const tg = x.createLinearGradient(x0, 0, x1, 0); tg.addColorStop(0, shade(P.teeth, -0.45 - 0.2 * Math.abs(tm))); tg.addColorStop(0.4, shade(P.teeth, 0.1 - 0.25 * Math.abs(tm))); tg.addColorStop(1, shade(P.teeth, -0.35 - 0.25 * Math.abs(tm)));
      x.fillStyle = tg; x.beginPath(); x.moveTo(x0, top); x.lineTo(x1, top); x.lineTo(x1 - w * 0.05, bot - w * 0.25 * (row ? -1 : 1)); x.quadraticCurveTo((x0 + x1) / 2, bot + w * 0.12 * (row ? -1 : 1), x0 + w * 0.05, bot - w * 0.25 * (row ? -1 : 1)); x.closePath(); x.fill();
      if (P.old) { x.fillStyle = 'rgba(120,90,30,.25)'; x.fillRect(x0, top, w, (bot - top) * 0.4); }
    }
    // 口の奥の暗さ
    const dg = x.createRadialGradient(cx, my + b * 0.12, 0, cx, my + b * 0.12, mw); dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(0.7, 'rgba(0,0,0,.15)'); dg.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = dg; x.fillRect(cx - mw * 1.1, my - b * 0.4, mw * 2.2, b * 0.8);
    x.restore();
    // くちびる（薄く引きのばされている）とふち
    x.strokeStyle = shade(P.skin, -0.62); x.lineWidth = Math.max(1, a * 0.028); mouth(); x.stroke();
    x.strokeStyle = 'rgba(255,235,225,.35)'; x.lineWidth = Math.max(0.8, a * 0.014); x.beginPath(); x.moveTo(cx - mw * 0.55, my + b * 0.36); x.quadraticCurveTo(cx, my + b * 0.43, cx + mw * 0.5, my + b * 0.35); x.stroke();
    // 口の端から深く刻まれるしわ（ほうれい線）と、えくぼのくぼみ
    x.strokeStyle = 'rgba(50,16,22,.55)'; x.lineWidth = Math.max(1, a * 0.026);
    x.beginPath(); x.moveTo(lc[0] - a * 0.04, lc[1] + b * 0.05); x.quadraticCurveTo(cx - a * 0.62, cy + b * 0.12, cx - a * 0.22, cy + b * 0.18); x.stroke();
    x.beginPath(); x.moveTo(rc[0] + a * 0.04, rc[1] + b * 0.05); x.quadraticCurveTo(cx + a * 0.64, cy + b * 0.1, cx + a * 0.24, cy + b * 0.17); x.stroke();
    for (const [ux, uy] of [lc, rc]) { x.beginPath(); x.arc(ux, uy, a * 0.06, -0.5, 1.4); x.stroke(); }
    x.restore();
    // 目：大きく見開き、少し飛び出している。白目は湿って光り、ふちに細い血管
    for (const sg of [-1, 1]) {
      const ex = cx + sg * exs, eyy = ey + (sg > 0 ? -er * 0.04 : 0), R = er * (sg > 0 ? 1.04 : 1);
      const sg2 = x.createRadialGradient(ex - R * 0.3, eyy - R * 0.35, R * 0.1, ex, eyy, R); sg2.addColorStop(0, '#fffdf6'); sg2.addColorStop(0.55, '#efe7d8'); sg2.addColorStop(0.85, '#c9b9a4'); sg2.addColorStop(1, '#8e7666');
      x.fillStyle = sg2; ell(ex, eyy, R, R * 0.97); x.fill();
      x.save(); ell(ex, eyy, R, R * 0.97); x.clip();
      x.strokeStyle = 'rgba(170,40,40,.42)'; x.lineWidth = Math.max(0.6, R * 0.02);
      for (let k = 0; k < 9; k++) { const an = hsh(k, sd + sg) * TAU, r0 = R * 1.02, r1 = R * (0.55 + 0.25 * hsh(k, sd * 3)); x.beginPath(); x.moveTo(ex + Math.cos(an) * r0, eyy + Math.sin(an) * r0); x.quadraticCurveTo(ex + Math.cos(an + 0.2) * (r0 + r1) / 2, eyy + Math.sin(an + 0.2) * (r0 + r1) / 2, ex + Math.cos(an + 0.08) * r1, eyy + Math.sin(an + 0.08) * r1); x.stroke(); }
      x.restore();
      // ふち（まぶたのきわ）、上まぶたのしわ、下まぶたのぬれた光
      x.strokeStyle = 'rgba(20,6,10,.9)'; x.lineWidth = Math.max(1.2, R * 0.1); ell(ex, eyy, R, R * 0.97); x.stroke();
      x.strokeStyle = 'rgba(40,14,20,.5)'; x.lineWidth = Math.max(1, R * 0.05); x.beginPath(); x.ellipse(ex, eyy - R * 0.05, R * 1.3, R * 1.25, 0, Math.PI * 1.12, Math.PI * 1.88); x.stroke();
      x.beginPath(); x.ellipse(ex, eyy + R * 0.1, R * 1.25, R * 1.2, 0, Math.PI * 0.2, Math.PI * 0.8); x.stroke();
      x.strokeStyle = 'rgba(255,225,215,.55)'; x.lineWidth = Math.max(0.8, R * 0.035); x.beginPath(); x.ellipse(ex, eyy, R * 1.04, R * 1.0, 0, Math.PI * 0.25, Math.PI * 0.75); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.6)'; ell(ex - R * 0.42, eyy - R * 0.48, R * 0.16, R * 0.08, -0.6); x.fill();
      // 眉：高く持ち上がったまま、細い毛を何本も
      x.strokeStyle = shade(P.hairC, P.old ? 0 : 0.1, 0.8); x.lineWidth = Math.max(0.7, R * 0.045);
      for (let k = 0; k < 16; k++) { const u = k / 15, bx = ex + sg * R * (-1.0 + u * 2.1), by = eyy - R * (1.55 + 0.35 * Math.sin(u * Math.PI)) + (hsh(k, sg) - 0.5) * R * 0.1; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + sg * R * 0.18, by - R * 0.06); x.stroke(); }
    }
    // 髪・帽子
    x.fillStyle = P.hairC;
    const hs = P.hs || type; // 部屋の中で年をとる人は、外の人の髪型を借りる
    const strands = (x0, y0, x1, y1, n, len, ang, col) => { x.strokeStyle = col; x.lineWidth = Math.max(0.7, a * 0.018); for (let k = 0; k < n; k++) { const u = k / (n - 1), sx = lerp(x0, x1, u), sy = lerp(y0, y1, u) + (hsh(k, sd) - 0.5) * len * 0.3, an = ang + (hsh(k, sd + 2) - 0.5) * 0.5, ln = len * (0.6 + 0.6 * hsh(k, sd + 5)); x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + Math.cos(an) * ln * 0.5 + (hsh(k, 9) - 0.5) * len * 0.2, sy + Math.sin(an) * ln * 0.5, sx + Math.cos(an) * ln, sy + Math.sin(an) * ln); x.stroke(); } };
    const cap = (y0, h0, col) => { const g = x.createLinearGradient(cx - a, 0, cx + a, 0); g.addColorStop(0, shade(col, -0.6)); g.addColorStop(0.4, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.5)); x.fillStyle = g; x.beginPath(); x.moveTo(cx - a * 1.02, y0); x.quadraticCurveTo(cx - a * 1.05, y0 - h0, cx, y0 - h0 * 1.12); x.quadraticCurveTo(cx + a * 1.05, y0 - h0, cx + a * 1.02, y0); x.closePath(); x.fill(); };
    if (hs === 'salaryman') { x.beginPath(); x.ellipse(cx, cy - b * 0.62, a * 0.98, b * 0.42, 0, Math.PI, 0); x.fill(); strands(cx - a * 0.9, cy - b * 0.82, cx + a * 0.6, cy - b * 0.95, 34, a * 0.7, 0.15, 'rgba(40,32,28,.8)'); }
    else if (hs === 'child') { x.beginPath(); x.moveTo(cx - a * 1.02, cy - b * 0.25); x.quadraticCurveTo(cx - a * 1.1, cy - b * 1.18, cx, cy - b * 1.15); x.quadraticCurveTo(cx + a * 1.1, cy - b * 1.18, cx + a * 1.02, cy - b * 0.25); x.lineTo(cx + a * 0.8, cy - b * 0.5); x.lineTo(cx - a * 0.8, cy - b * 0.5); x.closePath(); x.fill(); strands(cx - a * 0.85, cy - b * 0.62, cx + a * 0.85, cy - b * 0.62, 40, b * 0.22, Math.PI / 2, 'rgba(70,50,40,.7)'); }
    else if (hs === 'nurse') { x.beginPath(); x.ellipse(cx, cy - b * 0.6, a * 1.02, b * 0.48, 0, Math.PI, 0); x.fill(); strands(cx - a, cy - b * 0.6, cx + a, cy - b * 0.6, 30, a * 0.5, -1.2, 'rgba(70,46,36,.7)'); x.fillStyle = '#f2f0ea'; x.beginPath(); x.moveTo(cx - a * 0.6, cy - b * 0.92); x.lineTo(cx + a * 0.6, cy - b * 0.92); x.lineTo(cx + a * 0.5, cy - b * 1.22); x.lineTo(cx - a * 0.5, cy - b * 1.22); x.closePath(); x.fill(); x.strokeStyle = 'rgba(90,90,100,.5)'; x.lineWidth = a * 0.02; x.stroke(); x.fillStyle = '#b84a5a'; x.fillRect(cx - a * 0.05, cy - b * 1.16, a * 0.1, b * 0.18); x.fillRect(cx - a * 0.12, cy - b * 1.1, a * 0.24, b * 0.06); }
    else if (hs === 'police') { cap(cy - b * 0.6, b * 0.6, '#1c2a46'); x.fillStyle = '#0b0f1a'; x.beginPath(); x.ellipse(cx, cy - b * 0.58, a * 1.12, b * 0.12, 0, 0, Math.PI); x.fill(); x.fillStyle = '#c9a640'; ell(cx, cy - b * 0.88, a * 0.12, b * 0.1); x.fill(); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(cx - a, cy - b * 0.6, a * 2, b * 0.18); }
    else if (hs === 'doll') { x.beginPath(); x.ellipse(cx, cy - b * 0.55, a * 1.08, b * 0.62, 0, Math.PI, 0); x.fill(); strands(cx - a, cy - b * 0.62, cx + a, cy - b * 0.62, 36, b * 0.28, Math.PI / 2, 'rgba(250,225,150,.6)'); x.fillStyle = '#e09ab3'; x.beginPath(); x.ellipse(cx + a * 0.7, cy - b * 1.05, a * 0.32, b * 0.16, 0.5, 0, TAU); x.ellipse(cx + a * 0.2, cy - b * 1.12, a * 0.32, b * 0.16, -0.5, 0, TAU); x.fill(); }
    else if (hs === 'sdf') { cap(cy - b * 0.45, b * 0.78, '#4a5638'); x.fillStyle = 'rgba(30,36,20,.55)'; for (let k = 0; k < 14; k++) { ell(cx + (hsh(k, 3) - 0.5) * a * 1.7, cy - b * (0.55 + hsh(k, 4) * 0.55), a * 0.14, b * 0.07, hsh(k, 5) * 3); x.fill(); } x.strokeStyle = 'rgba(20,20,14,.8)'; x.lineWidth = a * 0.04; x.beginPath(); x.moveTo(cx - a * 0.95, cy - b * 0.45); x.quadraticCurveTo(cx - a * 0.85, cy + b * 0.7, cx - a * 0.4, cy + b * 0.95); x.moveTo(cx + a * 0.95, cy - b * 0.45); x.quadraticCurveTo(cx + a * 0.85, cy + b * 0.7, cx + a * 0.4, cy + b * 0.95); x.stroke(); }
    else if (hs === 'hina') { x.beginPath(); x.moveTo(cx - a * 1.18, cy + b * 0.4); x.quadraticCurveTo(cx - a * 1.2, cy - b * 1.25, cx, cy - b * 1.2); x.quadraticCurveTo(cx + a * 1.2, cy - b * 1.25, cx + a * 1.18, cy + b * 0.4); x.lineTo(cx + a * 0.9, cy + b * 0.4); x.lineTo(cx + a * 0.9, cy - b * 0.5); x.lineTo(cx - a * 0.9, cy - b * 0.5); x.lineTo(cx - a * 0.9, cy + b * 0.4); x.closePath(); x.fill(); strands(cx - a * 0.9, cy - b * 0.98, cx + a * 0.9, cy - b * 0.98, 44, b * 0.45, Math.PI / 2, 'rgba(60,50,60,.55)'); x.fillStyle = '#d8b040'; x.fillRect(cx - a * 0.5, cy - b * 1.28, a, b * 0.08); }
    else if (hs === 'woman') { x.beginPath(); x.moveTo(cx - a * 1.2, cy + b * 0.5); x.quadraticCurveTo(cx - a * 1.25, cy - b * 1.2, cx + a * 0.2, cy - b * 1.12); x.quadraticCurveTo(cx + a * 1.25, cy - b * 1.0, cx + a * 1.2, cy + b * 0.5); x.lineTo(cx + a * 0.88, cy + b * 0.3); x.quadraticCurveTo(cx + a * 0.6, cy - b * 0.6, cx - a * 0.2, cy - b * 0.72); x.quadraticCurveTo(cx - a * 0.8, cy - b * 0.5, cx - a * 0.9, cy + b * 0.3); x.closePath(); x.fill(); strands(cx - a, cy - b * 0.9, cx + a, cy - b * 0.9, 40, b * 0.9, Math.PI / 2, 'rgba(110,60,40,.45)'); x.fillStyle = '#e6c04a'; ell(cx - a * 0.98, cy + b * 0.28, a * 0.06, a * 0.06); x.fill(); ell(cx + a * 0.98, cy + b * 0.28, a * 0.06, a * 0.06); x.fill(); }
    else if (hs === 'elder') { strands(cx - a * 1.0, cy - b * 0.2, cx - a * 0.7, cy - b * 0.8, 18, a * 0.35, -2.2, 'rgba(230,230,230,.75)'); strands(cx + a * 0.7, cy - b * 0.8, cx + a * 1.0, cy - b * 0.2, 18, a * 0.35, -0.9, 'rgba(230,230,230,.75)'); x.strokeStyle = 'rgba(70,34,36,.3)'; x.lineWidth = a * 0.02; for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(cx + sg * a * 0.72, cy - b * (0.08 - k * 0.07)); x.lineTo(cx + sg * a * (0.92 - k * 0.02), cy - b * (0.14 - k * 0.1)); x.stroke(); } }
    // 髪型をふやした（はげ・坊主・くせ毛・おだんご・ひとつ結び・おかっぱ）
    if (hs === 'bald') { x.fillStyle = 'rgba(255,245,235,.28)'; ell(cx - a * 0.2, cy - b * 0.82, a * 0.4, b * 0.12, -0.2); x.fill(); strands(cx - a * 1.0, cy - b * 0.1, cx - a * 0.85, cy - b * 0.45, 12, a * 0.2, -2.4, shade(P.hairC, 0, 0.7)); strands(cx + a * 0.85, cy - b * 0.45, cx + a * 1.0, cy - b * 0.1, 12, a * 0.2, -0.7, shade(P.hairC, 0, 0.7)); }
    else if (hs === 'buzz') { x.fillStyle = shade(P.hairC, 0, 0.55); x.beginPath(); x.ellipse(cx, cy - b * 0.5, a * 1.0, b * 0.52, 0, Math.PI, 0); x.fill(); x.fillStyle = shade(P.hairC, -0.3, 0.5); for (let k = 0; k < 60; k++) { const an = Math.PI + hsh(k, sd) * Math.PI, rr = 0.5 + 0.5 * hsh(k, sd + 1); ell(cx + Math.cos(an) * a * rr, cy - b * 0.5 + Math.sin(an) * b * 0.5 * rr, a * 0.025, a * 0.025); x.fill(); } }
    else if (hs === 'curly') { for (let k = 0; k < 34; k++) { const an = Math.PI * (0.95 + 1.1 * hsh(k, sd)), rr = 0.75 + 0.35 * hsh(k, sd + 2), qx = cx + Math.cos(an) * a * 1.08 * rr, qy = cy - b * 0.35 + Math.sin(an) * b * 0.9 * rr, cr = a * (0.16 + 0.12 * hsh(k, sd + 3)); const g = x.createRadialGradient(qx - cr * 0.3, qy - cr * 0.3, 0, qx, qy, cr); g.addColorStop(0, shade(P.hairC, 0.3)); g.addColorStop(1, shade(P.hairC, -0.4)); x.fillStyle = g; ell(qx, qy, cr, cr); x.fill(); } }
    else if (hs === 'bun' || hs === 'pony' || hs === 'bob') { x.beginPath(); x.ellipse(cx, cy - b * 0.55, a * 1.04, b * 0.55, 0, Math.PI, 0); x.fill(); x.beginPath(); x.moveTo(cx - a * 1.04, cy - b * 0.55); x.quadraticCurveTo(cx - a * 0.3, cy - b * 0.35, cx + a * 0.2, cy - b * 0.7); x.quadraticCurveTo(cx + a * 0.7, cy - b * 0.45, cx + a * 1.04, cy - b * 0.55); x.fill(); strands(cx - a * 0.9, cy - b * 0.9, cx + a * 0.9, cy - b * 0.9, 28, a * 0.45, 1.6, shade(P.hairC, 0.25, 0.6));
      if (hs === 'bun') { const g = x.createRadialGradient(cx - a * 0.1, cy - b * 1.25, 0, cx, cy - b * 1.2, a * 0.4); g.addColorStop(0, shade(P.hairC, 0.3)); g.addColorStop(1, shade(P.hairC, -0.4)); x.fillStyle = g; ell(cx, cy - b * 1.18, a * 0.36, b * 0.26); x.fill(); }
      if (hs === 'pony') { x.fillStyle = shade(P.hairC, -0.1); x.beginPath(); x.moveTo(cx + a * 0.85, cy - b * 0.7); x.quadraticCurveTo(cx + a * 1.6, cy - b * 0.4, cx + a * 1.25, cy + b * 0.7); x.quadraticCurveTo(cx + a * 1.25, cy - b * 0.1, cx + a * 0.95, cy - b * 0.45); x.fill(); }
      if (hs === 'bob') { x.fillStyle = P.hairC; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(cx + sg * a * 1.04, cy - b * 0.55); x.quadraticCurveTo(cx + sg * a * 1.22, cy + b * 0.2, cx + sg * a * 1.1, cy + b * 0.55); x.lineTo(cx + sg * a * 0.88, cy + b * 0.5); x.quadraticCurveTo(cx + sg * a * 0.95, cy - b * 0.1, cx + sg * a * 0.8, cy - b * 0.5); x.fill(); } x.fillRect(cx - a * 0.85, cy - b * 0.75, a * 1.7, b * 0.3); } }
    // 口ひげ・あごひげ・そばかす
    if (P.mus) { x.fillStyle = shade(P.hairC, -0.1, 0.85); const my2 = cy + b * 0.4; x.beginPath(); x.moveTo(cx - a * 0.55, my2 + b * 0.02); x.quadraticCurveTo(cx - a * 0.25, my2 - b * 0.12, cx, my2 - b * 0.05); x.quadraticCurveTo(cx + a * 0.25, my2 - b * 0.12, cx + a * 0.58, my2 - b * 0.01); x.quadraticCurveTo(cx + a * 0.3, my2 + b * 0.02, cx, my2 + b * 0.0); x.quadraticCurveTo(cx - a * 0.3, my2 + b * 0.03, cx - a * 0.55, my2 + b * 0.02); x.fill(); }
    if (P.beard) { x.fillStyle = shade(P.hairC, 0, 0.35); for (let k = 0; k < 140; k++) { const u = hsh(k, sd + 9) * 2 - 1, v = hsh(k, sd + 10); const qx = cx + u * a * 0.9, qy = cy + b * (0.35 + 0.62 * v) - Math.abs(u) * b * 0.25; if (qy > cy + b * (1 - 0.3 * u * u)) continue; ell(qx, qy, a * 0.022, a * 0.022); x.fill(); } }
    if (P.freck) { x.fillStyle = 'rgba(120,60,40,.45)'; for (let k = 0; k < 22; k++) { const sg = k % 2 ? 1 : -1; ell(cx + sg * a * (0.3 + 0.35 * hsh(k, sd + 11)), cy + b * (0.08 + 0.2 * hsh(k, sd + 12)), a * 0.018, a * 0.016); x.fill(); } }
    // 帽子（料理人の帽子・ヘルメット・野球帽・麦わら帽子・ベレー・中折れ帽・ニット帽・フード・看護帽・警官の帽子）
    if (P.hat) {
      const hc2 = P.hatC || '#2a2a30';
      if (P.hat === 'toque') { const g = x.createLinearGradient(cx - a, 0, cx + a, 0); g.addColorStop(0, '#9c9a94'); g.addColorStop(0.45, '#f8f6f0'); g.addColorStop(1, '#a8a6a0'); x.fillStyle = g; x.fillRect(cx - a * 0.92, cy - b * 1.05, a * 1.84, b * 0.42); for (let k = 0; k < 4; k++) { ell(cx - a * 0.6 + k * a * 0.4, cy - b * 1.45, a * 0.42, b * 0.52); x.fill(); } x.strokeStyle = 'rgba(80,78,72,.45)'; x.lineWidth = Math.max(1, a * 0.025); for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(cx - a * 0.7 + k * a * 0.35, cy - b * 1.05); x.lineTo(cx - a * 0.65 + k * a * 0.33, cy - b * 1.7); x.stroke(); } }
      else if (P.hat === 'helmet') { cap(cy - b * 0.55, b * 0.75, hc2); x.fillStyle = shade(hc2, -0.3); x.beginPath(); x.ellipse(cx, cy - b * 0.55, a * 1.2, b * 0.1, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = shade(hc2, 0.3); x.lineWidth = a * 0.06; x.beginPath(); x.moveTo(cx, cy - b * 1.3); x.lineTo(cx, cy - b * 0.65); x.stroke(); }
      else if (P.hat === 'cap') { cap(cy - b * 0.6, b * 0.55, hc2); x.fillStyle = shade(hc2, -0.45); x.beginPath(); x.ellipse(cx + a * 0.25, cy - b * 0.58, a * 0.95, b * 0.12, 0.05, 0, Math.PI); x.fill(); x.fillStyle = 'rgba(240,236,220,.7)'; ell(cx, cy - b * 0.9, a * 0.16, b * 0.08); x.fill(); }
      else if (P.hat === 'straw') { x.fillStyle = '#c8a860'; x.beginPath(); x.ellipse(cx, cy - b * 0.62, a * 1.9, b * 0.28, 0, 0, TAU); x.fill(); cap(cy - b * 0.62, b * 0.5, '#d8b870'); x.fillStyle = '#7a2a20'; x.fillRect(cx - a * 0.98, cy - b * 0.78, a * 1.96, b * 0.1); x.strokeStyle = 'rgba(110,80,30,.5)'; x.lineWidth = Math.max(0.8, a * 0.015); for (let k = 0; k < 24; k++) { const an = k / 24 * TAU; x.beginPath(); x.moveTo(cx + Math.cos(an) * a * 1.0, cy - b * 0.62 + Math.sin(an) * b * 0.15); x.lineTo(cx + Math.cos(an) * a * 1.85, cy - b * 0.62 + Math.sin(an) * b * 0.27); x.stroke(); } }
      else if (P.hat === 'beret') { const g = x.createRadialGradient(cx - a * 0.3, cy - b * 1.0, 0, cx, cy - b * 0.85, a * 1.2); g.addColorStop(0, shade(hc2, 0.3)); g.addColorStop(1, shade(hc2, -0.5)); x.fillStyle = g; x.beginPath(); x.ellipse(cx + a * 0.15, cy - b * 0.85, a * 1.15, b * 0.32, -0.12, 0, TAU); x.fill(); }
      else if (P.hat === 'fedora') { x.fillStyle = shade(hc2, -0.3); x.beginPath(); x.ellipse(cx, cy - b * 0.62, a * 1.5, b * 0.16, 0, 0, TAU); x.fill(); cap(cy - b * 0.62, b * 0.62, hc2); x.fillStyle = shade(hc2, -0.6); x.fillRect(cx - a * 0.98, cy - b * 0.8, a * 1.96, b * 0.12); }
      else if (P.hat === 'beanie') { cap(cy - b * 0.5, b * 0.7, hc2); x.fillStyle = shade(hc2, -0.2); x.fillRect(cx - a * 1.02, cy - b * 0.68, a * 2.04, b * 0.2); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = a * 0.02; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(cx - a * 0.9 + k * a * 0.22, cy - b * 0.5); x.lineTo(cx - a * 0.85 + k * a * 0.2, cy - b * 1.1); x.stroke(); } if (hsh(1, sd) < 0.6) { x.fillStyle = shade(hc2, 0.25); ell(cx, cy - b * 1.32, a * 0.2, a * 0.2); x.fill(); } }
      else if (P.hat === 'hood') { const g = x.createRadialGradient(cx, cy, a * 0.8, cx, cy, a * 1.45); g.addColorStop(0, shade(hc2, -0.6)); g.addColorStop(1, shade(hc2, 0.05)); x.fillStyle = g; x.beginPath(); x.moveTo(cx - a * 1.2, cy + b * 0.9); x.quadraticCurveTo(cx - a * 1.45, cy - b * 1.4, cx, cy - b * 1.32); x.quadraticCurveTo(cx + a * 1.45, cy - b * 1.4, cx + a * 1.2, cy + b * 0.9); x.lineTo(cx + a * 0.98, cy + b * 0.2); x.quadraticCurveTo(cx + a * 0.95, cy - b * 1.02, cx, cy - b * 1.02); x.quadraticCurveTo(cx - a * 0.95, cy - b * 1.02, cx - a * 0.98, cy + b * 0.2); x.closePath(); x.fill(); }
      else if (P.hat === 'nursecap') { x.fillStyle = '#f4f2ec'; x.beginPath(); x.moveTo(cx - a * 0.6, cy - b * 0.9); x.lineTo(cx + a * 0.6, cy - b * 0.9); x.lineTo(cx + a * 0.45, cy - b * 1.25); x.lineTo(cx - a * 0.45, cy - b * 1.25); x.closePath(); x.fill(); }
      else if (P.hat === 'police') { cap(cy - b * 0.6, b * 0.6, '#1c2a46'); x.fillStyle = '#0b0f1a'; x.beginPath(); x.ellipse(cx, cy - b * 0.58, a * 1.12, b * 0.12, 0, 0, Math.PI); x.fill(); x.fillStyle = '#c9a640'; ell(cx, cy - b * 0.88, a * 0.12, b * 0.1); x.fill(); }
    }
    // 眼鏡（会社員）：分厚いレンズが目をさらに大きく見せる
    if (P.glasses) { x.strokeStyle = '#151214'; x.lineWidth = Math.max(1.5, a * 0.05); for (const sg of [-1, 1]) { ell(cx + sg * exs, ey, er * 1.45, er * 1.35); x.stroke(); } x.beginPath(); x.moveTo(cx - exs + er * 1.45, ey - er * 0.3); x.quadraticCurveTo(cx, ey - er * 0.6, cx + exs - er * 1.45, ey - er * 0.3); x.stroke(); x.fillStyle = 'rgba(220,235,255,.12)'; for (const sg of [-1, 1]) { ell(cx + sg * exs, ey, er * 1.42, er * 1.32); x.fill(); } }
    // 画素ごとの粒子と、影の中の細かな斜線（チョークの手ざわり）
    const id = x.getImageData(0, 0, S, S), d = id.data;
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
      const i = (yy * S + xx) * 4; if (d[i + 3] < 8) continue;
      const l = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255;
      let k = 0.9 + 0.2 * hsh(xx * 0.37, yy * 0.53);
      if (((xx + yy * 1.7) % 6) < 1 && l < 0.55) k *= 0.72 + 0.2 * l;
      if (((xx * 0.6 - yy) % 9 + 9) % 9 < 0.8 && l < 0.3) k *= 0.8;
      d[i] = Math.min(255, d[i] * k); d[i + 1] = Math.min(255, d[i + 1] * k); d[i + 2] = Math.min(255, d[i + 2] * k);
    }
    x.putImageData(id, 0, 0);
    hc = { c, S, cx, cy, ex: exs, ey: ey - cy, er };
    R3P.heads.set(key, hc);
    return hc;
  }
  // 頭を描く。瞳だけは毎回描き、まっすぐこちらに固定する（コマ撮りのように、ほんの少しだけ震える）
  function r3DrawHead(ctx, type, hx, hy, fw, tilt, tq) {
    const px = Math.max(12, Math.round(fw / 4) * 4), h = r3Head(type, px), s = fw / px;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt || 0); ctx.scale(s, s);
    ctx.drawImage(h.c, -h.cx, -h.cy);
    for (const sg of [-1, 1]) {
      const R = h.er * (sg > 0 ? 1.04 : 1), ex = sg * h.ex - sg * R * 0.05 + (hsh(tq, sg) - 0.5) * R * 0.05, ey = h.ey + (sg > 0 ? -h.er * 0.04 : 0) + (hsh(tq, sg + 3) - 0.5) * R * 0.05;
      const ir = R * 0.2, ig = ctx.createRadialGradient(ex, ey, ir * 0.2, ex, ey, ir);
      ig.addColorStop(0, '#2a2a26'); ig.addColorStop(0.6, '#5d5a4c'); ig.addColorStop(1, 'rgba(30,26,22,.95)');
      ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(ex, ey, ir, 0, TAU); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex, ey, ir * 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(ex - ir * 0.35, ey - ir * 0.4, Math.max(0.6, ir * 0.18), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // 仕事ごとの服と持ち物（郵便かばん・エプロン・反射ベスト・リュック・セーラー襟・聴診器・段ボール箱・首の手ぬぐい・買い物袋・風船・花束・こうもり傘・警官のベルト）
  function r5Extras(ctx, P, X, Y, h, hipY, shY, lean, hand, ph, dir, x0, stand) {
    const lw = (k) => { ctx.lineWidth = Math.max(0.8, h * k); };
    const rr = (x, y, w, hh, col, col2) => { const xa = Math.min(x, x + w), g = ctx.createLinearGradient(xa, 0, xa + Math.abs(w), 0); g.addColorStop(0, shade(col, -0.45)); g.addColorStop(0.5, shade(col, 0.1)); g.addColorStop(1, shade(col2 || col, -0.35)); ctx.fillStyle = g; ctx.fillRect(xa, y, Math.abs(w), hh); };
    const hx = X(hand[0]), hy = Y(hand[1]);
    if (P.vest) { // 反射ベスト：胴にかぶせ、光る帯を二本
      ctx.save(); ctx.globalAlpha = 0.88; const g = ctx.createLinearGradient(X(-h * 0.09), 0, X(h * 0.09 + lean), 0); g.addColorStop(0, shade(P.vest, -0.5)); g.addColorStop(0.6, P.vest); g.addColorStop(1, shade(P.vest, -0.3)); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(X(-h * 0.07 + lean * 0.4), Y(shY - h * 0.01)); ctx.lineTo(X(h * 0.07 + lean), Y(shY - h * 0.01)); ctx.lineTo(X(h * 0.075), Y(hipY + h * 0.01)); ctx.lineTo(X(-h * 0.075), Y(hipY + h * 0.01)); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(230,236,240,.85)'; for (const f of [0.3, 0.62]) { const yy = Y(hipY + (shY - hipY) * f); ctx.fillRect(Math.min(X(-h * 0.075), X(h * 0.075)), yy, h * 0.15, h * 0.012); } ctx.restore();
    }
    if (P.apron) { // エプロン：胸から、ひざの上まで
      ctx.fillStyle = shade(P.apron, 0); ctx.beginPath(); ctx.moveTo(X(h * 0.035 + lean * 0.8), Y(shY - h * 0.05)); ctx.lineTo(X(h * 0.075 + lean * 0.7), Y(shY - h * 0.05)); ctx.quadraticCurveTo(X(h * 0.1 + lean * 0.5), Y(hipY + h * 0.04), X(h * 0.095), Y(h * 0.3)); ctx.lineTo(X(h * 0.02), Y(h * 0.3)); ctx.quadraticCurveTo(X(h * 0.03), Y(hipY), X(h * 0.035 + lean * 0.8), Y(shY - h * 0.05)); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.3)'; lw(0.003); ctx.beginPath(); ctx.moveTo(X(-h * 0.07), Y(hipY + h * 0.05)); ctx.lineTo(X(h * 0.06), Y(hipY + h * 0.05)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(X(-h * 0.07), Y(hipY + h * 0.05)); ctx.quadraticCurveTo(X(-h * 0.1), Y(hipY), X(-h * 0.09), Y(hipY - h * 0.06)); ctx.stroke();
    }
    if (P.sailor) { ctx.fillStyle = P.coat === '#1a2030' ? '#f0eee8' : shade(P.coat, -0.4); ctx.beginPath(); ctx.moveTo(X(-h * 0.06 + lean * 0.4), Y(shY + h * 0.005)); ctx.lineTo(X(h * 0.02 + lean), Y(shY + h * 0.005)); ctx.lineTo(X(-h * 0.07), Y(shY - h * 0.08)); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#a82030'; ctx.beginPath(); ctx.moveTo(X(h * 0.055 + lean), Y(shY - h * 0.03)); ctx.lineTo(X(h * 0.085 + lean), Y(shY - h * 0.1)); ctx.lineTo(X(h * 0.05 + lean), Y(shY - h * 0.08)); ctx.fill(); }
    if (P.steth) { ctx.strokeStyle = '#1a1a1e'; lw(0.006); ctx.beginPath(); ctx.moveTo(X(h * 0.0 + lean * 0.6), Y(shY + h * 0.01)); ctx.quadraticCurveTo(X(h * 0.07 + lean), Y(shY - h * 0.06), X(h * 0.05 + lean * 0.8), Y(shY - h * 0.14)); ctx.stroke(); ctx.fillStyle = '#b8bcc2'; ctx.beginPath(); ctx.arc(X(h * 0.05 + lean * 0.8), Y(shY - h * 0.15), h * 0.012, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a4a8a'; ctx.fillRect(Math.min(X(h * 0.02 + lean), X(h * 0.05 + lean)), Y(shY - h * 0.05), h * 0.03, h * 0.008); }
    if (P.towel) { ctx.fillStyle = '#ecebe4'; ctx.beginPath(); ctx.ellipse(X(lean * 0.6), Y(shY + h * 0.01), h * 0.05, h * 0.018, 0, 0, TAU); ctx.fill(); ctx.fillRect(Math.min(X(h * 0.03 + lean), X(h * 0.045 + lean)), Y(shY), h * 0.015, h * 0.07); }
    if (P.job === 'jogger') { ctx.strokeStyle = 'rgba(240,240,236,.7)'; lw(0.006); ctx.beginPath(); ctx.moveTo(X(-h * 0.06), Y(hipY - h * 0.02)); ctx.lineTo(X(-h * 0.05), Y(h * 0.08)); ctx.stroke(); }
    if (P.police) { ctx.fillStyle = '#111'; ctx.fillRect(Math.min(X(-h * 0.065), X(h * 0.065)), Y(hipY + h * 0.06), h * 0.13, h * 0.025); ctx.fillStyle = '#c9a640'; ctx.beginPath(); ctx.arc(X(h * 0.05 + lean), Y(shY - h * 0.07), h * 0.012, 0, TAU); ctx.fill(); }
    if (P.bag === 'pack') { const bx = X(-h * 0.07), w = -h * 0.08 * dir; rr(bx, Y(shY - h * 0.01), w, h * 0.2, P.packC); ctx.strokeStyle = 'rgba(0,0,0,.4)'; lw(0.004); ctx.beginPath(); ctx.moveTo(X(-h * 0.07), Y(shY - h * 0.02)); ctx.lineTo(X(h * 0.02 + lean), Y(shY - h * 0.1)); ctx.stroke(); }
    if (P.bag === 'mail') { // 肩から斜めにかけた郵便かばん。はみ出した手紙
      ctx.strokeStyle = '#2a1c14'; lw(0.012); ctx.beginPath(); ctx.moveTo(X(h * 0.05 + lean), Y(shY)); ctx.lineTo(X(-h * 0.06), Y(hipY + h * 0.02)); ctx.stroke();
      const bx = X(-h * 0.06), by = Y(hipY + h * 0.06); ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.06 * dir); ctx.fillStyle = '#f4f2e8'; for (let k = 0; k < 4; k++) { ctx.save(); ctx.rotate((hsh(k, P.sd) - 0.5) * 0.5); ctx.fillRect(-h * 0.05 + k * h * 0.02, -h * 0.03, h * 0.04, h * 0.03); ctx.restore(); } rr(-h * 0.08, -h * 0.005, h * 0.16, h * 0.11, '#5a3a22'); ctx.fillStyle = shade('#5a3a22', -0.3); ctx.fillRect(-h * 0.08, -h * 0.005, h * 0.16, h * 0.035); ctx.restore();
    }
    if (P.bag === 'box') { const bw = h * 0.16, bh2 = h * 0.12, bx = hx - bw / 2 + dir * h * 0.04, by = hy - bh2 * 0.8; rr(bx, by, bw, bh2, '#b08a58'); ctx.fillStyle = 'rgba(200,180,130,.8)'; ctx.fillRect(bx, by + bh2 * 0.42, bw, bh2 * 0.14); ctx.strokeStyle = 'rgba(60,40,20,.5)'; lw(0.003); ctx.strokeRect(bx, by, bw, bh2); }
    if (P.bag === 'groc') { ctx.strokeStyle = 'rgba(220,220,210,.8)'; lw(0.004); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - h * 0.03, hy + h * 0.04); ctx.moveTo(hx, hy); ctx.lineTo(hx + h * 0.03, hy + h * 0.04); ctx.stroke(); ctx.fillStyle = 'rgba(232,232,224,.75)'; ctx.beginPath(); ctx.moveTo(hx - h * 0.05, hy + h * 0.04); ctx.lineTo(hx + h * 0.05, hy + h * 0.04); ctx.lineTo(hx + h * 0.06, hy + h * 0.15); ctx.lineTo(hx - h * 0.06, hy + h * 0.15); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4a7a2a'; lw(0.01); ctx.beginPath(); ctx.moveTo(hx + h * 0.01, hy + h * 0.08); ctx.lineTo(hx + h * 0.05, hy - h * 0.06); ctx.stroke(); ctx.strokeStyle = '#e8e8dc'; ctx.beginPath(); ctx.moveTo(hx + h * 0.01, hy + h * 0.1); ctx.lineTo(hx + h * 0.02, hy + h * 0.06); ctx.stroke(); }
    if (P.bag === 'flowers') { ctx.fillStyle = '#e8e0cc'; ctx.beginPath(); ctx.moveTo(hx, hy + h * 0.02); ctx.lineTo(hx + dir * h * 0.08, hy - h * 0.09); ctx.lineTo(hx + dir * h * 0.01, hy - h * 0.11); ctx.closePath(); ctx.fill(); for (let k = 0; k < 6; k++) { ctx.fillStyle = ['#c02a3a', '#e8c020', '#f0f0ec', '#a04aa0'][k % 4]; ctx.beginPath(); ctx.arc(hx + dir * h * (0.02 + 0.05 * hsh(k, P.sd)), hy - h * (0.09 + 0.04 * hsh(k, P.sd + 1)), h * 0.014, 0, TAU); ctx.fill(); } }
    if (P.bag === 'umb') { ctx.strokeStyle = '#2a2a2a'; lw(0.006); ctx.beginPath(); ctx.moveTo(hx, hy - h * 0.02); ctx.lineTo(hx + dir * h * 0.04, Y(0)); ctx.stroke(); ctx.fillStyle = P.umbC; ctx.beginPath(); ctx.moveTo(hx + dir * h * 0.005, hy + h * 0.05); ctx.lineTo(hx + dir * h * 0.045, Y(h * 0.02)); ctx.lineTo(hx + dir * h * 0.01, Y(h * 0.02)); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(hx - dir * h * 0.012, hy - h * 0.02, h * 0.012, Math.PI, 0); ctx.stroke(); }
    if (P.bag === 'balloon') { const bx = hx + dir * h * 0.1 + Math.sin(ph * 0.5) * h * 0.02, by = Y(h * 1.3); ctx.strokeStyle = 'rgba(230,230,220,.6)'; lw(0.003); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + dir * h * 0.15, (hy + by) / 2, bx, by + h * 0.08); ctx.stroke(); const g = ctx.createRadialGradient(bx - h * 0.025, by - h * 0.03, h * 0.005, bx, by, h * 0.08); g.addColorStop(0, shade(P.balC, 0.45)); g.addColorStop(0.6, P.balC); g.addColorStop(1, shade(P.balC, -0.5)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(bx, by, h * 0.065, h * 0.08, 0, 0, TAU); ctx.fill(); }
  }
  // 体（横向きに歩く）＋ 正面を向いた頭。st：{ ph 歩く位相, dir 進む向き, tilt 首のかしげ, stand 立ち止まり（0〜1）, tq コマの番号 }
  function drawPerson(ctx, type, x, feet, h, st) {
    const P = P3[type] || P3.salaryman, dir = st.dir || 1, stand = st.stand || 0, ph = st.ph || 0;
    const bt = P.base || type; // 毎回ちがう人は、もとの体つき（会社員・子ども・女の人・お年寄り）を借りて、背の高さ・太さを変える
    if (P.hk) h *= P.hk;
    const hd = h / P.k, fw = hd * 0.82;
    const bob = (1 - Math.cos(ph * 2)) * h * 0.007 * (1 - stand);
    const X = (v) => x + v * dir, Y = (v) => feet - v;
    const hipY = h * 0.49 - bob, shY = h * (P.kid ? 0.74 : 0.8) - bob, lean = (P.old ? 0.07 : 0.015) * h;
    const leg = (i, far) => {
      if (bt === 'hina') return;
      const s = Math.sin(ph + i * Math.PI) * (1 - stand), th = (P.doll ? 0.28 : 0.42) * s, kb = (P.doll ? 0.05 : 0.12) + (P.doll ? 0.15 : 0.75) * Math.max(0, Math.cos(ph + i * Math.PI)) * (1 - stand);
      const L1 = h * 0.235, L2 = h * 0.225, hx = 0, hy = hipY;
      const kx = hx + Math.sin(th) * L1, ky = hy - Math.cos(th) * L1, ax = kx + Math.sin(th - kb) * L2, ay = ky - Math.cos(th - kb) * L2;
      const col = far ? shade(P.pants, -0.22) : P.pants;
      r3Limb(ctx, X(hx), Y(hy), X(kx), Y(ky), h * 0.045, h * 0.035, col, far ? -0.05 : 0);
      r3Limb(ctx, X(kx), Y(ky), X(ax), Y(ay), h * 0.035, h * 0.025, bt === 'doll' || bt === 'child' ? '#ece6e0' : col, far ? -0.1 : 0);
      ctx.fillStyle = far ? shade(P.shoe, -0.3) : P.shoe; ctx.beginPath(); ctx.ellipse(X(ax + h * 0.035), Y(ay - h * 0.01), h * 0.055, h * 0.022, 0, 0, TAU); ctx.fill();
    };
    const arm = (i, far) => {
      const s = Math.sin(ph + i * Math.PI) * (1 - stand);
      const a1 = -0.36 * s + (P.old ? 0.25 : 0), a2 = a1 + 0.25 + 0.3 * Math.max(0, -s);
      const L1 = h * 0.17, L2 = h * 0.16, sx = lean * 0.6, sy = shY - h * 0.02;
      const ex = sx + Math.sin(a1) * L1, ey = sy - Math.cos(a1) * L1, wx = ex + Math.sin(a2) * L2, wy = ey - Math.cos(a2) * L2;
      const col = far ? shade(P.coat, -0.22) : P.coat, big = bt === 'hina' ? 1.7 : 1;
      r3Limb(ctx, X(sx), Y(sy), X(ex), Y(ey), h * 0.034 * big, h * 0.029 * big, col, far ? -0.06 : 0);
      r3Limb(ctx, X(ex), Y(ey), X(wx), Y(wy), h * 0.029 * big, h * 0.023 * big, col, far ? -0.06 : 0);
      // しわ（ひじの内側）
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(0.8, h * 0.004); ctx.beginPath(); ctx.moveTo(X(ex - h * 0.02), Y(ey + h * 0.01)); ctx.quadraticCurveTo(X(ex), Y(ey - h * 0.005), X(ex + h * 0.02), Y(ey + h * 0.012)); ctx.stroke();
      if (bt !== 'hina') { const hg = ctx.createRadialGradient(X(wx), Y(wy + h * 0.03), 0, X(wx), Y(wy + h * 0.03), h * 0.04); hg.addColorStop(0, shade(P.skin, far ? -0.25 : 0.05)); hg.addColorStop(1, shade(P.skin, -0.6)); ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(X(wx + h * 0.004), Y(wy - h * 0.03), h * 0.017, h * 0.03, dir * a2 * 0.5, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(60,30,30,.5)'; ctx.lineWidth = Math.max(0.6, h * 0.002); for (let f = -1; f <= 1; f++) { ctx.beginPath(); ctx.moveTo(X(wx + f * h * 0.007), Y(wy - h * 0.04)); ctx.lineTo(X(wx + f * h * 0.008), Y(wy - h * 0.058)); ctx.stroke(); } }
      return [wx, wy];
    };
    ctx.save(); ctx.lineJoin = 'round';
    // 足もとの影
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, feet, h * 0.14, h * 0.018, 0, 0, TAU); ctx.fill();
    ctx.save(); if (P.wb && P.wb !== 1) { ctx.translate(x, 0); ctx.scale(P.wb, 1); ctx.translate(-x, 0); }
    arm(1, true); leg(1, true);
    // 胴（横向き）：背中・腰・胸。服のしわ
    const torso = () => { ctx.beginPath(); ctx.moveTo(X(-h * 0.05 + lean * 0.4), Y(shY + h * 0.01)); ctx.quadraticCurveTo(X(-h * 0.085 + lean * 0.2), Y((shY + hipY) / 2), X(-h * 0.06), Y(hipY - h * 0.03)); ctx.lineTo(X(h * 0.06), Y(hipY - h * 0.03)); ctx.quadraticCurveTo(X(h * 0.08 + lean), Y((shY + hipY) / 2 + h * 0.04), X(h * 0.05 + lean), Y(shY)); ctx.closePath(); };
    const tg = ctx.createLinearGradient(X(-h * 0.09), 0, X(h * 0.09 + lean), 0); tg.addColorStop(0, shade(P.coat, -0.65)); tg.addColorStop(0.45, shade(P.coat, -0.05)); tg.addColorStop(0.75, shade(P.coat, 0.18)); tg.addColorStop(1, shade(P.coat, -0.45));
    ctx.fillStyle = tg; torso(); ctx.fill();
    // すそ（上着・スカート・着物）
    const hemY = P.hem != null ? h * P.hem : bt === 'hina' ? 0 : bt === 'doll' ? h * 0.3 : bt === 'woman' ? h * 0.27 : bt === 'child' ? h * 0.38 : h * 0.42, flare = bt === 'doll' ? 0.2 : bt === 'hina' ? 0.13 : bt === 'woman' ? 0.1 : 0.075;
    ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(X(-h * 0.065), Y(hipY + h * 0.04)); ctx.lineTo(X(h * 0.065 + lean * 0.5), Y(hipY + h * 0.04)); ctx.lineTo(X(h * flare + Math.sin(ph) * h * 0.01), Y(hemY)); ctx.lineTo(X(-h * flare - Math.sin(ph) * h * 0.01), Y(hemY)); ctx.closePath(); ctx.fill();
    if (bt === 'doll') { ctx.fillStyle = '#f6f0f2'; for (let k = 0; k < 9; k++) { const u = -1 + k / 4; ctx.beginPath(); ctx.arc(X(u * h * 0.2), Y(hemY), h * 0.025, 0, Math.PI); ctx.fill(); } }
    if (bt === 'hina') { for (const [k, col] of [[0, '#d8b040'], [1, '#2e5a3a'], [2, '#e8d8c8']]) { ctx.fillStyle = col; ctx.fillRect(X(-h * (flare + 0.005 * k)) - (dir < 0 ? h * (flare * 2 + 0.01 * k) : 0), Y(h * (0.012 + 0.012 * k)), h * (flare * 2 + 0.01 * k), h * 0.012); } }
    // 布のしわ：胴の中に細い影と光の線
    ctx.save(); torso(); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(0.8, h * 0.005);
    for (let k = 0; k < 6; k++) { const yy = hipY + (shY - hipY) * (0.12 + k * 0.15), xx = (hsh(k, 3) - 0.5) * h * 0.08, ln = h * (0.03 + 0.03 * hsh(k, 4)); ctx.beginPath(); ctx.moveTo(X(xx), Y(yy)); ctx.quadraticCurveTo(X(xx + ln * 0.5), Y(yy - ln * 0.2 - Math.sin(ph + k) * h * 0.004), X(xx + ln), Y(yy - ln * 0.6)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = Math.max(0.8, h * 0.003); ctx.beginPath(); ctx.moveTo(X(h * 0.045 + lean), Y(shY - h * 0.01)); ctx.quadraticCurveTo(X(h * 0.02 + lean * 0.6), Y(shY - h * 0.12), X(h * 0.05), Y(hipY + h * 0.02)); ctx.stroke(); // 前の合わせ
    ctx.strokeStyle = 'rgba(255,255,255,.1)'; for (let k = 0; k < 3; k++) { const yy = hipY + (shY - hipY) * (0.25 + k * 0.22), xx = (hsh(k, 6) - 0.3) * h * 0.06; ctx.beginPath(); ctx.moveTo(X(xx), Y(yy)); ctx.quadraticCurveTo(X(xx + h * 0.02), Y(yy - h * 0.012), X(xx + h * 0.04), Y(yy - h * 0.03)); ctx.stroke(); }
    ctx.restore();
    // 種類ごとの持ち物と服の細部
    const it = P.r5 ? ({ brief: 'salaryman', randoseru: 'child', cane: 'elder' }[P.bag] || (P.police ? 'police' : P.job === 'nurse' ? 'nurse' : '')) : type; // 持ち物は、仕事ごとに決める
    if (it === 'salaryman') { ctx.fillStyle = '#e8e4da'; ctx.beginPath(); ctx.moveTo(X(h * 0.03 + lean), Y(shY + h * 0.01)); ctx.lineTo(X(h * 0.065 + lean), Y(shY - h * 0.05)); ctx.lineTo(X(h * 0.07 + lean), Y(shY - h * 0.005)); ctx.fill(); ctx.strokeStyle = '#6e1c24'; ctx.lineWidth = h * 0.018; ctx.beginPath(); ctx.moveTo(X(h * 0.062 + lean), Y(shY - h * 0.03)); ctx.quadraticCurveTo(X(h * 0.09 + lean), Y(shY - h * 0.12), X(h * 0.08 + lean + Math.sin(ph) * h * 0.01), Y(shY - h * 0.2)); ctx.stroke(); }
    if (it === 'child') { const bg = ctx.createLinearGradient(X(-h * 0.2), 0, X(-h * 0.05), 0); bg.addColorStop(0, '#3e0e10'); bg.addColorStop(0.6, '#8c2020'); bg.addColorStop(1, '#5a1414'); ctx.fillStyle = bg; ctx.beginPath(); const bx0 = X(-h * 0.06), bx1 = X(-h * 0.19); ctx.moveTo(bx0, Y(shY + h * 0.0)); ctx.lineTo(bx1, Y(shY - h * 0.01)); ctx.quadraticCurveTo(X(-h * 0.21), Y(shY - h * 0.12), bx1, Y(shY - h * 0.2)); ctx.lineTo(bx0, Y(shY - h * 0.2)); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,200,180,.3)'; ctx.lineWidth = h * 0.004; ctx.stroke(); }
    if (it === 'police') { ctx.fillStyle = '#111'; ctx.fillRect(Math.min(X(-h * 0.065), X(h * 0.065)), Y(hipY + h * 0.06), h * 0.13, h * 0.025); ctx.fillStyle = '#c9a640'; ctx.beginPath(); ctx.arc(X(h * 0.05 + lean), Y(shY - h * 0.07), h * 0.012, 0, TAU); ctx.fill(); }
    if (it === 'sdf') { ctx.save(); torso(); ctx.clip(); ctx.fillStyle = 'rgba(30,36,22,.6)'; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.ellipse(X((hsh(k, 7) - 0.5) * h * 0.18), Y(hipY + (shY - hipY) * hsh(k, 8)), h * 0.03, h * 0.015, hsh(k, 9) * 3, 0, TAU); ctx.fill(); } ctx.restore(); ctx.fillStyle = '#3a4530'; ctx.fillRect(Math.min(X(-h * 0.06), X(-h * 0.15)), Y(shY - h * 0.02), h * 0.09, h * 0.2); }
    if (it === 'nurse') { ctx.fillStyle = 'rgba(150,190,220,.9)'; ctx.beginPath(); ctx.ellipse(X(h * 0.01 + lean * 0.6), Y(shY + h * 0.035), h * 0.035, h * 0.018, 0, 0, TAU); ctx.fill(); }
    if (it === 'woman') { ctx.strokeStyle = '#2a1410'; ctx.lineWidth = h * 0.005; ctx.beginPath(); ctx.moveTo(X(-h * 0.02), Y(shY)); ctx.lineTo(X(-h * 0.08), Y(hipY + h * 0.02)); ctx.stroke(); ctx.fillStyle = '#3a1a14'; ctx.fillRect(Math.min(X(-h * 0.13), X(-h * 0.04)), Y(hipY + h * 0.05), h * 0.09, h * 0.07); }
    leg(0, false);
    const hand = arm(0, false);
    if (it === 'salaryman') { ctx.fillStyle = '#2a1a12'; const bx = X(hand[0]) - h * 0.06, by = Y(hand[1] - h * 0.07); ctx.fillRect(bx, by, h * 0.12, h * 0.085); ctx.strokeStyle = 'rgba(255,220,180,.25)'; ctx.lineWidth = h * 0.004; ctx.strokeRect(bx, by, h * 0.12, h * 0.085); }
    if (it === 'elder') { ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = h * 0.012; ctx.beginPath(); ctx.moveTo(X(hand[0]), Y(hand[1] - h * 0.03)); ctx.lineTo(X(hand[0] + h * 0.06), Y(0)); ctx.stroke(); }
    if (P.r5) r5Extras(ctx, P, X, Y, h, hipY, shY, lean, hand, ph, dir, x, stand);
    ctx.restore();
    // 首（体はよそを向いているのに、頭だけこちらへねじれている）
    const neckX = lean * 0.75, nY = shY + h * 0.035, headY = h - hd * 0.5 - bob - (P.old ? h * 0.03 : 0) - h * 0.018;
    r3Limb(ctx, X(neckX), Y(shY - h * 0.02), X(neckX * 0.9), Y(nY + hd * 0.1), hd * 0.3, hd * 0.27, P.skin, -0.25);
    ctx.strokeStyle = 'rgba(40,15,20,.5)'; ctx.lineWidth = Math.max(0.8, h * 0.004); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(X(neckX) - hd * 0.18, Y(nY - h * (0.005 + k * 0.008))); ctx.quadraticCurveTo(X(neckX), Y(nY - h * (0.012 + k * 0.008)), X(neckX) + hd * 0.18, Y(nY - h * (0.004 + k * 0.009))); ctx.stroke(); }
    r3DrawHead(ctx, type, X(neckX), Y(headY), fw, st.tilt || 0, st.tq || 0);
    ctx.restore();
  }
  // 人をひとり、専用の下書きに描いてから、チョークの線をかけて、窓の外の絵に重ねる
  function r3Passer(c, type, x, feet, h, st) {
    const pad = h * 0.35, w = Math.ceil(h * 0.9 + pad), hh = Math.ceil(h * 1.15 + pad * 0.5);
    if (!R3P.sc) R3P.sc = D.createElement('canvas');
    const s = R3P.sc; if (s.width < w || s.height < hh) { s.width = Math.max(s.width, w); s.height = Math.max(s.height, hh); }
    const x2 = s.getContext('2d'); x2.setTransform(1, 0, 0, 1, 0, 0); x2.globalCompositeOperation = 'source-over'; x2.globalAlpha = 1; x2.clearRect(0, 0, w + 2, hh + 2);
    const ox = w / 2, oy = hh - pad * 0.2;
    drawPerson(x2, type, ox, oy, h, st);
    x2.globalCompositeOperation = 'source-atop'; x2.fillStyle = x2.createPattern(r3Hatch(), 'repeat'); x2.fillRect(0, 0, w, hh); x2.globalCompositeOperation = 'source-over';
    c.save(); if (st.alpha != null) c.globalAlpha = st.alpha; c.drawImage(s, 0, 0, w, hh, x - ox, feet - oy, w, hh); c.restore();
  }

  const smst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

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
  {
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texC = D.createElement('canvas'); texX = texC.getContext('2d');
  }
  const fxx = fx ? fx.getContext('2d') : null;

  // =====================================================================
  // 仕上げ：映画のような仕上げを全展示に共通でかける
  //   絵（WebGL）と 2D の層を一度まとめてから、光のにじみ（ブルーム）・フィルムの光のにじみ（ハレーション）・
  //   色調・フィルムの粒子・周辺の暗さをかける。毒の棟は、色のずれ（色収差）と、ゆっくり呼吸するレンズのゆがみを足す。
  //   明るさを急に変える処理はない（どの効果も一定か、何十秒もかけてゆっくり変わる）。
  //   使えない環境（フレームバッファが作れないなど）では、いままでどおり1枚で描く。
  // =====================================================================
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
        gl.uniform4f(pFin.u.uA, cfg[0], cfg[1], cfg[2], cfg[3]); gl.uniform4f(pFin.u.uInk, cfg[8] || 0, cfg[9] || 0, reduce ? 0 : (cfg[10] || 0), cfg[11] || 0); gl.uniform2f(pFin.u.uPx, 1 / w, 1 / h); gl.uniform1f(pFin.u.uLt, cfg[12] || 0.06); gl.uniform4f(pFin.u.uC, reduce ? 0 : cfg[4], cfg[5], cfg[6], reduce ? 0 : cfg[7]);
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

  // --- hooks: 森・ともしびの庭・呼吸する絵画・音の水面の、新しい仕掛けの入口---
  const R3_W = new Set(['forest', 'lamps', 'paint', 'sound']);
  function r3Act(x, y, px, py) {
    if (!R3_W.has(WORK)) return false;

    return r3NewAct(x, y, px, py);
  }
  function r3Seed() {
    { R3.lastIn = -99; R3.lan = null; R3.lanNext = 14; R3.prints = []; R3.fig = 0; R3.figPh = 0; R3.hands = 0; R3.handsOn = false; R3.slide = 0; R3.sh = null; R3.shNext = 5; }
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
  function nextView() {
    let k;
    do { k = Math.floor(R(0, LANDMARKS.length)); } while (WN.recent.includes(k));
    WN.recent.push(k); if (WN.recent.length > 8) WN.recent.shift();
    WN.prev = WN.cur; WN.cur = k; WN.slide = 0; WN.moodT++; WN.views++;
    WN.next = T + 24; // 何もしなくても、少しずつ別の窓辺へ移っていく（45秒→24秒）
    const v = WN.views;
    // ところどころ必ず、知らない人が窓の外を通る
    if ((OUT_AT.has(v) || (v > 48 && v % 7 === 0) || (v > 12 && Math.random() < 0.12)) && !WN.out) {
      const type = r5Person(); // 毎回ちがう人
      const mode = Math.random() < 0.28 ? 'approach' : 'pass';
      WN.out = { type, mode, dir: Math.random() < 0.5 ? 1 : -1, t0: T + 2.4, dur: mode === 'pass' ? 16 : 15 };
    }
    updatePlace();
  }
  const clockEl = $('clock');
  function updatePlace() { /* 場所の名前は画面に出さない */ }
  function updateClock() {
    if (!clockEl) return;
    const d = new Date(), h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
    const txt = EN ? `${((h + 11) % 12) + 1}:${m} ${h < 12 ? 'AM' : 'PM'}` : `${h < 12 ? '午前' : '午後'}${h % 12}時${m}分`;
    if (clockEl.textContent !== txt) clockEl.textContent = txt;
  }
  function winRect() {
    const a = asp(), hw = Math.min(0.36, 0.5 * a - 0.07), hh = 0.27;
    return { hw, hh, cy: 0.05 };
  }
  function drawOutside() {
    const { hw, hh } = winRect();
    const tw = r3TexW(hw), th = Math.round(tw * hh / hw); // 画面の解像度に合わせて、くっきり描く
    if (texC.width !== tw || texC.height !== th) { texC.width = tw; texC.height = th; }
    const c = texX; c.clearRect(0, 0, tw, th);
    const gy = th * 0.744, Uu = Math.min(th * 0.3, tw * 0.36), ph = Math.min(th * 0.95, tw * 0.9);
    const k = ease(WN.slide);
    const drawLm = (idx, off, alpha) => {
      if (alpha <= 0) return;
      c.save(); c.globalAlpha = alpha;
      if (idx < 0) drawCity(c, tw, gy, Uu, 7);
      else {
        const col = 'rgba(16,9,20,.96)';
        const lx = tw * (idx % 2 ? 0.28 : 0.72); // 窓の真ん中の桟に重ならないよう、左右どちらかの窓へ
        const g = G(c, lx + off, gy, Uu, col);
        LANDMARKS[idx].d(g, c, g.X, g.Y, Uu, T);
        // 水面にうすく映る
        c.save(); c.globalAlpha = alpha * 0.18; c.translate(0, gy * 2); c.scale(1, -1); const g2 = G(c, lx + off, gy, Uu, col); LANDMARKS[idx].d(g2, c, g2.X, g2.Y, Uu, T); c.restore();
      }
      c.restore();
    };
    if (WN.slide < 1) drawLm(WN.prev, -k * tw * 1.1, 1);
    drawLm(WN.cur, (1 - k) * tw * 1.1, 1);
    r3DrawOut(c, tw, th, gy, th * 1.3); // 窓の外を通る人（窓のすぐ外を通るので大きく）
    r3DrawFog(c, tw, th); // ガラスの曇りと字
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texC);
  }
  // --- window: 通る人の動き（コマ撮り）・長すぎる立ち止まり・首のかしげ・「ガラスをたたく」 ---
  // 人に触れると、その人は立ち止まって首をかしげ、ガラスのすぐ前まで来て息を吹きかけ、
  // 曇ったガラスに、向こう側から指で字を書いていく（こちらからは鏡文字に見える）。字はしばらく残って、ゆっくり消える。
  const R3W = { next: 7, fog: null, fogC: null };
  const R3W_LIFE = 9.5; // ガラスのくもりが消えるまで（秒）。は 11 秒
  // 部屋の中を人が横切っている間は、ガラスに字を書かない（字が手前の人に隠れて読めなくならないように）
  function r4wBusy(t) { const pl = r4wPlan(t); if (!pl) return false; return pl.i >= 5 || pl.e < 15.6; }

  // では「これから11秒、部屋の中を誰も通らない時」にしか字を書かなかったため、字がほとんど出なかった。
  // いまは逆に、字を書く人が窓の前へ近づいているあいだと、ガラスに字が残っているあいだは、部屋の中の人のほうが次に通るのを待つ。
  // （部屋の中を人が横切っている最中は、これまでどおり書かない。横切り終わってから書く）
  function r4wHold(dt) {
    const o = WN.out, f = R3W.fog;
    let want = 0;
    if (f) want = Math.max(0, R3W_LIFE - (T - f.t0)) + 1.2;
    else if (o && T > o.t0 - 1 && ((o.mode === 'approach' && !o.wrote && o.knock == null) || (o.knock != null && !o.wroteK))) want = 3;
    if (want > 0 && !r4wBusy(T) && r4wBusy(T + want)) R4W.off = (R4W.off || 0) + dt;
  }
  const R3W_TXT = () => r4wWord(); // ガラスに書く言葉は、短い気味の悪い言葉から毎回ちがうものを選ぶ
  function r3TexW(hw) { return clamp(Math.round(2 * hw * (cv.height || 600)), 640, 2048); }
  function r3Spawn() {
    const mode = Math.random() < 0.28 ? 'approach' : 'pass';
    WN.out = { type: r5Person(), mode, dir: Math.random() < 0.5 ? 1 : -1, t0: T + 1.5, dur: mode === 'pass' ? 16 : 15 };
  }
  function r3StepWin(dt) {
    if (!WN.out && T > R3W.next) { r3Spawn(); R3W.next = T + R(38, 62); }
    if (WN.out) R3W.next = Math.max(R3W.next, T + 20);
  }
  // 窓の外の人の位置と姿勢を決めて描く。tw, th：窓の外の絵の大きさ、gy：地平の高さ、ph：人の背の高さ
  function r3DrawOut(c, tw, th, gy, ph) {
    const o = WN.out;
    if (!o || T < o.t0) return;
    if (o.seed == null) { o.seed = R(0, 99); o.prog = 0; o.n = -1; o.tilt = 0; o.stand = 0; o.hold = 0; }
    const tau = T - o.t0, FPS = 8, n = Math.floor(tau * FPS);
    let feet = th + ph * 0.6, h = ph, x, dir = o.dir, stand = 0, tiltT = 0;
    // コマが進んだときだけ動く（同じ速さでは進まない。ときどき数コマ止まる）
    const adv = (base) => { while (o.n < n) { o.n++; if (hsh(o.n, o.seed) < 0.09) continue; o.prog += base * (0.55 + 0.9 * hsh(o.n + 7, o.seed)) / FPS; } };
    const K = o.knock != null ? T - o.knock : -1;
    if (o.mode === 'pass') {
      const pauseAt = 0.36 + 0.06 * hsh(1, o.seed);
      if (K >= 0) { o.n = n; }
      else if (o.pauseT == null && o.prog >= pauseAt) { o.pauseT = tau; o.n = n; }
      else if (o.pauseT != null && tau - o.pauseT < 5.2) { o.n = n; }
      else adv(1 / 13);
      const pt = o.pauseT != null ? tau - o.pauseT : -1;
      if (pt >= 0 && pt < 5.2) { stand = ease(pt / 0.5) * (1 - ease((pt - 4.7) / 0.5)); tiltT = -dir * 0.5 * ease((pt - 0.9) / 2.8); }
      else if (pt >= 5.2) tiltT = -dir * 0.5 * (1 - ease((pt - 5.2) / 4));
      if (o.prog >= 1) { WN.out = null; return; }
      x = lerp(dir > 0 ? -tw * 0.22 : tw * 1.22, dir > 0 ? tw * 1.22 : -tw * 0.22, o.prog);
    } else {
      // 奥から歩いてきて、窓の前で長く立ち止まり、首をかしげてから、右へ去る
      if (o.nearT == null) { adv(1 / 8); if (o.prog >= 1) { o.prog = 1; o.nearT = tau; } }
      const a1 = clamp(o.prog, 0, 1), nt = o.nearT != null ? tau - o.nearT : -1;
      let a2 = 0;
      if (nt >= 0) { if (nt > 5) { if (o.p2 == null) { o.p2 = 0; o.n2 = n; } while (o.n2 < n) { o.n2++; if (hsh(o.n2, o.seed + 3) > 0.1) o.p2 += (0.55 + 0.9 * hsh(o.n2, o.seed)) / FPS / 6; } a2 = clamp(o.p2, 0, 1); if (a2 >= 1) { WN.out = null; return; } } stand = nt < 5 ? ease(nt / 0.5) : 0; tiltT = 0.55 * ease((nt - 1) / 3) * (1 - ease((nt - 5) / 3)); }
      const qa = Math.floor(a1 * 40) / 40, sz = lerp(0.2, 1, ease(qa));
      feet = lerp(gy + th * 0.03, th + ph * 0.6, ease(qa)); h = ph * lerp(0.15, 1, ease(qa));
      x = tw * (o.dir > 0 ? 0.3 : 0.7) + ease(a2) * tw * 0.9; dir = a2 > 0 ? 1 : (o.dir > 0 ? 1 : -1);
    }
    // ガラスをたたかれたとき
    let zoom = 0;
    if (K >= 0) {
      stand = Math.max(stand, ease(K / 0.4)) * (1 - ease((K - 13.2) / 0.5));
      tiltT = -dir * 0.6 * ease((K - 1) / 2.4) * (1 - ease((K - 11.5) / 2.5));
      zoom = ease((K - 3.4) / 2.4) * (1 - ease((K - 11) / 2.2));
      zoom = Math.floor(zoom * 14) / 14; // 近づく動きもコマ撮り
      if (K > 6 && K < 10.5 && !R3W.fog && !o.wroteK && !r4wBusy(T)) { o.wroteK = true; R3W.fog = { x, y: 0, r: h * 0.2, t0: T, txt: R3W_TXT() }; }
      if (K > 13.8) { o.knock = null; o.knocked = true; }
    }
    // 首のかしげは、ゆっくり（コマ撮りではなく、なめらかに）
    o.tilt += (tiltT - o.tilt) * 0.06;
    const S = 1 + zoom * 0.62;
    h *= S; feet += zoom * ph * 0.42;
    const tq = n;
    const ph2 = o.prog * (tw * 1.44) / (h * 0.55) * Math.PI;
    const walk = ph2 + 0.35 * Math.sin(ph2); // 片足だけ歩幅がちがう
    r3Passer(c, o.type, x, feet, h, { ph: walk, dir, tilt: o.tilt, stand: Math.max(stand, zoom > 0 ? 1 : 0), tq });
    o.lx = x; o.lh = h; o.lfeet = feet;
    // 窓の前に来たとき、部屋の中を人が横切っていたら、その人が通り過ぎるまで、窓の前でじっと待ってから書く（最長14秒）
    if (o.mode === 'approach' && o.nearT != null && !o.wrote && o.knock == null && r4wBusy(T) && tau - o.nearT > 1.2 && tau - o.nearT < 4.5 && (o.waited || 0) < 14) { const d = Math.max(0, T - (o.lt == null ? T : o.lt)); o.nearT += d; o.waited = (o.waited || 0) + d; }
    o.lt = T;
    if (o.mode === 'approach' && o.nearT != null && tau - o.nearT > 1.4 && tau - o.nearT < 4.6 && !o.wrote && !R3W.fog && o.knock == null && !r4wBusy(T)) { o.wrote = true; R3W.fog = { x, y: 0, r: h * 0.2, t0: T, txt: R3W_TXT() }; } // 窓の前で立ち止まった人は、たたかなくても何か書いていく
    if (R3W.fog && R3W.fog.y === 0) { R3W.fog.x = x; R3W.fog.y = feet - h + h / (P3[o.type] || P3.salaryman).k * 1.25; R3W.fog.r = h * 0.17; } // 字が小さすぎて読めなかったので、くもりと字を大きく
  }
  // ガラスのくもりに指でなすりつけた、読めないほど汚い殴り書き。
  // 字の形はかろうじて残すが、一字ずつ大きく傾き・ゆがみ・つぶれ、指の腹の太い線が何度もぶれて重なり、なすった跡が尾を引く。字と字はつながり、ときどきぐしゃぐしゃに塗りつぶされる
  function r5Scrawl(txt, W2, H2, r, sd) {
    const c = D.createElement('canvas'); c.width = W2; c.height = H2; const x = c.getContext('2d');
    x.lineCap = 'round'; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.translate(W2 / 2, H2 / 2); x.scale(-1, 1); x.rotate((hsh(1, sd + 20) - 0.5) * 0.34); // 向こう側から書くので鏡文字。行ぜんたいも傾く
    const chars = Array.from(txt), fs0 = r * (EN ? 0.62 : 0.78);
    let adv = fs0 * (EN ? 0.6 : 0.8), tot = adv * chars.length;
    const fs = tot > W2 * 0.86 ? fs0 * W2 * 0.86 / tot : fs0; adv *= fs / fs0; tot = adv * chars.length;
    x.font = `700 ${Math.max(8, Math.round(fs))}px sans-serif`;
    let px0 = -tot / 2, prev = null;
    chars.forEach((ch, k) => {
      const h = (m) => hsh(k * 13 + m, sd + 40);
      const cxk = px0 + adv * 0.5 + (h(1) - 0.5) * fs * 0.3, cyk = Math.sin(k * 1.3 + h(2) * 3) * fs * 0.22 + (k - chars.length / 2) * fs * 0.07 * (h(3) - 0.3);
      x.save(); x.translate(cxk, cyk); x.rotate((h(4) - 0.5) * 1.0);
      x.transform(1, (h(5) - 0.5) * 0.45, (h(6) - 0.5) * 0.95, 1, 0, 0); x.scale(0.7 + 0.55 * h(7), 0.62 + 0.75 * h(8));
      // 指の腹の太い線：同じ字を、ぶれながら何度もなぞる（太さも濃さもそろわない）
      for (let m = 0; m < 4; m++) {
        const g = (q) => hsh(m * 7 + q, sd + 60 + k * 3);
        x.save(); x.translate((g(1) - 0.5) * fs * 0.22, (g(2) - 0.5) * fs * 0.22); x.rotate((g(3) - 0.5) * 0.35); x.scale(0.9 + 0.2 * g(4), 0.85 + 0.3 * g(5));
        x.strokeStyle = `rgba(0,0,0,${(m ? 0.22 + 0.3 * g(6) : 0.7).toFixed(3)})`; x.lineWidth = Math.max(1.2, fs * (m ? 0.05 + 0.09 * g(7) : 0.13));
        x.strokeText(ch, 0, 0); x.restore();
      }
      // なすった跡：字が、下へ斜めに尾を引いてにじむ
      x.save(); x.globalAlpha = 0.18; x.translate(fs * 0.08, fs * 0.16); x.scale(1.05, 1.25); x.lineWidth = fs * 0.12; x.strokeStyle = '#000'; x.strokeText(ch, 0, 0); x.restore();
      // ときどき、書きかけて、ぐしゃぐしゃに塗りつぶす
      if (h(9) < 0.3) { x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = Math.max(1, fs * 0.06); x.beginPath(); for (let i = 0; i <= 9; i++) { const u = i / 9; x.lineTo((u - 0.5) * fs * 0.9 + (h(10 + i) - 0.5) * fs * 0.15, (i % 2 ? -1 : 1) * fs * (0.18 + 0.12 * h(20 + i))); } x.stroke(); }
      x.restore();
      // 字と字をつなぐ、なぐり書きの線と、ぐるぐるの輪
      if (prev && h(11) < 0.65) { x.strokeStyle = 'rgba(0,0,0,.42)'; x.lineWidth = Math.max(1, fs * 0.05); x.beginPath(); x.moveTo(prev[0], prev[1]); x.bezierCurveTo(prev[0] + fs * 0.2, prev[1] - fs * 0.45 * h(12), cxk - fs * 0.3, cyk + fs * 0.45 * h(13), cxk - fs * 0.1, cyk + fs * (h(14) - 0.5) * 0.4); x.stroke(); }
      if (h(15) < 0.3) { x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = Math.max(1, fs * 0.04); x.beginPath(); for (let i = 0; i <= 22; i++) { const an = i / 22 * TAU * 1.6 + h(16) * 6, rr2 = fs * (0.2 + 0.12 * Math.sin(i * 0.9)); x.lineTo(cxk + Math.cos(an) * rr2 * 1.3, cyk + Math.sin(an) * rr2); } x.stroke(); }
      prev = [cxk + fs * 0.3, cyk + fs * 0.15];
      px0 += adv * (0.72 + 0.35 * h(17)); // 字と字の間もそろわず、ときどき重なる
    });
    return c;
  }
  // ガラスの曇りと、そこに書かれた字（向こう側から書くので鏡文字）
  function r3DrawFog(c, tw, th) {
    const f = R3W.fog; if (!f || !f.y) return;
    // 息は口もとからふわっと横へ広がりながら、広がるほど薄くなる（ひと息で真っ白にならない）。
    // 字は、くもりを指でぬぐった跡。太さがそろわず、ふちがにじみ、ところどころかすれて、下へ水が垂れる「汚い字」
    const e = T - f.t0, life = R3W_LIFE;
    if (e > life) { R3W.fog = null; return; }
    const r = f.r, W2 = Math.ceil(r * 4.8), H2 = Math.ceil(r * 2.2);
    if (!R3W.fogC) R3W.fogC = D.createElement('canvas');
    const fc = R3W.fogC; if (fc.width !== W2 || fc.height !== H2) { fc.width = W2; fc.height = H2; }
    const x = fc.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W2, H2);
    const sd = (f.t0 * 7) % 97, puff = ease(e / 0.9), spread = 0.3 + 0.7 * puff + 0.22 * ease((e - 0.9) / 5);
    // 吐いた直後がいちばん濃く、広がるほど薄くなる（それでも字が読めるくらいは残る）
    const dens = (0.72 + 0.28 * (1 - ease((e - 0.8) / 2.4)));
    for (let k = 0; k < 14; k++) {
      const ang = (hsh(k, sd) - 0.5) * Math.PI * 1.1, dist = (0.08 + 0.42 * hsh(k, sd + 1)) * spread;
      const ox = W2 / 2 + Math.sin(ang) * W2 * dist + Math.sin(e * 0.6 + k) * r * 0.03, oy = H2 * 0.56 + (Math.cos(ang) - 0.6) * H2 * dist * 0.55 - e * r * 0.012;
      const rr = Math.max(W2, H2) * (0.1 + 0.14 * hsh(k, sd + 2)) * (0.4 + 0.6 * spread);
      const al = (0.2 + 0.12 * hsh(k, sd + 3)) * dens / (0.65 + 0.35 * spread);
      const g = x.createRadialGradient(ox, oy, 0, ox, oy, rr);
      g.addColorStop(0, `rgba(226,229,238,${al.toFixed(3)})`); g.addColorStop(0.45, `rgba(216,220,232,${(al * 0.55).toFixed(3)})`); g.addColorStop(1, 'rgba(200,205,220,0)');
      x.fillStyle = g; x.beginPath(); x.arc(ox, oy, rr, 0, TAU); x.fill();
    }
    // 細かな水滴（くもりの中に、ざらっと）
    for (let i = 0; i < 60; i++) { const px = W2 * (0.5 + (hsh(i, 2) - 0.5) * 0.8 * spread), py = H2 * (0.5 + (hsh(i, 3) - 0.5) * 0.7 * spread); x.fillStyle = `rgba(255,255,255,${((0.06 + 0.1 * hsh(i, 4)) * dens).toFixed(3)})`; x.beginPath(); x.arc(px, py, 0.5 + hsh(i, 5) * r * 0.012, 0, TAU); x.fill(); }
    // 字：一画ずつ指でぬぐっていく（右から左へ現れる。向こう側から書くので鏡文字）
    // 読めないくらいの、汚い殴り書き。字の形を指の腹でなすりつけたように崩し、ふるえ、重なり、なぐり書きの線が走る
    const wr = clamp((e - 1.0) / 2.8, 0, 1);
    if (wr > 0) {
      if (!f.ink || f.ink.width !== W2 || f.ink.height !== H2) f.ink = r5Scrawl(f.txt, W2, H2, r, sd);
      x.save(); x.globalCompositeOperation = 'destination-out';
      x.beginPath(); x.rect(W2 * (1 - wr) - 2, 0, W2 * wr + 4, H2); x.clip();
      x.drawImage(f.ink, 0, 0);
      x.restore();
      // ぬぐった跡から垂れる水の筋（ふぞろいの長さで、ゆっくり伸びる）
      x.save(); x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const dx = W2 * (0.2 + 0.6 * hsh(i, 11 + sd)); if (dx < W2 * (1 - wr)) continue; const len = H2 * 0.3 * ease((e - 2.2 - i * 0.4) / 3.5) * (0.3 + 0.7 * hsh(i, 12)); if (len <= 0) continue; x.strokeStyle = `rgba(0,0,0,${(0.45 + 0.3 * hsh(i, 13)).toFixed(3)})`; x.lineWidth = Math.max(1, r * (0.015 + 0.015 * hsh(i, 14))); x.beginPath(); x.moveTo(dx, H2 * (0.6 + 0.08 * hsh(i, 15))); x.quadraticCurveTo(dx + Math.sin(i * 3) * 2, H2 * 0.6 + len * 0.5, dx + Math.sin(i) * 3, H2 * 0.6 + len); x.stroke(); x.beginPath(); x.arc(dx + Math.sin(i) * 3, H2 * 0.6 + len, Math.max(1, r * 0.02), 0, TAU); x.stroke(); }
      x.restore();
    }
    // くもりは、うっすらしてすぐ消えていく（字のあとも一緒に）
    c.save(); c.globalAlpha = 0.9 * puff * (1 - ease((e - 5.6) / (life - 5.6))); const fx2 = tw > W2 * 1.8 ? clamp(f.x, tw * 0.2 + W2 * 0.4, tw * 0.8 - W2 * 0.4) : tw / 2; // 字がカーテンや窓枠に隠れないように、ガラスの内側へ寄せる
    c.drawImage(fc, fx2 - W2 / 2, f.y - H2 / 2); c.restore();
  }
  // 人に触れたら「ガラスをたたく」（ほかの触れ方は、いままでどおり別の窓辺へ）
  cv.addEventListener('pointerdown', (ev) => {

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
  function mouthOf(kind, e, words) {
    // 声は出さない。口の形だけ（ママ＝開いて閉じる×2、パパ＝同じ、すき＝横に開く）
    const p = (e * 1.4) % 2.2;
    if (p > 1.6) return 0;
    if (kind === 'suki') return 0.35 + 0.25 * Math.sin(p * 4);
    return Math.max(0, Math.sin(p * Math.PI * 1.25)) * (p < 0.8 ? 1 : 0.8);
  }
  function drawRoom(ctx) {
    r4wInside(ctx); // 部屋の中で年をとる人・口・白い息
    const r = WN.room;
    if (!r || T < r.t0) return;
    const e = (T - r.t0) / r.dur;
    if (e > 1) { WN.room = null; return; }
    const x = lerp(r.dir > 0 ? -W() * 0.2 : W() * 1.2, r.dir > 0 ? W() * 1.2 : -W() * 0.2, e);
    let h = H() * 0.72, opt = { dark: true, kid: true, mouth: 0, tilt: -r.dir * 0.4 };
    if (r.kind === 'mama') { opt.mouth = mouthOf('ma', T - r.t0); }
    else { const ages = [0.42, 0.52, 0.62, 0.74, 0.86, 0.96, 1.05]; h = H() * ages[r.age]; opt.kid = r.age < 4; opt.mouth = mouthOf(r.words === 'suki' ? 'suki' : 'ma', T - r.t0); }
    // 窓の光を背に、暗い姿。顔の目と口だけがうっすら分かる
    drawHooded(ctx, x, H() * 1.08, h, opt.mouth, r.kind === 'mama' ? '#8a7420' : '#3a3c44', (T - r.t0) * 3.6, r.kind === 'mama');
  }
  // 部屋の中の子ども：古びた雨がっぱのフードを深くかぶり、顔は影の中。口もとだけが、窓の光でかすかに見える
  function drawHooded(ctx, x, feet, h, mouth, col, walk, plush) {
    const u = h / 5, bob = Math.abs(Math.sin(walk)) * u * 0.06, top = feet - h - bob, hx = x, hy = top + u * 0.6, hr = u * 0.62, sw = Math.sin(walk) * u * 0.3;
    ctx.save();
    ctx.strokeStyle = '#0d0a0c'; ctx.lineCap = 'round'; ctx.lineWidth = u * 0.28; ctx.beginPath(); ctx.moveTo(x - u * 0.2, top + h * 0.62); ctx.lineTo(x - u * 0.2 + sw, feet - bob); ctx.moveTo(x + u * 0.2, top + h * 0.62); ctx.lineTo(x + u * 0.2 - sw, feet - bob); ctx.stroke();
    const bg = ctx.createLinearGradient(x - u, 0, x + u, 0); bg.addColorStop(0, shade(col, -0.85)); bg.addColorStop(0.5, shade(col, -0.55)); bg.addColorStop(0.92, shade(col, -0.2)); bg.addColorStop(1, shade(col, -0.7));
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(x - u * 0.5, top + u * 1.0); ctx.lineTo(x + u * 0.5, top + u * 1.0); ctx.quadraticCurveTo(x + u * 1.0, top + h * 0.5, x + u * 0.85, top + h * 0.72); ctx.lineTo(x - u * 0.85, top + h * 0.72); ctx.quadraticCurveTo(x - u * 1.0, top + h * 0.5, x - u * 0.5, top + u * 1.0); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(1, u * 0.02); for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - u * 0.6 + i * u * 0.3, top + u * 1.1); ctx.quadraticCurveTo(x - u * 0.62 + i * u * 0.31, top + h * 0.45, x - u * 0.7 + i * u * 0.35, top + h * 0.7); ctx.stroke(); }
    if (plush) { const px = x + u * 0.35, py = top + h * 0.6; ctx.fillStyle = '#3a3230'; ctx.beginPath(); ctx.ellipse(px, py, u * 0.22, u * 0.3, 0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(px, py - u * 0.35, u * 0.17, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(px - u * 0.08, py - u * 0.62, u * 0.05, u * 0.17, -0.2, 0, TAU); ctx.ellipse(px + u * 0.1, py - u * 0.6, u * 0.05, u * 0.15, 0.4, 0, TAU); ctx.fill(); }
    for (const sg of [-1, 1]) { ctx.strokeStyle = shade(col, -0.65); ctx.lineWidth = u * 0.24; ctx.beginPath(); ctx.moveTo(x + sg * u * 0.48, top + u * 1.15); ctx.quadraticCurveTo(x + sg * u * 0.62, top + h * 0.42, x + sg * u * (plush && sg > 0 ? 0.32 : 0.55), top + h * 0.6); ctx.stroke(); }
    // フード
    const hg = ctx.createRadialGradient(hx + u * 0.25, hy - hr * 0.5, hr * 0.1, hx, hy, hr * 1.3); hg.addColorStop(0, shade(col, -0.25)); hg.addColorStop(0.7, shade(col, -0.65)); hg.addColorStop(1, shade(col, -0.9));
    ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(hx - hr * 1.05, hy + hr * 0.9); ctx.quadraticCurveTo(hx - hr * 1.25, hy - hr * 1.2, hx, hy - hr * 1.25); ctx.quadraticCurveTo(hx + hr * 1.25, hy - hr * 1.2, hx + hr * 1.05, hy + hr * 0.9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#030203'; ctx.beginPath(); ctx.ellipse(hx, hy + hr * 0.12, hr * 0.68, hr * 0.78, 0, 0, TAU); ctx.fill();
    // あごと口もとだけ、かすかに光が当たる
    const cg = ctx.createRadialGradient(hx, hy + hr * 0.75, 0, hx, hy + hr * 0.75, hr * 0.45); cg.addColorStop(0, 'rgba(120,100,95,.55)'); cg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(hx, hy + hr * 0.7, hr * 0.45, hr * 0.22, 0, 0, TAU); ctx.fill();
    const m = clamp(mouth || 0, 0, 1); ctx.fillStyle = '#070405'; ctx.beginPath(); ctx.ellipse(hx, hy + hr * 0.66, hr * (0.08 + 0.06 * m), hr * (0.02 + 0.1 * m), 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,.18)'; ctx.lineWidth = Math.max(1, u * 0.03); ctx.beginPath(); ctx.moveTo(hx + hr * 0.95, hy + hr * 0.6); ctx.quadraticCurveTo(hx + hr * 1.1, hy - hr * 0.9, hx, hy - hr * 1.2); ctx.stroke();
    ctx.restore();
  }

  // ---- window：ガラスに書かれる言葉・部屋の中で年をとる人・口と白い息 ----
  // ガラスの曇りに書かれる短い言葉（日本語と英語は同じ順に対応させる）。毎回ちがう言葉を選び、少し前に出た言葉は避ける。
  const R4W_WORDS = window.MU_WORDS.glass.map((v) => [v.ja, v.en]); // 言葉は words.js
  const R4W = { last: [], el: null, q: null, btn: null, sr: -1, sc: null, shown: 0, foc: false };
  function r4wWord() {
    let k, n = 0;
    do { k = Math.floor(R(0, R4W_WORDS.length)); } while (R4W.last.includes(k) && ++n < 30);
    R4W.last.push(k); if (R4W.last.length > 8) R4W.last.shift();
    return R4W_WORDS[k][EN ? 1 : 0];
  }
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
  const R4W_T0 = 24, R4W_GAP = 52; // 最初に通る時刻と、次に通るまでの間（秒）。景色を楽しめるよう、間を大きくあけた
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
  const r4wK = () => (fx && fx.width ? fx.width / W() : Math.min(window.devicePixelRatio || 1, 2));
  function r4wPlan(t) {
    t -= R4W.off || 0; // ガラスに字があるあいだ（と、字を書きに来る人が近づいてくるあいだ）は、部屋の中の人は次に通るのを待つ
    if (t < R4W_T0) return null;
    const k = Math.floor((t - R4W_T0) / R4W_GAP);
    if (k >= 5) return { i: 5, e: t - (R4W_T0 + 5 * R4W_GAP) };
    return { i: k, e: t - R4W_T0 - k * R4W_GAP };
  }
  // コマ撮りの進み具合（0〜1）。歩幅はそろわず、ときどきコマが止まる。時刻だけで決まる（止めた絵から始めても同じ）
  function r4wProg(e, dur, sd) {
    const FPS = 8, N = Math.max(1, Math.round(dur * FPS)), n = clamp(Math.floor(e * FPS), 0, N);
    let a = 0, tot = 0;
    for (let j = 0; j < N; j++) { const s = hsh(j, sd) < 0.1 ? 0 : 0.55 + 0.9 * hsh(j + 7, sd); tot += s; if (j < n) a += s; }
    return tot > 0 ? a / tot : 0;
  }
  // 人を下書きに描いて、チョークの線をかけ、窓の光を背にした暗さをのせてから重ねる
  function r4wPerson(ctx, type, x, feet, h, st, dark) {
    const pad = h * 0.35, w = Math.ceil(h * 0.9 + pad), hh = Math.ceil(h * 1.15 + pad * 0.5);
    const K = Math.min(r4wK(), Math.sqrt(7e6 / (w * hh))), cw = Math.ceil(w * K), ch = Math.ceil(hh * K);
    if (!R4W.sc) R4W.sc = D.createElement('canvas');
    const s = R4W.sc; if (s.width < cw || s.height < ch) { s.width = Math.max(s.width, cw); s.height = Math.max(s.height, ch); }
    const x2 = s.getContext('2d'); x2.setTransform(1, 0, 0, 1, 0, 0); x2.globalCompositeOperation = 'source-over'; x2.globalAlpha = 1; x2.clearRect(0, 0, cw + 2, ch + 2);
    x2.setTransform(K, 0, 0, K, 0, 0);
    const ox = w / 2, oy = hh - pad * 0.2;
    drawPerson(x2, type, ox, oy, h, st);
    x2.globalCompositeOperation = 'source-atop';
    x2.fillStyle = x2.createPattern(r3Hatch(), 'repeat'); x2.fillRect(0, 0, w, hh);
    // 窓の光を背にしているので、足もとほど暗く、頭と肩のふちにだけ冷たい光が残る
    const g = x2.createLinearGradient(0, oy - h, 0, oy);
    g.addColorStop(0, `rgba(10,8,14,${dark * 0.35})`); g.addColorStop(0.25, `rgba(8,6,12,${dark * 0.55})`); g.addColorStop(0.6, `rgba(6,4,8,${dark * 0.8})`); g.addColorStop(1, `rgba(2,1,3,${dark})`);
    x2.fillStyle = g; x2.fillRect(0, 0, w, hh);
    const rim = x2.createLinearGradient(ox - h * 0.25, 0, ox + h * 0.25, 0);
    rim.addColorStop(0, 'rgba(190,200,230,.16)'); rim.addColorStop(0.18, 'rgba(190,200,230,0)'); rim.addColorStop(0.82, 'rgba(190,200,230,0)'); rim.addColorStop(1, 'rgba(190,200,230,.16)');
    x2.fillStyle = rim; x2.fillRect(0, 0, w, oy - h * 0.55);
    x2.globalCompositeOperation = 'source-over'; x2.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(s, 0, 0, cw, ch, x - ox, feet - oy, w, hh);
  }
  // 部屋を横切る（子ども〜髪が白くなりかけた人）。真ん中で長すぎるほど立ち止まり、首をかしげる
  function r4wCross(ctx, i, e) {
    const A = R4W_AGES[i], dir = i % 2 ? -1 : 1, Wd = W(), Hd = H(), h = Hd * A.h * (Wd < 600 ? 0.94 : 1), feet = Hd * 1.1, sd = 11 + i * 7;
    if (e > 15.6) return;
    let prog, stand = 0, tilt = 0;
    if (e < 5.5) prog = 0.5 * r4wProg(e, 5.5, sd);
    else if (e < 10) { prog = 0.5; stand = ease((e - 5.5) / 0.5) * (1 - ease((e - 9.5) / 0.5)); tilt = -dir * 0.48 * ease((e - 6.3) / 2.6) * (1 - ease((e - 9.3) / 1.4)); }
    else prog = 0.5 + 0.5 * r4wProg(e - 10, 5.5, sd + 3);
    const x = lerp(dir > 0 ? -Wd * 0.22 : Wd * 1.22, dir > 0 ? Wd * 1.22 : -Wd * 0.22, prog);
    const ph = prog * (Wd * 1.44) / (h * 0.55) * Math.PI, walk = ph + 0.35 * Math.sin(ph);
    r4wPerson(ctx, A.t, x, feet, h, { ph: walk, dir, tilt, stand, tq: Math.floor(e * 8) }, 0.62);
  }
  // 近くで見る老人の顔：外の人と同じ顔の絵を大きく使い、口だけを毎回描く（あごが落ち、口が開いていく）
  function r4wFace(ctx, cx, cy, fw, open, tq, dark, zf) {
    zf = zf || 0; // 口の中へ寄っていく度合い（細かな線は消していく）
    const type = 'r4w_5', P = P3[type], px = 512, hd = r3Head(type, px), s = fw / px;
    const a = px / 2, b = px * 0.64, my = b * 0.52, mw = a * 0.8, drop = open * b * 1.9, wid = 1 + open * 0.25;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    // 首・肩・胸（近づいてきても、体がちゃんと続いている。口の中へ寄っていくあいだに闇へ沈む）
    let g;
    const bodyA = 1 - ease(zf * 2.2);
    if (bodyA > 0.01) {
      const by = b * 0.1 * open, br = Math.sin(T * 1.1) * b * 0.012; // 息で、肩がわずかに上下する
      ctx.save(); ctx.globalAlpha = bodyA; ctx.translate(0, by + br); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // 首：たるんだ皮膚と、二本の筋
      g = ctx.createLinearGradient(-a * 0.6, 0, a * 0.6, 0); g.addColorStop(0, shade(P.skin, -0.82)); g.addColorStop(0.4, shade(P.skin, -0.42)); g.addColorStop(0.62, shade(P.skin, -0.36)); g.addColorStop(1, shade(P.skin, -0.84));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-a * 0.52, b * 0.5); ctx.bezierCurveTo(-a * 0.5, b * 1.0, -a * 0.54, b * 1.25, -a * 0.74, b * 1.52); ctx.lineTo(a * 0.74, b * 1.52); ctx.bezierCurveTo(a * 0.54, b * 1.25, a * 0.5, b * 1.0, a * 0.52, b * 0.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(16,6,10,.55)'; ctx.lineWidth = a * 0.022; for (const sg of [-1, 1]) for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(sg * a * (0.2 + 0.14 * k), b * 0.96); ctx.quadraticCurveTo(sg * a * (0.17 + 0.12 * k), b * 1.2, sg * a * (0.08 + 0.12 * k), b * 1.46); ctx.stroke(); }
      // 上着：なで肩。左右の高さが少しちがう
      const coat = () => { ctx.beginPath(); ctx.moveTo(-a * 0.62, b * 1.28); ctx.bezierCurveTo(-a * 1.1, b * 1.46, -a * 1.75, b * 1.48, -a * 2.02, b * 1.86); ctx.bezierCurveTo(-a * 2.3, b * 2.4, -a * 2.36, b * 3.6, -a * 2.4, b * 6.5); ctx.lineTo(a * 2.45, b * 6.5); ctx.bezierCurveTo(a * 2.4, b * 3.7, a * 2.36, b * 2.5, a * 2.08, b * 1.96); ctx.bezierCurveTo(a * 1.8, b * 1.56, a * 1.1, b * 1.5, a * 0.62, b * 1.3); ctx.quadraticCurveTo(0, b * 1.9, -a * 0.62, b * 1.28); ctx.closePath(); };
      g = ctx.createLinearGradient(-a * 2.3, 0, a * 2.3, 0); g.addColorStop(0, shade(P.coat, -0.6)); g.addColorStop(0.3, shade(P.coat, 0.05)); g.addColorStop(0.55, shade(P.coat, 0.16)); g.addColorStop(0.8, shade(P.coat, -0.1)); g.addColorStop(1, shade(P.coat, -0.65));
      coat(); ctx.fillStyle = g; ctx.fill();
      ctx.save(); coat(); ctx.clip();
      // 中のシャツと、くたびれたネクタイ
      ctx.fillStyle = '#a7a196'; ctx.beginPath(); ctx.moveTo(-a * 0.62, b * 1.24); ctx.lineTo(0, b * 3.0); ctx.lineTo(a * 0.62, b * 1.26); ctx.quadraticCurveTo(0, b * 1.8, -a * 0.62, b * 1.24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b1c22'; ctx.beginPath(); ctx.moveTo(-a * 0.13, b * 1.6); ctx.lineTo(a * 0.12, b * 1.6); ctx.lineTo(a * 0.08, b * 1.82); ctx.lineTo(a * 0.2, b * 2.7); ctx.lineTo(0, b * 3.05); ctx.lineTo(-a * 0.17, b * 2.68); ctx.lineTo(-a * 0.08, b * 1.82); ctx.closePath(); ctx.fill();
      // えり・合わせ・ボタン
      for (const sg of [-1, 1]) { ctx.fillStyle = shade(P.coat, sg < 0 ? 0.24 : 0.12); ctx.beginPath(); ctx.moveTo(sg * a * 0.64, b * 1.24); ctx.lineTo(sg * a * 1.0, b * 1.62); ctx.lineTo(sg * a * 0.78, b * 1.86); ctx.lineTo(sg * a * 0.88, b * 1.98); ctx.lineTo(sg * a * 0.02, b * 3.05); ctx.quadraticCurveTo(sg * a * 0.42, b * 2.0, sg * a * 0.64, b * 1.24); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(8,6,10,.7)'; ctx.lineWidth = a * 0.016; ctx.stroke(); }
      ctx.strokeStyle = 'rgba(8,6,10,.7)'; ctx.lineWidth = a * 0.02; ctx.beginPath(); ctx.moveTo(a * 0.02, b * 3.02); ctx.quadraticCurveTo(a * 0.07, b * 4.4, a * 0.03, b * 6.5); ctx.stroke();
      for (let k = 0; k < 3; k++) { ctx.fillStyle = '#17141a'; ctx.beginPath(); ctx.arc(-a * 0.1, b * (3.25 + k * 0.75), a * 0.06, 0, TAU); ctx.fill(); }
      // 腕とのさかい目、布のしわ
      ctx.lineWidth = a * 0.022; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * a * 1.5, b * 1.95); ctx.bezierCurveTo(sg * a * 1.62, b * 2.6, sg * a * 1.5, b * 3.6, sg * a * 1.62, b * 6.4); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(8,6,10,.45)'; ctx.lineWidth = a * 0.013; for (let k = 0; k < 12; k++) { const sg = k % 2 ? 1 : -1, x0 = sg * a * (1.05 + 0.75 * hsh(k, 81)), y0 = b * (1.8 + 0.2 * k); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 - sg * a * 0.18, y0 + b * 0.05, x0 - sg * a * (0.3 + 0.2 * hsh(k, 82)), y0 + b * (0.16 + 0.1 * hsh(k, 83))); ctx.stroke(); }
      ctx.restore();
      // あごの影（顔だけが前に突き出して見えるように）
      g = ctx.createRadialGradient(0, b * 0.95 + drop * 0.6, a * 0.2, 0, b * 0.95 + drop * 0.6, a * 1.25); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.55, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, b * 0.95 + drop * 0.6, a * 1.25, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 落ちていくあご（顔の輪郭より下までのびる）
    if (open > 0.01) {
      const cY = my + b * 0.3 + drop + b * 0.42;
      g = ctx.createRadialGradient(-a * 0.2, my + drop * 0.6, a * 0.1, 0, my + drop * 0.6, a * 1.4 + drop * 0.6);
      g.addColorStop(0, shade(P.skin, -0.05)); g.addColorStop(0.6, shade(P.skin, -0.35)); g.addColorStop(1, shade(P.skin, -0.75));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-a * 0.93, my - b * 0.35); ctx.bezierCurveTo(-a * 0.98, my + drop * 0.7, -a * 0.6, cY, 0, cY); ctx.bezierCurveTo(a * 0.6, cY, a * 0.98, my + drop * 0.7, a * 0.93, my - b * 0.35); ctx.closePath(); ctx.fill();
      // 引きのばされた皮膚のしわ
      ctx.strokeStyle = 'rgba(40,14,18,.35)'; ctx.lineWidth = a * 0.018;
      for (let k = 0; k < 7; k++) { const sg = k % 2 ? 1 : -1, xx = sg * a * (0.62 + 0.05 * k / 7); ctx.beginPath(); ctx.moveTo(xx, my + b * 0.1); ctx.quadraticCurveTo(xx * (1.05 + 0.03 * k), my + drop * (0.3 + 0.08 * k), xx * (0.7 - 0.05 * k), my + drop * (0.55 + 0.06 * k) + b * 0.3); ctx.stroke(); }
    }
    ctx.drawImage(hd.c, -hd.cx, -hd.cy);
    // 瞳：まっすぐこちらに固定。コマごとにほんの少し震える
    for (const sg of [-1, 1]) {
      const R = hd.er * (sg > 0 ? 1.04 : 1), ex = sg * hd.ex - sg * R * 0.05 + (hsh(tq, sg) - 0.5) * R * 0.05, ey = hd.ey + (sg > 0 ? -hd.er * 0.04 : 0) + (hsh(tq, sg + 3) - 0.5) * R * 0.05, ir = R * (0.2 - 0.05 * open);
      const ig = ctx.createRadialGradient(ex, ey, ir * 0.2, ex, ey, ir); ig.addColorStop(0, '#2a2a26'); ig.addColorStop(0.6, '#5d5a4c'); ig.addColorStop(1, 'rgba(30,26,22,.95)');
      ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(ex, ey, ir, 0, TAU); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex, ey, ir * 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(ex - ir * 0.35, ey - ir * 0.4, Math.max(0.6, ir * 0.18), 0, TAU); ctx.fill();
    }
    if (open > 0.01) {
      // 口の形：上くちびるはめくれ上がり、下あごは落ちて、だらりと縦に長い楕円になる
      const lc = [-mw * wid, my - b * 0.12 + open * b * 0.1], rc = [mw * wid, my - b * 0.17 + open * b * 0.1];
      const upC = my - b * 0.04 - open * b * 0.34, loY = my + b * 0.3 + drop;
      const mouth = () => {
        ctx.beginPath(); ctx.moveTo(lc[0], lc[1]);
        ctx.bezierCurveTo(lc[0] * 0.55, upC - b * 0.02, rc[0] * 0.55, upC - b * 0.05, rc[0], rc[1]);
        ctx.bezierCurveTo(rc[0] * 1.1, rc[1] + drop * 0.42, rc[0] * 0.78, loY - b * 0.02, 0, loY);
        ctx.bezierCurveTo(lc[0] * 0.8, loY + b * 0.01, lc[0] * 1.12, lc[1] + drop * 0.45, lc[0], lc[1]);
        ctx.closePath();
      };
      const upY = (t) => { const u = (t + 1) / 2, P0 = lc[1], P1 = upC - b * 0.02, P2 = upC - b * 0.05, P3y = rc[1]; return (1 - u) ** 3 * P0 + 3 * (1 - u) ** 2 * u * P1 + 3 * (1 - u) * u * u * P2 + u ** 3 * P3y; };
      const upX = (t) => { const u = (t + 1) / 2, P0 = lc[0], P1 = lc[0] * 0.55, P2 = rc[0] * 0.55, P3x = rc[0]; return (1 - u) ** 3 * P0 + 3 * (1 - u) ** 2 * u * P1 + 3 * (1 - u) * u * u * P2 + u ** 3 * P3x; };
      const loAt = (xx) => { const q = clamp(Math.abs(xx) / (mw * wid * 1.05), 0, 1); return loY - (loY - (my + b * 0.05)) * (1 - Math.sqrt(1 - q * q)) * 0.9; };
      // くちびるのまわりの影（皮膚が内側へ引きこまれている）
      // この影を四角く塗っていたため、四角のふちが暗い所で「謎の枠」として浮き出ていた。影の届く丸の中だけを塗る
      const shR = mw * wid * 1.5 + drop * 0.6;
      g = ctx.createRadialGradient(0, (upC + loY) / 2, mw * 0.5, 0, (upC + loY) / 2, shR);
      g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); // 黒だけで暗くする（まわりの闇に、明るさのむらを作らない）
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, (upC + loY) / 2, shR, 0, TAU); ctx.fill();
      ctx.save(); mouth(); ctx.clip();
      const thY = my + drop * 0.42 + b * 0.05, depth = mw * wid * 1.15 + drop * 0.55;
      // 口の中：ほお・上あごのぬれた暗い赤から、のどの奥の底の見えない黒へ（境目は作らない）
      g = ctx.createRadialGradient(0, thY, 0, 0, thY, depth);
      g.addColorStop(0, '#24100f'); g.addColorStop(0.5, '#2c1114'); g.addColorStop(0.82, '#3e1419'); g.addColorStop(1, '#5a2026');
      ctx.fillStyle = g; ctx.fillRect(-a * 2, upC - b * 0.4, a * 4, loY - upC + b * 0.8);
      // 上あごのひだ（口蓋）：奥へ向かう弧が何本も、かすかに光る
      for (let k = 0; k < 4; k++) for (const sg of [-1, 1]) {
        const yy = upC + b * (0.22 + 0.1 * k + 0.04 * hsh(k, sg + 30)) + drop * 0.015 * k, x1 = sg * mw * wid * (0.12 + 0.04 * hsh(k, 31)), x2 = sg * mw * wid * (0.5 - 0.07 * k + 0.08 * hsh(k, sg + 32));
        ctx.strokeStyle = `rgba(150,70,76,${(0.13 - 0.02 * k) * (1 - zf)})`; ctx.lineWidth = a * (0.012 - 0.0015 * k);
        ctx.beginPath(); ctx.moveTo(x1, yy); ctx.bezierCurveTo(x1 + sg * a * 0.08, yy - b * 0.05, (x1 + x2) / 2, yy + b * 0.04 * (hsh(k, 33) - 0.5), x2, yy + b * 0.05); ctx.stroke();
      }
      // ほおの内側のぬれた光（左右のふちに沿って）
      if (zf < 0.6) for (const sg of [-1, 1]) {
        ctx.globalAlpha = 1 - zf / 0.6;
        ctx.strokeStyle = 'rgba(230,170,170,.16)'; ctx.lineWidth = a * 0.03;
        ctx.beginPath(); ctx.moveTo(sg * mw * wid * 0.9, my + b * 0.1); ctx.quadraticCurveTo(sg * mw * wid * 1.02, my + drop * 0.45, sg * mw * wid * 0.55, loY - drop * 0.18); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,230,230,.22)'; ctx.lineWidth = a * 0.008;
        ctx.beginPath(); ctx.moveTo(sg * mw * wid * 0.86, my + b * 0.2); ctx.quadraticCurveTo(sg * mw * wid * 0.97, my + drop * 0.45, sg * mw * wid * 0.6, loY - drop * 0.2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // 舌：奥へ沈んでいく、ぬれた肉
      g = ctx.createRadialGradient(-a * 0.12, loY - drop * 0.16, a * 0.04, 0, loY - drop * 0.06, mw * wid * 0.95);
      g.addColorStop(0, '#7e343a'); g.addColorStop(0.45, '#4e1a20'); g.addColorStop(0.8, '#2a0c10'); g.addColorStop(1, 'rgba(20,4,6,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, loY - drop * 0.02, mw * 0.82 * wid, drop * 0.3 + b * 0.1, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = `rgba(40,8,12,${0.5 * (1 - zf)})`; ctx.lineWidth = a * 0.012; ctx.beginPath(); ctx.moveTo(0, loY - drop * 0.28); ctx.quadraticCurveTo(a * 0.02, loY - drop * 0.14, 0, loY - b * 0.05); ctx.stroke();
      for (let k = 0; k < 9; k++) { const xx = (hsh(k, 51) - 0.5) * mw * wid, yy = loY - drop * (0.06 + 0.2 * hsh(k, 52)); ctx.fillStyle = `rgba(255,225,225,${0.12 + 0.18 * hsh(k, 53)})`; ctx.beginPath(); ctx.ellipse(xx, yy, a * (0.01 + 0.02 * hsh(k, 54)), a * 0.006, 0, 0, TAU); ctx.fill(); }
      // のどの奥：底の見えない黒い穴（まわりから、くっきり黒へ落ちる）
      ctx.fillStyle = '#000'; ctx.beginPath(); for (let k = 0; k <= 36; k++) { const an = k / 36 * TAU, rr = 1 + 0.06 * Math.sin(an * 5 + 1) + 0.04 * Math.sin(an * 9); ctx.lineTo(Math.cos(an) * mw * wid * 0.36 * rr, thY + Math.sin(an) * (drop * 0.24 + b * 0.06) * rr); } ctx.fill();
      // のどちんこ：奥の暗がりから、ぼんやり垂れている
      g = ctx.createLinearGradient(0, upC + b * 0.5, 0, thY - drop * 0.05);
      g.addColorStop(0, '#5e222a'); g.addColorStop(1, '#3a1418');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-a * 0.09, upC + b * 0.48); ctx.bezierCurveTo(-a * 0.1, thY - drop * 0.25, -a * 0.06, thY - drop * 0.08, 0, thY - drop * 0.06); ctx.bezierCurveTo(a * 0.06, thY - drop * 0.08, a * 0.1, thY - drop * 0.25, a * 0.09, upC + b * 0.48); ctx.fill();
      // 歯ぐき（上）：くちびるのめくれた下から、赤黒く
      g = ctx.createLinearGradient(0, upC - b * 0.1, 0, upC + b * 0.14);
      g.addColorStop(0, shade(P.gum, -0.45)); g.addColorStop(0.6, P.gum); g.addColorStop(1, shade(P.gum, -0.3));
      ctx.fillStyle = g; ctx.beginPath(); for (let k = 0; k <= 24; k++) { const t = -1 + k / 12, bump = 0.025 * Math.abs(Math.sin(k * 1.9)); ctx.lineTo(upX(t), upY(t) + b * (0.075 + bump)); } ctx.lineTo(rc[0], rc[1] - b * 0.3); ctx.lineTo(lc[0], lc[1] - b * 0.3); ctx.closePath(); ctx.fill();
      // 歯：一本ずつ大きさも向きもちがう。黄ばみ、ひびが入り、ところどころ抜けている。奥の歯ほど暗く小さい
      const tooth = (x0, x1, y0, y1, dn, k, dim) => {
        const w = x1 - x0, len = y1 - y0, tl = hsh(k, 6) - 0.5;
        ctx.save(); ctx.translate((x0 + x1) / 2, y0); ctx.rotate(tl * 0.18); ctx.translate(-(x0 + x1) / 2, -y0);
        const tg = ctx.createLinearGradient(x0, 0, x1, 0);
        tg.addColorStop(0, shade(P.teeth, -0.7 - dim)); tg.addColorStop(0.3, shade(P.teeth, -0.12 - dim - 0.15 * hsh(k, 5))); tg.addColorStop(0.55, shade(P.teeth, 0.06 - dim - 0.15 * hsh(k, 5))); tg.addColorStop(1, shade(P.teeth, -0.62 - dim));
        ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(x0 + w * 0.06, y0); ctx.lineTo(x1 - w * 0.06, y0);
        ctx.bezierCurveTo(x1 + w * 0.02, y0 + len * 0.45, x1 - w * 0.02, y1 - len * 0.12, x1 - w * 0.14, y1 - len * 0.03 * dn);
        ctx.quadraticCurveTo((x0 + x1) / 2 + w * tl * 0.3, y1 + len * 0.05, x0 + w * 0.14, y1 - len * 0.04);
        ctx.bezierCurveTo(x0 + w * 0.02, y1 - len * 0.12, x0 - w * 0.02, y0 + len * 0.45, x0 + w * 0.06, y0); ctx.closePath(); ctx.fill();
        // 根もとの黄ばみと茶色いしみ、先の欠け、表面のぬれた光、縦のひび
        g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(90,60,14,.55)'); g.addColorStop(0.45, 'rgba(120,90,30,.12)'); g.addColorStop(1, 'rgba(255,250,235,.06)');
        ctx.fillStyle = g; ctx.fill();
        if (hsh(k, 8) < 0.35) { ctx.fillStyle = 'rgba(70,40,20,.45)'; ctx.beginPath(); ctx.ellipse(x0 + w * (0.3 + 0.4 * hsh(k, 9)), y0 + len * (0.3 + 0.4 * hsh(k, 10)), Math.abs(w * 0.12), Math.abs(len * 0.07), 0, 0, TAU); ctx.fill(); }
        ctx.strokeStyle = 'rgba(255,250,240,.45)'; ctx.lineWidth = Math.max(0.6, w * 0.06); ctx.beginPath(); ctx.moveTo(x0 + w * 0.42, y0 + len * 0.18); ctx.lineTo(x0 + w * 0.38, y0 + len * 0.7); ctx.stroke();
        if (hsh(k, 11) < 0.4) { ctx.strokeStyle = 'rgba(50,30,16,.5)'; ctx.lineWidth = Math.max(0.5, w * 0.025); ctx.beginPath(); ctx.moveTo(x0 + w * 0.62, y0 + len * 0.1); ctx.lineTo(x0 + w * 0.58, y0 + len * 0.55); ctx.lineTo(x0 + w * 0.66, y0 + len * 0.8); ctx.stroke(); }
        ctx.restore();
      };
      for (let k = 0; k < 13; k++) {
        if (hsh(k, 41) < 0.22) continue;
        const c0 = -1 + (k + 0.1) * 2 / 13, c1 = -1 + (k + 0.9) * 2 / 13, tm = (c0 + c1) / 2, side = Math.abs(tm), sz = 0.75 + 0.5 * hsh(k, 42);
        const x0 = upX(c0) * 0.94, x1 = upX(c1) * 0.94, y0 = upY(tm) + b * 0.1;
        tooth(x0, x1, y0, y0 + b * (0.1 + 0.11 * sz) * (1.12 - 0.55 * side * side), 1, k, 0.25 * side * side);
      }
      for (let k = 0; k < 12; k++) {
        if (hsh(k, 43) < 0.3) continue;
        const t = -0.9 + (k + 0.5) * 1.8 / 12, xx = t * mw * 0.86 * wid, w = mw * (0.1 + 0.05 * hsh(k, 45)) * wid, y0 = loAt(xx) - b * 0.03;
        tooth(xx - w / 2, xx + w / 2, y0, y0 - b * (0.08 + 0.07 * hsh(k, 44)), -1, k + 20, 0.3 + 0.2 * Math.abs(t));
      }
      // 上と下をつなぐ、細い唾の糸
      ctx.lineCap = 'round';
      if (zf < 0.5) for (let k = 0; k < 4; k++) {
        ctx.globalAlpha = 1 - zf / 0.5;
        const t = -0.6 + 0.4 * k + 0.12 * (hsh(k, 9) - 0.5), xx = t * mw * wid, y0 = upY(t) + b * 0.24, y1 = loAt(xx) - b * 0.12;
        if (y1 - y0 < b * 0.25) continue;
        ctx.strokeStyle = 'rgba(235,232,228,.3)'; ctx.lineWidth = a * (0.004 + 0.005 * hsh(k, 12));
        ctx.beginPath(); ctx.moveTo(xx, y0); ctx.bezierCurveTo(xx + a * 0.03, y0 + (y1 - y0) * 0.5, xx - a * 0.02, y0 + (y1 - y0) * 0.8, xx + a * 0.01, y1); ctx.stroke();
        ctx.fillStyle = 'rgba(240,238,235,.35)'; ctx.beginPath(); ctx.ellipse(xx + a * 0.012, y0 + (y1 - y0) * 0.62, a * 0.008, a * 0.014, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // くちびる：上は薄くめくれ、下は重く垂れて、乾いてひびが入っている
      const lip = (pts2, th, col, hi) => {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = shade(col, -0.55); ctx.lineWidth = th * 1.25; ctx.beginPath(); pts2.forEach(([px2, py2], i) => (i ? ctx.lineTo(px2, py2) : ctx.moveTo(px2, py2))); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = th; ctx.stroke();
        ctx.strokeStyle = hi; ctx.lineWidth = th * 0.28; ctx.beginPath(); pts2.forEach(([px2, py2], i) => (i ? ctx.lineTo(px2, py2 - th * 0.22) : ctx.moveTo(px2, py2 - th * 0.22))); ctx.stroke();
      };
      const upP = [], loP = [];
      for (let k = 0; k <= 30; k++) { const t = -1 + k / 15; upP.push([upX(t), upY(t) + b * 0.015]); }
      for (let k = 0; k <= 30; k++) { const t = -1 + k / 15, xx = t * mw * wid * 1.0; loP.push([xx * (1 - 0.06 * (1 - t * t)), loAt(xx * 0.98) + b * 0.03]); }
      lip(upP, a * 0.034, shade(P.skin, -0.35), 'rgba(255,225,215,.25)');
      lip(loP, a * 0.058, shade(P.skin, -0.28), 'rgba(255,230,220,.3)');
      ctx.strokeStyle = 'rgba(40,10,14,.5)'; ctx.lineWidth = a * 0.008;
      for (let k = 0; k < 18; k++) { const src = k % 2 ? upP : loP, p2 = src[2 + Math.floor(hsh(k, 13) * 26)], th = k % 2 ? a * 0.034 : a * 0.058; ctx.beginPath(); ctx.moveTo(p2[0], p2[1] - th * 0.5); ctx.lineTo(p2[0] + a * 0.008, p2[1] + th * 0.45); ctx.stroke(); }
      // 口の端：引き裂かれそうに張りつめたしわ
      ctx.strokeStyle = 'rgba(40,12,16,.45)'; ctx.lineWidth = a * 0.014;
      for (const [px2, py2, sg] of [[lc[0], lc[1], -1], [rc[0], rc[1], 1]]) for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(px2 + sg * a * 0.02, py2 + b * (0.02 + 0.05 * k)); ctx.quadraticCurveTo(px2 + sg * a * (0.12 + 0.03 * k), py2 + b * (0.04 + 0.1 * k), px2 + sg * a * (0.16 + 0.05 * k), py2 + b * (0.12 + 0.16 * k)); ctx.stroke(); }
    }
    // 窓の光を背にした暗さ（顔のまわりほど暗い）
    ctx.restore();
    // 窓の光を背にした暗さは、画面全体にかける
    if (dark > 0) {
      const ccy = cy + (-b * 0.1) * s, rr0 = a * 0.5 * s, rr1 = (a * 4.2 + drop) * s;
      g = ctx.createRadialGradient(cx, ccy, rr0, cx, cy + b * 0.3 * s, rr1);
      g.addColorStop(0, `rgba(0,0,0,${dark * 0.25})`); g.addColorStop(0.5, `rgba(0,0,0,${Math.min(1, dark * 0.85)})`); g.addColorStop(1, `rgba(0,0,0,${Math.min(1, dark * 1.12)})`); // 黒だけで暗くする（真っ黒の所に、わずかな明るさのむらを作らない）
      ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H());
    }
    return { thY: my + drop * 0.42 + b * 0.05, mouthW: 2 * mw * wid, a, b, s };
  }
  // 口からあふれる白い息（何秒もかけて、画面が少しずつ白く埋まっていく）
  function r4wBreath(ctx, e, x0, y0) {
    const Wd = W(), Hd = H(), M = Math.min(Wd, Hd), X = Math.max(Wd, Hd);
    // 息の湿り気で、口の中全体がうっすら白む（ゆっくり）
    const base = ease(e / 2.5) * 0.16;
    ctx.fillStyle = `rgba(200,200,206,${base})`; ctx.fillRect(0, 0, Wd, Hd);
    // のどの奥から、湯気のような息がとぎれなく出てきて、こちらへふくらみながら広がる
    for (let j = 0; j < 200; j++) {
      const age = e - j * 0.05; if (age <= 0) break;
      const an = hsh(j, 1) * TAU, sp = (0.05 + 0.2 * hsh(j, 2)) * X, curl = Math.sin(age * (0.8 + hsh(j, 9)) + j) * M * 0.05 * age;
      const d = sp * (age + age * age * 0.18);
      const px = x0 + Math.cos(an) * d + Math.cos(an + 1.57) * curl, py = y0 + Math.sin(an) * d * 0.8 + Math.sin(an + 1.57) * curl - age * age * M * 0.012;
      const r = M * (0.025 + 0.14 * age + 0.05 * hsh(j, 3)), al = (0.06 + 0.07 * hsh(j, 4)) * ease(age / 0.9);
      for (let l = 0; l < 2; l++) {
        const lx = px + (l ? 1 : -1) * r * 0.4 * hsh(j, 5 + l), ly = py + (hsh(j, 7 + l) - 0.5) * r * 0.6, lr = r * (0.65 + 0.35 * l);
        const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
        g.addColorStop(0, `rgba(244,244,248,${al})`); g.addColorStop(0.5, `rgba(234,236,242,${al * 0.55})`); g.addColorStop(1, 'rgba(225,228,236,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, TAU); ctx.fill();
      }
    }
    const v = ease((e - 3) / 9);
    if (v > 0) { ctx.fillStyle = `rgba(238,238,242,${v})`; ctx.fillRect(0, 0, Wd, Hd); }
  }
  // 最後の場面：老人が真ん中で立ち止まり、近づき、口を開け、口が画面いっぱいに広がって、白い息があふれる
  function r4wFinal(ctx, e) {
    const Wd = W(), Hd = H(), A = R4W_AGES[5], P = P3[A.t], h = Hd * A.h * (Wd < 600 ? 0.94 : 1), feet0 = Hd * 1.1, E = R4W_E;
    const tq = Math.floor(e * 8);
    if (e > E.veil + 4.5) { ctx.fillStyle = 'rgb(238,238,242)'; ctx.fillRect(0, 0, Wd, Hd); return; } // もう白い幕の裏なので、息は描かない
    if (e < E.face) {
      let prog = 0.5 * r4wProg(e, E.stop, 71), stand = 0, tilt = 0, s = 1, feet = feet0;
      if (e >= E.stop) { prog = 0.5; stand = ease((e - E.stop) / 0.5); tilt = -0.5 * ease((e - E.stop - 0.6) / 2.2) * (1 - ease((e - E.near - 0.5) / 1.5)); }
      const x = lerp(-Wd * 0.22, Wd * 1.22, prog);
      if (e >= E.near) {
        const z = ease(r4wProg(e - E.near, E.face - E.near, 77));
        s = lerp(1, 2.3, z);
        const off = h * (1 - 0.55 / P.k), hy = lerp(feet0 - off, Hd * 0.42, z);
        feet = hy + off * s;
      }
      const ph = prog * (Wd * 1.44) / (h * 0.55) * Math.PI;
      // 近づいてくるにつれて、うしろの部屋は闇に沈んでいく（顔だけになった時に、窓のわくが「枠」として残らないように）
      if (e >= E.near) { const bk = ease((e - E.near) / Math.max(0.5, E.face - E.near)); if (bk > 0) { ctx.fillStyle = `rgba(0,0,0,${bk.toFixed(3)})`; ctx.fillRect(0, 0, Wd, Hd); } }
      r4wPerson(ctx, A.t, x, feet, h * s, { ph: ph + 0.35 * Math.sin(ph), dir: 1, tilt, stand, tq }, lerp(0.62, 0.45, clamp((s - 1) / 1.3, 0, 1)));
      return;
    }
    // ここから顔だけ（コマが切りかわるように、ひと息に近くなる）
    const fw0 = (h * 2.3 / P.k) * 0.82 * 1.25, fw1 = Math.min(Wd * 0.7, Hd * 0.46); // 肩と胸まで入る大きさ
    let fw = lerp(fw0, fw1, ease(r4wProg(e - E.face, E.open - E.face, 91)));
    const open = e > E.open ? ease(r4wProg(e - E.open, 6, 55)) : 0;
    fw *= 1 + 0.15 * open;
    const a = 256, b = 512 * 0.64, my = b * 0.52, drop = open * b * 1.9, mouthLocal = my + drop * 0.42 + b * 0.05;
    let cx = Wd / 2, cy = Hd * lerp(0.42, Wd < Hd * 0.8 ? 0.38 : 0.34, ease((e - E.face) / 2));
    let s = fw / 512;
    const dz = e > E.dive ? r4wProg(e - E.dive, 7, 33) : 0, ez = dz * dz * (3 - 2 * dz);
    if (ez > 0) {
      const mW = 2 * a * 0.8 * (1 + open * 0.25) * s, zmax = (2.3 * Math.max(Wd, Hd)) / mW;
      s *= Math.exp(Math.log(zmax) * ez);
    }
    const mY = lerp(cy + mouthLocal * (fw / 512), Hd * 0.5, ez);
    cy = mY - mouthLocal * s;
    // 顔だけになったら、うしろの部屋（明るい窓ガラスのふち・カーテン・窓わく）を闇で覆う。顔のまわりに窓の四角が「謎の枠」として残っていたため
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, Wd, Hd);
    // 顔が寄ってくるほど、まわりの部屋（窓わく・カーテン）は闇に沈む。顔の後ろに窓のわくが「枠」のように残らないように
    r4wFace(ctx, cx, cy, 512 * s, open, tq, Math.min(1, 0.3 + 0.62 * ease(r4wProg(e - E.face, E.open - E.face, 91))) * (1 - ez), ez);
    if (e > E.breath) r4wBreath(ctx, e - E.breath, cx, mY);
  }
  function r4wInside(ctx) {
    const pl = r4wPlan(T); if (!pl) return;
    if (pl.i < 5) r4wCross(ctx, pl.i, pl.e); else r4wFinal(ctx, pl.e);
  }
  // 白くなったあと：黒い文字で「どうしてみてくれないの」、そのあと「にげる」。押すと、子どもの頃から、もう一度
  function r4wEndEl() {
    if (R4W.el) return R4W.el;
    const el = D.createElement('div'); el.className = 'r4w-end'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'r4wEndQ');
    Object.assign(el.style, { position: 'fixed', inset: '0', zIndex: '30', background: '#f3f2ee', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '40px', padding: '24px', textAlign: 'center', opacity: '0', pointerEvents: 'none' });
    const q = D.createElement('p'); q.id = 'r4wEndQ'; q.textContent = L('どうしてみてくれないの', 'why won’t you look at me');
    Object.assign(q.style, { margin: '0', color: '#0b0b0c', fontFamily: '"Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", Georgia, serif', fontSize: 'clamp(20px, 4.4vw, 42px)', letterSpacing: EN ? '.08em' : '.22em', lineHeight: '1.6', opacity: '0' });
    const btn = D.createElement('button'); btn.type = 'button'; btn.textContent = L('にげる', 'run');
    Object.assign(btn.style, { fontFamily: 'inherit', fontSize: '18px', letterSpacing: '.3em', padding: '12px 28px 12px 34px', minWidth: '132px', minHeight: '48px', color: '#0b0b0c', background: 'transparent', border: '1px solid #0b0b0c', borderRadius: '2px', cursor: 'pointer', outlineOffset: '4px', opacity: '0', visibility: 'hidden' });
    btn.addEventListener('click', r4wRun);
    el.appendChild(q); el.appendChild(btn); B.appendChild(el);
    R4W.el = el; R4W.q = q; R4W.btn = btn;
    return el;
  }
  function r4wHideEnd() {
    const el = R4W.el; if (!el) return;
    el.hidden = true; el.style.opacity = '0'; el.style.pointerEvents = 'none'; R4W.q.style.opacity = '0'; R4W.btn.style.opacity = '0'; R4W.btn.style.visibility = 'hidden'; R4W.shown = 0; R4W.foc = false;
  }
  function r4wReset() { r4wHideEnd(); R4W.sr = -1; R4W.off = 0; }
  function r4wRun() {
    r4wHideEnd();
    const r = $('restart'); if (r) r.click();
    const p = $('pause'); if (p) p.focus();
    const sr = $('lineSr'); if (sr) sr.textContent = L('最初の窓辺に戻りました。', 'You are back at the first window.');
  }
  function r4wStep() {
    const pl = r4wPlan(T), sr = $('lineSr');
    const k = !pl ? -1 : pl.i < 5 ? pl.i : pl.e > R4W_E.open ? 6 : 5;
    if (k !== R4W.sr) { R4W.sr = k; if (k >= 0 && sr) sr.textContent = L(...R4W_SR[k]); }
    if (!pl || pl.i < 5 || pl.e < R4W_E.veil) { if (R4W.shown) r4wHideEnd(); return; }
    const e = pl.e, el = r4wEndEl(), E = R4W_E;
    if (el.hidden) el.hidden = false;
    const v = ease((e - E.veil) / 4);
    el.style.opacity = v.toFixed(3); el.style.pointerEvents = v > 0.05 ? 'auto' : 'none'; R4W.shown = 1;
    R4W.q.style.opacity = ease((e - E.word) / 2.6).toFixed(3);
    const bv = ease((e - E.run) / 1.6);
    R4W.btn.style.opacity = bv.toFixed(3); R4W.btn.style.visibility = bv > 0 ? 'visible' : 'hidden';
    if (bv > 0 && !R4W.foc) { R4W.foc = true; R4W.btn.focus(); }
  }

  // ---------------- 毒の棟 P-05〜P-08 ----------------
  const NW = { mouseX: 0.5, mouseY: 0.5, shadow: null, presses: 0, walk: 0, target: 0, steps: 0 };
  function stepNew(dt) {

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
    // 穴に落ちたあとの「トップに戻る」は、この展示の最初に戻るだけ（ページの外へは出られない。外へ出る道は「← 吉岡美術館」だけ）
    const escTop = $('escape').querySelector('.esc-top');
    if (escTop) escTop.addEventListener('click', (ev) => {
      ev.preventDefault();
      const box = $('escape'); escClear(); box.hidden = true; box.className = '';
      if (R4P.raf) { cancelAnimationFrame(R4P.raf); R4P.raf = 0; } R4P.open = R4P.fall = -1;
      if (R4P.cv) { R4P.cv.style.transition = 'none'; R4P.cv.style.opacity = '1'; if (R4P.cv.parentNode) R4P.cv.parentNode.removeChild(R4P.cv); }
      const r = $('restart'); if (r) r.click();
      setPaused(false); if (window.scrollTo) window.scrollTo(0, 0);
      const p = $('pause'); if (p) p.focus();
      const sr = $('lineSr'); if (sr) sr.textContent = L('最初の窓辺に戻りました。', 'You are back at the first window.');
    });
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
    const dEl = box.querySelector('.esc-door'); // 扉そのものを、この画面に手で描く。問いの言葉（DOM）は、その上に出す
    if (dEl) box.insertBefore(c, dEl); else if (btns) box.insertBefore(c, btns); else box.appendChild(c);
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
    // 扉は、闇の奥から近づきながら見えてくる
    if (f < 1.9) { const fa = (f < 0 ? 1 : 1 - ease(f / 1.1)) * (reduce ? 1 : ease((t - 0.3) / 1.4)); if (fa > 0) r5DoorBack(x, dr, t, fa); r4wPitDraw(x, Wd, Hd, dr, t, f); if (fa > 0) r5DoorFront(x, dr, t, fa); }
    if (f >= 1.2) r4wShaft(x, Wd, Hd, f);
    if (!reduce && f < 8.5) R4P.raf = requestAnimationFrame(r4wPitFrame);
  }
  // ---- 扉を、ほかの展示と同じ「手で描いた」絵に（黒い紙に白いチョークと木炭。二重になった下書きの線、斜線の陰影） ----
  // 扉は、すきまから冷たい光をもらしながら、ぎこちなく内側へ開く。開ききると、戸口の向こうの床に穴。塵・紙きれ・すすけた空気が、渦を巻いて吸いこまれていく
  const R5D = { hatch: null };
  function r5DHatch() {
    if (R5D.hatch) return R5D.hatch;
    const c = D.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.lineCap = 'round';
    for (let i = 0; i < 300; i++) {
      const px = hsh(i, 201) * 160, py = hsh(i, 202) * 160, l = 5 + hsh(i, 203) * 16, a = -0.95 + (hsh(i, 204) - 0.5) * 0.3, lt = hsh(i, 205) < 0.6;
      x.strokeStyle = lt ? `rgba(225,218,205,${(0.05 + hsh(i, 206) * 0.11).toFixed(3)})` : `rgba(0,0,0,${(0.2 + hsh(i, 206) * 0.25).toFixed(3)})`; x.lineWidth = 0.5 + hsh(i, 207) * 0.9;
      for (const ox of [-160, 0, 160]) for (const oy of [-160, 0, 160]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); }
    }
    R5D.hatch = c; return c;
  }
  // 手で引いた線：同じ線を、少しずらして二度。線は 1 秒に 4 回だけ、ほんの少しゆらぐ（下書きが生きているように）
  function r5Sketch(x, pts, sd, al, t, close) {
    const bf = reduce ? 0 : Math.floor(t * 4);
    for (let m = 0; m < 2; m++) {
      x.strokeStyle = `rgba(226,220,208,${(al * (m ? 0.45 : 0.85)).toFixed(3)})`; x.lineWidth = m ? 0.7 : 1.2;
      x.beginPath();
      pts.forEach(([px, py], i) => { const j = (hsh(i + m * 31 + bf * 7, sd) - 0.5) * (m ? 2.6 : 1.2), k = (hsh(i + m * 37 + bf * 5, sd + 1) - 0.5) * (m ? 2.6 : 1.2); i ? x.lineTo(px + j, py + k) : x.moveTo(px + j, py + k); });
      if (close) x.closePath();
      x.stroke();
    }
  }
  // 長い辺は、途中で少し曲がる（定規で引いたような線にしない）
  function r5Seg(a, b, n, sd, amp) { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, w = Math.sin(u * Math.PI) * (hsh(i, sd) - 0.5) * amp; o.push([lerp(a[0], b[0], u) + w, lerp(a[1], b[1], u) + w * 0.4]); } return o; }
  function r5Open(t) { if (reduce) return 1; const u = clamp((t - 2.7) / 2.6, 0, 1); return ease(u) + 0.025 * Math.sin(u * 19) * (1 - u) * (u > 0 ? 1 : 0); } // ぎこちなく、引っかかりながら開く
  // 扉のうしろ：まわりの壁のかすかな斜線、戸口の奥の暗がりと、冷たい光
  function r5DoorBack(x, dr, t, fa) {
    const op = r5Open(t), { x: dx, y: dy, w: dw, h: dh } = dr, cx = dx + dw / 2;
    x.save(); x.globalAlpha = fa;
    // 壁：扉のまわりだけ、木炭でこすったような斜線がうっすら見える（扉の大きさごとに、一度だけ描いておく）
    const ww0 = Math.ceil(dw * 4 / 16) * 16, wh0 = Math.ceil(dh * 1.6 / 16) * 16;
    if (!R5D.wall || R5D.wall.width !== ww0 || R5D.wall.height !== wh0) {
      const wc = R5D.wall || D.createElement('canvas'); wc.width = ww0; wc.height = wh0;
      const wx = wc.getContext('2d'); wx.fillStyle = wx.createPattern(r5DHatch(), 'repeat'); wx.fillRect(0, 0, ww0, wh0);
      const wg = wx.createRadialGradient(ww0 / 2, wh0 * 0.5, dw * 0.3, ww0 / 2, wh0 * 0.5, dw * 1.9); wg.addColorStop(0, 'rgba(255,255,255,1)'); wg.addColorStop(1, 'rgba(255,255,255,0)');
      wx.globalCompositeOperation = 'destination-in'; wx.fillStyle = wg; wx.fillRect(0, 0, ww0, wh0);
      R5D.wall = wc;
    }
    x.globalAlpha = fa * 0.55; x.drawImage(R5D.wall, cx - ww0 / 2, dy + dh * 0.5 - wh0 / 2); x.globalAlpha = fa;
    // 戸口の奥：底のない暗がり。上のほうから、冷たい光が差す
    x.fillStyle = '#000'; x.fillRect(dx, dy, dw, dh);
    if (op > 0) {
      const lg = x.createLinearGradient(0, dy, 0, dy + dh); lg.addColorStop(0, `rgba(150,162,196,${(0.26 * op).toFixed(3)})`); lg.addColorStop(0.45, `rgba(90,98,128,${(0.1 * op).toFixed(3)})`); lg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = lg; x.fillRect(dx, dy, dw, dh);
    }
    x.restore();
  }
  // 扉の手前：開いていく扉板、枠、すきまの光、吸いこまれていく空気の筋
  function r5DoorFront(x, dr, t, fa) {
    const op = r5Open(t), { x: dx, y: dy, w: dw, h: dh } = dr, cx = dx + dw / 2, ft = Math.max(6, dw * 0.085);
    x.save(); x.globalAlpha = fa; x.lineCap = 'round'; x.lineJoin = 'round';
    // 吸いこまれる空気：戸口のまわりから中へ、すすけた筋が渦を巻いて流れこむ
    if (op > 0.15) {
      const sa = ease((op - 0.15) / 0.6);
      for (let j = 0; j < 30; j++) {
        const L = 2.6 + 1.8 * hsh(j, 211), u = (((reduce ? 1.3 : t) / L) + hsh(j, 212)) % 1, an0 = hsh(j, 213) * TAU, rr = (1 - u) * dw * (1.1 + 0.9 * hsh(j, 214)) + dw * 0.08;
        const hx = cx, hy = dy + dh * 0.78, an = an0 + u * 1.9;
        const px = hx + Math.cos(an) * rr * 1.25, py = hy + Math.sin(an) * rr * 0.75, qx = hx + Math.cos(an - 0.35) * rr * 1.05 * 1.25, qy = hy + Math.sin(an - 0.35) * rr * 1.05 * 0.75;
        x.strokeStyle = `rgba(206,210,226,${(0.3 * sa * Math.sin(u * Math.PI)).toFixed(3)})`; x.lineWidth = 0.7 + 1.6 * (1 - u);
        x.beginPath(); x.moveTo(qx, qy); x.quadraticCurveTo((px + qx) / 2 + (hy - py) * 0.12, (py + qy) / 2 + (px - hx) * 0.08, px, py); x.stroke();
      }
    }
    // 扉板：蝶番（左）を軸に、内側へ開いていく。奥へ行くほど小さく見える
    const ang = op * 1.38, ww = dw * Math.cos(ang), sh = dh * 0.11 * Math.sin(ang);
    const top = (u) => dy + sh * u * 0.55, bot = (u) => dy + dh - sh * u * 0.45, M = (u, v) => [dx + u * ww, lerp(top(u), bot(u), v)];
    if (ww > 1.5) {
      const quad = () => { x.beginPath(); x.moveTo(dx, dy); x.lineTo(dx + ww, top(1)); x.lineTo(dx + ww, bot(1)); x.lineTo(dx, dy + dh); x.closePath(); };
      const lgd = x.createLinearGradient(dx, 0, dx + Math.max(ww, 2), 0); const lit = 0.12 + 0.1 * (1 - op);
      lgd.addColorStop(0, `rgba(58,50,44,1)`); lgd.addColorStop(1, `rgba(${Math.round(30 + 40 * lit)},${Math.round(26 + 36 * lit)},${Math.round(24 + 30 * lit)},1)`);
      x.fillStyle = lgd; quad(); x.fill();
      x.save(); quad(); x.clip(); x.globalAlpha = fa * 0.9; x.fillStyle = x.createPattern(r5DHatch(), 'repeat'); x.fillRect(dx - 4, dy - 4, dw + 8, dh + 8);
      // 木目：縦の、ふぞろいな筋
      x.globalAlpha = fa; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 0.8;
      for (let k = 0; k < 9; k++) { const u = (k + 0.5 + (hsh(k, 220) - 0.5) * 0.6) / 9; x.beginPath(); for (let i = 0; i <= 8; i++) { const v = i / 8, p = M(u + Math.sin(v * 7 + k) * 0.006, v); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); }
      x.restore();
      // 鏡板（二枚）：手で引いた二重の線
      for (const [v0, v1] of [[0.08, 0.45], [0.55, 0.92]]) {
        const pts = [M(0.16, v0), M(0.84, v0), M(0.84, v1), M(0.16, v1)];
        const inner = [M(0.21, v0 + 0.03), M(0.79, v0 + 0.03), M(0.79, v1 - 0.03), M(0.21, v1 - 0.03)];
        r5Sketch(x, pts, 230 + v0 * 10, 0.5, t, true); r5Sketch(x, inner, 240 + v0 * 10, 0.28, t, true);
      }
      r5Sketch(x, [[dx, dy], [dx + ww, top(1)], [dx + ww, bot(1)], [dx, dy + dh]], 250, 0.75, t, true);
      // 取っ手と鍵穴
      const kp = M(0.88, 0.5), kr = Math.max(2, dw * 0.03) * Math.max(0.35, Math.cos(ang));
      x.fillStyle = 'rgba(205,190,160,.85)'; x.beginPath(); x.ellipse(kp[0], kp[1], kr, kr * 1.1, 0, 0, TAU); x.fill();
      x.fillStyle = '#000'; x.fillRect(kp[0] - kr * 0.3, kp[1] + kr * 2, kr * 0.6, kr * 1.6);
    }
    // すきまからもれる、冷たい光（閉じているあいだは、ふちと下から。開くと、扉板の向こうのふちに沿って）
    { const gl2 = 0.5 * (1 - op) + 0.25 * op; x.save(); x.shadowColor = 'rgba(170,185,230,.9)'; x.shadowBlur = 10; x.strokeStyle = `rgba(214,222,245,${(gl2 * (0.75 + 0.25 * Math.sin(t * 1.7))).toFixed(3)})`; x.lineWidth = 1.2;
      x.beginPath(); if (op < 0.04) { x.moveTo(dx + dw - 1, dy + 3); x.lineTo(dx + dw - 1, dy + dh - 2); x.lineTo(dx + 3, dy + dh - 1); } else { x.moveTo(dx + ww + 1.5, top(1) + 2); x.lineTo(dx + ww + 1.5, bot(1) - 2); } x.stroke(); x.restore(); }
    // 枠：がっしりした古い枠。暗い板に斜線の陰影、手で引いた二重の輪郭。上に、すこし張り出した横木
    const fr = (x0, y0, w0, h0, sd) => {
      x.fillStyle = '#0e0c0b'; x.fillRect(x0, y0, w0, h0);
      x.save(); x.beginPath(); x.rect(x0, y0, w0, h0); x.clip(); x.fillStyle = x.createPattern(r5DHatch(), 'repeat'); x.fillRect(x0, y0, w0, h0); x.restore();
      r5Sketch(x, [...r5Seg([x0, y0], [x0 + w0, y0], 4, sd, 2), ...r5Seg([x0 + w0, y0], [x0 + w0, y0 + h0], 8, sd + 1, 3), ...r5Seg([x0 + w0, y0 + h0], [x0, y0 + h0], 4, sd + 2, 2), ...r5Seg([x0, y0 + h0], [x0, y0], 8, sd + 3, 3)], sd, 0.6, t, true);
    };
    fr(dx - ft, dy - ft, ft, dh + ft, 260); fr(dx + dw, dy - ft, ft, dh + ft, 270); fr(dx - ft * 1.8, dy - ft * 2.2, dw + ft * 3.6, ft * 1.3, 280);
    r5Sketch(x, r5Seg([dx - ft * 2.4, dy - ft * 2.4], [dx + dw + ft * 2.4, dy - ft * 2.4], 10, 290, 3), 290, 0.45, t, false);
    // 戸口のふちに、ささくれた欠け（同じ扉が何度も、何かにひっかかれてきたように）
    x.strokeStyle = 'rgba(226,220,208,.35)'; x.lineWidth = 0.8;
    for (let k = 0; k < 7; k++) { const yy = dy + dh * (0.15 + 0.7 * hsh(k, 300)), sx2 = hsh(k, 301) < 0.5 ? dx : dx + dw; x.beginPath(); x.moveTo(sx2, yy); x.lineTo(sx2 + (sx2 === dx ? -1 : 1) * ft * (0.3 + 0.5 * hsh(k, 302)), yy + ft * 0.6 * (hsh(k, 303) - 0.5)); x.stroke(); }
    x.restore();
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
    const a0 = ease((t - 4.3) / 1.9); if (a0 <= 0) return; // 扉がほぼ開ききってから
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
    // 扉の手前（敷居とこちら側の床）は割れていない。穴は戸口の向こうにだけある
    x.strokeStyle = 'rgba(214,200,176,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(dr.x - dr.w * 0.12, y0 + 1); x.lineTo(dr.x + dr.w * 1.12, y0 + 1); x.stroke();
    x.strokeStyle = 'rgba(214,200,176,.18)'; x.lineWidth = 1; x.beginPath(); x.moveTo(dr.x - dr.w * 0.1, y0 + 4); x.lineTo(dr.x + dr.w * 1.1, y0 + 4); x.stroke();
    // 落ちる前は、穴は戸口の中だけに見える（扉の枠で切りとる）
    const inDoor = fz < 0.02; if (inDoor) { x.save(); x.beginPath(); x.rect(dr.x + 3, dr.y + 3, dr.w - 6, dr.h - 3); x.clip(); }
    // 穴の形
    const N = 88, pts = [];
    for (let i = 0; i < N; i++) { const u = i / N, an = u * TAU, m = r4wRim(u, t); pts.push([cx + Math.cos(an) * hw * m, hy + Math.sin(an) * hh * m]); }
    const hole = () => { x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); };
    // 穴のまわりが、にじんで沈む（ふちの外に、うすく冷たい光の暈）
    { x.save(); x.translate(cx, hy); x.scale(1, hh / hw);
      const gv = x.createRadialGradient(0, 0, hw * 0.6, 0, 0, hw * 2.2);
      gv.addColorStop(0, 'rgba(0,0,0,.7)'); gv.addColorStop(0.3, 'rgba(20,22,40,.45)'); gv.addColorStop(0.55, 'rgba(80,88,140,.10)'); gv.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = gv; x.beginPath(); x.arc(0, 0, hw * 2.2, 0, TAU); x.fill();
      const gr2 = x.createRadialGradient(0, 0, hw * 0.85, 0, 0, hw * 1.35); gr2.addColorStop(0, 'rgba(150,160,215,.0)'); gr2.addColorStop(0.3, `rgba(150,160,215,${(0.16 + 0.05 * Math.sin((reduce ? 0 : t) * 0.9)).toFixed(3)})`); gr2.addColorStop(1, 'rgba(150,160,215,0)');
      x.globalCompositeOperation = 'lighter'; x.fillStyle = gr2; x.beginPath(); x.arc(0, 0, hw * 1.35, 0, TAU); x.fill(); x.restore(); }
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
    // 穴のまわりの、にじんだ渦。ふちの外側を、冷たい光の粒が、ぼんやりした腕になって回りながら穴へ落ちていく（星が穴へ吸いこまれるように）
    {
      const sp = reduce ? 0.8 : t * 0.55;
      x.save(); x.translate(cx, hy); x.scale(1, hh / hw);
      x.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 42; j++) {
        const arm = j % 3, u = (((reduce ? 0.5 : t) / (5 + 2 * hsh(j, 120))) + hsh(j, 121)) % 1, rr = hw * lerp(1.9, 0.95, ease(u));
        const an = arm * TAU / 3 + sp + (1 - u) * 2.6 + (hsh(j, 122) - 0.5) * 0.5;
        const px = Math.cos(an) * rr, py = Math.sin(an) * rr, gr = hw * (0.08 + 0.1 * hsh(j, 123)) * (1.2 - u * 0.6);
        const al = 0.55 * Math.sin(u * Math.PI) * (0.5 + 0.5 * hsh(j, 124));
        const gd = x.createRadialGradient(px, py, 0, px, py, gr); gd.addColorStop(0, `rgba(215,222,255,${al.toFixed(3)})`); gd.addColorStop(0.25, `rgba(150,160,220,${(al * 0.45).toFixed(3)})`); gd.addColorStop(1, 'rgba(120,130,200,0)');
        x.fillStyle = gd; x.fillRect(px - gr, py - gr, gr * 2, gr * 2);
      }
      x.restore();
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
  // 落ちていく：見下ろした縦穴の壁が、次々にこちらへ迫って後ろへ流れ去る。いっしょに落ちる本と、はがれたページと、塵
  // 壁も本も、扉の絵と同じ「黒い紙に、白いチョークと木炭」で描く。開いた本は、ページがゆっくりめくれる
  const R6B = { tex: null };
  function r6bTex() {
    if (R6B.tex) return R6B.tex;
    const mk = (w, h, f) => { const c = D.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); return c; };
    const chalk = (x, w, h, sd, n) => { for (let i = 0; i < n; i++) { const px = hsh(i, sd) * w, py = hsh(i, sd + 1) * h, l = 6 + 20 * hsh(i, sd + 2), a = -0.9 + 0.3 * (hsh(i, sd + 3) - 0.5); x.strokeStyle = hsh(i, sd + 4) < 0.6 ? `rgba(0,0,0,${0.05 + 0.13 * hsh(i, sd + 5)})` : `rgba(255,246,226,${0.04 + 0.1 * hsh(i, sd + 5)})`; x.lineWidth = 0.7 + hsh(i, sd + 6); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } };
    // 黒い紙に、白いチョークと木炭。色はほんの少しだけ残す
    const LN = (x, a, b, sd, al, w) => { for (let m = 0; m < 2; m++) { x.strokeStyle = `rgba(226,220,208,${al * (m ? 0.4 : 0.9)})`; x.lineWidth = w * (m ? 0.6 : 1); x.beginPath(); for (let i = 0; i <= 7; i++) { const u = i / 7, j = (hsh(i + m * 19, sd) - 0.5) * (m ? 4 : 2), k = (hsh(i + m * 23, sd + 1) - 0.5) * (m ? 4 : 2); x.lineTo(lerp(a[0], b[0], u) + j, lerp(a[1], b[1], u) + k); } x.stroke(); } };
    const BX = (x, l, t, w, h, sd, al, lw) => { LN(x, [l, t], [l + w, t], sd, al, lw); LN(x, [l + w, t], [l + w, t + h], sd + 3, al, lw); LN(x, [l + w, t + h], [l, t + h], sd + 5, al, lw); LN(x, [l, t + h], [l, t], sd + 7, al, lw); };
    const rub = (x, w, h, sd, k) => { x.globalAlpha = k; x.fillStyle = x.createPattern(r5DHatch(), 'repeat'); x.fillRect(0, 0, w, h); x.globalAlpha = 1; for (let i = 0; i < 26; i++) { const px = hsh(i, sd) * w, py = hsh(i, sd + 1) * h, r = 14 + 40 * hsh(i, sd + 2), g = x.createRadialGradient(px, py, 0, px, py, r), d = hsh(i, sd + 3) < 0.6; g.addColorStop(0, d ? 'rgba(0,0,0,.2)' : 'rgba(220,212,198,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } };
    const cover = (col, sd) => mk(150, 204, (x, w, h) => {
      x.fillStyle = col; x.fillRect(0, 0, w, h); rub(x, w, h, sd, 1); chalk(x, w, h, sd, 240); LN(x, [w * 0.1, 0], [w * 0.1, h], sd + 11, 0.4, 1.4);
      BX(x, w * 0.18, 14, w * 0.72, h - 28, sd + 13, 0.5, 1.6); BX(x, w * 0.18 + 6, 20, w * 0.72 - 12, h - 40, sd + 23, 0.28, 1);
      x.fillStyle = 'rgba(206,198,182,.3)'; x.fillRect(w * 0.31, h * 0.2, w * 0.46, h * 0.1); LN(x, [w * 0.36, h * 0.235], [w * 0.72, h * 0.235], sd + 31, 0.5, 1.4); LN(x, [w * 0.42, h * 0.268], [w * 0.66, h * 0.268], sd + 33, 0.4, 1.2);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = [w * 0.54, h * 0.62]; LN(x, [c[0] + Math.cos(a) * 5, c[1] + Math.sin(a) * 5], [c[0] + Math.cos(a) * (i % 2 ? 13 : 23), c[1] + Math.sin(a) * (i % 2 ? 13 : 23)], sd + 41 + i, 0.4, 1.2); }
    });
    const spine = (col, sd) => mk(40, 204, (x, w, h) => { x.fillStyle = shade(col, -0.25); x.fillRect(0, 0, w, h); rub(x, w, h, sd, 1); chalk(x, w, h, sd, 80); for (const v of [0.08, 0.12, 0.87, 0.91]) LN(x, [0, h * v], [w, h * v], sd + v * 100, 0.5, 1.4); BX(x, w * 0.2, h * 0.2, w * 0.6, h * 0.17, sd + 5, 0.35, 1); });
    const edge = mk(40, 204, (x, w, h) => { x.fillStyle = '#7d776b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 22; i++) { x.strokeStyle = hsh(i, 30) < 0.7 ? `rgba(12,10,10,${0.3 + 0.35 * hsh(i, 31)})` : 'rgba(226,220,208,.3)'; x.lineWidth = 0.7 + hsh(i, 34); const u = w * (i + hsh(i, 32)) / 22; x.beginPath(); x.moveTo(u, 0); x.quadraticCurveTo(u + (hsh(i, 33) - 0.5) * 6, h / 2, u + (hsh(i, 35) - 0.5) * 3, h); x.stroke(); } rub(x, w, h, 300, 0.8); });
    const page = (sd, pic) => mk(150, 204, (x, w, h) => {
      x.fillStyle = '#8f887a'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(10,8,8,.6)'); g.addColorStop(0.28, 'rgba(10,8,8,0)'); g.addColorStop(1, 'rgba(10,8,8,.14)'); x.fillStyle = g; x.fillRect(0, 0, w, h); rub(x, w, h, sd + 60, 0.9);
      for (let i = 0; i < 300; i++) { const px = hsh(i, sd + 70) * w, py = hsh(i, sd + 71) * h, l = 8 + 26 * hsh(i, sd + 72); x.strokeStyle = hsh(i, sd + 73) < 0.45 ? `rgba(8,6,8,${0.05 + 0.12 * hsh(i, sd + 74)})` : `rgba(240,234,222,${0.04 + 0.13 * hsh(i, sd + 74)})`; x.lineWidth = 0.8 + 1.4 * hsh(i, sd + 75); x.beginPath(); x.moveTo(px, py); x.lineTo(px + l * 0.58, py - l * 0.8); x.stroke(); }
      let y = 24; x.lineCap = 'round'; const ink = (al) => `rgba(14,11,12,${al})`; if (pic) { x.strokeStyle = ink(0.6); x.lineWidth = 1.6; for (let m = 0; m < 2; m++) { x.strokeRect(30 + m * 1.6, 24 - m * 1.4, 96, 62); x.beginPath(); x.moveTo(30, 74 + m * 2); x.quadraticCurveTo(58, 44 + m * 3, 78, 70); x.quadraticCurveTo(98, 50, 126, 72 - m * 2); x.stroke(); } y = 102; }
      for (let i = 0; y < h - 22; i++, y += 12) { let u = 24 + 4 * hsh(i, sd + 3); const end = hsh(i, sd) < 0.2 ? 60 + 50 * hsh(i, sd + 1) : 126 + 6 * hsh(i, sd + 4); while (u < end) { const l = 8 + 18 * hsh(u, sd + i); x.strokeStyle = ink(0.35 + 0.4 * hsh(u, i)); x.lineWidth = 1.2 + 1.2 * hsh(u, i + 3); x.beginPath(); x.moveTo(u, y); for (let v = u + 2; v < Math.min(end, u + l); v += 2.6) x.lineTo(v, y + (hsh(v, sd) - 0.5) * 5); x.stroke(); u += l + 5; } } // 読めない、なぐり書きの字
    });
    const C = ['#4a2c26', '#26343f', '#2d3a2e', '#392c40', '#4a3a22', '#44282a'];
    return (R6B.tex = { cover: C.map((c, i) => cover(c, 40 + i * 11)), spine: C.map((c, i) => spine(c, 140 + i * 11)), edge, page: [page(3, 0), page(17, 1), page(29, 0), page(51, 0)] });
  }
  // 面（四角い絵）の集まりを、立体の向きに合わせて、奥から順に描く。f＝{ t: 絵, o: 角, u: 横の辺, v: 縦の辺, s: 絵の一部 }
  function r6bFaces(x, F, px, py, sc, ax, ay, az, al, ff) {
    const ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay), cc = Math.cos(az), sc2 = Math.sin(az);
    const rot = (p) => { const X = p[0] * cb + p[2] * sb, Z = -p[0] * sb + p[2] * cb, Y = p[1] * ca - Z * sa, Z2 = p[1] * sa + Z * ca; return [X * cc - Y * sc2, X * sc2 + Y * cc, Z2]; };
    const L = []; for (const f of F) { const o = rot(f.o), u = rot(f.u), v = rot(f.v), nz = u[0] * v[1] - u[1] * v[0]; if (f.one && nz < 0) continue; const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], n = Math.hypot(nx, ny, nz) || 1, g = nz < 0 ? -1 : 1; L.push([o[2] + (u[2] + v[2]) / 2 + (f.side ? (nz * f.side > 0 ? -2 : 2) : 0), f, o, u, v, clamp(0.52 + 0.5 * g * (nz * 0.62 - ny * 0.62 - nx * 0.36) / n, 0.12, 1)]); }
    L.sort((a, b) => a[0] - b[0]); const T0 = x.getTransform();
    for (const [, f, o, u, v, li] of L) {
      const t = f.t, s = f.s || [0, 1]; x.setTransform(T0); x.transform(u[0] * sc, u[1] * sc, v[0] * sc, v[1] * sc, px + o[0] * sc, py + o[1] * sc); x.globalAlpha = al;
      x.drawImage(t, t.width * s[0], 0, t.width * (s[1] - s[0]), t.height, 0, 0, 1.004, 1.004); x.globalAlpha = al * (1 - li) * 0.85; x.fillStyle = '#0a0608'; x.fillRect(0, 0, 1.004, 1.004);
      // ふちは、扉と同じ、手で引いた二重の線
      x.setTransform(T0); x.globalAlpha = al * 0.95; const P = [o, [o[0] + u[0], o[1] + u[1]], [o[0] + u[0] + v[0], o[1] + u[1] + v[1]], [o[0] + v[0], o[1] + v[1]]].map((c) => [px + c[0] * sc, py + c[1] * sc]), ed = f.e || [0, 1, 2, 3];
      for (const i of ed) { const A = P[i], E = P[(i + 1) % 4], n = Math.hypot(E[0] - A[0], E[1] - A[1]); r5Sketch(x, n > 26 ? r5Seg(A, E, 4, i + 330 + Math.round(f.o[0] * 9), 2.4) : [A, E], i * 13 + 340, 0.75, ff); }
    }
    x.setTransform(T0);
  }
  // 曲がった紙（w×h）。綴じ目は x=0、角度 a から先へ、曲がり bend で反っていく
  function r6bSheet(F, t, w, h, a, bend) { const N = 7; let p = 0, z = 0; for (let i = 0; i < N; i++) { const q = a + bend * (i / N - 0.3), dx = Math.cos(q) * w / N, dz = Math.sin(q) * w / N; F.push({ t, o: [p, -h / 2, z], u: [dx, 0, dz], v: [0, h, 0], s: [i / N, (i + 1) / N], e: i === N - 1 ? [0, 1, 2] : [0, 2] }); p += dx; z += dz; } }
  function r6bBook(x, j, px, py, sz, ff, al) {
    const X = r6bTex(), n = j % 6, kind = [0, 1, 2, 1, 0, 2, 1, 0, 2][j % 9], F = [], sd = hsh(j, 210), w = 0.72, h = 1, cv = X.cover[n], th = 0.13 + 0.08 * sd;
    const ax = 0.5 + 0.55 * Math.sin(ff * (0.35 + 0.2 * sd) + j * 2.1), ay = 0.65 * Math.sin(ff * (0.42 + 0.2 * hsh(j, 211)) + j * 1.3) + (kind === 0 ? 0.35 : 0), az = (hsh(j, 212) - 0.5) * 1.6 + ff * (0.22 + 0.25 * hsh(j, 213)) * (j % 2 ? 1 : -1);
    if (kind === 0) { // 閉じた本
      const a = -w / 2, b = -h / 2, q = th / 2;
      F.push({ t: cv, o: [a, b, q], u: [w, 0, 0], v: [0, h, 0], one: 1 }, { t: cv, o: [-a, b, -q], u: [-w, 0, 0], v: [0, h, 0], one: 1 }, { t: X.spine[n], o: [a, b, -q], u: [0, 0, th], v: [0, h, 0], one: 1 }, { t: X.edge, o: [-a - 0.02, b + 0.015, q], u: [0, 0, -th], v: [0, h - 0.03, 0], one: 1 }, { t: X.edge, o: [a, b + 0.015, q], u: [0, 0, -th], v: [w - 0.02, 0, 0] }, { t: X.edge, o: [a, -b - 0.015, -q], u: [0, 0, th], v: [w - 0.02, 0, 0] });
    } else if (kind === 1) { // 開いた本。ページが一枚ずつ、ゆっくりめくれる
      const op = 0.34 + 0.14 * Math.sin(ff * 0.8 + j), u = (ff * (0.24 + 0.1 * sd) + sd) % 1, e = u * u * (3 - 2 * u);
      for (const g of [1, -1]) { const q = g > 0 ? op : Math.PI - op, c = Math.cos(q), s = Math.sin(q); F.push({ t: cv, o: [-s * 0.05 * g, -h / 2 - 0.02, -0.07], u: [c * (w + 0.03), 0, s * (w + 0.03)], v: [0, h + 0.04, 0], side: g }); for (let k = 0; k < 3; k++) r6bSheet(F, X.page[(k + (g > 0 ? 0 : 1)) % 4], w - 0.02 * (2 - k), h - 0.02, g > 0 ? op + 0.05 * k : Math.PI - op - 0.05 * k, g * 0.35); }
      r6bSheet(F, X.page[2 + (j % 2)], w - 0.03, h - 0.03, lerp(op + 0.2, Math.PI - op - 0.2, e), 1.1 * Math.sin(u * Math.PI) * (u < 0.5 ? 1 : 0.7));
    } else r6bSheet(F, X.page[j % 4], w, h, 0.2, 1.5 * Math.sin(ff * 1.1 + j)); // はがれたページ
    x.save(); x.imageSmoothingEnabled = true; r6bFaces(x, F, px, py, sz, ax, ay, az, al, ff); x.restore();
  }
  function r4wShaft(x, Wd, Hd, f) {
    const a = ease((f - 1.2) / 0.8), cx = Wd / 2, cy = Hd / 2, M = Math.max(Wd, Hd);
    x.save(); x.globalAlpha = a;
    x.fillStyle = '#000'; x.fillRect(0, 0, Wd, Hd);
    const sp = reduce ? 0 : f * (1.1 + 0.25 * f), dim = 1 - 0.75 * ease((f - 4) / 3), b0 = Math.floor(sp), fr = sp - b0;
    // 壁の輪のゆがみ。整数の波だけで作るので、ひと回りした所で、ぴったりつながる
    const wob = (u, id) => 1 + 0.03 * Math.sin(3 * u + id * 1.7) + 0.02 * Math.sin(5 * u - id * 2.3) + 0.012 * Math.sin(11 * u + id * 0.9) + 0.006 * Math.sin(23 * u + id * 3.1);
    const rad = (q) => M * 0.02 * Math.exp(q * 4.4), pt = (u, r) => [cx + Math.cos(u) * r * 1.15, cy + Math.sin(u) * r]; x.lineCap = 'round';
    for (let k = 0; k < 17; k++) {
      const q = (k + fr - 1) / 16, id = k - 1 - b0, r = rad(q), rn = rad(q + 1 / 16); if (r < 2) continue;
      const qq = clamp(q, 0, 1), al = (0.1 + 0.42 * qq) * (1 - ease((q - 0.88) / 0.12)) * dim; if (al < 0.004) continue;
      // 壁の板目と、木炭でこすったような細い斜線
      const nb = r > M * 0.05 ? 74 : 26;
      for (let i = 0; i < nb; i++) {
        const h1 = hsh(i + id * 31, 74), h2 = hsh(i + id * 31, 75), h3 = hsh(i + id * 31, 76), big = i < 11, u = h1 * TAU, t0 = big ? 0 : h2 * 0.8, t1 = big ? 0.55 + 0.45 * h3 : Math.min(1, t0 + 0.12 + 0.3 * h3), du = big ? 0 : 0.05 + 0.05 * h2, A = pt(u, lerp(r, rn, t0) * wob(u, id)), E = pt(u + du, lerp(r, rn, t1) * wob(u + du, id));
        x.strokeStyle = big ? `rgba(150,150,170,${al * 0.55})` : `rgba(206,200,190,${al * (0.1 + 0.3 * h3)})`; x.lineWidth = big ? 0.6 + qq : 0.5 + 0.7 * h2; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(E[0], E[1]); x.stroke();
      }
      for (let g = 0; g < 2; g++) { // 輪のふち：チョークの線を、わずかにずらして二重に
        x.strokeStyle = `rgba(${g ? '198,190,184' : '176,180,200'},${al * (g ? 0.45 : 0.8)})`; x.lineWidth = (g ? 0.5 : 0.7) + (g ? 0.8 : 1.6) * qq; x.beginPath();
        for (let i = 0; i <= 96; i++) { const u = (i % 96) / 96 * TAU, p = pt(u, r * (wob(u, id) + (g ? 0.012 + 0.006 * Math.sin(7 * u + id) : 0))); x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } x.closePath(); x.stroke();
      }
    }
    // 下から上へすれちがう塵（速く落ちているので、外へ向かって流れる線になる）
    for (let j = 0; j < 90; j++) {
      const u = ((reduce ? 0.5 : f * (0.5 + 0.5 * hsh(j, 95))) + hsh(j, 96)) % 1, an = hsh(j, 97) * TAU, r = M * 0.03 * Math.exp(u * 3.6), ln = r * 0.12 * u;
      x.strokeStyle = `rgba(210,212,226,${0.5 * u * dim})`; x.lineWidth = 0.5 + 1.2 * u;
      x.beginPath(); x.moveTo(cx + Math.cos(an) * r * 1.15, cy + Math.sin(an) * r); x.lineTo(cx + Math.cos(an) * (r + ln) * 1.15, cy + Math.sin(an) * (r + ln)); x.stroke();
    }
    // 真ん中は、底の見えない黒
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, M * 0.12); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, Wd, Hd);
    // いっしょに落ちていく本とページ（ほとんど動かず、ゆっくり回る）。奥のものから描く
    const ff = reduce ? 2 : f, S = Math.min(Wd, Hd);
    for (let j = 0; j < 9; j++) {
      const an = j * 2.4 + 0.5, rr = [0.24, 0.4, 0.27, 0.42, 0.3, 0.42, 0.36, 0.42, 0.4][j], px = cx + Math.cos(an) * rr * Wd * 0.92 + Math.sin(ff * 0.7 + j) * 12, py = cy + Math.sin(an) * rr * Hd * 0.86 + Math.cos(ff * 0.5 + j) * 10;
      r6bBook(x, j, px, py, S * (0.1 + 0.018 * j) * (j % 9 === 2 || j % 9 === 5 || j % 9 === 8 ? 0.75 : 1), ff, a * (0.62 + 0.04 * j) * dim);
    }
    x.restore();
  }
  // ---------------- 静寂の棟 ----------------
  const NOTICE_TXT = () => (QUIET_W.has(WORK) ? L('明るさはゆっくり変わります。「動きを止める」でいつでも止められます。', 'Brightness changes slowly. You can press “Pause” at any time.') : L('暗い画面に、強い色の光がゆっくり動きます。まぶしく感じたら「動きを止める」でいつでも止められます。', 'Strong colors of light move slowly on a dark screen. Press “Pause” at any time if it feels too bright.'));
  const NEW_W = new Set(['lamps', 'paint', 'sound', 'town']);
  const QUIET_W = new Set(['snowroom', 'lighthouse', 'garden', 'sleepcity']);
  const QUIET = { birds: [], birdNext: R(20, 40), ship: null, shipNext: R(40, 80), plants: [], flies: [], line: null };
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
    const g = snowGeom(), hh = H();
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

  // ---------------- S-03 灯台：流した灯が星座に／灯台守の部屋 ----------------
  // --- lighthouse: 岬の寸法と部屋の寸法は SC_LIGHT の lhX / landTop / room と同じ式 ---
  const LH = { stars: [], ans: 0, ansT: -99, room: false, roomT: -99, leaveT: -99, lampOff: false, lamp: 1, logI: -1, logT: -99, line: null, motes: [] };

  function enterRoom() { LH.room = true; LH.roomT = T; B.classList.add('in-room'); const b = $('roomBack'); if (b) { b.hidden = false; setTimeout(() => b.focus(), 300); } const sr = $('lineSr'); if (sr) sr.textContent = EN ? 'You are inside the lighthouse keeper’s room. A lamp sways slowly, a cup steams on the desk, and the night sea shows through the arched window.' : '灯台守の部屋に入りました。ランプがゆっくり揺れ、机の上でカップが湯気を立てています。アーチの窓の向こうに、夜の海が見えます。'; }
  function leaveRoom() { if (LH.room) LH.leaveT = T; LH.room = false; B.classList.remove('in-room'); if (LH.line) { LH.line.el.remove(); LH.line = null; } const b = $('roomBack'); if (b) b.hidden = true; }
  if ($('roomBack')) $('roomBack').addEventListener('click', leaveRoom);
  if ($('roomBtn')) $('roomBtn').addEventListener('click', enterRoom);

  // ---------------- S-05 眠る街：おやすみの灯消し／屋根の猫 ----------------
  const SL = { off: [], all: 0, allT: -1, last: null, cat: { x: -0.2, dir: 1, sleep: -1, next: 0 } };

  // --- sleep ここまで ---
  function stepQuiet(dt) {

     // --- lighthouse
     // --- garden
     // --- sleep
    setQ(); // --- quiet: uQ を送る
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
    { drawOutside(); }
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
      drawRoom(fxx);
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
    else {
      WN.mood += (WN.moodT - WN.mood) * Math.min(1, dt * 0.12);
      WN.slide = Math.min(1, WN.slide + dt / 2.4);
      if (T > WN.next) { if (WN.out || R3W.fog) WN.next = T + 4; else nextView(); } // 人が通っている間・ガラスに字がある間は待つ
      r3StepWin(dt); // 最初の人は早めに、その後もときどき通る
      r4wHold(dt); // ガラスの字と、手前を横切る人が重ならないように
      r4wStep(); // 白くなったあとの言葉と「にげる」
      updateClock();
    }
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
    } else updateClock();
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
    nextView();
  }
  const addBtn = $('add');
  if (addBtn) addBtn.addEventListener('click', () => {
    const a = Math.min(asp(), 1.7);
    nextView();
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
    else { WN.cur = -1; WN.prev = -1; WN.slide = 1; WN.views = 0; WN.moodT = WN.mood = 0; WN.next = 24; WN.out = null; WN.room = null; WN.boyAge = 0; WN.recent = []; updatePlace(); r4wReset(); }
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
    updateClock();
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
    const extra = ((L('「録画中」の表示は演出で、カメラは使っていません。', 'The “recording” sign is part of the work; no camera is used.')));
    showNotice(NOTICE_TXT() + (extra ? ' ' + extra : ''), 11000);
  }
  { updatePlace(); updateClock(); }
  requestAnimationFrame(frame);
})();
