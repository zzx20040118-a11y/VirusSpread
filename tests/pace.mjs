import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
Function(script);
const handoffCode = script.match(/window\.continueHandoff=.*?;\n/)[0].replace('window.continueHandoff','const continueHandoff');
const engine = script.slice(script.indexOf('const $'),script.indexOf('\nwindow.preparationStep=')) + '\n' + handoffCode + '\nrender=()=>{};persist=()=>{};\n';
const total=Number(process.argv[2]||1000);
let seed=Number(process.argv[3]||96);
const math=Object.create(Math);
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const groups=Function('Math','total',engine + `
const groups={};
for(let i=0;i<total;i++){
  makeGame({spread:true,resistance:[true,true,true]});
  let steps=0;
  while(state.phase!=='finished' && steps++<700)runAI();
  if(state.phase!=='finished'||state.round>10)throw Error('Unfinished game '+i);
  const key=Object.values(state.calendar.events).join('/');
  for(const name of [key,'TOTAL']){
    const row=groups[name]??={opening:0,spread:0,cleanup:0,timeout:0,roundSum:0,middle:0,resistanceDay10:0};
    if(state.openingElimination){row.opening++;continue}
    row[state.winner==='Spread'?'spread':state.winReason.includes('撑过')?'timeout':'cleanup']++;
    row.roundSum+=state.round;
    if(state.winner==='Resistance'&&state.round===10)row.resistanceDay10++;
    if(state.round>=6&&state.round<=9)row.middle++;
  }
}
return groups;`)(math,total);
console.table(groups);
