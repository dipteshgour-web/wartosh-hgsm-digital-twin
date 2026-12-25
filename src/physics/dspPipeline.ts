/** Dual-band waveform, adaptive filtering, spectrum and CNN timing model. */
export const FS=16000,T0=-.015,N=1200;
export interface DspStat{shr?:number;in?:number;out?:number}
export const wav=(u:number,f:number,k:number):number=>u<0?0:Math.exp(-u*f*k)*Math.sin(2*Math.PI*f*u);
export function denoise(x:Float32Array,band:boolean,stat:DspStat):Float32Array{let a=x.slice(),out=new Float32Array(N),zero=0,tot=0;
 for(let j=0;j<(band?2:6);j++){const s=1<<j,n=new Float32Array(N),at=(i:number)=>a[Math.max(0,Math.min(N-1,i))];
  for(let i=0;i<N;i++)n[i]=(at(i-2*s)+4*at(i-s)+6*a[i]+4*at(i+s)+at(i+2*s))/16;
  const d=a.map((v,i)=>v-n[i]);let e=0;for(let i=0;i<200;i++)e+=d[i]**2;const th=2*Math.sqrt(e/200);
  for(let i=0;i<N;i++){const v=Math.sign(d[i])*Math.max(Math.abs(d[i])-th,0);out[i]+=v;tot++;if(!v)zero++}a=n}
 stat.shr=100*zero/tot;return band?out.map((v,i)=>v+a[i]):out}
export function qaws(x:Float32Array,band:boolean,stat:DspStat):Float32Array{const y=x.slice(),M=222,rms=(a:Float32Array)=>{let e=0;for(let i=0;i<M;i++)e+=a[i]**2;return Math.sqrt(e/M)};stat.shr=0;
 if(rms(x)<5e-5)return y;
 for(const f of[72,144,216,288]){let a=0,b=0;for(let i=0;i<M;i++){const p=2*Math.PI*f*i/FS;a+=x[i]*Math.sin(p)*2/M;b+=x[i]*Math.cos(p)*2/M}for(let i=0;i<N;i++){const p=2*Math.PI*f*i/FS;if(band||Math.abs(x[i])*(1+Math.max(0,T0+i/FS)/.004)**2*8<.499)y[i]-=a*Math.sin(p)+b*Math.cos(p)}}
 let a=y.slice(),z=0,tot=0;const out=new Float32Array(N),th0=1*rms(y);
 for(let j=0;j<(band?0:2);j++){const s=1<<j,at=(i:number)=>a[Math.max(0,Math.min(N-1,i))],n=a.map((v,i)=>(at(i-2*s)+4*at(i-s)+6*v+4*at(i+s)+at(i+2*s))/16),th=th0/(1+j*.6);
  for(let i=0;i<N;i++){const d=a[i]-n[i],v=Math.sign(d)*Math.max(0,Math.abs(d)-th);out[i]+=v;tot++;if(!v)z++}a=n}
 stat.shr=tot?100*z/tot:0;return out.map((v,i)=>v+a[i])}

export function spectrum(y:Float32Array,band:boolean):{spec:number[];cen:number}{
  const spec:number[]=[];let a=0,b=0;
  for(let k=1;k<=64;k++){const f=k*(band?4:62.5);let re=0,im=0;for(let i=240;i<N;i++){const p=2*Math.PI*f*i/FS;re+=y[i]*Math.cos(p);im+=y[i]*Math.sin(p)}const m=Math.hypot(re,im);spec.push(m);a+=f*m;b+=m}
  return{spec,cen:a/(b||1)};
}
/** Layer animation progress (0 to 5); latency is slowed 20x for display. */
export const cnnProgress=(elapsedMs:number,latencyMs:number):number=>elapsedMs/(latencyMs*20)*5;
