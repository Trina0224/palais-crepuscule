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
