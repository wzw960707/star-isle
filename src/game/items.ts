import {shopItems} from './data'
import {ensureMatch,type Match} from './state'

export function itemStats(m:Match){
 const sum:Record<string,number>={}
 for(const index of m.items){const item=shopItems[index];if(!item)continue;for(const [key,value] of Object.entries(item.stats))sum[key]=(sum[key]??0)+value}
 return sum
}
export function buyItem(m:Match,index:number){
 ensureMatch(m)
 const item=shopItems[index],player=m.units[0]
 if(!item||!player||m.items.length>=6||m.items.includes(index)||m.gold<item.cost)return false
 m.gold-=item.cost;m.items.push(index)
 const s=item.stats
 if(s.health){player.max+=s.health;player.hp+=s.health}
 if(s.attack)player.attack+=s.attack
 if(s.speed)player.speed*=1+s.speed
 if(s.move)player.speed*=1+s.move
 if(s.ability)player.attack+=s.ability*.12
 if(s.armor)player.armor+=s.armor
 return true
}
export function sellItem(m:Match,slot:number){
 ensureMatch(m)
 const index=m.items[slot],item=shopItems[index],player=m.units[0]
 if(index===undefined||!item||!player)return false
 m.items.splice(slot,1);m.gold+=Math.floor(item.cost*.7)
 const s=item.stats
 if(s.health){player.max=Math.max(player.hp,player.max-s.health);player.hp=Math.min(player.hp,player.max)}
 if(s.attack)player.attack=Math.max(1,player.attack-s.attack)
 if(s.speed||s.move){const factor=1+(s.speed??0)+(s.move??0);player.speed/=factor}
 if(s.ability)player.attack=Math.max(1,player.attack-s.ability*.12)
 if(s.armor)player.armor=Math.max(0,player.armor-s.armor)
 return true
}
