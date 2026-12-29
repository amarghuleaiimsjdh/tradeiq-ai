/* TradeIQ FX: validated five-minute reference-data scanner, NO licensed live price feed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TradeIQFxScanner=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const PAIRS=['USDINR','EURINR','GBPINR','JPYINR','EURUSD','GBPUSD','USDJPY'];
const MS5=300000;
function spotReferenceOpen(now=new Date()){
 const d=now.getUTCDay(),hour=now.getUTCHours();
 return d===0?hour>=22:d===5?hour<22:d!==6;
}
function parseCSV(text){
 if(typeof text!=='string'||text.length>1600000)throw Error('CSV must be below 1.6 MB');
 const rows=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(rows.length<23||rows.length>13000)throw Error('Provide at least 22 five-minute candle rows');
 const header=rows.shift().split(',').map(x=>x.trim().toLowerCase().replace(/[^a-z]/g,''));
 const col=k=>{const i=header.indexOf(k);if(i<0)throw Error('Missing column '+k);return i;};
 const positions=['pair','timeutc','open','high','low','close'].map(col);
 const byPair={},seen=new Set();
 for(const line of rows){
  if(!line.trim())continue;
  const values=line.split(',').map(x=>x.trim()),pair=(values[positions[0]]||'').toUpperCase();
  if(!PAIRS.includes(pair))continue;
  const timestamp=values[positions[1]],ms=Date.parse(timestamp);
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(timestamp)||!Number.isFinite(ms)||ms%MS5!==0)throw Error('TimeUTC must be valid five-minute ISO time with Z or numeric offset');
  const [open,high,low,close]=positions.slice(2).map(i=>Number(values[i]));
  if(![open,high,low,close].every(Number.isFinite)||Math.min(open,high,low,close)<=0||high<Math.max(open,low,close)||low>Math.min(open,high,close))throw Error('Invalid candle OHLC');
  const key=pair+'|'+ms;if(seen.has(key))throw Error('Duplicate FX candle');seen.add(key);
  (byPair[pair]??=[]).push({time:ms,open,high,low,close});
 }
 for(const bars of Object.values(byPair))bars.sort((a,b)=>a.time-b.time);
 return byPair;
}
function analyse(pair,bars,now=new Date()){
 if(!PAIRS.includes(pair))throw Error('Unsupported FX reference pair');
 const result={pair,side:'WAIT',ready:false,score:0,entry:null,stop:null,target:null,reason:'Verified current five-minute candles required',source:'USER-IMPORTED FX CSV'};
 if(!Array.isArray(bars)||bars.length<22)return result;
 if(!spotReferenceOpen(now)){result.reason='Global FX reference week generally closed (provider hours may differ)';return result;}
 const nowMs=now.getTime(),latest=bars[bars.length-1];
 if(!Number.isFinite(nowMs)||!latest||!Number.isFinite(latest.time)||latest.time+MS5>nowMs||nowMs-(latest.time+MS5)>600000){result.reason='Five-minute candle is incomplete or more than 10 minutes old';return result;}
 if(bars.some((b,i)=>!b||![b.time,b.open,b.high,b.low,b.close].every(Number.isFinite)||b.high<Math.max(b.open,b.close,b.low)||b.low>Math.min(b.open,b.close,b.high)||(i&&b.time<=bars[i-1].time))){result.reason='Candle validation failed';return result;}
 const prior=bars.slice(-21,-1),price=latest.close;
 const hi=Math.max(...prior.map(b=>b.high)),lo=Math.min(...prior.map(b=>b.low));
 const sma=prior.reduce((a,b)=>a+b.close,0)/prior.length;
 const recent=bars.slice(-15),trs=[];
 for(let i=1;i<recent.length;i++){const x=recent[i],prev=recent[i-1].close;trs.push(Math.max(x.high-x.low,Math.abs(x.high-prev),Math.abs(x.low-prev)));}
 const atr=trs.reduce((a,b)=>a+b,0)/trs.length;
 let side=null;
 if(price>hi&&price>sma)side='BUY';
 else if(price<lo&&price<sma)side='SELL';
 if(!side){result.reason='No 20-bar high/low breakout with trend agreement';return result;}
 if(!(atr>0)){result.reason='ATR unavailable';return result;}
 const risk=1.5*atr,riskPct=100*risk/price;
 const stop=side==='BUY'?price-risk:price+risk;
 const target=side==='BUY'?price+3*risk:price-3*risk;
 if(!(stop>0&&target>0&&riskPct>=0.01&&riskPct<=3)){result.reason='ATR risk distance outside guardrail';return result;}
 const breakout=(side==='BUY'?price-hi:lo-price)/atr;
 return {...result,side,ready:true,entry:price,stop,target,ratio:3,score:Math.min(100,Math.round(50+Math.min(30,breakout*14)+Math.min(20,(Math.abs(price/sma-1)*1200)))),candleTime:new Date(latest.time).toISOString(),riskPct,reason:'20-bar breakout + SMA20 + ATR14; verify live broker quote and local trading permissions'};
}
function rank(group,now=new Date()){return PAIRS.map(pair=>analyse(pair,group?.[pair],now)).sort((a,b)=>Number(b.ready)-Number(a.ready)||b.score-a.score).slice(0,7);}
return {PAIRS,spotReferenceOpen,parseCSV,analyse,rank};
});
