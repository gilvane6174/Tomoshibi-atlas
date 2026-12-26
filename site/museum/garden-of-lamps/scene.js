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
  // ---------- S-05 世界が眠っている間に ----------  uX：夜明け（0〜1）。uP：見ている窓の小さな光の輪

  // ---------- P-05 ともしびの庭 ---------- uP：灯の花（x, y, 咲いた時刻）。uX：灯が増えるほど、庭の影が濃く長くなる
  const SC_LAMPS = `
// 月のない夜の庭。灯の花が地面と生け垣を下から照らし、地面すれすれの霧が灯の色に染まる。
// 生け垣の真ん中に古いアーチの入口、そこから手前へ飛び石の小道。uQ：誰かが持つ提灯（x, y, 明るさ）。
// 「一番不気味で不快に」。
//   uS  = (奥の絵がカラフルにまぶしく照らされる量, 地獄の炎, 代（0〜3。電球の花の代がかわるほど色が病んでいく）, アーチが奥へ下がった量)
//   uS2 = (アーチのぼろぼろ具合, アーチが崩れて消える量, 生け垣・木立が焼けた量, 最後の暗さ)
//   uP[i] = (地面の x, 地面の y, 灯った時刻, 茎の高さ)
uniform vec4 uQ; uniform vec4 uS; uniform vec4 uS2;
float leaf(vec2 q){ vec2 g=q*vec2(26.,30.); vec2 i=floor(g),f=fract(g)-.5; float h=h1(i); vec2 o=(vec2(h1(i+3.),h1(i+7.))-.5)*.5; float d=length((f-o)*vec2(1.,1.6)); return smoothstep(.42,.12,d)*(.55+.45*h); }
// 代ごとの灯の色：琥珀 → 病んだ黄緑 → 打ち身の紫 → 酸のような青緑
vec3 palL(float g){
  vec3 a=vec3(1.,.66,.32), b=vec3(.74,.95,.22), c=vec3(.9,.22,.92), d=vec3(.2,1.,.78);
  return g<1.?mix(a,b,g):(g<2.?mix(b,c,g-1.):mix(c,d,clamp(g-2.,0.,1.)));
}
// 鉄の格子のアーチ（ローカル座標 q：足もとが原点、高さ 1）。ぼろぼろ具合 ru で穴があき、傾き、たわむ
float archM(vec2 q,float ru,float cl,out float inner){
  q.x+=ru*.1*q.y*q.y;                                   // 右へかしぐ
  q.y+=ru*.07*exp(-q.x*q.x*9.)*smoothstep(.4,.8,q.y);   // 天辺がたわむ
  q.y+=cl*cl*(.4+.8*h1(floor(q*7.)))*smoothstep(.1,1.,q.y+.3); // 崩れて、かけらが落ちる
  float xo=.36, xi=.27, top=.58;
  float dyo=max(q.y-top,0.);
  float ro=length(vec2(q.x,dyo));
  float outer=step(0.,q.y)*step(q.y<top?abs(q.x):ro,xo);
  float inn=step(0.,q.y)*step(q.y<top?abs(q.x):ro,xi);
  inner=inn;
  float band=outer*(1.-inn);
  // 二本の縁の線と、そのあいだの斜めの格子、内側のつる草の渦
  float u=q.y<top?q.y:top+atan(abs(q.x),dyo+1e-4)*.36;
  float r=q.y<top?abs(q.x):ro;
  float lat=smoothstep(.016,.0,abs(fract((u+r)*11.)-.5)/11.)+smoothstep(.016,.0,abs(fract((u-r)*11.)-.5)/11.);
  float rims=smoothstep(.012,.0,abs(r-xo+.006))+smoothstep(.012,.0,abs(r-xi-.006));
  float m=band*clamp(lat*.85+rims,0.,1.);
  // 天辺の飾り（とがった鉄の先）
  m=max(m,step(abs(q.x),.012*(1.-ru))*step(top+xo-.01,q.y)*step(q.y,top+xo+.09));
  // ぼろぼろ：さびて抜け落ちた所
  float hole=smoothstep(.76-ru*.16,.82-ru*.16,fbm(q*vec2(9.,6.)+3.7));
  m*=1.-hole*smoothstep(0.,.2,ru);
  m*=1.-step(.5,ru)*step(.12,q.x)*step(.45,q.y)*smoothstep(.6,1.,ru)*1.; // 右の柱の上がもげる
  m*=1.-cl*smoothstep(.2,.9,fbm(q*14.+cl*3.));
  return m;
}
vec3 scene(vec2 p){
  float t=uT, asp=uR.x/uR.y;
  float fl=uS.x, fi=uS.y, gen=uS.z, sink=uS.w;
  float ru=uS2.x, cl=uS2.y, bu=uS2.z, dk=uS2.w;
  float gk=clamp(gen/3.,0.,1.);
  // 代が進むほど、景色そのものがゆっくり波打つ（気持ちの悪いゆがみ）
  p+=gk*vec2(.006*sin(p.y*17.+t*.9),.004*sin(p.x*13.-t*.7));
  float hz=.06+.025*fbm(vec2(p.x*2.,1.));
  vec3 c=mix(vec3(.022,.03,.06),vec3(.003,.005,.013),smoothstep(.02,.55,p.y));
  vec3 skyT=gen<1.?vec3(.035,.04,.0)*gen:(gen<2.?mix(vec3(.035,.04,0.),vec3(.06,.0,.055),gen-1.):mix(vec3(.06,0.,.055),vec3(.0,.06,.05),clamp(gen-2.,0.,1.)));
  c+=skyT*(.6+.4*fbm(p*3.+t*.02*(1.+gen)));
  vec2 bp=p+gk*.04*vec2(sin(p.y*6.+t*.35),sin(p.x*5.-t*.28));
  float band=exp(-pow((bp.y-.3+bp.x*.22)*4.2,2.));
  c+=vec3(.09,.08,.13)*band*fbm(bp*vec2(3.,6.)+2.)*1.1+vec3(.05,.04,.07)*band*pow(fbm(bp*9.),3.);
  c+=palL(gen)*gk*.06*band*fbm(bp*4.+t*.05);
  c+=vec3(.85,.9,1.)*(starL(p,40.,.86,t)*.55+starL(p+5.,90.,.78,t*1.2)*.35*(.4+band))*smoothstep(.06,.3,p.y)*(1.-.6*bu);
  // 奥の絵がカラフルに、まぶしく照らされる（色はゆっくり流れる。明るさは数秒かけて上がる）
  if(fl>.001){
    vec3 rb=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+p.x*.55+p.y*.8+t*.04));
    vec3 rb2=.5+.5*cos(6.2832*(vec3(.15,.5,.8)+fbm(p*2.5+t*.03)*1.3));
    float up=smoothstep(-.05,.25,p.y-hz);
    c+=(rb*.75+rb2*.6)*fl*(.25+1.1*exp(-max(p.y-hz,0.)*3.))*(.45+.55*up)*1.25;
  }
  // 遠くの木々（焼けると低く、黒く、細い枯れ枝だけになる）
  float tr=hz+(.09+.06*fbm(vec2(p.x*4.,3.))+.05*pow(fbm(vec2(p.x*11.,7.)),2.))*(1.-.75*bu);
  tr+=bu*.07*pow(max(0.,1.-abs(fract(p.x*9.+.3*fbm(vec2(p.x*3.,1.)))-.5)*16.),3.)*step(.5,h1(vec2(floor(p.x*9.),2.)));
  vec3 treeC=mix(vec3(.006,.009,.014),vec3(.004,.002,.002),bu);
  if(fl>.001) treeC+=vec3(.02,.01,.03)*fl;
  c=mix(c,treeC,smoothstep(.004,-.004,p.y-tr));
  // 遠くの古い温室の骨組み（右奥）。焼けると、骨だけが傾いて残る
  { vec2 g=p-vec2(.55,hz+.05); g.x+=bu*g.y*.6; float hw=.16, roof=(.07+.05*(1.-abs(g.x)/hw))*(1.-.45*bu*smoothstep(-.1,.16,g.x));
    float inG=step(abs(g.x),hw)*step(0.,g.y)*step(g.y,roof);
    float bars=smoothstep(.0025,.0,abs(fract(g.x*38.)-.5)/38.)*(1.-bu*step(.5,h1(vec2(floor(g.x*38.),5.))))+smoothstep(.002,.0,abs(g.y-.035))+smoothstep(.003,.0,abs(g.y-roof+.003));
    c=mix(c,vec3(.008,.011,.016),inG*.85*(1.-.6*bu)); c+=vec3(.05,.06,.08)*bars*inG*.5+palL(gen)*bars*inG*fl*.4; }
  // ランプの光（地面の座標で）
  vec3 LC=palL(gen);
  vec3 L=vec3(0.); float Lh=0.;
  for(int i=0;i<24;i++){ if(i>=uN) break; vec4 s=uP[i]; float a=smoothstep(0.,3.,t-s.z);
    float fk=.9+.06*sin(t*1.7+s.w*90.)+.04*sin(t*3.1+s.w*30.);
    vec2 b=s.xy+vec2(0.,s.w);
    vec2 d=(p-b); float r2=dot(d,d);
    L+=LC*a*fk*(.0004/(r2+.0004))*.5;
    float gz=.25/max(hz-s.y,.01), pz=.25/max(hz-p.y,.002);
    vec2 gd=vec2(p.x*pz-s.x*gz,pz-gz);
    float pool=a*fk*.02/(dot(gd,gd)+.02)*exp(-dot(gd,gd)*1.5);
    Lh+=pool; L+=LC*vec3(1.,.9,.85)*pool*.16*step(p.y,hz);
    L+=LC*vec3(.9,.75,.65)*a*fk*exp(-length((p-b)*vec2(.7,1.6))*3.2)*.12; }
  // 誰かが持つ提灯の光（足もとに落ちる光の輪と、まわりの淡い光）
  if(uQ.z>.001){ vec2 b=uQ.xy+vec2(0.,(.072-uQ.y)*.45); float r2=dot(p-b,p-b);
    L+=vec3(1.,.55,.25)*uQ.z*(.0003/(r2+.0003))*.5;
    float gz=.25/max(hz-uQ.y,.01), pz=.25/max(hz-p.y,.002); vec2 gd=vec2(p.x*pz-uQ.x*gz,pz-gz);
    float pool=uQ.z*.03/(dot(gd,gd)+.03)*exp(-dot(gd,gd)*1.2); Lh+=pool; L+=vec3(1.,.5,.22)*pool*.2*step(p.y,hz); }
  // 生け垣（焼けると、低く黒い切り株の列と、くすぶる燠になる）
  float top=hz+(.065+.035*fbm(vec2(p.x*6.,4.))+.012*leaf(vec2(p.x,0.)))*(1.-.7*bu)+bu*.03*pow(h1(vec2(floor(p.x*60.),1.)),3.);
  if(p.y<top&&p.y>hz-.01){
    float lf=leaf(p)+.6*leaf(p*1.9+3.)+.4*fbm(p*40.);
    vec3 hc=mix(vec3(.004,.01,.007),vec3(.03,.06,.035),lf*.6);
    hc+=L*vec3(.5,.55,.35)*(.25+.6*lf);
    float rim=smoothstep(top-.012,top,p.y); hc+=vec3(.04,.05,.07)*rim*.4;
    vec3 ch=vec3(.012,.009,.008)*(.6+.8*fbm(p*50.))+L*.08;
    ch+=vec3(.55,.12,.02)*pow(fbm(p*vec2(60.,90.)+t*.05),6.)*3.*bu*(1.-gk*.5);
    hc=mix(hc,ch,bu);
    if(fl>.001) hc+=LC*fl*.05*(.5+lf);
    c=mix(c,hc,smoothstep(top,top-.006,p.y));
  }
  // 芝生と、アーチへのびる飛び石の小道（焼けたあとは黒い土と、ひびの間の燠。代が進むと、地面に病んだ色の筋が這う）
  if(p.y<hz){
    float z=.25/max(hz-p.y,.002);
    vec2 g=vec2(p.x*z,z);
    float gr=fbm(g*vec2(5.,5.))*.55+.45*vn(g*vec2(70.,70.))*smoothstep(4.,.8,z);
    vec3 gc=mix(vec3(.004,.009,.006),vec3(.018,.035,.02),gr);
    gc=mix(gc,vec3(.01,.008,.007)*(.6+gr),bu*.85);
    gc+=L*(.25+1.1*gr*gr);
    gc+=LC*vec3(.6,.55,.45)*pow(gr,4.)*Lh*.6;
    float vein=smoothstep(.06,.0,abs(fbm(g*vec2(1.6,2.2)+vec2(0.,t*.04))-.5))*smoothstep(.3,1.,gk)*smoothstep(6.,1.,z);
    gc+=LC*vein*(.05+.04*sin(t*.6+g.y*2.));
    float crack=smoothstep(.012,.0,abs(vn(g*vec2(5.,6.))-.5))*bu*smoothstep(4.,1.,z)*smoothstep(.45,.7,fbm(g*2.+9.));
    gc+=vec3(.22,.05,.01)*crack*(.3+.7*fbm(g*4.+t*.08))*(1.-dk)*(1.-gk*.6);
    float px=g.x-.12*sin(z*.9)-.05;
    float row=floor(z*3.2); float fz=fract(z*3.2)-.5; float sx=px+(h1(vec2(row,3.))-.5)*.07;
    float st=length(vec2(sx/.085,fz/.36))+.14*(fbm(g*9.)-.5);
    float stone=smoothstep(1.,.86,st)*step(abs(px),.3)*(1.-cl*.6);
    vec3 sc=vec3(.05,.048,.05)*(.7+.6*fbm(g*18.))*(1.-.5*bu)+L*(.4+.25*fbm(g*30.))*(.8+.4*smoothstep(1.,.3,st));
    sc+=LC*Lh*.2*smoothstep(.7,1.,1.-st);
    gc=mix(gc,sc,stone);
    gc*=1.-.5*smoothstep(1.1,.95,st)*(1.-stone);
    if(fl>.001) gc+=(.5+.5*cos(6.2832*(vec3(0.,.33,.67)+p.x*.5+t*.04)))*fl*.06*exp(-z*.25);
    c=gc;
  }
  // アーチ：はじめは生け垣の前に大きく立ち、燃えるたびに奥へ下がって小さくなり、ぼろぼろになる。最後は崩れて消える
  { float sk=1./(1.+sink*.7);
    float yb=mix(hz-.006,-.07,sk);
    float S=.27*sk;
    vec2 aq=(p-vec2(0.,yb))/S;
    float inner; float am=archM(aq,ru,cl,inner);
    float vis=1.-smoothstep(.5,1.,cl);
    // 内側の暗がり（奥に、かすかな灯がひとつ。代が進むと、縦に細い瞳のような光になる）
    float inside=inner*step(0.,aq.y)*(1.-bu*.0)*vis;
    vec3 ic=vec3(.002,.003,.005);
    vec2 iq=aq-vec2(.0,.3);
    float slit=exp(-length(iq*vec2(mix(1.,6.,gk),mix(1.5,.7,gk)))*mix(14.,9.,gk));
    ic+=mix(vec3(.05,.03,.012),LC*.12,gk)*slit*(.6+.4*sin(t*.4));
    c+=LC*.05*gk*exp(-length((aq-vec2(0.,.45))*vec2(1.,.8))*2.2)*vis;   // 奥へ下がったアーチのうしろに、病んだ色の光がにじむ
    c=mix(c,ic,inside*(1.-ru*.5*fbm(aq*5.)));
    vec3 iron=mix(vec3(.07,.055,.045),vec3(.1,.05,.02),ru)*(.6+.6*fbm(aq*20.))+vec3(.03,.035,.045)*(1.+gk)+L*.6+LC*fl*.25;
    c=mix(c,iron,am*vis);
  }
  // 地面すれすれの霧（代が進むと病んだ色に、速く渦を巻く）
  float fz=exp(-abs(p.y-hz+.02)*16.);
  float fg=fbm(vec2(p.x*2.2+t*.015*(1.+gen*1.5),p.y*5.-t*.01))*fz;
  c+=(mix(vec3(.03,.035,.05),LC*.06,gk)+L*.6)*fg*1.2*(1.-.5*bu*(1.-gk));
  c+=L*.25;
  // 地獄の炎（地平線の奥と、地面から燃え上がる）。前景の炎は仕上げで全体に重ねる
  if(fi>.001){
    float n=fbm(vec2(p.x*3.5,p.y*2.6-t*.9))*.6+fbm(vec2(p.x*8.+3.,p.y*5.-t*1.6))*.4;
    float fh=-.55+fi*1.45+(n-.5)*.5;
    float f=smoothstep(.0,.25,fh-p.y);
    // 奥の炎は、暗い血の赤の深いにじみだけにする（光る炎は、仕上げの層で光の粒の塊として描く）
    vec3 fc=mix(vec3(.12,.0,.015),vec3(.5,.07,.02),smoothstep(.05,.45,fh-p.y)*n);
    fc=mix(fc,fc*vec3(.9,.6,1.3),gk*.5);
    c=mix(c,fc,f*fi*.8)+fc*exp(-max(p.y-fh,0.)*6.)*fi*.15;
  }
  // 灯が増えるほど、まわりの闇と影が濃くなる
  float vg=length(p*vec2(.7,1.1));
  c*=1.-uX*(.25+.45*smoothstep(.2,.8,vg));
  c*=1.-dk;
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
      const FS_FIN = HEAD + IMG + `uniform sampler2D tB1,tB2;uniform float uT,uWing,uK,uAsp;uniform vec4 uA,uC,uInk;uniform vec2 uPx;uniform float uLt;uniform vec4 uFx;
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}
float lu(vec3 c){return sqrt(max(dot(c,vec3(.2126,.7152,.0722)),0.));}
float wobX(vec2 q,float t){return vv(vec2(q.x*2.5,q.y*1.2-t*.6))*1.6;}
// ともしびの庭：炎の先までの距離（正なら炎の中）。指のような炎の舌が、下から上へなめるようにのびる
float fireF(vec2 q,float y,float tt,float A){
  float n=vv(vec2(q.x*4.,q.y*2.6-tt*1.1))*.55+vv(vec2(q.x*1.8+7.,q.y*1.3-tt*.6))*.45;
  float fg=pow(1.-abs(vv(vec2(q.x*6.5+vv(vec2(q.x*2.,q.y-tt*.5))*1.4,q.y*1.7-tt*1.3))*2.-1.),3.);
  return A*1.45-y+(n-.55)*.5+fg*.4-.12;
}
// 粒の色：暗い血の赤 → 赤 → 橙 → 白に近い金（熱いほど白く）
vec3 heatC(float h){
  vec3 c=mix(vec3(.42,.015,.04),vec3(.95,.15,.05),smoothstep(.0,.35,h));
  c=mix(c,vec3(1.,.48,.12),smoothstep(.32,.7,h));
  return mix(c,vec3(1.,.9,.72),smoothstep(.78,1.,h));
}
// 代ごとに、炎の色が病む（黄ばんだ橙 → 紫紅 → 青緑）。色相だけを回すので、濁らず、白い芯と暗いすき間はそのまま
vec3 fTint(vec3 c,float g){
  if(g<.05) return c;
  float a=g<1.?.55*g:g<2.?mix(.55,-1.15,g-1.):mix(-1.15,-3.4,clamp(g-2.,0.,1.));
  vec3 k=vec3(.57735); float ca=cos(a);
  return max(c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.-ca),0.);
}
// 光の粒の一層。sc：細かさ、sp：上る速さ、th：粒の多さ（大きいほど少ない）、sz：大きさ、bk：ぼけ（1で手前の大きなぼけ玉）、sd：種、ht：熱さ
vec3 embL(vec2 q,float tt,float sc,float sp,float th,float sz,float bk,float sd,float ht){
  vec2 p=vec2(q.x*sc,(q.y-tt*sp)*sc);
  p.x+=sin(p.y*.17+tt*.6+sd)*1.2;
  vec2 id=floor(p), f=fract(p)-.5;
  float r=hh(id+sd);
  if(r<th) return vec3(0.);
  vec2 o=(vec2(hh(id+sd+1.7),hh(id+sd+4.1))-.5)*.36+.06*vec2(sin(tt*1.3+r*20.),cos(tt*1.1+r*13.));
  float s=sz*(.55+.45*hh(id+sd+9.3)), d=length(f-o);
  float core=exp(-d*d/(s*s*.22)), halo=exp(-d*d/(s*s*1.6))*.38;
  float disc=smoothstep(s*1.05,s*.8,d)*(.45+.35*smoothstep(s*.5,s,d));
  float k=mix(core+halo,disc*.6+core*.25,bk);
  float tw=.55+.45*sin(tt*(.9+r*2.2)+r*40.);
  return heatC(clamp(ht*.9+(r-th)/(1.-th)*.35-.08,0.,1.))*k*tw*(1.-.45*bk);
}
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
    // ともしびの庭：代が進むほど、画面全体がぬるりと波打つ（ゆっくり。明るさは変えない）
    uv+=uFx.z*uC.w*.0016*vec2(sin(uv.y*19.+uT*1.1)+.5*sin(uv.y*7.-uT*.6),cos(uv.x*15.-uT*.9));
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
  // ともしびの庭：代ごとに、影の色が病んでいく（黄緑 → 紫 → 青緑と黒）
  if(uFx.z>0.){ float gl=dot(col,vec3(.299,.587,.114)); vec3 tg=uFx.z<1.5?mix(vec3(.9,1.05,.7),vec3(1.05,.75,1.1),clamp(uFx.z-.5,0.,1.)):mix(vec3(1.05,.75,1.1),vec3(.7,1.08,1.),clamp(uFx.z-1.5,0.,1.));
    col=mix(col,col*tg,smoothstep(.0,.6,uFx.z)*(1.-smoothstep(.3,.8,gl))*.9); }
  // ともしびの庭：地獄の炎が、電球の花ごと画面全体を燃やす（下から一気に。明るさは数秒かけて上がり、ゆっくり引く）
  // ともしびの庭：地獄の炎を、光の粒の塊で描く（深呼吸の間・光の絵筆と同じ考え方：白に近い芯、色のにじみ、まわりに舞う粒）。
  //   炎のすき間は、血のように暗い赤から黒へ沈む。粒は下から上へ、指のような塊になってのび、火の粉が上へ舞い上がる。
  //   明るさは数秒かけて上がり、ゆっくり引く（一つひとつの粒のまたたきも、ゆっくり。画面全体は点滅しない）
  if(uFx.y>.001){
    float tt=uT*(uFx.w>.5?.5:1.), A=uFx.y, aA=smoothstep(0.,.25,A);
    // 縦長の画面（スマホ）でも、炎の塊と粒が大きくなりすぎないように、模様の細かさを画面の幅にあわせる
    float kS=max(1.,sqrt(.9/uAsp));
    vec2 q=vec2(cc.x,uv.y)*kS;
    float fr0=fireF(q,uv.y,tt,A);
    float inF=smoothstep(-.03,.2,fr0), dep=clamp(fr0/(A*1.1+.01),0.,1.);
    // 炎の上の黒い煙（ゆっくり渦をまく）
    float smk=smoothstep(-.5,-.02,fr0)*(1.-inF)*aA*(.6+.4*vv(vec2(q.x*3.+tt*.1,q.y*2.-tt*.35)));
    col=mix(col,col*.25,smk*.7*A);
    // 炎の形：下から上へ流れる縦長の塊と、細くよじれて立ちのぼる筋。粒はここに集まる
    float cl=smoothstep(.3,.85,vv(vec2(q.x*5.+1.3*sin(q.y*3.-tt*.4),q.y*1.35-tt*.95)));
    float rg=pow(1.-abs(vv(vec2(q.x*9.+wobX(q,tt),q.y*1.7-tt*1.25))*2.-1.),6.)*smoothstep(-.05,.5,fr0+.3*(1.-uv.y));
    float dg=.35+.65*smoothstep(.0,.35,dep);
    float formD=clamp(cl*cl*1.15,0.,1.)*dg;                 // 地の深い色は塊だけ（筋は線にせず、粒だけで見せる）
    float form=clamp(cl*cl*1.1+rg*.75,0.,1.)*dg;
    // 炎の奥：地獄の色の深み。すき間は黒に近い血の赤へ沈み、うしろの絵はかすかに透けるだけ
    float dn=vv(vec2(q.x*2.6,q.y*1.7-tt*.55));
    vec3 deep=vec3(.03,.0,.012)+vec3(.3,.015,.025)*formD*(.5+.5*dep)+vec3(.38,.08,.01)*formD*formD*dep*dn+vec3(.45,.2,.04)*pow(formD,3.)*dep*dep;
    float ey=smoothstep(.45,.9,dot(col,vec3(.3,.59,.11)));                     // 炎の中でも、灯の花の目だけは、うっすら透けて見える
    col=mix(col,col*vec3(.12+.4*ey,.03+.22*ey,.04+.2*ey)+fTint(deep,uFx.z),inF*.94*aA);
    // 光の粒の塊
    float body=inF*form*(.3+.7*dep);
    float rim=exp(-abs(fr0)*14.)*(.35+.65*form);
    float above=smoothstep(-.6,-.04,fr0)*(1.-inF);
    float ht=dep*(.35+.65*form)+.3*smoothstep(.5,.0,uv.y)*inF;
    vec3 pc=vec3(0.);
    pc+=embL(q,tt,128.,.36,.45,.22,0.,1.3,ht)*(body*2.2+rim*1.6);       // 細かな粒（炎の肉）
    pc+=embL(q,tt,54.,.25,.55,.24,0.,7.9,ht)*(body*2.4+rim*.9);         // 中くらいの粒
    pc+=embL(q,tt,17.,.14,.86,.22,1.,3.7,ht*.8)*(body*1.1+rim*.3);      // 手前の大きなぼけた粒
    pc+=embL(q,tt,74.,.62,.84,.18,0.,5.3,.4)*above*1.8;                 // 上へ舞い上がる火の粉
    col+=fTint(pc,uFx.z)*aA;
    // 熱のにじみ（粒の塊のまわりに、やわらかく）
    col+=fTint(vec3(.55,.12,.02),uFx.z)*body*dep*.35*aA;
  }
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
        lampsPost(pFin.u, gl);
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
  const r3Idle = () => T - R3.lastIn;

  // --- lamps: アーチの奥から、誰かが提灯を持ってくる（誰も見ていない間だけ近づく）---
  const R3_HZ = 0.072;
  function lanPos(u) {
    const y = 0.052 + (-0.33 - 0.052) * Math.pow(u, 1.25), z = 0.25 / (R3_HZ - y);
    return [(0.05 + 0.12 * Math.sin(z * 0.9)) / z, y];
  }
  function lanStep(dt) {
    const idle = r3Idle();
    let L = R3.lan;
    if (!L) { if (LS.ph === 'calm' && T > R3.lanNext && idle > 12 && pts.length >= 1) R3.lan = L = { u: 0, a: 0, st: 'walk', t0: T, ph: 0, sw: 0, swv: 0, last: 0, out: -1 }; else return; }
    if (L.st === 'walk') {
      L.a = Math.min(1, L.a + dt / 4);
      const still = idle < 2.5; // 誰かが見ている（触れている）間は、その場で止まる
      const v = still ? 0 : dt / 32;
      L.u = Math.min(1, L.u + v); if (v) L.ph += dt * 3.4;
      L.dim = lerp(L.dim || 1, still ? 0.55 : 1, Math.min(1, dt * 2));
      // 足あと：灯の真下に、ないはずの足が露を踏んだ跡が残る
      if (v && L.ph - L.last > Math.PI) { L.last = L.ph; const [x, y] = lanPos(L.u); const side = (Math.floor(L.ph / Math.PI) % 2) ? 1 : -1; R3.prints.push({ x: x + side * 0.012 * (R3_HZ - y) * 4, y, t0: T, s: side }); if (R3.prints.length > 30) R3.prints.shift(); }
      if (L.u >= 1) { L.st = 'leave'; L.t1 = T; }
    } else if (L.st === 'leave') {
      // 提灯を地面に置いて、灯をひとつ植えていく。持っていた誰かは、いなくなる
      if (!L.planted && T - L.t1 > 2.5) { L.planted = 1; const [x, y] = lanPos(1); if (LS.ph === 'calm') lsAdd(x, Math.min(y, 0)); }
      if (T - L.t1 > 4) L.a = Math.max(0, L.a - dt / 2.5);
      if (L.a <= 0) { R3.lan = null; R3.lanNext = T + 30; }
    } else if (L.st === 'out') {
      L.a = Math.max(0, L.a - dt / 1.4);
      if (L.a <= 0 && LS.ph !== 'calm') { R3.lan = null; R3.lanNext = T + 20; return; }
      if (L.a <= 0) { // 消えた……と思うと、アーチの奥にまた灯がともる
        R3.lan = { u: 0, a: 0, st: 'walk', t0: T, ph: 0, sw: 0, swv: 0, last: 0, out: -1 }; R3.lastIn = T;
      }
    }
    // 振り子のゆれ（歩くと揺れ、止まると静まる）
    const drive = L.st === 'walk' && r3Idle() >= 2.5 ? Math.sin(L.ph) * 0.9 : 0;
    L.swv += (-L.sw * 9 + drive * 2 - L.swv * 1.6) * dt; L.sw += L.swv * dt;
    for (let i = R3.prints.length - 1; i >= 0; i--) if (T - R3.prints[i].t0 > 14) R3.prints.splice(i, 1);
  }
  function lanGeo() {
    const L = R3.lan, u = L.st === 'leave' ? 1 : L.u, [x, y] = lanPos(u);
    const set = L.st === 'leave' ? ease((T - L.t1) / 2.2) : 0;
    const k = (R3_HZ - y), hy = y + k * 0.45 * (1 - set * 0.85) + Math.abs(Math.sin(L.ph)) * k * 0.02;
    const [px, py] = toPx(x, hy), sz = k * 0.3 * H();
    return { x, y, hy, px, py, sz };
  }
  function lanDraw(ctx) {
    for (const f of R3.prints) {
      const [px, py] = toPx(f.x, f.y), k = (R3_HZ - f.y) * H(), a = (1 - ease((T - f.t0) / 14)) * 0.55;
      ctx.fillStyle = `rgba(2,4,3,${a})`; ctx.beginPath(); ctx.ellipse(px, py, k * 0.022, k * 0.009, f.s * 0.15, 0, TAU); ctx.fill();
    }
    const L = R3.lan; if (!L || L.a <= 0) return;
    const G = lanGeo(), s = G.sz, fl = (0.93 + 0.04 * Math.sin(T * 5.3) + 0.03 * Math.sin(T * 8.9)) * (L.dim || 1) * (L.st === 'out' ? L.a : 1);
    ctx.save(); ctx.globalAlpha = Math.min(1, L.a * 1.2);
    ctx.translate(G.px, G.py - s * 0.55); ctx.rotate(L.sw * 0.35);
    // 取っ手の輪と、吊り下げ
    ctx.translate(0, s * 0.55);
    ctx.strokeStyle = '#1a140e'; ctx.lineWidth = Math.max(0.8, s * 0.04);
    ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.1); ctx.quadraticCurveTo(-s * 0.3, -s * 0.55, 0, -s * 0.55); ctx.quadraticCurveTo(s * 0.3, -s * 0.55, s * 0.3, s * 0.1); ctx.stroke();
    // 光のにじみ
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const hg = ctx.createRadialGradient(0, s * 0.45, 0, 0, s * 0.45, s * 2.2); hg.addColorStop(0, `rgba(255,160,70,${0.28 * fl})`); hg.addColorStop(0.4, `rgba(255,110,40,${0.08 * fl})`); hg.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, s * 0.45, s * 2.2, 0, TAU); ctx.fill(); ctx.restore();
    // ガラスの胴：中の炎で温かく照る
    const gw = s * 0.3, gt = s * 0.12, gb = s * 0.78;
    const gg = ctx.createRadialGradient(0, s * 0.5, 0, 0, s * 0.45, s * 0.45); gg.addColorStop(0, `rgba(255,220,150,${0.85 * fl})`); gg.addColorStop(0.6, `rgba(230,140,60,${0.55 * fl})`); gg.addColorStop(1, `rgba(120,60,25,${0.5 * fl})`);
    ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(-gw * 0.8, gt); ctx.lineTo(gw * 0.8, gt); ctx.quadraticCurveTo(gw * 1.15, (gt + gb) / 2, gw, gb); ctx.lineTo(-gw, gb); ctx.quadraticCurveTo(-gw * 1.15, (gt + gb) / 2, -gw * 0.8, gt); ctx.fill();
    // 炎（芯の上の、小さく静かな火）
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const fh = s * 0.2 * fl, fw0 = s * 0.055;
    const fg = ctx.createRadialGradient(0, s * 0.55, 0, 0, s * 0.52, fh); fg.addColorStop(0, 'rgba(255,250,220,.95)'); fg.addColorStop(0.5, 'rgba(255,190,80,.6)'); fg.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(0, s * 0.62); ctx.quadraticCurveTo(fw0 * 1.6, s * 0.55, L.sw * s * 0.05, s * 0.62 - fh); ctx.quadraticCurveTo(-fw0 * 1.6, s * 0.55, 0, s * 0.62); ctx.fill(); ctx.restore();
    // 鉄の枠：笠、4本の柱、台
    ctx.fillStyle = '#16110c'; ctx.strokeStyle = '#16110c'; ctx.lineWidth = Math.max(0.7, s * 0.035);
    ctx.beginPath(); ctx.moveTo(-gw * 1.05, gt + s * 0.01); ctx.lineTo(0, -s * 0.06); ctx.lineTo(gw * 1.05, gt + s * 0.01); ctx.fill();
    for (const k of [-1, -0.35, 0.35, 1]) { ctx.beginPath(); ctx.moveTo(k * gw * 0.82, gt); ctx.quadraticCurveTo(k * gw * 1.12, (gt + gb) / 2, k * gw, gb); ctx.stroke(); }
    ctx.fillRect(-gw * 1.1, gb, gw * 2.2, s * 0.07);
    // 枠のふちに、炎の照り返し
    ctx.strokeStyle = `rgba(255,170,90,${0.35 * fl})`; ctx.lineWidth = Math.max(0.5, s * 0.015);
    ctx.beginPath(); ctx.moveTo(-gw * 1.05, gt + s * 0.01); ctx.lineTo(0, -s * 0.06); ctx.lineTo(gw * 1.05, gt + s * 0.01); ctx.stroke();
    ctx.restore();
  }
  function lanHit(px, py) { const L = R3.lan; if (!L || L.st !== 'walk' || L.a < 0.3) return false; const G = lanGeo(); return Math.hypot(px - G.px, py - (G.py + G.sz * 0.1)) < Math.max(34, G.sz * 0.9); }

  function r3Step(dt) {
    lanStep(dt);
  }
  function r3Draw(ctx) {
    lanDraw(ctx);
  }
  function r3Uniforms() {
    if (!R3_W.has(WORK) || WORK === 'forest') return;
    if (R3_UQ === undefined) R3_UQ = gl.getUniformLocation(pg, 'uQ');
    if (!R3_UQ) return;
    let q = [0, 0, 0, 0];
    lsUniforms();
    if ((R3.lan)) { const G = lanGeo(), L = R3.lan; q = [G.x, G.y, L.a * (L.dim || 1) * (0.93 + 0.04 * Math.sin(T * 5.3)), 0]; }
    else {}
    gl.uniform4f(R3_UQ, q[0], q[1], q[2], q[3]);
  }
  function r3NewAct(x, y, px, py) {
    R3.lastIn = T;
    { if (lanHit(px, py)) { R3.lan.st = 'out'; return true; } return false; }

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
  // =====================================================================
  // ともしびの庭：「一番不気味で不快に」
  //   電球の花には目玉がある。ふだんは焦点のない、うつろな目。ときどき、いっせいに画面のこちらをにらむ。
  //   灯の花はひとりでに、庭じゅうにばらばらに咲いていく。
  //   流れ：奥の絵がカラフルにまぶしく照らされる → 地獄の炎が燃え上がり、花も画面も燃える → 雨がやむ →
  //         ぼろぼろのアーチが奥へ下がり、もっと気味の悪い花が生える → くり返す（4代）。
  //   最後：アーチは崩れて消え、何もない土地には花も咲かない。転がる目玉が画面を覆い、暗くなり、
  //         「だれかは　あなたを　みている」が浮かび、「トップへ」が出る。
  //   明るさはどれも数秒かけてゆっくり変える（点滅させない）。動きを減らす設定では、炎とまぶしさを弱める。
  // 目はひとつずつ、ばらばらの向き・速さ・まばたきで動く（こちらを見るのも一つずつ、遅れて）。
  //   炎は光の粒の塊（仕上げの層 embL）。三代目の紫の花は、スマホでも目がはっきり見えるように。最後の目玉は上から降って積もる。
  // =====================================================================
  const LS_CALM = [22, 16, 16, 16];
  const LS_DUR = { flare: 5, fire: 9, rainstop: 4, sink: 6, grow: 6, collapse: 6, empty: 5, eyes: 12, dark: 5, word: 4 };
  const LS_MAXFL = [16, 22, 28, 34];
  const LS = { ph: 'calm', t0: 0, gen: 0, fires: 0, glare: null, glareNext: 7, spawnNext: 1.5, sink: 0, sinkTo: 0, ru: 0, ruTo: 0, burnt: 0, eyes: [], endShown: 0, id: 0, rain: 1, fireSeen: false };
  const LP = { fl: 0, fi: 0, gen: 0, dk: 0, rain: 1, cl: 0, gs: 0 };
  const lsEmit = (t, g) => { try { if (window.dispatchEvent && window.CustomEvent) window.dispatchEvent(new CustomEvent('mu-lamps', { detail: { t, g, ph: LS.ph } })); } catch (e) { /* 音がなくても動く */ } };
  // 地面の位置から、遠近の大きさ（手前ほど大きい）
  const lsDepth = (y) => clamp((0.065 - y) / 0.3, 0.1, 1.75);
  function lsSetPh(ph) { LS.ph = ph; LS.t0 = T; lsEmit(ph, LS.gen); }
  // 庭じゅうに、ばらばらに咲く場所を探す（近すぎる所は避ける）
  function lsSpot() {
    const a = asp(), xr = a * 0.5 * 0.94;
    let best = null, bd = -1;
    for (let k = 0; k < 7; k++) {
      const u = Math.random(), y = 0.04 - 0.46 * Math.pow(u, 0.85), x = R(-xr, xr);
      const [px, py] = toPx(x, y);
      let dmin = 1e9; for (const q of pts) { if (q.dead) continue; const [qx, qy] = toPx(q.x, q.y); dmin = Math.min(dmin, Math.hypot(px - qx, (py - qy) * 1.6)); }
      if (dmin > bd) { bd = dmin; best = [x, y]; }
    }
    return best;
  }
  function lsAdd(x, y, born) {
    const dk = lsDepth(y), g = LS.gen;
    const q = { x, y, t0: born == null ? T : born, w: Math.random(), g, burn: -1, dead: false, id: LS.id++, h: (0.09 + 0.05 * Math.random()) * dk * (g >= 3 ? 1.55 : g === 2 ? 1.3 : 1), dk, glT: born == null ? T : -99, ph: R(0, 100), n: g === 2 ? 3 + Math.floor(R(0, 3)) : 1 };
    pts.push(q);
    let alive = pts.filter((p) => !p.dead).length;
    while (alive > 48) { const i = pts.findIndex((p) => !p.dead); if (i < 0) break; pts.splice(i, 1); alive--; }
    return q;
  }
  function lsAlive() { let n = 0; for (const q of pts) if (!q.dead && q.burn < 0) n++; return n; }
  function lsFireAmt(e) { return e < 2.5 ? ease(e / 2.5) : e < 6 ? 1 : 1 - ease((e - 6) / 3); }
  function lsStep(dt) {
    const e = T - LS.t0, red = reduce ? 0.5 : 1;
    let fl = 0, fi = 0;
    // 自動で灯る花：穏やかな間と、生える間
    if ((LS.ph === 'calm' || LS.ph === 'grow') && T > LS.spawnNext) {
      if (lsAlive() < LS_MAXFL[LS.gen]) { const sp = lsSpot(); if (sp) lsAdd(sp[0], sp[1]); }
      LS.spawnNext = T + (LS.ph === 'grow' ? R(0.15, 0.4) : R(0.7, 1.6) / (1 + LS.gen * 0.25));
    }
    // にらむ：いっせいに画面のこちらを見る
    if (LS.ph === 'calm' || LS.ph === 'grow' || LS.ph === 'sink') {
      if (!LS.glare && T > LS.glareNext) { LS.glare = { t0: T, hold: R(1.6, 2.4) }; lsEmit('glare', LS.gen); }
      if (LS.glare && T - LS.glare.t0 > LS.glare.hold * 1.5 + 3.4) { LS.glare = null; LS.glareNext = T + R(7, 13) / (1 + LS.gen * 0.3); }
    }
    if (LS.ph === 'calm') {
      LS.rain = Math.min(1, LS.rain + dt / 6);
      if (e > LS_CALM[LS.gen]) { LS.glare = null; lsSetPh('flare'); if (R3.lan) R3.lan.st = 'out'; NW.shadow = null; }
    } else if (LS.ph === 'flare') {
      fl = ease(e / 3.5);
      if (e > LS_DUR.flare) { LS.fires++; LS.ruTo = Math.min(1, 0.05 + LS.fires * 0.31); lsSetPh('fire'); }
    } else if (LS.ph === 'fire') {
      fl = 1 - ease(e / 2); fi = lsFireAmt(e);
      // 炎の先が届いた花から燃える
      for (const q of pts) { if (q.dead || q.burn >= 0) continue; const [, by] = toPx(q.x, q.y + q.h); if (fi * 1.45 > 1 - by / H() + 0.04 || e > 4) q.burn = T; }
      LS.burnt = Math.max(LS.burnt, ease((e - 1) / 3));
      LS.ru = lerp(LS.ru, LS.ruTo, Math.min(1, dt * 0.5));
      if (e > LS_DUR.fire) { lsSetPh('rainstop'); }
    } else if (LS.ph === 'rainstop') {
      LS.rain = Math.max(0, LS.rain - dt / 3);
      if (e > LS_DUR.rainstop) { if (LS.fires >= 4) lsSetPh('collapse'); else { LS.sinkTo = LS.fires; lsSetPh('sink'); } }
    } else if (LS.ph === 'sink') {
      LS.sink = lerp(LS.sinkTo - 1, LS.sinkTo, ease(e / LS_DUR.sink));
      if (e > LS_DUR.sink) { LS.sink = LS.sinkTo; LS.gen = Math.min(3, LS.gen + 1); lsSetPh('grow'); LS.spawnNext = T; LS.glareNext = T + 3.5; }
    } else if (LS.ph === 'grow') {
      if (e > LS_DUR.grow) { lsSetPh('calm'); LS.glareNext = Math.min(LS.glareNext, T + 4); }
    } else if (LS.ph === 'collapse') {
      LP.cl = ease(e / LS_DUR.collapse);
      if (e > LS_DUR.collapse) lsSetPh('empty');
    } else if (LS.ph === 'empty') {
      if (e > LS_DUR.empty) { lsSetPh('eyes'); LS.eyes = []; }
    } else if (LS.ph === 'eyes') {
      lsEyes(dt, e);
      if (e > LS_DUR.eyes) lsSetPh('dark');
    } else if (LS.ph === 'dark') {
      lsEyes(dt, LS_DUR.eyes + e);
      if (e > LS_DUR.dark) { lsSetPh('word'); }
    } else if (LS.ph === 'word') {
      lsEyes(dt, LS_DUR.eyes + LS_DUR.dark + e);
    }
    // 燃えた花は黒く縮れ、崩れて消える
    for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; if (q.burn >= 0 && T - q.burn > 7.5) pts.splice(i, 1); }
    // 色の代は、生えるときにゆっくり移る
    LP.gs = lerp(LP.gs, LS.gen + (LS.ph === 'collapse' || LS.ph === 'empty' || LS.ph === 'eyes' || LS.ph === 'dark' || LS.ph === 'word' ? 0.4 : 0), Math.min(1, dt * 0.35));
    LP.fl = fl * red; LP.fi = fi * (reduce ? 0.6 : 1); LP.gen = LS.gen; LP.rain = LS.rain;
    LP.dk = LS.ph === 'dark' ? ease(e / LS_DUR.dark) * 0.86 : LS.ph === 'word' ? 0.86 : LS.ph === 'eyes' ? ease((e - LS_DUR.eyes + 3) / 3) * 0.25 : 0;
    if (LS.ph !== 'collapse' && LS.fires < 4) LP.cl = 0;
    uX = lerp(uX, Math.min(0.6, lsAlive() / 30), Math.min(1, dt * 0.3));
    if (T - (LS.beat || 0) > 2) { LS.beat = T; lsEmit('state', LS.gen); } // 音を途中から鳴らしても、今の代がわかるように
    lsEnd(e);
  }
  // 最後：目玉が上から降ってきて、はねて、下から順に積もり、画面を覆っていく
  function lsEyes(dt, e) {
    const w = W(), h = H(), cell = Math.max(h, w * 0.6) * 0.13;
    if (!LS.cells) {
      const cs = []; const nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) cs.push([(i + (j % 2) * 0.5 - 0.25) * cell + R(-0.2, 0.2) * cell, h - (j + 0.4) * cell * 0.86 + R(-0.2, 0.2) * cell, j + Math.random() * 1.6]);
      cs.sort((p, q) => p[2] - q[2]); LS.cells = cs; LS.ci = 0;
    }
    const want = Math.min(LS.cells.length, Math.floor(LS.cells.length * ease(e / (LS_DUR.eyes * 0.8)) * 1.05) + 2);
    let made = 0;
    while (LS.ci < want && made < 6) {
      const [tx, ty] = LS.cells[LS.ci++];
      const r = cell * R(0.52, 0.72) * (0.85 + 0.3 * (ty / h));
      const d = [R(-1, 1), R(-1, 1), R(-1, 1)], dl = Math.hypot(d[0], d[1], d[2]) || 1, ax = R(-1, 1), ay = R(-1, 1), al = Math.hypot(ax, ay) || 1;
      LS.eyes.push({ x: tx + R(-0.6, 0.6) * cell, y: -r * R(1.1, 1.6) - R(0, h * 0.25), vx: 0, vy: R(0, 0.15) * h, tx, ty, r, d: [d[0] / dl, d[1] / dl, d[2] / dl], ax: ax / al, ay: ay / al, spin: R(4, 11) * (Math.random() < 0.5 ? -1 : 1), t0: T, hue: Math.random(), bn: 0, land: -1, sq: 0 });
      made++;
    }
    const grav = h * (reduce ? 1.1 : 2.6);
    for (const E of LS.eyes) {
      E.sq = Math.max(0, E.sq - dt * 5);
      if (E.land < 0) {
        // 落ちる：くるくる回りながら（瞳の向きが、でたらめに回る）
        E.vy += grav * dt; E.y += E.vy * dt; E.x += (E.tx - E.x) * Math.min(1, dt * 2.5);
        rotEye(E.d, E.ax, E.ay, E.spin * dt * (reduce ? 0.4 : 1));
        if (E.y >= E.ty && E.vy > 0) {
          E.y = E.ty;
          if (E.bn < 2 && E.vy > h * 0.3) { E.vy = -E.vy * (E.bn ? 0.18 : 0.3); E.bn++; E.sq = 1; E.spin *= 0.5; } // ぼてっと当たって、小さくはねる
          else { E.vy = 0; E.land = T; E.sq = Math.max(E.sq, 0.6); E.x = E.tx; }
        }
      } else {
        // 積もったあと：少し遅れて、ゆっくりこちらを向く（最後はみんな、あなたを見ている）
        if (T - E.land < 0.5) continue;
        const k = Math.min(1, dt * (LS.ph === 'eyes' ? 0.6 : 1.2));
        E.d[0] = lerp(E.d[0], 0, k); E.d[1] = lerp(E.d[1], 0, k); E.d[2] = lerp(E.d[2], 1, k);
        const dl = Math.hypot(E.d[0], E.d[1], E.d[2]) || 1; E.d[0] /= dl; E.d[1] /= dl; E.d[2] /= dl;
      }
    }
  }
  // 画面の上での回転軸 (ax, ay) まわりに、向き d を an だけ回す
  function rotEye(d, ax, ay, an) {
    const c = Math.cos(an), s = Math.sin(an), k = [ax, ay, 0];
    const dot = k[0] * d[0] + k[1] * d[1];
    const cr = [k[1] * d[2], -k[0] * d[2], k[0] * d[1] - k[1] * d[0]];
    for (let i = 0; i < 3; i++) d[i] = d[i] * c + cr[i] * s + k[i] * dot * (1 - c);
  }
  // 最後の文字と「トップへ」（ページに置いてある要素を、時間にあわせて浮かべる）
  function lsEnd(e) {
    const box = $('lampsEnd'), q = $('lampsEndQ'), a = $('lampsTop');
    if (!box || !q || !a) return;
    if (LS.ph !== 'word') { if (LS.endShown) { box.hidden = true; q.style.opacity = '0'; a.style.opacity = '0'; a.style.visibility = 'hidden'; LS.endShown = 0; } return; }
    if (!LS.endShown) { box.hidden = false; LS.endShown = 1; q.textContent = L('だれかは　あなたを　みている', 'someone  is  watching  you'); }
    const tv = ease(e / 4.5), bv = ease((e - 5) / 1.6);
    q.style.opacity = tv.toFixed(3);
    a.style.opacity = bv.toFixed(3); a.style.visibility = bv > 0 ? 'visible' : 'hidden';
    if (bv > 0 && LS.endShown === 1) { LS.endShown = 2; try { a.focus(); } catch (er) { } }
  }
  function lsSeed() {
    LS.ph = 'calm'; LS.t0 = 0; LS.gen = 0; LS.fires = 0; LS.glare = null; LS.glareNext = 6; LS.spawnNext = 1.2; LS.sink = 0; LS.sinkTo = 0; LS.ru = LS.ruTo = 0.05; LS.burnt = 0; LS.eyes = []; LS.cells = null; LS.rain = 1; LS.id = 0;
    LP.fl = LP.fi = LP.dk = LP.cl = LP.gs = 0; LP.rain = 1;
    pts = [];
    for (let k = 0; k < 7; k++) { const sp = lsSpot(); if (sp) lsAdd(sp[0], sp[1], -R(2, 10)); }
    LS.endShown = 1; lsEnd(0); LS.beat = 0; lsEmit('restart', 0);
  }
  function lsTap(x, y, px, py) {
    if (LS.fires >= 4 && LS.ph !== 'fire') return; // 何もない土地には、花も咲かない
    if (LS.ph === 'fire' || LS.ph === 'flare') return;
    lsAdd(x, Math.min(y, 0.035));
  }
  function lsUniforms() {
    if (LS_U === undefined) LS_U = [gl.getUniformLocation(pg, 'uS'), gl.getUniformLocation(pg, 'uS2')];
    if (LS_U[0]) gl.uniform4f(LS_U[0], LP.fl, LP.fi, LP.gs, LS.sink);
    if (LS_U[1]) gl.uniform4f(LS_U[1], LS.ru, LP.cl, LS.burnt, LP.dk);
  }
  let LS_U;
  // 仕上げの層：色を少しずつ残すようにして（代が進むほど病んだ色が見える）、雨の量・炎・まぶしさを渡す
  function lampsPost(u, g) {
    const hot = Math.max(LP.fl, LP.fi), gk = LP.gs / 3;
    const inkX = (0.72 - 0.2 * gk) * (1 - 0.8 * hot) * (1 - 0.3 * (LS.ph === 'word' || LS.ph === 'dark' ? 1 : 0));
    const keep = 0.4 + 0.35 * gk + 0.4 * hot;
    g.uniform4f(u.uInk, inkX, Math.min(1, keep), reduce ? 0 : 0.8 * LP.rain, 0.8);
    g.uniform1f(u.uK, clamp(0.15 + gk * 0.6 + LP.fi * 0.25, 0, 1));
    g.uniform4f(u.uC, reduce ? 0 : 0.75, 0.65, 0.95 + 0.4 * hot + 0.15 * gk, reduce ? 0 : 0.6 + 0.3 * gk);
    if (u.uFx) g.uniform4f(u.uFx, LP.fl, LP.fi, LP.gs, reduce ? 1 : 0);
  }
  // ---------- 電球の花（目玉つき）を描く ----------
  const LS_COL = [[255, 168, 82], [196, 242, 70], [232, 60, 236], [60, 255, 205]];
  const lsCol = (g, a, m) => { const c = LS_COL[g] || LS_COL[0]; m = m == null ? 1 : m; return `rgba(${Math.round(c[0] * m)},${Math.round(c[1] * m)},${Math.round(c[2] * m)},${a})`; };
  // 目は、ひとつずつ、ばらばらに動く。見る向き・動く速さ・止まっている長さ・まばたき・こちらを見るタイミングが、目ごとに違う。
  //   性格（目ごとにくじで決める）：0 せわしなく、ぴくぴく動く / 1 きょろきょろする / 2 ぬるりと、ゆっくり転がる
  //   ［動く時間の下限, 上限, 止まっている時間の下限, 上限］（秒）
  const LS_EK = [[0.05, 0.13, 0.15, 0.9], [0.12, 0.32, 0.5, 2.6], [0.6, 1.5, 1.6, 5.5]];
  function lsLookPick() {
    const u = Math.random();
    if (u < 0.1) return [R(-0.5, 0.5), -1.3]; // 白目をむく（黒目が上まぶたの奥へ隠れる）
    if (u < 0.2) return [Math.random() < 0.5 ? -1.15 : 1.15, R(-0.3, 0.6)]; // 真横の端を見る
    const an = R(0, TAU), m = Math.sqrt(Math.random()) * 1.05; return [Math.cos(an) * m, Math.sin(an) * m * 0.85];
  }
  // 目ひとつの今の様子：lx, ly（見ている向き）/ gk（こちらをにらむ量）/ bl（まばたき）/ pu（瞳の開き）/ lid（まぶたの重さ）
  function lsEyeSt(q, k) {
    if (!q.es) q.es = [];
    let s = q.es[k];
    if (!s) {
      const u = Math.random(), p = lsLookPick();
      s = q.es[k] = { kind: u < 0.34 ? 0 : u < 0.72 ? 1 : 2, ax: p[0], ay: p[1], bx: p[0], by: p[1], ts: -99, dur: 0.1, next: T + R(0, 1.8), bl: -99, blN: T + R(0.5, 8), gl: -99, glH: 0, glN: T + R(4, 22), pu: R(0.8, 1.2), lid: R(0.86, 1.12), tr: R(0, 100) };
    }
    const K = LS_EK[s.kind];
    // 次の向きへ：せわしない目はぴくっと、ぬるりとした目はゆっくり転がる
    if (T >= s.next) {
      const e0 = clamp((T - s.ts) / s.dur, 0, 1), c0 = s.kind === 2 ? ease(e0) : 1 - Math.pow(1 - e0, 3);
      s.ax = lerp(s.ax, s.bx, c0); s.ay = lerp(s.ay, s.by, c0);
      const p = lsLookPick(); s.bx = p[0]; s.by = p[1];
      s.ts = T; s.dur = R(K[0], K[1]) * (reduce ? 2.5 : 1); s.next = T + s.dur + R(K[2], K[3]);
      if (s.kind === 0 && Math.random() < 0.3) s.next = T + s.dur + R(0.05, 0.2); // ぴくぴくと、続けて動く
      s.pu = R(0.72, 1.25);
    }
    const e = clamp((T - s.ts) / s.dur, 0, 1), c = s.kind === 2 ? ease(e) : 1 - Math.pow(1 - e, 3);
    let lx = lerp(s.ax, s.bx, c), ly = lerp(s.ay, s.by, c);
    if (s.kind === 0 && !reduce) { lx += Math.sin(T * 17 + s.tr) * 0.02; ly += Math.cos(T * 13 + s.tr) * 0.016; } // 細かなふるえ
    // まばたき（目ごとに別々。たまに二度続けて）
    if (T >= s.blN) { s.bl = T; s.blN = T + (s.kind === 0 ? R(1.2, 5) : R(3, 11)); if (Math.random() < 0.2) s.blN = T + 0.34; }
    const be = T - s.bl, bd = s.kind === 2 ? 0.6 : 0.22;
    const bl = be < bd * 0.4 ? ease(be / (bd * 0.4)) : be < bd ? 1 - ease((be - bd * 0.4) / (bd * 0.6)) : 0;
    // ひとつだけ、ふいにこちらをぎょろりと見る
    let gk = 0;
    if (T >= s.glN) { s.gl = T; s.glH = R(0.7, 2.8); s.glN = T + R(10, 28) / (1 + LS.gen * 0.35); }
    const ge = T - s.gl, at = reduce ? 0.5 : s.kind === 2 ? 0.45 : 0.12;
    if (ge < at + s.glH + 1.2) gk = ge < at ? ease(ge / at) : ge < at + s.glH ? 1 : 1 - ease((ge - at - s.glH) / 1.2);
    // 庭じゅうがこちらを見るとき：いっせいにではなく、目ごとに遅れて、ばらばらに（見ない目もある）
    const G = LS.glare;
    if (G && hsh(q.id * 3.1 + k * 7.7, G.t0) < 0.72) {
      const dl = hsh(q.id + k * 5.3, G.t0 * 1.7) * 1.8, hd = G.hold * (0.5 + hsh(q.id * 1.3 + k, G.t0 + 3)), at2 = reduce ? 0.5 : 0.1 + 0.35 * hsh(k + q.id, G.t0 + 9), e2 = T - G.t0 - dl;
      if (e2 > 0) gk = Math.max(gk, e2 < at2 ? ease(e2 / at2) : e2 < at2 + hd ? 1 : 1 - ease((e2 - at2 - hd) / 1.4));
    }
    // 咲いたとたんに、こちらを見る（目ごとに少しずつずれて）
    if (q.glT > 0) { const e3 = T - q.glT - k * 0.17; if (e3 > 0 && e3 < 3.2) gk = Math.max(gk, e3 < 0.5 ? ease((e3 - 0.25) / 0.2) : 1 - ease((e3 - 1.8) / 1.4)); }
    return { lx, ly, gk, bl, pu: s.pu, lid: s.lid };
  }
  // 目玉ひとつ：中心 (cx, cy)、半径 er。st＝lsEyeSt の様子。gen=代
  function lsEye(ctx, cx, cy, er, st, gen, lit, burnK, tilt) {
    if (er < 1.2) return;
    const small = W() < 640;
    er = Math.max(er, small ? 4.5 : 3); // スマホでも、目がつぶれて見えなくならないように
    const gk = st.gk * (1 - burnK), bl = st.bl;
    const lx = lerp(st.lx, (NW.mouseX - 0.5) * 0.25, gk), ly = lerp(st.ly, (NW.mouseY - 0.5) * 0.2, gk);
    // 白目：灯の中で、ぼんやり光る。代が進むと黄ばみ、三代目は病んだ白、最後の代は黒く濁る
    const sc = gen === 0 ? [236, 228, 210] : gen === 1 ? [226, 230, 168] : gen === 2 ? [244, 228, 238] : [26, 30, 32];
    // 目のまわりの、かすかな光のにじみ（暗い所でも、小さな画面でも、目があるとわかるように）
    if (lit > 0.05 && burnK < 0.9) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const hc = gen === 2 ? [255, 150, 235] : gen === 3 ? [70, 255, 210] : [255, 236, 200], ha = (gen === 2 ? 0.2 : gen === 3 ? 0.16 : 0.12) * lit * (1 - burnK) * (small ? 1.3 : 1);
      const hg = ctx.createRadialGradient(cx, cy, er * 0.6, cx, cy, er * 1.75); hg.addColorStop(0, `rgba(${hc[0]},${hc[1]},${hc[2]},${ha.toFixed(3)})`); hg.addColorStop(1, `rgba(${hc[0]},${hc[1]},${hc[2]},0)`);
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, er * 1.75, 0, TAU); ctx.fill(); ctx.restore();
    }
    const sg = ctx.createRadialGradient(cx - er * 0.25, cy - er * 0.3, er * 0.1, cx, cy, er);
    sg.addColorStop(0, `rgba(${sc[0]},${sc[1]},${sc[2]},${0.97 * lit})`); sg.addColorStop(0.75, `rgba(${Math.round(sc[0] * 0.8)},${Math.round(sc[1] * 0.74)},${Math.round(sc[2] * 0.74)},${0.97 * lit})`); sg.addColorStop(1, `rgba(${Math.round(sc[0] * 0.42)},${Math.round(sc[1] * 0.36)},${Math.round(sc[2] * 0.38)},${0.97 * lit})`);
    ctx.save(); ctx.translate(cx, cy); if (tilt) ctx.rotate(tilt); ctx.translate(-cx, -cy);
    ctx.beginPath(); ctx.arc(cx, cy, er, 0, TAU); ctx.fillStyle = sg; ctx.fill();
    ctx.save(); ctx.clip();
    // 細い血管ではなく、ひびのような灰色の筋（血の描写は入れない）
    if (gen >= 1 && er > 5) { ctx.strokeStyle = gen === 3 ? 'rgba(80,255,210,.35)' : 'rgba(60,50,70,.4)'; ctx.lineWidth = Math.max(0.5, er * 0.035); for (let k = 0; k < 5; k++) { const an = hsh(k, gen + er) * TAU; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * er, cy + Math.sin(an) * er); ctx.quadraticCurveTo(cx + Math.cos(an + 0.4) * er * 0.7, cy + Math.sin(an + 0.4) * er * 0.7, cx + Math.cos(an + 0.2) * er * 0.45, cy + Math.sin(an + 0.2) * er * 0.45); ctx.stroke(); } }
    // 黒目：うつろなときは大きく開いて濁り、にらむと小さく鋭くなる
    const ix = cx + lx * er * 0.48, iy = cy + ly * er * 0.36, ir = er * lerp(0.52, 0.5, gk), squash = 1 - Math.min(0.35, Math.abs(lx) * 0.3);
    const ic = gen === 0 ? [150, 160, 168] : gen === 1 ? [220, 200, 40] : gen === 2 ? [255, 168, 36] : [90, 255, 200];
    const ig = ctx.createRadialGradient(ix, iy, ir * 0.15, ix, iy, ir);
    const vac = (1 - gk) * (gen === 2 ? 0.55 : 1); // うつろさ：色が抜け、白く濁る（三代目の目は、濁っても色が残る）
    ig.addColorStop(0, `rgba(${Math.round(lerp(ic[0], 210, vac * 0.6))},${Math.round(lerp(ic[1], 210, vac * 0.6))},${Math.round(lerp(ic[2], 205, vac * 0.6))},1)`);
    ig.addColorStop(0.85, `rgba(${Math.round(ic[0] * 0.45)},${Math.round(ic[1] * 0.45)},${Math.round(ic[2] * 0.45)},1)`); ig.addColorStop(1, 'rgba(10,8,10,1)');
    ctx.beginPath(); ctx.ellipse(ix, iy, ir * squash, ir, 0, 0, TAU); ctx.fillStyle = ig; ctx.fill();
    // 瞳孔（目ごとに開き方が違う）
    const pr = Math.min(ir * 0.86, ir * lerp(0.74, 0.22, gk) * st.pu);
    ctx.fillStyle = gen === 3 ? 'rgba(250,250,240,.9)' : 'rgba(4,3,4,.96)';
    if (gen >= 2 && gk > 0.2) { ctx.beginPath(); ctx.ellipse(ix, iy, pr * 0.35 * squash, ir * 0.85, 0, 0, TAU); ctx.fill(); } // 縦に細い瞳
    else { ctx.beginPath(); ctx.ellipse(ix, iy, pr * squash, pr, 0, 0, TAU); ctx.fill(); }
    // うつろな目の膜（白い曇り）
    if (vac > 0.05) { ctx.fillStyle = `rgba(230,232,228,${0.22 * vac})`; ctx.beginPath(); ctx.ellipse(ix, iy, ir * squash, ir, 0, 0, TAU); ctx.fill(); }
    // まぶた：ふだんは半分たれ（三代目はむき出し）、にらむと上下から細く、内側が下がる（怒った形）。まばたきで閉じる
    let open = lerp([0.62, 0.7, 0.95, 0.85][gen] * st.lid, gen === 2 ? 0.5 : 0.3, gk);
    if (er < 9) open = Math.max(open, 0.78); // 小さな目は、まぶたで隠れてしまわないように
    open *= 1 - bl;
    const lidC = gen === 3 ? 'rgba(8,10,10,.97)' : gen === 2 ? 'rgba(70,24,58,.97)' : gen === 1 ? 'rgba(48,46,24,.97)' : 'rgba(46,34,26,.96)';
    ctx.fillStyle = lidC;
    // アーモンド形の目の開き。にらむと上まぶたが重く下がり、ななめに険しくなる
    const ang = gk * 0.22, cyc = cy + er * 0.06;
    ctx.beginPath(); ctx.moveTo(cx - er * 1.2, cy - er * 1.3); ctx.lineTo(cx + er * 1.2, cy - er * 1.3); ctx.lineTo(cx + er * 1.2, cyc - er * ang);
    ctx.quadraticCurveTo(cx + er * 0.2, cy - er * open * 2.1, cx - er * 1.2, cyc + er * ang * 0.6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - er * 1.2, cy + er * 1.3); ctx.lineTo(cx + er * 1.2, cy + er * 1.3); ctx.lineTo(cx + er * 1.2, cyc - er * ang);
    ctx.quadraticCurveTo(cx - er * 0.1, cy + er * open * (1.7 - gk * 0.5), cx - er * 1.2, cyc + er * ang * 0.6); ctx.closePath(); ctx.fill();
    // まぶたのふちの影
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = Math.max(0.6, er * 0.07);
    ctx.beginPath(); ctx.moveTo(cx + er * 1.2, cyc - er * ang); ctx.quadraticCurveTo(cx + er * 0.2, cy - er * open * 2.1, cx - er * 1.2, cyc + er * ang * 0.6); ctx.stroke();
    ctx.restore();
    // 光の点（濡れた目）
    if (er > 3 && open > 0.15) { ctx.fillStyle = `rgba(255,255,250,${0.75 * lit})`; ctx.beginPath(); ctx.arc(ix - ir * 0.35, iy - ir * 0.4, Math.max(0.7, ir * 0.17), 0, TAU); ctx.fill(); }
    if (burnK > 0) { ctx.fillStyle = `rgba(14,9,6,${burnK * 0.9})`; ctx.beginPath(); ctx.arc(cx, cy, er * 1.02, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // 電球の花ひとつ
  function lsFlower(ctx, q) {
    const g = q.g, grow = ease((T - q.t0) / (g >= 2 ? 2.2 : 3)), dkS = q.dk;
    const burnK = q.burn >= 0 ? ease((T - q.burn) / 2.5) : 0, fade = q.burn >= 0 ? 1 - ease((T - q.burn - 4.2) / 3) : 1;
    if (fade <= 0 || grow <= 0) return;
    // スマホの幅では、花（と目）をひとまわり大きく
    const s = Math.min(H(), W() * 1.4) / 540 * (W() < 640 ? 1.25 : 1), r = (g >= 3 ? 34 : g === 2 ? 28 : 25) * s * dkS * (0.8 + 0.4 * q.w) * (0.25 + 0.75 * grow) * (1 - 0.25 * burnK);
    // ゆれ：はじめは静か。代が進むと、ぎくしゃくと止まっては動く
    const jt = g >= 2 ? Math.floor(T * 5 + q.ph) / 5 : T;
    const swAmp = g === 0 ? 0.004 : g === 1 ? 0.008 : g === 2 ? 0.014 : 0.02;
    const sway = (Math.sin(jt * (0.7 + q.w * 0.6) + q.ph) + (g >= 2 ? 0.5 * Math.sin(jt * 2.9 + q.ph * 2) : 0)) * swAmp * dkS * (1 - burnK);
    const droop = burnK * q.h * 0.45;
    const [gx, gy] = toPx(q.x, q.y), [bx, by] = toPx(q.x + sway, q.y + (q.h - droop) * grow);
    const lw = Math.max(0.8, 2.6 * s * dkS);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 茎
    const stemC = burnK > 0.3 ? '#0b0806' : g === 0 ? '#1d2a12' : g === 1 ? '#14160a' : g === 2 ? '#1c0f1a' : '#06100e';
    ctx.strokeStyle = stemC; ctx.lineWidth = lw * (g >= 2 ? 0.75 : 1);
    if (g < 2) {
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 7 * s * dkS * (g === 1 ? -1 : 1), (gy + by) / 2, bx, by + r * 0.95); ctx.stroke();
    } else {
      // 関節のある茎（指か、虫の脚のように折れ曲がる）
      const n = g === 2 ? 3 : 4; let px0 = gx, py0 = gy;
      ctx.beginPath(); ctx.moveTo(gx, gy);
      for (let k = 1; k <= n; k++) { const u = k / n, kx = lerp(gx, bx, u) + (k < n ? Math.sin(q.ph * 3 + k * 2.1 + jt * 0.6) * r * 0.55 : 0), ky = lerp(gy, by + r * 0.95, u); ctx.lineTo(kx, ky); if (k < n && lw > 1) { ctx.save(); ctx.fillStyle = stemC; ctx.beginPath(); ctx.arc(kx, ky, lw * 1.1, 0, TAU); ctx.fill(); ctx.restore(); ctx.moveTo(kx, ky); } px0 = kx; py0 = ky; }
      ctx.stroke(); void px0; void py0;
    }
    ctx.strokeStyle = lsCol(g, 0.3 * (1 - burnK)); ctx.lineWidth = Math.max(0.5, lw * 0.35); ctx.beginPath(); ctx.moveTo(gx + lw * 0.3, gy); ctx.quadraticCurveTo(gx + 7.8 * s * dkS, (gy + by) / 2, bx + lw * 0.3, by + r * 0.95); ctx.stroke();
    // 葉：代ごとに、ちぎれ、とがり、最後は細い毛のような手になる
    for (const sg of [-1, 1]) {
      const lx = gx + (bx - gx) * 0.42, ly = gy + (by - gy) * 0.42, ll = (10 + 5 * q.w) * s * dkS * grow * (1 - 0.5 * burnK);
      if (g === 0 || g === 1) {
        const lg = ctx.createLinearGradient(lx, ly, lx + sg * ll, ly - ll * 0.5); lg.addColorStop(0, burnK > 0.3 ? '#0a0705' : g ? '#151508' : '#16220e'); lg.addColorStop(1, burnK > 0.3 ? 'rgba(30,20,14,.9)' : g ? 'rgba(110,120,30,.85)' : 'rgba(120,90,40,.9)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(lx, ly);
        if (g === 1) { ctx.quadraticCurveTo(lx + sg * ll * 0.4, ly + ll * 0.1, lx + sg * ll * 0.9, ly + ll * 0.55); ctx.lineTo(lx + sg * ll * 0.55, ly + ll * 0.25); ctx.lineTo(lx + sg * ll * 0.6, ly + ll * 0.5); ctx.quadraticCurveTo(lx + sg * ll * 0.2, ly + ll * 0.3, lx, ly); }
        else { ctx.quadraticCurveTo(lx + sg * ll * 0.5, ly - ll * 0.75, lx + sg * ll, ly - ll * 0.45); ctx.quadraticCurveTo(lx + sg * ll * 0.45, ly - ll * 0.05, lx, ly); }
        ctx.fill();
      } else {
        ctx.strokeStyle = g === 2 ? 'rgba(70,30,60,.9)' : 'rgba(20,40,36,.95)'; ctx.lineWidth = Math.max(0.5, lw * 0.4);
        for (let k = 0; k < (g === 2 ? 3 : 2); k++) { const ky = ly - k * ll * 0.35, tw = Math.sin(jt * 1.3 + k + q.ph) * ll * 0.2; ctx.beginPath(); ctx.moveTo(lx, ky); ctx.lineTo(lx + sg * ll * 0.55, ky - ll * 0.1 + tw); ctx.lineTo(lx + sg * ll * (g === 3 ? 1.2 : 0.95), ky + ll * (g === 3 ? 0.6 : 0.15) + tw); ctx.stroke(); }
      }
    }
    // 電球の光のにじみ
    const lit = (0.92 + 0.05 * Math.sin(T * 1.7 + q.w * 9)) * (1 - burnK);
    if (lit > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(bx, by, 0, bx, by, r * 3.6); hg.addColorStop(0, lsCol(g, 0.26 * lit)); hg.addColorStop(0.35, lsCol(g, 0.08 * lit, 0.8)); hg.addColorStop(1, lsCol(g, 0, 0.6));
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(bx, by, r * 3.6, 0, TAU); ctx.fill(); ctx.restore();
    }
    // ガラス：代ごとに形が変わる（梨形 → ひびの入った梨形 → ふくれた袋 → 細長くゆがんだ殻）
    const cy = by - r * 0.12, R0 = r * 0.9;
    const glass = () => {
      ctx.beginPath();
      if (g === 2) { const n = 22; for (let i = 0; i <= n; i++) { const an = (i / n) * TAU, rr = R0 * (1 + 0.14 * Math.sin(an * 3 + q.ph) + 0.08 * Math.sin(an * 5 + T * 0.8 + q.ph)), x = bx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * 1.05; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }
      else if (g === 3) { ctx.ellipse(bx, cy - r * 0.15, R0 * 0.95, R0 * 1.3, Math.sin(jt * 0.5 + q.ph) * 0.12, 0, TAU); }
      else { const a0 = 0.62; ctx.arc(bx, cy, R0, Math.PI / 2 + a0, Math.PI / 2 - a0 + TAU); ctx.quadraticCurveTo(bx + r * 0.36, by + r * 0.7, bx + r * 0.3, by + r * 0.92); ctx.lineTo(bx - r * 0.3, by + r * 0.92); ctx.quadraticCurveTo(bx - r * 0.36, by + r * 0.7, bx - R0 * Math.sin(a0), cy + R0 * Math.cos(a0)); }
      ctx.closePath();
    };
    const gg = ctx.createRadialGradient(bx, cy + r * 0.1, r * 0.05, bx, cy, R0 * 1.1);
    if (g === 2) { gg.addColorStop(0, `rgba(34,6,32,${0.9})`); gg.addColorStop(0.62, `rgba(70,12,64,${0.86})`); gg.addColorStop(0.86, lsCol(g, 0.5 * lit + 0.08, 0.9)); gg.addColorStop(1, lsCol(g, 0.3 * lit + 0.1, 0.55)); } // 三代目：袋の中は暗く沈み、白い目が浮かぶ（縁だけが紫に光る）
    else { gg.addColorStop(0, lsCol(g, 0.55 * lit + 0.05, 1.05)); gg.addColorStop(0.55, lsCol(g, 0.35 * lit + 0.05, 0.75)); gg.addColorStop(1, `rgba(60,50,40,${0.5 + 0.3 * burnK})`); }
    glass(); ctx.fillStyle = gg; ctx.fill();
    // 目玉（ガラスの中に浮かぶ）。目はひとつずつ、ばらばらに動く
    if (g === 2 && q.n > 1) {
      // 三代目：ふくれた袋の中に、大きな目がひとつと、小さな目が二つ三つ。どれも勝手な方を見る
      const m = clamp(q.n - 1, 2, 3);
      lsEye(ctx, bx - Math.cos(q.ph) * R0 * 0.1, cy + R0 * 0.05, R0 * 0.44, lsEyeSt(q, 0), g, 1, burnK, 0);
      for (let k = 0; k < m; k++) { const an = q.ph + (k / m) * TAU + 0.5, ex = bx + Math.cos(an) * R0 * 0.62, ey = cy + Math.sin(an) * R0 * 0.6; lsEye(ctx, ex, ey, R0 * 0.3, lsEyeSt(q, k + 1), g, 1, burnK, 0); }
    } else lsEye(ctx, bx, g === 3 ? cy - r * 0.15 : cy, R0 * (g === 3 ? 0.88 : 0.7), lsEyeSt(q, 0), g, 1, burnK, g === 3 ? Math.sin(jt * 0.5 + q.ph) * 0.12 : 0);
    // ガラスの縁と、ひび
    glass(); ctx.strokeStyle = g === 3 ? 'rgba(150,255,230,.35)' : 'rgba(255,220,170,.3)'; ctx.lineWidth = Math.max(0.6, r * 0.05); ctx.stroke();
    if (g >= 1 && r > 6) { ctx.strokeStyle = 'rgba(235,240,230,.45)'; ctx.lineWidth = Math.max(0.5, r * 0.03); ctx.beginPath(); const a1 = hsh(q.id, 3) * TAU; ctx.moveTo(bx + Math.cos(a1) * R0, cy + Math.sin(a1) * R0); ctx.lineTo(bx + Math.cos(a1 + 0.3) * R0 * 0.55, cy + Math.sin(a1 + 0.3) * R0 * 0.55); ctx.lineTo(bx + Math.cos(a1 - 0.2) * R0 * 0.3, cy + Math.sin(a1 - 0.2) * R0 * 0.3); ctx.stroke(); }
    // 口金（最後の代は、口金から虫の脚のようなとげが二本）
    const ny = g === 3 ? cy + R0 * 1.2 : by + r * 0.9, nh = r * 0.42, nw = r * 0.6;
    const bg = ctx.createLinearGradient(bx - nw / 2, 0, bx + nw / 2, 0);
    bg.addColorStop(0, '#2a1d0e'); bg.addColorStop(0.45, g >= 2 ? '#7a6a6a' : '#c8a868'); bg.addColorStop(1, '#1c130a');
    ctx.fillStyle = bg; ctx.fillRect(bx - nw / 2, ny, nw, nh);
    if (g === 3) { ctx.strokeStyle = '#050807'; ctx.lineWidth = Math.max(0.7, lw * 0.6); for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx + sg * nw * 0.4, ny + nh * 0.3); ctx.lineTo(bx + sg * r * 1.2, ny - r * 0.3 + Math.sin(jt * 2 + sg) * r * 0.15); ctx.lineTo(bx + sg * r * 1.6, ny + r * 0.9); ctx.stroke(); } }
    // 燃えている間：光の粒の塊の炎がまとわりつき、火の粉が上へ舞い上がる
    if (q.burn >= 0 && T - q.burn < 5) {
      const fe = T - q.burn, fa = Math.min(1, fe / 0.6) * (1 - ease((fe - 3) / 2));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(bx, by - r * 0.3, 0, bx, by - r * 0.3, r * 2.2); fg.addColorStop(0, `rgba(255,120,40,${(0.32 * fa).toFixed(3)})`); fg.addColorStop(0.5, `rgba(150,20,10,${(0.16 * fa).toFixed(3)})`); fg.addColorStop(1, 'rgba(60,0,0,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(bx, by - r * 0.3, r * 2.2, 0, TAU); ctx.fill();
      const nE = r > 10 ? 14 : 8;
      for (let k = 0; k < nE; k++) {
        const hk = hsh(q.id + 0.37, k), ph = (T * (0.55 + 0.5 * hsh(k, q.id + 2)) + hk) % 1, fall = 1 - ph;
        const ex = bx + (hk - 0.5) * r * 1.5 * (1 - ph * 0.4) + Math.sin(T * 1.7 + k * 2.3 + q.ph) * r * 0.22 * ph, ey = by + r * 0.5 - ph * r * (2.4 + 1.6 * hsh(k, 7));
        const er = Math.max(0.7, r * (0.05 + 0.07 * hsh(k, 3)) * (0.5 + 0.5 * fall)), ea = fa * fall * (0.5 + 0.5 * hsh(k, 5));
        const cr = ph < 0.3 ? [255, 214, 150] : ph < 0.65 ? [255, 120, 40] : [190, 24, 20];
        ctx.fillStyle = `rgba(${cr[0]},${cr[1]},${cr[2]},${(ea * 0.3).toFixed(3)})`; ctx.beginPath(); ctx.arc(ex, ey, er * 2.4, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(${cr[0]},${cr[1]},${cr[2]},${(ea * 0.9).toFixed(3)})`; ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    // 蛾（はじめの二代だけ）
    if (g <= 1 && lit > 0.3 && r > 5) {
      for (let k = 0; k < (g ? 1 : 2); k++) {
        const ma = T * (2.2 + k * 0.7) + q.w * 20 + k * 3, mx = bx + Math.cos(ma) * r * 2.4, my = by + Math.sin(ma * 1.3) * r * 1.7, fw = 0.55 + 0.45 * Math.abs(Math.sin(T * 14 + k + q.w * 5)), ms = s * dkS;
        ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.sin(ma) * 0.5);
        ctx.fillStyle = 'rgba(235,215,180,.7)';
        for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sg * 2.6 * ms * fw, 0, 2.8 * ms * fw + 0.4, 1.9 * ms + 0.4, sg * 0.4, 0, TAU); ctx.fill(); }
        ctx.fillStyle = 'rgba(60,40,25,.85)'; ctx.fillRect(-0.5 * ms - 0.3, -2 * ms, ms + 0.6, 4 * ms); ctx.restore();
      }
    }
  }
  // 転がる目玉ひとつ（球。瞳の向き d を画面に映す）
  function lsBall(ctx, E) {
    const r = E.r, x = E.x, y = E.y;
    // 落ちて当たった瞬間は、少しつぶれる（下の端を支点に）
    ctx.save(); if (E.sq > 0) { const k = E.sq * (reduce ? 0.3 : 1); ctx.translate(x, y + r); ctx.scale(1 + 0.14 * k, 1 - 0.2 * k); ctx.translate(-x, -(y + r)); }
    const sg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    // 濁った白目：灯のない暗がりで、黄ばんだ灰色にぼんやり浮かぶ
    sg.addColorStop(0, 'rgba(150,146,118,1)'); sg.addColorStop(0.5, 'rgba(104,98,80,1)'); sg.addColorStop(0.88, 'rgba(42,38,36,1)'); sg.addColorStop(1, 'rgba(12,10,12,1)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(60,52,64,.55)'; ctx.lineWidth = Math.max(0.6, r * 0.028);
    for (let k = 0; k < 7; k++) { const an = hsh(k, E.hue * 50) * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); ctx.quadraticCurveTo(x + Math.cos(an + 0.5) * r * 0.6, y + Math.sin(an + 0.5) * r * 0.6, x + Math.cos(an + 0.25) * r * 0.4, y + Math.sin(an + 0.25) * r * 0.4); ctx.stroke(); }
    const d = E.d;
    if (d[2] > -0.3) {
      const ix = x + d[0] * r * 0.78, iy = y - d[1] * r * 0.78, fz = Math.max(0.08, d[2]), ir = r * 0.42;
      const an = Math.atan2(-d[1], d[0]);
      const hueC = LS_COL[Math.floor(E.hue * 4) % 4];
      ctx.save(); ctx.translate(ix, iy); ctx.rotate(an);
      const ig = ctx.createRadialGradient(0, 0, ir * 0.1, 0, 0, ir); ig.addColorStop(0, `rgba(${Math.round(hueC[0] * 0.7)},${Math.round(hueC[1] * 0.7)},${Math.round(hueC[2] * 0.7)},1)`); ig.addColorStop(0.85, `rgba(${hueC[0] >> 2},${hueC[1] >> 2},${hueC[2] >> 2},1)`); ig.addColorStop(1, 'rgba(8,6,8,1)');
      ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(0, 0, ir * fz, ir, 0, 0, TAU); ctx.fill();
      const pk = LS.ph === 'eyes' ? 0.55 : 0.3; // 止まってこちらを見ると、瞳がきゅっと細くなる
      ctx.fillStyle = '#030203'; ctx.beginPath(); ctx.ellipse(0, 0, ir * pk * fz, ir * pk, 0, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,240,.45)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.08, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // 下の影
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.8, r * 0.16, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // アーチが崩れるとき：かけらが落ち、灰色の土ぼこりが立つ（アーチの位置は絵の層と同じ計算）
  function lsDebris(ctx) {
    if (LS.ph !== 'collapse' && LS.ph !== 'empty') return;
    const e = LS.ph === 'collapse' ? T - LS.t0 : LS_DUR.collapse + T - LS.t0, sk = 1 / (1 + LS.sink * 0.7), yb = lerp(0.066, -0.07, sk), S = 0.27 * sk;
    const [ax, ay] = toPx(0, yb), sh = S * H();
    ctx.save();
    for (let i = 0; i < 46; i++) {
      const t0 = hsh(i, 7) * 4, te = e - t0; if (te < 0 || te > 3.5) continue;
      const fx0 = ax + (hsh(i, 8) - 0.5) * sh * 0.8, fy0 = ay - sh * (0.2 + 0.85 * hsh(i, 9)), g = sh * 2.2;
      const yy = Math.min(ay + sh * 0.02, fy0 + 0.5 * g * te * te), xx = fx0 + (hsh(i, 10) - 0.5) * sh * 0.3 * te, sz = Math.max(1, sh * (0.025 + 0.04 * hsh(i, 11)));
      ctx.fillStyle = `rgba(30,24,20,${(1 - ease((te - 2.5) / 1)).toFixed(3)})`; ctx.save(); ctx.translate(xx, yy); ctx.rotate(te * (hsh(i, 12) - 0.5) * 6); ctx.fillRect(-sz, -sz * 0.4, sz * 2, sz * 0.8); ctx.restore();
    }
    for (let i = 0; i < 9; i++) {
      const te = e - 0.6 - i * 0.45; if (te < 0) continue;
      const a = 0.22 * (1 - ease(te / 6)), rr = sh * (0.25 + 0.5 * ease(te / 4)) * (0.7 + 0.6 * hsh(i, 3)), dx = (hsh(i, 4) - 0.5) * sh * 1.4 + (hsh(i, 5) - 0.5) * te * sh * 0.3;
      if (a <= 0) continue;
      const dg = ctx.createRadialGradient(ax + dx, ay - rr * 0.4, 0, ax + dx, ay - rr * 0.4, rr); dg.addColorStop(0, `rgba(120,118,112,${a})`); dg.addColorStop(1, 'rgba(120,118,112,0)');
      ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(ax + dx, ay - rr * 0.4, rr, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function lsDraw(ctx, top) {
    if (!top) { const s = pts.filter((q) => q.g !== undefined).sort((a, b) => b.y - a.y); for (const q of s) lsFlower(ctx, q); lsDebris(ctx); return; }
    // 積もった目玉は下から順に重ね、落ちてくる目玉はいちばん手前に
    if (LS.eyes.length) { const es = LS.eyes.slice().sort((a, b) => (a.land < 0) - (b.land < 0) || b.ty - a.ty || a.r - b.r); for (const E of es) lsBall(ctx, E); }
    // 最後の暗さ（目玉の上にかぶさる。目は、暗がりの中でもうっすら見えている）
    if (LP.dk > 0) { ctx.fillStyle = `rgba(2,1,3,${(LP.dk * 0.95).toFixed(3)})`; ctx.fillRect(0, 0, W(), H()); }
    // 仕上げの層が使えないときの炎（2D で、下から赤く）
    if (!POST.on && LP.fi > 0.01) {
      const g2 = ctx.createLinearGradient(0, H(), 0, H() * (1 - LP.fi * 1.3));
      g2.addColorStop(0, `rgba(255,160,40,${0.85 * LP.fi})`); g2.addColorStop(0.5, `rgba(200,40,10,${0.7 * LP.fi})`); g2.addColorStop(1, 'rgba(80,0,0,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W(), H());
    }
  }
  function stepNew(dt) {
    {
      lsStep(dt); // 目玉の花・燃える庭の流れ
      if (LS.ph === 'calm' && LS.gen <= 1 && lsAlive() >= 10 && !NW.shadow && Math.random() < dt * 0.04) NW.shadow = { x: R(-0.4, 0.4) * Math.min(asp(), 1.6), t0: T };
      if (NW.shadow && NW.shadow.gone && T - NW.shadow.gone > 3) NW.shadow = null;
    }
  }
  function drawNew(ctx) {

    lsDraw(ctx, false); // 目玉のある電球の花
    if (NW.shadow) {
      // 背の高い細い影：輪郭が少しにじみ、ほんのわずかに揺れる
      const sh = NW.shadow, a = sh.gone ? 1 - ease((T - sh.gone) / 1.5) : ease((T - sh.t0) / 8) * 0.78, [x, y] = toPx(sh.x, 0.05), h = H() * 0.4, sw = Math.sin(T * 0.4) * h * 0.012;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#010102'; ctx.strokeStyle = '#010102'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = h * 0.04;
      ctx.beginPath(); ctx.moveTo(x - h * 0.045, y); ctx.quadraticCurveTo(x - h * 0.03 + sw, y - h * 0.45, x - h * 0.03 + sw * 2, y - h * 0.8); ctx.lineTo(x + h * 0.03 + sw * 2, y - h * 0.8); ctx.quadraticCurveTo(x + h * 0.03 + sw, y - h * 0.45, x + h * 0.045, y); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + sw * 2.3, y - h * 0.86, h * 0.04, h * 0.062, 0, 0, TAU); ctx.fill();
      ctx.lineWidth = h * 0.014; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - h * 0.032 + sw * 2, y - h * 0.74); ctx.quadraticCurveTo(x - h * 0.07, y - h * 0.5, x - h * 0.06, y - h * 0.22); ctx.moveTo(x + h * 0.032 + sw * 2, y - h * 0.74); ctx.quadraticCurveTo(x + h * 0.07, y - h * 0.5, x + h * 0.06, y - h * 0.22); ctx.stroke();
      ctx.restore();
    }
    lsDraw(ctx, true); // 最後の転がる目玉と暗さ
  }
  function actNew(x, y, px, py) {
    {
      if (NW.shadow && !NW.shadow.gone && Math.abs(x - NW.shadow.x) < 0.12) { NW.shadow.gone = T; return; }
      lsTap(x, y, px, py);
    }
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
    gl.uniform1f(U.uB, 0.5 + 0.5 * Math.sin((T * Math.PI * 2) / 10));
    gl.uniform1f(U.uM, ((WN.mood)));
    gl.uniform1f(U.uX, uX);
    gl.uniform1f(U.uY, uY);
    PBUF.fill(0);
    let nP = Math.min(pts.length, 24);
    {
      // 灯っている花だけを、灯りの強さと茎の高さで渡す（燃えた花の灯は消えていく）
      const lit = pts.filter((q) => !q.dead && (q.burn < 0 || T - q.burn < 2.5)).slice(-24); nP = lit.length;
      lit.forEach((q, i) => { const gr = ease((T - q.t0) / 3), k = gr * (q.burn >= 0 ? 1 - ease((T - q.burn) / 2.5) : 1); PBUF[i * 4] = q.x; PBUF[i * 4 + 1] = q.y; PBUF[i * 4 + 2] = T - 3 * k; PBUF[i * 4 + 3] = q.h * gr; });
    }
    gl.uniform4fv(U.uP, PBUF);
    gl.uniform1i(U.uN, nP);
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
    const a = Math.min(asp(), 1.7);
    if (NEW_W.has(WORK)) { const px = R(W() * 0.15, W() * 0.85), py = R(H() * ((0.55)), H() * 0.85), [x, y] = toP(px, py); actNew(x, y, px, py); }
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
  $('restart').addEventListener('click', () => { if (SEA.ending) return; seed(); if (paused) { T = (12); warm(); render(); } });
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
    if (NEW_W.has(WORK)) { pts = []; NW.shadow = null; NW.presses = 0; NW.walk = NW.target = 0; NW.steps = 0; uX = 0; lsSeed(); }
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
      if (reduce) { T = (12); warm(); setPaused(true); render(); } else { setPaused(false); }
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
