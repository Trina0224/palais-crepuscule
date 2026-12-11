import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = pathToFileURL(resolve(process.env.PALAIS_CHECKOUT || '.') + '/');
const req = createRequire(new URL('package.json', base));
const { chromium } = req('playwright');
const cr = req('@sparticuz/chromium');
const args = new Set(process.argv.slice(2));
const requireReception = !args.has('--baseline-only');
const requireWalk = args.has('--require-walk');
const modes = args.has('--desktop') ? [false] : args.has('--mobile') ? [true] : [false, true];
const workerBytes = await readFile(new URL('worker.js', base));
const { default: worker } = await import('data:text/javascript;base64,' + workerBytes.toString('base64'));
const markup = await worker.fetch(new Request('https://palais-test.local/')).text();

function attachIndependentProbe() {
  const meshes = g => {
    const out = [];
    g.updateWorldMatrix(true, true);
    const inverse = g.matrixWorld.clone().invert();
    g.traverse(o => {
      if (!o.isMesh) return;
      for (let p=o;p&&p!==g;p=p.parent) if(!p.visible) return;
      o.geometry.computeBoundingBox();
      const box = o.geometry.boundingBox.clone().applyMatrix4(
        inverse.clone().multiply(o.matrixWorld));
      out.push({o, box, role: o.name || o.userData.palace1F || o.userData.reception1F || ''});
    });
    return out;
  };
  const cast = (g, objects, p, q) => {
    const a = g.localToWorld(new T.Vector3(...p)), b = g.localToWorld(new T.Vector3(...q));
    return new T.Raycaster(a, b.clone().sub(a).normalize(), 0, a.distanceTo(b))
      .intersectObjects(objects, false);
  };
  const safeGrid = (g, assembly, box) => {
    const slab = assembly.filter(x => x.role === 'physical slab').map(x => x.o);
    const solids = assembly.filter(({box:q, role}) => role !== 'physical slab' &&
      q.max.y > .055 && q.min.y < 2.10);
    const [x0,x1,z0,z1] = box;
    const sample = [];
    let pointCount = 0;
    for (let x = x0 + .0001; x <= x1 - .00009; x += Math.max((x1-x0-.0002)/8, .0001))
      for (let z = z0 + .0001; z <= z1 - .00009; z += Math.max((z1-z0-.0002)/8, .0001)) {
        pointCount++;
        const hit = cast(g, slab, [x,.22,z], [x,-.10,z])[0];
        if (!hit || Math.abs(hit.point.y) > 1e-5) sample.push([x,z]);
      }
    return {pointCount, unsupported: sample.slice(0, 5),
      blocked: solids.filter(({box:q}) => Math.min(q.max.x,x1)-Math.max(q.min.x,x0)>1e-5 &&
        Math.min(q.max.z,z1)-Math.max(q.min.z,z0)>1e-5).map(s => s.role || s.o.uuid)};
  };
  const furniture = (all, role) => all.filter(q => q.role === role).map(({box:b}) => ({
    min:b.min.toArray(), max:b.max.toArray()}));
  window.__palaisBState = () => ({
    draw:r.info.render.calls, camera:cam.position.toArray(), target:orbit.target.toArray(),
    quaternion:cam.quaternion.toArray(), offset:!!cam.view?.enabled, orbit:orbit.enabled,
    stage:palaceLobbyTrial?.visible ? palaceLobbyTrial.uuid : null,
    local:palaceLobbyTrial?.visible ? palaceLobbyTrial.worldToLocal(cam.position.clone()).toArray() : null,
    exterior:legacy.every(o=>o.visible), exteriorHidden:legacy.every(o=>!o.visible),
    structure:skeleton.visible, walk5:walking5F?.launch?.id ?? null,
    receptionStep:walking5F?.reception ?? null,
  });
  window.__palaisBGeometry = () => {
    const g = palaceLobbyTrial, m = meshes(g);
    const edge = m.filter(q => q.role === 'closed waiting edge').map(q=>q.o);
    const edgeRays = [];
    for(let i=0;i<=24;i++) for (const y of [.12,.55,1.06]) {
      const x=-29.38+(6.16*i/24);
      edgeRays.push(cast(g,edge,[x,y,-1.25],[x,y,-.70]).length);
    }
    const routes = [[-25.60,-24.40,-11.25,-2.30],[-28.05,-24.40,-3.50,-2.30]];
    const extraClear = [
      [-28.15,-24.4,-10.92,-9.72],
      [-25.6,-24.4,-11.25,-2.30],
      [-28.05,-24.4,-3.50,-2.30],
    ];
    const spec = typeof reception1FSpec === 'object' ? reception1FSpec : null;
    return {datum:g.position.y, scale:g.scale.toArray(), edgeRays,
      routeReports:routes.map(b=>safeGrid(g,m,b)),
      desk:furniture(m,'concierge desk'), bench:furniture(m,'waiting bench'),
      semantic:m.map(q=>q.role).filter(Boolean), spec,
      walkSweeps:extraClear.map(b=>safeGrid(g,m,b)),
      slabCount:m.filter(q=>q.role==='physical slab').length,
      edgeOutside:cast(g,m.filter(q=>q.role==='physical slab').map(q=>q.o),[-26,.22,-.75],[-26,-.10,-.75]).length,
      reports: (Array.isArray(spec?.routes) ? spec.routes.filter(b=>b.length===4 && b.every(Number.isFinite)) : [])
         .map(b=>safeGrid(g,m,b))};
  };
}

const marker = 'const keys=new Set()';
assert.equal(markup.split(marker).length, 2, 'Worker instrumentation anchor moved');
const html = markup.replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/', '/three/')
  .replace(marker, '(' + attachIndependentProbe.toString() + ')();' + marker);
const server = createServer(async (request, response) => {
  try {
    if (request.url === '/') {
      response.setHeader('content-type', 'text/html; charset=utf-8');
      return response.end(html);
    }
    if (request.url?.startsWith('/three/') && /^\/three\/[\w\s/-]+(?:\.[\w-]+)*\.js$/.test(request.url) &&
        !request.url.includes('..')) {
      const out = await readFile(new URL('node_modules' + request.url, base));
      response.setHeader('content-type', 'text/javascript; charset=utf-8');
      return response.end(out);
    }
    response.statusCode = 404;
    response.end();
  } catch (e) {
    response.statusCode = 500;
    response.end(String(e));
  }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const url = 'http://127.0.0.1:' + server.address().port;
const gap = (a,b) => Math.hypot(...a.map((x,i)=>x-b[i]));
function samePose(actual, expected, reason) {
  for (const key of ['camera','target','quaternion'])
    assert(gap(actual[key],expected[key]) < 1e-7, reason + ': ' + key);
  assert.equal(actual.offset, expected.offset, reason + ': crop');
}
function geometryCutaway(g) {
  assert.equal(g.datum, 0, 'not the native 1F datum');
  assert.deepEqual(g.scale, [1,1,1]);
  assert.equal(g.slabCount, 1, 'paint/duplicate slab is not valid support');
  assert(g.edgeRays.every(Boolean), 'waiting-side barrier has a physical gap');
  assert.equal(g.edgeOutside, 0, 'negative control: floor cannot extend past guard');
  for(const {pointCount,unsupported,blocked} of g.routeReports) {
    assert(pointCount >= 64 && unsupported.length === 0, 'original 1F full-width route unsupported: '+JSON.stringify(unsupported));
    assert.deepEqual(blocked, [], 'original clearance is occupied by furniture or other new solids');
  }
}
function geometryReception(g) {
  assert(g.semantic.includes('wayfinding sign'),'no usable wayfinding sign in the active cutaway');
  assert(g.spec, 'reception has no authored specification (baseline cannot pass reception checks)');
  for (const [label, pieces] of [['concierge desk',g.desk],['waiting bench',g.bench]]) {
    assert(pieces.length && pieces.some(({min,max}) => max[1]-min[1]>.08 &&
      max[0]-min[0]>.14 && max[2]-min[2]>.14), label + ' is missing or is merely a flat marking');
    for (const {min,max} of pieces) {
      assert(min[0]>-29.4 && max[0]<-23.2 && min[2]>-12.2 && max[2]<-.8,
        label+' spills past the real slab: '+JSON.stringify({min,max}));
    }
  }
  for (const key of ['reports']) for(const {pointCount,unsupported,blocked} of g[key]) {
    assert(pointCount >= 64 && unsupported.length === 0, 'new 1F route lacks true full-width support');
    assert.deepEqual(blocked, [], 'new continuous 2.10 m headroom is obstructed');
  }
}

let errorsCount = 0;
try {
  for (const mobile of modes) {
    const browser = await chromium.launch({executablePath: process.env.PALAIS_CHROMIUM || await cr.executablePath(), args:cr.args});
    const page = await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:780},
      hasTouch:mobile,isMobile:mobile});
    const cdp = mobile ? await page.context().newCDPSession(page) : null;
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().startsWith(url+'/three/')&&!r.ok())errors.push(r.status()+' '+r.url());});
    const at=id=>page.locator('#'+id);
    const state=()=>page.evaluate(()=>window.__palaisBState());
    const press=id=>mobile?at(id).tap():at(id).click();
    const waitPageChanged=(before)=>page.waitForFunction(b=>{
      const c=window.__palaisBState().camera;return Math.hypot(...c.map((v,i)=>v-b[i]))>1;
    },before.camera);
    const drag=async()=>{
      const x=mobile?195:505, y=mobile?676:596;
      if(mobile){
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        for(let i=1;i<=5;i++) await cdp.send('Input.dispatchTouchEvent',{
          type:'touchMove',touchPoints:[{x:x+i*15,y:y-i*7}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      } else {
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(x+150,y-31,{steps:3});await page.mouse.up();
      }
    };
    try {
      await page.goto(url);
      await page.waitForFunction(()=>window.__palaisBState?.().draw>0,undefined,{timeout:20000});
      await press('structure');await page.selectOption('#floorSelect','1F');
      const plan=await state();
      await press('palaceLobby1F');
      const cut=await state();
      assert(cut.stage && cut.exteriorHidden && !cut.structure && !cut.walk5,
        'entry did not isolate the 1F cutaway');
      const geo=await page.evaluate(()=>window.__palaisBGeometry());
      geometryCutaway(geo);

      await press('structure');
      assert(!await at('floorControls').isVisible());
      assert.equal((await state()).stage,cut.stage);
      await press('structure');
      const reopened=await state();
      assert.equal(reopened.stage,cut.stage);
      samePose(reopened,cut,'collapse/reopen changed the cutaway pose');
      await drag();
      await waitPageChanged(reopened);
      await press('palaceLobby1F');
      assert(!(await state()).stage&&(await state()).structure);
      samePose(await state(),plan,'fast orbit/return did not restore plan immediately');
      await page.waitForTimeout(220);
      samePose(await state(),plan,'residual orbit damping reached the planning view');

      for(const floor of ['2F','3F']){
        await page.selectOption('#floorSelect',floor);
        assert(!await at('palaceLobby1F').isVisible(),'1F control leaked into '+floor);
      }
      await page.selectOption('#floorSelect','5F');
      for(const [menu,ids] of [['sharedGuest5F',['walkShared5F']],['bath5F',['walkLobbyC01','walkBathC01']],
          ['bathC02',['walkLobbyC02','walkC02']],['joined5F',['walk5F']]]){
        await press(menu);
        for(const id of ids){
          await press(id);assert.equal((await state()).walk5,id);await press('exitWalk5F');
          assert.equal((await state()).walk5,null);
        }
      }
      await press('outside');
      assert((await state()).exterior && !(await state()).stage);
      assert.deepEqual(errors,[]);
      console.log((mobile?'touch 390x844':'desktop')+': baseline passed, 6 old walk starts, 1F anchor/support/guard/panel/return, exterior');

      if (requireReception) {
        geometryReception(geo);
        await press('structure');await page.selectOption('#floorSelect','1F');
        if (!(await state()).stage) await press('palaceLobby1F');
        const hasWalk=await at('walkReception1F').isVisible();
        if(requireWalk)assert(hasWalk,'walk was required but no 1F walk entry is available');
        if(hasWalk){
          for(const sweep of geo.walkSweeps){
            assert(sweep.pointCount>=64 && !sweep.unsupported.length,'body-width walk sweep has a hole');
            assert.deepEqual(sweep.blocked,[],'body-width walk sweep hits a solid below head clearance');
          }
          await testWalk({page,mobile,cdp,at,state,press});
        } else console.log('No 1F walk offered: static feature only');
        console.log((mobile?'touch 390x844':'desktop')+': feature passed, physical desk/bench and any specified route volumes');
      } else assert(!requireWalk,'--baseline-only and --require-walk cannot be combined');
    } catch(e) {
      errorsCount++;
      console.error((mobile?'mobile':'desktop')+': '+e.stack);
      if(errors.length) console.error('Browser errors: '+errors.join('; '));
    } finally {await browser.close();}
  }
} finally {
  await new Promise(ok=>server.close(ok));
}
if (errorsCount) process.exitCode=1;

async function testWalk({page,mobile,cdp,at,state,press}) {
  const before=await state();
  await press('walkReception1F');
  const start=await state();
  assert(start.stage===before.stage,'walk replaced the 1F scene');
  assert.equal(start.orbit,false,'1F walk failed to lock orbit');
  assert.equal(start.walk5,'walkReception1F','another mode hijacked the 1F walk');
  assert.equal(start.receptionStep,1,'arrival prompt missing');
  assert(start.local && Math.abs(start.local[0]+25)<.02 && Math.abs(start.local[2]+10.32)<.03,
    'unexpected 1F walk spawn '+JSON.stringify(start.local));
  assert(await at('walkControls5F').isVisible(),'existing walk controls not available for reception');
  const hold=async(key,id,until)=>{
    async function sendTouch(type) {
      const box=await at(id).boundingBox();
      assert(box, 'mobile control missing: '+id);
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{
        x:box.x+box.width/2,y:box.y+box.height/2}]});
    }
    if (mobile) await sendTouch('touchStart'); else await page.keyboard.down(key);
    try {await until();}
    finally {
      if(mobile)await sendTouch('touchEnd');else await page.keyboard.up(key);
    }
    const s=await state();
    assert.equal(s.stage,before.stage,'walk changed scenes');
    assert(s.local && s.local[1]>1 && s.local[1]<2,'camera left the usable 1F walking datum');
    return s.local;
  };
  const move=(key,id,axis,threshold,increasing)=>hold(key,id,()=>page.waitForFunction(({axis,threshold,increasing})=>{
    const v=window.__palaisBState().local?.[axis];
    return Number.isFinite(v) && (increasing ? v>=threshold : v<=threshold);
  },{axis,threshold,increasing},{timeout:20000}));
  const desk=await move('d','walkRight',0,-27.80,false);
  assert(Math.abs(desk[2]+10.32)<.08,'visitor drifted out of the desk aisle');
  assert.equal((await state()).receptionStep,2,'desk approach did not advance wayfinding');
  await move('a','walkLeft',0,-25.10,true);
  const waitingLongitudinal=await move('w','walkForward',2,-2.66,true);
  assert(Math.abs(waitingLongitudinal[0]+25)<.32,'visitor missed the route through the portal');
  const atFence=await hold('w','walkForward',()=>page.waitForTimeout(820));
  assert(atFence[2]<-2.55,'visitor crossed the certified waiting route boundary');
  const waiting=await move('d','walkRight',0,-27.72,false);
  assert(waiting[0]<=-27.72 && waiting[2]>-2.83,'visitor missed the waiting turn');
  assert.equal((await state()).receptionStep,3,'waiting approach did not advance wayfinding');
  await move('a','walkLeft',0,-25.10,true);
  const back=await move('s','walkBack',2,-10.20,false);
  assert(gap([back[0],back[2]],[start.local[0],start.local[2]])<.30,'did not return to arrival band');
  assert.equal((await state()).receptionStep,4,'arrival return did not complete wayfinding');
  if(mobile)await press('exitWalk5F');else await page.keyboard.press('Escape');
  const after=await state();
  assert(after.stage===before.stage && after.orbit,'walk exit did not restore orbit-only view');
  samePose(after,before,'walk exit did not restore cutaway pose');
  console.log((mobile?'touch 390x844':'desktop')+': received a guest at desk, held at stop, reached waiting turn and returned physically before exit');
}

