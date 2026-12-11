# Independent 1F reception acceptance

This is a separate test runner for the Worker actually served from the candidate checkout. It does not change the Worker, project dependencies, deployed site, or Cloudflare credentials. Playwright and `@sparticuz/chromium` are optional local tools; install them with `npm install --no-save playwright @sparticuz/chromium` after `npm ci`. Run Node from the repository root.

```sh
# Historical v0.15.16, or verify the unchanged capabilities during development
node scripts/qa-palace-reception-1f.mjs --baseline-only

# Exact v0.15.17 reception candidate; require the walk to be available
node scripts/qa-palace-reception-1f.mjs --require-walk

# Separately verify real slab holes at both original 2F/3F atria
node --test --test-name-pattern='2/3F preserve both separate voids|both grand lobby approaches stay' tests/floor-openings.test.mjs
```

Optional `--desktop`, `--mobile`, and `PALAIS_CHROMIUM=/path/to/chromium`. To test another local tree without moving this script, set `PALAIS_CHECKOUT=/path/to/checkout` (with that tree's dependencies). With no test switches the runner requires in-scene furniture and wayfinding, and exercises walking whenever offered. A blank or baseline Worker cannot pass reception acceptance.

- Browser probes only observe the render state and measure actual Three.js geometry. They do not move visitors or toggle modes. Real mouse, keyboard and CDP touch interact with the same buttons the guest sees. Native unit measurements use the actual rotated group transformed back to its local frame.
- Fixed controls: one actual native zero-datum slab, full 1.20 m passage rectangles, 2.10 m envelope, a ray outside the closed boundary with no support, continuous physical guard, and all six old 5F entries. The geometry check samples 81 rays per known travel rectangle, tests its continuous axis-aligned clearance, and casts 75 rays through the baseline guard.
- Candidate-specific: physical-volume desk and bench, a visible wayfinding sign, and supported, unobstructed reception/portal/waiting envelopes. When enabled, actual walk controls advance guidance at reception, pass the doorway, stop within the certified route, reach the waiting turn, and physically return to arrival without switching scenes. Escape / the mobile exit button must return the previous cutaway pose. Fast orbit then immediate return must restore the planning camera, target, orientation and crop, and remain restored when tested again.
- This validates desktop Chromium and emulated 390 × 844 Chromium touch. It does not test physical iPhone, Safari, the deployed network response, regulatory compliance, an exterior entrance, the elevator, or the real shaft.

