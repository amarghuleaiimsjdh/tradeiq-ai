/* Forex research desk: 24/5 reference hours, verified local CSV or publicly licensed feed. */
(()=>{'use strict';
const C=window.TradeIQFxScanner;if(!C)return;
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const format=x=>Number.isFinite(x)?Number(x).toLocaleString('en-IN',{minimumFractionDigits:3,maximumFractionDigits:5}):'—';
const REFRESH_MS=300000;
let imported={},feed={},feedSource=null,lastChecked=0;
function isFresh(utc,minutes){const d=Date.parse(utc||'');return Number.isFinite(d)&&d<=Date.now()+60000&&Date.now()-d>=0&&Date.now()-d<=minutes*60000;}
function persist(){try{localStorage.setItem('tradeiq-fx-five-minute-v1',JSON.stringify(imported));return true;}catch{return false;}}
function restore(){try{const x=JSON.parse(localStorage.getItem('tradeiq-fx-five-minute-v1')||'{}');if(x&&typeof x==='object'){for(const p of C.PAIRS){const rows=x[p];if(Array.isArray(rows)&&rows.length<=500)imported[p]=rows;}}}catch{}}
function downloadTemplate(){const content='Pair,TimeUTC,Open,High,Low,Close\n';const url=URL.createObjectURL(new Blob([content],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='tradeiq-fx-5-minute-blank-template.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function fetchLicensedFeed(){
 let raw=null;try{const r=await fetch('data/forex-feed.json?t='+Date.now(),{cache:'no-store'});if(r.ok)raw=await r.json();}catch{}
 feed={};feedSource=null;
 if(raw?.status!=='ok'||raw.market_data_rights_confirmed!==true||typeof raw.source!=='string'||!raw.source.trim()||!isFresh(raw.generated_at,10)||!raw.bars_by_pair||typeof raw.bars_by_pair!=='object')return;
 for(const pair of C.PAIRS){
  const rows=raw.bars_by_pair[pair];
  if(!Array.isArray(rows)||rows.length<22||rows.length>500)continue;
  try{
   const validated=rows.map(b=>({time:Date.parse(b.time),open:Number(b.open),high:Number(b.high),low:Number(b.low),close:Number(b.close)}));
   if(validated.some(b=>![b.time,b.open,b.high,b.low,b.close].every(Number.isFinite)||b.time%300000!==0||Math.min(b.open,b.high,b.low,b.close)<=0))continue;
   feed[pair]=validated.sort((a,b)=>a.time-b.time);
  }catch{}
 }
 if(Object.keys(feed).length)feedSource=raw.source.trim().slice(0,100);
}
function available(){return {...imported,...feed};}
function render(){
 if(!$('fx-scanner-results'))return;
 const now=new Date(),open=C.spotReferenceOpen(now),rank=C.rank(available(),now),eligible=rank.filter(x=>x.ready).slice(0,5);
 const status=$('fx-scanner-status'),session=$('fx-session-state'),summary=$('fx-scanner-summary'),time=$('fx-scanner-timestamp'),table=$('fx-scanner-results');
 if(status)status.textContent=feedSource?'LICENSED FX DATA · CHECK TIMESTAMPS':Object.keys(imported).length?'IMPORTED FX CANDLES':'NO LIVE FX DATA SOURCE';
 if(session)session.textContent=open?'Global spot FX reference week: normally active now (provider-specific breaks and holidays apply).':'Global spot FX reference week: normally closed; broker/exchange hours can differ.';
 if(summary)summary.textContent=eligible.length?eligible.length+' FX research setups passed the technical checklist':(Object.keys(available()).length?'No fresh breakout currently confirmed':'No verified 5-minute FX candles available');
 if(time)time.textContent='Last browser check: '+(lastChecked?new Date(lastChecked).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'}):'not yet')+' IST · News and regulated trading permissions not verified · Refreshes every 5 minutes while open';
 if(!eligible.length){
  table.innerHTML='<tr><td colspan="6">NO SIGNAL — import your own permitted and up-to-date 5-minute FX candles, or connect a separately licensed FX market-data service. The charts below are provider references, not automatic trading inputs.</td></tr>';
  return;
 }
 table.innerHTML=eligible.map(x=>'<tr><td><strong>'+esc(x.pair)+'</strong></td><td><span class="scanner-side '+(x.side==='BUY'?'buy':'short')+'">'+esc(x.side)+'</span></td><td>'+format(x.entry)+'</td><td>'+format(x.stop)+'</td><td>'+format(x.target)+'</td><td class="scanner-why">TECHNICAL RESEARCH · '+x.score+'/100 checklist; verify currency instrument, provider price, permitted venue, costs and news. <button type="button" class="outline-button compact-button" data-fx-apply="'+esc(x.pair)+'">Use in planner</button></td></tr>').join('');
 table.querySelectorAll('[data-fx-apply]').forEach(button=>button.addEventListener('click',()=>{
  const pair=button.getAttribute('data-fx-apply'),item=eligible.find(x=>x.pair===pair);
  if(!item)return;
  $('fx-asset').value=pair;
  $('fx-asset').dispatchEvent(new Event('change'));
  $('fx-side').value=item.side==='BUY'?'LONG':'SHORT';
  $('fx-entry').value=item.entry.toFixed(5);
  $('fx-stop').value=item.stop.toFixed(5);
  $('fx-scanner-message').textContent='Transferred hypothetical '+pair+' levels to the planner. You still need to verify executable prices, venue permission and contract multiplier.';
 }));
}
async function refresh(){
 lastChecked=Date.now();
 await fetchLicensedFeed();
 render();
}
function init(){
 if(!$('fx-scanner-results'))return;
 restore();render();refresh();
 $('fx-scanner-template').addEventListener('click',downloadTemplate);
 $('fx-scanner-refresh').addEventListener('click',refresh);
 $('fx-scanner-clear').addEventListener('click',()=>{if(!confirm('Clear saved FX CSV candles on this browser?'))return;imported={};try{localStorage.removeItem('tradeiq-fx-five-minute-v1');}catch{}render();$('fx-scanner-message').textContent='Cleared your locally imported FX candles.';});
 $('fx-scanner-csv').addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
   if(file.size>1600000)throw Error('CSV above 1.6 MB');
   const groups=C.parseCSV(await file.text());
   if(!Object.keys(groups).length)throw Error('No supported pair names found');
   for(const [pair,rows] of Object.entries(groups))imported[pair]=rows.slice(-500);
   persist();render();
   $('fx-scanner-message').textContent='Imported '+Object.keys(groups).join(', ')+' from your own data. Current-session freshness is enforced; this import does not create a live feed.';
  }catch(error){$('fx-scanner-message').textContent='Import rejected: '+error.message;}
  finally{event.target.value='';}
 });
 setInterval(()=>{render();},60000);
 setInterval(refresh,REFRESH_MS);
 window.addEventListener('focus',()=>{if(Date.now()-lastChecked>=REFRESH_MS)refresh();else render();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();