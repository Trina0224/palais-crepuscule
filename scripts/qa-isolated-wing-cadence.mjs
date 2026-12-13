import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [baseline,candidate]=process.argv.slice(2);
const sha=s=>createHash('sha256').update(s).digest('hex');
async function load(path){
 const bytes=await readFile(path);
 const mod=await import('data:text/javascript;base64,'+bytes.toString('base64'));
 return {html:await mod.default.fetch().text(),workerSha:sha(bytes),bytes:bytes.length};
}
const [a,b]=await Promise.all([load(baseline),load(candidate)]);
const start='function applyWingFacadeCadence(';
const stop='/* END GENERATED ROOM DATA */';
const join='const wingFacadeCadence=applyWingFacadeCadence(T,{hotelRearFacade,eastFacade});\n';
const i=b.html.indexOf(start),j=b.html.indexOf(stop,i);
assert(i>0&&j>i&&b.html.indexOf(start,i+1)<0,'one scoped facade module');
assert(b.html.split(join).length===2,'one scoped invocation');
assert(b.html.includes(' · 3D v0.15.27 · '),'new version label');
const clean=(b.html.slice(0,i)+b.html.slice(j)).replace(join,'').replace(' · 3D v0.15.27 · ',' · 3D v0.15.26 · ');
assert.equal(clean,a.html,'Unrelated HTML/scene/controls changed');
console.log(JSON.stringify({baseline:a.workerSha,candidate:b.workerSha,servedHtml:sha(b.html),bytes:b.bytes,outsideScopeExact:true},null,2));
