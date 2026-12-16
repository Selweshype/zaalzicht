const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();
for (const [w,h] of [[1440,900],[390,844]]){const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5173/#film-neonregen',{waitUntil:'networkidle'});await p.waitForTimeout(1000);
await p.evaluate(()=>window.__mt.set({date:'2026-12-19'}));await p.waitForTimeout(300);
const id=await p.evaluate(()=>[...document.querySelectorAll('[data-showing]')].map(b=>b.getAttribute('data-showing')).find(i=>i.includes('--westerdok-1--')));
await p.evaluate(i=>window.__mt.set({showingId:i}),id);await p.waitForTimeout(800);
const seat=await p.evaluate(()=>{const s=[...document.querySelectorAll('[data-seat]')].map(b=>b.getAttribute('data-seat'));const r=s[0].replace(/\d+$/,'');const row=s.filter(x=>x.replace(/\d+$/,'')===r);return row[Math.floor(row.length*.15)]});
await p.evaluate(s=>window.__mt.set({seatId:s}),seat);await p.waitForTimeout(400);
await p.evaluate(()=>window.__mt.set({view:'full'}));await p.waitForTimeout(3000);
await p.screenshot({path:`${process.argv[2]}/o${w}.png`,timeout:120000});console.log(w,errs.slice(0,5));}
await b.close()})();
