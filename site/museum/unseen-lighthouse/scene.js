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
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uR; uniform float uT, uB, uM, uX, uY; uniform vec4 uP[24]; uniform int uN;
uniform sampler2D uTexO; uniform float uTexOn;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// ゆらぎ（ノイズ）は、はじめに一度だけ作った絵（uNz）から読む。
// 一画素ごとに何十回も計算していたのをやめ、絵を描くプログラムを小さく軽くした（重さ・固まり・紫の画面の原因）
uniform sampler2D uNz;
float vn(vec2 p){return texture2D(uNz,p*.015625).r;}
float vnP(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float fbm3(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<3;i++){s+=a*vnP(p);p=m*p;a*=.5;}return s+.0625;} // 海の波の面だけは、なめらかさが要るので計算で（3段だけ）
float fbm(vec2 p){vec4 q=texture2D(uNz,p*.015625+vec2(.31,.67));return q.g+q.b*.00392157;} // G と B で 16 段階より細かく（海の面の向きがなめらかになるように）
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

  // ---------- No. 03 時間のない森 ----------
  // uX：花で埋まるほど、画面が気持ちの悪い色になる（0〜1）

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
float r4f_tw(float h,float t){ float w=.7+1.1*fract(h*17.31); return .66+.26*sin(t*w+h*61.)+.08*sin(t*w*.53+h*23.); } // またたきを少し深く（周期は3.5〜9秒のまま）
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
  c+=r4f_layer(p+2.93,10.,.78,2.3,t*.8,0.,px)*(1.1+.3*viv)*(.75+.25*moonW); // 少し大きめの、やわらかくにじむ星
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
  if(sf>.001) c=mix(c,mc,disk*(1.-cl*.7)); // 月そのものは、海に映す分だけここで描く（空の月は、粒の層 grain.js が描く）
  float edge=smoothstep(.44,.56,cd)*(1.-smoothstep(.58,.77,cd));
  vec3 cc=mix(vec3(.06,.07,.11),vec3(.19,.21,.29),smoothstep(.5,.9,cd));
  cc+=vec3(.75,.78,.9)*edge*(.12+.9*exp(-mr*4.));
  c=mix(c,cc,cl*.82);
  return c;
}
vec2 lhH(vec2 q,float t){
  float e=.02;
  float a=fbm3(q*vec2(1.,2.2)+vec2(t*.05,t*.12));
  float b=fbm3((q+vec2(e,0.))*vec2(1.,2.2)+vec2(t*.05,t*.12));
  float d=fbm3((q+vec2(0.,e))*vec2(1.,2.2)+vec2(t*.05,t*.12));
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
  // 遠くの船（岬より奥）：両頭の小さな客船。月の当たる上の縁、あたたかい丸窓と甲板室の窓の列、
  // 前後の帆柱の灯、水平線の霞にとける色、海に落ちてゆらめく窓の映り
  if(uY>-8.&&abs(p.x-uY)<.09&&p.y<HZ+.05){ vec2 sd=p-vec2(uY,HZ+.0028); float pxs=1./uR.y;
    float ax=abs(sd.x);
    float sheer=.0036+.0024*smoothstep(.016,.034,ax);
    float hl=.031+(sd.y+.0022)*.9;
    float hullD=max(max(ax-hl,-.0022-sd.y),sd.y-sheer);
    float hull=smoothstep(pxs,-pxs,hullD);
    float hsD=max(max(ax-.0145,sheer-.0005-sd.y),sd.y-sheer-.0042);
    float hs=smoothstep(pxs,-pxs,hsD);
    float brD=max(max(ax-.0065,-sd.y),sd.y-sheer-.0074);
    float br=smoothstep(pxs,-pxs,brD);
    float fx=sd.x+.0006-(sd.y-sheer)*.14;
    float fuD=max(max(abs(fx)-.0021,-sd.y),sd.y-sheer-.0112);
    float fu=smoothstep(pxs,-pxs,fuD);
    float mastD=max(abs(ax-.021)-.0004,max(-sd.y,sd.y-sheer-.013));
    float ms=smoothstep(pxs*.9,-pxs*.3,mastD);
    float sil=max(max(hull,hs),max(max(br,fu),ms));
    if(sil>0.){
      vec3 sc=vec3(.028,.032,.048)+vec3(.02,.024,.04)*smoothstep(-.0022,sheer,sd.y);
      sc=mix(sc,vec3(.15,.045,.035),hull*smoothstep(-.0004,-.0018,sd.y)*.75);
      sc=mix(sc,vec3(.1,.1,.105),max(hs,br)*.55);
      sc=mix(sc,vec3(.13,.05,.03),fu*step(sheer+.009,sd.y));
      sc*=.75+.45*smoothstep(.02,-.03,sd.x);
      float rim=smoothstep(pxs*2.2,0.,abs(sd.y-sheer))*hull+smoothstep(pxs*2.,0.,abs(sd.y-sheer-.0042))*hs*(1.-br)+smoothstep(pxs*2.,0.,abs(sd.y-sheer-.0074))*br;
      sc+=vec3(.32,.37,.52)*rim*.55;
      float pw=hull*smoothstep(.24,.08,abs(fract(sd.x*250.)-.5))*smoothstep(.0007,.0002,abs(sd.y-.0014))*step(ax,.026);
      float ww=hs*(1.-br)*smoothstep(.3,.12,abs(fract(sd.x*190.+.5)-.5))*smoothstep(.0011,.0004,abs(sd.y-sheer-.0021))*step(.0075,ax);
      float bw=br*smoothstep(.0009,.0003,abs(sd.y-sheer-.006))*step(ax,.0055);
      float wh=h1(vec2(floor(sd.x*250.),3.)); float wn=step(.28,wh)*(.45+.55*wh);
      sc=mix(sc,vec3(1.,.72,.4)*(.75+.4*uM)*wn,clamp((pw+ww)*.85+bw*.8,0.,1.));
      sc=mix(sc,c,.16);
      c=mix(c,sc,sil);
    }
    vec2 mh=sd-vec2(.021,sheer+.0132), mh2=sd-vec2(-.021,sheer+.0132);
    c+=vec3(1.,.9,.74)*(.0000022+.00001*uM)/(dot(mh,mh)+.0000025);
    c+=vec3(1.,.86,.66)*.0000012/(dot(mh2,mh2)+.0000025);
    c+=vec3(1.,.72,.42)*(.055+.08*uM)*exp(-qq(sd.x/.024))*exp(-qq((sd.y-.0035)/.0045));
    c+=vec3(1.,.8,.55)*uM*.12*exp(-qq((p.x-uY)*30.))*exp(-max(HZ-p.y,0.)*12.)*step(p.y,HZ);
    if(p.y<HZ){ float ry=HZ-p.y; float xw=sd.x+(gl-.9)*.005+.0012*sin(ry*620.-t*1.1);
      float rb=exp(-qq(qq(xw/.022)))*exp(-ry*36.)*(.3+.7*smoothstep(.55,1.,gl));
      float rm=(exp(-qq((xw-.021)/.0016))+.6*exp(-qq((xw+.021)/.0016)))*exp(-ry*20.)*smoothstep(.5,1.,gl);
      c+=vec3(1.,.7,.4)*(rb*.13+rm*.16)*(1.+uM); }
  }
  // ---- 岬 ----
  float top=landTop(p.x,Lx)-.008;
  float wl=-.19+.004*sin(p.x*40.+t*.5)+.008*(vn(vec2(p.x*22.,1.))-.5)+.004*(vn(vec2(p.x*75.,2.))-.5);
  float dx=p.x-Lx;
  if(p.y<top&&p.y>wl-.01&&dx>-.42){
    // 岩肌・草・家・灯台は、粒の層（grain.js）が重ねて描く。ここは下敷きの夜の色だけ
    vec3 rc=mix(vec3(.05,.055,.1),vec3(.02,.02,.045),smoothstep(0.,.09,top-p.y));
    // 波打ち際：ゆっくり寄せる白い泡
    float fo=smoothstep(.016,.0,p.y-wl)*(.4+.6*smoothstep(.35,.75,fbm(vec2(p.x*50.-t*.25,p.y*90.+t*.3))));
    rc=mix(rc,vec3(.3,.33,.38),fo*.55);
    c=mix(c,rc,smoothstep(.0,.002,top-p.y));
  }
  // 海に映る岬の影と、家と灯台の窓のあかりの縦のゆらめき
  if(p.y<wl&&p.y>wl-.12&&dx>-.42){
    float ry=wl-p.y; float wav=(gl-.9)*.006+.002*sin(ry*260.+t*.7+p.x*30.);
    float my=wl+ry*1.15+wav;
    float rt=landTop(p.x+wav*.5,Lx);
    float inR=smoothstep(.004,-.004,my-rt)*exp(-ry*9.);
    c=mix(c,c*.35+vec3(.006,.008,.014),inR*.75);
    float hx1=Lx-.116, hx2=Lx-.086, tx=Lx-.003;
    float xs=p.x+wav*.6;
    float strk=exp(-qq((xs-hx1)/.0035))+exp(-qq((xs-hx2)/.0035))+.6*exp(-qq((xs-tx)/.003));
    c+=vec3(1.,.66,.34)*strk*exp(-ry*14.)*(.25+.75*smoothstep(.5,1.,gl))*.22*uQ.y;
  }
  // 岬の下の泡と、海面の暗い映り
  if(p.y<wl&&p.y>wl-.04&&dx>-.38){ float fo=exp(-(wl-p.y)*90.)*(.35+.65*smoothstep(.4,.8,fbm(vec2(p.x*36.+t*.2,t*.15+p.y*40.)))); c=mix(c,vec3(.32,.35,.4),fo*.45); c*=1.-.45*exp(-(wl-p.y)*30.)*0.; }
  float GY=.168;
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
const float FF=.9;
float th0(float asp){ return asp<1.?0.:.2; }
// 部屋の中（壁・机・階段・ランプなど）は、粒の層（grain.js）が描く。ここは、窓の外の夜の海だけ
vec3 room(vec2 p,float t,float asp){
  float T0=th0(asp); float viv=1.-uQ.y; float cx=FF*tan(T0);
  if(abs(p.x-cx)>.26||p.y<-.12||p.y>.36) return vec3(.012,.01,.026);
  vec2 w=vec2(p.x-cx,p.y-.02);
  vec2 mp=vec2(.055,.195);
  vec3 ov; float gl2;
  if(w.y>HZ) ov=sky(w,t,0.,mp,viv); else ov=sea(w,t,mp,viv,gl2);
  // 上から回ってくる光の帯
  float ang=t*.42;
  for(int k=0;k<2;k++){
    float a=ang+float(k)*3.14159-1.5708-T0; a=atan(sin(a),cos(a));
    float xb=tan(clamp(a,-1.3,1.3))*.45;
    float vis=smoothstep(1.25,.7,abs(a));
    float wy=.45-w.y; float bx=(w.x-xb*(.4+wy))/(.03+wy*.22);
    ov+=vec3(1.,.93,.76)*exp(-bx*bx)*vis*smoothstep(-.02,.3,w.y)*.22*(.6+.4*fbm(vec2(w.x*8.,w.y*4.-t*.05)));
    ov+=vec3(.9,.85,.7)*exp(-qq((w.x-xb*1.2)*8.))*exp(-qq((w.y-HZ+.01)*60.))*vis*.25;
  }
  return ov;
}
vec3 scene(vec2 p){
  float t=uT, asp=uR.x/uR.y;
  float rk=uQ.x;
  vec3 c=vec3(0.);
  if(rk<.999){ c=outside(p,t,asp);
    // 灯室のまわりの、霧ににじむ暖かい光暈と、淡い光の輪。光の帯がこちらを向くとゆっくりふくらむ
    vec2 LC=vec2(lhX(asp),.1925); float r=length((p-LC)*vec2(1.,1.12));
    float a0=t*.42+1.5708; float gF=exp(-qq(atan(sin(a0),cos(a0)))*1.4)+exp(-qq(atan(sin(a0+3.14159),cos(a0+3.14159)))*1.4);
    vec3 hl=vec3(1.,.8,.55)*(.07*exp(-r*22.)+.03*exp(-r*7.))*(.65+.55*gF)+vec3(.55,.65,1.)*.012*exp(-r*3.);
    hl+=vec3(1.,.84,.64)*.022*exp(-qq((r-.06)*55.))*(.35+.65*gF)*smoothstep(-.06,.02,p.y);
    c+=hl;
  }
  if(rk>.001){ vec3 r=room(p,t,asp); c=mix(c,r,rk); }
  return c;
}
`;
  // ---------- S-04 名前のない庭 ----------  土と苔だけの背景（植物と蝶は 2D）
  // ---------- S-05 世界が眠っている間に ----------  uX：夜明け（0〜1）。uP：見ている窓の小さな光の輪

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
  // 別のファイルに移った展示（星座・森・雪の部屋・庭・眠る街・呼吸する絵画）の描画のプログラムを外した。ここで描くのは6つの展示だけ
  const SCENES = { lamps: SC_LAMPS, sound: SC_SOUND, town: SC_TOWN, sea: SC_SEA, window: SC_WINDOW, lighthouse: SC_LIGHT };
  const FS = COMMON + (SCENES[WORK] || SC_SEA) + MAIN;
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
  gl.useProgram(pg);
  // WebGL が途中で失われたときは、紫の下地のままにせず、軽い 2D の絵（fallback.js）に切りかえる
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; B.classList.add('no-gl'); });
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aLoc = gl.getAttribLocation(pg, 'a');
  gl.enableVertexAttribArray(aLoc);
  gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['uR', 'uT', 'uB', 'uM', 'uX', 'uY', 'uP', 'uN', 'uTexO', 'uTexOn', 'uPost'].forEach((n) => (U[n] = gl.getUniformLocation(pg, n)));
  const PBUF = new Float32Array(24 * 4);
  // ゆらぎの絵（512×512、つなぎ目なく繰り返す）。R：ひとつの細かさのゆらぎ、G：4つの細かさを重ねたゆらぎ
  (function makeNoise() {
    const N = 512, data = new Uint8Array(N * N * 4);
    const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const oct = [];
    for (let k = 0; k < 4; k++) {
      const C = 64 << k, lat = new Float32Array(C * C);
      for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) lat[j * C + i] = hash(i, j, k + 1);
      oct.push({ C, lat });
    }
    const val = (o, x, y) => { // x, y：0〜1
      const C = o.C, fx = x * C, fy = y * C, i0 = Math.floor(fx), j0 = Math.floor(fy);
      let u = fx - i0, v = fy - j0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const i1 = (i0 + 1) % C, j1 = (j0 + 1) % C, a = o.lat[j0 * C + i0], b = o.lat[j0 * C + i1], c = o.lat[j1 * C + i0], d = o.lat[j1 * C + i1];
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = (x + 0.5) / N, Y = (y + 0.5) / N, o = (y * N + x) * 4;
      const v0 = val(oct[0], X, Y);
      const f = 0.5 * v0 + 0.25 * val(oct[1], X, Y) + 0.125 * val(oct[2], X, Y) + 0.0625 * val(oct[3], X, Y) + 0.015625;
      const fq = Math.min(65279, Math.round(Math.min(1, f) * 65280)); data[o] = Math.round(v0 * 255); data[o + 1] = fq >> 8; data[o + 2] = fq & 255; data[o + 3] = 255;
    }
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.uniform1i(gl.getUniformLocation(pg, 'uNz'), 6);
    gl.activeTexture(gl.TEXTURE0);
  })();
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
  const HEAVY = true;
  // （灯台）：絵のプログラムを軽くしたので 0.7 から始め、粗くしても 0.4 より下げない（ぼやけて何の絵かわからなくならないように）
  let scale = (0.7), quality = 'auto', slow = 0, fast = 0, lost = false;
  const MINS = (0.4);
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
  }
  // --- lamps/paint/sound: 新しい仕掛けの状態---
  // lastIn：最後に触れた／動かした時刻。「目をはなしている間だけ動くもの」に使う
  const R3 = { lastIn: -99, lan: null, lanNext: 14, prints: [], fig: 0, figPh: 0, hands: 0, handsOn: false, slide: 0, sh: null, shNext: 5, q: [0, 0, 0, 0] };
  let R3_UQ;
  cv.addEventListener('pointermove', () => { if (R3_W.has(WORK) && WORK !== 'forest') R3.lastIn = T; });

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

  function r3Step(dt) {

  }
  function r3Draw(ctx) {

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
  function stepNew(dt) {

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
    LH.lampOff = false; LH.lamp = 1; LH.logI = -1; LH.logT = -99; LH.leaveT = -99; LH.home = false; LH.hk = 0; LH.hOff = false; LH.hlamp = 1; LH.hleaveT = -99; LH.foodI = -1; if (window.LhNight) { window.LhNight.clear(); window.LhHome && window.LhHome.clear(); } if (LH.line) { LH.line.el.remove(); LH.line = null; }
    GD.puffs = []; GD.drops = []; GD.wet = 0; GD.bow = 0; GD.showerT = -1; GD.showerNext = R(70, 110); GD.dusk = 0; GD.duskOn = false;
    SL.shoot = []; SL.shootN = 0; SL.lanterns = [];
  }
  function quietTap(x, y, px, py) {

    return lhTap(x, y, px, py);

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
  const LH = { stars: [], ans: 0, ansT: -99, room: false, roomT: -99, leaveT: -99, lampOff: false, lamp: 1, logI: -1, logT: -99, line: null };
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
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  function lhX() { return Math.min(0.48, asp() * 0.5 - 0.2); }
  function landTopJS(x) { const dx = x - lhX(); return -0.095 - 1.1 * Math.pow(Math.max(-dx - 0.1, 0), 1.4) + 0.02 * sstep(0.05, 0.3, dx); }
  function lhTower() { const x = lhX(); return { x, top: 0.24, bot: landTopJS(x) }; }
  function hitTower(x, y) { const L = lhTower(); return Math.abs(x - L.x) < 0.055 && y > L.bot - 0.02 && y < L.top + 0.03; }
  let byBtn = false;
  const HOME_LINES = EN ? ['It has only just come off the heat. There is no hurry.', 'The bread is sliced a little thick.', 'A note on the table: “Sit wherever you like.”', 'There is plenty more in the pot.', 'The milk is just warm enough.', 'You can leave some. No one will mind.', 'The pie can wait until later.'] : ['ちょうど、火からおろしたところです。急がなくて大丈夫。', 'パンは、少し厚めに切ってあります。', '机に、書き置きがひとつ。「お好きな席へ、どうぞ」', 'おかわりも、たっぷりあります。', '牛乳は、飲みごろの温かさです。', '残しても、だれも気にしません。', 'りんごのパイは、あとの楽しみに。'];
  function hitHouse(x, y) { const dx = x - lhX(); return dx > -0.168 && dx < -0.055 && y > -0.125 && y < -0.015; }
  function onLand(x, y) { const dx = x - lhX(); return dx > -0.42 && y < landTopJS(x) + 0.01 && y > -0.21; }
  function lhRoomGeo() {
    const a = asp(), RR = 1.2, FF = 0.9, T0 = a < 1 ? 0 : 0.2;
    const sw = 0.07 * Math.sin(T * 0.5) + 0.025 * Math.sin(T * 1.13 + 1), hx = a < 1 ? -0.13 : -0.05, hz = a < 1 ? 0.85 : 0.62;
    const Lp = [hx + Math.sin(sw) * 0.36, 0.55 - Math.cos(sw) * 0.36, hz + 0.02 * Math.sin(T * 0.37)];
    const tb = T0 - 0.13, rb = RR - 0.17, tm = T0 + 0.15, rm = RR - 0.2, cm = Math.cos(tm);
    return {
      T0, sw, s: FF / Lp[2], lamp: [FF * Lp[0] / Lp[2], FF * Lp[1] / Lp[2]],
      book: [FF * Math.tan(tb), FF * -0.17 / (rb * Math.cos(tb))],
      mug: [FF * Math.tan(tm), FF * -0.1 / (rm * cm)], mw: FF * 0.032 / rm,
      win: [FF * Math.tan(T0), 0.06],
    };
  }
  function lampArrived(q) {
    LH.stars.push({ x: q.x, y: R(0.14, 0.42), t0: T, tw: R(0, TAU) }); if (LH.stars.length > 24) LH.stars.shift();
    if (QUIET.ship && T - LH.ansT > 20) LH.ansT = T; // 遠くの船が、一度だけ光で応える（ゆっくり明るくなって、ゆっくり戻る）
  }
  function drawLhSky(ctx) {
    if (LH.room || LH.home) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < LH.stars.length; i++) {
      const s = LH.stars[i], a = ease((T - s.t0) / 6), [px, py] = toPx(s.x, s.y);
      if (i > 0) { const p0 = LH.stars[i - 1]; const [qx, qy] = toPx(p0.x, p0.y); if (Math.hypot(px - qx, py - qy) < H() * 0.35) { ctx.strokeStyle = `rgba(255,224,170,${0.18 * a})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(px, py); ctx.stroke(); } }
      const r = 7 * fScale() + 2, tw = 0.75 + 0.25 * Math.sin(T * 0.9 + s.tw);
      const g = ctx.createRadialGradient(px, py, 0, px, py, r * 3); g.addColorStop(0, `rgba(255,236,200,${0.9 * a * tw})`); g.addColorStop(0.2, `rgba(255,200,140,${0.35 * a * tw})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r * 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawKeeperRoom() { /* 部屋・ほこり・湯気は、粒の層（grain.js）が描く */ }
  function lhSay(text, x, y) {
    const sr = $('lineSr'); if (sr) sr.textContent = text;
    const box = $('lines'); if (!box) return;
    if (LH.line) LH.line.el.remove();
    const el = D.createElement('p'); el.className = 'life-line'; el.textContent = text;
    const [px, py] = toPx(x, y); el.style.left = `${clamp(px, 150, W() - 150)}px`; el.style.top = `${clamp(py, 90, H() - 200)}px`;
    box.appendChild(el); { const hw = el.offsetWidth / 2 + 12; el.style.left = `${clamp(px, hw, Math.max(hw, W() - hw))}px`; } // 札が画面からはみ出さないように
    requestAnimationFrame(() => el.classList.add('on')); LH.line = { el, t0: T };
  }
  function homeTap(x, y) {
    const HM = window.LhHome, k = HM ? HM.hit(x, y, asp()) : ''; if (!k) return true; const sr = $('lineSr'), p = HM.at(k, asp());
    if (k === 'lamp') { LH.hOff = !LH.hOff; if (sr) sr.textContent = LH.hOff ? L('つり灯を、そっと落としました。ストーブの火と、窓の夜の光だけになります。', 'You turned the hanging lamp down. Only the stove and the night light from the window remain.') : L('つり灯をともしました。部屋がまた、あたたかく明るくなります。', 'You turned the hanging lamp up. The room is warm and bright again.'); }
    else if (k === 'stove') { HM.flare(T); lhSay(L('ストーブの火が、ふわりと大きくなりました。', 'The fire in the stove swells gently.'), p[0], p[1]); }
    else if (k === 'window') lhSay(L('窓の外は、しずかな夜の海。ここは、あたたかい。', 'Outside, a quiet night sea. In here, it is warm.'), p[0], p[1]);
    else { HM.steam(T); LH.foodI = (LH.foodI + 1) % HOME_LINES.length; lhSay(HOME_LINES[LH.foodI], p[0], p[1]); }
    return true;
  }
  function lhTap(x, y, px, py) {
    if (LH.home) return homeTap(x, y);
    if (LH.room) {
      const g = lhRoomGeo();
      if (Math.hypot(x - g.lamp[0], y - g.lamp[1]) < 0.07 * g.s + 0.02) {
        LH.lampOff = !LH.lampOff;
        const sr = $('lineSr'); if (sr) sr.textContent = LH.lampOff ? L('ランプの芯を、そっと下げました。部屋が月あかりの色になり、窓の外の星がよく見えます。', 'You turned the lamp wick down. The room takes on the color of moonlight, and the stars outside grow clear.') : L('ランプの芯を上げました。部屋がまた、あたたかい色に戻ります。', 'You turned the lamp back up. The room grows warm again.');
        return true;
      }
      if (Math.abs(x - g.book[0]) < 0.14 && Math.abs(y - g.book[1]) < 0.07) {
        LH.logI = (LH.logI + 1) % LH_LOG.length; LH.logT = T;
        lhSay(LH_LOG[LH.logI], g.book[0], g.book[1] + 0.2);
        return true;
      }
      return true;
    }
    if (hitTower(x, y)) { enterRoom(); return true; }
    if (hitHouse(x, y)) { enterHome(); return true; }
    if (onLand(x, y)) return true;
    if (y > 0 && window.LhNight && !byBtn) { window.LhNight.meteor(x + asp() / 2 + 0.05, 0.5 - y - 0.03, T); return true; } // 空に触れると、流れ星
    pts.push({ x, y: Math.min(y, -0.06), t0: T, w: 0, fish: T + R(1.7, 2.6) }); if (pts.length > 24) pts.shift(); // 少しすると、灯火のそばで小さな魚がはねる
    return true;
  }
  function stepLh(dt) {
    LH.hk = LH.home ? ease((T - LH.homeT) / 1.6) : 1 - ease((T - LH.hleaveT) / 1.2); LH.hlamp += ((LH.hOff ? 0.06 : 1) - LH.hlamp) * Math.min(1, dt * 0.8);
    LH.lamp += ((LH.lampOff ? 0.12 : 1) - LH.lamp) * Math.min(1, dt * 0.55);
    QV[0] = LH.room ? ease((T - LH.roomT) / 1.6) : 1 - ease((T - LH.leaveT) / 1.2);
    QV[1] = LH.lamp;
    QV[2] = ease((T - LH.logT) / 1.5) * (1 - ease((T - LH.logT - 7) / 3));
    QV[3] = 0;
    if (LH.line && T - LH.line.t0 > 9) { LH.line.el.classList.remove('on'); if (T - LH.line.t0 > 11.5) { LH.line.el.remove(); LH.line = null; } }
  }
  function enterRoom() { leaveHome(); LH.room = true; LH.roomT = T; B.classList.add('in-room'); const b = $('roomBack'); if (b) { b.hidden = false; setTimeout(() => b.focus(), 300); } const sr = $('lineSr'); if (sr) sr.textContent = EN ? 'You are inside the lighthouse keeper’s room. A lamp sways slowly, a cup steams on the desk, and the night sea shows through the arched window.' : '灯台守の部屋に入りました。ランプがゆっくり揺れ、机の上でカップが湯気を立てています。アーチの窓の向こうに、夜の海が見えます。'; }
  function leaveRoom() { if (LH.room) LH.leaveT = T; LH.room = false; B.classList.remove('in-room'); if (LH.line) { LH.line.el.remove(); LH.line = null; } const b = $('roomBack'); if (b) b.hidden = true; }
  function enterHome() { if (!window.LhHome) return; leaveRoom(); LH.home = true; LH.homeT = T; B.classList.add('in-room'); const b = $('roomBack'); if (b) { b.hidden = false; setTimeout(() => b.focus(), 300); } const sr = $('lineSr'); if (sr) sr.textContent = L('灯台の下の小さな家に入りました。だれもいませんが、つり灯がともり、食卓では、できたての煮こみが湯気を立てています。左のストーブで、火がゆっくり揺れています。', 'You are inside the little house below the lighthouse. No one is here, but the lamp is lit and a fresh stew steams on the table. A fire sways slowly in the stove.'); if (paused) { LH.homeT = T - 9; LH.hk = 1; render(); } }
  function leaveHome() { if (!LH.home) return; LH.home = false; LH.hleaveT = T; if (paused) LH.hk = 0; }
  if ($('roomBack')) $('roomBack').addEventListener('click', () => { leaveHome(); leaveRoom(); if (paused) render(); });
  if ($('homeBtn')) $('homeBtn').addEventListener('click', () => { if (!LH.home) enterHome(); });
  if ($('roomBtn')) $('roomBtn').addEventListener('click', enterRoom);

  // ---------------- S-05 眠る街：おやすみの灯消し／屋根の猫 ----------------
  const SL = { off: [], all: 0, allT: -1, last: null, cat: { x: -0.2, dir: 1, sleep: -1, next: 0 } };

  // --- sleep: 空に触れると流れ星。三つ流れると、町のあちこちから灯籠がのぼる ---
  const SL_SKY_LINES = EN ? ['A slow shooting star slid across the sky.', 'A star drifted down behind the hills.', 'Another star fell, quietly.'] : ['ゆっくりと、流れ星がひとつ。', '星がひとつ、山の向こうへ流れていきました。', 'またひとつ、静かに星が流れました。'];

  // --- sleep ここまで ---
  function stepQuiet(dt) {
    {
      for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; if (q.fish && T > q.fish) { q.fish = 0; if (window.LhNight) window.LhNight.leap(q.x, q.y, T); } q.y += dt * 0.004 * Math.max(-0.02 - q.y, 0.02) * 3; q.x += Math.sin(T * 0.4 + q.t0) * 0.0007 * dt; if (q.y > -0.025 || T - q.t0 > 90) { if (q.y > -0.025) lampArrived(q); pts.splice(i, 1); } }
      LH.ans = LH.ansT > 0 ? ease((T - LH.ansT) / 2.5) * (1 - ease((T - LH.ansT - 3) / 3)) : 0;
      if (!QUIET.ship && T > QUIET.shipNext) QUIET.ship = { t0: T, dir: Math.random() < 0.5 ? 1 : -1 };
      if (QUIET.ship) { const e = (T - QUIET.ship.t0) / 60, a = asp(); uY = QUIET.ship.dir * lerp(-a / 2 - 0.1, a / 2 + 0.1, e); if (e > 1) { QUIET.ship = null; QUIET.shipNext = T + R(50, 110); uY = -9; } } else uY = -9;
    }
    stepLh(dt); // --- lighthouse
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
    {
      drawLhSky(ctx); if (LH.room) drawKeeperRoom(ctx);
    }
  }

  // =====================================================================
  // 描く
  // =====================================================================
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, HEAVY ? 1.5 : 2);
    const base = quality === 'eco' ? Math.min(0.42, scale) : quality === 'high' ? 1 : scale;
    let w = Math.max(1, Math.round(W() * dpr * base)), h = Math.max(1, Math.round(H() * dpr * base));
    // （灯台）：大きな画面でも、一度に描く画素の数に上限をつける（重くて固まらないように）
    const cap = quality === 'high' ? 2.4e6 : quality === 'eco' ? 0.4e6 : 1.1e6;
    if (w * h > cap) { const k = Math.sqrt(cap / (w * h)); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k)); }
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
    gl.uniform1f(U.uM, (LH.ans));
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
    if ((window.LhGrain)) { // 月・岬・灯台・部屋の、粒の層
      const g = lhRoomGeo(), f = (k) => { const a = T * 0.42 + 1.5708 + k * Math.PI; return Math.exp(-(Math.atan2(Math.sin(a), Math.cos(a)) ** 2) * 1.4); };
      window.LhGrain.draw({ T, W: W(), H: H(), mug: g.mug, mw: g.mw, room: QV[0], home: LH.hk, hlamp: LH.hlamp, lamp: LH.lamp, log: QV[2], lampAt: g.lamp, scale: g.s, sw: g.sw, face: Math.min(1, f(0) + f(1)) });
    }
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
    if (lost) return; // 絵の部品（WebGL）が失われたら、軽い 2D の絵（fallback.js）に任せて止まる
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
        if (HEAVY && gap > 0.12 && gap < 3) { scale = Math.max(MINS, scale * 0.7); slow = fast = 0; }
        else if (gap > (E ? 0.052 : 0.03)) slow++; else if (gap < (E ? 0.036 : 0.018)) fast++;
        if (slow > (HEAVY ? 20 : 40)) { scale = Math.max(MINS, scale * 0.85); slow = fast = 0; }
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
    else { if (LH.room) return; if (hitTower(x, y)) { enterRoom(); return; } pts.push({ x, y: Math.min(y, -0.06), t0: T, w: 0 }); if (pts.length > 24) pts.shift(); }
  }
  const addBtn = $('add');
  if (addBtn) addBtn.addEventListener('click', () => {
    const a = Math.min(asp(), 1.7);
    if (NEW_W.has(WORK)) { const px = R(W() * 0.15, W() * 0.85), py = R(H() * ((0.3)), H() * 0.85), [x, y] = toP(px, py); actNew(x, y, px, py); }
    else if (QUIET_W.has(WORK)) { if (LH.room || LH.home) { leaveHome(); leaveRoom(); } const px = R(W() * 0.06, W() * 0.6), py = R(H() * 0.62, H() * 0.84), [x, y] = toP(px, py); byBtn = true; act(x, y, px, py, true); byBtn = false; }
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
    const extra = ((('')));
    showNotice(NOTICE_TXT() + (extra ? ' ' + extra : ''), 11000);
  }

  requestAnimationFrame(frame);
})();
