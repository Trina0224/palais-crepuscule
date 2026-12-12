// A standalone physical fit-out on the exact receiving sector, not a new slab.
export function buildWestFragranceAtelier2F(T,receiver){
 if(receiver?.bounds?.level!==6||receiver.bounds.outer!==13.70||!receiver.floor)throw Error('Exact 2F receiving sector required');
 const theta=25*Math.PI/24,n=[Math.cos(theta),Math.sin(theta)],t=[-n[1],n[0]];
 const fromLocal=(r,w)=>[r*n[0]+w*t[0],r*n[1]+w*t[1]];
 const root=new T.Group();root.name='2F west fragrance atelier and seated scent sampling';
 root.position.copy(receiver.root.position);root.rotation.y=-theta;
 const palette={stone:0xd8d1c2,oak:0x745344,fabric:0x67787a,tray:0x7a8179,bottle:0xb37e3e,cap:0x564a40};
 const materials=Object.fromEntries(Object.entries(palette).map(([name,color])=>[name,new T.MeshStandardMaterial({color,roughness:.74})]));
 const add=(name,g,m,r,y,w)=>{
  const o=new T.Mesh(g,materials[m]);o.name=name;o.position.set(r,y,w);root.add(o);return o;
 };
 const box=(name,r0,r1,w0,w1,y0,y1,m)=>add(name,new T.BoxGeometry(r1-r0,y1-y0,w1-w0),m,(r0+r1)/2,(y0+y1)/2,(w0+w1)/2);
 const door={r0:10.35,r1:10.53,w0:-.9,w1:.9,head:2.42};
 const room={r0:10.35,r1:13.22,w0:-1.90,w1:1.90};
 box('Atelier front left masonry',10.35,10.53,-1.90,-.9,0,2.65,'stone');
 box('Atelier front right masonry',10.35,10.53,.9,1.90,0,2.65,'stone');
 box('Atelier header',10.35,10.53,-.9,.9,2.42,2.65,'oak');
 box('Atelier west back partition',13.06,13.22,-1.90,1.90,0,2.65,'stone');
 box('Atelier left wall',10.53,13.06,-1.90,-1.75,0,2.65,'stone');
 box('Atelier right wall',10.53,13.06,1.75,1.90,0,2.65,'stone');
 box('Fragrance display timber console',11.37,12.84,-1.68,-.96,0,.88,'oak');
 box('Fragrance display scent tray',11.49,12.71,-1.59,-1.02,.88,.925,'tray');
 for(const [i,r] of [11.65,11.95,12.25,12.55].entries()){
  const w=-1.34;
  add('Amber sample bottle '+i,new T.CylinderGeometry(.049,.052,.14,14),'bottle',r,.995,w);
  add('Bottle cap '+i,new T.CylinderGeometry(.029,.029,.035,12),'cap',r,1.0825,w);
 }
 box('Fitting bench timber base',11.63,12.75,1.01,1.62,0,.38,'oak');
 box('Fitting bench upholstered seat',11.63,12.75,1.01,1.62,.38,.47,'fabric');
 box('Fitting bench upholstered back',11.63,12.75,1.55,1.70,.47,.88,'fabric');
 const turn={r0:11.46,r1:12.96,w0:-.75,w1:.75};
 const smellStand=fromLocal(12.16,-.54),seatFront=fromLocal(12.16,.65);
 const name='西側香氛試香室 / West Fragrance Atelier';
 root.userData={name,prototype:true,operable:false,noNewFloor:true};
 root.updateWorldMatrix(true,true);
 return {root,theta,room,door,turn,fromLocal,smellStand,seatFront,name};
}
