// Production retail admission in native podium coordinates. No 2F connection.
export const retailArrival1FSpec={radius:15.2,segments:112,inner:14.92,head:3.2,spawn:{x:0,z:21.5},bodyRadius:.26,landing:15.64,grade:21,stop:7.15};
export function buildRetailArrival1F(T,scene,podium,detail,s,doc){
 const original=podium.children.find(o=>o.geometry?.parameters.radiusTop===s.radius&&o.geometry.parameters.height===12);
 if(!original)throw Error('Round building datum missing');
 const center=original.getWorldPosition(new T.Vector3());center.y=0;
 const siteGrade=scene.children.find(o=>o.geometry?.parameters.width===240&&o.geometry.parameters.height===.2);
 if(!siteGrade)throw Error('Native site grade missing');
 const source=original.geometry;source.computeBoundingBox();
 const b=source.boundingBox.clone().applyMatrix4(original.matrixWorld);
 if(Math.abs(b.min.y)>1e-5||Math.abs(b.max.y-15)>1e-5)throw Error('Round building height drift');
 const root=new T.Group();root.name='Native 1F independent round retail admission';
 const skin=new T.Group();skin.name='Round retail wall with real +Z aperture';
 root.position.copy(center);
 const stone=new T.MeshStandardMaterial({color:0xc8c5b8,roughness:.88});
 const floor=new T.MeshStandardMaterial({color:0xa7a098,roughness:.88});
 const hardwood=new T.MeshStandardMaterial({color:0x665443,roughness:.81});
 const slate=new T.MeshStandardMaterial({color:0x48575c,roughness:.77});
 const line=new T.MeshStandardMaterial({color:0x7eaea0,roughness:.87});
 const add=(parent,name,g,m,x=0,y=0,z=0)=>{
  const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z);parent.add(o);return o;
 };
 const block=(name,w,h,d,m,x,y,z)=>add(root,name,new T.BoxGeometry(w,h,d),m,x,y,z);
 // Preserve the exact 112 original outer vertices and original cylinder UV clock.
 const point=(r,a)=>[r*Math.sin(a),r*Math.cos(a)];
 const arc=2*Math.PI/s.segments,portalWidth=s.radius*Math.sin(3*arc);
 for(let i=0;i<s.segments;i++){
  const a=arc*i,q=a+arc,isPortal=i<3||i>=s.segments-3;
  const shape=new T.Shape();
  const vertices=[point(s.radius,a),point(s.radius,q),point(s.inner,q),point(s.inner,a)];
  vertices.forEach(([x,z],n)=>n?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
  const low=isPortal?s.head:0;
  const geo=new T.ExtrudeGeometry(shape,{depth:15-low,bevelEnabled:false});
  geo.rotateX(Math.PI/2);geo.translate(0,15,0);
  const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
  for(let j=0;j<p.count;j++){
   const a0=(Math.atan2(p.getX(j),p.getZ(j))+2*Math.PI)%(2*Math.PI);
   const u=(i===s.segments-1&&a0<1e-8)?1:a0/(2*Math.PI);
   if(Math.abs(n.getY(j))<.5)uv.setXY(j,u,p.getY(j)/15);
  }
  add(skin,isPortal?'Retail solid door header':'Retained 112-segment circular shell',geo,original.material);
 }
 // Keep the native cylinder's exact indexed top disc, including UVs and elevation.
 const top=source.groups.find(g=>g.materialIndex===1);
 if(!top?.count)throw Error('Original round podium top disc missing');
 const capGeo=source.clone();capGeo.setDrawRange(top.start,top.count);
 const cap=add(skin,'Unchanged original podium top disc',capGeo,original.material,0,original.position.y,0);
 const openX=portalWidth+.12;
 // Clip only the triangles inside the exact portal envelope; keep the
 // remainder of each ornament and the full upper floors in their original transforms.
 const cuts=[];
 const planes=[[0,-openX,1],[0,openX,-1],[1,-.001,1],[1,s.head,-1],[2,14.70,1],[2,16.10,-1]];
 detail.updateWorldMatrix(true,true);
 const prep=new T.Box3(new T.Vector3(center.x-openX,-.001,center.z+14.7),new T.Vector3(center.x+openX,s.head,center.z+16.1));
 detail.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry;g.computeBoundingBox();
  if(!g.boundingBox.clone().applyMatrix4(o.matrixWorld).intersectsBox(prep))return;
  if(Array.isArray(o.material))throw Error('Portal ornament format drift');
  const source=g.index?g.toNonIndexed():g;
  const input=source.attributes.position,uv=source.attributes.uv,normal=source.attributes.normal;
  if(!uv||!normal)throw Error('Portal ornament missing attributes');
  const p=[],u=[],n=[];let cut=false;
  const world=(j)=>{
   const a=new T.Vector3().fromBufferAttribute(input,j).applyMatrix4(o.matrixWorld).sub(center);
   return [...a.toArray(),input.getX(j),input.getY(j),input.getZ(j),uv.getX(j),uv.getY(j),normal.getX(j),normal.getY(j),normal.getZ(j)];
  };
  const split=(poly,axis,limit,sign)=>{
   const inside=[],outside=[];
   for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length],d0=(a[axis]-limit)*sign,d1=(b[axis]-limit)*sign;
    (d0>=0?inside:outside).push(a);
    if((d0>=0)!==(d1>=0)){
     const t=d0/(d0-d1),v=a.map((x,k)=>x+t*(b[k]-x));inside.push(v);outside.push(v);
    }
   }
   return [inside,outside];
  };
  const emit=poly=>{
   for(let j=1;j+1<poly.length;j++)for(const a of [poly[0],poly[j],poly[j+1]]){
    p.push(...a.slice(3,6));u.push(...a.slice(6,8));n.push(...a.slice(8,11));
   }
  };
  for(let j=0;j<input.count;j+=3){
   const tri=[world(j),world(j+1),world(j+2)];
   let pending=tri,out=[];
   for(const [axis,value,sign] of planes){
    const [inside,outside]=split(pending,axis,value,sign);
    if(outside.length>=3)out.push(outside);
    pending=inside;if(pending.length<3)break;
   }
   if(pending.length<3){emit(tri);continue;}
   cut=true;for(const poly of out)emit(poly);
  }
  if(g.index)source.dispose();
  if(cut){
   const next=new T.BufferGeometry();
   next.setAttribute('position',new T.Float32BufferAttribute(p,3));next.setAttribute('normal',new T.Float32BufferAttribute(n,3));
   next.setAttribute('uv',new T.Float32BufferAttribute(u,2));next.computeBoundingBox();next.computeBoundingSphere();
   cuts.push([o,next]);
  }
 });
 if(!cuts.length)throw Error('Expected original entrance trim');
 // Wedge uses a real sloped top and ends flush on the untouched site grade;
 // the flat pad runs under the threshold, not over the preserved masonry.
 const width=4.4,sh=new T.Shape();
 [[s.landing,-.22],[s.grade,-.22],[s.grade,-.10],[s.landing,0]].forEach(([z,y],i)=>i?sh.lineTo(z,y):sh.moveTo(z,y));
 sh.closePath();
 const rampGeo=new T.ExtrudeGeometry(sh,{depth:width,bevelEnabled:false});
 rampGeo.rotateY(-Math.PI/2);rampGeo.translate(width/2,0,0);
 const ramp=add(root,'Retail front court slope from native grade',rampGeo,floor);
 const slab=block('Retail entrance landing and lobby slab',width,.22,s.landing-6.50,floor,0,-.11,(s.landing+6.50)/2);
 for(const sign of [-1,1]){
  block('Retail stone portal jamb',.32,3.32,.52,stone,sign*(portalWidth+.04),1.66,15.14);
  block('Retail indoor side screen',.17,2.52,5.4,stone,sign*2.06,1.26,9.92);
  block('Retail front court curb',.12,.16,5.6,stone,sign*2.17,.05,18.32);
 }
 block('Retail canopy lintel',2*portalWidth+.38,.30,.68,stone,0,3.35,15.30);
 block('Retail welcome counter',1.05,1.03,.53,hardwood,-1.61,.515,8.05);
 block('Retail directory plinth',.47,1.79,.20,slate,1.55,.895,10.2);
 block('Retail lobby facing bench',.66,.44,.48,hardwood,1.48,.22,7.55);
 block('Retail closed inner boundary',4.40,2.9,.18,stone,0,1.45,6.62);
 const guide=block('Retail in-floor wayfinding',.045,.004,7.45,line,0,.001,11.25);
 const roof=block('Retail entry soffit',4.2,.18,8.7,stone,0,3.34,10.45);
 if(doc){
  const sign=(role,label,w,h,x,y,z)=>{
   const c=doc.createElement('canvas');c.width=768;c.height=160;
   const ctx=c.getContext('2d');ctx.fillStyle='#3c514f';ctx.fillRect(0,0,768,160);
   ctx.fillStyle='#f6f5eb';ctx.font='bold 49px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,384,80,700);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   add(root,role,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}),x,y,z);
  };
  sign('Independent retail identity','圓樓精品百貨  ·  RETAIL',3.4,.55,0,3.68,15.36);
  sign('Retail lobby wayfinding','迎賓  ·  WELCOME',2.35,.47,0,2.25,6.72);
 }
 // Assemble provisionally. Verify native and replacement render triangles
 // before exposing the walk button; restore old geometry on failed validation.
 const old=cuts.map(([o])=>[o,o.geometry]);const prevVisible=original.visible;
 const groundAt=z=>z<=s.landing?0:-.10*Math.min(1,(z-s.landing)/(s.grade-s.landing));
 const solid=[];
 function rollback(){for(const [o,g] of old)o.geometry=g;original.visible=prevVisible;skin.removeFromParent();root.removeFromParent();}
 try{
  scene.add(root);podium.add(skin);skin.position.copy(podium.worldToLocal(center.clone()));
  original.visible=false;for(const [o,g] of cuts)o.geometry=g;
  scene.updateMatrixWorld(true);
  const intersects=new T.Box3(new T.Vector3(center.x-.92,0,center.z+s.stop-.03),new T.Vector3(center.x+.92,2.12,center.z+21.9));
  const blockerBounds=[];
  scene.traverseVisible(o=>{
   if(!o.isMesh||o===guide||o===slab||o===ramp||o.geometry.parameters?.width===240)return;
   const g=o.geometry;g.computeBoundingBox();if(!g.attributes.position.count)return;
   const range=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
   if(range.intersectsBox(intersects)){solid.push(o);blockerBounds.push(range);}
  });
  const rc=new T.Raycaster(), down=new T.Vector3(0,-1,0);let supports=0,clearance=0;
  for(let i=0;i<=12;i++){
   const x=(i-6)*.15;
   for(let j=0;j<=66;j++){
    const z=s.stop+(21.85-s.stop)*j/66,target=groundAt(z);
    rc.set(new T.Vector3(center.x+x,target+.05,center.z+z),down);rc.far=.0701;
    const hit=rc.intersectObjects(z>=s.grade?[ramp,siteGrade]:[ramp,slab],false)[0];
    if(!hit||Math.abs(hit.point.y-target)>1e-4)throw Error('Missing retail route support');
    supports++;
   }
   for(let j=0;j<=14;j++){
    const y=.025+(2.10-.025)*j/14, ext=center.z+21.85, inn=center.z+s.stop, X=center.x+x;
    for(const d of [-1,1]){
     rc.set(new T.Vector3(X,y,d<0?ext:inn),new T.Vector3(0,0,d));rc.far=ext-inn;
     const hit=rc.intersectObjects(solid.filter((_,k)=>X>=blockerBounds[k].min.x&&X<=blockerBounds[k].max.x&&y>=blockerBounds[k].min.y&&y<=blockerBounds[k].max.y),false)[0];
     if(hit)throw Error('Retail route hit '+(hit.object.name||hit.object.geometry.type)+' '+hit.point.toArray());
     clearance++;
    }
   }
  }
  const allowed=(x,z)=>Math.abs(x)<=.90-s.bodyRadius&&z>=s.stop+s.bodyRadius&&z<=21.55;
  const world={
   spawn:{x:center.x+s.spawn.x,z:center.z+s.spawn.z},
   local:({x,z})=>({x:x-center.x,z:z-center.z}),
   eyeAt:({z})=>1.67+groundAt(z-center.z),
   step(pos,dx,dz){
    let {x,z}=this.local(pos);const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));dx/=count;dz/=count;
    for(let j=0;j<count;j++)if(allowed(x+dx,z+dz)){x+=dx;z+=dz;}else{
     if(allowed(x+dx,z))x+=dx;if(allowed(x,z+dz))z+=dz;
    }
    return {x:x+center.x,z:z+center.z};
   }
  };
  return {root,skin,world,original,cuts,supports,clearance,rollback,groundAt,ramp,slab,roof};
 }catch(error){rollback();throw error;}
}

