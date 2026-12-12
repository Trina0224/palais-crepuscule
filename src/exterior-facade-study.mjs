// Exterior-only study. No mesh, structure, openings, walks, plan or camera control edits.
export function applyExteriorFacadeStudy(T,{mainMass,podium,podiumDetail,trim,red,cream,gold,glass,dark,city,grandRoot,sideRoot}){
 const color=(hex,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color:hex,roughness,metalness});
 const noisy=(hex,volume)=>{
  const material=color(hex);
  // The restrained mineral variation is in world metres, not stretched box UV.
  // It is non-directional and does not move geometry or inject reflection probes.
  material.customProgramCacheKey=()=> 'palais-exterior-mineral-'+volume;
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 palaisFacadeWorld;\n'+shader.vertexShader.replace(
    '#include <project_vertex>','#include <project_vertex>\npalaisFacadeWorld=(modelMatrix * vec4(transformed,1.0)).xyz;');
   shader.fragmentShader='varying vec3 palaisFacadeWorld;\n'+shader.fragmentShader.replace(
    '#include <color_fragment>',`#include <color_fragment>
     vec3 p=palaisFacadeWorld;
     float mineral=sin(dot(p,vec3(.48,.76,.47))) * sin(dot(p,vec3(-.31,.58,1.1)));
     float fineGrain=sin(dot(p,vec3(6.6,5.2,-3.8))) * sin(dot(p,vec3(-5.2,9.3,3.6)));
     diffuseColor.rgb*=1.0 + .045*mineral + .009*fineGrain;`);
  };
  return material;
 };
 const clay=noisy(0x9c554b,'clay'),sand=noisy(0xd7b799,'sand'),warmSand=color(0xc2a78f),quietSand=color(0xb99d87);
 const windowCool=color(0x586963,.41,.11),windowSoft=color(0x72706a,.49,.06),
  windowWarm=new T.MeshStandardMaterial({color:0x927757,roughness:.49,metalness:.08,emissive:0x3b2418,emissiveIntensity:.28});
 const quietClay=color(0xa26758),quietShadow=color(0x9e6153),windowBronze=color(0x5d5146,.73,.2);
 const antique=color(0x8d795e,.69,.25),brownStone=color(0x9a725e);
 const changed=new Set(),counts={strongWindows:0,quietWindows:0,neutralWindows:0,foregroundRemoved:0};
 const swap=(o,m)=>{if(o.material===m)return;o.material=m;changed.add(o);};
 const recolor=(o,from,to)=>{
  if(!o.isMesh)return;
  if(o.material===from)swap(o,to);
  else if(Array.isArray(o.material)&&o.material.some(m=>m===from))swap(o,o.material.map(m=>m===from?to:m));
 };
 // Exterior terracotta is the main mass; limestone reads as lower plinth and
 // cornice, not a white wire grid covering every story.
 mainMass.traverse(o=>{recolor(o,red,clay);recolor(o,gold,antique);});
 podium.traverse(o=>recolor(o,cream,sand));
 for(const root of [grandRoot,sideRoot].filter(Boolean))root.traverse(o=>recolor(o,red,clay));

 const wp=new T.Vector3();
 for(const root of [mainMass,podiumDetail,trim]){
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
   if(o.userData.archFacadeWindow){
    o.getWorldPosition(wp);
    const {tier,bay,total,role}=o.userData.facadeBay??{},ground=wp.y<7;
    let read;
    if(role==='outer'){
     const anchor=Math.round((total-1)/2);
     // Mark the plinth and crown first. The shaft reads as broad paired
     // vertical fields, with opaque-toned side piers between the pairs.
     if(tier<2||tier>=8)read=tier>=8&&bay%3===0?'secondary':'primary';
     else if(bay===0||bay===total-1||Math.abs(bay-anchor)%4===2)read='quiet';
     else if(Math.abs(bay-anchor)%4===0||Math.abs(bay-anchor)%4===1)read='secondary';
     else read='quiet';
    }else if(root===podiumDetail){
     const a=Math.atan2(wp.z-podium.position.z,wp.x-(podium.position.x-4));
     read=ground?'primary':Math.round(a*8/Math.PI)%3===0?'secondary':'quiet';
    }else{
     const i=Math.round((wp.x+wp.z*.41)*.34);
     read=ground||wp.y>38?'primary':i%3===0?'quiet':'secondary';
    }
    counts[read==='quiet'?'quietWindows':read==='primary'?'strongWindows':'neutralWindows']++;
    o.traverse(m=>{
     if(!m.isMesh)return;
     if(m.material===glass)swap(m,read==='quiet'?quietClay:read==='primary'?windowWarm:windowCool);
     else if(m.material===cream)swap(m,read==='quiet'?quietShadow:read==='primary'?sand:warmSand);
     else if(m.material===dark)swap(m,read==='quiet'?quietShadow:read==='primary'?windowBronze:windowSoft);
    });
   }
   if(o.userData.facadeTrim){
    const {tier,bay,total,role}=o.userData.facadeTrim;
    if(role==='pier')swap(o,tier<2||tier>=8||bay===0||bay===total-1||bay%4===0?sand:quietShadow);
    if(role==='belt')swap(o,tier===2||tier===7||tier>=9?sand:brownStone);
    if(role==='podiumBand')swap(o,antique);
   }
  });
 }
 // Only ornamental legacy skyline blocks in front of the formal reveal.
 // Retain distant and flanking city, untouched site terrain and every route.
 for(const block of city){
  const {x,z}=block.position;
  if(z<70&&Math.abs(x+.35*(z-40))<60){block.visible=false;block.userData.foregroundFaçadeHidden=true;counts.foregroundRemoved++;}
 }
 return {changed,counts};
}

