import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';

const code=await readFile(new URL('../worker.js',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const h=await worker.fetch(new Request('https://local.test')).text();

test('three native launches focus the real exit on keyboard activation only',()=>{
  for(const launch of ['hotelGrandButton','hotelArrivalButton','retailArrivalButton']){
    const source=h.slice(h.indexOf(launch+'.onclick=e=>{'));
    assert.match(source.slice(0,2400),new RegExp('enterWalk5F\\([^\\n]*'+launch+'[^\\n]*true,e\\?\\.detail===0\\)'));
  }
  assert.match(h,/tickWalk5F\(0\);\s+if\(keyboardEntry\)exitWalkButton\.focus\(\{preventScroll:true\}\)/);
  assert.match(h,/e\.repeat&&e\.key==='Enter'/);
});

test('walk yaw stays local, cancels opposite keys, and preserves 2F scope text',()=>{
  const line=h.match(/^ a\.yaw\+=.*$/m)?.[0];
  assert.ok(line);
  const yaw=Function('dt','keys','const a={yaw:0};'+line+';return a.yaw');
  const run=(...keys)=>yaw(.25,new Set(keys));
  assert.equal(run('q'),.4);
  assert.equal(run('e'),-.4);
  assert.equal(run('q','e'),0);
  assert.equal(run(),0);
  assert.match(h,/if\(walking5F\)\{tickWalk5F\(dt\);\}else/);
  assert.match(h,/著色顯示已建樓板，不代表可通行。可走樓梯橋、西側環廊指定路段及兩間店內的指定動線。/);
});
