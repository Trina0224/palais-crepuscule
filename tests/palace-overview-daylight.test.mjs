import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderPalaceOverviewDaylight} from '../src/palace-overview-daylight.mjs';

const nativeFog = () => ({isFogExp2:true,density:.006,color:{placeholder:'unchanged'}});
test('overview readability ramps smoothly only beyond the close exterior range',()=>{
 const fog=nativeFog(),scene={fog},camera={},seen=[];
 const renderer={render(s,c){assert.equal(s,scene);assert.equal(c,camera);seen.push(s.fog.density);}};
 for(const d of [null,NaN,12,82,82.0001,98,115,132,148,190,Infinity]){
  renderPalaceOverviewDaylight(renderer,scene,camera,d);
  assert.equal(fog.density,.006);
  assert.equal(scene.fog,fog);
 }
 assert.ok(seen.slice(0,4).every(x=>x===.006));
 assert.ok(Math.abs(seen[4]-.006)<1e-12);
 assert.ok(seen.slice(4,9).every((x,i)=>i===0||x<seen[3+i]));
 assert.ok(Math.abs(seen[8]-.00342)<1e-12);
 assert.equal(seen[8],seen[9]);
 assert.equal(seen[10],.006);
 assert.equal(fog.color.placeholder,'unchanged');
});
test('fog absent or non-exponential is untouched, including on render failure',()=>{
 const normal=nativeFog(),linear={density:.003};
 const camera={};
 for(const fog of [null,linear,normal]){
  const scene={fog};
  assert.throws(()=>renderPalaceOverviewDaylight({render(s,c){
   assert.equal(s,scene);assert.equal(c,camera);
   if(fog===normal)assert.ok(Math.abs(s.fog.density-.00342)<1e-12);
   throw Error('render failed');
  }},scene,camera,190),/render failed/);
  assert.equal(scene.fog,fog);
 }
 assert.equal(normal.density,.006);
 assert.equal(linear.density,.003);
});
test('native Worker embeds the implementation and restricts it to the formal exterior',async()=>{
 const source=await readFile(new URL('../worker.js',import.meta.url),'utf8');
 const module=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const html=await module.default.fetch().text();
 assert.ok(html.includes(renderPalaceOverviewDaylight.toString()));
 assert.ok(html.includes('overviewPose&&!walking5F&&!massMode&&!planningActive()&&scene.fog===exteriorFog'));
 assert.ok(html.includes('renderCurrentFrame()}tick();'));
});
