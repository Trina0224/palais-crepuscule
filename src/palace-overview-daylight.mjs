// Clearer high-ground air at the long exterior reveal. The basin's procedural
// distance colors are independent of scene fog and remain unchanged.
export function renderPalaceOverviewDaylight(renderer, scene, camera, overviewDistance) {
 const fog = scene.fog;
 if (!fog?.isFogExp2 || !Number.isFinite(overviewDistance) || overviewDistance <= 82) {
  renderer.render(scene, camera);
  return;
 }
 const before = fog.density;
 const x = Math.min(1, (overviewDistance - 82) / 66);
 const blend = x*x*(3-2*x);
 fog.density = before * (1 - .43*blend);
 try {
  renderer.render(scene, camera);
 } finally {
  fog.density = before;
 }
}
