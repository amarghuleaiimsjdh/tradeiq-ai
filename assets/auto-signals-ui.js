/* One-click NSE board: no manual price inputs, no fabricated BUY/SELL calls. */
(()=>{'use strict';
const core=window.TradeIQAutoSignals,scanner=window.TradeIQScanner;if(!core)return;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number.isFinite(n)?'₹'+Number(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const pct=n=>Number.isFinite(n)?(n>=0?'+':'')+n.toFixed(2)+'%':'—';
let privateData=null,approvedData=null,newsData=null,working=false,lastChecked=0,active=false;
async function getJSON(path,timeout=9000){const ctrl=new AbortController();const tm=setTimeout(()=>ctrl.abort(),timeout);try{const resp=await fetch(path,{cache:'no-store',signal:ctrl.signal,mode:'cors'});if(!resp.ok)throw Error('Data not available');const data=await resp.json();return data&&typeof data==='object'?data:null;}catch{return null;}finally{clearTimeout(tm);}}
function renderTopSignal(feed){
 const area=$('auto-focus-card');if(!area)return;
 const top=feed?.signals?.[0];const status=feed?.connected;
 if(!status||!top){
  const reason=status?'No stock passes current session breakout, volume and risk checks. NO TRADE is a valid outcome.':'The authorised real-time NSE market feed is not connected. Stock, BUY/SELL, entry, SL and target appear only after verified data arrives.';
  area.innerHTML='<div class="auto-focus-empty"><div class="auto-focus-heading"><span class="auto-focus-indicator">AUTO SIGNAL · 1:3</span><span class="scanner-side wait">'+(status?'NO TRADE':'DATA NOT CONNECTED')+'</span></div><h3>Waiting for a qualifying NSE setup</h3><p>'+esc(reason)+'</p></div>';
  return;
 }
 const buy=top.side==='BUY';
 const chart='https://in.tradingview.com/chart/?symbol='+encodeURIComponent('NSE:'+top.symbol);
 const first=top.headlines[0];
 const news=first?'<a class="text-link" href="'+esc(first.url)+'" target="_blank" rel="noopener noreferrer">'+esc(first.headline)+' ↗</a>':'No independently verified direction from recent headlines';
 const details=[
  ['ENTRY PRICE',money(top.entry),'entry'],['STOP LOSS (SL)',money(top.stop),'stop'],['1:3 TARGET',money(top.target),'target'],['RISK / REWARD','1 : 3','ratio']
 ].map(([label,value,cls])=>'<div class="auto-focus-level '+cls+'"><span>'+label+'</span><strong>'+esc(value)+'</strong></div>').join('');
 const reason=(buy?'Breakout above opening range and VWAP':'Breakdown below opening range and VWAP')+' · '+(top.volumePace===null?'Volume pace not available':'Volume pace '+top.volumePace.toFixed(2)+'×')+' · '+(top.previousClose===null?'Previous close not available':'Previous close '+money(top.previousClose)+' ('+pct(top.changePct)+')');
 area.innerHTML='<div class="auto-focus-confirmed '+(buy?'long':'short')+'">'+
 '<div class="auto-focus-chart"><span class="auto-focus-indicator">TOP TECHNICAL SIGNAL · '+esc(top.observedAt)+'</span><h3>'+esc(top.symbol)+' · NSE</h3><p>'+esc(reason)+'</p><div class="auto-focus-news"><strong>NEWS & CATALYSTS</strong>'+news+'</div>'+
 '<a class="outline-button compact-button" href="'+esc(chart)+'" target="_blank" rel="noopener noreferrer">View '+esc(top.symbol)+' reference chart ↗</a><small class="muted">Provider chart may be delayed and is not the signal data source.</small></div>'+
 '<div class="auto-focus-ticket"><div class="auto-focus-heading"><span class="auto-focus-indicator">ACTIVE TECHNICAL WATCH</span><span class="scanner-side '+(buy?'buy':'short')+'">'+esc(top.side)+'</span></div>'+
 '<h3>'+esc(top.side)+' '+esc(top.symbol)+'</h3>'+details+
 '<div class="auto-focus-score"><strong>TECHNICAL CONDITIONS PASSED</strong><span>'+top.score+'/100 checklist score · NOT win probability</span></div>'+
 '<p class="auto-focus-risk">Price action and volume checked against completed candles. '+(top.newsVerified?'News source externally checked.':'News direction is not verified.')+' Verify market liquidity, exact fill, slippage and stop execution with your broker before acting.</p></div></div>';
}
function statusLine(){
 const state=$('auto-signal-status'),summary=$('auto-signal-summary'),source=$('auto-signal-source'),button=$('auto-signal-check');
 if(!state||!summary||!source)return;
 const now=new Date();
 const privateR=core.parsePrivate(privateData,now),publicR=core.parseApproved(approvedData,scanner,now);
 const data=core.finalList({privateResult:privateR,approvedResult:publicR,news:newsData,now});
 renderTopSignal(data);
 const t=core.timeIST(now);
 let connected=data.connected,isOpen=data.isTradingHour;
 state.textContent=connected?'● PRIVATE/AUTHORISED DATA CONNECTED':'● MARKET DATA NOT CONNECTED';
 state.className='scanner-side '+(connected?'buy':'wait');
 summary.textContent=connected?(data.signals.length?data.signals.length+' of 5 qualified technical setups · BUY/SHORT & 1:3 price levels':'Data connected · NO QUALIFYING TRADE NOW'):'NO LIVE NSE TRADE SIGNALS — PRICE FEED REQUIRED';
 source.textContent=connected?'Source: '+data.source+' · Updated '+new Date(data.updatedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'})+' IST · '+t.date+' IST':'One-time authorised Groww/API connection required. Headlines and TradingView widgets are NOT executable NSE price data.';
 $('auto-signal-clock').textContent=t.date+' IST';
 const table=$('auto-signal-rows');if(!table)return;
 if(!connected){
  table.innerHTML='<tr><td colspan="9" class="auto-empty"><strong>Live prices not connected — no BUY/SELL, entry, SL or target will be invented.</strong><p>The scanner code is ready. Activate a licensed broker feed once to populate this table with actual 5-minute NSE quotes. First post-opening-bar setup is usually available after 09:35 IST.</p></td></tr>';
 }else if(!data.signals.length){
  table.innerHTML='<tr><td colspan="9" class="auto-empty"><strong>NO TRADE — no setup passes all current risk and price checks.</strong><p>Verified prices are connected, but we do not force five signals each day. This is normal and safer than guessing.</p></td></tr>';
 }else{
  table.innerHTML=data.signals.map((s,i)=>{
   const isBuy=s.side==='BUY';
   const key='SIGNAL '+(i+1);
   const move=s.previousClose===null?'Previous close unavailable':('Previous close '+money(s.previousClose)+' · Change '+pct(s.changePct));
   const orText=s.openingRange?('OR '+money(s.openingRange.low)+'–'+money(s.openingRange.high)):'Opening range from verified candle';
   const explanation=(isBuy?'Above opening-range high, VWAP & prev close':'Below opening-range low, VWAP & prev close')+' · Relative volume '+(s.volumePace===null?'unavailable':s.volumePace.toFixed(2)+'×')+' · '+s.score+'/100 technical ranking (NOT win probability)';
   const first=s.headlines[0];const companyNews=first?'<a class="text-link" href="'+esc(first.url)+'" target="_blank" rel="noopener noreferrer">'+esc(first.headline)+' ↗</a>':'No verified recent article for this symbol';
   return '<tr><td><small class="auto-rank">'+key+'</small><strong>'+esc(s.symbol)+'</strong><small class="muted">'+esc(s.source)+'</small></td><td><span class="scanner-side '+(isBuy?'buy':'short')+'">'+esc(s.side)+'</span><small class="auto-unverified">'+(s.newsVerified?'NEWS SOURCE CHECKED':'NEWS DIRECTION UNVERIFIED')+'</small></td>'+
     '<td class="scanner-number">'+money(s.entry)+'</td><td class="scanner-number">'+money(s.stop)+'</td><td class="scanner-number">'+money(s.target)+'</td>'+
     '<td><b>1:3</b><small class="muted">Risk '+s.riskPct.toFixed(2)+'%</small></td><td><small>'+esc(move)+'</small></td>'+
     '<td class="auto-reason"><small>'+esc(orText)+'</small><small>VWAP '+money(s.vwap)+'</small><small>'+esc(explanation)+'</small><small class="muted">Observed '+esc(s.observedAt)+'</small></td>'+
     '<td class="auto-reason"><small>'+companyNews+'</small><small class="muted">Headlines give context; they do not prove direction.</small></td></tr>';
  }).join('');
 }
 if(button){button.disabled=working;button.textContent=working?'Checking…':'Refresh signals ↻';}
 $('auto-signal-substatus').textContent=!isOpen?'Outside 09:35–15:30 IST regular equity window; old signals are hidden.':!connected?'Broker data required; no automated price levels can appear.':data.signals.length?'TECHNICAL WATCH ONLY — verify broker executions, news, volatility and risk. No advice or profit guarantee.':'NO TRADE is an acceptable outcome. Next refresh follows the market-data source.';
}
async function refresh(){
 if(working)return;working=true;lastChecked=Date.now();statusLine();
 const now=Date.now();
 const [p,a,n]=await Promise.all([getJSON('http://127.0.0.1:8765/feed?t='+now,4500),getJSON('data/scanner-feed.json?t='+now,7000),getJSON('data/news.json?t='+now,7000)]);
 privateData=p;approvedData=a;newsData=n;
 working=false;statusLine();
}
function setup(){
 if(!$('auto-signal-rows'))return;
 const refreshBtn=$('auto-signal-check');if(refreshBtn)refreshBtn.addEventListener('click',refresh);
 statusLine();refresh();
 window.addEventListener('focus',()=>{statusLine();if(Date.now()-lastChecked>20000)refresh();});
 setInterval(()=>{statusLine();if(Date.now()-lastChecked>=60000)refresh();},15000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();