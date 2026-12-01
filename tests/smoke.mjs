import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
Function(script);
const handoffCode = script.match(/window\.continueHandoff=.*?;\n/)[0].replace('window.continueHandoff','const continueHandoff');
const engine = script.slice(script.indexOf('const $'),script.indexOf('\nwindow.preparationStep=')) + '\n' + handoffCode + '\nrender=()=>{};persist=()=>{};\n';
Function('assert',engine + `
makeGame();
assert.equal(new Set(state.screens).size,4);
assert.equal(new Set(state.maps.map(m=>m.name)).size,3);
for(let i=0;i<8;i++)preparationStep();
assert.equal(state.phase,'bags');
for(let i=0;i<6;i++)preparationStep();
assert.equal(state.phase,'cards');
const slots=JSON.stringify(state.calendar.slots);
assert.equal(new Set(Object.values(state.calendar.slots)).size,9);
assert.equal((calendarCard(0).match(/onclick=/g)||[]).length,3);
preparationStep(5);assert.equal(state.setupIndex,0);
const choices=[4,5,10];
for(const day of choices)preparationStep(day);
assert.equal(JSON.stringify(state.calendar.slots),slots);
assert.deepEqual(Object.keys(state.calendar.rolls),['4','5','10']);
for(const [i,day] of choices.entries()){
  assert.equal(state.calendar.events[day],state.calendar.slots[day]);
  assert.ok(CARD_DECKS[i].includes(state.calendar.events[day]));
  assert.equal(state.calendar.rolls[day].spread,i===2?'negative':'positive');
  assert.equal(state.calendar.rolls[day].resistance,i===1?'positive':'negative');
}
continueHandoff();aiStitch();
assert.equal(state.phase,'setup');assert.equal(state.links.length,2);assert.ok(mapsConnected());
assert.deepEqual(Array.from({length:10},(_,i)=>manualLimit(i+1)),[0,2,3,3,3,3,4,4,5,5]);
state.seeds=[{id:0,planted:1},{id:1,planted:1}];
beginResistanceRound();continueHandoff();
selected=0;guess();assert.deepEqual(state.seeds.map(s=>s.id),[1]);
assert.equal(state.ap[0],0);assert.equal(state.sharedPool,3);
finishResistanceRound();assert.equal(state.seeds.length,1);
continueHandoff();assert.deepEqual(state.infected,[1]);assert.equal(state.seeds.length,0);
assert.equal(state.spreadLeft,2);
beginResistanceRound();continueHandoff();state.infected.push(2);selected=1;clearInfection();
assert.equal(state.sharedPool,2);beginResistanceRound();assert.deepEqual(state.ap,[2,1,1]);assert.equal(state.sharedPool,3);
continueHandoff();selected=2;clearInfection();assert.equal(state.winner,'Resistance');
makeGame();state.round=10;state.seeds=[{id:0,planted:10}];finishResistanceRound();assert.equal(state.winner,'Resistance');
state.infected=Array.from({length:23},(_,i)=>i+1);finishResistanceRound();assert.equal(state.winner,'Spread');
`)(assert);
console.log('Tabletop rule checks passed.');
Function('assert',engine + `
makeGame();
const near=localNeighbors(0)[0], ids=Array.from({length:24},(_,i)=>i);
for(const [key,[,terrain]] of Object.entries(CARD_RULES)){
 const index=EVENTS[key].color, day=eventWindows[index][0];
 state.calendar={events:{[day]:key},rolls:{[day]:{spread:index===2?'negative':'positive',resistance:index===1?'positive':'negative'}}};
 for(const map of state.maps)map.terrain.fill(terrain);
 state.infected=[0,8];state.seeds=[{id:near,planted:day}];state.round=day;state.weatherLocks={};
 state.activeMap=0;state.ap=[1,1,1];state.sharedPool=3;state.eventParameters={};
 state.links=[[state.maps[0].ports[0],8+state.maps[1].ports[0]]];
 const before=JSON.stringify([state.seeds,state.infected,state.ap,state.sharedPool]);
 runCalendarEvent();prepareEventSeeds();
 assert.equal(JSON.stringify([state.seeds,state.infected,state.ap,state.sharedPool]),before);
 assert.equal(state.weatherRoll.resistance,index===1?'positive':'negative');
 state.phase='eventSpread';state.autoSources=[0,8];state.autoUsed=[];state.autoCount=0;
 if(key==='fog4')assert.ok(eventFrontierChoices(0).every(n=>neighbors(0).includes(n)&&terrainOf(n)==='plains'));
 if(key==='dust4'){assert.ok(eventFrontierChoices(0).every(n=>!neighbors(0).includes(n)&&neighbors(0).some(v=>neighbors(v).includes(n))));assert.equal(searchCost(near),2)}
 if(key==='ice4'){assert.equal(clearAllowed(0),false);assert.equal(searchAllowed(near),false)}
 if(key==='rain4'){assert.ok(eventFrontierChoices(0).every(n=>state.maps[Math.floor(n/8)].ports.includes(n%8)));assert.ok(eventOptions(near).some(o=>o.kind==='pair'))}
 if(key==='mirage4'){assert.ok(eventFrontierChoices(0).includes(23));assert.equal(searchCost(near),0)}
 if(key==='tracks4'){assert.ok(eventFrontierChoices(0).includes(23));assert.ok(eventOptions(near).some(o=>o.kind==='freePair'))}
 if(key==='storm4'){const [a,b]=state.links[0];assert.equal(spreadNeighbors(a).includes(b),!state.infected.includes(a)&&!state.infected.includes(b));assert.equal(blockedHarbor(a),state.infected.includes(a))}
 if(key==='sand4'){assert.equal(manualSource(0),false);assert.equal(manualSource(near),true);assert.equal(searchAllowed(near),false)}
 if(key==='snow4'){assert.deepEqual(availableAutoSources(),[]);assert.equal(manualSource(0),true);assert.equal(searchCost(near),2)}
 const limit=eventSeedQuota();
 for(let count=0;count<limit*2&&eligibleEventSources().length;count++){
   const origin=eligibleEventSources()[0];selected=null;chooseEventSpread(origin);chooseEventSpread(currentEventChoices()[0]);
 }
 assert.ok(state.seeds.length<=1+limit*2);
 if(limit)assert.deepEqual(eligibleEventSources(),[]);
 state.phase='resistance';
 if(key==='rain4'||key==='tracks4'){
  const opt=eventOptions(near)[0];useCardAction(near,opt.target);assert.equal(state.ap[0],key==='rain4'?0:1);assert.deepEqual(eventOptions(near),[]);
 }
 if(key==='mirage4'){selected=near;guess();assert.equal(state.ap[0],1);assert.equal(searchCost(near),1);assert.equal(searchCost(9),0)}
 for(let offset=1;offset<=3;offset++){state.round=day+offset;runCalendarEvent();assert.equal(eventId(),key)}
}
`)(assert);
console.log('Nine two-sided weather effects, voluntary sowing, action limits and expiry passed.');

Function('assert',engine + `
for(const a of eventWindows[0])for(const b of eventWindows[1])for(const c of eventWindows[2]){
 makeGame();state.phase='cards';const picked=[a,b,c];for(const day of picked)preparationStep(day);
 for(let day=2;day<=10;day++){
  state.round=day;runCalendarEvent();
  const last=picked.filter(v=>v<=day).at(-1);
  assert.equal(eventId(),last?state.calendar.slots[last]:'');
 }
}
`)(assert);
console.log('All 27 day choices, including early weather replacement, passed.');

Function('assert',engine + `
makeGame();state.calendar={events:{5:'mirage4',8:'storm4'},rolls:{5:{spread:'positive',resistance:'positive'},8:{spread:'negative',resistance:'negative'}}};
for(const m of state.maps)m.terrain.fill('snow');state.maps[0].terrain[0]='desert';state.maps[0].terrain[1]='desert';
state.round=8;state.infected=[0];state.seeds=[{id:1,planted:8}];runCalendarEvent();
assert.deepEqual(state.yellowTiles,[1]);assert.equal(searchCost(1),0);assert.equal(searchCost(0),1);
state.round++;state.infected=[1];state.seeds=[];runCalendarEvent();assert.deepEqual(state.yellowTiles,[0]);
assert.equal(searchCost(0),0);assert.equal(searchCost(1),1);
`)(assert);
console.log('Yellow effects follow current local terrain status after blue begins.');
