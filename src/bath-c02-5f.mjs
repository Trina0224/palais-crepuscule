// Isolated native specimen. No floor cut, connection to another storey or
// mutation of the active C-01 / joined / walking geometries.
export function buildBathC02(T,s,base){
 const room=s.rooms.find(r=>r.id==='5F-C-02');
 const y=s.base, west=s.roomWest+s.partition/2, south=room.z1-s.partition/2;
 if(y!==20||Math.abs(west-13.74)>1e-5||Math.abs(south-19.26)>1e-5||
    room.door!==12.25||s.doorWidth!==1.6||s.landing.door!==12.15||s.routeWidth!==1.20)
    throw Error('5F C-02 room or corridor anchor changed');
 const group=new T.Group();group.name='5F-C-02 independent native bathroom study';group.visible=false;
 if(base){
  group.add(base);base.visible=true;
  base.traverse(o=>{if(o.userData.pilot==='route'||o.userData.core==='route'||o.userData.core==='route-joint')o.visible=false;});
 }
 const m=c=>new T.MeshStandardMaterial({color:c,roughness:.82});
 const wall=m(0x95b5b1), jamb=m(0x79a59f), tile=m(0x9eaaa0),wet=m(0x789895);
 const wood=m(0x8c6251),marble=m(0xe2cab5),chaseRed=m(0xb96e73);
 const crossing=new T.MeshBasicMaterial({color:0xf7bf54,opacity:.73,transparent:true,depthWrite:false});
 const use=new T.MeshBasicMaterial({color:0x308e9d,transparent:true,opacity:.50,depthWrite:false});
 const add=(role,x0,x1,y0,y1,z0,z1,material)=>{
  const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),material);
  o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);o.userData.bathC02=role;o.name=role;group.add(o);return o;
 };
 const north=13.72,end=19.23,inner=16.26,east=16.44,t=.18,H=2.44;
 const doorZ=14.90, doorWidth=1.30, doorHeight=2.20, lo=doorZ-doorWidth/2,hi=doorZ+doorWidth/2;
 add('finish',west+.02,inner,y+.013,y+.024,north+t,end-t,tile);
 add('wall',west,east,y,y+H,north,north+t,wall);
 add('wall',west,east,y,y+H,end-t,end,wall);
 add('jamb',inner,east,y,y+H,north+t,lo,jamb);
 add('jamb',inner,east,y,y+H,hi,end-t,jamb);
 add('lintel',inner,east,y+doorHeight,y+H,lo,hi,jamb);
 const reserve=[13.80,14.45,17.84,18.94];
 add('sealed reserve',reserve[0],reserve[1],y+.025,y+H,reserve[2],reserve[3],chaseRed);
 add('vanity',13.80,14.36,y+.024,y+.86,14.20,15.60,wood);
 add('vanity top',13.80,14.40,y+.86,y+.92,14.18,15.62,marble);
 add('toilet base',13.82,14.60,y+.024,y+.45,16.42,17.28,marble);
 add('toilet cistern',13.82,14.03,y+.45,y+.83,16.46,17.24,marble);
 add('shower finish',14.67,16.22,y+.024,y+.029,17.65,18.99,wet);
 const x=s.landing.door,z=room.door,turnX=17.22, inside=15.36, q=s.routeWidth/2;
 const sweep=[[x,turnX+q,z-q,z+q],[turnX-q,turnX+q,z-q,doorZ+q],[inside-q,turnX+q,doorZ-q,doorZ+q]];
 const turn=[inside-q,inside+q,doorZ-q,doorZ+q];
 const showerApproach=[14.70,15.90,14.90,17.77];
 const showerUse=[14.71,15.91,17.71,18.91];
 const toiletFront=[14.64,15.73,16.42,17.28];
 const vanityFront=[14.44,15.56,14.25,15.55];
 for(const [a,b,c,d] of sweep)add('guest route',a,b,y+.040,y+.045,c,d,crossing);
 for(const [a,b,c,d] of [turn,showerApproach,showerUse,toiletFront,vanityFront])add('use area',a,b,y+.032,y+.037,c,d,use);
 group.userData={room:room.id,datum:y,door:{west:inner,east,north:lo,south:hi,head:doorHeight},reserve,
   routeWidth:s.routeWidth,sweep,turn,showerApproach,showerUse,toiletFront,vanityFront,walkable:false,operable:false};
 return group;
}
