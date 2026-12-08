// Native C-wing one-level geometry. This is not the legacy outdoor scene.
import {buildElevatorCore} from "./elevator-core.mjs";
import {buildExteriorSection5F} from "./exterior-section-5f.mjs";
export const vestibuleEntry5F=-6.55;
export function buildConnected5F(T,s,c,facade,levels,block,helpers){
 const a=s.landing,F=c.footprint,h=s.partition/2;
 if(c.routeWidth!==s.routeWidth||c.floorThickness!==.24||
    F.west<=s.west||F.east>=s.east||F.north<=s.north||F.south>=s.south||
    vestibuleEntry5F-h<=c.hallTurn+c.routeWidth/2||vestibuleEntry5F+h>=a.z1-h||
    a.door-s.doorWidth/2<=a.x0||a.door+s.doorWidth/2>=a.x1)
  throw Error('5F connector no longer clears shell or lift cross-route');
 const g=new T.Group();g.name='5F connected C-wing trial';g.visible=false;
 const core=buildElevatorCore(T,c,s,levels,block,helpers,true);
 const rooms=buildExteriorSection5F(T,s,facade,block,helpers,{footprint:F,entry:vestibuleEntry5F});
 core.name='5F connected lift geometry';rooms.name='5F connected guest geometry';
 core.visible=true;rooms.visible=true;
 g.add(core,rooms);
 g.userData={datum:s.base,routeWidth:s.routeWidth,vestibuleEntry:vestibuleEntry5F,walkable:false,realExteriorLink:false,operable:false};
 return g;
}
