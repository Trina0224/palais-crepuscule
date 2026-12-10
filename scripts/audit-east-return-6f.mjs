import * as T from 'three';
import {pathToFileURL} from 'node:url';
import {loadDeluxeInputs} from './audit-deluxe-6f.mjs';
import {studyEastReturn} from '../src/east-return-6f.mjs';
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify(studyEastReturn(T,await loadDeluxeInputs()),null,2));
