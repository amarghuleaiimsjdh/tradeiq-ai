/* Education-only reference views and long/short 1:3 math for currency and MCX commodities. */
(()=>{'use strict';const C=window.TradeIQMarkets;if(!C)return;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?Number(n).toLocaleString('en-IN',{maximumFractionDigits:4,minimumFractionDigits:2}):'—';
function chart(id,asset){const el=$(id);if(!el)return;el.replaceChildren();const wrap=document.createElement('div');wrap.className='tradingview-widget-container';wrap.style.cssText='width:100%;height:100%';el.appendChild(wrap);
const script=document.createElement('script');script.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';script.async=true;script.type='text/javascript';script.textContent=JSON.stringify({autosize:true,symbol:asset.chart,interval:asset.market==='FOREX'?'5':'D',timezone:'Asia/Kolkata',theme:'dark',style:'1',locale:'en',allow_symbol_change:false,calendar:false,support_host:'https://www.tradingview.com',hide_top_toolbar:false,hide_legend:false,save_image:false,backgroundColor:'#0b1421'});
script.onerror=()=>{wrap.textContent='Provider chart unavailable. Open the provider directly.';wrap.className='widget-placeholder';};wrap.appendChild(script);}
function initSegment(group,prefix){
 const arr=C.ASSETS.filter(x=>x.market===group),select=$(prefix+'-asset'),chartEl=$(prefix+'-chart'),list=$(prefix+'-assets');
 if(!select||!chartEl)return;
 select.innerHTML=arr.map(x=>'<option value="'+esc(x.key)+'">'+esc(x.name)+'</option>').join('');
 list.innerHTML=arr.map(x=>'<span>'+esc(x.name)+'</span>').join('');
 function onSelect(){const a=arr.find(x=>x.key===select.value)||arr[0];$(prefix+'-unit').textContent='Reference quote: '+a.unit+' · check contract expiry / tick / lot independently';
  $(prefix+'-provider').href='https://in.tradingview.com/chart/?symbol='+encodeURIComponent(a.chart);
  chart(chartEl.id,a);$(prefix+'-result').innerHTML='<p class="hint">Enter the verified entry and stop from your broker chart. No price is auto-imported.</p>';}
 select.addEventListener('change',onSelect);onSelect();
 $(prefix+'-form').addEventListener('submit',e=>{e.preventDefault();const a=arr.find(x=>x.key===select.value);try{
  const r=C.plan({asset:a.key,side:$(prefix+'-side').value,entry:$(prefix+'-entry').value,stop:$(prefix+'-stop').value,multiplier:$(prefix+'-multiplier').value,riskBudget:$(prefix+'-budget').value});
  const curr=group==='FOREX'?'currency reference':'commodity reference';
  $(prefix+'-result').innerHTML='<p class="eyebrow">'+esc(a.name)+' · '+esc(r.side)+' · 1:3</p><div class="lt-stats"><span>ENTRY<strong>'+fmt(r.entry)+'</strong></span><span>STOP<strong>'+fmt(r.stop)+'</strong></span><span>MATHEMATICAL TARGET<strong>'+fmt(r.target)+'</strong></span><span>RISK / CONTRACT<strong>'+fmt(r.unitRisk)+'</strong></span><span>REWARD / CONTRACT<strong>'+fmt(r.unitReward)+'</strong></span><span>CONTRACTS IN RISK BUDGET<strong>'+r.contracts+'</strong></span></div><p class="hint">'+esc(r.notes)+' '+esc(curr)+'; NOT a live execution price or guaranteed trading opportunity.</p>';
 }catch(error){$(prefix+'-result').textContent=error.message;}});
}
function init(){initSegment('FOREX','fx');initSegment('COMMODITY','cmd');}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();