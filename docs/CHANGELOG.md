# Independent overlay regression (v0.14.21)

- Added dependency-free shared-coordinate solid intersection tests for the two isolated specimens; reproduces both 5F shaft plugs and rejects direct overlay.
- Added thin-obstruction, boundary-contact and embedded Worker parity controls. No production geometry change.
- Validation and execution limitations: see V0.14.21-OVERLAY-REGRESSION.md.

# Changelog
- v0.14.21: add a standalone C-wing elevator core at legacy 4–6F datums, with two aligned voids, flush thresholds and supported landing routes. Geometry trial only; exterior and walking unchanged. Cloudflare version 0cdfa128-6b18-4b4a-980b-c79f4651d7e7. See [validation](V0.14.21-VALIDATION.md).
- v0.14.20: add an isolated 5F C-wing cutaway at the original exterior coordinates, with nine real sample arches and two supported room entrances. The original exterior and walking behavior are unchanged. Cloudflare version 953891fa-cb09-4398-aa79-0fc6269cff95. See [validation](V0.14.20-VALIDATION.md).
- v0.14.19: verify the 5F C-core landing approach to the guest corridor and show the actual legacy C section with plan-only route and room projections. No exterior opening or walk mode. Cloudflare version 87b1cb66-fe23-4b50-94d4-909fb5bec8cd. See [validation](V0.14.19-VALIDATION.md).
- v0.14.18: add 5F-C-02 and a shared corridor with actual partition openings and two verified 1.2 m room approaches. No exterior or walking connection. Cloudflare version 1df491e2-a502-4548-8eac-5b7be95852b2. See [validation](V0.14.18-VALIDATION.md).
- v0.14.17: add a 72 m² Deluxe 5F guest-room pilot, real partition gaps, a supported plan guide and focused plan/3D views. No legacy exterior link or walk mode. Cloudflare version 60856143-2622-41ce-9329-a29713e37551. See [validation](V0.14.17-VALIDATION.md).
- v0.14.16: connect the 4F terrace guide to the upper courtyard stair landing in the alignment overlay. The blue line avoids the original trim without moving exterior geometry. Not a walking mode. Cloudflare version c2c466bf-3423-4a9b-89ea-4540fcb80728. See [validation](V0.14.16-VALIDATION.md).
- v0.14.15: cut a localized upper courtyard balcony stair opening, keep the upper landing and wrap the remaining edge with guards. The head-height trim and unconnected green route remain; walking stays disabled. Cloudflare version f90a850d-a40c-41bc-b713-f7c9f7f0d849. See [validation](V0.14.15-VALIDATION.md).
- v0.14.14: open the low 4F stair throat by joining the terrace rail to the two existing stair handrails; retain upper balcony/guard/trim failures and keep walking disabled. Cloudflare version 6946c196-c901-4856-bc8c-432a1faf969b. See [validation](V0.14.14-VALIDATION.md).
- v0.14.13: relocate one café table-and-chair set on the 4F terrace to eliminate its stair interference; record remaining rail and balcony collisions from the actual scene. Preserve treads, architectural geometry and controls. Cloudflare version 571c3080-b2a1-4a96-9b00-e5c207bebc02. See [validation](V0.14.13-VALIDATION.md).
- v0.14.12: add a 4F exterior terrace bypass to the alignment overlay, verified against actual deck and obstruction geometry; preserve the separate schematic route, exterior and stairs. Cloudflare version 38dabbcf-d119-4f71-a14c-bb679c1af2a9. See [validation](V0.14.12-VALIDATION.md).
- v0.14.11: add an opt-in plan/exterior alignment overlay for B4–11F, preserving existing geometry. Show the verified 4F fountain clearance conflict and mark 11F unbuilt allowances. Cloudflare version 965a5f5c-5434-4fc9-b381-2ae6cd8cbb13. See [validation](V0.14.11-VALIDATION.md).
- v0.14.10: guide 9–11F program zones, with separate 11F pool-perimeter and Sky Bar exterior approaches from the existing C-core route. Preserve slabs, shafts, structure and exterior. Cloudflare version 516c55f3-39d2-4025-ab11-56f0137a4b29. See [validation](V0.14.10-VALIDATION.md).
- v0.14.9: connect 11 plan-guidance branches to existing 4–8F program zones, detouring around the dance and museum voids. No slab or exterior changes. Cloudflare version c3dab502-6e35-4396-b33d-bf5ff60f18df. See [validation](V0.14.9-VALIDATION.md).
- v0.14.8: add B4–B1 pedestrian plan guidance from four lift landings to three existing zones per floor; no new structural geometry, vehicle ramp, or walk mode. Cloudflare version 68490f7b-536e-420b-bf52-e535baec1a9b. See [validation](V0.14.8-VALIDATION.md).
- v0.14.7: plan two distinct lobby approaches on 1F and circulation along both lobby voids on 2–3F. Slab and exterior unchanged. Cloudflare version 05b1e197-7f77-40d0-af2c-a134280124b0. See [validation](V0.14.7-VALIDATION.md).
- v0.14.6: connect the three remaining elevator landings to the circulation spine on 1–11F, including an 11F detour around Sky Bar, without changing footprint or structure. Cloudflare version a6fd5928-ec7f-4144-82af-2ef296a55b9a. See [validation](V0.14.6-VALIDATION.md).
- v0.14.5: guard four lift-facing void edges, verify link-to-lodging circulation on 1–11F, and add plan extents and optional route guide. Cloudflare version f96fab52-58ed-4365-9c96-ed78a0243a97. See [validation](V0.14.5-VALIDATION.md).
- v0.14.4: clear B4–11F shafts of columns and longitudinal beams; reroute two upper cantilever ribs per floor around the link shaft without changing slabs or the exterior. Cloudflare version c5409c7d-8888-4ce6-9b92-f3a58a5751c5. See [validation](V0.14.4-VALIDATION.md).
- v0.14.3: consistent slab area on B4–11F, 5–7F shaft notches, and four shaft openings through both the basement slab and colored zones. Cloudflare version 4d3aa685-963e-4bd0-bd62-1eb4c5f13b07. See [validation](V0.14.3-VALIDATION.md).
- v0.14.2: cap-derived overhangs on 9–11F, open front/central garden sky, transfer ribs, and consistent slab cut area on 8–11F. Cloudflare version fee34030-b9ef-4ce6-a914-30d40d434987. See [validation and handoff](V0.14.2-VALIDATION.md).
- v0.14.1: joined wings 1/3, slab polygon union, additional elevator core between 1/2. 1F plan screenshot verified. Cloudflare version 599e546c-c8ab-4cb7-a56f-7e15fb584ffe.
- v0.14: separate enlarged planning model, B4–11F, columns/cores, floor selector, single-floor 3D, stack and exploded section. Fog fixed. 5762a79b-5076-4543-bd9d-261430a7892d.
- v0.13: ten-storey exterior 48m, 15m terrace; rear windows. Dense facade rejected by owner; not all inner elevations aligned. 06267da7-009e-4b57-8c43-68bfd847a05a.
- v0.12: layered arch details, subtle visual effect. 7540ca70-5d85-4ad6-8b7d-25612c90394f.
- v0.11: portal translated horizontally to connect rear main mass; top/front/oblique screenshots verified. 4d05db56-5c51-4133-a6ae-e864c72818ee.
- v0.10: standalone arch; 72da8f02-ad88-497e-ae3a-52e4bf68fe3a.
Earlier source history remains in Cloudflare, not imported into Git.
