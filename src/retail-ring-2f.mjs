import * as T from 'three';

export const RETAIL = Object.freeze({
  center: Object.freeze([-7.8, -14.181793068761735]), y:6,
  outer:14.85, atrium:20/3, segments:192, thickness:.42,
  publicInner:7.50, publicOuter:9.70, guardRadius:6.84,
  guardHeight:1.10, storefront:10.50, shopBack:14.35,
  shopHalfAngle:.46, doorClear:1.80, branchEnd:12.70,
  landingCenter:12.70, landingWidth:1.50
});
const TAU=2*Math.PI;
const r=RETAIL;
export const shops=Object.freeze(['珠寶','香氛','皮件','訂製服飾'].map((label,i)=>
  Object.freeze({id:'2F-R-0'+(i+1),label,angle:Math.PI/4+i*Math.PI/2})));
const palette={floor:0xe3c8a4,route:0xb58543,shop:0xc69b72,inner:0x6d2433,
  edge:0xead8b3,brass:0xc59545,fixtures:0x573143,display:0xe3b76c,cue:0x366760};
const local=(radius,a)=>[radius*Math.cos(a),radius*Math.sin(a)];
const world=(radius,a)=>local(radius,a).map((x,i)=>x+r.center[i]);
export const point=world;
export const doorHalfAngle=Math.asin((r.doorClear/2+.055)/r.storefront);
const arc=(radius,from,to,n)=>Array.from({length:n+1},(_,i)=>local(radius,from+(to-from)*i/n));
const outline=(s,xy)=>xy.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));
function shapeBand(outer,inner,from=0,to=TAU,n=r.segments){
  const s=new T.Shape();
  if(Math.abs(to-from-TAU)<1e-9){
    outline(s,arc(outer,from,to,n).slice(0,-1));s.closePath();
    const h=new T.Path();outline(h,arc(inner,to,from,n).slice(0,-1));h.closePath();
    s.holes.push(h);
  } else {
    outline(s,[...arc(outer,from,to,n),...arc(inner,to,from,n)]);s.closePath();
  }
  return s;
}
function apply(mesh,group,name,y){
  mesh.name=name;mesh.position.y=y;
  group.add(mesh);return mesh;
}
function horizontal(group,shape,m,name,y,depth){
  const g=depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new T.ShapeGeometry(shape);
  const mesh=apply(new T.Mesh(g,m),group,name,y);
  mesh.rotation.x=Math.PI/2;
  return mesh;
}
function bar(group,m,[x1,z1],[x2,z2],thick,h,base,name,overlap=0){
  const len=Math.hypot(x2-x1,z2-z1);
  const mesh=apply(new T.Mesh(new T.BoxGeometry(len+overlap,h,thick),m),group,name,base+h/2);
  mesh.position.x=(x1+x2)/2;mesh.position.z=(z1+z2)/2;
  mesh.rotation.y=-Math.atan2(z2-z1,x2-x1);
  return mesh;
}
function barricade(group,m,radius,a,b,n,thick,h,base,name){
  const ps=arc(radius,a,b,n);
  for(let i=0;i<n;i++)bar(group,m,ps[i],ps[i+1],thick,h,base,name,.025);
}
export function buildRetailSpecimen(){
  const root=new T.Group();root.name='isolate:2F-luxury-retail';root.position.set(r.center[0],r.y,r.center[1]);
  const part=name=>{const g=new T.Group();g.name=name;root.add(g);return g;};
  const slab=part('native-slab'), mark=part('paving-inlays'), guards=part('physical-guards'),
    partitions=part('storefronts'), fixtures=part('inventory-displays');
  const mats=Object.fromEntries(Object.entries(palette).map(([k,color])=>[
    k,new T.MeshStandardMaterial({color,roughness:.8,side:T.DoubleSide})
  ]));
  const walkSurface=horizontal(slab,shapeBand(r.outer,r.atrium),mats.floor,'2F physical slab',0,r.thickness);
  horizontal(mark,shapeBand(r.publicOuter,r.publicInner),mats.route,'public loop (not support)',.012);
  barricade(guards,mats.inner,r.guardRadius,0,TAU,96,.14,r.guardHeight,0,'atrium guard');
  barricade(guards,mats.brass,r.guardRadius,0,TAU,96,.24,.06,r.guardHeight,'atrium guard rail');
  barricade(guards,mats.edge,14.72,0,TAU,96,.16,r.guardHeight,0,'isolation perimeter guard');
  for(const shop of shops){
    const a=shop.angle;
    horizontal(mark,shapeBand(r.shopBack,r.storefront,a-r.shopHalfAngle,a+r.shopHalfAngle,18),mats.shop,shop.id+' carpet (not support)',.014);
    for(const sign of [-1,1]){
      const b=a+sign*r.shopHalfAngle;
      bar(partitions,mats.inner,local(r.storefront,b),local(r.shopBack,b),.18,2.75,0,shop.id+' side');
      const [lo,hi]=[b,a+sign*doorHalfAngle].sort((x,y)=>x-y);
      barricade(partitions,mats.edge,r.storefront,lo,hi,9,.16,2.7,0,shop.id+' storefront');
    }
    barricade(partitions,mats.inner,r.shopBack,a-r.shopHalfAngle,a+r.shopHalfAngle,24,.18,2.75,0,shop.id+' back');
    const [a0,a1]=[a-doorHalfAngle,a+doorHalfAngle].map(b=>local(r.storefront,b));
    bar(partitions,mats.brass,a0,a1,.16,.20,2.40,shop.id+' lintel');
    for(const sign of [-1,1]){
      const b=a+sign*.255;
      bar(fixtures,mats.fixtures,local(11.95,b),local(13.45,b),.56,.82,0,shop.id+' display case');
      bar(fixtures,mats.display,local(11.95,b),local(13.45,b),.57,.05,.82,shop.id+' display top');
    }
    bar(mark,mats.cue,local(9.4,a),local(12.9,a),.12,.02,.015,shop.id+' direction inlay');
  }
  root.updateMatrixWorld(true);
  return {root,walkSurface,guards,partitions,fixtures};
}
