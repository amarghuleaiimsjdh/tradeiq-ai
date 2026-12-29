const {test}=require('node:test');const assert=require('node:assert/strict');const S=require('../assets/scanner-core.js');
const now=new Date('2026-12-29T04:05:00Z'); // 09:35 IST
const base={symbol:'RELIANCE',day:'2026-12-29',minute:570,price:101,orHigh:100,orLow:98,vwap:99.8,prevClose:99,rvol:2,source:'TEST'};
test('9:35 is inside Indian morning review',()=>{const x=S.clockIST(now);assert.equal(x.hhmm,'09:35');assert.equal(x.day,'2026-12-29');});
test('LONG uses 1:3 with stop below entry',()=>{const x=S.analyse(base,{now,newsBias:'positive'});assert.equal(x.side,'BUY');assert.equal(x.ready,true);assert.ok(Math.abs((x.target-x.entry)/(x.entry-x.stop)-3)<1e-9);});
test('SHORT uses 1:3 with stop above entry',()=>{const x=S.analyse({...base,price:97,vwap:98.2,prevClose:98.4},{now,newsBias:'negative'});assert.equal(x.side,'SHORT');assert.equal(x.ready,true);assert.ok(Math.abs((x.entry-x.target)/(x.stop-x.entry)-3)<1e-9);});
test('unverified headlines block readiness',()=>{const x=S.analyse(base,{now});assert.equal(x.ready,false);assert.ok(x.flags.some(y=>y.includes('News')));});
test('stale bars block readiness',()=>{const x=S.analyse({...base,day:'2026-12-28'},{now,newsBias:'positive'});assert.equal(x.ready,false);});
test('no breakout returns WAIT',()=>{assert.equal(S.analyse({...base,price:99,prevClose:98.5},{now}).side,'WAIT');});
test('CSV bars create actual OR and volume weighted VWAP',()=>{const text='Symbol,Datetime,Open,High,Low,Close,Volume\nRELIANCE,2026-12-29 09:15,99,100,98,99,1000\nRELIANCE,2026-12-29 09:20,99,100,98,99.5,1300\nRELIANCE,2026-12-29 09:25,99.5,100,98.5,99,1200\nRELIANCE,2026-12-29 09:30,99.8,101.2,99.5,101,2000';
const x=S.fromBars('RELIANCE',S.parseSessionCSV(text).RELIANCE,[{date:'2026-12-28',close:99}]);assert.equal(x.orHigh,100);assert.equal(x.orLow,98);assert.equal(x.prevClose,99);assert.ok(x.vwap>98&&x.vwap<102);});
test('malformed OHLC rejected',()=>{assert.throws(()=>S.parseSessionCSV('Symbol,Datetime,Open,High,Low,Close,Volume\nRELIANCE,2026-12-29 09:15,100,90,98,99,100\nRELIANCE,2026-12-29 09:20,99,100,98,99,100\nRELIANCE,2026-12-29 09:25,99,100,98,99,100\nRELIANCE,2026-12-29 09:30,99,100,98,99,100'),/Invalid OHLCV/);});
test('risk too wide blocks intraday shortlist',()=>{const x=S.analyse({...base,price:108},{now,newsBias:'positive'});assert.equal(x.ready,false);});

test('NSE stock scanner accepts fresh data at noon IST',()=>{
 const midday=new Date('2026-12-29T06:35:00Z'); // 12:05 IST
 const r=S.analyse({...base,minute:720},{now:midday,newsBias:'positive'});
 assert.equal(r.ready,true);assert.equal(r.side,'BUY');
});
test('NSE stock scanner accepts an afternoon candidate while the exchange is open',()=>{
 const afternoon=new Date('2026-12-29T09:35:00Z'); // 15:05 IST
 const r=S.analyse({...base,minute:900},{now:afternoon,newsBias:'positive'});
 assert.equal(r.ready,true);
});
test('after NSE regular close, no newly trade-ready signals are shown',()=>{
 const afterClose=new Date('2026-12-29T10:01:00Z'); // 15:31 IST
 const r=S.analyse({...base,minute:925},{now:afterClose,newsBias:'positive'});
 assert.equal(r.ready,false);
});

test('a started but unfinished exchange 5-minute bar cannot trigger a trade-ready setup',()=>{
 const early=new Date('2026-12-29T04:01:00Z'); // 09:31 IST
 const x=S.analyse({...base,source:'APPROVED 5-MIN FEED · exchange provider'},{now:early,newsBias:'positive'});
 assert.equal(x.ready,false);
});
test('completed five-minute exchange bar can pass at 09:35 IST',()=>{
 const complete=S.analyse({...base,source:'APPROVED 5-MIN FEED · exchange provider'},{now,newsBias:'positive'});
 assert.equal(complete.ready,true);
});
