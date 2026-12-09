# Native 6F Deluxe area audit — no fit on current supported floor

**Scope:** v0.15.7 main `bd89f85f4cf4d1e4c1a74695b62951f03dc9852a`. The active Worker and app are unchanged. This rules out a ≥65 m² guest net room on currently modeled native support in the C-wing pocket south of the protected elevator core. It does not establish that another footprint, a future supported floor extension or the building as a whole cannot accommodate such a room.

## Reproduce

Install normal project dev dependencies, then run:

```sh
node scripts/audit-deluxe-6f.mjs
node scripts/sync-room-data.mjs --check && npm test
```

The audit uses the exact Worker construction functions to instantiate actual Three.js meshes. At Y=24.50 m, it extracts transformed upward coplanar triangles of explicitly registered core/receiving slabs, clips them to the native C-wing interior and unions their plan areas. It separately scans legacy geometry for coincident upward faces; neither the solid shell volume, 5F at Y=20, furniture/paint, nor the 3× schematic is treated as 6F floor. The 66.095 m² of modeled floor north of the Z=0.40 core seam is existing elevator/core space, not guest room area. Protected service sweeps, actual edge guards, and the sealed chase are removed once, even where exclusions overlap.

## Findings

- All registered support in the southern C pocket: **60.060 m² gross**, already below 65 m²; after preserved service route/edge guards/chase, **46.228 m² maximum**, before guest-only circulation or room partitions. The original solid C shell spans Y=0–48 and contributes **0.000 m²** of slab faces at Y=24.50. The modeled chase still has **0.980 m²** of actual solid floor.
- Use the existing 5F C-01 / C-02 clear bounds, inset half of their 0.18 m native partition, as candidate survey templates at Y=24.50, not construction. C-01 proposes 68.972 m² net but has just 28.312 m² of current same-level support (25.234 m² after protected exclusions); its straight 1.20 m sweep crosses preserved solids and is not fully supported (5.040 of 6.900 m²). C-02 proposes 76.401 m² net, with just 0.032 m² of same-level edge overlap, effectively zero after exclusions; the tested continuation is unsupported. Neither is a verified path or call to change any solid.
- Three regression tests cover baseline no-fit, actual route blockers, synthetic positive support, world transforms, coincident triangles, wrong datum, unregistered/paint-only meshes, overlapping exclusions and the missing-slab negative control. All 81 tests passed. No new preview or traffic deployment; the Worker blob is unchanged (`0da6326612bd9eb9f1fcfd132929f76bd74e6438`).

## Next bounded probe, not a release

Audit one **C-01 east floor infill** wholly inside the existing exterior envelope, X≈16.95–21.56, Z=0.49–9.31. This would be a new 40.660 m² 6F patch, not an existing slab. Its projection is fully underlain by a modeled 5F slab at Y=20, which is **not** evidence of bearing or of 6F support. Even perfect infill gives only a **65.894 m²** protected-area upper bound before a new private path/partitions; connectivity could reduce it under target. The existing bay guard leaves only 0.30 m at its north end, not a 1.20 m bypass. Compare one independent return from the east side of the 6F core (north of the guard), and verify continuous support, headroom, non-overlapping program and credible bearing onto actual lower geometry before considering a release. Stop on no fit; don't move the guard, wall, chase or public/5F paths in the comparison.
