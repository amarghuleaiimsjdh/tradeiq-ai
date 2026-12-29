const {test}=require('node:test');
const assert=require('node:assert/strict');
const F=require('../assets/forex-scanner-core.js');
const now=new Date('2026-12-29T10:05:00Z');
function makeBars(pair='EURUSD',bull=true){
 const arr=[];
 const start=Date.parse('2026-12-29T08:00:00Z');
 for(let i=0;i<25;i++){
  const base=bull?1.1000-i*0.00001:1.1050+i*0.00001;
  const price=i===24?(bull?1.102:1.102):base;
  arr.push({time:start+i*300000,open:price-.00005,high:price+.0001,low:price-.0001,close:price});
 }
 return arr;
}
test('global FX reference week open Tuesday and closed Saturday',()=>{
 assert.equal(F.spotReferenceOpen(now),true);
 assert.equal(F.spotReferenceOpen(new Date('2026-12-26T12:00:00Z')),false);
});
test('fresh closed EURUSD five-minute candles produce a mathematical 1:3 scenario',()=>{
 const rows=makeBars();
 // Latest candle begins 10:00 UTC, completes 10:05 UTC.
 const s=F.analyse('EURUSD',rows,now);
 assert.equal(s.ready,true);
 assert.equal(s.side,'BUY');
 assert.ok(s.stop<s.entry&&s.target>s.entry);
 assert.ok(Math.abs((s.target-s.entry)/(s.entry-s.stop)-3)<1e-9);
});
test('still-open FX candle is not tradable',()=>{
 assert.equal(F.analyse('EURUSD',makeBars(),new Date('2026-12-29T10:02:00Z')).ready,false);
});
test('FX data over ten minutes old is rejected',()=>{
 assert.equal(F.analyse('EURUSD',makeBars(),new Date('2026-12-29T10:20:00Z')).ready,false);
});
test('FX CSV import accepts dated UTC bars without quote feed',()=>{
 const lines=['Pair,TimeUTC,Open,High,Low,Close'];
 for(let i=0;i<25;i++){
  const d=new Date(Date.parse('2026-12-29T08:00:00Z')+i*300000).toISOString().replace('.000Z','Z');
  lines.push('EURUSD,'+d+',1.10,1.105,1.095,1.101');
 }
 const group=F.parseCSV(lines.join('\n'));
 assert.equal(group.EURUSD.length,25);
});
test('incomplete / incorrectly formatted FX OHLC CSV fails',()=>{
 assert.throws(()=>F.parseCSV('Pair,TimeUTC,Open,High,Low,Close\nEURUSD,2026-12-29T09:30:00,1,2,0.9,1.1'),/least 22/);
});
test('no fake forex signals with no actual data',()=>{
 const result=F.rank({},now);
 assert.ok(result.every(x=>!x.ready));
});
