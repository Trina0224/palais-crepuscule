# Plan/exterior alignment | measurement checkpoint

The exterior view and the provisional structural plan are separate Three.js groups. The exterior is the visual design reference; the plan is the reference for room, shaft, circulation, and opening logic. This audit makes no runtime changes.

| Anchor | Measured result |
| --- | --- |
| Wing A corner and angle | Exterior (10, −14), plan (30, −42); both groups use −30° model rotation, preserving the 120° between wings. |
| Podium shell | Exterior radius 15.20; plan radius 45.60. Center (−7.8, −14.181793) in the exterior and exactly 3× in the plan. |
| Wing C shell | Plan X 30–66 and Z −42–60 align with legacy X 10–22 and Z −14–20 after division by 3. |
| Primary vertical datums | Plan 1F–11F slab elevations align with the existing facade levels 0, 6, 10.5, 15, 20, 24.5, 29, 33.5, 38, 43, 48. The facade ends at the 48 roof datum; the plan additionally allows 11F amenity volumes up to 54, not a built roof shell. |
| Open garden | 4F slab starts at 15, corresponding to the legacy podium terrace datum; actual decking has detail offsets that must be checked by rays. The fountain and schematic garden label are separate points: after 1/3 transform, fountain center (−3.8, −10.182), label (−7.8, −4.515). Their 6.94-unit gap is not a collision measurement and the label is not a stair or door. |
| Corridor and cantilever | Shrinking plan X/Z by 3 would also shrink the 1.20 m guide envelope to 0.40 m. It maps the added 445.84 m² to 49.54 coordinate units²; the schematic area must not be relabeled as an exterior-area calculation. |

Use the measured 3:1 relationship first for a read-only overlay of anchors and actual slab polygons. Do not merely scale the visitor, guide or door clearance with the drawing. Match real walkable surfaces and doorway geometry separately, explicitly compare podium and cantilever footprints by floor, and land a small regression-testable transform before attempting shared modules or geometry replacement. Preserve the approved exterior outline, 4F open sky, legacy stair/fountain and all controls; no choice of canonical physical scale is implied by this audit.

The first read-only overlay and the measured basin conflict are implemented in [v0.14.11](V0.14.11-VALIDATION.md). The next checkpoint should test a locally fitted, non-shrunk 4F route against real terrace, steps, rim and facade before joining the two models.

[v0.14.12](V0.14.12-VALIDATION.md) verifies a separate local 4F exterior terrace route. It does not resolve the blocked schematic entrance or the stair transition; no canonical physical unit or integrated navigation is implied.
