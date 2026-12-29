const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const js=fs.readFileSync(path.join(root,'assets/scanner-ui.js'),'utf8');
const yaml=fs.readFileSync(path.join(root,'.github/workflows/morning-report.yml'),'utf8');
const universe=JSON.parse(fs.readFileSync(path.join(root,'data/universe.json'),'utf8'));
const scanner=require('../assets/scanner-core.js');
test('all currently verified NSE index constituents appear in static HTML fallback',()=>{
 const count=(html.match(/<article class="scanner-symbol-card">/g)||[]).length;
 assert.ok(count>=50,'At least 50 NSE ticker cards must pre-render');
 for(const group of ['NIFTY50','BANKNIFTY','NEXT50','MIDCAP50']){
  const names=universe.groups?.[group]||[];
  if(!names.length)continue;
  for(const symbol of names)assert.ok(html.includes('symbol='+encodeURIComponent('NSE:'+symbol)),group+': '+symbol+' missing');
 }
});
test('stock universe includes 50 NIFTY stocks, bank stocks and extras',()=>{
 assert.ok(universe.symbols.length>=500);
 assert.ok(universe.groups.NIFTY500?.length>=500);
 assert.ok(universe.groups.NIFTY50.length>=50);
 assert.ok(universe.groups.BANKNIFTY.length>=10);
 assert.ok(universe.groups.NEXT50.length>=40);
});
test('Top 5 results do not invent prices without a licensed feed',()=>{
 for(const id of ['scanner-five-results','scanner-five-feed-status','scanner-universe-count','scanner-index-filter','scanner-index-search','scanner-symbol-grid','scanner-tv-quotes'])assert.ok(html.includes('id="'+id+'"'));
 const feed=JSON.parse(fs.readFileSync(path.join(root,'data/scanner-feed.json'),'utf8'));
 assert.equal(feed.status,'not_connected');
 assert.equal(feed.market_data_rights_confirmed,false);
 assert.deepEqual(feed.bars_by_symbol,{});
 assert.match(js,/function renderTopFive/);
 assert.match(js,/filter\(x=>x\.ready&&\['BUY','SHORT'\]\.includes\(x\.side\)\)/);
});
test('universe can expand the scanner dynamically without enabling fake trades',()=>{
 const original=scanner.WATCH.slice();
 const expanded=['RELIANCE','INFY','SBIN','HDFCBANK','AXISBANK','LT','TCS','WIPRO','MARUTI','NTPC','POWERGRID','BEL'];
 assert.equal(scanner.configureUniverse(expanded),12);
 assert.ok(scanner.WATCH.includes('BEL'));
 assert.deepEqual(scanner.rank({}),[]);
 scanner.configureUniverse(original);
});
test('five-minute countdown, licensed feed reader and actual data freshness safeguards exist',()=>{
 assert.match(js,/REFRESH_EVERY_MS=5\*60\*1000/);
 assert.match(js,/async function refreshUniverse/);
 assert.match(js,/async function refreshApprovedFeed/);
 assert.match(js,/market_data_rights_confirmed===true/);
 assert.match(js,/dateTimeRecent\(data.generated_at,9\*60000\)/);
 assert.match(js,/function fiveMinuteRefresh/);
 assert.match(js,/setInterval\(\(\)=>\{renderRefreshClock\(\)/);
});
test('weekday news check runs every 5 minutes in morning, not a live quote scraper',()=>{
 assert.match(yaml,/- cron: '\*\/5 4-9 \* \* 1-5'/);
 assert.match(yaml,/- cron: '0 10 \* \* 1-5'/);
 assert.match(yaml,/python scripts\/fetch_news.py/);
});
