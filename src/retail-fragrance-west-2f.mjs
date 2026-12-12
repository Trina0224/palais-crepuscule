// A bounded physical fit-out on the exact receiving sector, not a new slab.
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
 root.userData={name,noNewFloor:true,requiresVerifiedWalkDomain:true};
 root.updateWorldMatrix(true,true);
 return {root,theta,room,door,turn,fromLocal,smellStand,seatFront,name};
}

export function prepareWestFragranceWalk2F(T,room,doc){
 const theta=room.theta,c=Math.cos(theta),s=Math.sin(theta),first=5*Math.PI/6;
 const to=(x,z)=>[x*c+z*s,-x*s+z*c];
 const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
 const domain=(x,z)=>{
  const r=Math.hypot(x,z),a=(Math.atan2(z,x)+Math.PI*2)%(Math.PI*2),[u,v]=to(x,z);
  if(u>=9.22&&u<=12.963&&(u<=10.54?Math.abs(v)<=.9:v>=-.936&&v<=.985))return true;
  return r>=7.50&&r<=9.70&&a>=first-.057&&a<=theta+.053;
 };
 const display=(x,z)=>{const [r,w]=to(x,z);return r>10.68&&w>-.936&&w<.985;};
 const signMaterial=new T.MeshStandardMaterial({color:0x786c56,roughness:.78});
 const sign=({name,r,y,w,rotation,width=.90,height=.22,heading,sub,reverse=false})=>{
  const plate=new T.Mesh(new T.BoxGeometry(.036,height+.03,width+.035),signMaterial);
  plate.name=name+' plaque';plate.position.set(r,y,w);plate.rotation.y=rotation;room.root.add(plate);
  if(!doc)return;
  const canvas=doc.createElement('canvas');canvas.width=1024;canvas.height=176;
  const cx=canvas.getContext('2d');cx.fillStyle='#415a57';cx.fillRect(0,0,1024,176);
  cx.strokeStyle='#baa474';cx.strokeRect(10,10,1004,156);
  cx.fillStyle='#fff7e6';cx.textAlign='center';cx.textBaseline='middle';
  cx.font='bold 64px system-ui';cx.fillText(heading,512,64,970);
  cx.font='29px system-ui';cx.fillText(sub,512,131,970);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  const k=reverse?1:-1;
  face.name=name;face.position.set(r+k*.020*Math.cos(rotation),y,w-k*.020*Math.sin(rotation));
  face.rotation.y=rotation+k*Math.PI/2;room.root.add(face);
 };
 sign({name:'Bilingual fragrance storefront sign',r:10.322,y:2.554,w:0,rotation:0,width:1.75,height:.22,
  heading:'西側香氛試香室',sub:'WEST FRAGRANCE ATELIER'});
 sign({name:'Indoor fragrance return exit sign',r:10.555,y:2.548,w:0,rotation:0,width:1.38,height:.16,
  heading:'出口・往一樓樓梯',sub:'EXIT · RETAIL RING TO 1F STAIRS',reverse:true});
 const [jbR,jbW]=to(10.234*Math.cos(first)-1.49*Math.sin(first),
  10.234*Math.sin(first)+1.49*Math.cos(first));
 sign({name:'Bilingual fragrance ahead sign on jewelry jamb',r:jbR,y:1.55,w:jbW,rotation:theta-first,
  width:.72,height:.18,heading:'沿環廊往香氛',sub:'FRAGRANCE · FOLLOW TEAL ARROWS'});
 const junctionAngle=Math.PI+.006,[r,w]=to(...polar(9.88,junctionAngle)),rotation=theta-junctionAngle;
 sign({name:'2F shared retail junction direction sign',r,y:1.51,w,rotation,width:1.00,height:.20,
  heading:'環廊・珠寶／香氛',sub:'RETAIL RING · JEWELRY / FRAGRANCE'});
 const post=new T.Mesh(new T.BoxGeometry(.10,1.40,.10),signMaterial);
 post.name='2F retail junction marker post outside the walking strip';post.position.set(r,.70,w);room.root.add(post);
 const arrows=[],returnMarks=[];
 const mark=(x,z,dx,dz,marks=arrows)=>{
  const [r,w]=to(x,z),[u,v]=to(dx,dz);
  marks.push(r+u*.22,.006,w+v*.22,r-u*.16+v*.12,.006,w-v*.16-u*.12,r-u*.16-v*.12,.006,w-v*.16+u*.12);
 };
 for(const a of [181.5,184,186.5].map(x=>x*Math.PI/180)){
  mark(...polar(8.64,a),-Math.sin(a),Math.cos(a));
 }
 for(const r of [8.95,9.65,10.85,11.54])mark(...room.fromLocal(r,0),c,s);
 for(const a of [185.5,183.2,181].map(x=>x*Math.PI/180))
  mark(...polar(8.14,a),Math.sin(a),-Math.cos(a),returnMarks);
 const returnData=new T.BufferGeometry();
 returnData.setAttribute('position',new T.Float32BufferAttribute(returnMarks,3));
 const returnInlay=new T.Mesh(returnData,new T.MeshBasicMaterial({color:0x786c56,side:T.DoubleSide}));
 returnInlay.name='Fragrance ring return inlays to the first floor stair';room.root.add(returnInlay);
 const data=new T.BufferGeometry();data.setAttribute('position',new T.Float32BufferAttribute(arrows,3));
 const inlay=new T.Mesh(data,new T.MeshBasicMaterial({color:0x4e7773,side:T.DoubleSide}));
 inlay.name='Fragrance muted teal floor inlays';room.root.add(inlay);
 return {domain,display,to,inlay};
}
