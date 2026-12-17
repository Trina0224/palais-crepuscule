import {projectNativeTerracePlan} from './native-terrace-plan.mjs';

// Native metres / world XZ; never reads the enlarged structural layout mesh.
export function projectNativeFloorPlan(T,{shells=[],hotel=null,retail=null,stairs=null,receiving=null,jewelry=null,fragrance=null,grandHidden=[],grandSpec=null,sideSpec=null,retailSpec=null},level){
 const supported=level===0||level===6;
 const groups=[hotel,retail,stairs,receiving,jewelry,fragrance];
 const facilities=new Map();
 groups.forEach((g,i)=>g?.traverse(o=>facilities.set(o,i)));
 const rows=[],shell=[],components=[],fixtures=[],guards=[],doors=[],labels=[],built=[],shellBounds=[];
 const fmt=value=>Math.round(value*100)/100;
 const point=(qx,qz)=>[fmt(qx),fmt(qz)];
 const xy=q=>point(q.x,q.z);
 const poly=points=>points.length?'M'+points.map(q=>q.join(',')).join('L')+'Z':'';
 const seg=q=>'M'+q[0].join(',')+'L'+q[1].join(',');
 const worldBox=(o)=>{
  const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
  return g.boundingBox.clone().applyMatrix4(o.matrixWorld);
 };
 const topPattern=[
  /^(physical slab|exterior approach slab|grand (interior floor|vestibule stone|arrival plaza|exterior north path|exterior west path|rear return path))$/i,
  /^Retail (entrance landing and lobby slab|front court slope from native grade)$/i,
  /^(Retail (1F supported lobby tie|lower turning platform|lower stair tread 1))$/i,
  /^2F (native annular receiving slab|upper bridge precise no-overlap seam)$/i
 ];
 const marks=level===0?[
  ['concierge desk','飯店主大廳 · 接待'],
  ['Retail welcome counter','圓樓精品百貨大廳 · 迎賓'],['Retail lower turning platform','百貨樓梯上 2F']
 ]:level===6?[
  ['2F upper bridge precise no-overlap seam','百貨樓梯下 1F']
 ]:[];
 const sourceByName=new Map();
 const seen=new Set(), A=new T.Vector3(), B=new T.Vector3(), C=new T.Vector3();
 function walk(root,fn){
  if(!root)return;
  root.updateWorldMatrix(true,true);
  function visit(o){
   if(o!==root&&!o.visible)return;
   if(o.isMesh&&o.geometry?.attributes?.position?.count)fn(o);
   for(const child of o.children)visit(child);
  }
  visit(root);
 }
 function triangleLoop(o,cb){
  const {position}=o.geometry.attributes,idx=o.geometry.index;
  const total=idx?.count??position.count,range=o.geometry.drawRange;
  const min=Math.max(0,range.start),max=Math.min(total,range.start+range.count);
  const renderRanges=Array.isArray(o.material)
   ?o.geometry.groups.filter(g=>o.material[g.materialIndex]?.visible!==false&&o.material[g.materialIndex]).map(g=>[Math.max(min,g.start),Math.min(max,g.start+g.count)])
   :o.material?.visible===false?[]:[[min,max]];
  for(const [start,end] of renderRanges)for(let i=start;i+2<end;i+=3){
   A.fromBufferAttribute(position,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
   B.fromBufferAttribute(position,idx?idx.getX(i+1):i+1).applyMatrix4(o.matrixWorld);
   C.fromBufferAttribute(position,idx?idx.getX(i+2):i+2).applyMatrix4(o.matrixWorld);
   cb(A,B,C);
  }
 }
 function floor(o,group){
  // The upper flight ends flush with 2F, but belongs to the stair group.
  // Do not fill the lower treads or infer a floor from names alone.
  const landing=level===6&&group===2&&o.name==='Retail upper stair tread 18';
  if(!supported||(!landing&&!topPattern[group]?.test(o.name)))return;
  if(level===0&&group===3||level===6&&group!==3&&!landing)return;
  const isRamp=/slope/i.test(o.name), isTread=/tread 1$/i.test(o.name);
  const lo=level-(isRamp?.115:.00015),hi=level+(isTread?.167:.00015);
  let path='';
  triangleLoop(o,(a,b,c)=>{
   if(Math.min(a.y,b.y,c.y)<lo||Math.max(a.y,b.y,c.y)>hi)return;
   const upward=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
   if(upward<1e-4)return;
   const p=[xy(a),xy(b),xy(c)];path+=poly(p);built.push(...p);
  });
  if(path){
   const outdoor=/^(exterior approach slab|grand (arrival plaza|exterior north path|exterior west path|rear return path)|Retail front court slope from native grade)$/i.test(o.name);
   rows.push({name:o.name,group:group===0?'hotel':'retail',path,...(outdoor?{outdoor}: {}),...(landing?{landing}: {})});
  }
 }
 function cut(o,y,output){
  const b=worldBox(o);
  if(b.min.y>y||b.max.y<y)return;
  triangleLoop(o,(a,b,c)=>{
   const pts=[];
   for(const [f,t] of [[a,b],[b,c],[c,a]]){
    if((f.y<=y&&t.y>y)||(t.y<=y&&f.y>y)){
     const k=(y-f.y)/(t.y-f.y);
     pts.push(point(f.x+(t.x-f.x)*k,f.z+(t.z-f.z)*k));
    }
   }
   if(pts.length===2&&(pts[0][0]!==pts[1][0]||pts[0][1]!==pts[1][1]))output.push(pts);
  });
 }
 for(const root of shells)walk(root,o=>{
  if(seen.has(o)||facilities.has(o))return;
  seen.add(o);cut(o,level+1.18,shell);
  const b=worldBox(o);
  shellBounds.push(point(b.min.x,b.min.z),point(b.max.x,b.max.z));
 });
 groups.forEach((g,i)=>walk(g,o=>{
  if(seen.has(o))return;
  seen.add(o);sourceByName.set(o.name,o);floor(o,i);
  if(i===0&&/retained shell|native backing|^grand retained/i.test(o.name)){
   const b=worldBox(o);
   // Floor-rooted low remnants belong above the floor fill, not in the higher shell cut.
   const low=level===0&&o.name==='grand retained shell'&&Math.abs(b.min.y-level)<.001&&b.max.y>level+1.03&&b.max.y<=level+1.18;
   cut(o,level+(low?1.03:1.18),low?components:shell);
   return;
  }
  if(!supported)return;
  // At the portal cut elevation the 2F glass, bottles and sign supports can
  // be visible while their lower, much larger collision fixtures disappear.
  if(level===6&&(i===4||i===5)){
   if(/^(Jewelry case base |Fragrance display timber console$|Fitting bench timber base$)/.test(o.name)){
    const lines=[];cut(o,level+.20,lines);
    if(lines.length)fixtures.push({name:o.name,path:lines.map(seg).join('')});
   }
   if(!/^(Gallery (?:left front jamb|right front jamb|back wall|side wall )|Atelier (?:front left masonry|front right masonry|west back partition|left wall|right wall))/.test(o.name))return;
  }
  if(level===6&&i===3&&/^(Retained inner guard |Receiving arc outer guard |Closed end of bounded 2F sector |Continuous stair bridge guard |Guard return closes former ring boundary )/.test(o.name)){
   const lines=[];cut(o,level+.50,lines);
   if(lines.length)guards.push({name:o.name,path:lines.map(seg).join('')});
   return;
  }
  cut(o,level+1.03,components);
 }));
 function mark(label,v){labels.push({id:labels.length+1,label,x:fmt(v.x),z:fmt(v.z)});}
 // Read the actual clear width between installed masonry faces in the shop
 // coordinates, then publish the opening back in the same world XZ as the slab.
 function shopDoor(root,leftName,rightName,label){
  const left=sourceByName.get(leftName),right=sourceByName.get(rightName);
  if(!root||!left||!right)return;
  const inv=root.matrixWorld.clone().invert();
  const local=o=>{
   const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
   return g.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
  };
  const a=local(left),b=local(right),near=Math.max(a.min.x,b.min.x),far=Math.min(a.max.x,b.max.x);
  if(!(b.min.z>a.max.z&&far>near))return;
  const x=(near+far)/2,w=b.min.z-a.max.z;
  const p=[a.max.z,b.min.z].map(z=>xy(root.localToWorld(new T.Vector3(x,0,z))));
  doors.push({label,path:seg(p),width:fmt(w)});
  mark(label,root.localToWorld(new T.Vector3(x,0,(a.max.z+b.min.z)/2)));
 }
 if(level===0){
  if(hotel&&grandSpec&&grandHidden.length){
   const [a,b,back,front]=grandSpec.portal,inv=hotel.matrixWorld.clone().invert();
   const facade=grandHidden.flatMap(o=>{
    if(!o.isMesh||!o.geometry?.attributes?.position?.count)return [];
    o.updateWorldMatrix(true,false);
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    const r=o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
    return r.min.x<a&&r.max.x>b&&r.min.y<.005&&r.max.y>grandSpec.portalHead&&r.max.z>back&&r.max.z<front?[r.max.z]:[];
   });
   if(facade.length===1)mark('飯店正門',hotel.localToWorld(new T.Vector3((a+b)/2,0,facade[0])));
  }
  if(hotel&&sideSpec){
   const [x,X,z]=sideSpec.opening;
   mark('飯店側門',hotel.localToWorld(new T.Vector3((x+X)/2,0,z)));
  }
  if(retail&&retailSpec)mark('圓樓精品百貨入口',retail.localToWorld(new T.Vector3(0,0,retailSpec.radius)));
 }
 if(level===6){
  shopDoor(jewelry,'Gallery left front jamb','Gallery right front jamb','西側珠寶藝廊');
  shopDoor(fragrance,'Atelier front left masonry','Atelier front right masonry','西側香氛試香室');
 }
 for(const [name,label] of marks){
  const o=sourceByName.get(name);if(!o)continue;
  const v=worldBox(o).getCenter(new T.Vector3());
  if(!Number.isFinite(v.x)||!Number.isFinite(v.z))continue;
  mark(label,v);
 }
 function bounds(points,pad){
  if(!points.length)return [-24,-24,48,48];
  let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
  for(const [a,b] of points){x=Math.min(x,a);z=Math.min(z,b);X=Math.max(X,a);Z=Math.max(Z,b);}
  return [fmt(x-pad),fmt(z-pad),fmt(Math.max(20,X-x+2*pad)),fmt(Math.max(20,Z-z+2*pad))];
 }
 const chosen=[...shell.flat(),...built,...components.flat()];
 // Stable exterior datum: the whole native wing/podium extent is never zoomed to a single room.
 const overview=level>=0?bounds([...shellBounds,...chosen],3):bounds([],0);
 return {
  overview,detail:built.length?bounds(built,3):overview,
  floors:level===6?[...rows.filter(f=>!f.landing),...rows.filter(f=>f.landing)]:rows,shell:shell.map(seg).join(''),components:components.map(seg).join(''),fixtures,guards,doors,labels,
  nativeFloor:rows.length>0,nativeSection:shell.length>0||components.length>0,
 };
}

export function mountNativeFloorPlan({T,readScene,readTerrace,levels,opener,physicalTop,openLegacy,canOpen,onOpen}){
 const dialog=document.createElement('dialog');
 dialog.id='nativePlan';
 dialog.setAttribute('aria-labelledby','nativePlanTitle');
 dialog.innerHTML=`
 <header><div><h2 id="nativePlanTitle">樓層平面圖 · 依實景</h2><p>從目前 3D 模型取原尺度剖面</p></div><button type="button" id="nativePlanClose" aria-label="關閉平面圖">關閉</button></header>
 <div class="nativePlanToolbar"><label for="nativePlanFloor">樓層／區域</label><select id="nativePlanFloor"></select>
 <button type="button" id="nativePlanFocus">已建區近看</button><button type="button" id="nativePlanTop">3D 外觀俯視</button>
 <button type="button" id="nativePlanLegacy">結構規劃草圖（舊比例）</button></div>
 <div class="nativePlanBody">
 <svg id="nativePlanDrawing" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="原尺度平面剖面"></svg>
 <section class="nativePlanLegend"><p id="nativePlanStatus" role="status"></p><ul id="nativePlanFloorSwatches" class="nativePlanSwatches"><li><i></i> 外殼剖線</li><li><i></i> 已建飯店地面</li><li><i></i> 已建百貨地面</li><li id="nativePlanOutdoorLegend"><i style="background:#b0ac8b"></i> 已建室外接近面</li><li id="nativePlanFitoutLegend"><i style="background:#ddcc99"></i> 店門淨開口／櫃檯家具／防護欄</li></ul><ul id="nativePlanTerraceSwatches" class="nativePlanSwatches" hidden>
 <li><i style="background:#91ad78"></i> 露臺地面</li><li><i style="background:#589eaa"></i> 噴泉基座</li><li><i style="background:#c4ae78"></i> 弧梯踏面</li><li><i style="background:#e1cc8c"></i> 護欄</li><li><i style="background:#738477"></i> 後側量體剖面</li>
 </ul><ol id="nativePlanLabels"></ol><p class="nativePlanNote" id="nativePlanNote">空白不是可通行區。此圖不表示整層已建。</p></section>
 </div>`;
 document.body.append(dialog);
 const get=id=>dialog.querySelector('#'+id);
 const select=get('nativePlanFloor'),drawing=get('nativePlanDrawing'),status=get('nativePlanStatus'),labels=get('nativePlanLabels'),focus=get('nativePlanFocus'),cache=new Map();
 let detail=false;
 for(const [id,y] of levels){
  const option=document.createElement('option');option.value=id;option.textContent=id+' · '+y+' m';select.append(option);
 }
 if(readTerrace){const option=document.createElement('option');option.value='terrace';option.textContent='露天花園 · 3D 室外實景';select.append(option);}
 select.value='1F';
 function svg(tag,attrs,content){
  const o=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))o.setAttribute(k,v);
  if(content!=null)o.textContent=content;
  drawing.append(o);
 }
 function plotMarker(l){
  svg('circle',{cx:l.x,cy:l.z,r:1.09,fill:l.door?'none':'#111b16',stroke:'#f3e8c5','stroke-width':.17});
  svg('text',{x:l.x,y:l.z+(l.door?-1.21:.41),'text-anchor':'middle','font-size':1.24,fill:'#fff4d4','font-weight':700},l.id);
  const row=document.createElement('li');row.textContent=l.label;labels.append(row);
 }
 function scale(rect){
  const [x,z,W,H]=rect,originX=x+2,originZ=z+H-2;
  svg('path',{d:'M'+originX+','+originZ+'h5m-5,-.36v.72m5,-.72v.72',stroke:'#d8dbd1','stroke-width':.19,fill:'none'});
  svg('text',{x:originX+5.7,y:originZ+.36,'font-size':1,fill:'#d8dbd1'},'5 m');
 }
 function terracePlot(){
  let q=cache.get('terrace');
  if(!q){q=projectNativeTerracePlan(T,readTerrace());cache.set('terrace',q);}
  drawing.replaceChildren();labels.replaceChildren();drawing.dataset.floor='terrace';drawing.dataset.hasBuiltFloor=String(q.available);
  focus.hidden=!q.available;focus.textContent=detail?'回到露臺全景':'露臺近看';focus.setAttribute('aria-pressed',String(detail));
  if(!q.available){status.textContent='未取得目前 3D 模型的露臺實體。';drawing.removeAttribute('data-elevation');return;}
  const rect=detail?q.detail:q.overview;
  drawing.setAttribute('viewBox',rect.join(' '));drawing.dataset.elevation=q.elevation.toFixed(6);
  status.textContent='露天花園：現行 3D 露臺頂面實測 Y≈'+q.elevation.toFixed(3)+' m（舊模型原始基準 Y='+q.authoredDatum+'）。不是結構草圖的 4F，也不代表整層已建。';
  svg('path',{d:q.deck,fill:'#91ad78',stroke:'#c6d3a3','stroke-width':.19,'data-terrace-layer':'deck'});
  for(const d of q.rear)svg('path',{d,fill:'#303e34',stroke:'#738477','stroke-width':.16,'data-terrace-layer':'rear'});
  if(q.outline)svg('path',{d:q.outline,stroke:'#738477','stroke-width':.16,fill:'none','data-terrace-layer':'rear-outline'});
  for(const d of q.treads)svg('path',{d,fill:'#c4ae78',stroke:'#6f5c3f','stroke-width':.079,'data-terrace-layer':'stair-tread'});
  svg('path',{d:q.fountain,fill:'#589eaa',stroke:'#d2e5db','stroke-width':.19,'data-terrace-layer':'fountain'});
  for(const d of q.rim)svg('path',{d,fill:'#e1cc8c','data-terrace-layer':'rim-guard'});
  for(const label of q.labels)plotMarker(label);
  scale(rect);
 }
 function render(){
  const exterior=select.value==='terrace';
  get('nativePlanFloorSwatches').hidden=exterior;get('nativePlanTerraceSwatches').hidden=!exterior;
  drawing.setAttribute('aria-label',exterior?'實景室外露臺平面':'原尺度平面剖面');
  get('nativePlanNote').textContent=exterior?'地面只取實際露臺板，不含地形。踏面及護欄只是實體位置，這裡不表示已開放步行。':'空白不是可通行區。此圖不表示整層已建。';
  if(exterior){terracePlot();return;}
  drawing.removeAttribute('data-elevation');
  let p=cache.get(select.value);
  const level=levels.find(x=>x[0]===select.value)?.[1]??0;
  if(!p){p=projectNativeFloorPlan(T,readScene(),level);cache.set(select.value,p);}
  get('nativePlanOutdoorLegend').hidden=!p.floors.some(f=>f.outdoor);
  get('nativePlanFitoutLegend').hidden=!p.doors.length;
  const rect=detail?p.detail:p.overview;
  drawing.setAttribute('viewBox',rect.join(' '));drawing.replaceChildren();
  drawing.dataset.floor=select.value;drawing.dataset.hasBuiltFloor=String(p.nativeFloor);
  focus.hidden=!p.nativeFloor;focus.textContent=detail?'回到全棟':'已建區近看';
  focus.setAttribute('aria-pressed',String(detail));
  labels.replaceChildren();
  if(p.nativeFloor)status.textContent=level===6
   ?'2F：只有已建的西側扇區、樓梯橋和兩間店。'+(p.floors.some(f=>f.landing)?'淺綠窄條是樓梯上端與 2F 齊平的踏面，不是整段樓梯。':'')+'店門虛線是實際淨開口。著色顯示已建樓板，不代表可通行。可走樓梯橋、西側環廊指定路段及兩間店內的指定動線。'
   :'1F：飯店正門與側門通往同一接待大廳；圓樓是另一座百貨大廳。室外接近面另色顯示。細淺線也標示接待通道兩段既有矮牆。';
  else if(p.nativeSection)status.textContent=select.value+'：目前只標出 3D 外殼剖面，沒有把規劃草圖當成樓板或房間。';
  else status.textContent=select.value+'：目前 3D 實景沒有可供繪製的本層幾何；舊比例草圖可另開查看。';
  if(!p.nativeSection&&!p.nativeFloor){svg('text',{x:0,y:0,'text-anchor':'middle','font-size':3.0,fill:'#cbd0c8'},'本層尚無實景平面');return;}
  if(p.shell)svg('path',{d:p.shell,fill:'none',stroke:'#a9b4a8','stroke-width':.26,'stroke-linecap':'round','data-plan-layer':'native-shell'});
  for(const f of p.floors)svg('path',{d:f.path,fill:f.landing?'#a4c9ae':f.outdoor?'#b0ac8b':f.group==='hotel'?'#bd9866':'#639887','data-plan-layer':f.landing?'stair-landing':f.outdoor?'outdoor-approach':f.group,'data-mesh':f.name});
  if(p.components)svg('path',{d:p.components,fill:'none',stroke:'#e5e5ca','stroke-width':.13,'data-plan-layer':'modeled-components'});
  for(const f of p.fixtures)svg('path',{d:f.path,fill:'none',stroke:'#f4d79e','stroke-width':.16,'data-plan-layer':'fixture-footprint','data-mesh':f.name});
  for(const g of p.guards)svg('path',{d:g.path,fill:'none',stroke:'#ddcc99','stroke-width':.12,'data-plan-layer':'fall-protection','data-mesh':g.name});
  for(const d of p.doors)svg('path',{d:d.path,fill:'none',stroke:'#ffedaf','stroke-width':.23,'stroke-dasharray':'.28 .15','data-plan-layer':'clear-doorway','data-clear-width-m':d.width});
  for(const l of p.labels){
   const d=p.doors.find(d=>d.label===l.label);
   if(d)plotMarker({...l,door:true,label:l.label+'（門淨寬 '+d.width.toFixed(2)+' m）'});else plotMarker(l);
  }
  scale(rect);
 }
 select.onchange=()=>{detail=false;render();};
 focus.onclick=()=>{detail=!detail;render();};
 get('nativePlanClose').onclick=()=>dialog.close();
 get('nativePlanTop').onclick=()=>{dialog.close();physicalTop();};
 get('nativePlanLegacy').onclick=()=>{dialog.close();openLegacy();};
 dialog.addEventListener('close',()=>opener.focus());
 dialog.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close();return;}
  if(/^(?:[wasdqe]|Arrow.+)$/i.test(e.key))e.stopPropagation();
 });
 opener.onclick=()=>{if(!canOpen()||dialog.open)return;onOpen();detail=false;render();dialog.showModal();select.focus();};
 return dialog;
}
