// Geometry study only; this never alters the existing walking specimen.
export const bathStudy5F={
 roomId:'5F-C-01', north:4.85, east:16.35, wall:.18, height:2.55, doorZ:5.95, doorWidth:1.20, doorHeight:2.15,
 chase:{west:13.78,east:14.48,north:7.76,south:9.16}, routeWidth:1.00, turnX:16.95, endX:15.12
};
export function buildBathStudy5F(T,s,opts,base){
 const room=s.rooms.find(r=>r.id===opts.roomId);
 if(!room||s.base!==20)throw Error('Bathroom study anchor changed');
 const {north,east,wall,height,doorZ,doorWidth,doorHeight,chase,routeWidth,turnX,endX}=opts;
 const y=s.base, west=s.roomWest+s.partition/2, south=room.z1-s.partition/2;
 const lo=doorZ-doorWidth/2,hi=doorZ+doorWidth/2;
 const route=[[s.landing.door,room.door],[turnX,room.door],[turnX,doorZ],[endX,doorZ]];
 if(!(north+wall<lo&&hi<south&&height>doorHeight&&east-wall>west&&endX>west+routeWidth/2&&chase.west>=west&&chase.east<east-wall&&chase.north>hi&&chase.south<=south&&routeWidth<doorWidth))throw Error('Bathroom study geometry out of bounds');
 const group=new T.Group();group.name='5F-C-01 bathroom and service chase study';group.visible=false;
 // The native scene is a newly built specimen, not the existing joined/walk scene.
 if(base){
  base.visible=true;group.add(base);
  base.traverse(o=>{if(o.userData.pilot==='route'||o.userData.core==='route'||o.userData.core==='route-joint')o.visible=false;});
 }
 const wallMat=new T.MeshStandardMaterial({color:0x8eb7b7,roughness:.82});
 const chaseMat=new T.MeshStandardMaterial({color:0xa1646d,roughness:.68});
 const wetMat=new T.MeshStandardMaterial({color:0x94b6af,roughness:.89});
 const guideMat=new T.MeshBasicMaterial({color:0xebba5f,transparent:true,opacity:.68,depthWrite:false});
 const box=(label,x0,x1,y0,y1,z0,z1,mat)=>{
  const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),mat);
  o.userData={bathRole:label};o.name=label;o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);group.add(o);return o;
 };
 box('bath floor finish',west+.02,east-wall,y+.013,y+.024,north+wall,south-.02,wetMat);
 box('bath north partition',west,east,y,y+height,north,north+wall,wallMat);
 box('bath north jamb',east-wall,east,y,y+height,north+wall,lo,wallMat);
 box('bath south jamb',east-wall,east,y,y+height,hi,south,wallMat);
 box('bath door head',east-wall,east,y+doorHeight,y+height,lo,hi,wallMat);
 box('closed chase reservation',chase.west,chase.east,y+.024,y+height,chase.north,chase.south,chaseMat);
 const r=routeWidth/2;
 for(let i=1;i<route.length;i++){
  const [x0,z0]=route[i-1],[x1,z1]=route[i];
  box('room to bath guide',Math.min(x0,x1)-(x0===x1?r:0),Math.max(x0,x1)+(x0===x1?r:0),y+.045,y+.050,Math.min(z0,z1)-(z0===z1?r:0),Math.max(z0,z1)+(z0===z1?r:0),guideMat);
  if(i<route.length-1)box('turn envelope',x1-r,x1+r,y+.043,y+.044,z1-r,z1+r,guideMat);
 }
 group.userData={room:opts.roomId,datum:y,route,routeWidth,west,south,lo,hi,east,walkable:false,operable:false};
 return group;
}
