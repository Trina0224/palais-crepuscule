import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.slice(source.indexOf('Response(')+9,source.lastIndexOf(',{headers:')));
const choose=html.match(/function shadeNativeCourtyardLayers\(T\) \{[\s\S]+?\n\}(?=\nconst nativeCourtyardLayerResult)/)?.[0];
assert.ok(choose);
function arrange(){
 const stone=new T.MeshStandardMaterial({color:0xba765d,roughness:.78});
 stone.onBeforeCompile=s=>{s.uniforms.parentHook={value:3};};
 stone.customProgramCacheKey=()=> 'stone';
 const make=(name,type,parameters={})=>({name,isMesh:true,geometry:{type,parameters},material:stone,position:{y:21.25}});
 const rim=make('rim','CylinderGeometry',{radiusTop:15.5,height:.55}), sector=make('Retained 112-segment circular shell','ExtrudeGeometry'), sector2=make(sector.name,'ExtrudeGeometry'),
 header=make('Retail solid door header','ExtrudeGeometry'), portalPart=make('portal','ExtrudeGeometry',{options:{depth:2.8}}),
 cap=make('cap','ExtrudeGeometry',{options:{depth:.5}}), wall=make('inward','BoxGeometry',{width:12,height:39,depth:34}),
 cut=make('cut','BoxGeometry',{width:.2,height:18.5,depth:1}), unrelated=make('unrelated','BoxGeometry',{width:4,height:18.5,depth:1}),
 tread=make('stair','BoxGeometry',{width:3.5,height:.36}), guard=make('guard','BoxGeometry',{width:.22,height:.15});
 const podium={children:[rim],traverse:f=>[rim,sector,sector2,header].forEach(f)}, portal={children:[portalPart],rotation:{y:.31}}, wing1={children:[cap,cut,unrelated]}, mainMass={children:[wall]};
 const run=new Function('T','podium','portal','wing1','mainMass','nativeGardenStair','legacyWingCBlock',choose+';return shadeNativeCourtyardLayers(T)');
 return {stone,rim,sector,sector2,header,portalPart,cap,wall,cut,unrelated,tread,guard,apply:()=>run(T,podium,portal,wing1,mainMass,[tread,guard],wall)};
}
test('courtyard finish is bounded to the existing wall, radial sectors, opening and stair',()=>{
 const m=arrange();const touched=['rim','sector','sector2','portalPart','cap','wall','cut','tread'];
 const geometries=touched.map(k=>m[k].geometry);
 assert.deepEqual(m.apply(),{rim:true,shell:2,opening:true,caps:1,treads:1,rearArc:1});
 for(const [i,k] of touched.entries()){assert.notEqual(m[k].material,m.stone,k);assert.equal(m[k].geometry,geometries[i],k);assert.equal(m[k].material.color.getHex(),m.stone.color.getHex(),k);}
 for(const k of ['header','unrelated','guard'])assert.equal(m[k].material,m.stone,k);
 assert.equal(m.sector.material,m.sector2.material);
 assert.notEqual(m.sector.material.customProgramCacheKey(),m.cut.material.customProgramCacheKey());
});
test('shader keeps the original material hook and separates upward walking faces and exterior back',()=>{
 const m=arrange();m.apply();
 const effect=o=>{const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>'};o.material.onBeforeCompile(s,null);assert.equal(s.uniforms.parentHook.value,3);return s.fragmentShader;};
 assert.match(effect(m.tread),/mix\(vec3\([^)]*\),vec3\(1\.\),up\)/);
 assert.match(effect(m.wall),/abs\(courtLayerWorld\.x-10\.\)/);
 assert.match(effect(m.cut),/dot\(normalXZ,-rel\/max\(rad,\.001\)\)/);
 assert.match(effect(m.sector),/smoothstep\(\.72,\.975/);
});
