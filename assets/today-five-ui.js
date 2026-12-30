/* Shows today's source-backed five-stock research brief; quotes must be user-confirmed. */
(()=>{'use strict';
const C=window.TradeIQTodayFive;if(!C)return;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(Number(n))?'₹'+Number(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const box=$('today-five-results'),note=$('today-five-note'),stamp=$('today-five-date');
if(!box)return;
function showUnavailable(reason){box.innerHTML='<p class="hint">'+esc(reason)+' Open the general NSE scanner for current-session research instead.</p>';if(note)note.textContent='No current five-stock dated brief';if(stamp)stamp.textContent='NOT CURRENT';}
function makeCard(item,index){
 if(!C.ALLOWED.has(item.symbol)||typeof item.source_url!=='string'||!item.source_url.startsWith('https://'))return '';
 const key='today5-'+item.symbol;
 return '<article class="today5-card"><div class="today5-card-head"><div><span class="today5-rank">#'+(index+1)+' NEWS WATCH</span><h3>'+esc(item.symbol)+'</h3><p>'+esc(item.name)+'</p></div><span class="scanner-side wait">WAIT / UNVERIFIED QUOTE</span></div>'+
 '<p class="today5-reason">'+esc(item.reason)+'</p><p class="hint">'+esc(item.news_bias)+' · <a href="'+esc(item.source_url)+'" target="_blank" rel="noopener noreferrer" class="text-link">Read original news report ↗</a></p>'+
 '<div class="today5-method"><strong>Conditional setup</strong><span>BUY: after fresh price confirms above 09:15–09:30 high and VWAP, with volume. SHORT: below opening-range low and VWAP, with volume. Otherwise WAIT.</span></div>'+
 '<form class="today5-form" data-symbol="'+esc(item.symbol)+'" aria-label="Calculate 1 to 3 setup for '+esc(item.symbol)+'">'+
 '<div class="control"><label for="'+key+'-side">DIRECTION</label><select id="'+key+'-side" name="side"><option value="BUY">BUY · LONG</option><option value="SHORT">SELL · SHORT</option></select></div>'+
 '<div class="control"><label for="'+key+'-entry">LIVE BROKER ENTRY (₹)</label><input id="'+key+'-entry" name="entry" type="number" inputmode="decimal" step=".01" min=".01" placeholder="Enter observed price" required></div>'+
 '<div class="control"><label for="'+key+'-stop">STOP LOSS (₹)</label><input id="'+key+'-stop" name="stop" type="number" inputmode="decimal" step=".01" min=".01" placeholder="Enter validated stop" required></div>'+
 '<label class="today5-verify"><input type="checkbox" name="checked" required> I checked the latest broker price, 09:15–09:30 range, VWAP and volume.</label>'+
 '<button class="primary-button today5-calculate" type="submit">Calculate 1:3 target</button></form>'+
 '<div class="today5-calculation" data-result="'+esc(item.symbol)+'" aria-live="polite"><span>Entry — · Stop — · Target —</span></div>'+
 '</article>';
}
async function init(){
 if(stamp)stamp.textContent='30 DEC 2026 · NEWS ONLY';
 try{
  const res=await fetch('data/today-five-2026-12-30.json?rev=1',{cache:'no-store'});
  if(!res.ok)throw Error('Dated NSE report unavailable');
  const data=await res.json();
  if(!C.validateDay(data))return showUnavailable('This dated report is not for the current IST trading day.');
  const clean=data.stocks.filter(x=>x&&C.ALLOWED.has(x.symbol)&&x.direction==='WAIT'&&x.entry===null&&x.stop===null&&x.target===null);
  if(clean.length!==5||new Set(clean.map(x=>x.symbol)).size!==5)throw Error('Research list failed validation');
  box.innerHTML=clean.map(makeCard).join('');
  if(note)note.textContent='Five companies with 30 Dec news catalysts. Actual 09:15–09:30 quotes NOT independently verified; entry, stop and target intentionally blank until your chart confirmation.';
  for(const form of box.querySelectorAll('form.today5-form')){
   form.addEventListener('submit',event=>{
    event.preventDefault();const symbol=form.dataset.symbol,result=box.querySelector('[data-result="'+symbol+'"]');
    try{
     const p=C.plan({symbol,side:form.elements.side.value,entry:form.elements.entry.value,stop:form.elements.stop.value,chartChecked:form.elements.checked.checked});
     result.innerHTML='<strong>'+esc(p.side)+' · '+esc(symbol)+' · 1:3 scenario</strong><div class="today5-levels"><span>ENTRY '+fmt(p.entry)+'</span><span>STOP '+fmt(p.stop)+'</span><span>TARGET '+fmt(p.target)+'</span><span>STOP RISK '+p.riskPct.toFixed(2)+'%</span></div><p class="hint">'+esc(p.note)+'</p>';
    }catch(error){result.textContent='NO TRADE: '+error.message;}
   });
  }
 }catch(error){showUnavailable('Cannot validate today’s research file: '+error.message);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();