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

test('all six legacy 5F launchers pass activation origin, suppress repeated Enter, and restore focus',()=>{
  for(const b of ['walk5FButton','walkC02Button','walkLobbyC02Button','walkLobbyC01Button','walkBathC01Button','walkSharedButton']){
    assert.match(h,new RegExp(b+'\\.onclick=e=>'));
    assert.match(h,new RegExp('last\\.launch==='+b+'\\b'));
    const line=h.match(/^for\(const button of \[exitWalkButton,.*e\.repeat.*$/m)?.[0];
    assert.ok(line?.includes(b+','));
  }
  for(const b of ['walk5FButton','walkSharedButton'])assert.match(h,new RegExp('enterWalk5F\\([^\\n]*'+b+'[^\\n]*false,e\\?\\.detail===0\\)'));
  for(const [name,b1,b2] of [['openC02Walk','walkC02Button','walkLobbyC02Button'],['openC01Walk','walkLobbyC01Button','walkBathC01Button']]){
    assert.ok(h.includes(b1+'.onclick=e=>'+name+'(false,e?.detail===0)'));
    assert.ok(h.includes(b2+'.onclick=e=>'+name+'(true,e?.detail===0)'));
    const part=h.slice(h.indexOf('function '+name+'('),h.indexOf(b1+'.onclick'));
    assert.match(part,/enterWalk5F\([^\n]*markings,false,keyboardEntry\)/);
  }
});

test('browser chord keys are neither consumed nor tracked as movement, while plain walk keys are',()=>{
  const source=h.match(/const keys=new Set\(\);addEventListener\('keydown',(.*?)\);addEventListener\('keyup'/)?.[1];
  const mapping=h.match(/const walkKey5F=(\{[^\n]*\});/)?.[1];
  assert.ok(source&&mapping);
  const keys=new Set(),run=Function('keys','walkKey5F','walking5F','return '+source)(keys,JSON.parse(mapping.replace(/([a-z]+):/g,'"$1":').replace(/'/g,'"')),true);
  for(const key of ['w','A','s','d','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','q','e']){
    const k=key.toLowerCase();
    for(const mod of ['ctrlKey','metaKey','altKey']){
      keys.add(k);
      run({key,[mod]:true,preventDefault:()=>assert.fail('shortcut consumed')});
      assert.ok(!keys.has(k));
    }
    let eaten=false;
    run({key,shiftKey:true,preventDefault:()=>eaten=true});
    assert.ok(eaten&&keys.has(k));
  }
});
