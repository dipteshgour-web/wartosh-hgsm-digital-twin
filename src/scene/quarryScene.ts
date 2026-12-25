// @ts-nocheck -- carried over from the single-file build; not yet typed
/** Procedural strata textures, survey quadcopter and Al 6061-T6 sensor node models. */
import * as THREE from 'three';
export function tex(base,kind){const make=bump=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=bump?'#808080':base;g.fillRect(0,0,256,256);
 for(let i=0;i<5000;i++){const v=Math.random()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${kind==2?.3:.13})`;g.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1+Math.random()*2)}
 if(kind<2)for(let y=0;y<256;y+=kind?22:40){g.strokeStyle='rgba(60,30,10,.35)';g.lineWidth=1+Math.random()*3;g.beginPath();g.moveTo(0,y);for(let x=0;x<=256;x+=16)g.lineTo(x,y+Math.random()*9);g.stroke();
  if(kind){const x=Math.random()*256;g.beginPath();g.moveTo(x,y);g.lineTo(x+14,y+22);g.stroke()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,1);return t};
 return new THREE.MeshStandardMaterial({map:make(0),bumpMap:make(1),bumpScale:.25,roughness:.95})}
export function buildUav({drone,mesh,Bx,Cy,mat,rotors,leds}){
const std=(c,m=.3,r=.5)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r});
const carbon=std(0x14171c,.5,.35),steel=std(0x8b95a3,.9,.3),add=(g,m,x,y,z,p=drone)=>mesh(g,m,x,y,z,p);
add(Cy(.85,.95,.34,8),carbon,0,0,0);add(new THREE.SphereGeometry(.62,24,12,0,6.3,0,1.57),std(0x2b3a52,.6,.25),0,.16,0).scale.y=.6;
add(Cy(.05,.05,.55),steel,0,.65,-.35);add(Cy(.3,.3,.12,24),std(0xe5e7eb),0,.95,-.35);
add(Cy(.17,.17,.22,16),carbon,0,-.25,.72);add(Cy(.09,.09,.03,16),std(0xff2233,.2,.1),0,-.37,.72);
for(const q of[-1,1]){add(Bx(.07,.07,1.9),steel,q*1.1,-.55,0);add(Cy(.05,.05,1.5),carbon,q*.95,-.75,.8).rotation.z=q*.35;add(Cy(.05,.05,1.5),carbon,q*.95,-.75,-.8).rotation.z=q*.35;add(Bx(.1,.08,2.1),carbon,q*1.2,-1.45,0)}
for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,x=Math.cos(a)*2.4,z=Math.sin(a)*2.4,arm=new THREE.Group();drone.add(arm);arm.rotation.y=-a;
 add(Cy(.09,.12,2.45,12),carbon,1.2,.1,0,arm).rotation.z=-Math.PI/2+.08;
 add(Cy(.27,.27,.2,24),carbon,x,.24,z);add(Cy(.22,.26,.2,24),steel,x,.43,z);add(Cy(.05,.05,.16),steel,x,.6,z);
 const rt=new THREE.Group();rt.position.set(x,.68,z);drone.add(rt);for(const q of[-1,1]){const b=add(Bx(1.15,.025,.17),carbon,q*.6,0,0,rt);b.rotation.x=q*.22}
 add(Cy(1.2,1.2,.01,40),new THREE.MeshBasicMaterial({color:0xbfe3ff,transparent:true,opacity:.14,depthWrite:false}),0,0,0,rt).castShadow=false;rotors.push(rt);
 leds.push(add(new THREE.SphereGeometry(.12),new THREE.MeshBasicMaterial({color:z>0?0x22ff66:0xff2a2a}),x,.02,z))}
}
export function createNodeFactory({mesh,Bx,Cy,mat}){
const CHIPS=[['PZT1',-.65,-.38],['PZT2',.65,-.38],['PZT3',-.65,.38],['PZT4',.65,.38],['LM358+AD8221',-.45,0],['ADS1256',0,-.3],['STM32F4',.3,0],['ESP32',.05,.32],['TPS6300',.55,.02]];
function podMesh(p){const g=new THREE.Group(),al=new THREE.MeshStandardMaterial({color:0xc7ccd4,metalness:.8,roughness:.38});const bx=(a,b,c,m,x,y,z)=>mesh(Bx(a,b,c),m,x,y,z,g);
 const rr=(w,d,p)=>{const x=w/2,y=d/2,k=.14;p.moveTo(-x+k,-y);p.lineTo(x-k,-y);p.quadraticCurveTo(x,-y,x,-y+k);p.lineTo(x,y-k);p.quadraticCurveTo(x,y,x-k,y);p.lineTo(-x+k,y);p.quadraticCurveTo(-x,y,-x,y-k);p.lineTo(-x,-y+k);p.quadraticCurveTo(-x,-y,-x+k,-y);return p};
 const slab=(shape,h,y,m)=>{const e=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2});e.rotateX(-Math.PI/2);return mesh(e,m,0,y,0,g)};
 slab(rr(1.76,1.16,new THREE.Shape()),.04,-.2,al);const wall=rr(1.76,1.16,new THREE.Shape());wall.holes.push(rr(1.66,1.06,new THREE.Path()));slab(wall,.33,-.14,al);
 const board=document.createElement('canvas');board.width=512;board.height=320;{const k=board.getContext('2d');k.fillStyle='#08663f';k.fillRect(0,0,512,320);k.strokeStyle='#3fbf7f';for(let i=0;i<40;i++){k.beginPath();k.moveTo(i*13,0);k.lineTo(i*13,60+i*3);k.lineTo(i*13+40,110+i*3);k.lineTo(i*13+40,320);k.stroke()}k.fillStyle='#d4a62a';for(let i=0;i<90;i++)k.fillRect((i*97)%500,(i*53)%310,5,5);k.fillStyle='#fff';k.font='20px monospace';k.fillText('KiCad REV 2.1',320,305)}
 bx(1.62,.035,1.02,new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(board)}),0,-.1,0);
 bx(.04,.12,.3,mat(0x050505),.905,0,0);bx(.02,.05,.2,mat(0xb8c0cc),.92,0,0);
 g.led=mesh(new THREE.SphereGeometry(.05),new THREE.MeshBasicMaterial({color:0x34d399}),-.62,.32,.0,g);
 g.chips=CHIPS.map(([n,x,z])=>{const m=bx(n.length==4&&n[0]=='P'?.14:.28,.07,n[0]=='P'?.14:.2,new THREE.MeshStandardMaterial({color:0x141414,emissive:0x38bdf8,emissiveIntensity:0}),x,-.04,z);
  const c=document.createElement('canvas');c.width=192;c.height=32;const k=c.getContext('2d');k.font='bold 22px monospace';k.fillStyle='#fff';k.fillText(n,2,24);const t=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));t.scale.set(.75,.125,1);t.position.set(x+.1,.3,z);t.visible=false;g.add(t);m.tag=t;return m});
 [[-.65,-.38],[.65,-.38],[-.65,.38],[.65,.38]].forEach(([x,z])=>{const br=new THREE.MeshStandardMaterial({color:0xd4a62a,metalness:.85,roughness:.3});mesh(Cy(.15,.15,.09,24),br,x,-.25,z,g);mesh(new THREE.ConeGeometry(.06,.2,12),br,x,-.39,z,g).rotation.x=Math.PI});
 g.lid=slab(rr(1.76,1.16,new THREE.Shape()),.05,.23,al.clone());g.lid.material.transparent=true;
 for(const x of[-.76,.76])for(const z of[-.46,.46]){mesh(Cy(.075,.075,.05,6),mat(0x4b5563),x,.32,z,g);mesh(Cy(.03,.03,.06,6),mat(0x0b0e13),x,.325,z,g)}p.add(g);return g}
return podMesh;
}
