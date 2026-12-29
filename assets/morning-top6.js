/* TradeIQ AI: morning NSE Top 6 is a WATCHLIST, never a prediction or guaranteed trade. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TradeIQMorningSix=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const BASELINE=['RELIANCE','HDFCBANK','ICICIBANK','SBIN','INFY','TCS','BHARTIARTL','LT','AXISBANK','ITC','MARUTI','WIPRO'];
const MAX_NEWS_MS=36*3600000,MAX_FEED_MS=24*3600000;
function recent(iso,nowMs,maxAge){const when=Date.parse(iso||'');return Number.isFinite(when)&&when>=nowMs-maxAge&&when<=nowMs+60000;}
function safeStory(x,nowMs){return !!(x&&typeof x.headline==='string'&&x.headline.trim()&&typeof x.publisher==='string'&&typeof x.url==='string'&&x.url.startsWith('https://news.google.com/')&&recent(x.published_at,nowMs,MAX_NEWS_MS));}
function build({universe=[],news=null,ranked=[],now=new Date(),count=6}={}){
 const when=now instanceof Date?now:new Date(now),time=when.getTime();
 if(!Number.isFinite(time))throw Error('Invalid reference date');
 const max=Math.max(1,Math.min(6,Math.floor(Number(count)||6)));
 const available=[...new Set((Array.isArray(universe)?universe:[]).filter(x=>typeof x==='string'&&/^[A-Z0-9&._-]{2,30}$/.test(x)))];
 if(!available.length)available.push(...BASELINE);
 const allowed=new Set(available);
 const feedRecent=!!(news&&news.status!=='unavailable'&&recent(news.generated_at,time,MAX_FEED_MS));
 const items=feedRecent&&news.items_by_symbol&&typeof news.items_by_symbol==='object'?news.items_by_symbol:{};
 const qualified=(Array.isArray(ranked)?ranked:[]).filter(x=>x&&allowed.has(x.symbol)&&x.ready===true&&['BUY','SHORT'].includes(x.side)&&Number.isFinite(Number(x.entry))&&Number.isFinite(Number(x.stop))&&Number.isFinite(Number(x.target))).map(x=>({...x}));
 const readyBySym=new Map(qualified.map(x=>[x.symbol,x]));
 const candidates=new Map();
 // Only symbols with actual recent headlines and/or independently verified scan may earn priority.
 for(const symbol of available){
   const seen=new Set(),list=[];
   const stories=Array.isArray(items[symbol])?items[symbol].slice(0,6):[];
   for(const s of stories){if(!safeStory(s,time))continue;const k=s.url;if(seen.has(k))continue;seen.add(k);list.push({headline:s.headline.slice(0,170),publisher:s.publisher.slice(0,70),url:s.url,published_at:s.published_at});}
   list.sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
   const reports=list.slice(0,3),publishers=new Set(reports.map(x=>x.publisher.toLowerCase()));
   const recentHours=reports.length?(time-Date.parse(reports[0].published_at))/3600000:Infinity;
   const activityScore=reports.length*15+publishers.size*5+(recentHours<=6?12:recentHours<=18?6:0);
   candidates.set(symbol,{symbol,headlines:reports,headlineCount:reports.length,activityScore,scan:readyBySym.get(symbol)||null,source:'NEWS WATCH'});
 }
 const first=[...candidates.values()].filter(x=>x.scan).sort((a,b)=>b.scan.score-a.scan.score||b.activityScore-a.activityScore||a.symbol.localeCompare(b.symbol));
 const second=[...candidates.values()].filter(x=>!x.scan&&x.headlineCount>0).sort((a,b)=>b.activityScore-a.activityScore||a.symbol.localeCompare(b.symbol));
 const third=BASELINE.filter(s=>allowed.has(s)).map(s=>candidates.get(s)).filter(Boolean);
 const fourth=[...candidates.values()].sort((a,b)=>a.symbol.localeCompare(b.symbol));
 const chosen=[],added=new Set();
 for(const seq of [first,second,third,fourth])for(const x of seq){if(chosen.length>=max)break;if(!x||added.has(x.symbol))continue;added.add(x.symbol);chosen.push({...x,status:x.scan?'VERIFIED TECHNICAL SETUP':x.headlineCount?'NEWS WATCH · PRICE UNVERIFIED':'BASE WATCH · NO VERIFIED CATALYST',side:x.scan?.side||'WAIT',entry:x.scan?.entry??null,stop:x.scan?.stop??null,target:x.scan?.target??null,score:x.scan?.score??null});}
 return {items:chosen,market_data_connected:chosen.some(x=>!!x.scan),news_fresh:feedRecent,news_generated_at:feedRecent?news.generated_at:null,qualified_count:first.length,headline_candidates:second.length,universe_count:available.length,
 note:'Top 6 is a priority research watchlist only. Headline frequency does not establish bullish/bearish direction or the probability of profit. Live NSE price and 09:15-09:30 opening-range confirmation require authorised market data.'};
}
return {BASELINE,build};
});