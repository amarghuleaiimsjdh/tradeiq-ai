const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const js=fs.readFileSync(path.join(root,'assets/scanner-ui.js'),'utf8');
const yaml=fs.readFileSync(path.join(root,'.github/workflows/morning-report.yml'),'utf8');
test('twelve NSE cards render in the static page before JavaScript',()=>{
 const count=(html.match(/<article class="scanner-symbol-card">/g)||[]).length;
 assert.equal(count,12);
 for(const ticker of ['RELIANCE','TCS','HDFCBANK','ICICIBANK','INFY','SBIN','BHARTIARTL','ITC','LT','AXISBANK','WIPRO','MARUTI']){
  assert.ok(html.includes('symbol=NSE%3A'+ticker),ticker+' provider chart is missing');
 }
});
test('intraday home shows symbols, provider quotes and no claim of verified prices',()=>{
 for(const id of ['scanner-symbol-grid','scanner-tv-quotes','scanner-refresh-countdown','scanner-results'])assert.ok(html.includes('id="'+id+'"'));
 assert.match(html,/DATA NEEDED/);
 assert.match(html,/market quotes .* TradingView/i);
});
test('in-browser five-minute refresh is wired to public news fetch and existing research',()=>{
 assert.match(js,/REFRESH_EVERY_MS=5\*60\*1000/);
 assert.match(js,/function fiveMinuteRefresh/);
 assert.match(js,/setInterval\(\(\)=>\{renderRefreshClock\(\)/);
 assert.match(js,/refreshNews\(\)/);
 assert.match(js,/embedNseQuotes\(\)/);
});
test('GitHub workflow requests weekday 5-minute news checks, not fake quote data',()=>{
 assert.match(yaml,/- cron: '\*\/5 4 \* \* 1-5'/);
 assert.match(yaml,/- cron: '0 5 \* \* 1-5'/);
 assert.match(yaml,/python scripts\/fetch_news.py/);
});
