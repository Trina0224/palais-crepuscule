# 1F Palace arrival → link elevator waiting: native no-go

Baseline main `004fe27a350f7c28ff114d9c27657c58334a97e8`, production v0.15.15. No runtime, label, release, main, or Cloudflare changes. This audit concerns the *current* Building 1 route projection, not physical feasibility for the whole design. Building 2 remains the separate circular luxury-retail lobby; the 2F/3F separate void geometry and all existing 5F walks are untouched.

The authored 1F-A path joins the main spine at index 3. Reverse that Palace entrance branch, then follow spine waypoints 3 → 2 → 1 → 0 to the drawing's connection to the link elevator between Buildings 1 and 2. This is 38.60 schematic metres. An explicit X/Z ÷3 diagnostic with Y unchanged puts it along a 12.867-unit polyline between native-world (X, Z) (-6.317, -35.738) and (-12.969, -29.051); its straight lower bound is 9.432 units. Neither end constitutes a native building door. Original plan strip 1.20 m → 0.40 native units, already narrower than the existing .52 m square avatar. The projected waiting marker is just 0.217 units from the *projected* shaft rim; that is not a verified 1F guard or safe standoff.

| Diagnostic | Result |
| --- | --- |
| Authored Y=0 slab triangles **in horizontal 3× planning mesh** | 5,057 / 5,057 cross-band rays hit. Route is valid for the planning model only. |
| Native Y=0 floor support, requested 1.20-unit sweep of same projected centerline | 0 / 1,716 rays hit structural geometry at datum. There is background terrain at Y=-0.10 under 1,716 / 1,716, not a native lobby slab. |
| Legacy geometry over the requested route | All 1,716 plan samples are inside the same authored native solid at each of Y=.05, 1.08 and 2.10. This is also continuous: all vertices of the projected centerline are at least .95 units inside the *closed* rotated wing box after allowing for the .60 half-width; convexity covers the segments and elbows. The solid is filled from Y=0 to Y=15. |
| Actual native elevator trial | 4F, 5F and 6F only. No registered 1F landing, jamb, connection or protected wait is supplied by that builder. |

No walk toggle is justified. Do not count the planning net slab, guides, terrain, mass bottom or a decorative façade opening as a native interior. Adding only a slab, shortening to the direct 9.432-unit path, or using a thinner collision body all fail: the projected band lies within a continuous solid. The current collision finding is not an instruction to cut the existing exterior or connect the two lobbies.

## Bounded alternative

First design a **separate, non-walking 1F Building 1 native interior cutaway trial**. Use the original rotation and exterior anchor, but do not overlay the middle of the closed volume or alter the exterior mesh. The two planning-derived positions in wing-local coordinates are (-25.00, -10.67) and (-27.42, -1.55); use them as a starting envelope only, relocate the native waiting point once a real closed/guarded native threshold has been designed. Model and prove a dedicated **Y=0** physical slab, at least **1.20 m clear** and **2.10 m clear headroom**, with a **1.20 × 1.20 m** supported turn/exit and a proposed ≥1.20 m wait setback from the eventual real protected shaft edge. These are prototype acceptance targets, not claimed dimensions of the existing model or building-code standards. Add no street/exterior opening, no real shaft penetration, and no operable or cross-floor lift. In particular preserve the independent retail lobby and upper atrium apertures; do not silently rescale or relocate an exterior wing.

## Reproduce

Run `node scripts/audit-native-1f.mjs` (Three.js 0.170.0 from the existing dependencies) and `node scripts/sync-room-data.mjs --check && npm test`. The audit executes exact geometry sections embedded in `worker.js`, omitting only browser UI construction and stubbing the decorative canvas texture calls. It classifies actual mesh surfaces by datum, uses the actual local solid for point-in-volume diagnosis, and includes a real synthetic slab positive control, a point outside that control and a point safely outside the tested solid as negatives. The Worker remains byte-identical to v0.15.15: **152334 bytes**, SHA-256 `bebc0bc085ed9bf46ab4ce39d72543eeec4b12aa6d3103dab42fb064562fc2df`, Git blob `07cbf9b3a5ee0950c460e3d7a4c1ac2a2a14be45`. No desktop/mobile walk is claimed; none was added.
