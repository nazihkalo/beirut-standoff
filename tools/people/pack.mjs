import fs from 'node:fs'; import { MeshoptSimplifier as S } from 'BUILD/swarm/actors/neighborhood-game/node_modules/three/examples/jsm/libs/meshopt_simplifier.module.js';
await S.ready; const R='BUILD/work/raw/', OUT=process.argv[2], J=JSON.parse(fs.readFileSync(R+'people.json')), b=fs.readFileSync(R+'people.bin'), B=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
const T={f:Float32Array,b:Uint8Array,h:Uint16Array,i:Uint32Array}, get=([o,n,t])=>new T[t](B,o,n); const out=[]; let off=0;
const put=(a,t)=>{ const pad=(4-off%4)%4; if(pad){out.push(Buffer.alloc(pad));off+=pad} const o=off; out.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength)); off+=a.byteLength; return [o,a.length,t]; };
for (const l of J.looks) {
  const A=Object.fromEntries(Object.entries(l.arr).map(([k,v])=>[k,get(v)])), n=A.position.length/3, slot=i=>A.slot[i*2];
  // skin with cloth just outside it is hidden: drop it, and mark the rim so the shader can tuck it in
  const X=A.position, d=l.dims, C=[]; for(let i=0;i<A.index.length;i+=3) if([1,2,3,5,7,8].includes(slot(A.index[i]))) C.push(A.index[i],A.index[i+1],A.index[i+2]);
  const gone=(s,x,y,z)=>{ if(s===8) return Math.abs(x)>d.wrist-.012; if(s!==7) return false; const a=x/.063,b=(y-d.eye+.017)/.082; if(z>d.eyez-.075&&a*a+b*b<2.6) return true; const e=y-d.neck+.05+.5*Math.min(.13,Math.max(0,z-.01))-1.4*Math.max(0,Math.abs(x)-.09); return e<.004||Math.abs(x)>.168; };
  const hit=(i)=>{ const nx=A.normal[i*4],ny=A.normal[i*4+1],nz=A.normal[i*4+2],ox=X[i*3]-nx*.015,oy=X[i*3+1]-ny*.015,oz=X[i*3+2]-nz*.015;
    for(let k=0;k<C.length;k+=3){ const a=C[k]*3,b=C[k+1]*3,c=C[k+2]*3; const ax=X[a]-ox; if(ax>.2||ax<-.2) continue; const ay=X[a+1]-oy; if(ay>.2||ay<-.2) continue; const az=X[a+2]-oz, e1x=X[b]-X[a],e1y=X[b+1]-X[a+1],e1z=X[b+2]-X[a+2],e2x=X[c]-X[a],e2y=X[c+1]-X[a+1],e2z=X[c+2]-X[a+2];
      const px=ny*e2z-nz*e2y,py=nz*e2x-nx*e2z,pz=nx*e2y-ny*e2x,det=e1x*px+e1y*py+e1z*pz; if(Math.abs(det)<1e-12) continue; const f=1/det,tx=-ax,ty=-ay,tz=-az,u=(tx*px+ty*py+tz*pz)*f; if(u<0||u>1) continue; const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(nx*qx+ny*qy+nz*qz)*f; if(v<0||u+v>1) continue; const t=(e2x*qx+e2y*qy+e2z*qz)*f; if(t>0&&t<(slot(C[k])!==7&&oy>d.neck-.06?.026:.045)&&!gone(slot(C[k]),ox+nx*t,oy+ny*t,oz+nz*t)) return true; } return false; };
  const key=(i)=>[X[i*3],X[i*3+1],X[i*3+2]].map(v=>Math.round(v*1e4)).join(), veil=C.some(i=>slot(i)===7), cov=new Map(), cover=new Float32Array(n);
  for(let i=0;i<n;i++) if(slot(i)===0&&(X[i*3+1]<d.eye-.05||veil)){const k=key(i); cov.set(k,(cov.get(k)??false)||hit(i))}
  const deep=new Map(cov); for(let i=0;i<A.index.length;i+=3){const t=[A.index[i],A.index[i+1],A.index[i+2]]; if(slot(t[0])!==0) continue; const ks=t.map(key); if(!ks.every(k=>cov.get(k))) ks.forEach(k=>deep.set(k,false))}
  for(let i=0;i<n;i++) if(slot(i)===0){const k=key(i); cover[i]=deep.get(k)?1:cov.get(k)?.6:0}
  const full=[]; for(let i=0;i<A.index.length;i+=3){const t=[A.index[i],A.index[i+1],A.index[i+2]]; if(!(slot(t[0])===0&&t.every(j=>cover[j]===1))) full.push(...t)} A.index=new Uint32Array(full);
  // the face keeps its shape: weigh skin above the neck
  const simp=(ix,target,err)=>{ // each material alone, so seams between parts stay put; skin and hair get a bigger share
    const by={}; for(let i=0;i<ix.length;i+=3){const s=slot(ix[i]); const head=s===0&&A.position[ix[i]*3+1]>l.dims.neck?20:s; (by[head]??=[]).push(ix[i],ix[i+1],ix[i+2])}
    const W={20:2.6,4:2.2,6:1.2,9:.8,0:.8,3:.55}; const tot=Object.entries(by).reduce((a,[s,v])=>a+v.length*(W[s]??1),0), r=[]; for(const [s,v] of Object.entries(by)){const want=Math.min(v.length,Math.floor(v.length*(W[s]??1)/tot*target*3/3)*3/3); const k=Math.floor(want/3)*3; r.push(...(k>=v.length?v:S.simplify(new Uint32Array(v),A.position,3,k,err,['LockBorder'])[0]))} return new Uint32Array(r)};
  const l0=simp(A.index,(l.name==='hero'?27000:19000)*3,.002), l1=simp(l0,8000*3,.005), l2=simp(l1,3400*3,.013);
  const map=new Int32Array(n).fill(-1), keep=[]; for(const i of l2) if(map[i]<0){map[i]=keep.length;keep.push(i)} for(const i of l1) if(map[i]<0){map[i]=keep.length;keep.push(i)} for(const i of l0) if(map[i]<0){map[i]=keep.length;keep.push(i)}
  const m=keep.length, P=new Float32Array(m*3), N=new Int8Array(m*4), U=new Uint16Array(m*2), SL=new Uint8Array(m*4), SI=new Uint8Array(m*4), SW=new Uint8Array(m*4);
  keep.forEach((i,k)=>{ for(let c=0;c<3;c++){P[k*3+c]=A.position[i*3+c];N[k*4+c]=Math.round(Math.max(-1,Math.min(1,A.normal[i*4+c]))*127)}  U[k*2]=Math.round(Math.max(0,Math.min(1,A.uv[i*2]))*65535);U[k*2+1]=Math.round(Math.max(0,Math.min(1,A.uv[i*2+1]))*65535); SL[k*4]=A.slot[i*2];SL[k*4+3]=Math.round(cover[i]*255);SL[k*4+1]=A.slot[i*2+1];SL[k*4+2]=Math.round(Math.max(0,Math.min(1,A.normal[i*4+3]))*255); for(let c=0;c<4;c++){SI[k*4+c]=A.skinIndex[i*4+c];SW[k*4+c]=A.skinWeight[i*4+c]} });
  const ix=(a)=>Uint16Array.from(a,i=>map[i]); console.log(l.name,'v',n,'->',m,'tris',[A.index,l0,l1,l2].map(a=>a.length/3));
  l.arr={position:put(P,'f'),normal:put(N,'s'),uv:put(U,'h'),slot:put(SL,'b'),skinIndex:put(SI,'b'),skinWeight:put(SW,'b')}; l.lods=[l0,l1,l2].map(a=>put(ix(a),'h'));
}
for (const c of Object.values(J.clips)) { const q=get(c.q); c.q=put(Int16Array.from(q,x=>Math.round(x*32767)),'w'); c.t=put(get(c.t),'f'); }
const rd=(k,v)=>typeof v==='number'&&!Number.isInteger(v)?+v.toFixed(5):v; fs.writeFileSync(OUT+'/people.json',JSON.stringify(J,rd)); fs.writeFileSync(OUT+'/people.bin',Buffer.concat(out)); console.log('bytes',off);
