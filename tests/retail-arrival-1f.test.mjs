import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {buildRetailArrival1F, retailArrival1FSpec as s} from '../src/retail-arrival-1f.mjs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.match(/new Response\(("(?:[^"\\]|\\[\s\S])*")/)[1]);
const text=html.slice(html.indexOf('const mat=(color,'),html.indexOf('function view(p,t)'));
const context=new Proxy({}, {get:()=>()=>{},set:()=>true});
const document={createElement(){return {getContext:()=>context};}};
const scene=new T.Scene();
const {podium,podiumDetail}=new Function('T','scene','document',text+'\nreturn {podium,podiumDetail};')(T,scene,document);
scene.updateMatrixWorld(true);
const stage=buildRetailArrival1F(T,scene,podium,podiumDetail,s,document);
test('exact Worker uses the same retail source and independent side/retail controls',()=>{
 assert.ok(html.includes(buildRetailArrival1F.toString()));
 assert.ok(html.includes('const retailArrival1FSpec='+JSON.stringify(s)));
 assert.match(html,/id="walkHotelArrival1F"[^>]+>1F 飯店側門步行/);
 assert.match(html,/id="walkRetailArrival1F"[^>]+>1F 圓樓百貨入口步行/);
});
test('actual replacement shell is open at the center and solid at flanks and head',()=>{
 assert.equal(stage.supports,871);assert.equal(stage.clearance,390);assert.ok(stage.cuts.length>0);
 const center=stage.root.position;
 const hit=(x,y)=>new T.Raycaster(new T.Vector3(center.x+x,y,center.z+19),new T.Vector3(0,0,-1),0,6).intersectObject(stage.skin,true).length;
 assert.equal(hit(0,1.67),0);
 assert.ok(hit(-3.80,1.67));assert.ok(hit(3.80,1.67));assert.ok(hit(0,3.40));
});
test('walk from native site grade, through threshold, to protected desk stop and back without resetting world',()=>{
 const w=stage.world,begin=w.spawn;
 assert.ok(Math.abs(w.eyeAt(begin)-1.57)<1e-8);
 let p=w.step(begin,0,-8);assert.ok(w.local(p).z<14.5);assert.ok(Math.abs(w.eyeAt(p)-1.67)<1e-8);
 p=w.step(p,0,-20);assert.ok(w.local(p).z>=s.stop+s.bodyRadius);assert.ok(w.local(p).z<8.55);
 p=w.step(p,3,0);assert.ok(Math.abs(w.local(p).x)<=.90-s.bodyRadius);
 p=w.step(p,0,50);assert.ok(w.local(p).z>s.grade);assert.ok(w.local(p).z<=21.55);
 assert.ok(Math.abs(w.eyeAt(p)-1.57)<1e-8);
});

