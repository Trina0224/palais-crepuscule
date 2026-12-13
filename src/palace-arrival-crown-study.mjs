// Material-only arrival and crown hierarchy on the installed hotel and upper shell.
export function applyPalaceArrivalCrownStudy(T,{mainMass,trim,podium,grandRoot}){
 if(!mainMass||!trim||!grandRoot) return {counts:{crown:0,portal:0,paving:0,podiumSeam:0},restore(){}};
 const old=new Map(),counts={crown:0,portal:0,paving:0,podiumSeam:0};
 const change=(o,m)=>{
  if(!old.has(o))old.set(o,o.material);
  o.material=m;
 };
 const stone=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness});
 const pier=stone(0xbaaa93),crown=stone(0xcab99e),inner=stone(0x9d8b75),
  shadowStone=stone(0x968577),bronze=new T.MeshStandardMaterial({color:0x59594f,roughness:.76,metalness:.22});
 const face=(o,{front,other,top})=>{
  const m=Array.isArray(o.material)?o.material.slice():Array(6).fill(o.material);
  if(other)for(const i of [0,1,5])m[i]=other;
  if(front)m[4]=front;
  if(top)m[2]=top;
  change(o,m);counts.portal++;
 };
 for(const o of grandRoot.children){
  if(!o.isMesh||o.geometry.type!=='BoxGeometry')continue;
  if(o.name==='grand limestone left pier'||o.name==='grand limestone right pier')face(o,{front:pier,other:inner,top:crown});
  if(o.name==='grand limestone crown')face(o,{front:crown,other:pier,top:crown});
  if(o.name==='grand deep timber lintel')face(o,{front:bronze});
  if(o.name==='light-stone vestibule back west'||o.name==='light-stone vestibule back east'||o.name==='light-stone vestibule back header')
   face(o,{front:shadowStone});
 }
 const upperMaterials=new Map();
 const upper=(m)=>{
  const oldKey=m.customProgramCacheKey?.();
  if(!oldKey||oldKey!=='palais-exterior-mineral-clay')return m;
  if(upperMaterials.has(m))return upperMaterials.get(m);
  const v=m.clone();
  v.customProgramCacheKey=()=>oldKey+'-palette-crown';
  v.onBeforeCompile=(shader,r)=>{
   m.onBeforeCompile(shader,r);
   shader.vertexShader='varying vec3 palaisCrownWorld;varying float palaisCrownN;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\npalaisCrownWorld=(modelMatrix*vec4(transformed,1.0)).xyz;palaisCrownN=normalize(mat3(modelMatrix)*normal).y;');
   shader.fragmentShader='varying vec3 palaisCrownWorld;varying float palaisCrownN;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float v26=palaisCrownWorld.y;
    float shoulder26=smoothstep(32.3,35.8,v26)*(1.-smoothstep(38.3,39.7,v26));
    float upper26=smoothstep(39.0,41.7,v26);
    float cornice26=smoothstep(46.35,47.35,v26);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.73,.75),shoulder26);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.115,1.08,1.047),upper26);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.16,1.124,1.085),cornice26);
    float soffit26=smoothstep(.10,.68,-palaisCrownN)*smoothstep(28.,33.2,v26)*(1.-smoothstep(38.2,39.5,v26));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.57,.60,.64),soffit26);`);
  };
  upperMaterials.set(m,v);return v;
 };
 // Only real exterior masonry on the already installed shell, never foyer walls,
 // fitted retail, railings, territory or native route geometry.
 mainMass.updateWorldMatrix(true,true);
 mainMass.traverse(o=>{
  if(!o.isMesh||!o.geometry?.boundingBox)return;
  const g=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
  if(g.max.y<32.3)return;
  if(Array.isArray(o.material)){
   const a=o.material.map(upper);
   if(a.some((m,i)=>m!==o.material[i])){change(o,a);counts.crown++;}
  }else{const m=upper(o.material);if(m!==o.material){change(o,m);counts.crown++;}}
 });
 const capTrim=stone(0xe0c39e),shadowTrim=stone(0x89694d);
 const p=new T.Vector3();
 trim.traverse(o=>{
  if(!o.isMesh)return;
  if(o.geometry.type==='BoxGeometry'&&o.geometry.parameters.height===.38&&o.geometry.parameters.depth===.9){
   o.getWorldPosition(p);
   if(p.y>=48.18&&p.y<=48.22){change(o,capTrim);counts.crown++;}
   return;
  }
  if(o.userData.facadeTrim?.role!=='belt')return;
  const n=o.userData.facadeTrim.tier;
  if(n!==7&&n!==8&&n!==9)return;
  change(o,n===8?shadowTrim:capTrim);counts.crown++;
 });
 // Shade existing curved shoulder surfaces near the wings, without painting
 // a faux joint line or touching the physical doorway / the retail-facing arc.
 const shoulder=new Map();
 podium?.traverse(o=>{
  if(!o.isMesh||o.name!=='Retained 112-segment circular shell')return;
  const source=o.material;
  if(Array.isArray(source))return;
  if(!shoulder.has(source)){
   const stone=source.clone();
   stone.customProgramCacheKey=()=>source.customProgramCacheKey()+'-native-side-shade';
   stone.onBeforeCompile=(shader,r)=>{
    source.onBeforeCompile(shader,r);
    shader.vertexShader='varying vec3 palaceSeam;\n'+shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\npalaceSeam=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader='varying vec3 palaceSeam;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 qSeam26=palaceSeam.xz-vec2(-7.8,-14.1817931);
     float wingSides26=smoothstep(5.2,14.0,abs(qSeam26.x));
     float awayFromRetail26=1.-smoothstep(6.8,11.5,qSeam26.y);
     float openSky26=mix(.64,1.,smoothstep(0.,9.,palaceSeam.y));
     diffuseColor.rgb *= mix(vec3(1.),vec3(.72,.755,.77),wingSides26*awayFromRetail26*openSky26);`);
   };
   shoulder.set(source,stone);
  }
  change(o,shoulder.get(source));counts.podiumSeam++;
 });
 const paving=new T.MeshStandardMaterial({color:0xb6a890,roughness:.92});
 paving.customProgramCacheKey=()=> 'palais-hotel-approach-stone-joints';
 paving.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 palacePave;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\npalacePave=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader='varying vec3 palacePave;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q26=palacePave-vec3(10.,0.,-14.);
   float x26=.8660254*q26.x+.5*q26.z;
   float z26=-.5*q26.x+.8660254*q26.z;
   float bay26=floor(z26/1.22);
   float joint26=min(abs(fract(z26/1.22)-.5)/.021,abs(fract((x26+mod(bay26,2.)*.73)/1.46)-.5)/.018);
   float variation26=sin(floor((x26+mod(bay26,2.)*.73)/1.46)*13.42+bay26*7.714);
   diffuseColor.rgb*=1.0-.116*(1.0-smoothstep(.1,1.0,joint26))+.024*variation26;`);
 };
 const plaza=grandRoot.getObjectByName('grand arrival plaza'),vest=grandRoot.getObjectByName('grand vestibule stone');
 // Only exposed top faces, preserving visual and physical stair/route and doors.
 for(const o of [plaza,vest]){
  if(!o?.isMesh||o.geometry.type!=='BoxGeometry')continue;
  const a=Array.isArray(o.material)?o.material.slice():Array(6).fill(o.material);
  a[2]=paving;change(o,a);counts.paving++;
 }
 return {counts,restore(){for(const [o,m] of old)o.material=m;}};
}
