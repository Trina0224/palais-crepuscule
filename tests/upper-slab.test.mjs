import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';

const path=process.env.PALAIS_WORKER??new URL('../worker.js',import.meta.url);
const source=await readFile(path,'utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
const response=await worker.fetch(new Request('https://preview.example/'));
assert.match(response.headers.get('content-type'),/^text\/html/);
const html=await response.text();
const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
function region(begin,end){
 const from=script.indexOf(begin),to=script.indexOf(end,from+begin.length);
 assert(from>=0&&to>from,`Missing region: ${begin}`);
 return script.slice(from,to);
}
const exteriorCenter=script.match(/CX=(-?[\d.]+),CZ=(-?[\d.]+);/);
assert(exteriorCenter);
const evaluated=new Function('T','CX','CZ',`
 const mats=new T.MeshBasicMaterial(),slabMat=mats,beamMat=mats;
 function mesh(geometry,material,x,y,z,parent){
  const m=new T.Mesh(geometry,material); m.position.set(x,y,z);parent.add(m);return m;
 }
 const wallBetween=(a,b,y,h,t,g,m)=>{const v=new T.Vector3().subVectors(b,a);const o=mesh(new T.BoxGeometry(v.length(),h,t),m,(a.x+b.x)/2,y+h/2,(a.z+b.z)/2,g);o.rotation.y=-Math.atan2(v.z,v.x);return o;};
 ${region('const cap=new','slab(cap,')}
 ${region('const S=3;','function labelSprite')}
 ${region('const jointPoly=','for(const [i,f] of floors.entries())')}
 const floors=['8F','9F','10F','11F'].map((id,j)=>{
  const f={id,y:[33.5,38,43,48][j],group:new T.Group()};
  const polys=[aPoly,aEnd,cPoly,jointPoly,linkDeck];
  const holes=[coreA,coreB,coreC,liftLink];
  if(j)polys.push(upperDeck);
  upperSlab(polys,holes,f);
  if(j)upperTransfer(f);
  return f;
 });
 return {floors,center,upperDeck,upperCapWorld,bPoly,rearDeckLimit,upperSkyRadius,wingA};
`)(T,Number(exteriorCenter[1]),Number(exteriorCenter[2]));
const xz=p=>[p.x,p.z];
const close=(a,b,tol=.02)=>assert(Math.abs(a-b)<tol,`${a} != ${b}`);
const contains=([x,z],poly)=>poly.reduce((inside,[ax,az],i)=>{
 const [bx,bz]=poly[(i+1)%poly.length];
 return ((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)?!inside:inside;
},false);
function topTriangleArea(mesh,y){
 const p=mesh.geometry.attributes.position;
 const coords=i=>[p.getX(i),p.getY(i)+mesh.position.y,p.getZ(i)];
 let sum=0;
 for(let i=0;i<p.count;i+=3){
  const [a,b,c]=[coords(i),coords(i+1),coords(i+2)];
  if([a,b,c].every(v=>Math.abs(v[1]-y)<1e-5)){
   sum+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2;
  }
 }
 return sum;
}
test('4 slabs are connected and rendered mesh area matches polygon net area',()=>{
 const [base,...upper]=evaluated.floors;
 close(base.slab.grossArea,10506.0017);close(base.slab.netArea,9552.0017);
 for(const f of evaluated.floors){
  assert(f.slab.outer.length>=13);
  close(topTriangleArea(f.group.children[0],f.y),f.slab.netArea);
  console.log(f.id,`gross=${f.slab.grossArea.toFixed(4)} net=${f.slab.netArea.toFixed(4)} ribs=${f.slab.transferBeams.length}`);
 }
 for(const f of upper)assert(f.slab.netArea>base.slab.netArea+1);
});
test('deck uses the existing cap, extends over the podium, but stays behind open sky',()=>{
 const {center,upperDeck,upperCapWorld,upperSkyRadius,rearDeckLimit,bPoly}=evaluated;
 const addition=upperDeck.map(xz),footprint=bPoly.map(xz),cap=upperCapWorld.map(xz);
 close(rearDeckLimit,center.z-upperSkyRadius);
 assert(addition.every(([,z])=>z<=rearDeckLimit+1e-7));
 // Interior samples on a 0.5 m grid, independent of the union edge code.
 let covered=0,rawPodium=0,delta=0,removed=0;
 const [base,upper]=evaluated.floors.map(f=>f.slab);
 const present=(f,p)=>contains(p,f.outer)&&!f.holes.some(h=>contains(p,h));
 for(let x=-114;x<70;x+=.5)for(let z=-105;z<68;z+=.5){
  const p=[x+.129,z+.173];
  const inDeck=contains(p,addition),inPodium=contains(p,footprint);
  const old=present(base,p),next=present(upper,p);
  if(old&&!next)removed++;
  if(inDeck){assert(contains(p,cap),'deck escaped legacy cap');if(inPodium)rawPodium++;}
  if(!old&&next){
   assert(inDeck,'new slab appears outside the cap addition');
   delta++; if(inPodium)covered++;
  }
 }
 assert.equal(removed,0,'upper floor lost baseline area');
 assert(covered>40&&rawPodium>=covered,'no measurable deck addition above the podium rim');
 close(delta*.25,upper.netArea-base.netArea,12);
 const fountainCenter=[-3.8*3,(-14.181793068761735+4)*3],fountainRadius=4.35*3;
 assert(fountainCenter[1]-fountainRadius>rearDeckLimit,'fountain projection must remain clear');
 const stairSource=script.match(/const stairCurve=new T\.CatmullRomCurve3\(.*?;(?=\n)/)?.[0];
 const offsets=script.match(/DX=(-?[\d.]+),DZ=(-?[\d.]+),CX=/);
 assert(stairSource&&offsets);
 const stair=new Function('T','DX','DZ','Y',stairSource+'return stairCurve;')(T,+offsets[1],+offsets[2],12);
 const stairMinZ=Math.min(...stair.getPoints(512).map(p=>p.z));
 assert((stairMinZ-2)*3>rearDeckLimit,'sampled curved stair plus half-width must remain clear');
 console.log('approximate new podium rim covered:',covered*.25,'m² at 0.5 m sample spacing');
});
test('transfer ribs use the original row or flank link core and stay below each deck',()=>{
 const inverse=evaluated.wingA.clone().invert();
 for(const f of evaluated.floors.slice(1)){
  assert(f.slab.transferBeams.length>=2);
  for(const [[ax,az],[bx,bz]] of f.slab.transferBeams){
   const a=new T.Vector3(ax,0,az).applyMatrix4(inverse),b=new T.Vector3(bx,0,bz).applyMatrix4(inverse);
   if(Math.abs(a.z+5.3)<.002)assert([-89.18,-75.32].some(x=>Math.abs(x-a.x)<.002));
   else {close(a.z,-5);close((a.x+108)%10,0);}
   close(a.x,b.x);assert(b.z>3);
   assert(contains([bx,bz],f.slab.outer)&&!f.slab.holes.some(h=>contains([bx,bz],h)));
  }
  f.group.updateMatrixWorld(true);
  for(const beam of f.group.children.slice(1))close(new T.Box3().setFromObject(beam).max.y,f.y-.45,.002);
 }
});
