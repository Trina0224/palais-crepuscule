import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker.js';

const html=await worker.fetch().text();
const block=html.slice(html.indexOf("const exitWalkButton=document"),html.indexOf("walkPanel.querySelectorAll('[data-walk]')"));
function harness(){
  const events=new Map();
  const button={addEventListener:(name,fn,options)=>events.set(name,{fn,options})};
  const run=new Function('document','walkPanel',`
    let walking5F=true,exits=0;
    const noop={addEventListener(){}};
    const walk5FButton=noop,walkC02Button=noop,walkLobbyC02Button=noop,walkLobbyC01Button=noop,walkBathC01Button=noop,walkSharedButton=noop;
    function leaveWalk5F(){if(walking5F){walking5F=false;exits++;}}
    ${block}
    return {get exits(){return exits;},enter(){walking5F=true;}};
  `)( {getElementById:id=>id==='exitWalk5F'?button:{addEventListener(){}},createElement:()=>({})}, {append(){}} );
  const emit=(type,init={})=>{
    const event={type,cancelable:true,prevented:false,preventDefault(){this.prevented=true;},...init};
    events.get(type).fn(event);return event.prevented;
  };
  const touch=(type,id=1,init={})=>emit(type,{touches:type==='touchstart'?[{identifier:id}]:[],changedTouches:[{identifier:id}],...init});
  const up=(pointerType='touch',isPrimary=true)=>emit('pointerup',{pointerType,isPrimary});
  return {run,button,events,touch,up};
}
test('only the consumed primary exit touch cancels its subsequent compatibility event',()=>{
  const h=harness();
  assert.equal(h.events.get('touchend').options.passive,false);
  assert.equal(h.touch('touchstart'),false);
  assert.equal(h.up(),true);
  assert.equal(h.run.exits,1);
  assert.equal(h.touch('touchend',9),false);
  assert.equal(h.touch('touchend'),true);
  assert.equal(h.touch('touchend'),false);
});
test('canceled and noncancelable touches do not latch or suppress unrelated exits',()=>{
  const h=harness();
  h.touch('touchstart');h.up();
  assert.equal(h.touch('touchcancel'),false);
  assert.equal(h.touch('touchend'),false);
  h.run.enter();h.touch('touchstart');h.up();
  assert.equal(h.touch('touchend',1,{cancelable:false}),false);
  assert.equal(h.touch('touchend'),false);
  h.run.enter();h.touch('touchstart');h.up('touch',false);
  assert.equal(h.touch('touchend'),false);
});
test('unconsumed touch, mouse and keyboard clicks retain the shared fallback',()=>{
  const h=harness();
  h.touch('touchstart');
  assert.equal(h.touch('touchend'),false);
  assert.equal(h.run.exits,0);
  h.button.onclick();assert.equal(h.run.exits,1);
  h.run.enter();assert.equal(h.up('mouse'),false);
  h.button.onclick();assert.equal(h.run.exits,2);
});
