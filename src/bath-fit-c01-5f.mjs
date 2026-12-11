// Internal only: fits nonstructural fixtures in the original sealed wet room.
export const bathFitC01={
 vanity:[13.77,14.24,6.60,7.48], wc:[15.63,16.15,6.81,7.27],
 shower:[14.54,15.59,8.15,9.23],
 aisles:[[14.25,15.45,5.45,7.48],[14.55,15.55,6.00,9.22]]
};

export function buildBathFitC01(T,s,stage,fit){
 const y=s.base;
 if(stage.userData.room!=='5F-C-01'||y!==20)throw Error('Unexpected C-01 fixture host');
 const group=new T.Group();group.name='C-01 shower, vanity and WC';stage.add(group);
 const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.64,...extra});
 const oak=material(0x785349), marble=material(0xebd9c2), porcelain=material(0xfff2de);
 const dark=material(0x526e6d), metal=material(0xb68b61,{metalness:.71,roughness:.32});
 const panel=material(0xabc9c8,{transparent:true,opacity:.43,depthWrite:false});
 const tray=material(0x718f91);
 const add=(role,shape,material,x,Y,z)=>{
  const o=new T.Mesh(shape,material);o.name=role;o.userData.bathFitC01=role;o.position.set(x,Y,z);group.add(o);return o;
 };
 const box=(r,[a,b,c,d],l,h,m)=>add(r,new T.BoxGeometry(b-a,h-l,d-c),m,(a+b)/2,y+(h+l)/2,(c+d)/2);
 const oval=(r,x,z,rx,rz,l,h,m)=>{
  const a=add(r,new T.CylinderGeometry(1,1,h-l,32),m,x,y+(l+h)/2,z);a.scale.set(rx,1,rz);
 };
 const [vx,V,z,Z]=fit.vanity, vc=(z+Z)/2;
 box('vanity base',[vx,V-.02,z+.02,Z-.02],.025,.84,oak);
 box('vanity counter',fit.vanity,.84,.915,marble);
 oval('basin',vx+.24,vc,.16,.26,.916,.926,dark);
 box('vanity tap',[vx+.034,vx+.083,vc-.02,vc+.02],.916,1.04,metal);
 box('vanity tap',[vx+.063,vx+.15,vc-.02,vc+.02],1.012,1.04,metal);
 const [x,X,c,d]=fit.wc, cc=(c+d)/2;
 oval('WC pedestal',x+.28,cc,.13,.15,.025,.31,porcelain);
 oval('WC bowl',x+.19,cc,.19,.20,.30,.435,porcelain);
 oval('WC seat',x+.19,cc,.15,.16,.435,.446,dark);
 box('WC cistern',[X-.16,X,c,d],.24,.84,porcelain);
 const [sx,S,n,b]=fit.shower;
 box('shower finish',fit.shower,.024,.029,tray);
 box('shower left glass',[sx-.03,sx,n,b],.029,2.08,panel);
 box('shower right glass',[S,S+.028,n,b],.029,2.08,panel);
 box('shower back glass',[sx-.03,S+.028,b,b+.026],.029,2.08,panel);
 box('shower riser',[S-.026,S-.005,b-.060,b-.015],.92,2.14,metal);
 box('shower head',[S-.29,S-.005,b-.075,b-.015],2.120,2.160,metal);
 return group;
}
