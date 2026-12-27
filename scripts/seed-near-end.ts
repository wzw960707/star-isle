import fs from 'node:fs';import {newProfile} from '../src/profile';import {createMatch} from '../src/game/state';
const p=newProfile(),m=createMatch({hero:0,map:0,relic:0,talent:0,trail:0},77);m.time=209.99;m.nextWave=999;m.nextEvent=999;p.match=m;p.revision=1;fs.writeFileSync('/tmp/near-profile.json',JSON.stringify(p))
