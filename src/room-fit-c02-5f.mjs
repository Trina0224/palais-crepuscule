// Furnish only the independent C-02 bathroom stage. The original box remains
// present in every other specimen, including the existing walking scene.
export function buildRoomFitC02(T,s,stage,bedHost=stage){
 const r=s.rooms.find(o=>o.id==='5F-C-02'),y=s.base;
 if(stage.userData.room!==r?.id||y!==20||r.door!==12.25||stage.userData.routeWidth!==1.2||
    Math.abs(s.roomWest+s.partition/2-13.74)>1e-5||Math.abs(r.z1-s.partition/2-19.26)>1e-5)
  throw Error('C-02 room fit anchors changed');
 const original=[];
 bedHost.traverse(o=>{if(o.isMesh&&o.userData.pilot==='furnishing'){
  const p=new T.Box3().setFromObject(o,true).getCenter(new T.Vector3());
  if(Math.abs(p.x-r.bed[0])<1e-5&&Math.abs(p.z-r.bed[1])<1e-5)original.push(o);
 }});
 if(original.length!==1)throw Error('Expected one C-02 placeholder bed');
 original[0].removeFromParent();
 const g=new T.Group();g.name='5F-C-02 native room furniture and circulation';stage.add(g);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.83});
 const wood=mat(0x6f4640),trim=mat(0xa3775e),linen=mat(0xf3ddc5),quilt=mat(0x935267),stone=mat(0xbdae99),brass=mat(0xd2a973);
 const guide=new T.MeshBasicMaterial({color:0x98b886,opacity:.36,transparent:true,depthWrite:false});
 const add=(parent,role,a,b,v,w,c,d,material)=>{
  const o=new T.Mesh(new T.BoxGeometry(b-a,w-v,d-c),material);
  o.position.set((a+b)/2,(v+w)/2,(c+d)/2);o.userData.roomFitC02=role;parent.add(o);return o;
 };
 const item=id=>{const o=new T.Group();o.name=id;g.add(o);return o;};
 const bed=item('king bed'),luggage=item('luggage bench'),wardrobe=item('sliding wardrobe'),console=item('guest service console');
 add(bed,'solid',18.17,20.05,y+.012,y+.22,16.95,19.12,wood);
 add(bed,'solid',18.17,20.05,y+.22,y+1.07,19.02,19.12,wood);
 add(bed,'solid',18.21,20.01,y+.22,y+.48,16.99,18.99,linen);
 add(bed,'solid',18.22,20.00,y+.48,y+.52,17.04,18.51,quilt);
 for(const a of [18.36,19.27])add(bed,'solid',a,a+.58,y+.48,y+.61,18.58,18.93,linen);
 for(const a of [14.24,15.59])add(luggage,'solid',a,a+.065,y+.012,y+.48,9.76,10.24,wood);
 add(luggage,'solid',14.18,15.73,y+.48,y+.54,9.72,10.29,trim);
 add(wardrobe,'solid',17.12,19.17,y+.012,y+2.14,9.68,10.19,wood);
 for(const [a,b] of [[17.15,18.128],[18.152,19.14]])add(wardrobe,'solid',a,b,y+.06,y+2.08,10.19,10.235,trim);
 for(const a of [18.10,18.17])add(wardrobe,'solid',a,a+.018,y+.98,y+1.22,10.235,10.26,brass);
 add(console,'solid',19.86,21.20,y+.012,y+.84,9.73,10.21,wood);
 add(console,'solid',19.83,21.23,y+.84,y+.89,9.71,10.25,stone);
 // This model does not introduce an actual egress/walking mode. All swept
 // rectangles overlap through the old doorway/arrival, including both bed sides.
 const northIn=[14.42,15.62,10.38,12.70], northAisle=[14.42,21.25,10.38,11.58];
 const westBed=[16.63,17.83,15.15,18.82],foot=[16.63,21.43,15.61,16.81],eastBed=[20.22,21.42,16.26,18.82];
 const usage={luggage:[14.35,15.55,10.34,11.54],wardrobe:[17.22,18.98,10.32,11.52],console:[19.88,21.08,10.31,11.51]};
 const sweeps=[northIn,northAisle,westBed,foot,eastBed];
 for(const [a,b,c,d] of [northAisle,westBed,foot,eastBed]) add(g,'guide',a,b,y+.038,y+.041,c,d,guide);
 g.userData={room:r.id,datum:y,sweeps,usage,walkable:false};
 return g;
}
