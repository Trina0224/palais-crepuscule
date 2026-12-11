import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {RETAIL as R,shops,point,buildRetailSpecimen} from '../src/retail-ring-2f.mjs';

const obj=buildRetailSpecimen();
const d=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0),caster=new T.Raycaster();
function hits([x,z],from,vector,far,furniture){
  caster.set(new T.Vector3(x,from,z),vector);
  caster.far=far;
  return caster.intersectObjects(furniture,true);
}
const support=p=>hits(p,R.y+.035,d,.085,[obj.walkSurface]).some(o=>Math.abs(o.point.y-R.y)<1e-5);
const clearance=p=>hits(p,R.y+2.10,d,2.101,[obj.guards,obj.partitions,obj.fixtures]).length===0;
const ps=(rad,theta,offset)=>point(rad,theta).map((x,i)=>x+offset*[-Math.sin(theta),Math.cos(theta)][i]);
function assertRoute(p,label){
  assert(support(p),label+' lacks actual slab support at '+p);
  assert(clearance(p),label+' blocked vertically at '+p);
}

test('actual annulus top area balances true outer shell minus atrium; no inlays counted',()=>{
  const pos=obj.walkSurface.geometry.attributes.position;
  let area=0;
  for(let i=0;i<pos.count;i+=3){
    const a=i,b=i+1,c=i+2;
    if([a,b,c].every(x=>Math.abs(pos.getZ(x))<1e-7)){
      area+=Math.abs((pos.getX(b)-pos.getX(a))*(pos.getY(c)-pos.getY(a))-
        (pos.getX(c)-pos.getX(a))*(pos.getY(b)-pos.getY(a)))/2;
    }
  }
  const expected=R.segments/2*Math.sin(2*Math.PI/R.segments)*(R.outer**2-R.atrium**2);
  assert(Math.abs(area-expected)<.0002,`${area} vs ${expected}`);
  assert(R.outer < 15.2);
  console.log('measured net top area',area.toFixed(3));
});

test('atrium and exterior are actual open spans, not a painted fill',()=>{
  assert(!support(R.center));
  for(let i=0;i<192;i++){
    const a=i*Math.PI/96;
    assert(!support(point(R.atrium-.05,a)));
    assert(support(point(R.atrium+.05,a)));
    assert(!support(point(R.outer+.05,a)));
  }
});

test('360° public circulation: all 2.20 m of loop physically supported with 2.10 m overhead clear',()=>{
  let count=0;
  for(let i=0;i<720;i++)for(let j=0;j<=11;j++){
    assertRoute(point(R.publicInner+(R.publicOuter-R.publicInner)*j/11,i*Math.PI/360),'public loop');
    count++;
  }
  assert.equal(count,8640);
});

test('four independent shops: actual doorstep, 1.50 m approach and supported turn',()=>{
  for(const shop of shops){
    for(let i=0;i<=28;i++)for(let j=0;j<=6;j++)
      assertRoute(ps(8.60+i*.15,shop.angle,-.75+j*.25),shop.id);
    for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)
      assertRoute(ps(R.landingCenter-.75+i*.25,shop.angle,-.75+j*.25),shop.id+' turn');
    // Control: the route assessment actually detects each physical storefront jamb,
    // but not an opening merely marked with a line.
    for(const sign of [-1,1]){
      assert(!clearance(point(R.storefront,shop.angle+sign*.19)),shop.id+' physical flanks');
      assert(!clearance(point(12.7,shop.angle+sign*.255)),shop.id+' display collision control');
    }
    const distances=[-1,1].map(sign=>{
      const a=shop.angle, tangent=new T.Vector3(-sign*Math.sin(a),0,sign*Math.cos(a));
      return hits(point(10.465,a),R.y+1.20,tangent,2,[obj.partitions])[0]?.distance;
    });
    const opening=distances[0]+distances[1];
    assert(opening>=R.doorClear&&opening<2.00,shop.id+' actual jamb width: '+opening);
    console.log(shop.id,'clear storefront',opening.toFixed(3));

  }
});

test('guard geometry continuously blocks entry to the opening and outer isolation boundary',()=>{
  let count=0;
  for(let i=0;i<384;i++){
    const a=(i+.5)*Math.PI/192;
    for(const height of [.20,1.08]){
      assert(hits(point(R.guardRadius+.27,a),R.y+height,new T.Vector3(-Math.cos(a),0,-Math.sin(a)),.55,[obj.guards]).some(x=>x.object.name==='atrium guard'));
      assert(hits(point(14.45,a),R.y+height,new T.Vector3(Math.cos(a),0,Math.sin(a)),.55,[obj.guards]).some(x=>x.object.name==='isolation perimeter guard'));
      count+=2;
    }
  }
  assert.equal(count,1536);
});

test('pinned exterior has a solid podium at Y=6; never mistake the isolated slab for native exterior support',async()=>{
  const source=await readFile(new URL('../worker.js',import.meta.url),'utf8');
  const html=JSON.parse(source.match(/new Response\(("(?:[^"\\]|\\[\s\S])*")/)[1]);
  const [,dx,dz,cx,cz]=html.match(/DX=(-?[\d.]+),DZ=(-?[\d.]+),CX=(-?[\d.]+),CZ=(-?[\d.]+);/).map(Number);
  const [,top,bottom,height,x,y,z,n]=html.match(/cyl\(([\d.]+),([\d.]+),([\d.]+),cream,(-?[\d.]+),([\d.]+),(-?[\d.]+),podium,(\d+)\)/).map(Number);
  assert.deepEqual([dx+x,dz+z],[cx,cz]); assert.deepEqual([cx,cz],R.center);
  assert(y-height/2<R.y && y+height/2>R.y);
  assert(Math.min(top,bottom)*Math.cos(Math.PI/n)>R.outer);
  const body=new T.Mesh(new T.CylinderGeometry(top,bottom,height,n),new T.MeshBasicMaterial({side:T.DoubleSide}));
  body.position.set(cx,y,cz); body.updateMatrixWorld(true);
  for(let i=0;i<128;i++){
    const p=point(R.publicOuter,i*Math.PI/64);
    assert.equal(hits(p,R.y+.035,d,.085,[body]).length,0);
    assert.equal(hits(p,R.y+.035,d,R.y+.10,[body]).length,1,'actual lower cap is at Y=0, not Y=6');
    assert.equal(hits(p,R.y+.035,up,12-R.y+.10,[body]).length,1,'actual upper cap is at Y=12');
  }
});
