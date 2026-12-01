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
for(const [key,[,terrain]] of Object.entries(CARD_RULES)){
 makeGame();
 const day=eventWindows[EVENTS[key].color][0], port=state.maps[0].ports[0], neighbor=localNeighbors(port)[0];
 const openPort=state.maps[0].ports[1], across=mapId(1,state.maps[1].ports[0]);
 state.links=[[port,across]];
 state.round=day;state.calendar={events:{[day]:key},rolls:{[day]:{spread:EVENTS[key].color===2?'negative':'positive',resistance:EVENTS[key].color===1?'positive':'negative'}}};
 for(const map of state.maps)map.terrain.fill(terrain);
 state.maps[2].terrain.fill(terrain==='plains'?'snow':'plains');
 state.infected=[port,across,16];state.seeds=[{id:openPort,planted:day}];
 const before=JSON.stringify([state.seeds,state.infected,state.ap,state.sharedPool]);
 runCalendarEvent();prepareEventSeeds();
 assert.equal(JSON.stringify([state.seeds,state.infected,state.ap,state.sharedPool]),before);
 assert.deepEqual(state.eventOwnership.spread,[port,across].sort((a,b)=>a-b));
 assert.ok(eventSide(openPort,'resistance'));assert.ok(!eventSide(16,'spread'));assert.ok(!eventSide(port,'resistance'));
 if(eventSeedQuota()){
  assert.deepEqual(Object.keys(state.eventCharges).map(Number),[port,across]);
  const choices=eventFrontierChoices(port);
  if(key==='fog4')assert.ok(choices.every(n=>neighbors(port).includes(n)));
  if(key==='dust4')assert.ok(choices.every(n=>!neighbors(port).includes(n)&&neighbors(port).some(m=>neighbors(m).includes(n))));
  if(key==='ice4')assert.ok(choices.every(n=>n<8&&terrainOf(n)==='snow'));
  if(key==='rain4')assert.ok(choices.every(n=>state.maps[Math.floor(n/8)].ports.includes(n%8)));
  if(key==='mirage4')assert.ok(choices.every(n=>n<8));
  if(key==='tracks4')assert.ok(choices.every(n=>!state.maps[Math.floor(n/8)].ports.includes(n%8)));
  if(choices.length){state.phase='eventSpread';selected=null;chooseEventSpread(port);chooseEventSpread(choices[0]);assert.equal(state.eventCharges[port],0);assert.equal(state.eventCharges[across],1)}
 }
 if(key==='storm4'){assert.deepEqual(spreadNeighbors(port),[]);assert.equal(searchAllowed(openPort),false)}
 if(key==='sand4'){assert.equal(manualSource(port),false);assert.equal(manualSource(openPort),true)}
 if(key==='snow4'){assert.ok(!spreadNeighbors(port).includes(across));assert.equal(blockedHarbor(openPort),false)}
 if(['ice4','fog4','sand4','snow4'].includes(key))assert.equal(searchAllowed(openPort),false);
 if(key==='dust4')assert.equal(searchCost(openPort),2);
 if(EVENTS[key].color===1){
  assert.deepEqual(state.relief,state.eventOwnership.resistance);
  state.phase='resistance';state.activeMap=0;state.ap=[1,1,1];state.sharedPool=3;
  const id=openPort,zone=id%8,saved=state.seeds.length;
  assert.match(actionButtons(id),/registerPatrol/);registerPatrol(id);assert.equal(state.patrol[zone],day+1);
  assert.equal(state.eventUsedResistance.length,1);registerPatrol(id);assert.equal(state.eventUsedResistance.length,1);
  patrol(id);assert.equal(state.seeds.length,saved);
  const oldSites=[...state.relief];state.round++;state.calendar.events[state.round]='sand4';state.calendar.rolls[state.round]={spread:'negative',resistance:'negative'};
  runCalendarEvent();assert.deepEqual(state.relief,oldSites);assert.ok(actionButtons(id).includes('weatherPatrol'));
  state=JSON.parse(JSON.stringify(state));patrol(id);assert.ok(!occupied(id));assert.deepEqual(state.ap,[1,1,1]);assert.equal(state.sharedPool,3);
  assert.ok(!actionButtons(id).includes('weatherPatrol'));state.activeMap=1;assert.ok(actionButtons(id+8).includes('weatherPatrol'));
 }
}
`)(assert);
console.log('All nine cards, independent tile effects, hidden seeds, delayed local patrols and persistence passed.');
Function('assert',engine + `
for(const a of eventWindows[0])for(const b of eventWindows[1])for(const c of eventWindows[2]){
 makeGame();state.phase='cards';const picked=[a,b,c];for(const day of picked)preparationStep(day);
 for(let day=2;day<=10;day++){
   state.round=day;runCalendarEvent();const last=picked.filter(v=>v<=day).at(-1);
   assert.equal(eventId(),last?state.calendar.slots[last]:'');
 }
}
`)(assert);
console.log('All 27 date combinations passed.');
