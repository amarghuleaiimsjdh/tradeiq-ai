/* TradeIQ long-term research engine: deterministic, no market-feed claims. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TradeIQLongTerm=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const SYMBOLS=['RELIANCE','TCS','HDFCBANK','ICICIBANK','INFY','SBIN','BHARTIARTL','ITC','LT','AXISBANK','WIPRO','MARUTI'];
const CALENDAR_DAYS_MAX=14, FUNDAMENTALS_DAYS_MAX=210;
function mean(values){return values.reduce((a,v)=>a+v,0)/values.length;}
function daysBetween(day,now){const date=new Date(day+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==day)return Infinity;return Math.floor((Date.parse(now+'T00:00:00Z')-date.valueOf())/86400000);}
function currentIST(now=new Date()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const d=Object.fromEntries(p.map(x=>[x.type,x.value]));return d.year+'-'+d.month+'-'+d.day;}
function evaluate(symbol,raw,fund,options={}){
 if(!SYMBOLS.includes(symbol))throw Error('Unknown NSE watchlist stock');
 const date=options.today||currentIST(options.now||new Date());
 const result={symbol,status:'DATA NEEDED',ready:false,score:0,issues:[],close:null,stop:null,target:null,sourceDate:null,fundamentalsDate:null,ratio:3};
 if(!Array.isArray(raw)||raw.length<200){result.issues.push('Need 200+ sessions of authorized historical daily OHLC');return result;}
 const bars=raw;for(let i=0;i<bars.length;i++){const b=bars[i];if(!b||!Number.isFinite(Number(b.close))||Number(b.close)<=0||!Number.isFinite(Number(b.low))||Number(b.low)<=0||!Number.isFinite(Number(b.high))||Number(b.high)<Number(b.close)||Number(b.high)<Number(b.low)|| (i&&b.date<=bars[i-1].date)){result.issues.push('Invalid historical OHLC data');return result;}}
 const last=bars[bars.length-1];result.close=Number(last.close);result.sourceDate=last.date;
 const age=daysBetween(last.date,date);if(age<0||age>CALENDAR_DAYS_MAX)result.issues.push('Daily close is stale / future dated');
 const c=bars.map(b=>Number(b.close)),sma50=mean(c.slice(-50)),sma200=mean(c.slice(-200));
 const r12=bars.length>=252?100*(c[c.length-1]/c[c.length-252]-1):null;
 const support=Math.min(...bars.slice(-50).map(b=>Number(b.low)));
 const risk=result.close-support;result.sma50=sma50;result.sma200=sma200;result.change12mo=r12;result.support50=support;
 if(result.close<=sma50||sma50<=sma200)result.issues.push('Trend not aligned above SMA50 > SMA200');
 if(!(risk>0&&risk/result.close<=0.25&&risk/result.close>=0.01))result.issues.push('50-session support is not a sensible 1–25% risk distance');
 else{result.stop=support;result.target=result.close+3*risk;result.riskPct=100*risk/result.close;}
 if(!fund||typeof fund!=='object'){result.issues.push('Company financials not entered / source not checked');}
 else{
  const fields=['pe','roe','de','salesGrowth','profitGrowth','fcf'];
  const data=Object.fromEntries(fields.map(k=>[k,Number(fund[k])]));
  if(fields.some(k=>fund[k]===''||fund[k]===undefined||fund[k]===null||!Number.isFinite(data[k])))result.issues.push('PE, ROE, debt/equity, sales growth, profit growth and free cash flow all required');
  else if(data.pe<=0||data.pe>500||data.de<0||data.de>30||Math.abs(data.roe)>300||Math.abs(data.salesGrowth)>500||Math.abs(data.profitGrowth)>1000||Math.abs(data.fcf)>1e15)result.issues.push('Financial figures outside verification guardrails');
  else{
   result.metrics=data;
   if(data.pe>45)result.issues.push('P/E above 45; compare against industry before relying on valuation');
   if(data.roe<12)result.issues.push('ROE below 12% research threshold');
   if(data.de>1.5)result.issues.push('Debt/equity above 1.5 research threshold');
   if(data.salesGrowth<=0||data.profitGrowth<=0)result.issues.push('Sales or profit growth not positive');
   if(data.fcf<=0)result.issues.push('Free cash flow not positive');
  }
  const fundDate=typeof fund.asOf==='string'?fund.asOf:'',fAge=daysBetween(fundDate,date);
  result.fundamentalsDate=fundDate||null;
  if(fAge<0||fAge>FUNDAMENTALS_DAYS_MAX)result.issues.push('Financial statements older than about 7 months or unverified date');
  if(!/^https:\/\/[a-z0-9.-]+(?:\/|$)/i.test(String(fund.source||'')))result.issues.push('Verify financial statements with an HTTPS source URL');
  if(fund.verified!==true)result.issues.push('Explicit financial-source verification is required');
 }
 let score=0;
 if(result.close>sma200)score+=12;
 if(result.close>sma50)score+=12;
 if(sma50>sma200)score+=16;
 if(age>=0&&age<=CALENDAR_DAYS_MAX)score+=10;
 if(result.metrics){const d=result.metrics;if(d.pe>0&&d.pe<=45)score+=10;if(d.roe>=12)score+=12;if(d.de<=1.5)score+=10;if(d.salesGrowth>0&&d.profitGrowth>0)score+=10;if(d.fcf>0)score+=8;}
 result.score=Math.max(0,Math.min(100,score));
 result.ready=result.issues.length===0;result.status=result.ready?'RESEARCH-READY':'REVIEW / DATA NEEDED';
 return result;
}
function rank(history,fundamentals,options={}){return SYMBOLS.map(symbol=>evaluate(symbol,history?.[symbol],fundamentals?.[symbol],options)).sort((a,b)=>Number(b.ready)-Number(a.ready)||b.score-a.score||a.symbol.localeCompare(b.symbol));}
return {SYMBOLS,currentIST,daysBetween,evaluate,rank};
});