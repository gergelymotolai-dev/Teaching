const fs=require('fs'),vm=require('vm');const ctx={console,Math};vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../src/model.js','utf8')+';Object.assign(globalThis,{growLayer,growClass,GROUPS,STAGES,stageStarts,cutOff,at,SETTINGS,DAYS})',ctx);
const {growLayer,growClass,GROUPS,stageStarts,cutOff,SETTINGS}=ctx;
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
console.log('--- against the trial (10 weeks; layers that failed are not counted)');
for(const [ppm,t] of [[0,{d:52.35,n:9.18,l:9.54,p:50}],[1500,{d:37.65,n:15.26,l:14.48,p:70}],[3000,{d:35.9,n:17.95,l:16.18,p:76.7}]]){
  const L=[];for(let i=0;i<400;i++)L.push(growLayer({ppm,seed:i+1,vary:1}));
  const d=mean(L.map(x=>x.day.findIndex(s=>s.seen))),n=mean(L.map(x=>x.day[70].roots)),l=mean(L.map(x=>mean(x.day[70].len.filter(v=>v>.15)))),lg=mean(L.map(x=>x.day[70].longest));
  console.log(ppm,'days',d.toFixed(1),'/',t.d,' roots',n.toFixed(1),'/',t.n,' mean length',l.toFixed(1),'/',t.l,' longest',lg.toFixed(1));
}
console.log('--- one careful layer in each group');
for(const g in GROUPS){const L=growLayer({...GROUPS[g],seed:3});const s=L.day[46],e=L.day[56];console.log(g,'starts',stageStarts(L).join(','),'| day46 roots',s.roots,'longest mm',Math.round(s.longest*10),'total',s.total.toFixed(0),'water',s.water.toFixed(2),cutOff(s).result,'| day56',e.roots,Math.round(e.longest*10),e.total.toFixed(0),cutOff(e).result)}
console.log('--- mistakes');
for(const [k,o] of Object.entries({strip:{strip:true},narrow:{ringCm:.6},dry:{wrap:'foil',moss:.36},drier:{moss:.3},wet:{moss:.95},none:{wrap:'none'},foilWatered:{wrap:'foil',waterDays:[28,56]}})){const L=growLayer({...o,seed:3});const s=L.day[46],e=L.day[70];console.log(k.padEnd(12),'starts',stageStarts(L).join(','),'| d46 roots',s.roots,'bridge',s.bridge.toFixed(2),'rot',s.rot.toFixed(2),'dead',s.dead.toFixed(2),'callus',s.callus.toFixed(2),'water',s.water.toFixed(2),'| d70 roots',e.roots,e.longest.toFixed(1),cutOff(e).result)}
console.log('--- a class of 20 in each group');
for(const wk of [46,56,70]){for(const g in GROUPS){const c=growClass(g,20,5).map(x=>x.day[wk]);const rooted=c.filter(s=>s.roots>0);console.log('day',wk,g,'with roots',rooted.length,'%',(rooted.length/20*100).toFixed(0),'avg roots',rooted.length?mean(rooted.map(s=>s.roots)).toFixed(1):'-','avg longest mm',rooted.length?mean(rooted.map(s=>s.longest*10)).toFixed(0):'-','callus only',c.filter(s=>s.roots===0&&s.callus>.2).length)}}
