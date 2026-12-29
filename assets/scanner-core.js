/* TradeIQ intraday analysis - no price feeds, no brokerage, no claimed probabilities. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TradeIQScanner=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const WATCH=['RELIANCE','TCS','HDFCBANK','ICICIBANK','INFY','SBIN','BHARTIARTL','ITC','LT','AXISBANK','WIPRO','MARUTI'];
function configureUniverse(symbols){
 if(!Array.isArray(symbols)||symbols.length<10||symbols.length>900)throw Error('Invalid NSE universe');
 const valid=[...new Set(symbols.filter(s=>typeof s==='string'&&/^[A-Z0-9&._-]{2,30}$/.test(s)))];
 if(valid.length<10)throw Error('Valid symbol universe is too small');
 WATCH.splice(0,WATCH.length,...valid);
 return WATCH.length;
}
const nf=n=>Number.isFinite(Number(n))?Number(n):NaN;
function csvFields(line){let out=[],s='',quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){s+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){out.push(s.trim());s='';}else s+=c;}if(quoted)throw Error('Unclosed CSV quote');out.push(s.trim());return out;}
function clockIST(date=new Date()){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));return {day:v.year+'-'+v.month+'-'+v.day,minute:Number(v.hour)*60+Number(v.minute),hhmm:v.hour+':'+v.minute};}
function parseSessionCSV(input){
 if(typeof input!=='string'||input.length>1500000)throw Error('Use a CSV below 1.5 MB');
 const lines=input.replace(/^\uFEFF/,'').replace(/\r/g,'').split('\n').filter(x=>x.trim());if(lines.length<5||lines.length>6000)throw Error('CSV needs a header and at least four 5-minute bars');
 const head=csvFields(lines.shift()).map(x=>x.toLowerCase().replace(/[^a-z]/g,''));
 const find=k=>{const i=head.indexOf(k);if(i<0)throw Error('Required column missing: '+k);return i;};
 const positions=Object.fromEntries(['symbol','datetime','open','high','low','close','volume'].map(x=>[x,find(x)]));
 const prevIndex=head.indexOf('prevclose');
 const bySymbol={},seen=new Set();
 for(const line of lines){const f=csvFields(line);const symbol=(f[positions.symbol]||'').toUpperCase(),stamp=(f[positions.datetime]||'').replace('T',' ');
  if(!WATCH.includes(symbol))continue;
  const match=/^(\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2})$/.exec(stamp);if(!match)throw Error('Datetime must be YYYY-MM-DD HH:MM (IST)');
  const d=new Date(match[1]+'T00:00:00Z');if(Number.isNaN(d.valueOf())||d.toISOString().slice(0,10)!==match[1])throw Error('Invalid session date');
  const minute=Number(match[2])*60+Number(match[3]);if(minute<555||minute>925||minute%5!==0)throw Error('Bars must start 09:15–15:25 IST on 5-minute boundaries');
  const [o,h,l,c,v]=['open','high','low','close','volume'].map(k=>Number(f[positions[k]]));
  if(![o,h,l,c,v].every(Number.isFinite)||Math.min(o,h,l,c)<=0||v<0||h<Math.max(o,c,l)||l>Math.min(o,c,h))throw Error('Invalid OHLCV for '+symbol);
  const key=symbol+'|'+stamp;if(seen.has(key))throw Error('Duplicate bar '+key);seen.add(key);
  const previous=prevIndex>=0&&f[prevIndex]!==''?Number(f[prevIndex]):NaN;
  if(prevIndex>=0&&f[prevIndex]!==''&&(!Number.isFinite(previous)||previous<=0))throw Error('Invalid PrevClose for '+symbol);
  (bySymbol[symbol]??=[]).push({day:match[1],minute,open:o,high:h,low:l,close:c,volume:v,prevClose:previous});
 }
 for(const [symbol,bars] of Object.entries(bySymbol)){bars.sort((a,b)=>a.day.localeCompare(b.day)||a.minute-b.minute);const day=bars[bars.length-1].day;bySymbol[symbol]=bars.filter(b=>b.day===day);if(bySymbol[symbol].length<4)delete bySymbol[symbol];}
 return bySymbol;
}
function fromBars(symbol,bars,history){
 if(!WATCH.includes(symbol)||!Array.isArray(bars)||bars.length<4)return null;
 const start=bars.filter(b=>b.minute>=555&&b.minute<570),later=bars.filter(b=>b.minute>=570&&b.minute<=925);
 if(start.length<3||later.length<1)return null;
 const orHigh=Math.max(...start.map(b=>b.high)),orLow=Math.min(...start.map(b=>b.low));
 const seen=new Set(bars.map(b=>b.minute));if(![555,560,565].every(x=>seen.has(x)))return null;
 const vol=bars.reduce((a,b)=>a+b.volume,0);if(vol<=0)return null;
 const vwap=bars.reduce((sum,b)=>sum+((b.high+b.low+b.close)/3)*b.volume,0)/vol;
 const latest=later[later.length-1];
 const prev=Array.isArray(history)?history.filter(x=>x.date<latest.day).slice(-1)[0]:null;
 const earlyVol=start.reduce((a,b)=>a+b.volume,0)/3;
 const recentVol=later.slice(-3).reduce((a,b)=>a+b.volume,0)/Math.min(3,later.length);
 return {symbol,day:latest.day,minute:latest.minute,price:latest.close,orHigh,orLow,vwap,prevClose:prev?Number(prev.close):(Number.isFinite(latest.prevClose)?latest.prevClose:NaN),rvol:earlyVol>0?recentVol/earlyVol:NaN,source:'5-MIN CSV · VOLUME PACE',bars:bars.length};
}
function dailyStats(raw){
 if(!Array.isArray(raw)||raw.length<20)return null;
 const arr=raw.map(x=>({close:nf(x.close),high:nf(x.high),low:nf(x.low),date:x.date}));if(arr.some(x=>![x.close,x.high,x.low].every(Number.isFinite)))return null;
 const avg=n=>arr.slice(-n).reduce((a,b)=>a+b.close,0)/n;
 return {sma20:avg(20),sma50:arr.length>=50?avg(50):null,priorResistance:Math.max(...arr.slice(-20).map(x=>x.high)),priorSupport:Math.min(...arr.slice(-20).map(x=>x.low))};
}
function analyse(snapshot,context={}){
 if(!snapshot||!WATCH.includes(snapshot.symbol))throw Error('Choose a supported NSE symbol');
 const {symbol,day,minute}=snapshot;
 const price=nf(snapshot.price),orHigh=nf(snapshot.orHigh),orLow=nf(snapshot.orLow),vwap=nf(snapshot.vwap),prevClose=nf(snapshot.prevClose),rvol=nf(snapshot.rvol);
 if(![price,orHigh,orLow,vwap,prevClose,rvol].every(Number.isFinite)||Math.min(price,orHigh,orLow,vwap,prevClose)<=0||rvol<0||orHigh<=orLow)throw Error(symbol+': need valid current price, opening range, VWAP, previous close and relative volume');
 const now=clockIST(context.now||new Date()),age=(now.minute-minute),weekday=new Date(now.day+'T12:00:00Z').getUTCDay(),during=weekday>0&&weekday<6&&now.minute>=570&&now.minute<930;
 const candleBased=/5-MIN|FEED/i.test(String(snapshot.source||''));
 const completed=!candleBased||now.minute>=minute+5;
 const fresh=day===now.day&&age>=0&&age<=10&&minute>=570&&minute<=925&&completed;
 const news=(context.newsBias||'unchecked').toLowerCase();
 const market=(context.marketBias||'neutral').toLowerCase();
 const stats=dailyStats(context.daily);
 let side='WAIT',reason='Price has not confirmed an opening-range breakout';
 if(price>orHigh&&price>vwap&&price>prevClose)side='BUY';
 else if(price<orLow&&price<vwap&&price<prevClose)side='SHORT';
 if(side==='WAIT')return {symbol,side,score:0,ready:false,day,minute,reason,price,source:snapshot.source||'MANUAL'};
 const isLong=side==='BUY',stop=isLong?Math.min(orHigh,vwap):Math.max(orLow,vwap);
 const risk=Math.abs(price-stop),target=isLong?price+3*risk:price-3*risk,riskPct=100*risk/price;
 const flags=[];
 if(!fresh)flags.push('Current-session data must be no older than 10 minutes during NSE hours');
 if(rvol<1.2)flags.push('Relative volume below 1.2x');
 if(riskPct>1.5||riskPct<0.05)flags.push('Stop distance outside 0.05–1.5% guardrail');
 if(!Number.isFinite(target)||target<=0)flags.push('Invalid 1:3 target');
 if(news==='unchecked')flags.push('News direction not verified');
 if((news==='positive'&&!isLong)||(news==='negative'&&isLong))flags.push('News conflicts with setup');
 if(stats){
  if(isLong&&stats.priorResistance>price&&target>stats.priorResistance)flags.push('Historical resistance before 1:3 target');
  if(!isLong&&stats.priorSupport<price&&target<stats.priorSupport)flags.push('Historical support before 1:3 target');
 }
 const trendAligned=stats&&stats.sma50!==null&&(isLong?(price>stats.sma20&&stats.sma20>stats.sma50):(price<stats.sma20&&stats.sma20<stats.sma50));
 let score=30;
 score+=Math.min(15,Math.max(0,(rvol-1)*12));
 score+=Math.min(10,Math.abs(price/prevClose-1)*450);
 score+=Math.min(10,Math.abs(price/(isLong?orHigh:orLow)-1)*1000);
 if(trendAligned)score+=20;else if(stats&&((isLong&&price>stats.sma20)||(!isLong&&price<stats.sma20)))score+=10;
 if((market==='bullish'&&isLong)||(market==='bearish'&&!isLong))score+=5;
 if((news==='positive'&&isLong)||(news==='negative'&&!isLong))score+=10;
 if(fresh)score+=5;
 return {symbol,side,score:Math.min(100,Math.round(score)),ready:flags.length===0&&during,flags,day,minute,price,entry:price,stop,target,riskPct,ratio:3,source:snapshot.source||'MANUAL',rvol,news,trendAligned:!!trendAligned,reason:flags.length?flags.join(' · '):'Checklist passed; monitor execution and slippage'};
}
function rank(snapshots,context={}){const result=[];for(const snapshot of Object.values(snapshots||{})){try{result.push(analyse(snapshot,{...context,newsBias:context.newsBySymbol?.[snapshot.symbol]||'unchecked',daily:context.dailyBySymbol?.[snapshot.symbol]}));}catch(e){result.push({symbol:String(snapshot.symbol||'?'),side:'WAIT',score:0,ready:false,reason:e.message});}}return result.sort((a,b)=>Number(b.ready)-Number(a.ready)||b.score-a.score);}
return {WATCH,configureUniverse,clockIST,parseSessionCSV,fromBars,dailyStats,analyse,rank};
});
