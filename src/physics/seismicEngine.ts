/** Layered ray tracing, impedance contrast and voxel coverage scoring. */
export const L=[{t:0,b:5,v:600,r:1600,Q:20},{t:5,b:25,v:2400,r:2300,Q:80},{t:25,b:35,v:4200,r:2700,Q:150}];
export const Z=(v:number,r:number)=>v*r,R=(a:number,b:number)=>(b-a)/(b+a),Zs=Z(600,1600),Zr=Z(2400,2300),Zb=Z(4200,2700),Za=415;
export const AN:Record<string,[number,number]|null>={water:[1480,1000],air:[343,1.2],brine:[1900,2150],none:null};
export const AC={x:4,z:0,r:10,d:14};
export function segs(D:number){return L.filter(l=>l.t<D).map(l=>({h:Math.min(l.b,D)-l.t,v:l.v,Q:l.Q}))}
export function ray(x:number,D:number){const s=segs(D);let a=0,b=.999999/Math.max(...s.map(q=>q.v));
 const X=(p:number)=>s.reduce((m,q)=>m+2*q.h*p*q.v/Math.sqrt(1-(p*q.v)**2),0);
 for(let i=0;i<50;i++){const m=(a+b)/2;X(m)>x?b=m:a=m}
 let t=0,len=0,q=0;for(const g of s){const c=Math.sqrt(1-(a*g.v)**2),l=2*g.h/c;len+=l;t+=l/g.v;q+=l/g.v/g.Q}return{t,len,q}}

/** |reflection coefficient| of an anomaly against the sandstone host. */
export const contrast=(a:[number,number]|null|undefined):number=>a?Math.abs(R(Zr,Z(a[0],a[1]))):0;
/** Weight a source-receiver midpoint gives a voxel (horizontal offsets in m). */
export const coverageKernel=(dx:number,dz:number):number=>Math.exp(-(dx*dx+dz*dz)/18);
/** Surrogate confidence (%) from contrast and coverage. Not a CNN output. */
export const voxelConfidence=(r:number,cov:number):number=>99*Math.min(1,r/.14)*(1-Math.exp(-cov/.6));
