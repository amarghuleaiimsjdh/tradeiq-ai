/* TradeIQ AI auto signals: only authenticated, dated and coherent prices. No fake examples. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TradeIQAutoSignals=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const SOURCE='Groww personal account · private localhost only';
function timeIST(now=new Date()){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);const d=Object.fromEntries(p.map(x=>[x.type,x.value]));return {day:d.year+'-'+d.month+'-'+d.day,minute:Number(d.hour)*60+Number(d.minute),date:d.year+'-'+d.month+'-'+d.day+' '+d.hour+':'+d.minute};}
function freshIso(iso,now,maxAgeMs){const a=Date.parse(iso||'');return Number.isFinite(a)&&a<=now+60000&&now-a>=0&&now-a<=maxAgeMs;}
function validated(signal,now=new Date()){
 if(!signal||!['BUY','SHORT'].includes(signal.side)||!String(signal.symbol||'').match(/^[A-Z0-9&._-]{2,30}$/)||signal.status!=='TECHNICAL_WATCH_NEWS_UNVERIFIED')return null;
 const n=Object.fromEntries(['entry','stop','target','score','previous_close','volume_pace','risk_pct','opening_range_high','opening_range_low','vwap'].map(x=>[x,Number(signal[x])]));
 if(['entry','stop','target','score'].some(x=>!Number.isFinite(n[x])||n[x]<=0))return null;
 if(!(n.score<=100&&n.score>=1))return null;
 const isBuy=signal.side==='BUY',distance=Math.abs(n.entry-n.stop),rr=Math.abs(n.target-n.entry)/distance;
 if(!(distance>0&&Math.abs(rr-3)<=0.07&&distance/n.entry>=.0005&&distance/n.entry<=.015))return null;
 if(isBuy&&!(n.stop<n.entry&&n.target>n.entry)||!isBuy&&!(n.stop>n.entry&&n.target<n.entry))return null;
 const day=timeIST(now),candle=String(signal.observed_at||signal.last_completed_candle||'');
 const m=/^(\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2}) IST$/.exec(candle);
 if(!m||m[1]!==day.day)return null;
 const slot=Number(m[2])*60+Number(m[3]);
 if(slot<570||slot>925||slot%5!==0||day.minute<slot+5||day.minute>slot+15)return null;
 if(day.minute<575||day.minute>=930)return null;
 const prior=Number.isFinite(n.previous_close)&&n.previous_close>0?n.previous_close:null;
 const previousChange=prior?100*(n.entry/prior-1):null;
 const range=Number.isFinite(n.opening_range_high)&&Number.isFinite(n.opening_range_low)&&n.opening_range_high>n.opening_range_low?
  {high:n.opening_range_high,low:n.opening_range_low}:null;
 const vwap=Number.isFinite(n.vwap)&&n.vwap>0?n.vwap:null;
 return {symbol:signal.symbol,side:signal.side,entry:n.entry,stop:n.stop,target:n.target,score:n.score,ratio:3,observedAt:candle,previousClose:prior,changePct:previousChange,volumePace:Number.isFinite(n.volume_pace)?n.volume_pace:null,riskPct:100*distance/n.entry,openingRange:range,vwap,source:'GROWW · PRIVATE',dataVerified:true,newsVerified:false,newsSource:null};
}
function parsePrivate(feed,now=new Date()){
 const clock=now.getTime(),date=timeIST(now);
 if(!feed||feed.private_session!==true||feed.source!==SOURCE||!['local_private','no_qualified_setup'].includes(feed.status)||!freshIso(feed.generated_at,clock,10*60000)||String(feed.as_of_ist||'').slice(0,10)!==date.day||!Array.isArray(feed.signals)||feed.signals.length>5)return {connected:false,reason:'Private Groww market-data bridge is not running or not fresh.',signals:[]};
 const valid=feed.signals.map(s=>validated(s,now)).filter(Boolean).sort((a,b)=>b.score-a.score||a.symbol.localeCompare(b.symbol));
 return {connected:true,reason:valid.length?'Fresh 5-minute price/volume setup candidates':'Connected; no qualifying 1:3 setup in the latest completed bars.',signals:valid,source:SOURCE,generatedAt:feed.generated_at,scanned:Number(feed.scanned)||0};
}
function parseApproved(input,scanner,now=new Date()){
 if(!input||input.status!=='ok'||input.market_data_rights_confirmed!==true||!input.source||!freshIso(input.generated_at,now.getTime(),9*60000)||!input.bars_by_symbol||!input.previous_closes||!scanner)return {connected:false,reason:'No approved publishable NSE market-data feed.',signals:[]};
 const result=[],day=timeIST(now).day;let checked=0;
 for(const [symbol,raw]of Object.entries(input.bars_by_symbol)){
  if(result.length>150)break;
  if(!Array.isArray(raw)||raw.length<4||raw.length>90||!scanner.WATCH.includes(symbol))continue;
  const prior=Number(input.previous_closes[symbol]);if(!(prior>0))continue;
  try{
   const bars=raw.map(b=>({day:String(b.day),minute:Number(b.minute),open:Number(b.open),high:Number(b.high),low:Number(b.low),close:Number(b.close),volume:Number(b.volume)}));
   if(bars.some(b=>b.day!==day||!Number.isInteger(b.minute)||b.minute<555||b.minute>925||b.minute%5!==0||![b.open,b.high,b.low,b.close,b.volume].every(Number.isFinite)||Math.min(b.open,b.high,b.low,b.close)<=0||b.volume<0||b.high<Math.max(b.open,b.low,b.close)||b.low>Math.min(b.open,b.high,b.close)))continue;
   bars.sort((a,b)=>a.minute-b.minute);
   if(new Set(bars.map(b=>b.minute)).size!==bars.length)continue;
   bars[bars.length-1].prevClose=prior;
   const snapshot=scanner.fromBars(symbol,bars,[]);if(!snapshot)continue;
   snapshot.prevClose=prior;snapshot.source='APPROVED 5-MIN FEED';
   const check=input.news_checks?.[symbol];
   const verified=check&&['positive','negative','neutral'].includes(check.bias)&&typeof check.source_url==='string'&&check.source_url.startsWith('https://')&&freshIso(check.checked_at,now.getTime(),36*3600000);
   const analysed=scanner.analyse(snapshot,{now,newsBias:verified?check.bias:'unchecked'});
   if(analysed.side==='WAIT'||!Number.isFinite(analysed.entry)||!Number.isFinite(analysed.target))continue;
   const otherFlags=(analysed.flags||[]).filter(x=>x!=='News direction not verified');
   if(otherFlags.length)continue;
   checked++;
   result.push({symbol,side:analysed.side,entry:analysed.entry,stop:analysed.stop,target:analysed.target,score:analysed.score,ratio:3,
    observedAt:day+' '+String(Math.floor(snapshot.minute/60)).padStart(2,'0')+':'+String(snapshot.minute%60).padStart(2,'0')+' IST',previousClose:prior,changePct:100*(snapshot.price/prior-1),volumePace:snapshot.rvol,riskPct:analysed.riskPct,openingRange:{high:snapshot.orHigh,low:snapshot.orLow},vwap:snapshot.vwap,source:'APPROVED NSE FEED',dataVerified:true,newsVerified:!!verified,newsSource:verified?check.source_url:null});
  }catch{continue;}
 }
 result.sort((a,b)=>b.score-a.score||a.symbol.localeCompare(b.symbol));
 return {connected:true,reason:result.length?'Approved market-data setups available':'Approved feed connected, but no qualifying setup passed.',signals:result.slice(0,5),source:input.source,generatedAt:input.generated_at,scanned:checked};
}
function sourceHeadlines(news,symbol,now=new Date()){
 if(!news||!freshIso(news.generated_at,now.getTime(),24*3600000))return [];
 return (Array.isArray(news.items_by_symbol?.[symbol])?news.items_by_symbol[symbol]:[])
 .filter(x=>typeof x?.headline==='string'&&typeof x.url==='string'&&x.url.startsWith('https://news.google.com/')&&freshIso(x.published_at,now.getTime(),36*3600000))
 .slice(0,2).map(x=>({headline:x.headline.slice(0,160),url:x.url,publisher:String(x.publisher||'Publisher').slice(0,65),publishedAt:x.published_at}));
}
function finalList({privateResult=null,approvedResult=null,news=null,now=new Date()}={}){
 const own=privateResult?.connected?privateResult:null,pub=approvedResult?.connected?approvedResult:null;
 const selected=own&&own.signals?.length?own:pub&&pub.signals?.length?pub:own||pub||null;
 const connected=!!selected,rows=(selected?.signals||[]).slice(0,5).map(s=>({...s,headlines:sourceHeadlines(news,s.symbol,now)}));
 rows.sort((a,b)=>b.score-a.score||b.headlines.length-a.headlines.length||a.symbol.localeCompare(b.symbol));
 return {connected,source:selected?.source||null,updatedAt:selected?.generatedAt||null,reason:selected?.reason||'Live broker data not connected. No automatic 1:3 signal can be issued.',signals:rows,hasNews:rows.some(x=>x.headlines.length>0),isTradingHour:timeIST(now).minute>=575&&timeIST(now).minute<930};
}
return {timeIST,validated,parsePrivate,parseApproved,finalList,sourceHeadlines};
});