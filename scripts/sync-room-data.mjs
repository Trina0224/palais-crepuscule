// Keep one deployable Worker module while editing room data in its own source module.
import {readFile,writeFile} from 'node:fs/promises';
import {room5F,roomSecond5F,roomCorridor5F,roomCoreApproach5F} from '../src/guest-room-5f.mjs';
import {section5F,buildExteriorSection5F} from '../src/exterior-section-5f.mjs';
import {elevatorCore,buildElevatorCore} from '../src/elevator-core.mjs';
import {vestibuleEntry5F,buildConnected5F} from '../src/connected-5f.mjs';
import {buildSharedGuest5F,makeSharedGuest5F} from '../src/shared-guest-5f.mjs';
import {lobby1FSpec,buildPalaceLobby1F,auditPalaceLobby1F} from '../src/palace-lobby-1f.mjs';
import {reception1FSpec,addPalaceReception1F,makePalaceReceptionWalk1F} from '../src/palace-reception-1f.mjs';
import {hotelArrival1FSpec,buildHotelArrival1F} from '../src/hotel-arrival-1f.mjs';
import {grandArrivalSpec,grandRouteE,grandRouteContains,buildHotelGrandSpecimen} from '../src/hotel-grand-arrival-1f.mjs';
import {retailArrival1FSpec,buildRetailArrival1F} from '../src/retail-arrival-1f.mjs';
import {retailStairSpec,buildRetailStair1F2F} from '../src/retail-stair-1f-2f.mjs';
import {buildRetailReceiving2F} from '../src/retail-ring-receiving-2f.mjs';
import {buildWestRetailGallery2F,prepareWestRetailWalk2F} from '../src/retail-gallery-west-2f.mjs';
import {buildWestFragranceAtelier2F,prepareWestFragranceWalk2F} from '../src/retail-fragrance-west-2f.mjs';
import {bathFitC01,buildBathFitC01} from '../src/bath-fit-c01-5f.mjs';
import {makeLobbyC01} from '../src/lobby-c01-5f.mjs';
import {makeWalkC02} from '../src/walk-c02-5f.mjs';
import {walk5FConfig,makeWalk5F} from '../src/walk-5f.mjs';
import {gardenStairStop,buildGardenStairStudy} from '../src/garden-stair-study.mjs';
import {buildRoomFitC02} from '../src/room-fit-c02-5f.mjs';
import {buildBathC02} from '../src/bath-c02-5f.mjs';
import {bathStudy5F,buildBathStudy5F} from '../src/bath-study-5f.mjs';
import {checkChase6F,unionArea6F} from '../src/chase-check-6f.mjs';
import {buildGuestFit6F} from '../src/guest-fit-6f.mjs';
import {buildGuestEntry6F} from '../src/guest-entry-6f.mjs';
import {buildReceiving6F} from '../src/receiving-bay-6f.mjs';
import {projectNativeFloorPlan,mountNativeFloorPlan} from '../src/native-floor-plan.mjs';
import {projectNativeTerracePlan} from '../src/native-terrace-plan.mjs';
import {buildMountainBasinSetting} from '../src/mountain-basin-setting.mjs';
import {applyPalaceArrivalCrownStudy} from '../src/palace-arrival-crown-study.mjs';
import {applyWingFacadeCadence} from '../src/wing-facade-cadence.mjs';
import {collectPalaceOverviewProjection,fitPalaceOverview} from '../src/palace-overview-frame.mjs';
import {renderPalaceOverviewDaylight} from '../src/palace-overview-daylight.mjs';
const path=new URL('../worker.js',import.meta.url);
const source=await readFile(path,'utf8');
const envelope=/^(export default \{fetch\(\)\{return new Response\()("(?:[^"\\]|\\[\s\S])*")([\s\S]*)$/;
const m=source.match(envelope);
if(!m)throw Error('Worker envelope not found');
const html=JSON.parse(m[2]);
const marker=/\/\* BEGIN GENERATED ROOM DATA \*\/[\s\S]*?\/\* END GENERATED ROOM DATA \*\//g;
if([...html.matchAll(marker)].length!==1)throw Error('Expected one room data block');
const roomResult=html.replace(marker,()=>`/* BEGIN GENERATED ROOM DATA */\nconst room5F=${JSON.stringify(room5F)};\nconst roomSecond5F=${JSON.stringify(roomSecond5F)};\nconst roomCorridor5F=${JSON.stringify(roomCorridor5F)};\nconst roomCoreApproach5F=${JSON.stringify(roomCoreApproach5F)};
const section5F=${JSON.stringify(section5F)};
${buildExteriorSection5F.toString()}
const elevatorCore=${JSON.stringify(elevatorCore)};
${buildElevatorCore.toString()}
const vestibuleEntry5F=${JSON.stringify(vestibuleEntry5F)};
${buildConnected5F.toString()}
const walk5FConfig=${JSON.stringify(walk5FConfig)};
${makeWalk5F.toString()}
${makeWalkC02.toString()}
${makeLobbyC01.toString()}
const bathFitC01=${JSON.stringify(bathFitC01)};
${buildBathFitC01.toString()}
const bathStudy5F=${JSON.stringify(bathStudy5F)};
${buildBathStudy5F.toString()}
${buildBathC02.toString()}
${buildRoomFitC02.toString()}
${buildSharedGuest5F.toString()}
${makeSharedGuest5F.toString()}
const lobby1FSpec=${JSON.stringify(lobby1FSpec)};
${buildPalaceLobby1F.toString()}
${auditPalaceLobby1F.toString()}
const reception1FSpec=${JSON.stringify(reception1FSpec)};
${addPalaceReception1F.toString()}
${makePalaceReceptionWalk1F.toString()}
const hotelArrival1FSpec=${JSON.stringify(hotelArrival1FSpec)};
${buildHotelArrival1F.toString()}
const grandArrivalSpec=${JSON.stringify(grandArrivalSpec)};
const grandRouteE=${grandRouteE};
${grandRouteContains.toString()}
${buildHotelGrandSpecimen.toString()}
const retailArrival1FSpec=${JSON.stringify(retailArrival1FSpec)};
${buildRetailArrival1F.toString()}
const retailStairSpec=${JSON.stringify(retailStairSpec)};
${buildRetailStair1F2F.toString()}
${buildRetailReceiving2F.toString()}
${buildWestRetailGallery2F.toString()}
${prepareWestRetailWalk2F.toString()}
${buildWestFragranceAtelier2F.toString()}
${prepareWestFragranceWalk2F.toString()}
${unionArea6F.toString()}
${checkChase6F.toString()}
${buildReceiving6F.toString()}
${buildGuestEntry6F.toString()}
${buildGuestFit6F.toString()}
${projectNativeFloorPlan.toString()}\n${mountNativeFloorPlan.toString()}\n${projectNativeTerracePlan.toString()}\n${buildMountainBasinSetting.toString()}\n${applyPalaceArrivalCrownStudy.toString()}\n${applyWingFacadeCadence.toString()}\n${collectPalaceOverviewProjection.toString()}\n${fitPalaceOverview.toString()}\n${renderPalaceOverviewDaylight.toString()}\n/* END GENERATED ROOM DATA */`);
const gardenMarker=/\/\* BEGIN GENERATED GARDEN STUDY \*\/[\s\S]*?\/\* END GENERATED GARDEN STUDY \*\//g;
if([...roomResult.matchAll(gardenMarker)].length!==1)throw Error('Expected one garden study block');
const result=roomResult.replace(gardenMarker,()=>['/* BEGIN GENERATED GARDEN STUDY */','const gardenStairStop='+JSON.stringify(gardenStairStop)+';',buildGardenStairStudy.toString(),'/* END GENERATED GARDEN STUDY */'].join('\n'));
if(process.argv.includes('--check')){
 if(result!==html)throw Error('Worker room data is stale; run node scripts/sync-room-data.mjs');
}else if(result!==html)await writeFile(path,m[1]+JSON.stringify(result)+m[3]);
