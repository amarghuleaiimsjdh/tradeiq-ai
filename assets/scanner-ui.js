/* TradeIQ AI morning scanner - personal research, no order execution. */
(()=>{'use strict';
const S=window.TradeIQScanner;if(!S)return;
const $=id=>document.getElementById(id);
const NAMES={RELIANCE:'Reliance Industries',TCS:'Tata Consultancy Services',HDFCBANK:'HDFC Bank',ICICIBANK:'ICICI Bank',INFY:'Infosys',SBIN:'State Bank of India',BHARTIARTL:'Bharti Airtel',ITC:'ITC',LT:'Larsen & Toubro',AXISBANK:'Axis Bank',WIPRO:'Wipro',MARUTI:'Maruti Suzuki'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cash=n=>Number.isFinite(Number(n))?'₹'+Number(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
let snapshots={},newsBySymbol={},marketBias='neutral',newsData=null;
function newsLink(symbol){return 'https://news.google.com/search?q='+encodeURIComponent((NAMES[symbol]||symbol)+' NSE shares news when:1d');}
function dailyHistory(){try{const d=JSON.parse(localStorage.getItem('tradeiq-history-v1')||'{}');return d&&typeof d==='object'?d:{};}catch{return {};}}
function persist(){try{localStorage.setItem('tradeiq-intraday-v2',JSON.stringify({snapshots,newsBySymbol,marketBias}));return true;}catch{setMessage('Browser storage is unavailable; your scan is temporary.',true);return false;}}
function load(){try{const d=JSON.parse(localStorage.getItem('tradeiq-intraday-v2')||'{}');if(d&&typeof d==='object'){for(const [sym,v] of Object.entries(d.snapshots||{})){if(S.WATCH.includes(sym)&&v&&typeof v==='object')snapshots[sym]=v;}for(const [sym,v]of Object.entries(d.newsBySymbol||{})){if(S.WATCH.includes(sym)&&['positive','negative','neutral','unchecked'].includes(v))newsBySymbol[sym]=v;}if(['neutral','bullish','bearish'].includes(d.marketBias))marketBias=d.marketBias;}}catch{/* local storage unavailable */}}
function setMessage(message,error=false){const el=$('scanner-import-message');if(el){el.textContent=message;el.style.color=error?'#ffa1a9':'';}}
function marketClock(){const t=S.clockIST(),weekend=[0,6].includes(new Date(t.day+'T12:00:00Z').getUTCDay()),during=t.minute>=555&&t.minute<930&&!weekend,screenReady=during&&t.minute>=570;const session=$('scanner-session-state');session.textContent=during?'● NSE SESSION OPEN':'◷ NSE REGULAR SESSION CLOSED';session.style.color=during?'#83e8be':'#ebc389';$('scanner-session-note').textContent=screenReady?'Scanning across the trading day; verify fresh completed 5-minute bars.':during?'Opening range forming, 09:15–09:30. First confirmed 09:30 candle closes around 09:35.':'Current IST: '+t.hhmm+'. NSE regular equity hours are 09:15–15:30 on trading days (except exchange holidays).';}
function renderPick(id,item,side){
 const el=$(id);if(!el)return;if(!item){el.innerHTML='<p class="hint">No confirmed '+side+' breakout yet. Import verified 09:30+ prices to rank candidates.</p>';return;}
 const active=item.ready?'CHECKLIST PASSED':'WATCH ONLY · NOT TRADE-READY';
 const values=item.entry?'<div class="scanner-rr"><span>ENTRY '+cash(item.entry)+'</span><span>STOP '+cash(item.stop)+'</span><span>1:3 TARGET '+cash(item.target)+'</span></div>':'';
 el.innerHTML='<h3>'+esc(item.symbol)+' <span class="scanner-score">'+esc(item.score)+'/100</span></h3><p><b>'+esc(active)+'</b> · '+esc(item.source||'Manual input')+'</p>'+values+'<p>'+esc(item.reason||'')+'</p><a class="text-link" href="'+newsLink(item.symbol)+'" target="_blank" rel="noopener noreferrer">Verify '+esc(item.symbol)+' headlines ↗</a>';
}


let universeGroups={STARTER:S.WATCH.slice()},universeStatus='starter_unverified',universeTimestamp=null;
let automaticFeed={status:'not_connected',generated_at:null,source:null},indexMode='ALL',indexSearch='';
let widgetSymbolsKey='';
function nameOf(symbol){return NAMES[symbol]||symbol;}
function filteredUniverse(){
 const group=indexMode==='ALL'?null:(universeGroups[indexMode]||[]);
 const groupSet=group?new Set(group):null;
 const q=indexSearch.trim().toLowerCase();
 return S.WATCH.filter(symbol=>(!groupSet||groupSet.has(symbol))&&(!q||symbol.toLowerCase().includes(q)||nameOf(symbol).toLowerCase().includes(q)));
}
function updateUniverseStatus(){
 const total=S.WATCH.length,listed=filteredUniverse().length;
 const count=$('scanner-universe-count'),size=$('scanner-universe-size'),source=$('scanner-universe-source');
 if(count)count.textContent=listed+' displayed · '+total+' NSE tickers available for research';
 if(size)size.textContent=total+' SYMBOLS';
 if(source)source.textContent=universeStatus==='ok'?'Official NSE index constituents refreshed '+(universeTimestamp?new Date(universeTimestamp).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'}):'recently'):universeStatus==='partial'?'Partial official index membership; check current NSE constituents':universeStatus==='stale'?'Previously verified memberships shown; official update was unavailable':'Starter list only; official index membership not yet verified';
}
async function refreshUniverse(){
 try{
  const response=await fetch('data/universe.json?check='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw Error('No published universe yet');
  const data=await response.json();
  if(!Array.isArray(data.symbols)||data.symbols.length<10||data.symbols.length>900)throw Error('Invalid published universe');
  const names=[],seen=new Set();
  for(const item of data.symbols){
   if(typeof item?.symbol!=='string'||! /^[A-Z0-9&._-]{2,30}$/.test(item.symbol)||seen.has(item.symbol))continue;
   names.push(item.symbol);seen.add(item.symbol);
   if(typeof item.name==='string'&&item.name.length<160)NAMES[item.symbol]=item.name;
  }
  S.configureUniverse(names);
  const sourceGroups=data.groups&&typeof data.groups==='object'?data.groups:{};
  universeGroups=Object.fromEntries(Object.entries(sourceGroups).filter(([group,values])=>typeof group==='string'&&Array.isArray(values)).map(([group,values])=>[group,values.filter(x=>typeof x==='string'&&seen.has(x))]));
  universeStatus=data.status||'starter_unverified';universeTimestamp=data.generated_at||null;
  const nextWidgetSet=(universeGroups.NIFTY50?.length?universeGroups.NIFTY50:S.WATCH).slice(0,25).join(',');
  if(widgetSymbolsKey!==nextWidgetSet)embedNseQuotes();
  const selected=$('scanner-symbol').value;
  $('scanner-symbol').innerHTML=S.WATCH.map(symbol=>'<option value="'+esc(symbol)+'">'+esc(symbol)+' · '+esc(nameOf(symbol))+'</option>').join('');
  if(S.WATCH.includes(selected))$('scanner-symbol').value=selected;
  readCurrentSymbol();
  updateUniverseStatus();
  render();
 }catch(e){
  const el=$('scanner-universe-source');if(el)el.textContent='Official index list unavailable; showing known starter symbols. '+e.message;
 }
}
function dateTimeRecent(iso,maxMilliseconds){const t=Date.parse(iso||'');return Number.isFinite(t)&&t<=Date.now()+60000&&Date.now()-t>=0&&Date.now()-t<=maxMilliseconds;}
async function refreshApprovedFeed(){
 let data;
 try{
  const response=await fetch('data/scanner-feed.json?check='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw Error('Licensed feed not published');
  data=await response.json();
 }catch{data=null;}
 const authenticated=data&&data.status==='ok'&&data.market_data_rights_confirmed===true&&typeof data.source==='string'&&data.source.length>=3&&dateTimeRecent(data.generated_at,9*60000);
 automaticFeed=authenticated?{status:'connected',source:data.source,generated_at:data.generated_at}:{status:'not_connected',source:null,generated_at:null};
 // A previous broker-feed sample may be obsolete; never silently carry it across a refresh.
 for(const [symbol,p] of Object.entries(snapshots)){if(String(p?.source||'').startsWith('APPROVED 5-MIN FEED'))delete snapshots[symbol];}
 if(authenticated&&data.bars_by_symbol&&typeof data.bars_by_symbol==='object'){
  const today=S.clockIST().day;
  const hist=dailyHistory(),limit=S.WATCH.slice(0,900);
  for(const symbol of limit){
   const bars=data.bars_by_symbol[symbol];
   if(!Array.isArray(bars)||bars.length<4||bars.length>90)continue;
   try{
    const validated=bars.map(b=>{
     const x={day:String(b.day||''),minute:Number(b.minute),open:Number(b.open),high:Number(b.high),low:Number(b.low),close:Number(b.close),volume:Number(b.volume)};
     if(x.day!==today||!Number.isInteger(x.minute)||x.minute<555||x.minute>925||x.minute%5!==0)throw Error('Time');
     if(![x.open,x.high,x.low,x.close,x.volume].every(Number.isFinite)||Math.min(x.open,x.high,x.low,x.close)<=0||x.high<Math.max(x.open,x.close,x.low)||x.low>Math.min(x.open,x.close,x.high)||x.volume<0)throw Error('OHLCV');
     return x;
    });
    validated.sort((a,b)=>a.minute-b.minute);
    if(validated.some((v,i)=>i&&v.minute===validated[i-1].minute))continue;
    const approvedClose=Number(data.previous_closes?.[symbol]);
    if(!(approvedClose>0))continue;
    validated[validated.length-1].prevClose=approvedClose;
    const snap=S.fromBars(symbol,validated,hist[symbol]);
    if(!snap)continue;
    if(!Number.isFinite(snap.prevClose)||snap.prevClose<=0)continue;
    // Do not replace an owner's intentional manual snapshot.
    if(snapshots[symbol]?.source==='MANUAL')continue;
    snapshots[symbol]={...snap,source:'APPROVED 5-MIN FEED · '+data.source.slice(0,80)};
    const reviewed=data.news_checks?.[symbol];
    if(reviewed&&['positive','negative','neutral'].includes(reviewed.bias)&&typeof reviewed.source_url==='string'&&/^https:\/\//.test(reviewed.source_url)&&dateTimeRecent(reviewed.checked_at,36*3600000)){
      newsBySymbol[symbol]=reviewed.bias;
    }
   }catch{continue;}
  }
 }
 const status=$('scanner-five-feed-status');
 if(status)status.textContent=automaticFeed.status==='connected'?'AUTHORIZED FEED · CHECK TIMESTAMP':'NO LICENSED 5-MIN FEED';
 render();
}
function renderMorningSix(ranked){
 const engine=window.TradeIQMorningSix,table=$('scanner-six-results');
 if(!engine||!table)return;
 const result=engine.build({universe:S.WATCH,news:newsData,ranked,now:new Date(),count:6});
 const summary=$('scanner-six-summary'),source=$('scanner-six-source'),time=$('scanner-six-timestamp');
 const date=S.clockIST();
 summary.textContent=result.items.length+' NSE stocks prioritised for '+date.day+' · '+result.qualified_count+' verified technical setups · '+result.headline_candidates+' news-watch candidates';
 source.textContent=result.news_fresh?'Headlines recently collected; verify the original publisher. Opening-range data is separate from news.':'Current published news unavailable/stale; base research watchlist shown. Do not read as profit prediction.';
 time.textContent=result.news_fresh?'NEWS REFRESH '+new Date(result.news_generated_at).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST':'NO CURRENT NEWS CHECK';
 table.innerHTML=result.items.map((x,i)=>{
  const isReady=!!x.scan,st=x.status;
  const first=x.headlines[0],headCount=x.headlineCount;
  const rationale=isReady?'Fresh chart+news checklist · '+x.score+'/100 research score':headCount?(headCount+' relevant recent headline'+(headCount===1?'':'s')+' · verify direction'):'Liquid benchmark research watch · no verified catalyst';
  const side=isReady?'<span class="scanner-side '+(x.side==='BUY'?'buy':'short')+'">'+esc(x.side)+'</span>':'<span class="scanner-side wait">WAIT</span>';
  const article=first&&typeof first.url==='string'&&first.url.startsWith('https://news.google.com/')?first.url:newsLink(x.symbol);
  const note=first?'<small class="scanner-six-headline">'+esc(first.headline)+'</small>':'<small class="muted">No attributed recent story</small>';
  return '<tr><td><strong>'+(i+1)+'</strong></td><td><strong>'+esc(x.symbol)+'</strong><small class="muted"> '+esc(nameOf(x.symbol))+'</small></td><td class="scanner-why">'+esc(rationale)+note+'</td>'+
  '<td><span class="scanner-six-status '+(isReady?'confirmed':'unconfirmed')+'">'+esc(isReady?'DATA VERIFIED':'QUOTE NOT CONNECTED')+'</span></td>'+
  '<td>'+side+'</td><td class="scanner-number">'+(isReady?cash(x.entry):'—')+'</td><td class="scanner-number">'+(isReady?cash(x.stop):'—')+'</td><td class="scanner-number">'+(isReady?cash(x.target):'—')+'</td>'+
  '<td><a href="'+esc(article)+'" target="_blank" rel="noopener noreferrer" class="text-link">Read source ↗</a></td></tr>';
 }).join('');
}

function renderTopFive(ranked){
 const privateSignals=verifiedGrowwTechnical(localGrowwSession);
 if(privateSignals.length){
  const table=$('scanner-five-results'),summary=$('scanner-five-summary'),time=$('scanner-five-time'),tag=$('scanner-five-feed-status');
  if(table)table.innerHTML=privateSignals.map((x,i)=>'<tr><td>'+(i+1)+'</td><td><strong>'+esc(x.symbol)+'</strong></td><td><span class="scanner-side '+(x.side==='BUY'?'buy':'short')+'">'+x.side+'</span></td><td class="scanner-number">'+cash(x.entry)+'</td><td class="scanner-number">'+cash(x.stop)+'</td><td class="scanner-number">'+cash(x.target)+'</td><td class="scanner-why"><b>TECHNICAL WATCH</b> · News unverified · '+x.score+'/100 checklist</td></tr>').join('');
  if(summary)summary.textContent=privateSignals.length+' Groww private technical setups · trade calls NOT independently news-verified';
  if(time)time.textContent='Verified private price source; independent news, broker permissions and fill prices MUST be checked. Not a 99.999999% accurate trading system.';
  if(tag)tag.textContent='GROWW PRIVATE · TECHNICAL ONLY';
  return;
 }
 const ready=ranked.filter(x=>x.ready&&['BUY','SHORT'].includes(x.side)).slice(0,5);
 const table=$('scanner-five-results'),summary=$('scanner-five-summary'),time=$('scanner-five-time');
 if(!table)return;
 if(!ready.length){
  table.innerHTML=[1,2,3,4,5].map(i=>'<tr><td>'+i+'</td><td>Awaiting authorised quotes</td><td><span class="scanner-side wait">NO SIGNAL</span></td><td>—</td><td>—</td><td>—</td><td class="scanner-why">Complete current-session candles and independent news checks required.</td></tr>').join('');
  if(summary)summary.textContent='Top 5 unavailable · '+S.WATCH.length+' symbols covered for research';
  if(time)time.textContent=automaticFeed.status==='connected'?'Provider: '+automaticFeed.source+' · missing one or more confirmation checks':'Licensed 5-minute NSE feed not connected. Quotes displayed by third-party widgets cannot be used for automatic calculations.';
  return;
 }
 table.innerHTML=ready.map((x,i)=>'<tr><td>'+(i+1)+'</td><td><strong>'+esc(x.symbol)+'</strong><small class="muted"> '+esc(nameOf(x.symbol))+'</small></td><td><span class="scanner-side '+(x.side==='BUY'?'buy':'short')+'">'+esc(x.side)+'</span></td><td class="scanner-number">'+cash(x.entry)+'</td><td class="scanner-number">'+cash(x.stop)+'</td><td class="scanner-number">'+cash(x.target)+'</td><td>'+x.score+'/100 · <b>CHECKLIST PASSED</b></td></tr>').join('');
 if(summary)summary.textContent=ready.length+' of 5 eligible morning setups · ranked across '+S.WATCH.length+' tracked symbols';
 if(time)time.textContent='Five-minute opening-range breakout checks are reliable only after relevant completed market candles arrive. Scores describe conditions, not probabilities.';
}


/* Groww personal market data is accessible only from a localhost-only companion.
   Never send Groww tokens to the GitHub Pages website or publish client data to a repo. */
const GROWW_PRIVATE_ENDPOINT='http://127.0.0.1:8765/feed';
let localGrowwSession=null,localGrowwCheckedAt=0;
function verifiedGrowwTechnical(feed){
 if(!feed||feed.private_session!==true||feed.source!=='Groww personal account · private localhost only')return [];
 if(!dateTimeRecent(feed.generated_at,10*60000)||!Array.isArray(feed.signals)||feed.signals.length>5)return [];
 const today=S.clockIST().day,day=String(feed.as_of_ist||'').slice(0,10);
 if(day!==today)return [];
 const result=[];
 for(const s of feed.signals){
  if(!s||!S.WATCH.includes(s.symbol)||!['BUY','SHORT'].includes(s.side)||s.status!=='TECHNICAL_WATCH_NEWS_UNVERIFIED')continue;
  const nums=['entry','stop','target','score'].map(k=>Number(s[k]));
  if(nums.some(x=>!Number.isFinite(x)||x<=0))continue;
  const [entry,stop,target,score]=nums,risk=Math.abs(entry-stop);
  if(risk<=0||score>100||risk/entry>0.015)continue;
  if(s.side==='BUY'&&!(stop<entry&&target>entry)||s.side==='SHORT'&&!(stop>entry&&target<entry))continue;
  if(Math.abs(Math.abs(target-entry)/risk-3)>0.06)continue;
  result.push({symbol:s.symbol,side:s.side,entry,stop,target,score});
 }
 return result.sort((a,b)=>b.score-a.score).slice(0,5);
}
async function refreshGrowwBridge(){
 let response=null;
 try{
  const res=await fetch(GROWW_PRIVATE_ENDPOINT,{cache:'no-store',mode:'cors'});
  if(!res.ok)throw Error('Private Groww bridge unavailable');
  response=await res.json();
 }catch{/* Local loopback permissions or bridge not running; keep public dashboard functional. */}
 localGrowwSession=response&&response.private_session===true?response:null;
 localGrowwCheckedAt=Date.now();
 const tag=$('scanner-groww-status'),description=$('scanner-groww-desc'),checked=$('scanner-groww-checked');
 if(tag)tag.textContent=localGrowwSession?'PRIVATE BRIDGE FOUND':'NOT CONNECTED';
 if(description)description.textContent=localGrowwSession?
   (localGrowwSession.status==='initializing'?'Groww private scanner is fetching authorised market candles…':
    (localGrowwSession.scanned||0)+' symbols checked in the private session; '+verifiedGrowwTechnical(localGrowwSession).length+' technical setups available. Read news separately before trading.'):
   'Private Groww feed not connected or unavailable to this browser. No live trading recommendations are generated.';
 if(checked)checked.textContent='Last bridge check '+new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST · local browser only';
 render();
}

const REFRESH_EVERY_MS=5*60*1000;
let lastCheckedAt=0,nextRefreshAt=Date.now()+REFRESH_EVERY_MS,refreshing=false;
function providerChartUrl(symbol){return 'https://in.tradingview.com/chart/?symbol='+encodeURIComponent('NSE:'+symbol);}
function watchlistRows(ranked){
 const dest=$('scanner-symbol-grid');if(!dest)return;
 const found=new Map(ranked.map(x=>[x.symbol,x]));
 const headlines=(newsData&&newsData.items_by_symbol)||{};
 dest.innerHTML=filteredUniverse().map((symbol)=>{
  const candidate=found.get(symbol),stamp=snapshots[symbol];
  const checked=stamp&&stamp.day===S.clockIST().day;
  const signal=candidate&&candidate.ready?candidate.side:candidate&&candidate.side!=='WAIT'?'WATCH ONLY':'NO VERIFIED SIGNAL';
  const kind=candidate&&candidate.ready?(candidate.side==='BUY'?'buy':'short'):'wait';
  const price=checked&&Number.isFinite(Number(stamp.price))?cash(stamp.price):'—';
  const headlinesCount=Array.isArray(headlines[symbol])?headlines[symbol].length:0;
  const last=checked?String(Math.floor(stamp.minute/60)).padStart(2,'0')+':'+String(stamp.minute%60).padStart(2,'0')+' IST':'No verified current-session data';
  return '<article class="scanner-symbol-card"><div class="scanner-symbol-top"><strong>'+esc(symbol)+'</strong><span class="scanner-side '+kind+'">'+esc(signal)+'</span></div>'+
   '<p>'+esc(nameOf(symbol))+'</p><div class="scanner-symbol-price"><b>'+price+'</b><small>'+esc(last)+'</small></div>'+
   '<div class="scanner-symbol-links"><a href="'+providerChartUrl(symbol)+'" target="_blank" rel="noopener noreferrer">Provider chart ↗</a><a href="'+newsLink(symbol)+'" target="_blank" rel="noopener noreferrer">News'+(headlinesCount?' ('+headlinesCount+')':'')+' ↗</a></div></article>';
 }).join('');
}
function renderRefreshClock(){
 const left=Math.max(0,Math.ceil((nextRefreshAt-Date.now())/1000)),minutes=String(Math.floor(left/60)).padStart(2,'0'),seconds=String(left%60).padStart(2,'0');
 const countdown=$('scanner-refresh-countdown');if(countdown)countdown.textContent='Next page check · '+minutes+':'+seconds;
 const time=$('scanner-refresh-time');if(time)time.textContent=lastCheckedAt?'Last browser check: '+new Date(lastCheckedAt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' IST':'Checks automatically every 5 minutes while the tab is open';
}
function embedNseQuotes(){
 const wrap=$('scanner-tv-quotes');if(!wrap)return;
 widgetSymbolsKey=(universeGroups.NIFTY50?.length?universeGroups.NIFTY50:S.WATCH).slice(0,25).join(',');
 wrap.replaceChildren();
 const widget=document.createElement('div');widget.className='tradingview-widget-container';widget.style.cssText='width:100%;height:100%';wrap.appendChild(widget);
 const source=document.createElement('script');source.type='text/javascript';source.async=true;
 source.src='https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js';
 source.textContent=JSON.stringify({width:'100%',height:'100%',symbolsGroups:[{name:'NSE stock watchlist',symbols:(universeGroups.NIFTY50?.length?universeGroups.NIFTY50:S.WATCH).slice(0,25).map(symbol=>({name:'NSE:'+symbol,displayName:symbol}))}],showSymbolLogo:true,isTransparent:true,colorTheme:'dark',locale:'en'});
 source.onerror=()=>{widget.replaceChildren();const p=document.createElement('p');p.className='hint';p.textContent='Third-party market-quotes display unavailable. Individual provider charts remain available on the stock cards.';widget.appendChild(p);};
 widget.appendChild(source);
}
async function fiveMinuteRefresh(){
 if(refreshing)return;
 refreshing=true;
 lastCheckedAt=Date.now();nextRefreshAt=lastCheckedAt+REFRESH_EVERY_MS;
 const status=$('scanner-refresh-status');if(status)status.textContent='Checking latest news and saved stock inputs…';
 renderRefreshClock();render();
 try{await refreshUniverse();await Promise.allSettled([refreshNews(),refreshApprovedFeed(),refreshGrowwBridge()]);}finally{
  refreshing=false;
  const completed=$('scanner-refresh-status');
  if(completed)completed.textContent='5-minute research check complete · '+S.WATCH.length+' stocks visible';
  const hist=dailyHistory(),ranked=S.rank(snapshots,{now:new Date(),marketBias,newsBySymbol,dailyBySymbol:hist});watchlistRows(ranked);
 }
}

function render(){
 marketClock();
 const hist=dailyHistory(),now=new Date(),ranked=S.rank(snapshots,{now,marketBias,newsBySymbol,dailyBySymbol:hist});
 watchlistRows(ranked);
 renderMorningSix(ranked);
 renderTopFive(ranked);
 updateUniverseStatus();
 const buy=ranked.find(x=>x.side==='BUY'&&x.ready)||ranked.find(x=>x.side==='BUY');
 const short=ranked.find(x=>x.side==='SHORT'&&x.ready)||ranked.find(x=>x.side==='SHORT');
 renderPick('scanner-top-buy',buy,'BUY');renderPick('scanner-top-short',short,'SHORT');
 const winner=ranked.find(x=>x.ready&&['BUY','SHORT'].includes(x.side));
 const focus=$('scanner-stock-day');
 if(focus){
   if(!winner){focus.innerHTML='<p><b>No verified Stock of the Day.</b> The expanded NSE research universe has no data-complete, fresh 09:30–10:30 setup. Add current prices, check the source news and verify the broker chart.</p>';}
   else{focus.innerHTML='<h2>'+esc(winner.symbol)+' · '+esc(winner.side)+' <span class="lt-grade">'+winner.score+'/100 setup score</span></h2><p>Highest-ranked checklist-passed candidate from the monitored NSE universe, based only on available verified-by-user inputs. Not a sure winner or a model-estimated probability.</p><div class="scanner-day-kpis"><span>ENTRY <b>'+cash(winner.entry)+'</b></span><span>STOP <b>'+cash(winner.stop)+'</b></span><span>1:3 TARGET <b>'+cash(winner.target)+'</b></span><span>Time '+esc(String(Math.floor(winner.minute/60)).padStart(2,'0')+':'+String(winner.minute%60).padStart(2,'0'))+' IST</span></div>';}
 }
 const good=ranked.filter(x=>x.ready).length;
 $('scanner-price-state').textContent=ranked.length?good+' checklist-passed · '+ranked.length+' studied':'No validated NSE session snapshots';
 $('scanner-last-updated').textContent=ranked.length?'No automated quote feed. Inputs must be no more than 15 minutes old.':'Add broker snapshots or authorized 5-minute CSV to rank.';
 if(!ranked.length){$('scanner-results').innerHTML='<tr><td colspan="8">No verified session price data. Import your own 5-minute OHLCV CSV or complete the quick snapshot form.</td></tr>';return;}
 $('scanner-results').innerHTML=ranked.map((x,index)=>{
  const sign=x.side==='BUY'?'buy':x.side==='SHORT'?'short':'wait';
  const status=x.side==='WAIT'?'WAIT':x.ready?'CHECKLIST PASSED':'WATCH ONLY';
  return '<tr><td><strong>#'+(index+1)+' '+esc(x.symbol)+'</strong><small class="muted"> '+esc(nameOf(x.symbol))+'</small></td>'+
  '<td><span class="scanner-side '+sign+'">'+esc(x.side)+'</span></td>'+
  '<td class="scanner-scorepill">'+esc(x.score)+'/100</td>'+
  '<td class="scanner-number">'+cash(x.entry)+'</td><td class="scanner-number">'+cash(x.stop)+'</td><td class="scanner-number">'+cash(x.target)+'</td>'+
  '<td class="scanner-why"><b>'+esc(status)+'</b> · '+esc(x.reason||'')+'<br><small>'+esc(x.source||'')+'</small></td>'+
  '<td><a class="text-link" target="_blank" rel="noopener noreferrer" href="'+newsLink(x.symbol)+'">Headlines ↗</a></td></tr>';
 }).join('');
}
function timeMinutes(str){const m=/^(\d{2}):(\d{2})$/.exec(str||'');if(!m)throw Error('Enter a valid IST observation time');const n=Number(m[1])*60+Number(m[2]);if(n<570||n>925||n%5!==0)throw Error('Use 5-minute slots between 09:30 and 15:25 IST');return n;}
function readCurrentSymbol(){const s=$('scanner-symbol').value;const p=snapshots[s];if(p&&p.source==='MANUAL'){const fields={price:'price',prevclose:'prevClose',orhigh:'orHigh',orlow:'orLow',vwap:'vwap',rvol:'rvol'};for(const [id,k]of Object.entries(fields))$('scanner-'+id).value=p[k];const h=String(Math.floor(p.minute/60)).padStart(2,'0'),m=String(p.minute%60).padStart(2,'0');$('scanner-time').value=h+':'+m;}
 if(!p||p.source!=='MANUAL'){for(const id of ['price','prevclose','orhigh','orlow','vwap','rvol'])$('scanner-'+id).value='';}
 $('scanner-news-bias').value=newsBySymbol[s]||'unchecked';$('scanner-manual-news').href=newsLink(s);
}
function setupManual(){
 $('scanner-symbol').innerHTML=S.WATCH.map(s=>'<option value="'+s+'">'+s+' · '+esc(nameOf(s))+'</option>').join('');
 $('scanner-market-bias').value=marketBias;
 const clock=S.clockIST();$('scanner-time').value=(clock.minute<570?'09:30':clock.minute>925?'15:25':String(Math.floor(clock.minute/60)).padStart(2,'0')+':'+String(Math.floor(clock.minute%60-Math.floor(clock.minute%5))).padStart(2,'0'));
 $('scanner-symbol').addEventListener('change',readCurrentSymbol);readCurrentSymbol();
 $('scanner-market-bias').addEventListener('change',e=>{marketBias=e.target.value;persist();render();});
 $('scanner-manual-form').addEventListener('submit',e=>{e.preventDefault();try{
   const symbol=$('scanner-symbol').value,clock=S.clockIST(),p={symbol,day:clock.day,minute:timeMinutes($('scanner-time').value),source:'MANUAL',price:Number($('scanner-price').value),prevClose:Number($('scanner-prevclose').value),orHigh:Number($('scanner-orhigh').value),orLow:Number($('scanner-orlow').value),vwap:Number($('scanner-vwap').value),rvol:Number($('scanner-rvol').value)};
   // Validate the entire observed snapshot before replacing the last value.
   S.analyse(p,{now:new Date(),newsBias:$('scanner-news-bias').value,marketBias,daily:dailyHistory()[symbol]});
   snapshots[symbol]=p;newsBySymbol[symbol]=$('scanner-news-bias').value;persist();render();setMessage(symbol+' snapshot assessed from your manual input. Compare entry/stop with your live broker chart.');
 }catch(error){setMessage(error.message,true);}});
 $('scanner-csv').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{
   if(file.size>1500000)throw Error('CSV exceeds 1.5 MB');
   const grouped=S.parseSessionCSV(await file.text());const hist=dailyHistory(),added=[];
   for(const [symbol,bars]of Object.entries(grouped)){const item=S.fromBars(symbol,bars,hist[symbol]);if(item){
    const fallback=snapshots[symbol]?.prevClose;if(!Number.isFinite(item.prevClose)&&Number.isFinite(Number(fallback)))item.prevClose=Number(fallback);
    if(Number.isFinite(item.prevClose)){snapshots[symbol]=item;added.push(symbol);}
   }}
   if(!added.length)throw Error('Need 09:15, 09:20, 09:25 and 09:30+ five-minute bars plus previous close. Include PrevClose or import daily history in Stock research.');
   persist();render();setMessage('Imported '+added.length+' NSE symbols with observed session bars: '+added.join(', ')+'. Validate source freshness.');
 }catch(error){setMessage('CSV not imported: '+error.message,true);}finally{e.target.value='';}});
 $('scanner-template').addEventListener('click',()=>{const text='Symbol,Datetime,Open,High,Low,Close,Volume,PrevClose\n';const blob=new Blob([text],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tradeiq-intraday-5min-blank-template.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 $('scanner-clear').addEventListener('click',()=>{if(!confirm('Clear all stored intraday snapshots and news checks in this browser?'))return;snapshots={};newsBySymbol={};persist();readCurrentSymbol();render();setMessage('Your locally stored morning snapshots have been cleared.');});
 $('scanner-refresh').addEventListener('click',()=>{fiveMinuteRefresh();setMessage('Checked available news and saved price inputs. Broker prices are not fetched automatically.');});
}
async function refreshNews(){
 let response;try{const r=await fetch('data/news.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('News not available');response=await r.json();}catch{response=null;}
 newsData=response;renderNews();render();
}
function renderNews(){
 const el=$('scanner-news-feed'),time=$('scanner-news-time');
 const data=newsData||{},ts=data.generated_at?new Date(data.generated_at):null;
 const age=ts&&Number.isFinite(ts.getTime())?Date.now()-ts.getTime():Infinity;
 time.textContent=age<86400000?'Checked '+ts.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST':'NEWS UNAVAILABLE / STALE';
 const list=[];
 if(data.items_by_symbol&&typeof data.items_by_symbol==='object'){
  for(const symbol of S.WATCH){for(const item of (Array.isArray(data.items_by_symbol[symbol])?data.items_by_symbol[symbol].slice(0,2):[])){
   if(!item||typeof item.url!=='string'||!item.url.startsWith('https://news.google.com/'))continue;
   const pub=Date.parse(item.published_at||''),recent=Number.isFinite(pub)&&Date.now()-pub<36*3600000&&pub<Date.now()+600000;
   if(!recent)continue;list.push({symbol,...item});}}
 }
 list.sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
 if(!list.length){el.innerHTML='<p class="hint">No fresh attributed headlines are available from the automated feed. Browse the source directly; do not assume there is no news.</p><a class="text-link" target="_blank" rel="noopener noreferrer" href="https://news.google.com/search?q=Indian%20NSE%20stocks">Open Google News ↗</a>';return;}
 el.innerHTML=list.slice(0,8).map(a=>'<div class="scanner-news-item"><a target="_blank" rel="noopener noreferrer" href="'+esc(a.url)+'"><span class="news-sym">'+esc(a.symbol)+'</span>'+esc(a.headline||'Read publisher article')+' ↗</a><small>'+esc(a.publisher||'Publisher')+' · '+esc(new Date(a.published_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}))+' IST</small></div>').join('');
}
function init(){if(!$('scanner-results'))return;load();setupManual();if($('scanner-six-refresh'))$('scanner-six-refresh').addEventListener('click',fiveMinuteRefresh);$('scanner-groww-check').addEventListener('click',refreshGrowwBridge);$('scanner-index-filter').addEventListener('change',e=>{indexMode=e.target.value;render();});$('scanner-index-search').addEventListener('input',e=>{indexSearch=e.target.value;render();});embedNseQuotes();render();fiveMinuteRefresh();window.addEventListener('focus',()=>{render();if(Date.now()>=nextRefreshAt)fiveMinuteRefresh();});setInterval(render,60000);setInterval(()=>{renderRefreshClock();if(Date.now()>=nextRefreshAt)fiveMinuteRefresh();},1000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
