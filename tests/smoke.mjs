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
  assert.equal(state.calendar.rolls[day].resistance,i===0?'negative':'positive');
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
const src=0, near=localNeighbors(src)[0];
const island=Array.from({length:8},(_,i)=>i);
for(const [key,[,terrain]] of Object.entries(CARD_RULES)){
  for(const m of state.maps)m.terrain.fill(terrain);
  state.round=3;state.calendar={events:{3:key},rolls:{3:{spread:'positive',resistance:'positive'}}};
  state.infected=[src];state.seeds=[{id:near,planted:2}];state.weatherLocks={};state.eventParameters={};
  runCalendarEvent();prepareEventSeeds();
  assert.ok(eventSide(near,'resistance'));assert.ok(eventSide(src,'spread'));
  state.phase='resistance';state.activeMap=0;state.ap=[1,1,1];state.sharedPool=3;state.autoSources=[src];state.autoUsed=[];state.autoCount=0;
  const options=eventFrontierChoices(src);
  if(key==='fog4'||key==='ice4')assert.equal(searchAllowed(near),false);
  if(key==='fog4'){assert.equal(state.eventCharges[src],2);assert.ok(options.every(n=>neighbors(src).includes(n)))}
  if(key==='dust4'){assert.equal(searchCost(near),2);assert.deepEqual(options.sort(),[...new Set(neighbors(src).flatMap(neighbors))].filter(n=>!occupied(n)&&!neighbors(src).includes(n)).sort())}
  if(key==='ice4')assert.equal(clearAllowed(src),false);
  if(key==='rain4'||key==='mirage4'){
    assert.equal(searchCost(near),0);selected=near;guess();assert.equal(searchCost(near),1);assert.equal(state.ap[0],1);
    if(key==='mirage4')assert.deepEqual(options,island.filter(n=>n!==src&&n!==near));
  }
  if(key==='tracks4'){
    useCardAction(near,near);assert.equal(state.notice,'雪地足迹：有隐藏种子。');assert.equal(state.seeds.length,1);
    assert.equal(state.ap[0],1);assert.deepEqual(eventOptions(near),[]);
  }
  if(key==='storm4'){
    assert.deepEqual(availableAutoSources(),[]);assert.ok(manualSource(src));useCardAction(near,src);
    assert.equal(state.ap[0],0);assert.equal(state.nextApBonus[0],1);assert.deepEqual(state.infected,[]);
  }
  if(key==='sand4'){
    assert.equal(manualSource(src),false);const target=localNeighbors(near)[0];useCardAction(near,target);
    assert.equal(state.ap[0],0);assert.equal(state.seeds.length,0);
  }
  if(key==='snow4'){
    assert.deepEqual(availableAutoSources(),[]);assert.equal(manualSource(near),true);
    state.seeds[0].planted=3;assert.equal(manualSource(near),false);
  }
}
`)(assert);
console.log('Nine V4 card checks passed.');

Function('assert',engine + `
makeGame();state.round=6;state.eventId='rain4';state.links=[[0,8],[9,16]];
state.eventOwnership={spread:[0],resistance:[0]};
state.infected=[0];state.seeds=[];
applyWeatherFront('spread');
assert.deepEqual(state.seeds.map(s=>s.id).sort(),neighbors(0).sort());
assert.ok(state.seeds.some(s=>s.id===8&&s.planted===6));
state.seeds.push({id:23,planted:6});state.phase='spread';endSpread();
assert.equal(state.infected.length,0);assert.deepEqual(state.seeds.map(s=>s.id),[23]);
assert.equal(state.phase,'handoff');
state.phase='spread';state.eventOwnership.resistance=[23];endSpread();
assert.equal(state.winner,'Resistance');
makeGame();state.round=9;state.calendar={events:{9:'storm4'},rolls:{9:{spread:'negative',resistance:'positive'}}};
for(const m of state.maps)m.terrain.fill('plains');
state.infected=Array.from({length:23},(_,i)=>i);
startSpreadRound();assert.equal(state.winner,'Spread');assert.equal(state.seeds.length,1);
makeGame();state.round=6;state.eventId='rain4';state.eventOwnership={spread:[0],resistance:[1]};
delete state.weatherFronts;state.infected=[0];applyWeatherFront('spread');assert.deepEqual(state.seeds,[]);
`)(assert);
console.log('Terrain reach, cleanup timing, immediate victories and old saves passed.');
Function('assert',engine + `
for(const a of eventWindows[0])for(const b of eventWindows[1])for(const c of eventWindows[2]){
 makeGame();state.phase='cards';const picked=[a,b,c];
 for(const day of picked)preparationStep(day);
 for(let day=2;day<=10;day++){
  state.round=day;runCalendarEvent();assert.equal(eventId(),picked.includes(day)?state.calendar.slots[day]:'');
 }
}
`)(assert);
console.log('All 27 day selections passed.');
