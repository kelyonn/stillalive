// A phone book. Every API is a number, and a red pen has been through it.
const BOOK_START=0;
const Book=(()=>{
let el,view={l:'C'},noKey=false,L=[];
const ln=a=>{const c=a[N][0].normalize('NFD')[0].toUpperCase();return/[A-Z]/.test(c)?c:'#'};
const key='<svg class="ky" viewBox="0 0 20 10" role="img" aria-label="needs a key"><path d="M5 0a5 5 0 1 0 4.6 7H13v3h3V7h4V3H9.6A5 5 0 0 0 5 0zm0 3.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z" fill="currentColor"/></svg>';
function strike(a){const r=rng('pen'+a[N]),y=()=>(4+r()*9).toFixed(1);return`<svg class="pen" viewBox="0 0 200 18" preserveAspectRatio="none" aria-hidden="true"><path d="M1 ${y()}C40 ${y()} 90 ${y()} 199 ${y()}${r()<.45?` M196 ${y()}C120 ${y()} 60 ${y()} 4 ${y()}`:''}" vector-effect="non-scaling-stroke"/></svg>`}
const note=a=>a[KIND]==='g'?'gone':a[KIND]==='b'?'broken':'no answer';
const wavy='<svg class="wavy" viewBox="0 0 200 7" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4'+'q5 -5 10 0t10 0'.repeat(10)+'" vector-effect="non-scaling-stroke"/></svg>';
function li(i){const a=S.apis[i],s=a[ST];return`<li class="p${s}"><button type="button" data-i="${i}"><span class="nm2">${esc(a[N])}${a[AUTH]?key:''}</span><i class="dots"></i><span class="no">${s===DEAD?`<em>${note(a)}</em>`:s===DOWN?'<em>not answering</em>':s===MISSED?'<em>missed a call</em>':s===SLOW?'<em>takes ages</em>':s===NEW?'<em>new number</em>':s===SHUT?(a[KIND]==='x'?'blocks our calls':'call refused'):esc(a[HOST])}</span>${s===DEAD?strike(a):s===DOWN?wavy:''}</button></li>`}
const ADS=['inv','dbl','star','plain','thick','slab'];
function ad(c,k){const ids=S.apis.filter(a=>a[CAT]===c),d=ids.filter(a=>a[ST]===DEAD).length;
  return`<li class="ad k${k%4} ${ADS[k%ADS.length]}"><button type="button" data-c="${c}"><small>${['Dial a','Need','Calling all','Look under','Open late for','Ask about'][k%6]}</small><b>${esc(short(c))}</b><span>${ids.length} numbers${d?`, ${d} dead`:', none dead'}</span></button></li>`}
function draw(){
  const ids=S.apis.map((a,i)=>i).filter(i=>!noKey||S.apis[i][AUTH]===0).filter(i=>view.c!=null?S.apis[i][CAT]===view.c:ln(S.apis[i])===view.l).sort((x,y)=>S.apis[x][N].localeCompare(S.apis[y][N],'en',{sensitivity:'base'}));
  const cat=view.c!=null,d=ids.filter(i=>S.apis[i][ST]===DEAD).length,R=rng('ads'+S.day+(cat?view.c:view.l)),cs=S.cats.map((_,i)=>[R(),i]).filter(x=>x[1]!==view.c).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const step=Math.max(17,Math.min(31,Math.floor(ids.length/6))),out=[];let k=0;
  ids.forEach((i,j)=>{if(j%step===Math.floor(step*.45)&&k<8)out.push(ad(cs[k],k++));out.push(li(i))});
  $('.lt',el).textContent=cat?short(view.c):view.l==='#'?'0-9':view.l;$('.lt',el).classList.toggle('w',cat);
  $('.gw',el).innerHTML=ids.length?`<b>${esc(S.apis[ids[0]][N])}</b> to <b>${esc(S.apis[ids.at(-1)][N])}</b>`:'Nobody here without a key';$('.ct',el).textContent=`${ids.length} numbers, ${d} crossed out`;
  $('.list',el).innerHTML=out.join('');$('.pg',el).scrollTop=0;
  $$('.tabs button',el).forEach(b=>b.setAttribute('aria-current',!cat&&b.dataset.l===view.l));
}
const cord=()=>{let d='';for(let t=0;t<=1;t+=.004){const cx=88+560*t,cy=160+170*t-190*t*(1-t)*-.25,a=t*Math.PI*2*21;d+=(d?'L':'M')+(cx+13*Math.sin(a)).toFixed(1)+' '+(cy-15*Math.cos(a)).toFixed(1)}return d};
const SAY=['Picks up','Picks up, then refuses','Missed the last call','Number not in service','Picks up, but takes ages','Not answering','New number, not called yet'];
function open(i,b){const a=S.apis[i],c=$('.card',el);$$('.ring',el).forEach(r=>r.remove());
  b=b||$(`[data-i="${i}"]`,el);if(b)b.insertAdjacentHTML('beforeend','<svg class="ring" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M30 9C80 -1 170 1 193 14C208 26 160 38 95 37C35 37 -2 30 4 18C9 7 60 2 130 5" vector-effect="non-scaling-stroke"/></svg>');
  c.hidden=false;c.className='card s'+a[ST];
  c.innerHTML=`<button type="button" class="x" aria-label="Close">×</button><p class="st">${a[KIND]==='x'?'Answers others, not us':SAY[a[ST]]}</p><h2>${esc(a[N])}</h2><p>${esc(a[DESC])}</p><dl><dt>Last call</dt><dd>${esc(saw(a))}</dd>${a[SINCE]?`<dt>Silent since</dt><dd>${day(a[SINCE])}</dd>`:''}<dt>By day</dt><dd>${days(a)}</dd>${a[MS]?`<dt>Usually takes</dt><dd>${a[MS]<1000?a[MS]+' ms':(a[MS]/1000).toFixed(1)+' s'}</dd>`:''}<dt>Key</dt><dd>${keyWords(a)}</dd><dt>We call</dt><dd>${a[DIRECT]?'The API itself':'The page it lists'}</dd><dt>Under</dt><dd>${esc(S.cats[a[CAT]])}</dd></dl><a href="${esc(link(a))}" target="_blank" rel="noopener">Call ${esc(a[HOST])}</a>`;
  $('.x',c).onclick=()=>{c.hidden=true;$$('.ring',el).forEach(r=>r.remove())}}
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const go=(v,push=true)=>{view=v;$('.card',el).hidden=true;draw();if(push)history.replaceState(null,'','#'+(v.c!=null?slug(S.cats[v.c]):v.l==='#'?'0-9':v.l.toLowerCase()))};
// #b opens a letter, #weather a category
function route(h){h=decodeURIComponent(h.replace('#','')).toLowerCase();const c=S.cats.findIndex(n=>slug(n)===h),l=h==='0-9'?'#':h.toUpperCase();if(c>=0)go({c},false);else if(L.includes(l))go({l},false)}
function init(root){el=root;const c=Object.values(S.count),up=c[UP]+c[SHUT]+c[SLOW],off=c[MISSED]+c[DOWN];
  L=[...new Set(S.apis.map(ln))].sort();
  el.innerHTML=`<header><div class="hd"><p class="wm">stillalive</p><h1>${c[DEAD]?`${fmt(c[DEAD])} number${c[DEAD]===1?' is':'s are'}<br>no longer in service.`:'Every number<br>still works.'}</h1><p>Every free API in the open lists. ${fmt(up)} pick up${off?`, ${fmt(off)} missed the last call`:''}${c[NEW]?` and ${fmt(c[NEW])} are new here`:''}.</p>
  <form class="find" role="search"><label for="bq">Look up an API</label><input id="bq" type="search" autocomplete="off" placeholder="Look someone up"><ul hidden></ul></form></div>
  <svg class="tel" viewBox="0 0 560 330" aria-hidden="true"><path d="M40 78C50 30 150 8 280 8s230 22 240 70c5 26 2 58-10 66-14 9-84 6-98-4-12-9-8-36-14-46-8-12-70-16-118-16s-110 4-118 16c-6 10-2 37-14 46-14 10-84 13-98 4-12-8-15-40-10-66z" style="fill:var(--tel)"/><path d="M62 72c14-28 104-44 218-44s204 16 218 44" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="7" stroke-linecap="round"/><g style="fill:var(--dot)"><circle cx="86" cy="122" r="4"/><circle cx="104" cy="126" r="4"/><circle cx="122" cy="124" r="4"/><circle cx="440" cy="124" r="4"/><circle cx="458" cy="126" r="4"/><circle cx="476" cy="122" r="4"/></g><path d="${cord()}" fill="none" style="stroke:var(--tel)" stroke-width="6" stroke-linecap="round"/></svg></header>
  <div class="bar"><strong class="lt"></strong><span class="gw"></span><span class="ct"></span><label class="nk"><input type="checkbox" id="nk">No key needed</label></div>
  <div class="bd"><div class="pg"><ul class="list"></ul></div><nav class="tabs" aria-label="Letters">${L.map((l,k)=>`<button type="button" class="k${k%4}" data-l="${l}">${l==='#'?'0-9':l}</button>`).join('')}</nav></div><aside class="card" hidden aria-live="polite"></aside>`;
  $('.tabs',el).onclick=e=>{const b=e.target.closest('button');if(b)go({l:b.dataset.l})};
  $('#nk',el).onchange=e=>{noKey=e.target.checked;$('.card',el).hidden=true;draw()};
  $('.list',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c)go({c:+b.dataset.c});else open(+b.dataset.i,b)};
  searchBox($('.find',el),i=>{if(noKey&&S.apis[i][AUTH])noKey=$('#nk',el).checked=false;go({l:ln(S.apis[i])});const b=$(`[data-i="${i}"]`,el);b.scrollIntoView({block:'center'});open(i,b)});
  // a different letter opens the book each day, so nobody is always on page one
  const big=L.filter(l=>S.apis.filter(a=>ln(a)===l).length>60),n=Math.floor(Date.parse(S.day)/864e5);view={l:big[(n*5+BOOK_START)%big.length]};draw();route(location.hash)}
return{init,open,route}
})();
