// Provisional plan-space metres, independent of the legacy exterior.
// X/Z segments define centerlines. Entry and bathroom have real gaps in the partitions.
export const room5F = {
 id: '5F-C-01', floor: '5F', type: 'Deluxe', area:72,
 bounds:[46,54,9,18], bathroom:[46,49.5,14.8,18],
 walls:[
  [[46,9],[54,9]],[[54,9],[54,18]],[[54,18],[46,18]],
  [[46,18],[46,12.6]],[[46,10.6],[46,9]],
  [[46,14.8],[47,14.8]],[[49,14.8],[49.5,14.8]],[[49.5,14.8],[49.5,18]]
 ],
 openings:[
  {id:'entry',threshold:[46,11.6],width:2,joins:['wing-c','guest-room']},
  {id:'bath',threshold:[48,14.8],width:2,joins:['guest-room','bathroom']}
 ],
 route:[[37.5,10],[42,10],[43.6,11.6],[48,11.6],[51,13]],
 bathRoute:[[48,11.6],[48,16.1]],
 furniture:[
  {role:'bed',bounds:[50.65,53.65,15.0,17.55],height:.58,color:0x99745c},
  {role:'vanity',bounds:[46.28,47.05,16.65,17.75],height:.87,color:0xb6a295},
  {role:'bath',bounds:[47.32,49.22,17.12,17.75],height:.58,color:0xe2d1be}
 ],
 wallHeight:2.8, wallThickness:.18, routeWidth:1.2
};

// 5F-C-02 shares the wall at Z=18 with C-01; the downstream room does
// not render a duplicate wall. Both doors open to one corridor, not to each other.
const shiftPoint=([x,z])=>[x,z+10];
const shiftBounds=([a,b,c,d])=>[a,b,c+10,d+10];
export const roomCorridor5F={
 id:'5F-C-corridor',floor:'5F',
 bounds:[42.45,46,10.6,25.5],
 westWall:[[42.45,13],[42.45,25.5]],
 spine:[[43.6,11.6],[43.6,21.6],[43.6,24.7]],
 routeWidth:1.2
};
export const roomSecond5F={
 ...room5F,id:'5F-C-02',type:'Deluxe Corner',area:80,
 bounds:[46,54,18,28], bathroom:shiftBounds(room5F.bathroom),
 walls:[
  [[54,18],[54,28]],[[54,28],[46,28]],
  [[46,28],[46,22.6]],[[46,20.6],[46,18]],
  ...room5F.walls.slice(5).map(w=>w.map(shiftPoint))
 ],
 openings:room5F.openings.map(o=>({...o,threshold:shiftPoint(o.threshold)})),
 route:[[43.6,21.6],[48,21.6],[51,23]],
 bathRoute:room5F.bathRoute.map(shiftPoint),
 furniture:room5F.furniture.map(f=>({...f,bounds:shiftBounds(f.bounds)}))
};

// Starts just outside the open north side of the schematic C core. This
// is not an elevator car, a route through the legacy mass, or walk mode.
export const roomCoreApproach5F=[[55,-16.65],[55,-18],[44,-18],[44,9.5],[43.6,11.6]];
