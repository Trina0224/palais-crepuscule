// Standalone public area on an existing verified floor; no scene startup or movement changes.
export function buildWestRestAlcove2F(T,sector,doc){
 if(sector?.bounds?.level!==6||sector.bounds.outer!==13.70||!sector.floor)throw Error('Exact 2F receiving sector required');
 const theta=169*Math.PI/180,a=Math.cos(theta),b=Math.sin(theta);
 const p=(r,w)=>[a*r-b*w,b*r+a*w];
 const root=new T.Group();root.name='2F west public rest alcove candidate';
 root.position.copy(sector.root.position);root.rotation.y=-theta;
 const materials=Object.fromEntries(Object.entries({stone:0xccc5b8,oak:0x6c604d,fabric:0x697b74,sign:0x465951,bronze:0x969184}).map(([k,color])=>[k,new T.MeshStandardMaterial({color,roughness:.82})]));
 function box(name,r0,r1,w0,w1,y0,y1,m){
  const mesh=new T.Mesh(new T.BoxGeometry(r1-r0,y1-y0,w1-w0),materials[m]);
  mesh.name=name;mesh.position.set((r0+r1)/2,(y0+y1)/2,(w0+w1)/2);root.add(mesh);return mesh;
 }
 const room={r0:10.43,r1:13.18,w0:-1.22,w1:1.22};
 box('Alcove left protective return',10.58,13.15,-1.22,-1.04,0,1.12,'stone');
 box('Alcove right protective return',10.58,13.15,1.04,1.22,0,1.12,'stone');
 box('Alcove closed outer protection',13.00,13.18,-1.22,1.22,0,1.24,'stone');
 box('Alcove bench oak frame',12.57,13.0,-.91,.91,0,.40,'oak');
 box('Alcove full-length rest cushion',12.57,13.0,-.91,.91,.40,.48,'fabric');
 box('Alcove bench back cushion',12.89,13.0,-.91,.91,.48,.87,'fabric');
 box('Alcove directory enclosed base',10.43,10.63,-1.22,-.94,0,.24,'bronze');
 box('Alcove directory standing panel',10.46,10.60,-1.20,-.96,.24,1.55,'sign');
 const name='西側休憩區 / West Rest Alcove';
 let sign;
 if(doc){
  const canvas=doc.createElement('canvas');canvas.width=224;canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#465951';ctx.fillRect(0,0,224,1024);
  ctx.fillStyle='#f5f1df';ctx.textAlign='center';ctx.textBaseline='middle';
  const lines=['休憩','REST','↓','珠寶','JEWELRY','←','香氛','FRAGRANCE','→'];
  lines.forEach((line,i)=>{ctx.font=i%3===1?'bold 34px system-ui':'bold 72px system-ui';ctx.fillText(line,112,90+i*104,216);});
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
  sign=new T.Mesh(new T.PlaneGeometry(.232,1.06),new T.MeshBasicMaterial({map:t,toneMapped:false}));
  sign.rotation.y=-Math.PI/2;sign.position.set(10.453,.94,-1.08);sign.name='Bilingual lobby retail rest wayfinding';root.add(sign);
 }
 const mark=new T.BufferGeometry();
 mark.setAttribute('position',new T.Float32BufferAttribute([10.25,.003,0,9.96,.003,-.15,9.96,.003,.15],3));
 const arrow=new T.Mesh(mark,new T.MeshBasicMaterial({color:0x656c55,side:T.DoubleSide}));
 arrow.name='Alcove direction inlay, non-supporting';root.add(arrow);
 const turn={r0:10.99,r1:12.49,w0:-.75,w1:.75};
 const entry={r0:10.42,r1:10.67,halfClear:.94};
 const seatFront=p(12.19,0);
 root.userData={name,prototype:true,operable:false};
 root.updateWorldMatrix(true,true);
 return {root,theta,p,turn,entry,room,seatFront,name,sign,arrow};
}
