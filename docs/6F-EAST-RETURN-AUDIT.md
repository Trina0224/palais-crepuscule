# 6F C-01 east infill / east-core return audit — no fit

**Scope:** actual v0.15.7 renderer from main `bd89f85f4cf4d1e4c1a74695b62951f03dc9852a`; this study extends `24ae2ed8a92fc21648a730877268c250dbe15fb3`. No authored geometry, Worker, production traffic or main changes.

Run `node scripts/audit-east-return-6f.mjs`, then `node scripts/sync-room-data.mjs --check && npm test`. Replays actual Three.js mesh construction from the shipped Worker, extracts world-coordinate Y=24.50 top faces, and tests rectilinear 1.20 m route sweeps against their full projected union and existing solid bounds (2.15 m standing envelope, no collision on the tested sweeps). The only counterfactual top face is the candidate infill X≈16.95–21.56, Z=0.49–9.31. Its 5F underlay is at a different elevation, not evidence of 6F support or a bearing design.

## Why the return is rejected

- The sweep goes east from X=12.15 at Z=−0.80, passes north of the rail and turns south at X=17.60. Even granting all the proposed infill, the first 1.20 m swept rectangle has **4.920 / 7.260 m²** of support, the second **0.852 / 3.120 m²**. The two rectangles overlap at the turn: their deficits must not be added. Neither guard nor wall is moved, and there is no actual 6F connector. Both shaft footprints remain open and the sealed chase retains **0.980 m²** of solid floor.
- The apparent **65.894 m²** is a sum before access and partitions, not a connected room. Under the tested access, reserving the interior 0.852 m² arrival strip gives **65.042 m²** before walls. Counting one 0.18 m sample north partition together with that strip by union leaves **64.428 m²**. This last number is specific to the tested layout, not a proof against every conceivable partition.
- The preserved east guard also divides west and east usable areas. Inside the candidate net rectangle the north end gap is only **0.210 m** (0.300 m if measured from the older Z=0.40 core-to-bay seam), with **0.000 m** at the south. The east infill alone is only **40.660 m²**. A hypothetical additional bridge or new private route outside the bounded patch has not been authorized or verified.

## Same-level scan and bounded pivot

The only registered native tops at 24.50 m are the existing elevator-core floor (**66.095 m²**, protected circulation) and receiving trial (**60.060 m²**). The full legacy scene has six coincident top rectangles classified from actual trim descendants and their source dimensions (0.32 m tall × 0.72 m deep facade bands); their union **95.854 m²** is ornamental, not floor. No other unclassified coplanar top survives this scan. The 3× schematic and 5F surfaces are not counted as native 6F support.

A genuinely different next step is a **5F-C-02 private bath/threshold study** at Y=20: its existing modeled room has **76.401 m²** of supported clear-plan footprint, a **1.60 m** modeled door, and tested 1.20 m route sections from the 5F vestibule to inside are fully covered and have no modeled solid intersections. That is an area-and-path finding, not certification of accessibility, construction, or support capacity. Stop extending speculative 6F geometry; scope only a reversible private 5F-C-02 bath/access study preserving 5F public walking, the sealed chase, walls/exterior and elevator behavior.

Three new tests cover baseline east-return no-fit, shaft and chase retention, union/deductions, ornamental strip exclusion, alternative slab and path, and a deliberately inserted physical obstruction. No new live browser acceptance is asserted; the shipped Worker is byte-identical.
