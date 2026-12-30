const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../assets/today-five.js');
test('only the intended NSE date qualifies',()=>{const x={date_ist:'2026-12-30',status:'NEWS_WATCH_ONLY',stocks:Array(5).fill({})};assert.equal(T.validateDay(x,new Date('2026-12-30T04:25:00Z')),true);assert.equal(T.validateDay(x,new Date('2026-12-31T04:25:00Z')),false);});
test('unverified prices and missing confirmation refuse to create trade',()=>{assert.throws(()=>T.plan({symbol:'IRFC',side:'BUY',entry:150,stop:149}),/verify/);assert.throws(()=>T.plan({symbol:'IRFC',side:'BUY',entry:'',stop:149,chartChecked:true}),/Enter actual/);});
test('BUY example yields exactly three units reward per unit risk',()=>{const x=T.plan({symbol:'RBLBANK',side:'BUY',entry:100,stop:99.5,chartChecked:true});assert.equal(x.target,101.5);assert.equal(x.riskPct,0.5);assert.equal(x.ratio,3);});
test('SHORT example yields exactly three units reward per unit risk',()=>{const x=T.plan({symbol:'JIOFIN',side:'SHORT',entry:200,stop:201,chartChecked:true});assert.equal(x.target,197);assert.equal(x.ratio,3);});
test('wide stop or inverted risk rejected',()=>{assert.throws(()=>T.plan({symbol:'WAAREEENER',side:'BUY',entry:100,stop:95,chartChecked:true}),/Stop distance/);assert.throws(()=>T.plan({symbol:'INDIGO',side:'SHORT',entry:100,stop:99,chartChecked:true}),/SHORT stop/);});
test('unknown symbols are excluded from five-stock report',()=>{assert.throws(()=>T.plan({symbol:'TCS',side:'BUY',entry:100,stop:99,chartChecked:true}),/five reviewed/);});
