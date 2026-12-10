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
 makeGame();const color=EVENTS[key].color,day=eventWindows[color][0];
 state.round=day;state.calendar={events:{[day]:key},rolls:{[day]:{spread:color===2?'negative':'positive',resistance:color===1?'positive':'negative'}}};
 for(const map of state.maps)map.terrain.fill(terrain);
 const a=state.maps[0].ports[0],b=mapId(1,state.maps[1].ports[0]),other=state.maps[0].ports[1];
 state.links=[[a,b]];state.infected=[a,b];state.seeds=[{id:other,planted:day}];state.eventParameters={};
 const before=JSON.stringify([state.seeds,state.infected,state.ap,state.sharedPool]);
 runCalendarEvent();prepareEventSeeds();
 assert.equal(JSON.stringify([state.seeds,state.infected,state.ap,state.sharedPool]),before);
 assert.deepEqual(state.eventOwnership.spread,[a,b]);assert.ok(eventSide(other,'resistance'));
 const choices=eventFrontierChoices(a);
 if(key==='fog4')assert.ok(choices.every(n=>n<8));
 if(key==='dust4'){assert.ok(choices.every(n=>neighbors(a).includes(n)||neighbors(a).some(x=>neighbors(x).includes(n))));assert.equal(searchCost(other),2)}
 if(key==='ice4'){assert.ok(choices.every(n=>terrainOf(n)==='snow'));assert.equal(searchAllowed(other),false)}
 if(key==='rain4')assert.ok(choices.every(n=>state.maps[Math.floor(n/8)].ports.includes(n%8)));
 if(key==='mirage4')assert.ok(choices.every(n=>n<8||terrainOf(n)==='desert'));
 if(key==='tracks4')assert.ok(choices.every(n=>terrainOf(n)!=='plains'));
 if(key==='storm4'){assert.ok(!spreadNeighbors(a).includes(b));assert.equal(searchAllowed(other),false)}
 if(key==='sand4'){assert.equal(manualSource(a),false);assert.equal(manualSource(other),true);assert.equal(searchAllowed(other),false)}
 if(key==='snow4'){state.autoSources=[a,b];assert.deepEqual(availableAutoSources(),[]);assert.equal(searchCost(other),2)}
 if(sowingEffect()?.quota){
  assert.equal(state.eventCharges[a],state.eventCharges[b]);assert.ok(choices.length);
  const old=state.eventCharges[b];selected=null;state.phase='eventSpread';chooseEventSpread(a);chooseEventSpread(choices[0]);
  assert.equal(state.eventCharges[b],old);assert.equal(state.eventCharges[a],old-1);
 }
 if(color===1){
  state.phase='resistance';state.activeMap=0;const src=nextWeatherSource();assert.ok(src!==undefined);
  const target=weatherTargets(src)[0],ap=JSON.stringify([state.ap,state.sharedPool]);
  assert.match(actionButtons(target),/useCardAction/);assert.equal(actionButtons(b),'');
  resolveYellow(target);assert.ok(!occupied(target));assert.ok(!weatherTargets(src).length);
  state.activeMap=1;assert.ok(weatherTargets(src).length);assert.equal(JSON.stringify([state.ap,state.sharedPool]),ap);
 }
 state.round=day+1;runCalendarEvent();if(key==='sand4'||key==='storm4')assert.ok(searchAllowed(other));
}
`)(assert);
console.log('Nine cards, per-tile effects, independent local actions and blue expiry passed.');
Function('assert',engine + `
makeGame();state.calendar={events:{5:'mirage4',8:'storm4'},rolls:{5:{spread:'positive',resistance:'positive'},8:{spread:'negative',resistance:'negative'}}};
for(const map of state.maps)map.terrain.fill('snow');state.maps[0].terrain[0]='desert';state.maps[0].terrain[1]='desert';
state.round=8;state.infected=[0];state.seeds=[{id:1,planted:8}];runCalendarEvent();prepareEventSeeds();
assert.deepEqual(state.yellowTiles,[1]);assert.deepEqual(Object.keys(state.eventCharges),['0']);
state.phase='resistance';state.activeMap=2;assert.equal(nextWeatherSource(),1);assert.equal(actionButtons(0),'');
const offered=actionButtons(16);state.seeds=[];assert.equal(actionButtons(16),offered);
resolveYellow(16);assert.equal(nextWeatherSource(),undefined);state=JSON.parse(JSON.stringify(state));assert.equal(nextWeatherSource(),undefined);
state.round++;state.infected=[1];runCalendarEvent();prepareEventSeeds();assert.deepEqual(state.yellowTiles,[0]);assert.deepEqual(Object.keys(state.eventCharges),['1']);
`)(assert);
console.log('Yellow persists under blue; empty and secretly seeded cells have identical options.');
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
console.log('All 27 day choices, including early weather replacement, passed.')
