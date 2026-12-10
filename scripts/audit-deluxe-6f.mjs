// Run against exact Worker render sources. Only DOM canvas labels are stubbed;
// actual indexed BufferGeometry, transform, roof and slab meshes are Three.js.
import * as T from 'three';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {studyDeluxe} from '../src/deluxe-footprint-6f.mjs';

export async function loadDeluxeInputs(){
 const bytes=await readFile(new URL('../worker.js',import.meta.url));
 const worker=(await import('data:text/javascript;base64,'+bytes.toString('base64'))).default;
 const h=await worker.fetch().text(),scene=new T.Scene();
 const ctx={roundRect(){},fill(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},clearRect(){},measureText(){return {width:100}}};
 const doc={createElement:()=>({getContext:()=>ctx})};
 const part=(a,b)=>{const i=h.indexOf(a),j=h.indexOf(b,i);if(i<0||j<i)throw Error('Worker source anchors changed');return h.slice(i,j);};
 return new Function('T','scene','document',
   part('const mat=','function view(p,t)')+part('/* v0.14 schematic','const planToExterior=')+
  `const helpers={box,mat,mesh};
    const native=buildElevatorCore(T,elevatorCore,section5F,levels,legacyWingCBlock,helpers);
    const lower=buildConnected5F(T,section5F,elevatorCore,eastFacade,levels,legacyWingCBlock,helpers);
    const receiving=buildReceiving6F(T,elevatorCore,section5F,bathStudy5F,native,lower);
    const guest=buildGuestEntry6F(T,elevatorCore,receiving);buildGuestFit6F(T,guest);
    return {native,lower,receiving,guest,legacy,legacyTrim:trim,coreSpec:elevatorCore,block:legacyWingCBlock,section:section5F,bath:bathStudy5F};`)(T,scene,doc);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify(studyDeluxe(T,await loadDeluxeInputs()),null,2));
