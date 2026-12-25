// Loads the results, words for each state, small helpers.
const S = {}; // S.apis: [name, host, link, description, category, auth, state, http code, last answer, days, usual ms, failing since, calls the api itself]
const N=0,HOST=1,URL_=2,DESC=3,CAT=4,AUTH=5,ST=6,CODE=7,KIND=8,DAYS=9,MS=10,SINCE=11,DIRECT=12;
const UP=0,SHUT=1,MISSED=2,DEAD=3,SLOW=4,DOWN=5,NEW=6;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n.toLocaleString('en-US');
function rng(str){let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
  return()=>{h+=0x6D2B79F5;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const link=a=>/^https?:\/\//.test(a[URL_])?a[URL_]:'https://'+a[HOST];
const day=s=>new Date(s*1000).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
// What the last call got, in plain words
function saw(a){
  if(!a[KIND])return 'Not called yet';
  if(a[KIND]==='n')return 'No answer';
  if(a[KIND]==='x')return 'Silent to us, but it answered someone else’s test';
  return ({o:'Answered',r:'Answered, but refused a visitor',g:'Page is gone',b:'Server broke'}[a[KIND]])+(a[CODE]?' ('+a[CODE]+')':'');
}
const keyWords=a=>a[AUTH]===0?'No key needed':(a[AUTH]===1?'Needs a key':'Needs a sign-in')+', so we only know it answers';
// one mark a day, oldest first
const MARK={1:'1',2:'2',s:'s','~':'t',0:'0','-':'n'};
const days=a=>{const h=a[DAYS].slice(-30),n=[...h].filter(c=>c!=='-');return n.length?`<span class="wk" role="img" aria-label="Answered on ${n.filter(c=>c!=='0').length} of ${n.length} days it was called">`+[...h].map(c=>`<i class="w${MARK[c]||'n'}"></i>`).join('')+'</span>':'None yet'};
function find(q,max=7){q=q.trim().toLowerCase();if(!q)return[];
  const r=[];S.apis.forEach((a,i)=>{const n=a[N].toLowerCase();
    const p=n===q?0:n.startsWith(q)?1:n.includes(q)?2:a[HOST].includes(q)?3:q.length>2&&a[DESC].toLowerCase().includes(q)?4:9;
    if(p<9)r.push([p,n.length,i])});
  return r.sort((x,y)=>x[0]-y[0]||x[1]-y[1]).slice(0,max).map(x=>x[2])}
// A search box with a list under it. pick(i) gets the index of the chosen API.
function searchBox(form,pick){
  const inp=$('input',form),ul=$('ul',form);let hits=[],at=0;
  const draw=()=>{hits=find(inp.value);at=0;ul.hidden=!inp.value.trim();
    ul.innerHTML=hits.map((i,k)=>`<li><button type="button" data-i="${i}" class="${k?'':'on'}"><b>${esc(S.apis[i][N])}</b><span>${esc(S.cats[S.apis[i][CAT]])}</span></button></li>`).join('')||'<li class="none">Not in the list yet</li>'};
  const go=i=>{inp.value=S.apis[i][N];ul.hidden=true;inp.blur();pick(i)};
  inp.addEventListener('input',draw);inp.addEventListener('focus',()=>{inp.select();if(inp.value)draw()});
  inp.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+hits.length)%(hits.length||1);$$('button',ul).forEach((b,k)=>b.classList.toggle('on',k===at))}
    if(e.key==='Escape'){ul.hidden=true}});
  form.addEventListener('submit',e=>{e.preventDefault();if(!hits.length)draw();if(hits.length)go(hits[at])});
  ul.addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)});
  document.addEventListener('pointerdown',e=>{if(!form.contains(e.target))ul.hidden=true});
}
const SHORT={'Authentication & Authorization':'Logins','Cloud Storage & File Sharing':'Cloud storage','Continuous Integration':'CI','Documents & Productivity':'Docs','Open Source Projects':'Open source','Currency Exchange':'Currency','Data Validation':'Validation','Science & Math':'Science','Sports & Fitness':'Sports','Games & Comics':'Games','Food & Drink':'Food','Art & Design':'Art','Machine Learning':'ML','Transportation':'Transport','Text Analysis':'Text','URL Shorteners':'Short links','Cryptocurrency':'Crypto','Photography':'Photos','Environment':'Nature','Entertainment':'Fun','Dictionaries':'Words','Geocoding':'Maps','Government':'Government','Anti-Malware':'Antivirus'};
const short=c=>SHORT[S.cats[c]]||S.cats[c];
