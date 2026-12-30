/* Date-bound NSE 1:3 research setup calculator - no live-price claims. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TradeIQTodayFive=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const ALLOWED=new Set(['IRFC','RBLBANK','JIOFIN','WAAREEENER','INDIGO']);
const activeIST=now=>{
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now||new Date());
 const obj=Object.fromEntries(parts.map(x=>[x.type,x.value]));return obj.year+'-'+obj.month+'-'+obj.day;
};
function validateDay(input,now=new Date()){return input&&input.date_ist===activeIST(now)&&input.status==='NEWS_WATCH_ONLY'&&Array.isArray(input.stocks)&&input.stocks.length===5;}
function plan({symbol,side,entry,stop,chartChecked=false}){
 if(!ALLOWED.has(symbol))throw Error('Use one of the five reviewed NSE symbols');
 if(!['BUY','SHORT'].includes(side))throw Error('Select BUY or SHORT');
 if(!chartChecked)throw Error('First verify broker quote, opening range, VWAP and volume');
 if(entry===''||stop===''||entry===undefined||stop===undefined)throw Error('Enter actual broker-observed entry and stop');
 const e=Number(entry),s=Number(stop);
 if(!Number.isFinite(e)||!Number.isFinite(s)||e<=0||s<=0||e>1e7||s>1e7)throw Error('Entry and stop must be positive and realistic');
 if(side==='BUY'&&s>=e)throw Error('BUY stop must be below entry');
 if(side==='SHORT'&&s<=e)throw Error('SHORT stop must be above entry');
 const risk=Math.abs(e-s),riskPct=100*risk/e;
 if(riskPct<0.05||riskPct>1.5)throw Error('Stop distance must be 0.05–1.50% of entry for this intraday checklist; otherwise WAIT');
 const t=side==='BUY'?e+3*risk:e-3*risk;
 if(!Number.isFinite(t)||t<=0)throw Error('Target invalid; no trade');
 return {symbol,side,entry:e,stop:s,target:Math.round(t*100)/100,ratio:3,riskPerShare:risk,riskPct,confirmedByUser:true,note:'Illustrative 1:3 price-distance calculation based on your entered quote/stop. Not independently verified by TradeIQ, a win prediction or an executable order.'};
}
return {ALLOWED,activeIST,validateDay,plan};
});