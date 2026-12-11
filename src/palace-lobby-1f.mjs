// Native-space standalone prototype; does not alter or connect the exterior.
export const lobby1FSpec={
 floor:[-29.4,-23.2,-12.2,-.80],datum:0,height:15,
 arrival:[-25,-10.65],wait:[-27.45,-2.90],
 routes:[[-25.60,-24.40,-11.25,-2.30],[-28.05,-24.40,-3.50,-2.30]],
 turn:[-28.05,-26.85,-3.50,-2.30],
 portal:{z0:-7.56,z1:-7.36,a:-25.90,b:-24.10,head:2.48},
 barrier:{z0:-1.00,z1:-.80,head:1.10},
};
export function buildPalaceLobby1F(T,wing,s){
 const near=(a,b)=>Math.abs(a-b)<1e-5;
 if(!near(wing.position.x,10)||!near(wing.position.y,0)||!near(wing.position.z,-14)||!near(wing.rotation.y,-Math.PI/6)||
    !wing.scale.toArray().every(x=>near(x,1))||s.datum!==0)
  throw Error('1F palace wing datum/anchor drift');
 const g=new T.Group();g.name='Isolated native 1F palace lobby cutaway';g.visible=false;
 g.position.copy(wing.position);g.rotation.copy(wing.rotation);
 const mat=(c,metalness=0)=>new T.MeshStandardMaterial({color:c,roughness:.72,metalness});
 const stone=mat(0xe2d9c8),dark=mat(0x8d7b66),brass=mat(0xbbad97),floor=mat(0xb9aa97),guard=mat(0x827566);
 const guide=new T.MeshBasicMaterial({color:0x9f7851,transparent:true,opacity:.76,depthWrite:false,toneMapped:false});
 const turnMark=new T.MeshBasicMaterial({color:0x598a85,transparent:true,opacity:.85,depthWrite:false,toneMapped:false});
 const add=(role,[a,b,c,d],lo,hi,material)=>{
  const o=new T.Mesh(new T.BoxGeometry(b-a,hi-lo,d-c),material);
  o.position.set((a+b)/2,(lo+hi)/2,(c+d)/2);
  o.name=role;o.userData.palace1F=role;g.add(o);return o;
 };
 const [a,b,c,d]=s.floor,p=s.portal,k=s.barrier;
 add('physical slab',s.floor,-.28,s.datum,floor);
 // One internal opening. No street door, ground-level lift opening or shaft.
 add('portal west jamb',[a+.3,p.a,p.z0,p.z1],0,2.95,stone);
 add('portal east jamb',[p.b,b-.3,p.z0,p.z1],0,2.95,stone);
 add('portal lintel',[p.a,p.b,p.z0,p.z1],p.head,2.95,stone);
 add('side dressing',[a,a+.18,c,k.z1],0,1.15,dark);
 add('arrival cut edge',[a,b,c,c+.20],0,.82,guard);
 add('closed waiting edge',[a,b,k.z0,k.z1],0,k.head,guard);
 add('edge cap',[a,b,k.z0,k.z1],k.head,k.head+.085,brass);
 for(const x of [a+.40,b-.98]){
  for(const z of s.pierZ??[-10.0,-4.75]){
   add('pier plinth',[x-.12,x+.72,z-.55,z+.55],0,.38,stone);
   add('tall palace pier',[x,x+.60,z-.42,z+.42],.38,s.height,stone);
  }
 }
 // Sectioned side wall, tying the two western piers; no new upper slab.
 add('tall cutaway wall return',[a+.08,a+.39,-10.42,(s.pierZ?.[1]??-4.75)+.42],0,s.height,dark);
 const cross=s.pierZ?.[1]??-4.75;
 add('high cutaway cornice',[a,b,cross-.21,cross+.21],s.height-.34,s.height,brass);
 // Render the mathematical union as two non-overlapping strips.
 add('route paint',s.routes[0],.009,.013,guide);
 const [l,,f,h]=s.routes[1];
 add('route paint',[l,s.routes[0][0],f,h],.009,.013,guide);
 add('turn paint',s.turn,.018,.021,turnMark);
 g.userData={datum:s.datum,standalone:true,walkable:false,operable:false,exteriorConnection:false};
 return g;
}

export function auditPalaceLobby1F(T,g,s){
 const e=1e-5;
 g.updateWorldMatrix(true,true);
 const inv=new T.Matrix4().copy(g.matrixWorld).invert();
 const meshes=[];
 g.traverse(o=>{if(o.isMesh){
  const rel=inv.clone().multiply(o.matrixWorld),d=rel.elements;
  if(o.geometry.type!=='BoxGeometry'||[1,2,4,6,8,9].some(i=>Math.abs(d[i])>e))throw Error('1F unregistered geometry shape');
  o.geometry.computeBoundingBox();const {min,max}=o.geometry.boundingBox.clone().applyMatrix4(rel);
  meshes.push({tag:o.userData.palace1F,lo:min.y,hi:max.y,box:[min.x,max.x,min.z,max.z]});
 }});
 const affine=(actual,expected)=>actual.every((v,i)=>Math.abs(v-expected[i])<e);
 const roof=meshes.filter(q=>q.tag==='physical slab');
 if(roof.length!==1||!affine(roof[0].box,s.floor)||Math.abs(roof[0].hi-s.datum)>e||roof[0].lo>=s.datum-e)
  throw Error('1F needs one actual floor slab at datum');
 const solid=meshes.filter(q=>!['physical slab','route paint','turn paint'].includes(q.tag));
 const overlap=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0])>e&&Math.min(a[3],b[3])-Math.max(a[2],b[2])>e;
 const covers=(outer,inner)=>outer[0]<=inner[0]+e&&outer[1]>=inner[1]-e&&outer[2]<=inner[2]+e&&outer[3]>=inner[3]-e;
 const [a,b]=s.floor,p=s.portal,k=s.barrier;
 const wall=(tag,w,y0,y1)=>solid.filter(q=>q.tag===tag&&affine(q.box,w)&&Math.abs(q.lo-y0)<e&&q.hi>=y1-e).length===1;
 if(!wall('closed waiting edge',[a,b,k.z0,k.z1],0,k.head))
  throw Error('1F waiting side needs a continuous physical barrier');
 if(!wall('portal west jamb',[a+.3,p.a,p.z0,p.z1],0,p.head)||!wall('portal east jamb',[p.b,b-.3,p.z0,p.z1],0,p.head)||
    !wall('portal lintel',[p.a,p.b,p.z0,p.z1],p.head,p.head+.45))
  throw Error('1F physical internal opening changed');
 if(!s.routes.every(r=>covers(roof[0].box,r)&&solid.every(q=>!overlap(q.box,r)||q.lo>=2.10-e||q.hi<=s.datum+e))||
    !overlap(s.routes[0],s.routes[1])||!covers(s.routes[1],s.turn)||
    s.routes[0][1]-s.routes[0][0]<1.20-e||s.routes[1][3]-s.routes[1][2]<1.20-e||k.z0-s.turn[3]<1.20-e)
  throw Error('1F route lacks continuous 1.20m support or 2.10m clearance');
 return {floorArea:(s.floor[1]-s.floor[0])*(s.floor[3]-s.floor[2]),turn:[s.turn[1]-s.turn[0],s.turn[3]-s.turn[2]],edgeSetback:k.z0-s.turn[3],clearHead:p.head};
}
