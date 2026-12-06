import * as T from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const worker=(await import('data:text/javascript;base64,'+fs.readFileSync(new URL('../worker.js',import.meta.url)).toString('base64'))).default;
const html=await (await worker.fetch(new Request('https://preview.example/'))).text();
const code=html.slice(html.indexOf('const mat='),html.indexOf('function view(p,t)'));
const scene=new T.Scene();
const fakeCtx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
const {podium,podiumDetail,gardenBasin,stairCurve,CX,CZ,portal,L}=new Function('T','document','scene',code+'\nreturn {podium,podiumDetail,gardenBasin,stairCurve,CX,CZ,portal,L};')(T,{createElement:()=>({getContext:()=>fakeCtx})},scene);
const deck=podium.children.find(o=>o.geometry?.parameters?.radiusTop===15.3&&o.geometry?.parameters?.height===.08);
scene.updateMatrixWorld(true); const bounds=[];
const ray=new T.Raycaster();
function height(mesh,x,z){
 ray.set(new T.Vector3(x,50,z),new T.Vector3(0,-1,0));return ray.intersectObject(mesh,false)[0]?.point.y??null;
}
const deckY=height(deck,CX,CZ);

function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function hull(p){
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const push=(arr,x)=>{while(arr.length>1&&cross(arr.at(-2),arr.at(-1),x)<=1e-8)arr.pop();arr.push(x);};
 const lo=[],hi=[];
 for(const x of p)push(lo,x);
 for(const x of [...p].reverse())push(hi,x);
 return lo.slice(0,-1).concat(hi.slice(0,-1));
}
const minY=deckY+.12,maxY=deckY+2.3;
function cut(poly,y,above){
 const dst=[];
 for(let k=0;k<poly.length;k++){
  const p=poly[k],q=poly[(k+1)%poly.length],pi=(p.y>=y)===above,qi=(q.y>=y)===above;
  if(pi)dst.push(p);
  if(pi!==qi)dst.push(p.clone().lerp(q,(y-p.y)/(q.y-p.y)));
 }
 return dst;
}
scene.traverse(m=>{
 if(!m.isMesh||m===deck)return;
 const a=new T.Box3().setFromObject(m,true),p=m.geometry.parameters;
 if(a.max.y<=minY||a.min.y>=maxY||a.max.x<CX-16||a.min.x>CX+16||a.max.z<CZ-16||a.min.z>CZ+16)return;
 // Ignore thin, flush decorative strips, not bulky obstacles. Floor top is below band.
 const g=m.geometry,attr=g.attributes.position,ix=g.index,c=[[],[]],isPortal=m.parent===portal&&(g.type==='ExtrudeGeometry'||g.type==='TubeGeometry');
 const at=i=>new T.Vector3().fromBufferAttribute(attr,ix?ix.getX(i):i).applyMatrix4(m.matrixWorld);
 const mid=isPortal?L/2:null;
 for(let i=0;i<(ix?.count??attr.count);i+=3){
  const poly=cut(cut([at(i),at(i+1),at(i+2)],minY,true),maxY,false);
  if(!poly.length)continue;
  const side=isPortal&&m.worldToLocal(poly[0].clone()).x>mid?1:0;
  if(isPortal&&poly.some(v=>(m.worldToLocal(v.clone()).x>mid?1:0)!==side))throw Error('Portal split crosses band');
  for(const v of poly)c[side].push([v.x,v.z]);
 }
 for(const points of c){
  if(points.length<3)continue;
  const h=hull(points);
  if(h.length>=3)bounds.push({a,h,type:g.type,params:[p?.width,p?.height,p?.depth,p?.radiusBottom],center:a.getCenter(new T.Vector3()).toArray()});
 }
});
const segDist=(p,a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz,t=d?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/d)):0;
 return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);
};
function clearance(x,z,explain=false){
 let min=15.3*Math.cos(Math.PI/112)-Math.hypot(x-CX,z-CZ),w=null;
 if(min<0)return min;
 const p=[x,z];
 for(const b of bounds){
  const {a,h}=b,lb=Math.hypot(Math.max(0,a.min.x-x,x-a.max.x),Math.max(0,a.min.z-z,z-a.max.z));if(lb>min)continue;
  const d=h.every((s,i)=>cross(s,h[(i+1)%h.length],p)>=-1e-8)?0:Math.min(...h.map((s,i)=>segDist(p,s,h[(i+1)%h.length])));
  if(d<min){min=d;w=b;}
 }
 return explain?{min,type:w?.type,par:w?.params,center:w?.center}:min;
}

function analyze(route,radius){
 let min=Infinity,rays=0,delta=0;
 for(let k=1;k<route.length;k++){
  const a=route[k-1],b=route[k],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05);
  for(let j=0;j<=n;j++){
   const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
   min=Math.min(min,clearance(x,z));
   for(let i=-1;i<8;i++){
    const theta=i*Math.PI/4,d=i<0?0:radius;
    const y=height(deck,x+d*Math.cos(theta),z+d*Math.sin(theta));
    assert(y!==null,'deck support ray missed');
    delta=Math.max(delta,Math.abs(y-deckY));rays++;
   }
  }
 }
 return {min,conservative:min-.025,delta,rays};
}
const planA=[-9.73995149,-28.47606774],planB=[-7.8,-4.5151264];
const route=JSON.parse(html.match(/const terraceRoute4F=(\[[^;]+);/)[1]),radius=+html.match(/const terraceRouteRadius=([.\d]+)/)[1];
test('Actual 4F terrace: 1.20 exterior-unit band is supported and clear from inside terrace to stair forecourt',()=>{
 assert.equal(radius,.60);assert(bounds.length>1000);assert.deepEqual(route[0],[-9.75,-27]);
 assert.deepEqual(route.at(-1),[-1.05,-4.2]);
 const a=analyze(route,radius);
 assert(a.conservative>.60&&a.rays>6000&&a.delta<.00001,JSON.stringify(a));
 console.log('4F terrace route',a);
});
test('Actual 4F terrace: gallery join, fountain crossing and outside rim are negative controls',()=>{
 const a=clearance(...planA,true);
 assert(a.min<.01&&a.par[1]===.35&&a.par[2]===1.7,JSON.stringify(a));
 const c=clearance(-3.8,-10.181793,true); assert.equal(c.min,0);
 assert(clearance(CX-16,CZ)<0&&height(deck,CX-16,CZ)===null);
 assert.notDeepEqual(route[0],planA);
 assert(Math.hypot(...route[0].map((x,i)=>x-planA[i]))>1.4);
 assert.deepEqual(route.at(-2),planB);
 const first=stairCurve.getPoint(0);
 assert(Math.hypot(route.at(-1)[0]-first.x,route.at(-1)[1]-first.z)>1.1);
});
