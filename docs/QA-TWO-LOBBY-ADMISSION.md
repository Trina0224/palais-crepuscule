# Independent native ground-floor admission QA

This QA branch adds tests and documentation only. It makes no changes to main, the working Worker, dependencies or host configuration. Run from a checkout containing the local Worker and Three.js 0.170.0. Desktop/mobile browser cases require the optional development tools Playwright and @sparticuz/chromium. The suite prints exact input lengths and SHA-256. Use the same locally pinned Worker bytes as the immutable preview when accepting a release.

    # Synthetic positive cases, plus mutations for ornament over a solid door,
    # jamb intrusion, lintel, support gap, incorrect identities and teleport.
    node scripts/qa-two-lobby-admission.mjs

    # Survey v0.15.17 at its known physical/native wall lines, desktop/mobile.
    node scripts/qa-two-lobby-admission.mjs --baseline-browser

    # Real exterior hotel 1F entrance, direct walk and exact return.
    node scripts/qa-two-lobby-admission.mjs --palace-browser

    # Independent 1F circular retail geometry, plus the guided UI example:
    PALAIS_RETAIL_MODULE=./src/retail-lobby-1f.mjs node scripts/qa-two-lobby-admission.mjs --retail-browser

Set PALAIS_CHECKOUT to the checked-out candidate if the QA script lives in a different tree.
Options --desktop and --mobile apply to the palace path; the other browser tests cover both viewports. Physical iPhone/Safari are not tested. Separately run the existing regression via scripts/qa-palace-reception-1f.mjs --require-walk and the 2F/3F tests in tests/floor-openings.test.mjs.

## What counts

- Physical portal evidence: raycast real meshes across the width and height in both directions, require 0 through-path obstruction hits and supported Y=0 across the full threshold, and check that the original backing still blocks adjacent offsets and floor elevations. A plaque, menu jump, camera overlay, room-floor plan or self-report does not count.
- Continuity: interact through the actual exterior entry button, start physically outside, measure one live avatar object through the threshold, advance named reception/waiting guidance with movement, return through the same threshold, and restore the true pre-entry exterior camera/target/orientation. False controls reject wrong floor, free-flight, cloned portal/route identity, swapped labels/arrival, a scene or actor change, an obstructed wall disguised as an opening, and abrupt positional discontinuity.
- The C test is a distinct standalone physical floor and portal at the round podium Y=0. Its browser tour uses guided camera steps, not live player admission. It must be clearly labeled as independent; it does not replace the existing solid round podium or its opening and does not count as a second entrance on the production map. The QA identities/examples are synthetic controls for the future common map, not an assertion that both lobbies are integrated.
- A regression samples finitely many points; it is not a proof of regulatory compliance, complete global mesh equivalence, uninspected shell locations, or a guarantee for every hardware or browser. No hosted exposure is tested by the local script.

