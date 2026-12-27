import {createMatch,freshInput} from '../src/game/state'
import {step} from '../src/game/simulation'
for(const map of [0,1,2]){
 for(const auto of [false,true]){
  const data=[]
  for (let seed=1; seed<=Number(process.argv[2]||6);seed++){
   const m=createMatch({hero:seed%3,map,relic:0,talent:0,trail:0},seed*67213),input=freshInput()
   while(m.winner===-1&&m.time<215)step(m,input,undefined,auto)
   data.push([m.winner,Math.round(m.time),m.reason,m.units[0].kills,m.units[0].deaths,m.scores.map(Math.round).join('/')])
  }
  console.log(map,auto?'bot':'idle',data)
 }
}
