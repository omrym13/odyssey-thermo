globalThis.matchMedia=()=>({matches:false});
const {BEATS}=await import('../src/content.js');const {tex,rich,frames,LIVE,lessonProgress}=await import('../src/core.js');
let n=0;const walk=o=>{if(!o||typeof o!=='object')return;for(const[k,v]of Object.entries(o)){if(k==='_f')continue;if(k==='m'){try{tex(v,true);n++}catch(e){console.log('ERR',v,e.message)}}else if(typeof v==='string'){try{rich(v);n++}catch(e){console.log('ERR',v.slice(0,80),e.message)}}else walk(v)}};walk(BEATS);
console.log(n,'strings;',BEATS.length,'beats;',LIVE.length,'live;',lessonProgress({b:0,k:0}).tot,'min;',LIVE.reduce((a,i)=>a+frames(BEATS[i]).length,0),'clicks');
for(const b of BEATS)if(b.type==='vote'&&!b.predict)b.ops.forEach((o,i)=>{if((i===b.ok)===!!o.why)console.log('why?',b.id,i)});
