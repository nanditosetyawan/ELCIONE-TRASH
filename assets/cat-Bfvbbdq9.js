// Port web dari brocketdesign/cat-cursor (Pose.swift, Rig.swift, Renderer.swift, Follower.swift)
// Kucing digambar shader SDF yang sama, pose dan movement sama.
const clamp01=x=>Math.min(Math.max(x,0),1), mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{const t=clamp01(x);return t*t*(3-2*t)};
const frac=x=>x-Math.floor(x);
const wrapAngle=a=>{let x=a%(2*Math.PI);if(x>Math.PI)x-=2*Math.PI;if(x<-Math.PI)x+=2*Math.PI;return x};
const V3=(x=0,y=0,z=0)=>[x,y,z];
const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul3=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const norm3=a=>{const l=Math.hypot(...a)||1;return mul3(a,1/l)};
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

// Pose: urutan field sama seperti Pose.swift
const FIELDS=['hip','chest','head','fl','fr','hl','hr','tailBase','headYaw','headPitch','headRoll','earBack','tailUp','tailCurl','tailSide','tailSideCurl','rollX','rollY','lift','hipR','chestR','eyeOpen','mouth','tuck','squash','tailWave'];
function basePose(){return{hip:V3(-17,0,33),chest:V3(11,0,34),head:V3(23,0,58),fl:V3(13,7,5),fr:V3(13,-7,5),hl:V3(-20,7.5,5),hr:V3(-20,-7.5,5),tailBase:V3(-11,0,7),headYaw:0,headPitch:0.24,headRoll:0,earBack:0,tailUp:0.98,tailCurl:0.135,tailSide:0,tailSideCurl:0,rollX:0,rollY:0,lift:0,hipR:14.5,chestR:13.5,eyeOpen:1,mouth:0,tuck:0,squash:0,tailWave:0.1}}
function flatPose(p){const o=[];for(const f of FIELDS){const v=p[f];if(Array.isArray(v))o.push(...v);else o.push(v)}return o}
function unflatPose(o){const p={};let i=0;for(const f of FIELDS){if(['hip','chest','head','fl','fr','hl','hr','tailBase'].includes(f)){p[f]=[o[i],o[i+1],o[i+2]];i+=3}else p[f]=o[i++]}return p}
const SPEED=(()=>{const p=basePose();const feet=[1.5,1.5,1.5],one=[1,1,1];p.hip=one;p.chest=one;p.head=[0.82,0.82,0.82];p.fl=feet;p.fr=feet;p.hl=feet;p.hr=feet;p.tailBase=one;p.headYaw=0.8;p.headPitch=0.8;p.headRoll=0.7;p.earBack=0.95;p.tailUp=0.55;p.tailCurl=0.42;p.tailSide=0.5;p.tailSideCurl=0.4;p.rollX=0.8;p.rollY=0.8;p.lift=1;p.hipR=1;p.chestR=1;p.eyeOpen=2;p.mouth=1.4;p.tuck=1.2;p.squash=0.9;p.tailWave=0.6;return flatPose(p)})();
const CALM=(()=>{const p=basePose();const feet=[1,1,1],body=[0.68,0.68,0.68];p.hip=body;p.chest=body;p.head=[0.55,0.55,0.55];p.fl=feet;p.fr=feet;p.hl=feet;p.hr=feet;p.tailBase=[1,1,1];p.headYaw=0.6;p.headPitch=0.5;p.headRoll=0.5;p.earBack=0.35;p.tailUp=0.75;p.tailCurl=0.7;p.tailSide=0.5;p.tailSideCurl=0.55;p.rollX=0.8;p.rollY=1;p.lift=0.8;p.hipR=0.6;p.chestR=0.6;p.eyeOpen=1;p.mouth=0.7;p.tuck=1;p.squash=0.34;p.tailWave=1;return flatPose(p)})();

class Animator{
  constructor(){this.act='idle';this.t=0;this.time=0;this.pose=basePose();this.motion=new Array(flatPose(this.pose).length).fill(0);this.turnRate=0;this.push=0;this.heading=-2.3;this.phase=0;this.gait=1.3;this.held=false;this.blinkAt=2;this.twitchAt=3;this.rollAngle=0;this.rollSpeed=5;this.loudness=0.7;this.toy='yarn';this.toyTime=0;this.toyShow=0}
  get duration(){return{leftPaw:0.42,rightPaw:0.42,bothPaws:0.5,fall:2.6,purr:2,stretch:1.3,wake:0.9,meow:1.1}[this.act]??null}
  get finished(){return this.duration!=null&&this.t>=this.duration}
  play(a,restart=false){if(a===this.act&&!restart)return;this.act=a;this.t=0;if(a==='roll')this.rollAngle=0;if(a==='play')this.toy=['yarn','mouse','feather','fish'][Math.floor(Math.random()*4)]}
  get eyes(){if(this.act==='sleep')return this.t>0.8?2:0;if(this.act==='purr'||this.act==='meow')return 1;if(this.act==='fall')return 3;if(this.act==='wake')return this.t<0.55?2:0;if(this.act==='stretch')return this.t>0.35&&this.t<0.95?2:0;return 0}
  get spin(){if(this.act==='purr')return smooth(this.t/2)*2*Math.PI;if(this.act==='fall')return smooth(this.t/0.8)*4*Math.PI;return 0}
  step(dt){
    this.time+=dt;const d=this.duration;
    if(this.held&&['leftPaw','rightPaw','bothPaws'].includes(this.act)&&this.t>0.16)this.t=0.16;else this.t+=dt;
    if(d!=null&&this.t>d)this.t=d;
    this.phase=frac(this.phase+this.gait*dt);if(this.act==='roll')this.rollAngle+=this.rollSpeed*dt;if(this.act==='play')this.toyTime=this.t;this.toyShow+=((this.act==='play'?1:0)-this.toyShow)*(1-Math.exp(-(this.act==='play'?9:16)*dt));
    if(this.time>this.blinkAt+0.16)this.blinkAt=this.time+1.8+Math.random()*2.7;
    if(this.time>this.twitchAt+0.25)this.twitchAt=this.time+2.5+Math.random()*3.5;
    let rate=19;
    if(['leftPaw','rightPaw','bothPaws'].includes(this.act))rate=46;
    else if(['walk','run','drag','roll'].includes(this.act))rate=34;
    else if(['sleep','sit','loading'].includes(this.act))rate=11;else if(this.act==='play')rate=24;
    const goal=flatPose(this.target()),x=flatPose(this.pose),u=this.motion;
    const steps=Math.max(1,Math.ceil(dt*240)),h=Math.min(dt,0.05)/steps;
    for(let i=0;i<x.length;i++){const w=rate*SPEED[i];for(let s=0;s<steps;s++){u[i]=(u[i]+w*w*h*(goal[i]-x[i]))/(1+2*CALM[i]*w*h);x[i]+=u[i]*h}}
    this.pose=unflatPose(x);if(this.act==='roll'){this.pose.rollY=this.rollAngle}
    const p=this.pose;
    p.squash=Math.max(-0.22,Math.min(0.2,p.squash));p.eyeOpen=clamp01(p.eyeOpen);p.mouth=Math.max(0,p.mouth);p.tuck=clamp01(p.tuck);
    p.earBack=Math.max(-0.15,Math.min(1,p.earBack));p.tailUp=Math.max(-0.35,p.tailUp);p.tailCurl=Math.max(-0.12,p.tailCurl);
  }
  foot(p,amp,lift){p=frac(p);if(p<0.55)return V3(amp*(1-2*p/0.55),0,0);const q=(p-0.55)/0.45;return V3(amp*(-1+2*smooth(q)),0,lift*Math.sin(Math.PI*q))}
  walk(p){const a=11,w=this.phase*2*Math.PI;
    p.fl=add3(p.fl,this.foot(this.phase,a,8));p.hr=add3(p.hr,this.foot(this.phase+0.08,a,7));p.fr=add3(p.fr,this.foot(this.phase+0.5,a,8));p.hl=add3(p.hl,this.foot(this.phase+0.58,a,7));
    const bob=Math.sin(w*2)*1.6;p.hip[2]+=bob;p.chest[2]-=bob*0.6;p.head[2]-=bob*0.5;p.head[0]+=Math.sin(w*2+0.6)*0.9;
    p.hip[1]=Math.sin(w)*1.2;p.chest[1]=-Math.sin(w);
    p.tailUp=0.95+Math.sin(w*2)*0.07;p.tailSide=Math.sin(w)*0.32;p.tailCurl=0.15;p.tailWave=0.14;p.squash=Math.sin(w*2+0.5)*0.022;p.headRoll=Math.sin(w)*0.045}
  run(p){const w=this.phase*2*Math.PI,s=Math.sin(w),c=Math.cos(w);
    p.hip=V3(-18-s*4,0,29+c*4);p.chest=V3(12+s*4,0,30-c*3);p.head=V3(27+s*3,0,50-c*2.5);p.lift=Math.max(0,s)*7;
    p.fl=V3(14+s*20,6,5+Math.max(0,c)*9);p.fr=V3(14+Math.sin(w-0.5)*20,-6,5+Math.max(0,Math.cos(w-0.5))*9);
    p.hl=V3(-17-s*19,6.5,5+Math.max(0,-c)*7);p.hr=V3(-17-Math.sin(w-0.4)*19,-6.5,5+Math.max(0,-Math.cos(w-0.4))*7);
    p.squash=s*0.05;p.tailUp=0.6+c*0.2;p.tailCurl=0.07+s*0.05;p.tailWave=0.16;p.earBack=0.35;p.hipR=13.5;p.chestR=12.5}
  sit(p){const b=Math.sin(this.time*2.1);
    p.hip=V3(-8,0,17);p.chest=V3(4,0,38+b*0.5);p.head=V3(9,0,63+b*0.8);p.hipR=18.5+b*0.2;p.chestR=14.5;
    p.fl=V3(12,5,5);p.fr=V3(12,-5,5);p.hl=V3(5,11,5);p.hr=V3(5,-11,5);
    p.tailBase=V3(-13,0,-10);p.tailUp=-0.1;p.tailCurl=0.07+Math.max(0,Math.sin(this.time*1.3))*0.09;
    p.tailSide=0.85+Math.sin(this.time*0.9)*0.12;p.tailSideCurl=0.25+Math.sin(this.time*0.9-0.8)*0.07;p.tailWave=0}
  loaf(p){const b=Math.sin(this.time*1.6);
    p.hip=V3(-12,0,15+b*0.5);p.chest=V3(6,0,14);p.head=V3(17,3,20+b*0.5);p.hipR=16+b*0.5;p.chestR=14;
    p.fl=V3(14,7,5);p.fr=V3(14,-7,5);p.hl=V3(-6,11,5);p.hr=V3(-6,-11,5);
    p.headPitch=0.1;p.headRoll=0.13;p.tailBase=V3(-13,0,-9);p.tailUp=0;p.tailCurl=0;p.tailSide=1;p.tailSideCurl=0.42;p.tailWave=0}
  target(){
    const p=basePose(),breathe=Math.sin(this.time*2.4),act=this.act,t=this.t;
    if(['idle','purr','meow','leftPaw','rightPaw','bothPaws'].includes(act)){
      p.head[2]+=breathe*0.7;p.chest[2]+=breathe*0.4;
      p.tailUp+=Math.sin(this.time*1.7)*0.14;p.tailCurl+=Math.sin(this.time*1.7-0.9)*0.1;p.tailSide=Math.sin(this.time*1.1)*0.3;
    }
    if(act==='walk')this.walk(p);
    if(act==='drag'){this.walk(p);const hl=p.hl,hr=p.hr;
      p.hip=V3(-14,0,37);p.chest=V3(15,0,19);p.head=V3(24,0,34);p.headPitch=0.2;p.fl=V3(35,6,5);p.fr=V3(35,-6,5);p.tailUp=1.2;p.tailCurl=0.1;
      p.hl=hl;p.hr=hr;p.hip=V3(-13,0,35);p.chest=V3(15,0,24);p.head=V3(25,0,41);p.fl=V3(32,5,7);p.fr=V3(32,-5,7)}
    if(act==='run')this.run(p);
    if(act==='sit')this.sit(p);
    if(act==='loading'){this.sit(p);p.headRoll=Math.sin(this.time*2.6)*0.2;p.head[1]=-Math.sin(this.time*2.6)*2.5}
    if(act==='stretch'&&t<1.1){p.hip=V3(-14,0,37);p.chest=V3(15,0,19);p.head=V3(24,0,34);p.headPitch=0.2;p.fl=V3(35,6,5);p.fr=V3(35,-6,5);p.tailUp=1.2+Math.sin(this.time*6)*0.1;p.tailCurl=0.1}
    if(act==='roll'){p.hip=V3(-6,0,21);p.chest=V3(6,0,23);p.head=V3(9,0,27);p.hipR=18.5;p.chestR=18;p.fl=V3(12,5,11);p.fr=V3(12,-5,11);p.hl=V3(3,7,7);p.hr=V3(3,-7,7);p.headPitch=-0.7;p.earBack=0.8;p.tuck=1;p.tailBase=V3(-13,0,-4);p.tailUp=-1.2;p.tailCurl=0.62;p.tailWave=0;p.rollY=this.rollAngle}
    if(act==='fall'){p.tailUp=0.5;
      if(t<0.8){this.run(p);p.head[2]+=4}
      else if(t<2.15){const kk=Math.sin(this.time*9)*1.5;p.rollX=Math.PI*0.9;p.lift=2;p.hip=V3(-16,0,33);p.chest=V3(12,0,34);p.head=V3(34,0,37);p.headPitch=-0.85;p.headYaw=0.35*(Math.cos(this.heading)<=0?1:-1);p.fl=V3(14+kk,8,1);p.fr=V3(10-kk,-8,1);p.hl=V3(-20-kk,8,1);p.hr=V3(-16+kk,-8,1);p.tailUp=0;p.tailCurl=0.02}
      else{this.loaf(p);p.head[2]+=8}}
    if(act==='play')toyPose(p,this.toy,t);
    if(act==='meow'){const kk=smooth(t/0.12)*(1-smooth((t-0.8)/0.25));p.squash=0.07*kk;p.headPitch=0.24+0.3*kk;p.head[2]+=3*kk;p.mouth=kk;p.earBack=0.35*kk}
    if(act==='purr'){p.head[1]=Math.sin(this.time*40)*0.5;p.hip[1]=-Math.sin(this.time*40)*0.5;p.headPitch=0.22;
      p.fl=add3(p.fl,this.foot(this.phase,3,4));p.hr=add3(p.hr,this.foot(this.phase,3,4));p.fr=add3(p.fr,this.foot(this.phase+0.5,3,4));p.hl=add3(p.hl,this.foot(this.phase+0.5,3,4))}
    if(act==='sleep'){if(t<0.45)this.sit(p);else this.loaf(p)}
    if(act==='wake'){if(t>=0.12&&t<0.65){p.hip=V3(-14,0,37);p.chest=V3(15,0,19);p.head=V3(24,0,34);p.headPitch=0.2;p.fl=V3(35,6,5);p.fr=V3(35,-6,5);p.tailUp=1.2;p.tailCurl=0.1}else if(t<0.12)this.loaf(p)}
    if(['leftPaw','rightPaw','bothPaws'].includes(act)){
      const both=act==='bothPaws',hit=0.07;
      if(t<hit){const up=V3(25,0,32);p.squash=0.07;
        if(both){p.lift=9;p.fl=add3(up,V3(4,6,-6));p.fr=add3(up,V3(4,-6,-6));p.chest[2]+=6;p.head[2]+=5}
        else{p.chest[2]+=4;p.head=add3(p.head,V3(-2,0,4));if(act==='leftPaw')p.fl=add3(up,V3(0,7,0));else p.fr=add3(up,V3(0,-7,0))}}
      else if(t<0.3){p.chest=V3(16,0,26);p.head=V3(28,0,45);p.headPitch=0.05;
        if(both||act==='leftPaw')p.fl=V3(32,4,5);
        if(both||act==='rightPaw')p.fr=V3(32,-4,5);
        p.tailUp=1.5;p.squash=both?-0.12:-0.07}
    }
    const look=wrapAngle(-Math.PI/2-this.heading),viewSide=Math.cos(this.heading)<=0?1:-1;
    if(['sit','sleep'].includes(act)){p.headYaw=Math.max(-0.5,Math.min(0.5,look));p.tailSide*=viewSide;p.tailSideCurl*=viewSide}
    if(act==='idle')p.headYaw=Math.max(-0.25,Math.min(0.25,look));
    if(['idle','walk','run'].includes(act)){
      const lean=this.push*6,bend=Math.max(-1,Math.min(1,this.turnRate*0.09));
      p.chest[0]-=lean*0.4;p.head[0]-=lean;p.head[2]-=Math.abs(lean)*0.3;p.hip[2]-=Math.max(0,-lean)*0.6;p.earBack+=Math.max(0,this.push)*0.5;
      p.tailUp-=this.push*0.12;p.tailSide-=bend*0.8;p.tailSideCurl-=bend*0.05;
      p.headYaw+=bend*0.35;p.headRoll-=bend*0.16;p.head[1]+=bend*3;p.hip[1]-=bend*2;
    }
    if(['idle','sit','walk','loading','play'].includes(act)){if(this.time>this.blinkAt)p.eyeOpen=0;if(this.time>this.twitchAt)p.earBack+=0.3}
    return p;
  }
}

// Rig: buildRig dari Rig.swift, khusus kucing
const canvasW=240,canvasH=220,originU=[120,58],camS=0.42,camC=0.9075;
const PART={body:0,neck:1,head:2,foreleg:3,forelow:4,hindleg:5,hindlow:6,paw:7,ear:8,tail:9,acc:10,white:11,muzzle:12};
function buildRig(pose,s,heading,eyes,time,spinner=-1){
  const prims=[];const ch=Math.cos(heading),sh=Math.sin(heading);
  const cxr=Math.cos(pose.rollX),sxr=Math.sin(pose.rollX),cyr=Math.cos(pose.rollY),syr=Math.sin(pose.rollY);
  const rolling=Math.abs(pose.rollX)>0.01||Math.abs(pose.rollY)>0.01;
  function rot(v){if(!rolling)return v;const a=[v[0]*cyr+v[2]*syr,v[1],-v[0]*syr+v[2]*cyr];return[a[0],a[1]*cxr-a[2]*sxr,a[1]*sxr+a[2]*cxr]}
  function world(p){let q=[p[0],p[1],p[2]-23];q=rot(q);q[2]+=23;
    q=[q[0]*(1-pose.squash*0.5),q[1]*(1-pose.squash*0.5),q[2]*(1+pose.squash)+pose.lift];
    return[q[0]*ch-q[1]*sh,q[0]*sh+q[1]*ch,q[2]]}
  function viewDir(d){const q=rot(d);const w=[q[0]*ch-q[1]*sh,q[0]*sh+q[1]*ch,q[2]];return[w[0],w[1]*camS+w[2]*camC,-w[1]*camC+w[2]*camS]}
  function proj(w){return[w[0]+originU[0],w[1]*camS+w[2]*camC+originU[1],-w[1]*camC+w[2]*camS]}
  function ground(w){return[w[0]+w[2]*0.24+originU[0],(w[1]-w[2]*0.02)*camS+originU[1]-1]}
  function add(a,ra,b,rb,part,k,up=V3(0,0,1),t0=0,t1=1,side=0){
    const wa=world(a),wb=world(b),pa=proj(wa),pb=proj(wb),ga=ground(wa),gb=ground(wb),u=viewDir(up);
    prims.push({a:[pa[0],pa[1],pa[2],ra],b:[pb[0],pb[1],pb[2],rb],sh:[ga[0],ga[1],gb[0],gb[1]],up:[u[0],u[1],u[2],k],info:[part,t0,t1,side]});
  }
  const axis=norm3(sub3(pose.chest,pose.hip));
  const dorsal=norm3(add3(V3(-axis[2],0,axis[0]),V3(0,0,0.001)));
  const hr=pose.hipR*s.chub,cr=pose.chestR*s.chub;
  add(pose.hip,hr,pose.chest,cr,PART.body,0,dorsal);
  const cyaw=Math.cos(pose.headYaw),syaw=Math.sin(pose.headYaw),cp=Math.cos(pose.headPitch),sp=Math.sin(pose.headPitch),cr2=Math.cos(pose.headRoll),sr=Math.sin(pose.headRoll);
  const F=V3(cyaw*cp,syaw*cp,sp),L0=V3(-syaw,cyaw,0),U0=cross3(F,L0);
  const L=add3(mul3(L0,cr2),mul3(U0,sr)),U=sub3(mul3(U0,cr2),mul3(L0,sr));
  const hs=s.head*1.1;
  const H=(f,l,u)=>add3(pose.head,mul3(add3(add3(mul3(F,f),mul3(L,l)),mul3(U,u)),hs));
  const neckEnd=mix3(pose.chest,pose.head,0.6);
  add(pose.chest,cr*0.92,neckEnd,13*hs,PART.neck,9,dorsal);
  const R=19*hs;
  add(H(-1.5,0,2),18*hs,H(3,0,-3),16*hs,PART.head,8,U);
  if(s.animal==='fox'||s.animal==='dog')add(H(8,0,-6),10*hs,H(s.animal==='fox'?23:19,0,-7),(s.animal==='fox'?3.2:7)*hs,PART.muzzle,5,U);
  if(s.animal==='bear')add(H(8,0,-6),9*hs,H(15,0,-6),7*hs,PART.muzzle,3,U);
  const e=s.ears,back=pose.earBack;
  for(const side of[1,-1]){
    if(s.animal==='bunny'){
      const flop=0.12+back*0.7;
      const mid=H(-3-18*flop,side*9,12+22*e),tip=H(-4-46*flop,side*(11+6*flop),10+46*e*(1-flop*0.5));
      add(H(-1,side*7,11),6,mid,7.2,PART.ear,5,F,0,0.5,side);
      add(mid,7.2,tip,3.6,PART.ear,3,F,0.5,1,side);
    }else if(s.animal==='bear'){
      add(H(-2,side*12,12),7*e,H(-3-4*back,side*14,17),7*e,PART.ear,2,F,0,1,side);
    }else if(s.animal==='dog'){
      add(H(-2,side*13,12),6,H(-3-6*back,side*20,6),7.5*e,PART.ear,3,F,0,0.5,side);
      add(H(-3-6*back,side*20,6),7.5*e,H(-2-12*back,side*21,6-15*e),6*e,PART.ear,2,F,0.5,1,side);
    }else{
      const tall=(24-6*back)*e*(1-pose.tuck*0.55);
      const mid=H(-2.5-4*back,side*(11+2*back),9+tall*0.5),tip=H(-4-11*back,side*(13+6*back),9+tall);
      add(H(-2,side*9,7),10.5,mid,6.9,PART.ear,6,F,0,0.5,side);
      add(mid,6.9,tip,1.5+pose.tuck*3,PART.ear,5,F,0.5,1,side);
    }
  }
  function leg(root,paw,front){
    const bend=front?-2:4;
    const knee=add3(mix3(root,paw,0.52),V3(bend,0,0));
    const foot=add3(paw,V3(3.2,0,0));
    add(root,front?8:9.4,knee,6.7,front?PART.foreleg:PART.hindleg,6,V3(0,0,1),0,0.5);
    add(knee,6.7,paw,6,front?PART.forelow:PART.hindlow,4,V3(0,0,1),0.5,1);
    add(paw,6.2,foot,6,PART.paw,2);
  }
  leg(add3(pose.chest,V3(0,6,-3)),pose.fl,true);leg(add3(pose.chest,V3(0,-6,-3)),pose.fr,true);
  leg(add3(pose.hip,V3(-1,7,-3)),pose.hl,false);leg(add3(pose.hip,V3(-1,-7,-3)),pose.hr,false);
  let tp=add3(pose.hip,pose.tailBase),el=pose.tailUp,sd=pose.tailSide;
  if(s.animal==='bunny'||s.animal==='bear'){
    const nn=add3(pose.hip,V3(-hr*0.95,0,4));
    add(nn,7*s.tail,add3(nn,V3(-1,0,1)),7*s.tail,s.animal==='bunny'?PART.white:PART.tail,1);
    tp=null;
  }
  const n=18,seg=60*s.tail*(1-pose.tuck*0.55)/n;
  for(let i=0;tp&&i<n;i++){
    const dir=V3(-Math.cos(el)*Math.cos(sd),Math.cos(el)*Math.sin(sd),Math.sin(el));
    let q=add3(tp,mul3(dir,seg));q[2]=Math.max(q[2],4.5);
    const t0=i/n,t1=(i+1)/n;
    const rad=t=>(5.2-2.2*t)+(s.fluff-1)*4.2*Math.sin(Math.PI*Math.min(1,0.12+t*0.86))+(t===0?0.8:0);
    add(tp,rad(t0),q,rad(t1),PART.tail,i===0?7:1.5,V3(-1,0,0),t0,t1);
    tp=q;
    const u=i/(n-1),share=7/n*(0.55+0.9*u);
    el+=pose.tailCurl*1.16*share;sd+=(pose.tailSideCurl+pose.tailWave*Math.sin(time*3.2-u*3.4))*share;
  }
  // Accessories
  if(s.accessory==='collar'||s.accessory==='bow'){
    const n=mix3(pose.chest,pose.head,0.42),f=norm3(sub3(pose.head,pose.chest));
    const fw=norm3(add3(V3(f[2],0,-f[0]),V3(0.001,0,0))),r=12.6*Math.max(s.chub,hs);
    let prev=add3(n,mul3(fw,r*0.9));
    for(let i=1;i<=10;i++){
      const a=i/10*2*Math.PI,q=add3(n,mul3(add3(mul3(fw,Math.cos(a)*0.9),V3(0,Math.sin(a),0)),r));
      add(prev,2.6,q,2.6,PART.acc,0);prev=q;
    }
    const c=sub3(add3(n,mul3(fw,r+2.5)),f);
    if(s.accessory==='collar')add(sub3(c,mul3(f,2.5)),4,sub3(c,mul3(f,3)),4,PART.white,0);
    else{
      for(const y of[1,-1])add(add3(c,V3(0,y,0)),1.6,add3(add3(c,V3(0,y*8.5,0)),mul3(f,0.5)),5,PART.acc,0);
      add(add3(c,mul3(fw,2)),2.6,add3(c,mul3(fw,2)),2.5,PART.white,0);
    }
  }else if(s.accessory==='cape'){
    const back=norm3(sub3(pose.hip,pose.chest)),n=mix3(pose.chest,pose.head,0.3);
    const wind=0;
    for(const y of[0,-1,1]){
      const flap=Math.sin(time*4+y*1.3)*0.6;
      const a=add3(n,V3(-3,y*7,3));
      const b=add3(add3(mix3(pose.chest,pose.hip,0.55),mul3(dorsal,hr+1.5)),V3(0,y*9,flap*0.4));
      let c=add3(add3(pose.hip,mul3(dorsal,hr+0.5)),add3(mul3(back,6),V3(0,y*12,flap)));
      let d=add3(c,V3(-5,y*2,-14));
      c[2]=Math.max(c[2],7);d[2]=Math.max(d[2],5);
      add(a,5,b,5.5,PART.acc,3);add(b,5.5,c,6,PART.acc,3);add(c,6,d,5,PART.acc,3);
    }
    const f=norm3(sub3(pose.head,pose.chest)),fw=norm3(add3(V3(f[2],0,-f[0]),V3(0.001,0,0))),r=12.4*Math.max(s.chub,hs),o=mix3(pose.chest,pose.head,0.4);
    let prev=add3(o,mul3(fw,r*0.9));
    for(let i=1;i<=10;i++){const g=i/10*2*Math.PI,q=add3(o,mul3(add3(mul3(fw,Math.cos(g)*0.9),V3(0,Math.sin(g),0)),r));add(prev,2.8,q,2.8,PART.acc,0);prev=q}
  }else if(s.accessory==='santa'){
    const tilt=Math.sin(time*2)*2;
    let prev=H(1,12.5,14.5);
    for(let i=1;i<=10;i++){const a=i/10*2*Math.PI,q=H(1+10*-Math.sin(a),12.5*Math.cos(a),14.5);add(prev,3.6,q,3.6,PART.white,0);prev=q}
    add(H(0,0,17),11.5,H(-5,4,33),5.5,PART.acc,0);
    add(H(-5,4,33),5.5,H(-12,14+tilt,34),2.6,PART.acc,1);
    add(H(-13,18+tilt,30),4.8,H(-13,18+tilt,30.1),4.8,PART.white,0);
  }
  const hc=proj(world(H(1.2,0,0)));
  const hex=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,1];
  const furC=hex(s.fur),lum=furC[0]*0.3+furC[1]*0.59+furC[2]*0.11;
  const line=lum<0.25?[furC[0]+(1-furC[0])*0.26,furC[1]+(1-furC[1])*0.26,furC[2]+(1-furC[2])*0.26,1]:[furC[0]*0.72,furC[1]*0.72,furC[2]*0.72,1];
  const u={headC:[hc[0],hc[1],hc[2],R],headF:[...viewDir(F),0],headL:[...viewDir(L),0],headU:[...viewDir(U),0],
    fur:furC,fur2:hex(s.fur2),eye:hex(s.eye),pupil:hex(s.pupil),outline:hex(s.outline),line,inner:hex(s.inner),acc:hex(s.accessoryColor),
    p1:[s.pattern,3.4*s.outlineWidth,eyes,pose.eyeOpen],p2:[pose.mouth,spinner,s.nose?1:0,s.eyeSize],p3:[0.17,s.pupilSize,['cat','fox','bunny','bear','dog','picture'].indexOf(s.animal||'cat'),0]};
  return{prims,u};
}

// Shader: port Metal -> GLSL dari Renderer.swift
const FRAG=`#version 300 es
precision highp float;
uniform vec4 uView,uHeadC,uHeadF,uHeadL,uHeadU,uFur,uFur2,uEye,uPupil,uOutline,uLine,uInner,uAcc,uP1,uP2,uP3;
uniform vec4 uPrimA[80],uPrimB[80],uPrimSh[80],uPrimUp[80],uPrimInfo[80];
out vec4 fragColor;
float cross2(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
float cone(vec2 p,vec2 a,vec2 b,float ra,float rb){
  vec2 ba=b-a;float l2=dot(ba,ba),dr=ra-rb;
  if(l2<=dr*dr+1e-4)return min(length(p-a)-ra,length(p-b)-rb);
  float l=sqrt(l2);vec2 d=ba/l,q=p-a;vec2 w=vec2(abs(cross2(d,q)),dot(d,q));
  float s=dr/l,c=sqrt(1.0-s*s),k=dot(w,vec2(-s,c));
  if(k<0.0)return length(w)-ra;
  if(k>c*l)return length(w-vec2(0,l))-rb;
  return dot(w,vec2(c,s))-ra;
}
float smin(float a,float b,float k){if(k<.01)return min(a,b);float h=max(k-abs(a-b),0.0)/k;return min(a,b)-h*h*k*.25;}
float cover(float d,float aa){return clamp(.5-d/aa,0.0,1.0);}
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
vec4 shade(vec2 at){
  float s=uView.x,aa=1.3/s;
  vec2 p=at/s;
  int n=int(uView.z);
  float D=1e3,best=-1e4,nearest=1e3,S=1e3,dh=1e3,headZ=-1e4,dl=1e3,legZ=-1e4;
  float dEar=1e3,dEar2=1e3,contact=1e3;int win=0,nearI=0;float wt=0.0,nt=0.0;vec3 nrm=vec3(0,0,1);
  for(int i=0;i<80;i++){
    if(i>=n)break;
    vec4 qa=uPrimA[i],qb=uPrimB[i],qsh=uPrimSh[i],qup=uPrimUp[i],qinfo=uPrimInfo[i];
    float d=cone(p,qa.xy,qb.xy,qa.w,qb.w);
    D=smin(D,d,qup.w);
    vec2 ba=qb.xy-qa.xy;float t=clamp(dot(p-qa.xy,ba)/max(dot(ba,ba),1e-3),0.0,1.0);
    float r=mix(qa.w,qb.w,t),z=mix(qa.z,qb.z,t);
    int part=int(qinfo.x);
    if(d<nearest){nearest=d;nearI=i;nt=t;}
    if(d<0.0){
      vec2 off=p-mix(qa.xy,qb.xy,t);float h=sqrt(max(r*r-dot(off,off),0.0));
      float zz=z+h;
      if(zz>best){best=zz;win=i;wt=t;nrm=vec3(off,h)/r;}
    }
    if(part==2){if(d<dh){dh=d;headZ=z;}}
    if((part==4||part==6)&&d>0.0&&d<dl){dl=d;legZ=z;}
    if(part==8){if(qinfo.w>0.0)dEar=min(dEar,d);else dEar2=min(dEar2,d);}
    vec2 gy=vec2(1,2.1);float ds=cone(p*gy,qsh.xy*gy,qsh.zw*gy,qa.w*.85,qb.w*.85);
    S=smin(S,ds,6.0);if(part==7)contact=min(contact,ds);
  }
  if(best<-9e3){win=nearI;wt=nt;}
  vec4 winfo=uPrimInfo[win],wup=uPrimUp[win];
  int part=int(winfo.x),pat=int(uP1.x);
  float T=mix(winfo.y,winfo.z,wt),dorsal=dot(nrm,wup.xyz);
  vec3 vF=uHeadF.xyz,vL=uHeadL.xyz,vU=uHeadU.xyz;
  vec2 hq=(p-uHeadC.xy)/uHeadC.w;float hh=1.0-dot(hq,hq);
  vec3 hv=vec3(hq,sqrt(max(hh,0.0)));
  float f=dot(hv,vF),l=dot(hv,vL),uu=dot(hv,vU);
  bool isHead=part==2||part==12;
  vec3 col=uFur.rgb;float m=0.0;
  if(part<=9||part==12){
    if(pat==1){
      float wv=.04*sin(dorsal*5.0);
      if(part==0||part==1){float b=abs(fract((T+(part==1?.1:0.0)+wv)*3.4)-.5)*2.0;m=smoothstep(0.0,.12,b-mix(1.02,.60,clamp(dorsal*.75+.55,0.0,1.0)));}
      else if(part==9){float b=abs(fract(T*5.5)-.5)*2.0;m=smoothstep(.0,.15,b-.5);}
      else if(part>=3&&part<=6){float b=abs(fract(T*4.0+.2)-.5)*2.0;m=smoothstep(.0,.15,b-.72)*step(.2,T);}
      else if(part==2&&hh>0.0){
        for(int k=-1;k<=1;k++){float len=k==0?.30:.42;m=max(m,(1.0-smoothstep(.03,.065,abs(l-float(k)*.2)))*smoothstep(len,len+.08,uu));}
        if(abs(l)>.72)m=max(m,1.0-smoothstep(.03,.06,min(abs(uu-.02),abs(uu+.24))));
      }
    }
    else if(pat==2){
      if(part==0)m=smoothstep(.12,.2,-dorsal-.1);
      if(part==1)m=smoothstep(.0,.1,-dorsal-.15);
      if(part==7)m=1.0;
      if(part==4||part==6)m=smoothstep(.72,.76,T);
      if(part==9)m=smoothstep(.74,.76,T);
      if(part==2&&hh>0.0&&f>0.0)m=max(smoothstep(.0,.06,.50-length(vec2(l*.95,uu+.52))),smoothstep(0.0,.03,.10-abs(l)-max(0.0,uu)*.12)*step(uu,.7)*step(-.5,uu));
      if(part==12)m=step(dorsal,.25);
    }else if(pat==3){
      if(part==0)m=step(.42,sin(T*6.5+1.2)*.7+dorsal*.75);
      if(part==2&&hh>0.0)m=step(.0,l*1.1+uu*.55-.28+.06*sin(uu*9.0));
      if(part==8)m=winfo.w>0.0?1.0:0.0;
      if(part==9)m=step(.35,T);
      if(part==5)m=step(T,.3);
    }else if(pat==4){
      if(part>=7&&part<=9)m=1.0;
      if(part==4||part==6)m=smoothstep(.45,1.0,T);
      if(part==2&&hh>0.0)m=1.0-smoothstep(.45,.95,length(vec2(l,uu+.22))+(f<0.0?1.0:0.0));
      if(part==12)m=1.0;
    }else if(pat==5){
      vec2 g=part==2?vec2(l,uu)*2.6+7.0:vec2(T*4.0+float(part)*3.1,dorsal*2.1+9.0);
      vec2 c=floor(g),o=fract(g)-.5;float r=hash(c);
      m=r>.3?1.0-smoothstep(.2,.28,length(o-(r-.5)*.3)):0.0;
      if(part==2&&f>.3&&uu<.25)m=0.0;
      if(part==7)m=0.0;
    }else if(pat>=6){
      if(part<=1||(part>=3&&part<=7))m=1.0;
      if(part==2&&hh>0.0&&f>0.0){
        float se=aa/uHeadC.w;
        if(pat==6)m=cover(max(abs(uu-.03)-.27+.10*abs(l)-.05*smoothstep(.12,.0,abs(l)),abs(l)-.93),se*1.5);
        else m=1.0-cover(length(vec2(l*.92,uu+.62))-.46,se*1.5);
      }else if(part==2&&pat==7)m=1.0;
      if(part==2&&pat==6&&hh>0.0&&f<=0.0)m=1.0-smoothstep(.08,.12,abs(uu-.03));
      if(part==8&&pat==7)m=1.0;
    }
    col=mix(col,uFur2.rgb,clamp(m,0.0,1.0));
    if(pat>=6){
      float ac=part==7?1.0:(part==4||part==6)?smoothstep(.70,.74,T):part==0?1.0-smoothstep(.055,.075,abs(T-.30)):0.0;
      col=mix(col,uAcc.rgb,ac);
    }
    if(uP3.z==1.0&&part==7&&pat<6)col=uInner.rgb;
    if(uP3.z==3.0&&part==12)col=uFur2.rgb;
    if(part==8&&uP3.z!=4.0){
      float d=winfo.w>0.0?dEar:dEar2,low=smoothstep(.12,.5,T);
      col=mix(col,uInner.rgb,cover(d+2.9,aa*2.0)*smoothstep(.15,.4,vF.z)*low);
    }
  }else if(part==10)col=uAcc.rgb*mix(.86,1.0,clamp(nrm.y+.7,0.0,1.0));
  else if(part==11)col=vec3(.985,.98,.96)*mix(.9,1.0,clamp(nrm.y+.8,0.0,1.0));
  col*=mix(vec3(.945,.925,.90),vec3(1),smoothstep(-3.0,-.6,(p.y-uHeadC.y)/uHeadC.w));
  if(!isHead&&part!=8&&part<10&&headZ>best&&dh>0.0)col=mix(col,uLine.rgb,cover(abs(dh-.5)-.3,aa)*.85*smoothstep(.12,.4,vF.z)*smoothstep(-.35,.75,dot(normalize(p-uHeadC.xy),normalize(vec2(-vF.x,-.45)))));
  if(part<8&&!isHead&&legZ+2.0>best&&dl<2.0)col=mix(col,uLine.rgb,cover(abs(dl-.4)-.25,aa)*.55);
  if(isHead&&hh>0.0&&f>0.0){
    float es=.245*uP2.w,ex=.43;
    vec2 e=vec2(abs(l)-ex,uu-.03)/es;float fw=max(aa/uHeadC.w/es*1.1/max(.3,abs(f)),.02);
    if(abs(l)<1.0){
      int mode=int(uP1.z);float open=uP1.w;
      if(mode==0&&open<.25)mode=2;
      if(mode==0){
        vec2 g=vec2(e.x,e.y/mix(.4,1.0,open));float r=length(g);
        col=mix(col,uEye.rgb,cover(r-1.0,fw));
        col=mix(col,uPupil.rgb,cover(r-uP3.y,fw));
        float gl=uP3.y>.8?.24:.15;
        col=mix(col,vec3(1),cover(length(g-vec2(-.24,.30))-gl,fw));
      }else if(mode==3){
        float r=length(e),a=atan(e.y,e.x)/6.28318*(l>0.0?1.0:-1.0);
        float sp=abs(fract(r*2.1-a-uView.w*1.5)-.5)*2.0;
        col=mix(col,uEye.rgb,cover(r-1.05,fw)*smoothstep(.35,.6,sp));
      }else{
        float sg=mode==1?1.0:-1.0;vec2 g=vec2(e.x,(e.y*sg+.45));
        float arc=max(abs(length(g)-1.0)-.17,-(g.y-.25));
        vec3 ec=dot(abs(uEye.rgb-uFur.rgb),vec3(1))>.5&&uP3.y<.8?uEye.rgb:uPupil.rgb;
        if(dot(abs(ec-uFur.rgb),vec3(1))<.3)ec=uEye.rgb;
        col=mix(col,ec,cover(arc,fw));
      }
    }
    float fa=aa/uHeadC.w*1.2;
    if(uP2.x>.03){
      float k=uP2.x;vec2 g=vec2(l,uu+.42);
      float mth=max(length(g/vec2(.20,.30*k))-1.0,(g.y-.12*k)/.2)*.2;
      col=mix(col,vec3(.66,.13,.18),cover(mth,fa));
      col=mix(col,vec3(.95,.50,.52),cover(max(mth,(length((g+vec2(0,.22*k))/vec2(.13,.12))-1.0)*.12),fa));
    }
  }
  float inside=cover(D,aa),ow=uP1.y,rim=cover(D-ow,aa);
  float shadow=uP3.x*(.85*smoothstep(9.0,-12.0,S)+.75*smoothstep(8.0,-5.0,contact));
  float halo=.10*smoothstep(ow+3.5,ow,D);
  vec4 c=vec4(0,0,0,max(shadow,halo));
  c=c*(1.0-rim)+vec4(uOutline.rgb,1)*rim;
  c=c*(1.0-inside)+vec4(col,1)*inside;
  return c;
}
void main(){fragColor=shade(gl_FragCoord.xy);}
`;
const VERT=`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0,1);}`;

// Semua jenis kucing dari Style.swift builtins, outline dihilangkan (outlineWidth 0)
const CAT_STYLES=[
 {id:'midnight',name:'Midnight',pattern:0,fur:'050505',fur2:'2A2A2A',eye:'E5B437',pupil:'050505',pupilSize:0.68,eyeSize:1,outline:'FAFAF7',outlineWidth:0,inner:'161616',nose:false,accessory:'none',accessoryColor:'D8392F',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'marmalade',name:'Marmalade',pattern:1,fur:'F08C2E',fur2:'B9531A',eye:'FFFFFF',pupil:'1A1210',pupilSize:0.84,eyeSize:1,outline:'FAFAF7',outlineWidth:0,inner:'F6B07A',nose:false,accessory:'none',accessoryColor:'D8392F',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'tuxedo',name:'Tuxedo',pattern:2,fur:'17181C',fur2:'FBFAF6',eye:'8CCB5E',pupil:'0B0B0B',pupilSize:0.7,eyeSize:1,outline:'D9DCE3',outlineWidth:0,inner:'E9A7A7',nose:true,accessory:'bow',accessoryColor:'D8392F',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'calico',name:'Calico',pattern:3,fur:'FBF5EA',fur2:'E58A3A',eye:'5B9E6B',pupil:'171310',pupilSize:0.74,eyeSize:1,outline:'C9BBA6',outlineWidth:0,inner:'F2B6AC',nose:true,accessory:'none',accessoryColor:'D8392F',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'siamese',name:'Siamese',pattern:4,fur:'EFE2CC',fur2:'4A382F',eye:'6FB6E8',pupil:'14202B',pupilSize:0.62,eyeSize:1,outline:'FAFAF7',outlineWidth:0,inner:'6B5145',nose:false,accessory:'none',accessoryColor:'D8392F',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'smoke',name:'Smoke',pattern:1,fur:'8E97A3',fur2:'59626F',eye:'F2D24B',pupil:'15181C',pupilSize:0.66,eyeSize:1,outline:'FAFAF7',outlineWidth:0,inner:'C8A3A6',nose:true,accessory:'collar',accessoryColor:'D8392F',chub:1.1,head:1,ears:1,tail:1,fluff:1},
 {id:'santa',name:'Santa Paws',pattern:0,fur:'050505',fur2:'2A2A2A',eye:'E5B437',pupil:'050505',pupilSize:0.68,eyeSize:1,outline:'FAFAF7',outlineWidth:0,inner:'161616',nose:false,accessory:'santa',accessoryColor:'D8392F',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'voltpaw',name:'Voltpaw',pattern:7,fur:'FFD9A0',fur2:'4B2A9B',eye:'FFFFFF',pupil:'1B1036',pupilSize:0.72,eyeSize:1,outline:'FAFAF7',outlineWidth:0,inner:'FFC83D',nose:true,accessory:'cape',accessoryColor:'FFC21F',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'duskclaw',name:'Duskclaw',pattern:7,fur:'8D8797',fur2:'1E1B2B',eye:'7CF0B4',pupil:'10131A',pupilSize:0.5,eyeSize:1,outline:'FAFAF7',outlineWidth:0,inner:'4A3F6B',nose:false,accessory:'cape',accessoryColor:'5038B0',chub:1,head:1,ears:1,tail:1,fluff:1},
];
CAT_STYLES.push(
 {id:'fox',name:'Fox',animal:'fox',pattern:2,fur:'E2642B',fur2:'FFF6EA',eye:'2A1712',pupil:'1A0E0A',pupilSize:0.9,eyeSize:0.85,outline:'FAFAF7',outlineWidth:0,inner:'3A2019',nose:true,accessory:'none',accessoryColor:'D8392F',accent:'E5B437',word:'YIP!',chub:1,head:1,ears:1.05,tail:1.05,fluff:2.6},
 {id:'bunny',name:'Bunny',animal:'bunny',pattern:0,fur:'FFF9F3',fur2:'F3DCD3',eye:'3A2B2B',pupil:'241919',pupilSize:0.9,eyeSize:1,outline:'D9C6BF',outlineWidth:0,inner:'F6B8BE',nose:true,accessory:'none',accessoryColor:'D8392F',accent:'F08CA0',word:'SQUEAK!',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'bear',name:'Bear',animal:'bear',pattern:0,fur:'8A5A3A',fur2:'D9B48C',eye:'20130C',pupil:'160C07',pupilSize:0.9,eyeSize:0.8,outline:'FAFAF7',outlineWidth:0,inner:'D9B48C',nose:true,accessory:'none',accessoryColor:'D8392F',accent:'E5B437',word:'ROAR!',chub:1.18,head:1,ears:1,tail:1,fluff:1},
 {id:'puppy',name:'Puppy',animal:'dog',pattern:3,fur:'FFF4E2',fur2:'A86A3D',eye:'2A1B12',pupil:'1B110B',pupilSize:0.9,eyeSize:1,outline:'CDB79C',outlineWidth:0,inner:'A86A3D',nose:true,accessory:'collar',accessoryColor:'3E8EDE',accent:'E5B437',word:'WOOF!',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'emberfox',name:'Emberfox',animal:'fox',pattern:6,fur:'E2642B',fur2:'2C2A33',eye:'FFFFFF',pupil:'1A0E0A',pupilSize:0.75,eyeSize:0.95,outline:'FAFAF7',outlineWidth:0,inner:'3A2019',nose:true,accessory:'cape',accessoryColor:'E8352B',accent:'FF7A1A',word:'FWOOSH!',power:'fire',chub:1,head:1,ears:1.05,tail:1.05,fluff:2.6},
 {id:'frostbun',name:'Frostbun',animal:'bunny',pattern:6,fur:'FFFFFF',fur2:'3D8FD1',eye:'FFFFFF',pupil:'123A5E',pupilSize:0.78,eyeSize:1,outline:'D3E6F2',outlineWidth:0,inner:'A9DCF5',nose:true,accessory:'cape',accessoryColor:'BFEAFB',accent:'5BC4F0',word:'BRRR!',power:'ice',chub:1,head:1,ears:1,tail:1,fluff:1},
 {id:'bouldor',name:'Bouldor',animal:'bear',pattern:6,fur:'A8704A',fur2:'1F8A63',eye:'FFFFFF',pupil:'160C07',pupilSize:0.75,eyeSize:0.9,outline:'FAFAF7',outlineWidth:0,inner:'D9B48C',nose:true,accessory:'cape',accessoryColor:'E8702A',accent:'E0A03A',word:'BOOM!',power:'quake',chub:1.24,head:1,ears:1,tail:1,fluff:1},
 {id:'novahound',name:'Novahound',animal:'dog',pattern:6,fur:'FFF4E2',fur2:'0F8B8D',eye:'FFFFFF',pupil:'1B110B',pupilSize:0.78,eyeSize:1,outline:'CDB79C',outlineWidth:0,inner:'A86A3D',nose:true,accessory:'cape',accessoryColor:'F0569A',accent:'FFC933',word:'TA-DA!',power:'stars',chub:1,head:1,ears:1,tail:1,fluff:1},
);
CAT_STYLES.forEach(c=>{c.animal=c.animal||'cat';c.accent=c.accent||'E5B437';c.word=c.word||'MEOW!';c.power=c.power||(c.id==='voltpaw'?'lightning':c.id==='duskclaw'?'shadow':'none')});
let STYLE=CAT_STYLES[0];

// Follower: port Follower.swift (inti movement)
class Follower{
  constructor(){this.anim=new Animator();this.pos={x:400,y:400};this.size=0.9;this.idle=0;this.last=null;this.trail=null;this.velocity=0;this.wanted=-2.3;this.downAt=null;this.dragging=false;this.clock=0;this.cooldown=0;this.nextStretch=14;this.calm=0;this.playFrom=12;this.playFor=15;this.scrollIdle=9;this.reversals=[];this.dirX=0;this.runX=0;this.runStart=0;this.cue=null;this.allowSleep=true;this.toy='any'}
  step(dt,m){
    this.clock+=dt;this.cooldown-=dt;this.cue=null;
    if(m.scroll)this.scrollIdle=0;else this.scrollIdle+=dt;
    const from=this.last??m.p;this.last=m.p;
    const dx=m.p.x-from.x,moved=Math.hypot(dx,m.p.y-from.y);
    const wasIdle=this.idle;
    if(moved>0.5||m.leftClicks+m.rightClicks+(m.otherClicks||0)>0||m.scroll)this.idle=0;else this.idle+=dt;
    if(this.idle<wasIdle)this.nextStretch=12+Math.random()*5;
    if(this.idle===0||m.typed){if(this.calm>0){this.playFrom=11+Math.random()*3;this.playFor=14+Math.random()*6}this.calm=0}else this.calm+=dt;
    // Shake: reversals kiri-kanan cepat
    if(dx!==0){
      if(dx*this.dirX<0){
        if(Math.abs(this.runX)>14&&this.clock-this.runStart<0.6)this.reversals.push({at:this.clock,speed:Math.abs(this.runX)/Math.max(0.01,this.clock-this.runStart)});
        this.runX=0;this.runStart=this.clock;
      }
      if(this.runX===0)this.runStart=this.clock-dt;
      this.runX+=dx;this.dirX=dx;
    }
    this.reversals=this.reversals.filter(r=>this.clock-r.at<=1.3);
    let shake=null;
    if(this.reversals.length>=5&&this.cooldown<=0&&!m.left){
      const v=this.reversals.reduce((a,r)=>a+r.speed,0)/this.reversals.length;
      shake=v>1100?'fall':'purr';this.reversals=[];this.cooldown=3;
    }
    const k=this.size,act=this.anim.act;
    const reach=33;
    const paw=h=>{const g=[Math.cos(h)*reach,Math.sin(h)*reach*camS];return{x:g[0]*k,y:-g[1]*k-1}};
    const to={x:m.p.x-this.pos.x,y:m.p.y-this.pos.y},dist=Math.hypot(to.x,to.y);
    const tail=this.trail??m.p,pull={x:m.p.x-tail.x,y:m.p.y-tail.y},leash=Math.hypot(pull.x,pull.y),reachLeash=12*k;
    this.trail=tail;
    if(leash>reachLeash){
      this.trail={x:m.p.x-pull.x/leash*reachLeash,y:m.p.y-pull.y/leash*reachLeash};
      this.wanted=Math.atan2(-pull.y/0.62,pull.x);
    }else if(this.idle>0.35&&!m.left){
      this.wanted=Math.cos(this.wanted)<=0?-2.35:-0.8;
    }
    const locked=(act==='fall'||act==='purr')&&!this.anim.finished;
    if(locked){this.anim.turnRate=0}
    let turn=locked?0:wrapAngle(this.wanted-this.anim.heading);
    if(Math.abs(turn)>2.2&&Math.sin(this.wanted)<0.4&&Math.sin(this.anim.heading+turn/2)>0.1)turn-=turn>0?2*Math.PI:-2*Math.PI;
    const maxTurn=dt*15,now=Math.max(-maxTurn,Math.min(maxTurn,turn*(1-Math.exp(-18*dt))));
    this.anim.heading=wrapAngle(this.anim.heading+now);
    this.anim.turnRate+=(now/dt-this.anim.turnRate)*(1-Math.exp(-20*dt));
    const q=paw(this.anim.heading),goal={x:m.p.x-q.x,y:m.p.y-q.y};
    const ex=goal.x-this.pos.x,ey=goal.y-this.pos.y,err=Math.hypot(ex,ey);
    const f=1-Math.exp(-(m.left?22:11)*dt);
    this.pos.x+=ex*f;this.pos.y+=ey*f;
    const speed=err*f/dt,unit=speed/k;
    const push=(unit-this.velocity)*(1-Math.exp(-9*dt));this.velocity+=push;
    this.anim.push=Math.max(-1,Math.min(1,(push/dt)/2200));
    this.anim.held=m.left||m.right||m.other;
    if(m.leftClicks>0)this.downAt=m.p;
    if(!m.left){this.downAt=null;this.dragging=false}
    else if(this.downAt&&Math.hypot(m.p.x-this.downAt.x,m.p.y-this.downAt.y)>6)this.dragging=true;
    const moving=unit>26||err>9*k;
    if(shake){
      if(shake==='fall'){this.anim.heading=Math.cos(this.anim.heading)<=0?-2.75:-0.4;this.wanted=this.anim.heading}
      this.anim.play(shake,true);this.cue=shake;
    }
    else if(m.leftClicks>0){this.anim.play('leftPaw',true);this.cue='leftPaw'}
    else if(m.rightClicks>0){this.anim.play('rightPaw',true);this.cue='rightPaw'}
    else if(m.otherClicks>0){this.anim.play('bothPaws',true);this.cue='bothPaws'}
    else if(this.dragging)this.anim.play('drag');
    else if(m.volume!=null){this.anim.loudness=m.volume;const again=act==='meow';this.anim.play('meow',true);this.cue='meow';if(again)this.anim.step(0.13)}
    else if(this.anim.duration!=null&&!this.anim.finished&&!(moving&&(act==='stretch'||act==='wake')&&dist>70*k)){}
    else if(this.scrollIdle<0.32&&Math.abs(m.scroll||0)>0||act==='roll'){if(act!=='roll')this.cue='roll';this.anim.play('roll')}
    else if(moving){
      if(act==='sleep'&&this.anim.t>3&&dist<90*k)this.anim.play('wake');
      else this.anim.play(unit>(act==='run'?190:260)?'run':'walk');
    }
    else if(m.busy)this.anim.play('loading');
    else if(act==='sleep'&&this.idle<0.1)this.anim.play('wake');
    else if(this.idle>(this.toy==='none'?40:80)&&this.allowSleep)this.anim.play('sleep');
    else if(this.toy!=='none'&&this.calm>this.playFrom){
      if(this.calm<this.playFrom+this.playFor)this.anim.play('play');
      else{this.playFrom=this.calm+8+Math.random()*6;this.playFor=14+Math.random()*6;this.anim.play('sit')}
    }
    else if(this.idle>6){if(this.idle>this.nextStretch){this.nextStretch=this.idle+14+Math.random()*10;this.anim.play('stretch',true);this.cue='stretch'}else this.anim.play('sit')}
    else this.anim.play('idle');
    if(m.scroll)this.anim.rollSpeed=Math.max(4,Math.min(16,Math.abs(m.scroll)*1.1+4))*(m.scroll>0?-1:1);
    this.anim.gait=this.anim.act==='run'?Math.min(3.4,Math.max(2,unit/120)):Math.min(2.6,Math.max(1.1,unit/55));
    this.anim.step(dt);
  }
}

// Renderer WebGL
class CatRenderer{
  constructor(canvas){
    this.canvas=canvas;
    const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false});
    this.gl=gl;
    function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
    const prog=gl.createProgram();
    gl.attachShader(prog,sh(gl.VERTEX_SHADER,VERT));
    gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FRAG));
    gl.linkProgram(prog);gl.useProgram(prog);
    this.prog=prog;this.loc={};
    for(const name of['uView','uHeadC','uHeadF','uHeadL','uHeadU','uFur','uFur2','uEye','uPupil','uOutline','uLine','uInner','uAcc','uP1','uP2','uP3','uPrimA','uPrimB','uPrimSh','uPrimUp','uPrimInfo'])
      this.loc[name]=gl.getUniformLocation(prog,name);
  }
  draw(follower){
    const gl=this.gl,anim=follower.anim,k=follower.size;
    const {prims,u}=buildRig(anim.pose,STYLE,anim.heading+anim.spin,anim.eyes,anim.time,anim.act==='loading'?(anim.time*0.9)%1:-1);this.lastRig={prims,u};
    const scale=k*2; // canvas 2x untuk retina, unit tetap
    gl.viewport(0,0,this.canvas.width,this.canvas.height);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(this.loc.uView,scale,this.canvas.height,prims.length,anim.time);
    const set=(name,v)=>gl.uniform4f(this.loc[name],v[0],v[1],v[2],v[3]);
    set('uHeadC',u.headC);set('uHeadF',u.headF);set('uHeadL',u.headL);set('uHeadU',u.headU);
    set('uFur',u.fur);set('uFur2',u.fur2);set('uEye',u.eye);set('uPupil',u.pupil);
    set('uOutline',u.outline);set('uLine',u.line);set('uInner',u.inner);set('uAcc',u.acc);
    set('uP1',u.p1);set('uP2',u.p2);set('uP3',u.p3);
    const flat=key=>{const o=new Float32Array(80*4);prims.forEach((p,i)=>o.set(p[key],i*4));return o};
    gl.uniform4fv(this.loc.uPrimA,flat('a'));gl.uniform4fv(this.loc.uPrimB,flat('b'));
    gl.uniform4fv(this.loc.uPrimSh,flat('sh'));gl.uniform4fv(this.loc.uPrimUp,flat('up'));
    gl.uniform4fv(this.loc.uPrimInfo,flat('info'));
    gl.drawArrays(gl.TRIANGLES,0,3);
    // posisi canvas: titik tanah kucing di follower.pos
    this.canvas.style.left=(follower.pos.x-120*k)+'px';
    this.canvas.style.top=(follower.pos.y-(canvasH-58)*k)+'px';
  }
}

// Toys: port Toys.swift spot + pose
function toySpot(toy,t){
  let s={p:V3(42,0,8),turn:0,back:false};
  if(toy==='mouse'){
    const u=t%5.6,g=2*Math.PI*smooth(u/2.8);
    s.p=V3(48+7*Math.sin(2*g),22*Math.sin(g),5);s.back=u<2.8&&Math.cos(g)<0;
    if(u>3.1&&u<4.6){s.p[1]=Math.sin(t*42)*0.7;s.turn=Math.sin(t*31)*0.05}
  }else if(toy==='feather'){
    s.p=V3(37+3*Math.sin(t*2.3),15*Math.sin(t*1.9),47+9*Math.sin(t*3.1));
    s.turn=0.45*Math.sin(t*1.9+1.2)+0.12*Math.sin(t*9);
  }else if(toy==='fish'){
    const u=t%6.4,floor=V3(42,0,6),held=V3(-1,0,53);
    if(u<2.1){const q=frac(u/0.7),hop=4*q*(1-q);s.p=add3(floor,V3(0,0,13*hop));s.turn=Math.sin(q*2*Math.PI)*0.5}
    else if(u<5.4){const k=smooth((u-2.1)/0.4);s.p=add3(add3(floor,mul3(sub3(held,floor),k)),V3(0,Math.sin(t*15)*0.8*k,Math.sin(t*15)*1.2*k+10*Math.sin(k*Math.PI)));s.turn=k*(0.25+Math.sin(t*15)*0.09)}
    else{const k=smooth((u-5.4)/0.5);s.p=add3(add3(held,mul3(sub3(floor,held),k)),V3(0,0,10*Math.sin(k*Math.PI)));s.turn=(1-k)*0.25}
  }else{
    const c=t/0.75,n=Math.floor(c),a=n%2===0?1:-1,q=frac(c),high=n%5===4,e=1-(1-q)*(1-q);
    s.p=V3(42,a*12*(1-2*e),8.5+(high?34:4)*4*q*(1-q));s.turn=-s.p[1]/8.5;
  }
  return s;
}
function toyPose(p,toy,t){
  const spot=toySpot(toy,t),y=spot.p[1],z=spot.p[2];
  p.tailBase=V3(-13,0,-4);p.tailUp=0.35;p.tailCurl=0.1;p.tailSide=Math.sin(t*5)*0.6;p.tailSideCurl=Math.sin(t*5-0.9)*0.12;
  const crouch=()=>{p.hip=V3(-11,0,18);p.chest=V3(6,0,30);p.head=V3(17,0,50);p.hipR=18;p.chestR=14;p.headPitch=-0.22;p.fl=V3(19,7,5);p.fr=V3(19,-7,5);p.hl=V3(-1,11,5);p.hr=V3(-1,-11,5)};
  if(toy==='mouse'){
    const u=t%5.6;p.tailBase=V3(-11,0,5);p.tailUp=1;
    if(u<2.8){const w=u>1.7?1:0.3;p.hip=V3(-15,Math.sin(t*17)*2.6*w,33);p.chest=V3(9,0,20);p.head=V3(20,y*0.22,35);p.headPitch=-0.12;p.headYaw=y*0.034;p.fl=V3(25,6,5);p.fr=V3(25,-6,5);p.tailSide=Math.sin(t*9)*0.5}
    else if(u<3.1){p.lift=15*Math.sin((u-2.8)/0.3*Math.PI);p.squash=0.07;p.hip=V3(-10,0,35);p.chest=V3(15,0,33);p.head=V3(28,0,49);p.headPitch=-0.25;p.fl=V3(36,6,20);p.fr=V3(36,-6,20)}
    else if(u<4.6){const b=Math.sin(t*12)*1.3;p.hip=V3(-13,0,36);p.chest=V3(15,0,21);p.head=V3(25,0,38+b);p.headPitch=-0.3+b*0.04;p.headRoll=Math.sin(t*6)*0.12;p.fl=V3(42,6,7);p.fr=V3(42,-6,7);p.squash=u<3.25?-0.1:0;p.tailSide=Math.sin(t*11)*0.5}
    else{p.hip=V3(-14,0,28);p.chest=V3(6,0,29);p.head=V3(17,0,51);p.headRoll=0.2;p.headPitch=-0.1;p.fl=V3(24,7,5);p.fr=V3(20,-7,5)}
  }else if(toy==='feather'){
    const c=t/0.7,q=frac(c),jump=Math.floor(c)%4===3,left=y>0;
    p.hip=V3(-9,0,18);p.chest=V3(3,0,38);p.head=V3(9,y*0.18,63);p.hipR=18;p.chestR=14;
    p.fl=V3(13,6,5);p.fr=V3(13,-6,5);p.hl=V3(3,11,5);p.hr=V3(3,-11,5);p.headYaw=y*0.03;p.headPitch=0.1+(z-47)*0.02;p.headRoll=y*0.01;
    if(jump&&q<0.6){const k=Math.sin(q/0.6*Math.PI);p.lift=9*k;p.hip[2]+=8*k;p.squash=0.06*k;p.fl=V3(31,y+5,z-8);p.fr=V3(31,y-5,z-8)}
    else if(q<0.45){const to=V3(30,y,z-6+6*Math.cos(q/0.45*Math.PI));if(left)p.fl=to;else p.fr=to}
    else{const up=V3(23,left?8:-8,27);if(left)p.fl=up;else p.fr=up}
  }else if(toy==='fish'){
    const u=t%6.4;
    if(u<2.1){const q=frac(u/0.7),left=Math.floor(u/0.7)%2===0;crouch();p.head[2]+=(z-6)*0.35;p.headPitch=-0.3+(z-6)*0.025;
      const paw=q<0.25?V3(38,left?3:-3,9):V3(28,left?7:-7,5+14*smooth((q-0.6)/0.3));if(left)p.fl=paw;else p.fr=paw}
    else if(u<5.4){const k=Math.sin(t*15)*6;p.rollX=Math.PI*0.92;p.lift=2;p.hip=V3(-16,0,33);p.chest=V3(12,0,34);p.head=V3(31,0,33);p.headPitch=-0.6;p.headYaw=0.3;
      p.fl=V3(13,9,-4);p.fr=V3(13,-9,-4);p.hl=V3(-15+k,7,-2);p.hr=V3(-15-k,-7,-2);p.tailUp=0;p.tailCurl=0.03;p.tailBase=V3(-13,0,0)}
    else crouch();
  }else{
    const c=t/0.75,n=Math.floor(c),a=n%2===0?1:-1,q=frac(c),high=n%5===4;
    crouch();p.head[1]=y*0.3;p.headYaw=y*0.035;p.headRoll=-y*0.008;
    if(high){p.head[2]+=(z-8)*0.3;p.headPitch+=(z-8)*0.022}
    const hit=V3(36,a*(12-10*Math.min(1,q/0.25)),11),wait=V3(30,-a*13,7+11*smooth((q-0.45)/0.3));
    if(q<0.35){if(a>0)p.fl=hit;else p.fr=hit}
    if(q>0.45){if(a>0)p.fr=wait;else p.fl=wait}
  }
}

// Effects + toy drawing + powers particles di canvas 2D overlay
class Effects{
  constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.bits=[]}
  draw(follower,dt){
    const c=this.ctx,a=follower.anim,k=follower.size;
    const W=this.canvas.width,H=this.canvas.height;
    c.clearRect(0,0,W,H);
    // koordinat rig unit -> layar: titik tanah follower.pos, origin (120,58)
    const X=u=>follower.pos.x+(u-120)*k, Y=v=>follower.pos.y-(v-58)*k;
    const head={x:X(120),y:Y(120)},top=Y(150);
    c.lineCap='round';c.lineJoin='round';
    // powers particles
    const power=STYLE.power||'none';
    if(power!=='none'&&(a.act==='run'||follower.cue)){
      for(let i=0;i<3;i++)this.bits.push({x:follower.pos.x+(Math.random()-0.5)*70,y:follower.pos.y-Math.random()*70,vx:(Math.random()-0.5)*60,vy:-30-Math.random()*60,age:0,life:0.6+Math.random()*0.5,r:3+Math.random()*6});
    }
    this.bits=this.bits.filter(b=>b.age<b.life);
    for(const b of this.bits){
      b.age+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=40*dt;
      c.globalAlpha=1-b.age/b.life;c.fillStyle='#'+STYLE.accent;
      c.beginPath();c.arc(b.x,b.y,b.r,0,7);c.fill();
    }
    c.globalAlpha=1;
    // toy
    if(a.toyShow>0.02){
      const s=toySpot(a.toy,a.toyTime),h=a.heading+a.spin;
      const on=v=>[X(120+v[0]*Math.cos(h)-v[1]*Math.sin(h)),Y(58+(v[0]*Math.sin(h)+v[1]*Math.cos(h))*0.42+v[2]*0.9075)];
      const p=on(s.p);
      c.save();c.translate(p[0],p[1]);c.scale(k*a.toyShow*(s.back?-1:1),k*a.toyShow);c.rotate(-s.turn*(Math.cos(h)<=0?-1:1));
      this.paintToy(c,a.toy,a.toyTime);
      c.restore();
    }
    const t=a.t;
    if(['leftPaw','rightPaw','bothPaws'].includes(a.act)){
      const kk=(t-0.09)/0.3;
      if(kk>0&&kk<1){
        const px=follower.pos.x+Math.cos(a.heading)*33*k,py=follower.pos.y+Math.sin(a.heading)*14*k;
        c.strokeStyle=`rgba(25,25,25,${1-kk})`;c.lineWidth=2;
        for(let i=-2;i<=2;i++){const g=a.heading+i*0.5,r0=(9+7*kk)*k,r1=r0+7*(1-kk*0.6)*k;
          c.beginPath();c.moveTo(px+Math.cos(g)*r0,py+Math.sin(g)*r0*0.75);c.lineTo(px+Math.cos(g)*r1,py+Math.sin(g)*r1*0.75);c.stroke()}
      }
    }else if(a.act==='sleep'&&t>1.2){
      for(let i=0;i<3;i++){
        const kk=frac((t-1.2)/2.7+i/3);
        c.globalAlpha=Math.min(1,kk*6)*(1-kk);c.fillStyle='#262626';
        c.font=`bold ${(9+9*kk)*k*1.6}px monospace`;
        c.fillText('Z',head.x+(12+17*kk)*k,top-36*kk*k);
      }
      c.globalAlpha=1;
    }else if(a.act==='meow'){
      const pop=Math.min(1,t/0.13),out=Math.max(0,(t-0.88)/0.22),kk=(pop<1?pop*1.12:1)*(1-out*0.35);
      const size=(0.62+0.5*a.loudness)*kk;
      if(size>0.05){
        c.save();c.globalAlpha=1-out;
        const word=STYLE.word||'MEOW!';
        c.font=`900 ${23*size*k*1.4}px system-ui`;
        const w=Math.max(60*k,c.measureText(word).width+28*k);
        const cx=head.x+(Math.cos(a.heading)>0.2?26:-26)*k,cy=top-24*k;
        c.translate(cx,cy);c.rotate(Math.sin(t*18)*0.02+0.02);
        c.fillStyle='#fff';c.strokeStyle='#111';c.lineWidth=3;
        c.beginPath();c.ellipse(0,0,w/2,17*size*k*1.4,0,0,7);c.fill();c.stroke();
        c.fillStyle='#111';c.textAlign='center';c.textBaseline='middle';
        c.fillText(word,0,1);
        c.restore();
      }
    }else if(a.act==='purr'){
      for(let i=0;i<4;i++){
        const kk=t/1.5-i*0.16;if(kk<=0||kk>=1)continue;
        const side=i%2===0?1:-1,r=(5.5+(i%3)*1.6)*k;
        const x=head.x+side*(17+i*4)*k+Math.sin(kk*8)*2,y=top+8*k-34*kk*k;
        c.globalAlpha=1-kk*kk;c.fillStyle='#'+STYLE.accent;
        c.beginPath();c.moveTo(x,y+r*0.9);
        c.bezierCurveTo(x-r*1.5,y-r*0.1,x-r*0.8,y-r*1.25,x,y-r*0.5);
        c.bezierCurveTo(x+r*0.8,y-r*1.25,x+r*1.5,y-r*0.1,x,y+r*0.9);c.fill();
      }
      c.globalAlpha=1;
    }else if(a.act==='fall'&&t>0.8){
      const fade=Math.min(1,(t-0.8)*5)*Math.min(1,Math.max(0,(2.6-t)*4));
      c.globalAlpha=fade;c.fillStyle='#'+STYLE.accent;
      for(let i=0;i<5;i++){
        const g=i/5*2*Math.PI+t*4,x=head.x+Math.cos(g)*23*k,y=head.y-27*k+Math.sin(g)*7*k,r=4.2*k;
        c.beginPath();
        for(let j=0;j<10;j++){const gg=j/10*2*Math.PI+Math.PI/2,rr=j%2===0?r:r*0.48;
          const px=x+Math.cos(gg)*rr,py=y-Math.sin(gg)*rr;j===0?c.moveTo(px,py):c.lineTo(px,py)}
        c.closePath();c.fill();
      }
      c.globalAlpha=1;
    }
  }
  paintToy(c,toy,t){
    const oval=(x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,-y,rx,ry,0,0,7);c.fill()};
    if(toy==='mouse'){
      oval(0,0,13,8,'#9AA6B5');oval(3.5,6,3.6,3.8,'#B9C3CF');oval(3.7,5.8,2,2.2,'#F0A9B4');
      c.strokeStyle='#E58B98';c.lineWidth=1.8;c.beginPath();c.moveTo(-10,2);c.quadraticCurveTo(-18,-4,-23,-1-Math.sin(t*14)*3);c.stroke();
      c.strokeStyle='#D9A02B';c.lineWidth=1.7;c.beginPath();c.moveTo(-3,-6);c.lineTo(-3,-10);c.stroke();
      oval(8,1.6,1.2,1.4,'#1D1D1F');oval(13,-1.6,1.4,1.3,'#E58B98');
    }else if(toy==='feather'){
      const cols=['#37A6A0','#F0A33A','#E0567A'],angs=[-0.62,0.62,0];
      angs.forEach((g,i)=>{c.save();c.rotate(g+Math.sin(t*11)*0.06);c.fillStyle=cols[i];
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-6.5,7,0,i===2?19:15);c.quadraticCurveTo(6.5,7,0,0);c.fill();c.restore()});
      oval(0,0,2.8,2.8,'#7A4B2E');
    }else if(toy==='fish'){
      c.fillStyle='#F08A4B';c.beginPath();c.moveTo(-8,0);c.lineTo(-16.5,-6.5-Math.sin(t*13)*2);c.lineTo(-16.5,6.5-Math.sin(t*13)*2);c.closePath();c.fill();
      oval(2,0,13,9,'#4FA9D8');
      c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1.2;
      for(const x of[-4.5,-0.5,3.5]){c.beginPath();c.moveTo(x,-4.6);c.quadraticCurveTo(x+2.6,0,x,4.6);c.stroke()}
      c.strokeStyle='#1D1D1F';c.lineWidth=1.1;c.beginPath();c.moveTo(7.6,-3);c.lineTo(10,-0.6);c.moveTo(10,-3);c.lineTo(7.6,-0.6);c.stroke();
    }else{
      oval(0,0,8.5,8.5,'#'+STYLE.accent);
      c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1;
      for(const[x1,y1,x2,y2]of[[-2,-8,-1,8],[2,-8,4,7],[-8,3,8,1],[-8,-1,8,-2],[-7,-5,7,-5]]){
        c.beginPath();c.moveTo(x1,-y1);c.quadraticCurveTo(0,0,x2,-y2);c.stroke()}
    }
  }
}

// Sounds: file wav di folder sounds/
class CatSounds{
  constructor(base='sounds/'){this.base=base;this.players={};this.volume=0.7}
  name(act){
    if(act==='leftPaw'||act==='bothPaws')return'tap';
    if(act==='rightPaw')return'tap2';
    if(['roll','purr','fall'].includes(act))return act;
    if(act==='meow')return'voice-'+(STYLE.animal||'cat');
    return null;
  }
  play(act){
    const n=this.name(act);if(!n)return;
    if(!this.players[n])this.players[n]=new Audio(this.base+n+'.wav');
    const p=this.players[n];
    if(!p.paused&&p.currentTime<0.45)return;
    p.currentTime=0;p.volume=this.volume;
    p.play().catch(()=>{});
  }
}
