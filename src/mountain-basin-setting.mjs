// Native visual context only. Ship after route installation; no collision or light changes.
export function buildMountainBasinSetting(T,grade,legacyCity){
 if(grade?.geometry?.parameters?.width!==240)throw Error('Native site-grade datum missing');
 const root=new T.Group();root.name='Exterior mountain estate and distant basin only';
 root.userData.environmentOnly=true;
 const cx=-8,cz=-9,RX=59,RZ=62;
 // The supported upper landing's clear gap is towards W / west by north.
 const bearing=85*Math.PI/180,ca=Math.cos(bearing),sa=Math.sin(bearing);
 const world=(x,z)=>[cx+ca*(x-cx)+sa*(z-cz),cz-sa*(x-cx)+ca*(z-cz)];
 const oriented=(x,z)=>[cx+ca*(x-cx)-sa*(z-cz),cz+sa*(x-cx)+ca*(z-cz)];
 const smooth=(lo,hi,x)=>{const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
 const height=(x,z)=>{
  const d=Math.hypot((x-cx)/RX,(z-cz)/RZ),u=Math.max(0,d-1);
  const [bx,bz]=oriented(x,z);
  const back=smooth(-38,115,-bz),foot=smooth(0,1.20,u),fold=Math.sin(x*.076+z*.053)*.55+Math.sin(x*.111-z*.022)*.45;
  const mountain=-.112-foot*(31-11*back)+fold*foot*6*(1-smooth(1.05,1.85,u));
  const basin=-18+.9*Math.sin(bx*.036)+1.2*Math.cos(bz*.057)+.4*Math.sin((bx+bz)*.059);
  return T.MathUtils.lerp(mountain,basin,smooth(108,155,-bz));
 };
 const c=(h)=>new T.Color(h);
 const soil=c(0x888f70),forest=c(0x536953),meadow=c(0x7b906b),ridge=c(0x859383),mist=c(0xb5c5c6);
 const positions=[],colors=[],indices=[];
 const N=168,M=44;
 for(let j=0;j<=M;j++){
  const r=.992+(5.65-.992)*j/M;
  for(let i=0;i<=N;i++){
   const a=2*Math.PI*i/N,x=cx+RX*r*Math.cos(a),z=cz+RZ*r*Math.sin(a),y=height(x,z);
   positions.push(x,y,z);
   const grain=.5+.17*Math.sin(x*.055+z*.074)+.17*Math.cos(z*.11-x*.075)+.095*Math.sin(x*.29-z*.23);
   const near=meadow.clone().lerp(forest,Math.max(0,Math.min(1,grain+Math.sin(x*.13+z*.20)*.09)));
   near.lerp(soil,(1-smooth(1.005,1.29,r))*.80);
   near.lerp(ridge,smooth(1.80,3.70,r)*.52);
   near.lerp(mist,smooth(2.25,5.45,r)*.83);
   const slope=(height(x-1.7,z-1.7)-height(x+1.7,z+1.7))*.031;
   near.multiplyScalar(1+T.MathUtils.clamp(slope,-.13,.13));
   colors.push(near.r,near.g,near.b);
   if(i<N&&j<M){const k=j*(N+1)+i;indices.push(k,k+1,k+N+2,k,k+N+2,k+N+1);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 const terrain=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false,toneMapped:false}));
 terrain.name='Continuous physically modelled mountain shoulders and valley plain';root.add(terrain);
 // Keep the exact old grade for native pedestrian ray tests. Only fragments
 // beyond the estate rim are clipped to reveal the sloped backdrop beneath.
 const estateGrade=new T.MeshBasicMaterial({color:0xffffff,fog:false,toneMapped:false});
 const packed=color=>`vec3(${color.r.toFixed(6)},${color.g.toFixed(6)},${color.b.toFixed(6)})`;
 estateGrade.customProgramCacheKey=()=> 'palais-estate-grade-visual-sector';
 estateGrade.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 estateP;\n'+shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\nestateP=(modelMatrix * vec4(transformed,1.0)).xyz;');
  shader.fragmentShader='varying vec3 estateP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 estateD=(estateP.xz-vec2(-8.0,-9.0))/vec2(59.0,62.0);
   float radial=length(estateD);
   if(radial>1.0) discard;
   float knot=.5+.17*sin(estateP.x*.055+estateP.z*.074)+.17*cos(estateP.z*.11-estateP.x*.075)+.095*sin(estateP.x*.29-estateP.z*.23);
   float leaf=clamp(knot+sin(estateP.x*.13+estateP.z*.20)*.09,0.,1.);
   vec3 verge=mix(mix(${packed(meadow)},${packed(forest)},leaf),${packed(soil)},.80);
   float moss=.50+.18*cos(estateP.x*.105-estateP.z*.095)+.14*sin(estateP.z*.19+estateP.x*.17);
   vec3 lawn=mix(${packed(c(0x879079))},${packed(c(0x768967))},moss);
   diffuseColor.rgb=mix(lawn,verge,smoothstep(.70,.96,radial));`);
 };
 const dome=new T.Mesh(new T.SphereGeometry(315,32,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,
  vertexShader:`varying vec3 skyRay;void main(){skyRay=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w*.9999;}`,
  fragmentShader:`varying vec3 skyRay;void main(){vec3 d=normalize(skyRay);float h=smoothstep(-.08,.79,d.y);vec3 v=mix(vec3(.802,.844,.829),vec3(.467,.648,.753),h);
   v+=.026*pow(max(0.,dot(d,normalize(vec3(.44,.47,.69)))),12.);
   gl_FragColor=vec4(v,1.);
   #include <colorspace_fragment>
  }`
 }));
 dome.name='Procedural daylight sky gradient; no photos or light sources';dome.frustumCulled=false;dome.renderOrder=-50;root.add(dome);
 // Opposite-rim ridges, set behind three visibly lower city districts.
 function hills(label,z0,span,col,amplitude,phase){
  const p=[],co=[],ix=[],count=112,profile=new T.Color(col);
  for(let i=0;i<=count;i++){
   const x=-235+i*455/count,v=x/56+phase,z=z0+Math.sin(x*.020+phase)*9;
   const h=(.45+.20*Math.sin(v)+.18*Math.sin(1.6*v+.3)+.10*Math.sin(3.8*v)+.05*Math.cos(8.1*v))*amplitude;
   const base=height(...world(x,z))-.25;
   for(const [zz,yy,shade] of [[z+span*.53,base,.96],[z,base+h,1.055],[z-span*.43,base-.7,.91]]){
    const color=profile.clone().multiplyScalar(shade);
    const [X,Z]=world(x,zz);p.push(X,yy,Z);co.push(color.r,color.g,color.b);
   }
   if(i<count){const k=3*i;ix.push(k,k+1,k+3,k+1,k+4,k+3,k+1,k+2,k+4,k+2,k+5,k+4);}
  }
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(p,3));gg.setAttribute('color',new T.Float32BufferAttribute(co,3));gg.setIndex(ix);
  const o=new T.Mesh(gg,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false,toneMapped:false}));
  o.name=label;root.add(o);return o;
 }
 hills('Atmospheric distant watershed ridge',-312,38,0xa1b6bd,37,1.5);
 hills('Layered opposing basin rim',-282,34,0x839f9e,29,3.5);
 let seed=20261212;
 const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 const rows=[],palette=[0x939d99,0xa6aaa3,0xc0bdb1,0xacb3ae,0xb1aea1,0x96a7a7];
 let minY=Infinity,maxY=-Infinity,nearest=Infinity;
 // Blocks are arranged in low, broken neighbourhoods with daylight streets.
 // The river edge, gaps and skyline are all real 3D lines and buildings.
 for(let iz=0;iz<17;iz++)for(let ix=0;ix<35;ix++){
  const x=-136+ix*7.1+(rand()-.5)*2.5+iz*1.45,z=-157-iz*5.72+(rand()-.5)*1.9;
  const density=smooth(28,0,Math.abs(x+5))*.30;
  const riverZ=-170+9*Math.sin((x+25)*.026);
  if(Math.hypot((x+8)/125,(z+173)/83)>1.26||
   Math.abs(z-riverZ)<4.8||ix%7===0||iz===5||iz===12||rand()>.83+density)continue;
  let h=.9+rand()*rand()*5.4+(density>.20?rand()*2.8:0);
  if(iz>=9&&Math.abs(x+3)<20&&ix%3===1)h+=7.5;
  const [X,Z]=world(x,z),y=height(X,Z),w=2.1+rand()*2.4,d=1.75+rand()*2.0;
  const col=c(palette[Math.floor(rand()*palette.length)]).lerp(mist,smooth(130,270,-z)*.50);
  rows.push({x:X,z:Z,y,w,d,h,col});
  minY=Math.min(minY,y);maxY=Math.max(maxY,y+h);
  nearest=Math.min(nearest,Math.hypot(X-cx,Z-cz));
 }
 const city=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color:0xffffff,fog:false,emissive:0x909695,emissiveIntensity:.48,toneMapped:false}),rows.length);
 city.name='Low distant city blocks below native estate grade';
 const t=new T.Object3D();
 rows.forEach(({x,z,y,w,d,h,col},i)=>{
  t.position.set(x,y+h/2-.23,z);t.rotation.set(0,bearing+(i%3-1)*.046,0);t.scale.set(w,h,d);t.updateMatrix();
  city.setMatrixAt(i,t.matrix);city.setColorAt(i,col);
 });
 city.computeBoundingSphere();root.add(city);
 const riverP=[],riverI=[];
 for(let j=0;j<=86;j++){
  const x=-188+j*298/86,z=-170+9*Math.sin((x+25)*.026),width=2.4+.65*Math.sin(x*.029);
  for(const zz of [z-width,z+width]){const [X,Z]=world(x,zz);riverP.push(X,height(X,Z)+.36,Z);}
  if(j<86){const k=2*j;riverI.push(k,k+2,k+1,k+1,k+2,k+3);}
 }
 const riverG=new T.BufferGeometry();riverG.setAttribute('position',new T.Float32BufferAttribute(riverP,3));riverG.setIndex(riverI);
 const river=new T.Mesh(riverG,new T.MeshBasicMaterial({color:0x91aeb0,side:T.DoubleSide,fog:false,toneMapped:false}));
 river.name='Narrow reflecting basin watercourse';root.add(river);
 return {root,terrain,city,river,height,metrics:{groundCenter:[cx,cz],radii:[RX,RZ],skylineBlocks:rows.length,minY,maxY,nearest,terrainVertices:positions.length/3},install(scene){
  grade.material=estateGrade;
  for(const b of legacyCity){b.userData.foregroundFaçadeHidden=true;b.visible=false;}
  if(scene.fog)scene.fog.color.setHex(0xc3d1cd);
  scene.add(root);
 }};
}

