import {readFileSync} from 'node:fs';import {decode} from '../src/storage'
try { const p=decode(readFileSync('/tmp/star-save.json','utf8'));console.log('decoded',p.match?.time,p.revision) } catch(e) {console.error('decode failed',e)}
