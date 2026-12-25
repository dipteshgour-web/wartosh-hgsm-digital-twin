// @ts-nocheck -- runtime carried over unchanged: scene assembly, flight, audio, tabs, scope, tap tester
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {DEPLOY_LINKS,DEFAULT_FIELD_STATE} from '../config/deployLinks';
import {L,Z,R,Zs,Zr,Zb,Za,AN,AC,segs,ray,contrast,coverageKernel,voxelConfidence} from '../physics/seismicEngine';
import * as dsp from '../physics/dspPipeline';
import {tex,buildUav,createNodeFactory} from '../scene/quarryScene';
const {FS,T0,N,wav}=dsp;

export function startApp(){

const $=i=>document.getElementById(i),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const CAL=[{f:500,c:398.7,k:.5},{f:1250,c:2339.8,k:1},{f:875,c:1122.9,k:1.7},{f:3000,c:'n/a',k:.8}];
const S={an:'water',air:false,rot:false,den:true,cal:0,auto:false};

let pods=[],src=null,shot=null,ts=1,tr={},stat={};

/* ---- physics ---- */
const inAn=(x,z)=>S.an!=='none'&&Math.hypot(x-AC.x,z-AC.z)<AC.r;
function events(a,b){
 const x=Math.hypot(a.x-b.x,a.z-b.z),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,f=CAL[S.cal].f,ev=[];
 const amp=(r,y)=>r/Math.max(y.len,1)*Math.exp(-Math.PI*f*y.q);
 const T1=1-R(Zs,Zr)**2;
 let td=x/600;const c=Math.sqrt(1-(600/2400)**2);
 if(x>10*.25/c)td=Math.min(td,x/2400+10*c/600);
 ev.push({n:'direct',t:td,a:x<.1?.6:Math.exp(-Math.PI*f*td/20)/Math.max(x,1)});
 const y1=ray(x,5);ev.push({n:'5 m interface',t:y1.t,a:amp(R(Zs,Zr),y1)});
 const m=ray(x/2,5);ev.push({n:'surface multiple',t:2*m.t,a:-(R(Zs,Zr)**2)*Math.exp(-2*Math.PI*f*m.q)/(2*m.len)});
 let shadow=1;
 if(inAn(mx,mz)){const r=R(Zr,Z(...AN[S.an])),y=ray(x,AC.d);ev.push({n:'anomaly',t:y.t,a:amp(r*T1,y),r});shadow=1-r*r}
 const y3=ray(x,25);ev.push({n:'basement',t:y3.t,a:amp(R(Zr,Zb)*T1*shadow,y3)});
 return ev}
let seed=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647*2-1;
function compute(){
 if(!src){shot=null;return}
 const c=CAL[S.cal],ev=events(src,src),gain=S.air?4*Za*Zs/(Za+Zs)**2:1;
 const clean=new Float32Array(N),raw=new Float32Array(N),d=Math.hypot(drone.position.x-src.x,drone.position.y,drone.position.z-src.z);
 seed=7;const near=8/(d+2)*(S.air?20:1);
 for(let i=0;i<N;i++){const t=T0+i/FS;for(const e of ev)clean[i]+=gain*e.a*wav(t-e.t,c.f,c.k);
  let n=rnd()*2e-5*(S.air?20:1);
  if(S.rot){[72,144,216,288].forEach((h,k)=>n+=.0012*near/(k+1)*Math.sin(2*Math.PI*h*t+k));n+=rnd()*.0003*near}
  const G=(1+Math.max(0,t)/.004)**2*8,code=Math.max(0,Math.min(4095,Math.round(2048+(clean[i]*(src.cpl<.5?.1:1)+n)*G*4095)));
  clean[i]*=src.cpl<.5?.1:1;raw[i]=S.band?clean[i]+n:(code-2048)/4095/G;if(!S.band)clean[i]=(Math.max(0,Math.min(4095,Math.round(2048+clean[i]*G*4095)))-2048)/4095/G}
 if(S.band){let h=0;for(let i=0;i<N;i++){if(i%8==0)h=Math.round(raw[i]/6e-7)*6e-7;raw[i]=h;if(i%8)clean[i]=clean[i-1]}}
 const dn=dsp.qaws(raw,S.band,stat);
 const snr=y=>{let s=0,n=0;for(let i=304;i<N;i++){s+=clean[i]**2;n+=(y[i]-clean[i])**2}return 10*Math.log10((s+1e-30)/(n+1e-30))};
 stat.in=snr(raw);stat.out=snr(dn);tr={raw,dn,ev,clean};shot=ev}
function fire(){if(!src)return;compute();ts=T0;packets.forEach(p=>scene.remove(p));packets=[];sent=false;ui()}

/* ---- scene ---- */
const box=$('v'),ren=new THREE.WebGLRenderer({antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.localClippingEnabled=true;box.appendChild(ren.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#bfa88a');scene.fog=new THREE.FogExp2(0xbfa88a,.005);ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
const cam=new THREE.PerspectiveCamera(45,1,.1,500);cam.position.set(12,16,68);
const oc=new OrbitControls(cam,ren.domElement);oc.target.set(0,-9,0);oc.enableDamping=true;
scene.add(new THREE.HemisphereLight(0xbfd8ff,0x553322,.65));const sun=new THREE.DirectionalLight(0xffe2b8,.9);sun.position.set(25,40,20);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.001;scene.add(sun);
const mat=(c,o=1)=>new THREE.MeshLambertMaterial({color:c,transparent:o<1,opacity:o,depthWrite:o==1});
function mesh(g,m,x=0,y=0,z=0,p=scene){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const Bx=(a,b,c)=>new THREE.BoxGeometry(a,b,c),Cy=(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,n);
function label(t,x,y,z,col='#C9D6E8'){const c=document.createElement('canvas');c.width=512;c.height=48;const g=c.getContext('2d');g.font='28px monospace';g.fillStyle=col;g.fillText(t,4,34);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(18,1.7,1);s.position.set(x,y,z);scene.add(s)}
const ground=[];

L.forEach((l,i)=>{const h=l.b-l.t,g=Bx(56,h,30),m=mesh(g,tex(['#a9834f','#b8874a','#5d5a60'][i],[3,1,2][i]),0,-l.t-h/2,0);ground.push(m);
 m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:0x3b5175})));
 label(`L${i+1}  ${l.v} m/s  ${l.t}${i<2?'–'+l.b:'+'} m`,-18,-l.t-(i?3:2),15.5)});
const grid=new THREE.GridHelper(56,14,0x27395a,0x1c2a40);grid.scale.z=30/56;
for(let i=0;i<3;i++)mesh(Bx(56-i*8,2.5,5),tex('#c08a4e',0),0,1.2+i*2.5,-18-i*5);
const anom=mesh(Cy(AC.r,AC.r,4,40),mat(0xf59e0b,.35),AC.x,-16,AC.z);anom.material.depthTest=false;anom.castShadow=false;anom.renderOrder=2;
label('anomaly zone',AC.x+4,-16,15.5,'#F59E0B');

const drone=new THREE.Group(),rotors=[],leds=[],rack=[];scene.add(drone);
let xray=false;buildUav({drone,mesh,Bx,Cy,mat,rotors,leds});const podMesh=createNodeFactory({mesh,Bx,Cy,mat});
for(let i=0;i<4;i++){const g=podMesh(drone);g.scale.setScalar(.55);g.position.set(i%2?.55:-.55,-.65,i<2?-.4:.4);rack.push(g)}
drone.position.set(-18,8,8);
const wash=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(360),3)),new THREE.PointsMaterial({color:0x8aa4c8,size:.15,transparent:true,opacity:.6}));scene.add(wash);

const line=c=>{const g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(30000),3));const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:c,depthTest:false}));o.frustumCulled=false;scene.add(o);return o};
const wBlue=line(0x38bdf8),wAmb=line(0xf59e0b);
const clip=[new THREE.Plane(V(0,1,0),0)];
const air=[0x38bdf8,0xf59e0b].map(c=>mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:c,wireframe:true,transparent:true,opacity:.18,clippingPlanes:clip})));
/* ray position at time t; reflects upward at depth D */
function at(s1,t,D){const p=s1/600,path=segs(D),all=path.concat(path.slice().reverse());let r=0,z=0;
 for(let i=0;i<all.length;i++){const g=all[i],s=p*g.v,up=i>=path.length;
  if(s>=1)return null;const c=Math.sqrt(1-s*s),dt=g.h/c/g.v,u=Math.min(t,dt),len=u*g.v;r+=len*s;z+=(up?-1:1)*len*c;t-=u;if(t<=0)return{r,z,up}}return null}
const SIN=[...Array(22)].map((_,i)=>.249*i/21).concat([.3,.38,.47,.57,.68,.8,.92]);
function fronts(){let nb=0,na=0;const B=wBlue.geometry.attributes.position.array,A=wAmb.geometry.attributes.position.array;
 if(src&&!S.air&&ts>0&&ts<.06)for(let m=0;m<8;m++){const cx=Math.cos(m*Math.PI/4),cz=Math.sin(m*Math.PI/4);
  for(const amber of[false,true]){if(amber&&S.an==='none')continue;let prev=null;
   for(const s of SIN){let q=at(s,ts,amber?AC.d:35),pt=null;
    if(q&&q.z>=0){const x=src.x+cx*q.r,z=src.z+cz*q.r,hit=!amber||(q.up&&inAn(x,z));if(hit&&Math.abs(x)<28&&Math.abs(z)<15)pt=[x,-q.z,z]}
    if(pt&&prev&&Math.hypot(pt[0]-prev[0],pt[1]-prev[1])<6){const arr=amber?A:B;let n=amber?na:nb;arr.set(prev,n);arr.set(pt,n+3);amber?na+=6:nb+=6}prev=pt}}}
 [[wBlue,nb],[wAmb,na]].forEach(([w,n])=>{w.geometry.setDrawRange(0,n/3);w.geometry.attributes.position.needsUpdate=true});
 air.forEach((s,i)=>{const r=343*ts,h=drone.position.y;s.visible=S.air&&src&&ts>0&&r<40&&(!i||r>h);s.position.set(drone.position.x,i?-h:h,drone.position.z);s.scale.setScalar(Math.max(r,.01))})}

/* ---- flight ---- */
let goal=null,drop=false,queue=[],falling=null,hold=0,packets=[],sent=false,view='cut';const keys={};
const vel=V(0,0,0);
function go(x,z,d){goal=V(Math.max(-27,Math.min(27,x)),8,Math.max(-14,Math.min(14,z)));drop=d}
function release(){if(falling||pods.length>3)return;const g=podMesh(scene);g.position.copy(drone.position);g.position.y-=.7;falling={g,v:0};rack[pods.length].visible=false}
function reset(){pods.forEach(p=>scene.remove(p.g));if(falling)scene.remove(falling.g);pods=[];falling=null;src=shot=null;tr={};rack.forEach(r=>r.visible=true);queue=[];goal=null;S.auto=false;ts=1;ui()}
function survey(){reset();S.auto=true;queue=STATIONS.map(a=>a.slice());ui()}
function fly(dt){
 const P=drone.position;let tgt=null;const kx=(keys.d|0)-(keys.a|0),kz=(keys.s|0)-(keys.w|0);
 if(kx||kz){S.auto=false;queue=[];goal=null;tgt=V(kx,0,kz).setLength(9)}
 if(!goal&&S.auto&&!falling&&hold<=0){const n=queue.shift();if(n)go(n[0],n[1],!!n[2]);else if(pods.length>3)queue=[[-18,9],[20,9],[20,-9],[-18,-9]];else{S.auto=false;ui()}}
 let want=tgt||V(0,0,0),alt=8;
 if(goal){const d=V(goal.x-P.x,0,goal.z-P.z),m=d.length();want=d.setLength(Math.min(10,m*2));if(drop&&m<.6)alt=2.2;
  if(m<.3&&(!drop||P.y<2.4)){if(drop)release();goal=null}}
 if(falling)alt=2.2;
 const old=vel.clone();vel.lerp(want,Math.min(1,dt*3));P.addScaledVector(vel,dt);P.x=Math.max(-27,Math.min(27,P.x));P.z=Math.max(-14,Math.min(14,P.z));
 P.y+=(alt-P.y)*Math.min(1,dt*2);
 const acc=vel.clone().sub(old).divideScalar(dt||1);
 drone.rotation.z=-(acc.x*.02+vel.x*.015);drone.rotation.x=acc.z*.02+vel.z*.015;
 if(falling){const f=falling;f.v+=9.81*dt;f.g.position.y-=f.v*dt;
  if(f.g.position.y<=1.1){f.g.position.y=1.1;const p={g:f.g,x:f.g.position.x,z:f.g.position.z};pods.push(p);falling=null;src=p;hold=2;land(p);fire()}}
 hold-=dt}

/* ---- UI ---- */
const row=(k,v)=>`<tr><td>${k}</td><td>${v}</td></tr>`,ms=t=>(t*1000).toFixed(2)+' ms',db=v=>(20*Math.log10(Math.abs(v)+1e-30)).toFixed(1)+' dB';
function ui(){
 ['rot','den','auto'].forEach(k=>$(k).classList.toggle('on',S[k]));$('air').classList.toggle('on',S.air);$('pzt').classList.toggle('on',!S.air);
 anom.visible=S.an!=='none';const c=CAL[S.cal],an=shot&&shot.find(e=>e.n==='anomaly');
 const loss=1-4*Za*Zs/(Za+Zs)**2;
 $('tm').innerHTML=row('Modal peak (preset)',c.f+' Hz')+row('Centroid (preset)',c.c+' Hz')+row('λ in sandstone',(2400/c.f).toFixed(2)+' m')+
 row('Air–soil reflection',(loss*100).toFixed(2)+' %')+row('Coupling',S.air?'AIRBORNE: blind':'PZT in soil')+
 row('Anomaly Δt (source)',an?ms(an.t):'no echo')+row('Anomaly R',an?an.r.toFixed(3):'–')+row('Echo level',an?db(an.a*(S.air?1-loss:1))+' re 1 m':'–')+
 row('SNR raw',shot?stat.in.toFixed(1)+' dB':'–')+(S.den&&shot?row('SNR denoised',stat.out.toFixed(1)+' dB')+row('Measured gain',(stat.out-stat.in).toFixed(1)+' dB')+row('Coefficients zeroed',stat.shr.toFixed(0)+' %'):'')+
 row('Rotor',S.rot?'72 Hz + 144/216/288':'noise off')+row('Pods / all-up mass',pods.length+'/4, '+((420+185*(4-pods.length))/1000).toFixed(2)+' kg AUW');
 $('pt').innerHTML=src?pods.map((p,i)=>{const e=events(src,p).find(q=>q.n==='anomaly');return row(`P${i+1}${p===src?' (source)':''} x=${Math.hypot(p.x-src.x,p.z-src.z).toFixed(1)} m`,e?ms(e.t):'misses zone')}).join(''):row('Drop a pod to start','')}
function scope(){const c=$('sc'),g=c.getContext('2d'),d=Math.min(devicePixelRatio,2),w=c.clientWidth,h=c.clientHeight;
 if(c.width!==w*d){c.width=w*d;c.height=h*d}g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 const X=t=>(t-T0)/.075*w;g.font='10px JetBrains Mono,monospace';g.strokeStyle='#14203A';g.fillStyle='#7F93B0';
 for(let t=-.01;t<.06;t+=.01){g.beginPath();g.moveTo(X(t),0);g.lineTo(X(t),h);g.stroke();g.fillText(Math.round(t*1000)+' ms',X(t)+2,h-3)}
 g.fillText(S.den?'Denoised trace (time-varying gain)':'Raw trace (time-varying gain)',6,12);
 if(!shot)return;const y=S.den?tr.dn:tr.raw,G=i=>(1+Math.max(0,T0+i/FS)/.004)**2;
 g.strokeStyle='#38BDF8';g.beginPath();for(let i=0;i<N&&T0+i/FS<=ts;i++){const v=h/2-Math.max(-.45,Math.min(.45,y[i]*G(i)*8))*h;i?g.lineTo(X(T0+i/FS),v):g.moveTo(0,v)}g.stroke();
 shot.forEach((e,i)=>{if(e.n==='direct'||e.t>.06)return;const a=e.n==='anomaly';g.strokeStyle=g.fillStyle=a?'#F59E0B':'#52698C';g.beginPath();g.moveTo(X(e.t),16);g.lineTo(X(e.t),h-14);g.stroke();g.fillText(e.n,X(e.t)+3,16+i*11)})}

$('fire').onclick=fire;$('auto').onclick=survey;$('reset').onclick=reset;
const change=()=>{compute();ui()};
$('an').onchange=e=>{S.an=e.target.value;change()};$('cal').onchange=e=>{S.cal=+e.target.value;fire();ui()};
$('air').onclick=()=>{S.air=true;change();fire()};$('pzt').onclick=()=>{S.air=false;change();fire()};
$('rot').onclick=()=>{S.rot=!S.rot;change()};$('den').onclick=()=>{S.den=!S.den;change()};
document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{view=b.dataset.c;document.querySelectorAll('[data-c]').forEach(o=>o.classList.toggle('on',o===b));
 if(view==='cut'){cam.position.set(12,16,68);oc.target.set(0,-9,0)}if(view==='top'){cam.position.set(0,62,.1);oc.target.set(0,0,0)}});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=1;if(k==='e')release()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
let down;ren.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
ren.domElement.addEventListener('pointerup',e=>{if(!down||e.button||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
 const b=ren.domElement.getBoundingClientRect(),rc=new THREE.Raycaster();rc.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
 const p=rc.ray.intersectPlane(new THREE.Plane(V(0,1,0),0),V(0,0,0));if(p&&Math.abs(p.x)<28&&Math.abs(p.z)<15){S.auto=false;queue=[];go(p.x,p.z,pods.length<4);ui()}});

let last=performance.now(),clock=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;fly(dt);
 const P=drone.position;rotors.forEach((r,i)=>r.rotation.y+=(i%2?-1:1)*dt*55);leds.forEach(l=>l.visible=clock%1<.8);
 const w=wash.geometry.attributes.position;for(let i=0;i<120;i++){const u=(clock*1.8+i/120*7)%1,a=i*2.4,r=1+u*u*3;w.setXYZ(i,P.x+Math.cos(a)*r,Math.max(.05,P.y-u*P.y*1.1),P.z+Math.sin(a)*r)}w.needsUpdate=true;
 pods.forEach(p=>p.g.position.x=p.x+(S.rot?Math.sin(clock*452)*.03*Math.min(1,6/P.distanceTo(p.g.position)):0));
 if(ts<.06)ts+=dt*.01; /* 100x slow motion */
 frame(dt);fronts();
 const last_=shot&&!S.air&&Math.max(...shot.filter(e=>e.n==='anomaly'||e.n==='basement').map(e=>e.t));
 if(src&&!sent&&last_&&ts>last_){sent=true;tx();for(let i=0;i<5;i++){const m=mesh(new THREE.TorusGeometry(.5,.06,6,20),new THREE.MeshBasicMaterial({color:0xa78bfa}));m.userData={u:-i*.18,a:src};packets.push(m)}}
 packets.forEach(m=>{const u=m.userData.u+=dt*1.2;m.visible=u>0&&u<1;m.position.set(m.userData.a.x,.8,m.userData.a.z).lerp(P,Math.max(0,u));m.lookAt(P)});
 if(view==='follow'){const d=P.clone().sub(oc.target);oc.target.add(d);cam.position.add(d);const o=cam.position.clone().sub(P);if(o.length()>22)cam.position.copy(P).add(o.setLength(18))}
 fit()
 oc.update();ren.render(scene,cam);scope();requestAnimationFrame(loop)}
/* ---- field layer ---- */
const slab=mesh(Bx(10,.3,8),tex('#8d8478',2),-16,.15,-7);label('bare rock: no coupling',-16,2,-7);
for(let i=0;i<60;i++){const q=mesh(new THREE.DodecahedronGeometry(.3+Math.random()*.7),tex('#a87a4a',2),Math.random()*54-27,.2,-15-Math.random()*2);q.rotation.set(i,i*2,0)}
[air[0],air[1]].forEach(a=>a.castShadow=a.receiveShadow=false);
const dc=document.createElement('canvas');dc.width=dc.height=32;{const g=dc.getContext('2d'),q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,32,32)}
Object.assign(wash.material,{map:new THREE.CanvasTexture(dc),color:new THREE.Color('#d9b98a'),size:1.8,depthWrite:false});wash.material.needsUpdate=true;
let puffs=[],ac,hum,audio=true,shotAt=-1e9;
const ring=mesh(new THREE.TorusGeometry(1,.1,8,32),new THREE.MeshBasicMaterial({color:0x34d399}));ring.rotation.x=Math.PI/2;ring.visible=false;
const beam=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0,0,0),V(0,1,0)]),new THREE.LineBasicMaterial({color:0xc4b5fd}));beam.frustumCulled=false;scene.add(beam);
function initAudio(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();hum=ac.createGain();hum.gain.value=0;hum.connect(ac.destination);[72,144,216].forEach(f=>{const o=ac.createOscillator();o.type='triangle';o.frequency.value=f;o.connect(hum);o.start()})}ac.resume();hum.gain.value=audio?.015:0}
function thump(delay,vol,f){if(!ac||!audio)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f/3,t+.25);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.4)}
addEventListener('pointerdown',initAudio);addEventListener('keydown',initAudio);
$('au').onclick=()=>{audio=!audio;initAudio();$('au').textContent='Audio: '+(audio?'ON':'OFF');$('au').classList.toggle('on',audio)};
function status(){const bad=S.air||!src||src.cpl<.5;$('st').className=bad?'bad':'';$('st').textContent=S.air?'COUPLING FAIL: airborne (99.8% reflected)':!src?'No pod coupled':bad?'COUPLING FAIL: hard rock, transducers not seated':'COUPLING LOCK 94% (preset), Z-match OK'}
function land(p){const rock=Math.abs(p.x+16)<5&&Math.abs(p.z+7)<4;p.cpl=rock?.18:.94;p.g.position.y=rock?1.2:1.1;p.end=rock?.6:.3;
 thump(0,.5,180);
 for(let i=0;i<30;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:wash.material.map,color:0xd9b98a,transparent:true,depthWrite:false}));m.position.set(p.x,.3,p.z);scene.add(m);const a=Math.random()*6.3;puffs.push({m,v:V(Math.cos(a)*4,1+Math.random()*3,Math.sin(a)*4),a:1})}}
const fire0=fire;fire=()=>{if(!src)return;fire0();status();shotAt=performance.now();thump(0,.6,110);const e=shot.find(q=>q.n==='anomaly');if(e&&!S.air&&src.cpl>.5)thump(e.t*100,.2,200)};$('fire').onclick=fire;
let spec=[],cen=0;const compute0=compute;compute=()=>{compute0();spec=[];if(!shot)return;({spec,cen}=dsp.spectrum(S.den?tr.dn:tr.raw,S.band))};
const reset0=reset;reset=()=>{reset0();ring.visible=false;spec=[];status()};$('reset').onclick=reset;
for(const e of['an','air','pzt'])$(e).addEventListener(e==='an'?'change':'click',status);
$('cnn').innerHTML=[3,4,5,6,7].map(i=>`<div class="l">conv1d_${i}<i><b></b></i></div>`).join('');
let seq=0;function tx(){const b=new DataView(new ArrayBuffer(32)),e=shot.find(q=>q.n==='anomaly'),i16=(o,v)=>b.setInt16(o,Math.max(-32768,Math.min(32767,Math.round(v)))),c=CAL[S.cal],id=pods.indexOf(src)+1;
 b.setUint16(0,0x5748);b.setUint8(2,1);b.setUint8(3,id);b.setUint16(4,++seq);b.setUint8(6,(src.cpl>.5)|S.rot<<1|S.den<<2);b.setUint8(7,['water','air','brine','none'].indexOf(S.an));
 b.setUint32(8,e?Math.round(e.t*1e6):0);i16(12,e?2000*Math.log10(Math.abs(e.a)):-32768);i16(14,stat.in*100);i16(16,stat.out*100);i16(18,e?e.r*1000:0);i16(20,src.x*100);i16(22,src.z*100);b.setUint16(24,c.f);b.setUint16(26,c.c*10);
 let crc=0xffff;for(let i=0;i<30;i++){crc^=b.getUint8(i)<<8;for(let j=0;j<8;j++)crc=(crc&0x8000?crc<<1^0x1021:crc<<1)&0xffff}b.setUint16(30,crc);
 const h=[...new Uint8Array(b.buffer)].map(v=>v.toString(16).padStart(2,'0'));
 $('log').textContent+=`[TX ${seq}] P${id} dt=${e?(e.t*1000).toFixed(2)+'ms':'none'} mesh → gateway\n${h.slice(0,16).join(' ')}\n${h.slice(16).join(' ')}\n`;$('log').scrollTop=1e6;const n=seq;window.crypto&&crypto.subtle&&crypto.subtle.digest('SHA-256',b.buffer).then(d=>{$('log').textContent+=`SHA-256 [TX ${n}] ${[...new Uint8Array(d)].map(v=>v.toString(16).padStart(2,'0')).join('')}\n`;$('log').scrollTop=1e6})}
scope=function(){const d=Math.min(devicePixelRatio,2),prep=id=>{const c=$(id),w=c.clientWidth,h=c.clientHeight,g=c.getContext('2d');if(c.width!==Math.floor(w*d)){c.width=w*d;c.height=h*d}g.setTransform(d,0,0,d,0,0);g.fillStyle='#070B12';g.fillRect(0,0,w,h);g.font='10px JetBrains Mono,monospace';return{g,w,h}};
 let{g,w,h}=prep('sc');const H=h/2,X=t=>(t-T0)/.075*w;
 [[S.band?'CH1 raw ADS1256 24-bit @ 2 kSPS (TVG view)':'CH1 raw STM32 12-bit ADC 16 kHz (TVG)','#F59E0B',tr.raw],[S.den?'CH2 QAWS wavelet denoised':'CH2 denoiser bypassed','#34d399',S.den?tr.dn:tr.raw]].forEach(([n,col,y],k)=>{const mid=H*k+H/2+8;g.fillStyle=col;g.fillText(n,5,H*k+11);g.strokeStyle='#14203A';g.strokeRect(0,H*k,w,H);
  if(!y||!shot)return;g.strokeStyle=col;g.beginPath();for(let i=0;i<N&&T0+i/FS<=ts;i++){const v=mid-Math.max(-.45,Math.min(.45,y[i]*(1+Math.max(0,T0+i/FS)/.004)**2*8))*(H-22);g.lineTo(X(T0+i/FS),v)}g.stroke()});
 const e=shot&&shot.find(q=>q.n==='anomaly');if(e){g.fillStyle=g.strokeStyle='#fff';g.beginPath();g.moveTo(X(e.t),14);g.lineTo(X(e.t),h);g.stroke();g.fillText('echo '+(e.t*1000).toFixed(2)+' ms',X(e.t)+3,H-4)}
 g.fillStyle='#C9D6E8';if(shot)g.fillText(`Measured Sim ΔSNR ${S.den?(stat.out-stat.in).toFixed(1):'0.0'} dB, noise energy removed ${S.den?(100*(1-10**((stat.in-stat.out)/10))).toFixed(1):'0.0'}%`,5,h-18);g.fillText(S.band?'REV 2.1 Spec: +18 dB ΔSNR | 99.2% clutter cut':'Bench Ref: +9.9 dB ΔSNR | 75.49 dB Tap SNR',5,h-5,w-10);
 ({g,w,h}=prep('fft'));const c=CAL[S.cal],x=f=>f/(S.band?256:4000)*w,m=Math.max(...spec,1e-30);g.fillStyle='#38BDF8';spec.forEach((v,i)=>g.fillRect(x(i*(S.band?4:62.5)),h-14,w/70,-v/m*(h-60)));
 [[c.f,'#F59E0B'],[c.c,'#f472b6'],[S.band?200:3000,'#7F93B0']].forEach(([f,col])=>{g.fillStyle=col;g.fillRect(x(f),46,1,h-60)});
 g.fillStyle='#F59E0B';g.fillText(`modal ${c.f} Hz`,4,11);g.fillStyle='#f472b6';g.fillText(`ref centroid ${c.c}`,4,23);g.fillStyle='#C9D6E8';g.fillText(shot?`sim centroid ${cen.toFixed(0)}`:'no capture',4,35);g.fillStyle='#7F93B0';g.fillText(S.band?'0      200 Hz limit 256':'0      bench tap 3k  4k',4,h-3)};
function frame(dt){const low=Math.max(0,1-(drone.position.y-2)/7);wash.material.opacity=.05+.4*low;
 puffs=puffs.filter(p=>{p.a-=dt*.7;p.m.position.addScaledVector(p.v,dt);p.v.multiplyScalar(.96);p.m.scale.setScalar(2.5-p.a*2);p.m.material.opacity=Math.max(0,p.a*.6);if(p.a>0)return true;scene.remove(p.m)});
 pods.forEach(p=>p.g.position.y=Math.max(p.end,p.g.position.y-dt*1.2));
 ring.visible=!!src&&src.cpl>.5&&!S.air;if(ring.visible){ring.position.set(src.x,.15,src.z);ring.scale.setScalar(1+.15*Math.sin(performance.now()/200))}
 beam.visible=packets.some(m=>m.visible);if(beam.visible){const a=beam.geometry.attributes.position;a.setXYZ(0,src?src.x:0,1,src?src.z:0);a.setXYZ(1,drone.position.x,drone.position.y,drone.position.z);a.needsUpdate=true}
 const k=dsp.cnnProgress(performance.now()-shotAt,+$('mcu').value);document.querySelectorAll('.l b').forEach((b,i)=>b.style.width=Math.max(0,Math.min(1,k-i))*100+'%')}
/* ---- panels, thesis, blueprint ---- */
let fitKey='';function fit(){const W=innerWidth,H=innerHeight,c=document.body.classList,th=c.contains('th'),t2=c.contains('t2'),mob=matchMedia('(max-width:720px),(orientation:portrait)').matches,k=[W,H,th,t2,mob].join();
 if(k===fitKey)return;fitKey=k;ren.setSize(W,H);cam.aspect=W/H;cam.fov=W<H?70:45;cam.setViewOffset(W,H,th||mob?0:176,th?0:mob?H*.18:t2?125:0,W,H);cam.updateProjectionMatrix()}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const n=b.dataset.t;document.querySelectorAll('[data-t]').forEach(o=>o.classList.toggle('on',o===b));document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.id==='t'+n));document.body.classList.toggle('t2',n==='2')});
const theatre=()=>{document.body.classList.toggle('th');document.activeElement.blur()};$('th').onclick=theatre;
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey)theatre()});
/* ---- shared scenario control ---- */
let timers=[],real=null;const later=(f,t)=>timers.push(setTimeout(f,t)),stop=()=>{timers.forEach(clearTimeout);timers=[]};
function demoPod(){if(pods.length||falling)return;const g=podMesh(scene);g.position.set(4,1.1,0);const p={g,x:4,z:0};pods.push(p);src=p;rack[0].visible=false;land(p)}
function set(o){S.auto=false;queue=[];goal=null;Object.assign(S,o);$('an').value=S.an;$('cal').value=S.cal;demoPod();fire();sent=false;ui();status()}
const showScope=()=>{if(innerWidth>720&&innerWidth>innerHeight)document.body.classList.add('t2')};
const fire1=fire;fire=()=>{real=null;fire1()};$('fire').onclick=fire;
/* ---- real tap: mic or WAV ---- */
$('t2').insertAdjacentHTML('afterbegin','<h2>Real acoustic input</h2><button id="mic">Test Real Physical Tap (Mic)</button><label>.WAV <input type="file" id="wav" accept=".wav,audio/wav"></label><div id="cls" class="card">Tap metal, stone or wood near the mic, or upload a capture.</div><small>Nearest-preset spectral match (peak + centroid), not the CNN. Results vary with mic and room.</small>');
const say=t=>$('cls').textContent=t;
function analyze(x,name){let m=0;for(const v of x)m=Math.max(m,Math.abs(v));if(m<.01)return say(name+': no tap detected (signal too quiet).');
 const on=Math.max(0,x.findIndex(v=>Math.abs(v)>.3*m)-16),a=new Float32Array(N);let pe=0,fe=0;
 for(let i=0;i<200;i++){a[i]=x[on-200+i]||0;pe+=a[i]**2/200}for(let i=0;i<256;i++){a[200+i]=x[on+i]||0;fe+=a[200+i]**2/256}
 const dn=dsp.denoise(a,S.band,stat),sp=[];let pk=0,best=0,u=0,w=0;
 for(let k=2;k<128;k++){let re=0,im=0;for(let i=0;i<256;i++){const p=2*Math.PI*k*i/256;re+=dn[200+i]*Math.cos(p);im+=dn[200+i]*Math.sin(p)}const v=Math.hypot(re,im),f=k*62.5;sp.push([f,v]);u+=f*v;w+=v;if(v>best){best=v;pk=f}}
 const cen=u/(w||1),d=CAL.slice(0,3).map(c=>Math.abs(Math.log(pk/c.f))+Math.abs(Math.log(cen/c.c))),n=d.indexOf(Math.min(...d)),lab=d[n]>.9?'Unrecognized':['Steel/Metal','Stone/Concrete','Wood'][n];
 real={raw:a.slice(200,456),dn:dn.slice(200,456),sp,best,pk,cen,lab};showScope();
 say(`${name}: ${lab} (distance ${d[n].toFixed(2)}). Peak ${pk} Hz, centroid ${cen.toFixed(0)} Hz. ${pe>1e-10?'Frame/pre-trigger '+(10*Math.log10(fe/pe)).toFixed(1)+' dB':'No pre-trigger noise in capture'}.`)}
$('wav').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const b=await new OfflineAudioContext(1,1,16000).decodeAudioData(await f.arrayBuffer());analyze(b.getChannelData(0),f.name)}catch(x){say('Could not decode that file.')}e.target.value=''};
let rec=false;$('mic').onclick=async()=>{if(rec)return;let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){return say('Mic unavailable or refused here. If you just allowed it, click again; otherwise upload a .WAV.')}
 rec=true;if(hum)hum.gain.value=0;const c=new(window.AudioContext||window.webkitAudioContext)(),p=c.createScriptProcessor(2048,1,1),q=[];let hit=false;c.createMediaStreamSource(st).connect(p);p.connect(c.destination);say('Recording: tap now (10 s).');
 const end=()=>{if(!rec)return;rec=false;clearTimeout(to);p.disconnect();st.getTracks().forEach(t=>t.stop());c.close();if(hum&&audio)hum.gain.value=.015};
 const to=setTimeout(()=>{end();say('No tap heard. Try again, closer to the mic.')},10000);
 p.onaudioprocess=async e=>{if(!rec)return;const d=e.inputBuffer.getChannelData(0).slice();q.push(d);
  if(!hit){if(q.length>3){if(d.some(v=>Math.abs(v)>.15))hit=true;else q.shift()}return}
  end();const len=q.length*2048,o=new OfflineAudioContext(1,Math.ceil(len*16000/c.sampleRate),16000),b=o.createBuffer(1,len,c.sampleRate);q.forEach((k,i)=>b.getChannelData(0).set(k,i*2048));const n=o.createBufferSource();n.buffer=b;n.connect(o.destination);n.start();analyze((await o.startRendering()).getChannelData(0),'Live mic')}};
const scope1=scope;scope=function(){scope1();if(!real)return;const cv=(id)=>{const c=$(id),g=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight;g.fillStyle='#070B12';g.fillRect(0,0,w,h);return{g,w,h}};
 let{g,w,h}=cv('sc');[[real.raw,'#F59E0B','CH1 REAL capture, 256 samples @ 16 kHz'],[real.dn,'#34d399','CH2 wavelet denoised']].forEach(([y,col,t],k)=>{const m=Math.max(...real.raw.map(Math.abs));g.fillStyle=g.strokeStyle=col;g.fillText(t,5,k*h/2+11);g.beginPath();y.forEach((v,i)=>g.lineTo(i/255*w,(k+.5)*h/2+4-v/m*h*.19));g.stroke()});
 ({g,w,h}=cv('fft'));g.fillStyle='#38BDF8';real.sp.forEach(([f,v])=>g.fillRect(f/8000*w,h-14,1.5,-v/real.best*(h-50)));g.fillStyle='#C9D6E8';g.fillText(real.lab,4,11);g.fillText(`peak ${real.pk} / cen ${real.cen.toFixed(0)}`,4,23);g.fillText('0 to 8 kHz',4,h-3)};
/* ---- tab 3 ---- */
const sl=(id,l,a,b,v,st=1)=>`<div>${l}: <b id="${id}v">${v}</b><input type="range" id="${id}" min="${a}" max="${b}" step="${st}" value="${v}"></div>`;
$('t3').innerHTML=`<div class="card"><h3>1. Blind drilling CapEx</h3>${sl('ha','Hectares',1,50,10)}${sl('nd','Nodes per hectare',1,30,10)}${sl('bh','Boreholes',10,500,100,10)}${sl('dr','Dry-hole rate %',0,60,30)}${sl('co','Cost per dry hole ₹L',5,10,7.5,.5)}${sl('av','Dry holes avoided % (assumed)',0,100,50,5)}<div id="sav"></div><button id="p1">Show screening survey</button></div>
<div class="card"><h3>2. Coupling and rotor noise</h3><button id="p2">Demonstrate Failure vs. Fix</button><div id="p2o"></div></div>
<div class="card"><h3>3. Zero-cloud edge autonomy</h3><button id="p3">Simulate Cloud Blackout</button><div id="p3o">298.63 KB INT8 model, ESP32 WiFi/BT mesh.</div></div>
<div class="card"><h3>4. Provenance</h3><button id="p4">Hash current run (SHA-256)</button><div id="p4o" style="word-break:break-all"></div><div class="tag" style="color:#34d399">[BENCH VERIFIED] +9.9 dB ΔSNR, 75.49 dB tap SNR, 298.63 KB INT8</div><div class="tag">[FIELD TARGET] 1.5 km link, dry-hole savings, quarry detection accuracy</div></div>`;
function savings(){const v=k=>+$(k).value;['ha','nd','bh','dr','co','av'].forEach(k=>$(k+'v').textContent=v(k));const loss=v('bh')*v('dr')/100*v('co')*1e5,scr=v('ha')*v('nd')*1525,net=loss*v('av')/100-scr,f=n=>'₹'+(n/1e5).toFixed(2)+' L';
 $('sav').innerHTML=`Dry-hole loss ${f(loss)}<br>Screening ${f(scr)}<br><b style="color:${net<0?'#f87171':'#34d399'}">Modelled net saving ${f(net)}</b><br>Break-even avoidance ${loss?(100*scr/loss).toFixed(1)+'%':'n/a'}`}
$('t3').oninput=savings;savings();
$('p1').onclick=()=>{stop();survey()};
$('p2').onclick=()=>{stop();showScope();set({air:true,rot:true,den:false,an:'water',cal:1});$('p2o').textContent='FAILURE: airborne mic + 4320 RPM. 99.8% reflected.';later(()=>{set({air:false,den:true});$('p2o').textContent=`FIX: coupled PZT + QAWS. Echo restored; measured ΔSNR ${(stat.out-stat.in).toFixed(1)} dB.`},5000)};
$('p3').onclick=()=>{stop();showScope();set({air:false});$('p3o').textContent='Cloud and cellular: DOWN. Local pipeline running, ESP32 mesh relay follows. Architecture simulation; hardware test is the proof. +35.27 dB margin, 340.4 h LiPo.'};
$('p4').onclick=async()=>{const run=JSON.stringify({t:new Date().toISOString(),S,pods:pods.map(p=>[p.x,p.z]),stat});try{const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(run));$('p4o').textContent='Simulated run: '+[...new Uint8Array(d)].map(v=>v.toString(16).padStart(2,'0')).join('')}catch(e){$('p4o').textContent='Hashing unavailable here.'}};
/* ---- tab 4 ---- */
const DAYS=[
['F3 + 4320 RPM stress test','Bench ref +9.9 dB ΔSNR','Is the replay your bench data?','No. It is a simulation of the test condition; the bench record is separate.',()=>set({air:false,rot:true,den:true,cal:1,an:'water'})],
['Edge INT8 model','305,793 params; 298.63 KB; 26.58 dB SQNR','Does SQNR show detection accuracy?','No. It measures quantization fidelity. Accuracy needs labelled field data.',()=>set({rot:false,den:true})],
['3000 Hz tap resonance','Tap ref 75.49 dB SNR','Does a bench tap prove field range?','No. Field SNR and range must be measured.',()=>set({air:false,rot:false,cal:3})],
['Substrate classification','Steel, stone, wood presets','Are three presets a classifier?','They are reference signatures. Report a confusion matrix on unseen samples.',()=>[0,1,2].forEach(c=>later(()=>set({cal:c,air:false}),c*3000))],
['4-node deployment','420 g + 4 × ~185 g = 1.16 kg AUW','Can the airframe lift it?','Thrust margin must be shown by flight test.',()=>survey()],
['Buyer discovery','Targets: MECL, NMDC, Coal India','Who pays?','Name the buyer, budget and current alternative.'],
['Quarry pilot LOI','TEXMiN IIT-ISM testbed; status set below','Is there a signed pilot?','Answer with the status shown here, and nothing stronger.']];
const load=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function day(n,run){stop();const d=DAYS[n-1],loi=load('loi')||DEFAULT_FIELD_STATE.loiStatus,url=DEPLOY_LINKS['day'+n];
 const tag=n<5?'AUDITED BENCH':n==5?'PHASE-1 HARDWARE BUDGET':loi==='Pilot active'?'ACTIVE COMMERCIAL PILOT':n==6?'DISCOVERY':'LOI: '+loi.toUpperCase();
 $('t4').innerHTML=DAYS.map((_,i)=>`<button data-d="${i+1}" class="${i+1===n?'on':''}">Day ${i+1}</button>`).join('')+`<div class="card"><span class="tag">[${tag}]</span><h3>${d[0]}</h3><div>${d[1]}</div></div><div class="card"><h3>Partner grill: ${d[2]}</h3><div>${d[3]}</div></div>`+
 (n<6?`<small>Live replay is simulated.</small>${url?`<a class="go" href="${url}" target="_blank" rel="noopener">Open Live Proof Console ↗</a>`:'<button disabled>Open Live Proof Console ↗ (URL not set)</button>'}`:(n==7?`<select id="loi">${['Not started','In discussion','LOI signed','Pilot active'].map(o=>`<option${o===loi?' selected':''}>${o}</option>`).join('')}</select>`:'')+`<textarea id="note" rows="6" placeholder="${n==6?'Buyer discovery notes':'LOI status notes'}"></textarea><small>Saved in this browser only.</small>`);
 $('t4').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>day(+b.dataset.d,true));
 if($('note')){$('note').value=load('n'+n)||(n===6?DEFAULT_FIELD_STATE.discoveryNotes:DEFAULT_FIELD_STATE.loiNotes);$('note').oninput=e=>save('n'+n,e.target.value)}if($('loi'))$('loi').onchange=e=>{save('loi',e.target.value);day(7)};
 if(run&&d[4]){showScope();d[4]()}}
day(1);
setTimeout(()=>{if(!pods.length&&!falling&&!S.auto)survey()},600);
/* ---- REV 2.1: X-ray, voxels, band, chain ---- */
$('t1').insertAdjacentHTML('afterbegin','<button id="xr">X-Ray PCB View</button><button id="vx">GeoSense 3D Voxel Grid: OFF</button><div id="vxo"></div><small>Node v2.1: Al 6061-T6, 120×80 mm, 52,700 mm³, 142.3 g. 4 × PZT-4. Chassis 142.3 g, loaded ~185 g. 4 nodes + 420 g airframe = 1.16 kg AUW.</small>');
let vox=false;const voxels=[];
for(let x=-8;x<=8;x+=2)for(let z=-8;z<=8;z+=2)for(const y of[-15,-17]){if(Math.hypot(x,z)>9)continue;const m=mesh(Bx(1.5,1.5,1.5),new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false}),AC.x+x,y,z);m.castShadow=m.receiveShadow=false;m.renderOrder=3;m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthTest:false})));m.visible=false;voxels.push(m)}
let vlog='';function voxelise(){const a=AN[S.an],R=a?Math.abs((a[0]*a[1]-Zr)/(a[0]*a[1]+Zr)):0;let hi=0,lo=0;
 voxels.forEach(m=>{let c=0;if(!S.air)for(const p of pods)c=Math.max(c,99*Math.min(1,R/.14)*(p.cpl<.5?.3:1)*Math.exp(-(((p.x-m.position.x)**2+(p.z-m.position.z)**2)/196)));
  m.visible=vox&&R>0&&c>20;if(c>=75)hi++;else if(c>20)lo++;m.material.color.set(c>=75?(R>.5?'#F59E0B':'#34d399'):'#64748b');m.material.opacity=c>=75?.5:.18});
 const kind=S.an==='brine'?'porous brine / Li-REE screening candidate':'fracture / void candidate';
 $('vxo').textContent=!pods.length?'Deploy a node to score voxels.':!R?'Intact: no impedance contrast, nothing flagged.':`${hi} voxels ≥75% (${kind}). ${lo} below gate → retrain log. Surrogate confidence.`;
 const line=`[RETRAIN LOG] ${lo} voxels < 75% (${S.an})`;if(vox&&lo&&line!==vlog){vlog=line;$('log').textContent+=line+'\n'}}
$('vx').onclick=()=>{vox=!vox;$('vx').textContent='GeoSense 3D Voxel Grid: '+(vox?'ON':'OFF');$('vx').classList.toggle('on',vox);voxelise()};
$('xr').onclick=()=>{xray=!xray;$('xr').classList.toggle('on',xray);if(xray){if(src){view='xr';cam.position.set(src.x+1.5,4,src.z+3.5);oc.target.set(src.x,.3,src.z)}}else document.querySelector('[data-c="cut"]').click()};
const ui1=ui;ui=()=>{ui1();voxelise()};
CAL.push({f:60,c:'n/a',k:1.5});S.band=false;let prevCal=1;
document.body.insertAdjacentHTML('beforeend','<div id="band"><button id="bs">Subsurface Seismic Array (REV 2.1: 1–200 Hz | ADS1256 24-bit @ 2 kSPS | STM32F4 168 MHz | QAWS +18 dB SNR, 99.2% clutter cut | ~10 ms 1D-CNN)</button><button id="bb" class="on">Shallow Acoustic Bench (16 kHz | Real Tap 75.49 dB SNR | INT8 305,793 params, 298.63 KB)</button></div>');
function band(b){if(b===S.band)return;if(b){prevCal=S.cal;S.cal=4}else S.cal=prevCal;S.band=b;$('bs').classList.toggle('on',b);$('bb').classList.toggle('on',!b);$('mcu').value=b?'10':'106.73';demoPod();fire();ui()}
$('bs').onclick=()=>band(true);$('bb').onclick=()=>band(false);
$('cal').addEventListener('change',()=>{S.band=false;$('bs').classList.remove('on');$('bb').classList.add('on');fire();ui()});
const set1=set;set=o=>{if('cal'in o){S.band=false;$('bs').classList.remove('on');$('bb').classList.add('on')}set1(o)};
$('t2').insertAdjacentHTML('afterbegin','<h2>REV 2.1 signal chain</h2>'+['4× PZT-4','LM358 / AD8221 BPF','ADS1256 24-bit SPI','STM32F4 (QAWS + 1D-CNN)','ESP32 Mesh','GeoSense Voxel UI'].map(n=>`<div class="ch">${n}</div>`).join(''));
const frame1=frame;frame=dt=>{frame1(dt);const k=(performance.now()-shotAt)/350;document.querySelectorAll('.ch').forEach((e,i)=>e.classList.toggle('lit',k>=i&&k<i+1.5));
 pods.forEach(p=>{let a=0;if(xray&&src&&!S.air&&ts<.06)for(const e of events(src,p))a=Math.max(a,1-Math.abs(ts-e.t)/.003);p.g.lid.material.opacity=xray?.12:1;p.g.chips.forEach(c=>{c.tag.visible=xray;c.material.emissiveIntensity=xray?Math.max(0,a)*2:0})})};
$('t3').insertAdjacentHTML('afterbegin','<div class="card"><h3>Technical pack and go-to-market</h3><div>Al 6061-T6, 142.3 g node. TEXMiN IIT-ISM testbeds. Beachhead: MECL, NMDC, Coal India. TRL 4 → TRL 6.<br>HaaS ₹50K–2L/mo + DaaS ₹15K–80K/mo, alongside the 7-day validation proofs.</div><span class="tag">[TARGET ACCOUNTS] [PLANNED PRICING]</span></div>');
/* ---- live field test ---- */
const STATIONS=[[-2,5,1],[10,5,1],[10,-5,1],[-2,-5,1]];let paused=false,cyc=0,turn=0,anKey='';
const cov=voxels.map(()=>0);
const rays=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x67e8f9,transparent:true,opacity:.7,depthTest:false}));rays.frustumCulled=false;scene.add(rays);
function accum(){if(S.an!==anKey||!pods.length){cov.fill(0);anKey=S.an}const pts=[];if(src&&!S.air&&S.an!=='none')pods.forEach(q=>{const mx=(src.x+q.x)/2,mz=(src.z+q.z)/2,w=Math.min(src.cpl,q.cpl);
  pts.push(V(src.x,0,src.z),V(mx,-14,mz),V(mx,-14,mz),V(q.x,0,q.z));voxels.forEach((m,i)=>cov[i]+=w*coverageKernel(mx-m.position.x,mz-m.position.z))});rays.geometry.dispose();rays.geometry=new THREE.BufferGeometry().setFromPoints(pts)}
voxelise=function(){const a=AN[S.an],R=contrast(a);let hi=0,lo=0;
 voxels.forEach((m,i)=>{const c=pods.length&&!S.air?voxelConfidence(R,cov[i]):0;m.visible=vox&&c>20;if(c>=75)hi++;else if(c>20)lo++;m.material.color.set(c>=75?(R>.5?'#F59E0B':'#34d399'):'#64748b');m.material.opacity=c>=75?.45:.14});
 $('vxo').textContent=!pods.length?'Awaiting first node.':!R?'Intact: nothing flagged.':`${hi} voxels ≥75% (${S.an==='brine'?'porous brine screening candidate':'fracture/void candidate'}), ${lo} below gate. Surrogate coverage score.`};
const fly1=fly;fly=dt=>{if(!paused)fly1(dt)};
const reset2=reset;reset=()=>{reset2();cov.fill(0);accum();ui()};$('reset').onclick=reset;$('auto').onclick=()=>{paused=false;survey()};
const fire2=fire;fire=()=>{if(!src)return;fire2();accum();ui()};$('fire').onclick=fire;
const frame2=frame;frame=dt=>{frame2(dt);const live=S.auto&&!paused,t=live?'Pause Survey':'Resume Survey';if($('pz').textContent!==t)$('pz').textContent=t;
 if(live&&pods.length>1&&!falling&&(cyc+=dt)>3){cyc=0;src=pods[turn++%pods.length];fire();sent=false}
 const step=Math.floor((performance.now()-shotAt)/350);pods.forEach((p,n)=>{p.g.led.visible=(performance.now()/400+n)%2<1;p.g.chips.forEach((c,i)=>c.material.emissiveIntensity=xray&&[0,0,0,0,1,2,3,4,-1][i]===step?2:0)})};
$('pz').onclick=()=>{if(S.auto&&!paused){paused=true;return}paused=false;if(!S.auto){stop();S.auto=true;goal=null;queue=STATIONS.slice(pods.length);ui()}};
$('xr2').onclick=()=>$('xr').click();$('vx2').onclick=()=>$('vx').click();$('th2').onclick=theatre;
new ResizeObserver(()=>document.documentElement.style.setProperty('--hh',document.querySelector('header').offsetHeight+'px')).observe(document.querySelector('header'));
$('vx').click();
ui();requestAnimationFrame(loop);

}
