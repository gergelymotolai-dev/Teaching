const fs=require('fs'),vm=require('vm');const ctx={console,Math};vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../src/model.js','utf8')+';Object.assign(globalThis,{growLayer,cutOff})',ctx);
const {growLayer,cutOff}=ctx,mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
console.log('--- clear plastic, with foil put over it on different days (mean of 300 layers)');
for(const [k,o] of Object.entries({'black':{wrap:'black'},'clear, never':{wrap:'clear'},'foil day 0':{wrap:'clear',foilDays:[0]},'foil day 7':{wrap:'clear',foilDays:[7]},'foil day 14':{wrap:'clear',foilDays:[14]},'foil day 28':{wrap:'clear',foilDays:[28]},'foil day 42':{wrap:'clear',foilDays:[42]},'on 0, off 21':{wrap:'clear',foilDays:[0,21]}})){
  const L=[];for(let i=0;i<300;i++)L.push(growLayer({...o,ppm:3000,seed:i+1,vary:1}));const g=(d,f)=>mean(L.map(x=>f(x.day[d])));
  console.log(k.padEnd(14),'roots at 46/56/70:',[46,56,70].map(d=>g(d,s=>s.roots).toFixed(1)).join(' / '),' algae at 28/56:',g(28,s=>s.algae).toFixed(2),g(56,s=>s.algae).toFixed(2),' water at 56:',g(56,s=>s.water).toFixed(2),' days to roots',mean(L.map(x=>x.day.findIndex(s=>s.seen))).toFixed(1));
}
// adding foil on day d must not change anything before day d
let bad=0;for(let seed=1;seed<80;seed++)for(const d of [0,9,20,37,55]){const a=growLayer({wrap:'clear',seed}),b=growLayer({wrap:'clear',seed,foilDays:[d]});for(let i=0;i<d;i++)if(a.day[i].roots!==b.day[i].roots||Math.abs(a.day[i].total-b.day[i].total)>1e-9||Math.abs(a.day[i].algae-b.day[i].algae)>1e-9)bad++;for(let i=d;i<85;i++)if(b.day[i].roots<a.day[i].roots)bad++;}
console.log(bad?'FAIL '+bad:'ok   foil never changes the past, and never costs roots');
