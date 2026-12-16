import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';

const html=await worker.fetch().text();
const section=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const exit=section('function leaveWalk5F(){','function enterWalk5F(');
const gate=section('resizeFormalOverview=()=>{','\nformalOverview();');
const harness=new Function('width','height','shift','planning','massMode','active',`
  const log=[], innerWidth=width, innerHeight=height;
  const point=x=>({x,copy(p){this.x=p.x;},distanceToSquared(p){return (this.x-p.x)**2;}});
  const cam={position:point(100),quaternion:point(0)},orbit={target:point(100),update(){log.push('orbit')}};
  const overviewPose={position:point(12),target:point(16)};
  const walkPanel={},sharedChoices={},document={getElementById:()=>({style:{}})};
  const hotelArrivalButton={},hotelGrandButton={setAttribute(){},focus(){log.push('focus');}};
  const clearWalkInput=()=>{}, frameLayoutCamera=()=>log.push('layout');
  const planningActive=()=>planning, formalOverview=()=>log.push('reframe');
  let walking5F=active?{camera:point(12+shift),target:point(16),orientation:point(0),
      launch:hotelGrandButton,hiddenMeshes:[],exitViewportWidth:844,exitViewportHeight:390}:null;
  let ${gate}
  ${exit}
  leaveWalk5F();return log;
`);
test('resize during walk reframes an untouched exterior only after restoring layout and orbit',()=>{
  assert.match(html,/exitViewportWidth:innerWidth,exitViewportHeight:innerHeight/);
  assert.deepEqual(harness(390,844,0,false,false,true),['layout','orbit','reframe','focus']);
  assert.deepEqual(harness(844,500,0,false,false,true),['layout','orbit','reframe','focus']);
});
test('same viewport or a deliberate view does not reframe on walk exit',()=>{
  assert.deepEqual(harness(844,390,0,false,false,true),['layout','orbit','focus']);
  assert.deepEqual(harness(390,844,8,false,false,true),['layout','orbit','focus']);
  assert.deepEqual(harness(390,844,0,true,false,true),['layout','orbit','focus']);
  assert.deepEqual(harness(390,844,0,false,true,true),['layout','orbit','focus']);
  assert.deepEqual(harness(390,844,0,false,false,false),[]);
});
