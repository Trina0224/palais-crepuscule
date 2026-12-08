// Native coordinates only. No connection or opening through the existing wall.
export const gardenStairStop={x0:8.05,x1:9.25,z0:-3.60,z1:-2.40,wallX:10};
export function buildGardenStairStudy(T,deck,basin,stairParts,upperParts,landing,guide,stop){
 const g=new T.Group();g.name='4F garden stair interface study';
 const copy=(source,role)=>{
  source.updateWorldMatrix(true,false);
  const o=source.clone(false);o.visible=true;o.matrixAutoUpdate=false;o.matrix.copy(source.matrixWorld);
  o.userData={...o.userData,studyRole:role};g.add(o);return o;
 };
 const nativeDeck=copy(deck,'deck');
 copy(basin,'basin');
 const stairs=stairParts.map(m=>copy(m,m.geometry?.parameters?.width===3.5&&m.geometry?.parameters?.depth===.65?'tread':'guard')).filter(o=>o.userData.studyRole==='tread');
 const nativeLanding=copy(landing,'landing');
 for(const m of upperParts)if(m!==landing)copy(m,'landing context');
 g.updateMatrixWorld(true);
 const bounds=[nativeDeck,...stairs,nativeLanding].map(m=>[m,new T.Box3().setFromObject(m,true)]);
 const ray=new T.Raycaster(),origin=new T.Vector3(),down=new T.Vector3(0,-1,0);
 function support(x,z){
  ray.set(origin.set(x,35,z),down);let y=-Infinity;
  for(const [o,b] of bounds)if(x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z)y=Math.max(y,ray.intersectObject(o,false)[0]?.point.y??-Infinity);
  return y;
 }
 const p=guide.map(([x,z])=>new T.Vector3(x,support(x,z)+.07,z));
 if(!p.every(v=>Number.isFinite(v.y)))throw Error('Missing native stair support');
 const l=new T.Line(new T.BufferGeometry().setFromPoints(p),new T.LineBasicMaterial({color:0x70ebf2}));
 g.add(l);l.userData.studyRole='supported center guide';
 const make=(role,x0,x1,y0,y1,z0,z1,color)=>{
  const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),new T.MeshStandardMaterial({color,roughness:.82}));
  o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);o.userData.studyRole=role;g.add(o);
 };
 const {x0,x1,z0,z1,wallX}=stop,top=support((x0+x1)/2,(z0+z1)/2);
 // A visual guide over the actual slab; it is not a structural piece.
 make('1.2 m turning zone',x0,x1,top+.018,top+.036,z0,z1,0x42bcaf);
 make('stop edge',x1-.07,x1,top+.038,top+.049,z0,z1,0xf4bd59);
 // Cropped visual reference to the legacy solid wall face.
 make('solid wall reference',wallX,wallX+.24,top-.42,top+2.5,z0-.55,z1+.55,0xaa5d60);
 g.userData={stop,top};g.visible=false;return g;
}
