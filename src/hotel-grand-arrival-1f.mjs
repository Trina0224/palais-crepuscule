// Native hotel grand approach and common reception/side-door egress.
export const grandArrivalSpec=Object.freeze({
 portal:[-37.22,-30.28,15.2,18.65], portalHead:10.50,
 hall:[-35.45,-32.05,-9.62,15.2], cross:[-35.45,-29.40,-9.62,-8.04],
 join:[-29.40,-27.82,-9.62,-8.04], head:3.80,
 walk:[
  [-34.45,-33.05,-9.49,23.1],[-34.45,-27.43,-9.49,-8.28],
  [-40.36,-33.05,21.1,23.1],[-40.36,-38.79,-16.45,23.1],
  [-40.36,-24.42,-16.45,-15.02],
 ],
 centerline:[[-39.57,22.1],[-33.75,22.1],[-33.75,17.9],[-33.75,-8.70],[-27.75,-8.70],[-25,-8.70],[-25,-15.72],[-39.57,-15.72],[-39.57,22.1]],
});
export const grandRouteE=1e-5;
export function grandRouteContains([a,b,c,d],x,z){return x>a-grandRouteE&&x<b+grandRouteE&&z>c-grandRouteE&&z<d+grandRouteE;}
export function buildHotelGrandSpecimen(T,fixture){
 const {scene,wing,wingTrim,side}=fixture,s=grandArrivalSpec;
 if(!scene||!wing||!wingTrim||!side?.walk)throw Error('Grand source datum missing');
 // Both replacement volumes are composed from the pinned built side stage.
 // Build detached: callers must explicitly install the candidate in an isolated scene.
 const root=side.root.clone(true);
 root.visible=true;
 root.name='Hotel 1F grand and side arrival shared reception';
 const hiding=new Set(side.preserveComponents);
 const datum=new T.Matrix4();
 scene.updateMatrixWorld(true);
 datum.copy(wing.matrixWorld).invert();
 const bounds=o=>{
  o.geometry.computeBoundingBox();
  return o.geometry.boundingBox.clone().applyMatrix4(datum.clone().multiply(o.matrixWorld));
 };
 root.updateMatrixWorld(true);
 const detached=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);};
 const volume=(b)=>[b.min.x,b.max.x,b.min.z,b.max.z,b.min.y,b.max.y];
 const exact=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<grandRouteE);
 const pavilion=wing.children.find(o=>o.isMesh&&exact(volume(bounds(o)),[-38,-29.5,-7,18,0,15]));
 const oldWest=root.children.find(o=>o.isMesh&&exact(volume(detached(o)),[-38,-29.4,-13,0,0,15]));
 if(!pavilion||!oldWest)throw Error('End pavilion or side-stage shell drift');
 hiding.add(pavilion);oldWest.removeFromParent();
 const stone=new T.MeshStandardMaterial({color:0xded6c6,roughness:.82});
 const paver=new T.MeshStandardMaterial({color:0xa5a097,roughness:.94});
 const dark=new T.MeshStandardMaterial({color:0x716659,roughness:.85});
 const add=(name,[a,b,c,d],lo,hi,material)=>{
  if(Math.min(b-a,d-c,hi-lo)<grandRouteE)return;
  const p=new T.Mesh(new T.BoxGeometry(b-a,hi-lo,d-c),material);
  p.name=name;p.position.set((a+b)/2,(lo+hi)/2,(c+d)/2);root.add(p);return p;
 };
 function partition(block,cuts,material){
  const split=(j)=>[...new Set([block[j],block[j+1],...cuts.flatMap(c=>c.slice(j,j+2)).filter(x=>x>block[j]+grandRouteE&&x<block[j+1]-grandRouteE)])].sort((a,b)=>a-b);
  const x=split(0),z=split(2),y=split(4);
  for(let i=1;i<x.length;i++)for(let j=1;j<z.length;j++)for(let k=1;k<y.length;k++){
   const p=[(x[i-1]+x[i])/2,(z[j-1]+z[j])/2,(y[k-1]+y[k])/2];
   if(!cuts.some(c=>grandRouteContains(c,p[0],p[1])&&p[2]>=c[4]&&p[2]<=c[5]))
    add('grand retained shell',[x[i-1],x[i],z[j-1],z[j]],y[k-1],y[k],material);
  }
 }
 // Recess the structural cut behind all the finish faces; the finished
 // clear aperture is still s.portal. This avoids coincident faces in WebGL.
 const pocket=[s.portal[0]-.09,s.portal[1]+.09,s.portal[2]-.031,s.portal[3],0,s.portalHead+.08];
 const cuts=[pocket,[...s.hall,0,s.head],[...s.cross,0,s.head],[...s.join,0,s.head]];
 // Original legacy boxes overlapped between Z −7 and 0. Rebuild their union once.
 partition([-38,-29.40,-13,0,0,15],cuts,oldWest.material);
 partition([-38,-29.50,0,18,0,15],cuts,pavilion.material);
 // Slot through the existing west interior dressing into the *same* left reception.
 for(const name of ['side dressing','tall cutaway wall return']){
  const o=root.getObjectByName(name); if(!o)throw Error('Lobby wall drift '+name);
  const brick=volume(detached(o));o.removeFromParent();partition(brick,cuts,o.material);
 }
 // Front window groups inside the portal vanish as groups. Bands are split
 // widthwise to preserve their unchanged ends rather than painting over them.
 for(const o of wingTrim.children){
  const all=[];o.traverse(m=>{if(m.isMesh)all.push(bounds(m));});
  if(!all.length)continue;
  const f=all.reduce((u,v)=>u.union(v),new T.Box3());
  if(f.min.z<17.75||f.min.y>=s.portalHead-grandRouteE||f.max.x<=s.portal[0]+grandRouteE||f.min.x>=s.portal[1]-grandRouteE)continue;
  if(f.max.y>11.80+grandRouteE)throw Error('Portal trim exceeds designated lower bays');
  if(!o.isMesh&&(f.min.x<s.portal[0]-grandRouteE||f.max.x>s.portal[1]+grandRouteE))throw Error('Portal would discard neighbouring trim '+JSON.stringify(volume(f)));
  hiding.add(o);
  if(o.isMesh)for(const [a,b] of [[f.min.x,s.portal[0]],[s.portal[1],f.max.x]])add('retained end of pavilion band',[a,b,f.min.z,f.max.z],f.min.y,f.max.y,o.material);
 }
 // Deliberate deep shadow and daylight across a restrained, tall lintel.
 add('grand limestone left pier',[-37.75,-37.22,16.8,18.64],0,11.15,stone);
 add('grand limestone right pier',[-30.28,-29.75,16.8,18.64],0,11.15,stone);
 add('grand limestone crown',[-37.75,-29.75,16.8,18.64],10.50,11.15,stone);
 add('grand deep timber lintel',[-37.22,-30.28,16.10,16.32],10.51,10.71,dark);
 // Light-return cladding stays outside the measured clear aperture. The
 // temple-scale outer recess remains open to daylight; the actual
 // interior throat is 3.40 by 3.80 m.
 const inner=new T.MeshStandardMaterial({color:0xcfc6b3,roughness:.85});
 add('light-stone vestibule west return',[-37.28,-37.22,15.20,18.62],0,10.50,inner);
 add('light-stone vestibule east return',[-30.28,-30.22,15.20,18.62],0,10.50,inner);
 add('light-stone vestibule back west',[-37.22,-35.45,15.199,15.24],0,3.80,inner);
 add('light-stone vestibule back east',[-32.05,-30.28,15.199,15.24],0,3.80,inner);
 add('light-stone vestibule back header',[-37.22,-30.28,15.197,15.24],3.80,10.50,inner);
 // A shallow high reflectance ceiling face makes the old dark trim
 // irrelevant without taking any height from the reported open bay.
 add('light-stone daylight soffit',[-37.245,-30.255,15.198,18.64],10.50,10.55,inner);
 const bounce=new T.PointLight(0xfff2de,5,15,2);
 bounce.position.set(-33.75,7.7,17.6); root.add(bounce);
 const slabs=[
  ['grand interior floor',[-35.68,-29.4,-9.68,15.2]],
  ['grand vestibule stone',[-37.32,-30.18,15.2,18.66]],
  ['grand arrival plaza',[-38.60,-30.18,18.66,23.50]],
  ['grand exterior north path',[-40.70,-38.60,20.8,23.5]],
  ['grand exterior west path',[-40.70,-38.60,-16.80,20.80]],
  ['grand rear return path',[-38.60,-26.65,-16.80,-14.70]],
 ];
 for(const [name,f] of slabs)add(name,f,-.14,0,paver);
 // Mark retained approach/floor separately and never count the old terrain at −0.10 m.
 const inSide=side.profile;
 const routes=[...s.walk,inSide.arrival,inSide.reception,inSide.waiting];
 root.updateMatrixWorld(true);
 const support=[],colliders=[];
 for(const o of root.children){
  if(!o.isMesh||o.name==='route paint'||o.name==='turn paint')continue;
  const b=volume(detached(o));
  if(o.name.includes(' slab')||slabs.some(([name])=>o.name===name)){
   if(Math.abs(b[5])>grandRouteE||b[4]>=-grandRouteE)throw Error('Grand support not on the native datum');
   support.push(b.slice(0,4));
  }else if(b[4]<2.10-grandRouteE&&b[5]>grandRouteE)colliders.push(b.slice(0,4));
 }
 const penetrates=(a,b,c,d,r)=>Math.min(b,r[1])-Math.max(a,r[0])>grandRouteE&&Math.min(d,r[3])-Math.max(c,r[2])>grandRouteE;
 const inside=(all,a,b,c,d)=>{
  const split=(lo,hi,k)=>[lo,...new Set(all.flatMap(o=>o.slice(k,k+2)).filter(v=>v>lo+grandRouteE&&v<hi-grandRouteE)),hi].sort((i,j)=>i-j);
  const x=split(a,b,0),z=split(c,d,2);
  return x.slice(1).every((v,i)=>z.slice(1).every((w,j)=>all.some(o=>grandRouteContains(o,(v+x[i])/2,(w+z[j])/2))));
 };
 const radius=.26;
 const allowed=(x,z)=>[x,z].every(Number.isFinite)&&inside(routes,x-radius,x+radius,z-radius,z+radius)&&inside(support,x-radius,x+radius,z-radius,z+radius)&&!colliders.some(r=>penetrates(x-radius,x+radius,z-radius,z+radius,r));
 const step=(p,dx,dz)=>{
  if(!allowed(p.x,p.z)||![dx,dz].every(Number.isFinite))return {...p};
  const n=Math.ceil(Math.min(3,Math.hypot(dx,dz))/.055);if(!n)return {...p};
  const f=Math.min(1,3/Math.hypot(dx,dz))/n;let{x,z}=p;
  for(let i=0;i<n;i++){if(allowed(x+dx*f,z+dz*f)){x+=dx*f;z+=dz*f;}else{if(allowed(x+dx*f,z))x+=dx*f;if(allowed(x,z+dz*f))z+=dz*f;}}
  return {x,z};
 };
 let installed=false;
 return {root,hidden:[...hiding],routes,support,allowed,step,
  install(){if(installed)throw Error('Specimen already installed');if(side.root.parent)throw Error('Install on an unmodified baseline fixture');installed=true;
   const prev=[...hiding].map(o=>[o,o.visible]);for(const o of hiding)o.visible=false;wing.add(root);
   return ()=>{root.removeFromParent();for(const [o,v] of prev)o.visible=v;installed=false;};
  }};
}
