/* Long-term watchlist: user-supplied historical and financial inputs only. */
(()=>{'use strict';const E=window.TradeIQLongTerm;if(!E)return;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=2)=>Number.isFinite(v)?Number(v).toLocaleString('en-IN',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
let fundamentals={};
function history(){try{const h=JSON.parse(localStorage.getItem('tradeiq-history-v1')||'{}');return h&&typeof h==='object'?h:{}}catch{return {};}}
function load(){try{const f=JSON.parse(localStorage.getItem('tradeiq-longterm-fundamentals-v1')||'{}');if(f&&typeof f==='object'&&!Array.isArray(f)){for(const symbol of E.SYMBOLS){if(f[symbol]&&typeof f[symbol]==='object')fundamentals[symbol]=f[symbol];}}}catch{}}
function save(){try{localStorage.setItem('tradeiq-longterm-fundamentals-v1',JSON.stringify(fundamentals));return true}catch{return false;}}
function stockLink(symbol){return 'https://www.google.com/search?q='+encodeURIComponent(symbol+' company NSE investor relations quarterly annual results');}
function render(){
 const h=history(),ranked=E.rank(h,fundamentals),best=ranked.find(x=>x.ready);
 const card=$('lt-focus');
 if(best){const r=best;const d=r.metrics;
 card.innerHTML='<p class="eyebrow">TOP RESEARCH CANDIDATE · CHECKLIST PASSED</p><h2>'+esc(r.symbol)+' <span class="lt-grade">'+r.score+'/100</span></h2><p>Based on the latest locally supplied history and verified-by-user company data. This is not a guaranteed winner or advice to purchase.</p><div class="lt-stats"><span>OBSERVED CLOSE<strong>₹'+fmt(r.close)+'</strong></span><span>SUPPORT / ILLUSTRATIVE STOP<strong>₹'+fmt(r.stop)+'</strong></span><span>MATHEMATICAL 1:3<strong>₹'+fmt(r.target)+'</strong></span><span>HISTORICAL SMA200<strong>₹'+fmt(r.sma200)+'</strong></span><span>ROE<strong>'+fmt(d.roe,1)+'%</strong></span><span>DEBT/EQUITY<strong>'+fmt(d.de,2)+'</strong></span></div><p class="hint">Last historical close: '+esc(r.sourceDate)+' · Source financial date: '+esc(r.fundamentalsDate)+'. Price-distance target is not a price forecast.</p>';
 }else card.innerHTML='<p class="eyebrow">LONG-TERM STOCK OF THE DAY · DATA CHECK</p><h2>No verified long-term focus stock</h2><p>To identify a research candidate, import 200+ recent daily sessions per NSE stock using <a href="#research" class="text-link">Stock research</a>, then record verified financial statements below. No artificial stock names or future returns are produced.</p>';
 $('lt-status').textContent=(best?'Research-ready: '+ranked.filter(x=>x.ready).length+' stocks':'No fully verified candidates')+' · 12 NSE symbols assessed';
 $('lt-results').innerHTML=ranked.map((r,i)=>'<tr><td><strong>#'+(i+1)+' '+esc(r.symbol)+'</strong></td><td><b>'+r.score+'/100</b></td><td>'+esc(r.ready?'RESEARCH-READY':'REVIEW')+'</td><td>'+ (r.close===null?'—':'₹'+fmt(r.close))+'</td><td>'+esc(r.sourceDate||'—')+'</td><td><span class="lt-explain">'+esc(r.ready?'Trend + financial checklist aligned':r.issues.slice(0,3).join(' · '))+'</span></td><td><a href="'+stockLink(r.symbol)+'" target="_blank" rel="noopener noreferrer" class="text-link">Company filings ↗</a></td></tr>').join('');
}
function populate(){const symbol=$('lt-symbol').value,f=fundamentals[symbol];for(const key of ['pe','roe','de','salesGrowth','profitGrowth','fcf'])$('lt-'+key).value=f?.[key]??'';$('lt-source').value=f?.source||'';$('lt-date').value=f?.asOf||'';$('lt-verify').checked=false;}
function init(){if(!$('lt-results'))return;load();$('lt-symbol').innerHTML=E.SYMBOLS.map(s=>'<option value="'+s+'">'+s+'</option>').join('');
 $('lt-symbol').addEventListener('change',populate);populate();render();
 $('lt-form').addEventListener('submit',e=>{e.preventDefault();
  const symbol=$('lt-symbol').value;let f={asOf:$('lt-date').value,source:$('lt-source').value.trim(),verified:$('lt-verify').checked};
  for(const key of ['pe','roe','de','salesGrowth','profitGrowth','fcf']){const v=$('lt-'+key).value;if(v===''){ $('lt-feedback').textContent='All six financial metrics are required.';return;}f[key]=Number(v);}
  if(!f.verified){$('lt-feedback').textContent='Please verify the original company filing before saving.';return;}
  if(!/^https:\/\/[a-z0-9.-]+(?:\/|$)/i.test(f.source)){$('lt-feedback').textContent='Provide an HTTPS financial statement/source link.';return;}
  if(!f.asOf){$('lt-feedback').textContent='Enter the financial statement reporting date.';return;}
  fundamentals[symbol]=f;const ok=save();render();$('lt-feedback').textContent=ok?'Saved '+symbol+' figures in this browser. Check the candidate ranking above.':'Browser storage blocked; this session is temporary.';});
 $('lt-refresh').addEventListener('click',()=>{render();$('lt-feedback').textContent='Re-read imported historical prices and saved financial input.';});
 window.addEventListener('hashchange',()=>{if(location.hash==='#longterm')render();});
 window.addEventListener('focus',()=>{if(location.hash==='#longterm')render();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();