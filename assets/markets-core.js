/* Pure forex & commodity risk math. Price labels are reference/chart symbols, not broker contract metadata. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TradeIQMarkets=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const ASSETS=[
 {key:'EURUSD',name:'EUR / USD (global reference)',market:'FOREX',chart:'FX:EURUSD',unit:'USD per euro · reference only'},
 {key:'GBPUSD',name:'GBP / USD (global reference)',market:'FOREX',chart:'FX:GBPUSD',unit:'USD per pound · reference only'},
 {key:'USDJPY',name:'USD / JPY (global reference)',market:'FOREX',chart:'FX:USDJPY',unit:'JPY per US dollar · reference only'},
 {key:'USDINR',name:'USD / INR',market:'FOREX',chart:'FX_IDC:USDINR',unit:'₹ per US dollar'},
 {key:'EURINR',name:'EUR / INR',market:'FOREX',chart:'FX_IDC:EURINR',unit:'₹ per euro'},
 {key:'GBPINR',name:'GBP / INR',market:'FOREX',chart:'FX_IDC:GBPINR',unit:'₹ per pound'},
 {key:'JPYINR',name:'JPY / INR',market:'FOREX',chart:'FX_IDC:JPYINR',unit:'₹ per yen (check contract quotation)'},
 {key:'GOLD',name:'Gold futures reference',market:'COMMODITY',chart:'MCX:GOLD1!',unit:'₹ (MCX quoted unit; verify)'},
 {key:'SILVER',name:'Silver futures reference',market:'COMMODITY',chart:'MCX:SILVER1!',unit:'₹ (MCX quoted unit; verify)'},
 {key:'CRUDEOIL',name:'Crude oil futures reference',market:'COMMODITY',chart:'MCX:CRUDEOIL1!',unit:'₹ (MCX quoted unit; verify)'},
 {key:'NATURALGAS',name:'Natural gas futures reference',market:'COMMODITY',chart:'MCX:NATURALGAS1!',unit:'₹ (MCX quoted unit; verify)'},
 {key:'COPPER',name:'Copper futures reference',market:'COMMODITY',chart:'MCX:COPPER1!',unit:'₹ (MCX quoted unit; verify)'}
];
function plan({asset,side,entry,stop,multiplier,riskBudget}){
 const a=ASSETS.find(x=>x.key===asset);if(!a)throw Error('Select a known reference instrument');
 if(!['LONG','SHORT'].includes(side))throw Error('Select LONG or SHORT');
 const e=Number(entry),s=Number(stop),m=Number(multiplier),budget=Number(riskBudget);
 if(![e,s,m,budget].every(Number.isFinite)||e<=0||s<=0||m<=0||budget<=0)throw Error('Enter positive finite entry, stop, contract multiplier and risk budget');
 if(m>100000000||budget>1e12)throw Error('Input is larger than the calculator guardrail');
 if(side==='LONG'&&s>=e||side==='SHORT'&&s<=e)throw Error('LONG needs stop below entry; SHORT needs stop above entry');
 const distance=Math.abs(e-s);if(distance/e>0.25)throw Error('Stop distance over 25% needs a manual independent review');
 const target=side==='LONG'?e+3*distance:e-3*distance;if(target<=0)throw Error('A 1:3 target cannot be below zero');
 const unitRisk=distance*m,unitReward=3*unitRisk,contracts=Math.floor(budget/unitRisk+1e-9);
 return {asset,side,entry:e,stop:s,target,ratio:3,unitRisk,unitReward,contracts,maxIndicativeRisk:contracts*unitRisk,maxIndicativeReward:contracts*unitReward,unit:a.unit,notes:'Illustrative price-distance only. Broker contract lot size, tick value, fees, slippage, FX settlement and margin are not verified.'};
}
return {ASSETS,plan};
});