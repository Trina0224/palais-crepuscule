// Formal exterior camera only: fit true projected architecture into the visible canvas.
export function collectPalaceOverviewProjection(T,roots){
 const anchor=new T.Vector3(-5,24,-8);
 // Keep both rising wings and the actual middle court in view.
 const back=new T.Vector3(-27,12,65).normalize();
 const right=new T.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
 const x=new T.Vector3(),seen=new Set(),points=[];
 for(const root of roots){
  if(!root?.visible)continue;
  root.updateWorldMatrix(true,true);
  root.traverseVisible(o=>{
   if(!o.isMesh||seen.has(o)||!o.geometry?.attributes?.position?.count)return;
   seen.add(o);
   const g=o.geometry;
   if(!g.boundingBox)g.computeBoundingBox();
   const b=g.boundingBox;
   if(!b||b.isEmpty())return;
   for(const X of [b.min.x,b.max.x])for(const Y of [b.min.y,b.max.y])for(const Z of [b.min.z,b.max.z]){
    x.set(X,Y,Z).applyMatrix4(o.matrixWorld).sub(anchor);
    const p=[x.dot(right),x.dot(up),x.dot(back)];
    if(p.every(Number.isFinite))points.push(...p);
   }
  });
 }
 return {anchor,right,up,back,points:new Float64Array(points),meshes:seen.size};
}
export function fitPalaceOverview(T,projection,viewport){
 const {width,height,hudBottom=0,fov=58,zoom=1,orbitLimit=150}=viewport;
 const {anchor,right,up,back,points}=projection;
 if(![width,height,hudBottom,fov,zoom,orbitLimit].every(Number.isFinite)||width<100||height<130||zoom<=0||points.length<9)return null;
 const marginX=Math.max(13,Math.min(width*(width<560?.037:.067),78));
 const marginBottom=Math.max(19,Math.min(height*.09,72));
 const marginTop=Math.min(height*.72,Math.max(height*.10,hudBottom+15));
 const l=-1+2*marginX/width,r=1-2*marginX/width,t=1-2*marginTop/height,b=-1+2*marginBottom/height;
 if(t<=b)return null;
 const tanY=Math.tan(T.MathUtils.degToRad(fov*.5))/zoom,tanX=tanY*width/height;
 let lowX=-Infinity,highX=Infinity,lowY=-Infinity,highY=Infinity,maxZ=-Infinity;
 for(let k=0;k<points.length;k+=3){
  const x=points[k],y=points[k+1],z=points[k+2];
  lowX=Math.max(lowX,x+r*tanX*z);highX=Math.min(highX,x+l*tanX*z);
  lowY=Math.max(lowY,y+t*tanY*z);highY=Math.min(highY,y+b*tanY*z);
  maxZ=Math.max(maxZ,z);
 }
 const fit=Math.max((lowX-highX)/((r-l)*tanX),(lowY-highY)/((t-b)*tanY),maxZ+3,51);
 // No effect on FOV or far plane. If a very narrow window needs a larger
 // radius, permit it for this camera only and report the required radius.
 const distance=fit+.55;
 const centerX=(lowX+highX-(r+l)*tanX*distance)/2,centerY=(lowY+highY-(t+b)*tanY*distance)/2;
 const target=anchor.clone().addScaledVector(right,centerX).addScaledVector(up,centerY);
 const position=target.clone().addScaledVector(back,distance);
 return {position,target,distance,orbitLimit:Math.max(orbitLimit,distance+.10),
  safeFrame:{left:marginX,right:width-marginX,top:marginTop,bottom:height-marginBottom}};
}

