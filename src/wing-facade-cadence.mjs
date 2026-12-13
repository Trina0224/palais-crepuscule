// Local finish-only study. Never edits geometry, alpha, visibility or walk state.
export function applyWingFacadeCadence(T,{hotelRearFacade,eastFacade}){
 const prev=new Map(),counts={rear:0,longWing:0,accentGroups:0,quietGroups:0};
 const make=(color,roughness=.84,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const finish={
  rear:{
   clear:make(0x4d5956,.53,.12),closed:make(0x9b554a,.90),stone:make(0xc7ad8c),
   shadow:make(0x9b554a),frame:make(0x6b6051,.79,.10),field:make(0x9b554a),
   datum:make(0x9a564b),pier:make(0xb4977d)
  },
  longWing:{
   clear:make(0x535f63,.48,.1),closed:make(0x9b5750,.9),stone:make(0xc4b09a),
   shadow:make(0x9c5750),frame:make(0x656561,.77,.08),field:make(0x9c5750),
   datum:make(0x9b574f),pier:make(0xb29a88)
  }
 };
 const set=(o,m,side)=>{
  if(!prev.has(o)){prev.set(o,o.material);counts[side]++;}
  o.material=m;
 };
 const groupSpec=(side,bay,total)=>{
  if(side==='rear'){
   // The ten-bay rear reads as two plausible vertical paired fields and
   // visually quieter ends/centre. These are finish changes, not room labels.
   const strong=[Math.round(total*.23),Math.round(total*.62)];
   return {active:strong.some(i=>bay===i||bay===i+1),
    pier:bay===Math.round(total*.5)||strong.includes(bay)||strong.some(i=>bay===i+2)};
  }
  return {active:bay%3!==2,pier:bay%3===0||bay===total-1};
 };
 for(const [root,side] of [[hotelRearFacade,'rear'],[eastFacade,'longWing']]){
  if(!root?.isGroup)continue;
  root.traverse(o=>{
   const a=o.userData.facadeBay,b=o.userData.facadeTrim,p=finish[side];
   if(a?.role==='outer'&&a.tier>=2&&a.tier<=6&&!o.userData.hotelRearWindow){
    const span=groupSpec(side,a.bay,a.total);
    counts[span.active?'accentGroups':'quietGroups']++;
    for(const child of o.children){
     if(!child.isMesh)continue;
     const geo=child.geometry,part=geo.parameters;
     if(geo.type==='ShapeGeometry')set(child,span.active?p.clear:p.closed,side);
     else if(geo.type==='TorusGeometry'||(geo.type==='BoxGeometry'&&(part?.width===.18||part?.width===2.15)))
      set(child,span.active?p.stone:p.shadow,side);
     else if(geo.type==='BoxGeometry')set(child,span.active?p.frame:p.field,side);
    }
   }
   if(!o.isMesh)return;
   if(!b){
    // The horizontal plinth and belt are separate stacked pieces. Quiet
    // the matched intermediate plinth, never the tagged actual side-door one.
    const g=o.geometry.parameters;
    if(o.parent===root&&o.geometry.type==='BoxGeometry'&&g.height===.18&&g.depth===.52&&g.width>8&&
      [10.62,15.12,20.12,24.62,29.12].some(y=>Math.abs(o.position.y-y)<1e-7)&&!o.userData.hotelRearPlinth)
     set(o,p.datum,side);
    return;
   }
   if(b.tier<2||b.tier>6)return;
   if(b.role==='pier'){
    const span=groupSpec(side,b.bay,b.total);
    set(o,span.pier?p.pier:p.field,side);
   }else if(b.role==='belt'){
    // Make the full existing intermediate trim quieter so vertical paired
    // fields stay legible at distance. Leave the 9–11F crown and Y0 entries.
    set(o,p.datum,side);
   }
  });
 }
 return {counts,restore(){for(const [o,m] of prev)o.material=m;}};
}

