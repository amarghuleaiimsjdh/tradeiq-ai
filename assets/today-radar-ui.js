/* One-day sourced news watchlist, distinct from live broker-confirmed signals. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const day=Object.fromEntries(parts.map(x=>[x.type,x.value]));
const nowDay=day.year+'-'+day.month+'-'+day.day;
function status(text){const dest=$('daily-radar-status');if(dest)dest.textContent=text;}
async function load(){
 const tbody=$('daily-radar-rows'),panel=$('daily-radar-desk');
 if(!tbody||!panel)return;
 try{
  const response=await fetch('data/today-radar.json?t='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw Error('report unavailable');
  const data=await response.json();
  if(data.date_ist!==nowDay){panel.hidden=true;return;}
  if(!Array.isArray(data.stocks)||data.stocks.length!==5||new Set(data.stocks.map(x=>x.symbol)).size!==5)throw Error('invalid NSE news shortlist');
  const allowed=new Set(['YESBANK','BHEL','TEJASNET','IRFC','ICICIBANK']);
  if(!data.stocks.every(x=>allowed.has(x.symbol)&&x.entry===null&&x.stop===null&&x.target===null))throw Error('unverified trade information');
  status(data.date_ist+' · NEWS / DELAYED PRICE RESEARCH · NO VERIFIED LIVE 1:3 LEVELS');
  tbody.innerHTML=data.stocks.map(x=>{
   const d=x.watch_direction==='BUY WATCH'?'buy':x.watch_direction==='SHORT WATCH'?'short':'wait';
   const quote=typeof x.observed_price==='number'&&x.observed_at_ist?'<span class="radar-quote">₹'+x.observed_price.toLocaleString('en-IN',{maximumFractionDigits:2,minimumFractionDigits:2})+'</span><small>'+esc(x.observed_at_ist.slice(11))+' IST · delayed</small>':'—';
   const move=typeof x.observed_change_pct==='number'?(x.observed_change_pct>=0?'+':'')+x.observed_change_pct.toFixed(2)+'%':'—';
   const url=x.news_source_url?.startsWith('https://')?x.news_source_url:'https://www.nseindia.com/';
   const purl=x.price_source_url?.startsWith('https://')?x.price_source_url:null;
   return '<tr>'+
     '<td><strong>'+esc(x.symbol)+'</strong><small>'+esc(x.name)+'</small></td>'+
     '<td><span class="scanner-side '+d+'">'+esc(x.watch_direction)+'</span></td>'+
     '<td class="radar-catalyst">'+esc(x.news)+'<small>'+esc(x.bias_explanation)+'</small></td>'+
     '<td>'+quote+(purl?'<small><a href="'+esc(purl)+'" target="_blank" rel="noopener noreferrer" class="text-link">Check quoted source ↗</a></small>':'')+'</td>'+
     '<td>'+esc(move)+'</td>'+
     '<td class="scanner-number">—</td><td class="scanner-number">—</td><td class="scanner-number">—</td>'+
     '<td><a class="text-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">31 Dec news ↗</a></td></tr>';
  }).join('');
 }catch(e){status('31 Dec NSE news summary could not be validated');tbody.innerHTML='<tr><td colspan="9">No verified news snapshot: '+esc(e.message)+'</td></tr>';}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();
})();