{
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const safe=u=>/^https:\/\//i.test(u||'')?u:'';
const D=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date()), fmt=(s,o)=>D(s).toLocaleDateString('en-GB',o), dm=s=>fmt(s,{day:'numeric',month:'short'});
const days=s=>Math.round((D(s)-D(today()))/864e5);
const span=e=>e.approx||(!e.start?'2027 dates not announced':e.end&&e.end!==e.start?fmt(e.start,{weekday:'short',day:'numeric',month:'short'})+' to '+fmt(e.end,{weekday:'short',day:'numeric',month:'short',year:'numeric'}):fmt(e.start,{weekday:'short',day:'numeric',month:'short',year:'numeric'}));
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

// Saved state = base (what the account holds) + queue (edits still to send)
let base=LS.get('hep-base')||{}, queue=LS.get('hep-queue')||{}, col=null, ready=false, busy=false, timer, assets=null, dls=null;
const mine=id=>({...base[id],...queue[id]});
const patch=(id,p)=>{queue[id]={...queue[id],...p};LS.set('hep-queue',queue);clearTimeout(timer);timer=setTimeout(flush,500)};
async function flush(){
 if(!ready||busy)return;busy=true;
 for(const id of Object.keys(queue)){const p=queue[id],doc=mine(id);
  try{await col.doc(id).set(doc);base[id]=doc;if(queue[id]===p)delete queue[id];LS.set('hep-queue',queue);LS.set('hep-base',base);sync('Saved to your Claude account.')}
  catch{sync('Could not reach your account. Changes are kept on this device and will be sent later.');break}}
 busy=false;if(Object.keys(queue).length)timer=setTimeout(flush,4000)}
const sync=t=>$('sync').textContent=t;
const F0={q:'',co:'',rg:'',mo:'',type:'',deal:false};
let S={tab:'events',seg:'up',f:{...F0},open:null};
const TABS=['events','plan','community'];
const all=()=>[...EVENTS,...Object.keys({...base,...queue}).map(id=>({id,m:mine(id)})).filter(x=>x.m.ev&&!x.m.gone).map(x=>({...x.m.ev,id:x.id,custom:true}))];
const find=id=>all().find(e=>e.id===id);
const past=e=>e.start&&!e.approx&&(e.end||e.start)<today();
const been=e=>mine(e.id).status==='been', inPlan=e=>{const m=mine(e.id);return m.status!=='been'&&(!!m.saved||m.status==='going')};
const liveDeals=e=>(e.disc||[]).filter(d=>!d.tip&&(!d.ends||d.ends>=today()));
const byDate=(a,b)=>(a.start||'9').localeCompare(b.start||'9');
let tt;const say=t=>{$('say').textContent=t;$('say').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('say').hidden=true,2600)};
const short=e=>e.approx||(!e.start?'2027, date to be announced':!e.end||e.end===e.start?fmt(e.start,{weekday:'short',day:'numeric',month:'short'}):e.start.slice(0,7)===e.end.slice(0,7)?D(e.start).getDate()+' to '+dm(e.end):dm(e.start)+' to '+dm(e.end));
const pic=e=>e.img?`<img class="pic" loading="lazy" src="img/${e.img}.jpg" alt="">`:`<div class="pic nopic">${esc((e.short||e.name).slice(0,16))}</div>`;
const co=c=>`${LOGO[c]?`<img src="logo/${LOGO[c]}.png" alt="${esc(c)}">`:esc(c)}`;
const heart=e=>`<button class="heart" data-save="${esc(e.id)}" aria-pressed="${inPlan(e)}" aria-label="Save ${esc(e.name)} to my plan"><svg viewBox="0 0 24 24"><path d="M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.500 9C20.500 15 12 20 12 20z"/></svg></button>`;
const card=e=>{const d=liveDeals(e)[0];return`<article class="card"><button class="open" data-open="${esc(e.id)}">${pic(e)}<h3>${esc(e.name)}</h3><p class="meta">${esc(short(e))}${e.city?', '+esc(e.city):''}</p><p>${esc(e.from||'')}</p>${been(e)?'<span class="tag">You’ve been</span>':d?`<span class="tag">${d.ends?'Book by '+dm(d.ends):'Discount available'}</span>`:''}</button>${e.start&&!e.approx?`<div class="date"><b>${D(e.start).getDate()}</b>${fmt(e.start,{month:'short'})}</div>`:''}${heart(e)}</article>`};

const match=()=>{const f=S.f,q=f.q.trim().toLowerCase();return all().filter(e=>(!f.co||e.co?.includes(f.co))&&(!f.rg||e.region===f.rg)&&(!f.mo||e.start?.startsWith(f.mo))&&(!f.type||e.type?.includes(f.type))&&(!f.deal||liveDeals(e).length)&&(!q||[e.name,e.city,e.sum,...(e.co||[]),...(e.type||[])].join(' ').toLowerCase().includes(q)))};
function events(){
 const f=S.f,A=all(),r=match().sort((a,b)=>past(a)-past(b)||byDate(a,b));
 const row=$('cos').scrollLeft;$('cos').innerHTML=Object.keys(LOGO).map(c=>`<button class="co" data-co="${esc(c)}" aria-pressed="${f.co===c}">${co(c)}</button>`).join('');$('cos').scrollLeft=row;
 const mon=m=>fmt(m+'-01',{month:'long',year:'numeric'}),opt=(el,first,v,vals)=>{$(el).innerHTML=`<option value="">${first}</option>`+vals.map(x=>`<option value="${esc(x[0]??x)}">${esc(x[1]??x)}</option>`).join('');$(el).value=v};
 opt('co','All companies',f.co,[...new Set(A.flatMap(e=>e.co||[]))].sort((a,b)=>a.localeCompare(b)).map(x=>[x,x]));
 opt('ty','All topics',f.type,['Houdini','Games','Graphics','VFX and animation'].map(x=>[x,x]));
 opt('rg','Anywhere',f.rg,[...new Set(A.map(e=>e.region).filter(Boolean))].sort().map(x=>[x,x]));
 opt('mo','Any time',f.mo,[...new Set(A.filter(e=>e.start).map(e=>e.start.slice(0,7)))].sort().map(m=>[m,mon(m)]));
 $('deal').checked=f.deal;if($('q')!==document.activeElement)$('q').value=f.q;
 const n=r.length+(r.length===1?' event':' events');$('show').textContent='Show '+n;
 const on=[f.co,f.type,f.rg,f.mo&&mon(f.mo),f.deal&&'Has a discount',f.q&&'“'+f.q+'”'].filter(Boolean);
 $('fb').textContent='Filters'+([f.type,f.rg,f.mo,f.deal].filter(Boolean).length?' ('+[f.type,f.rg,f.mo,f.deal].filter(Boolean).length+')':'');
 $('active').innerHTML=on.length?`<span><b>${n}</b> for ${esc(on.join(', '))}</span><button data-clear>Clear</button>`:'';$('active').hidden=!on.length;
 const g=new Map();r.forEach(e=>{const k=past(e)?'Past events':!e.start?'Dates to be announced':mon(e.start.slice(0,7));g.set(k,[...(g.get(k)||[]),e])});
 $('list').innerHTML=[...g].map(([k,l])=>`<h2 class="mon">${k}</h2><div class="grid">${l.map(card).join('')}</div>`).join('')||'<p style="padding:30px 0">Nothing matches. Clear the filters to see every event.</p>'}

const STEPS=[['tix','Buy ticket'],['travel','Book travel'],['hotel','Book a place to stay']];
const checks=(e,p)=>{const m=mine(e.id),n=STEPS.filter(([k])=>m[k]).length;return`<div class="prog"><i style="width:${n/3*100}%"></i></div><p class="meta">${n===3?'All booked. You’re ready to go.':`${n} of 3 done. Next: ${STEPS.find(([k])=>!m[k])[1].toLowerCase()}.`}</p>${STEPS.map(([k,t])=>`<label class="ck"><input type="checkbox" id="${p}-${esc(e.id)}-${k}" data-k="${k}" data-id="${esc(e.id)}" ${m[k]?'checked':''}>${t}</label>`).join('')}`};
const site=e=>safe(e.links?.[0]?.[1]);
function plan(){
 const A=all(),P=A.filter(inPlan).sort(byDate),B=A.filter(been).sort((a,b)=>byDate(b,a)),T=today(),up=S.seg==='up';
 const dl=P.flatMap(e=>[...(e.dl||[]).map(([t,d])=>({t,d,e})),...(e.disc||[]).filter(x=>x.ends).map(x=>({t:x.t,d:x.ends,e}))]).filter(x=>x.d>=T).sort((a,b)=>a.d.localeCompare(b.d));
 const clash=[];P.forEach((a,i)=>P.slice(i+1).forEach(b=>{if(a.start&&b.start&&a.start<=(b.end||b.start)&&b.start<=(a.end||a.start))clash.push(`${a.name} and ${b.name} are on at the same time.`)}));
 const hd=(e,t)=>`<button class="hd" data-open="${esc(e.id)}">${pic(e)}<span><h3>${esc(e.name)}</h3><span class="meta">${esc(short(e))}${e.city?'<br>'+esc(e.city):''}</span>${t?`<br><b>${t}</b>`:''}</span></button>`;
 const left=e=>{if(!e.start||e.approx)return'Date to be confirmed';if(past(e))return'This event has finished';const n=days(e.start);return n<=0?'On now':n===1?'Tomorrow':n+' days to go'};
 $('v-plan').innerHTML=`<h1>My plan</h1><div class="seg"><button data-seg="up" aria-pressed="${up}">Upcoming (${P.length})</button><button data-seg="been" aria-pressed="${!up}">Been (${B.length})</button></div>`+(up?
 (P.length?clash.map(c=>`<p class="note" style="margin-bottom:10px">${esc(c)}</p>`).join('')+P.map(e=>`<article class="pl">${hd(e,left(e))}${past(e)?'':checks(e,'p')}<div class="on">${!past(e)&&!mine(e.id).tix&&site(e)?`<a class="btn pri" href="${esc(site(e))}" target="_blank" rel="noopener">Get tickets</a>`:''}<button data-been="${esc(e.id)}">I’ve been</button><button data-save="${esc(e.id)}">Remove</button></div></article>`).join('')+(dls&&P.some(e=>e.start)?'<button data-ics="all">Add all to my calendar</button>':'')+
 (dl.length?`<div class="sec"><h2 style="margin-bottom:10px">Don’t miss</h2>${dl.map(x=>`<div class="row"><span>${esc(x.t)}<br><span class="meta">${esc(x.e.name)}</span></span><span>${dm(x.d)}</span></div>`).join('')}</div>`:'')
 :`<h2>Nothing saved yet</h2><ol class="steps"><li><b>1</b>Tap the heart on any event to save it here.</li><li><b>2</b>Tick off your ticket, travel and stay.</li><li><b>3</b>Afterwards, tap “I’ve been” and add photos.</li></ol><button class="pri" data-tab="events">Browse events</button>`)
 :(B.length?B.map(e=>`<article class="pl">${hd(e,(mine(e.id).photos||[]).length?mine(e.id).photos.length+' of your photos':'')}<div class="on"><button data-open="${esc(e.id)}" data-to="mine">Notes and photos</button><button data-been="${esc(e.id)}">Undo</button></div></article>`).join(''):'<h2>No events here yet</h2><p style="margin:8px 0 16px">Open an event and tap “I’ve been”, or add an older one.</p>')+'<button class="pri" data-add style="margin-top:8px">Add a past event</button>')}
const lk=([t,u,s])=>safe(u)?`<a class="lk" href="${esc(u)}" target="_blank" rel="noopener"><span>${esc(t)}<small>${esc(s||new URL(u).hostname.replace('www.',''))}</small></span></a>`:'';
const vid=([t,u,s])=>{const i=/[?&]v=([\w-]+)/.exec(u)?.[1];return i?`<a class="vid" href="${esc(u)}" target="_blank" rel="noopener"><div><img class="pic" loading="lazy" src="img/v-${i}.jpg" alt=""></div>${esc(t)}<small>${esc(s)}</small></a>`:''};
const community=()=>$('v-community').innerHTML='<h1>Community</h1><p class="note" style="margin-top:14px">Discord chats are only visible to members, so join a server below to read them. You can paste anything useful into an event’s notes.</p>'+COMM.map(([h,l])=>`<div class="sec"><h2 style="margin-bottom:8px">${h}</h2>${l.map(lk).join('')}</div>`).join('')+`<div class="sec"><h2 style="margin-bottom:10px">Recent Houdini talks</h2><div class="sx">${HIVE.map(vid).join('')}</div></div>`;

const linkify=t=>esc(t).replace(/https:\/\/[^\s<&]+(?:&#38;[^\s<&]+)*/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
const gcal=e=>{const x=D(e.end||e.start);x.setDate(x.getDate()+1);return'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(e.name)+'&dates='+e.start.replace(/-/g,'')+'/'+iso(x).replace(/-/g,'')+'&location='+encodeURIComponent([e.venue,e.city].filter(Boolean).join(', '))};
function sheet(){
 const e=find(S.open);if(!e)return;const m=mine(e.id),sv=inPlan(e),bn=been(e),y=$('dlg').scrollTop,d=liveDeals(e);
 const q=encodeURIComponent(e.name.replace(/:.*/,'')+' conference'),pl=(e.vids||[]).filter(v=>!/[?&]v=/.test(v[1]));
 const own=`<div id="mine"><h3>${bn?'Your visit':'Your plan'}</h3>${bn?'':checks(e,'d')}<label style="margin-top:10px">Notes, links and Discord messages<textarea id="notes" rows="4" maxlength="6000">${esc(m.notes)}</textarea></label><p class="meta" id="nl">${/https:/.test(m.notes||'')?linkify(m.notes):''}</p><div class="sx ph">${(m.photos||[]).filter(p=>/^[\w-]+$/.test(p)).map(p=>`<figure><img src="${assets?.src?.(p)||''}" alt="Your photo"><button data-rm="${p}">Remove</button></figure>`).join('')}</div>${assets?'<label style="margin-top:8px">Add your photos<input id="pf" type="file" accept="image/*" multiple></label>':''}</div>`;
 $('dlg').innerHTML=`<div class="hero">${pic(e)}<button class="x" data-close>Back</button></div>${e.credit?`<p class="credit">Image: ${esc(e.credit)}</p>`:''}<div class="body">
 <div><h2 style="font-size:30px;margin-bottom:12px">${esc(e.name)}</h2>
 <div class="fact"><span>When</span><div><b>${esc(span(e))}</b>${e.hours?`<br>${esc(e.hours)}`:e.start?'<br><span class="meta">Daily times not published yet</span>':''}</div></div>
 <div class="fact"><span>Where</span><b>${esc([e.venue,e.city].filter(Boolean).join(', ')||'Not added')}</b></div>
 ${e.from?`<div class="fact"><span>Price</span><b>${esc(e.from)}</b></div>`:''}
 ${d.length?`<div class="fact"><span>Save</span><div>${d.map(x=>`<p>${x.ends?`<b>By ${dm(x.ends)}:</b> `:''}${esc(x.t)}</p>`).join('')}</div></div>`:''}
 ${e.start&&!e.approx?`<div class="on"><a class="btn" href="${esc(gcal(e))}" target="_blank" rel="noopener">Google Calendar</a>${dls?`<button data-ics="${esc(e.id)}">iPhone Calendar</button>`:''}</div>`:''}</div>
 ${sv||bn?own:''}
 ${e.sum?`<div><h3>About</h3><p>${esc(e.sum)}</p>${e.warn?`<p class="note" style="margin-top:12px">${esc(e.warn)}</p>`:''}</div>`:''}
 ${e.vids?.length?`<div><h3>Watch</h3><div class="sx">${e.vids.map(vid).join('')}</div>${pl.map(lk).join('')}</div>`:''}
 ${e.price?.length?`<div><h3>Tickets</h3>${e.price.map(p=>`<div class="row"><span>${esc(p[0])}</span><span>${esc(p[1])}</span></div>`).join('')}${(e.disc||[]).filter(x=>x.tip).map(x=>`<p class="meta">${esc(x.t)}.</p>`).join('').replace(/\.\.</g,'.<')}${e.pnote?`<p class="meta">${esc(e.pnote)}</p>`:''}</div>`:''}
 ${e.co?.length?`<div><h3>Companies</h3><div class="sx">${e.co.map(c=>`<button class="co" data-co="${esc(c)}">${co(c)}</button>`).join('')}</div>${e.custom?'':'<p class="meta">Organisers and companies seen at recent editions. Tap one to see its events.</p>'}</div>`:''}
 ${e.custom?'':`<div><h3>Photos</h3>${e.pic?`<img src="${e.pic[0]}" alt="${esc(e.pic[1])}" style="border-radius:12px;width:100%;max-height:380px;object-fit:cover"><p class="credit" style="padding-inline:0">${esc(e.pic[1])}</p>`:''}${lk(['See more photos','https://www.google.com/search?udm=2&q='+q,'Google Images'])}${lk(['See more videos','https://www.youtube.com/results?search_query='+q,'YouTube'])}</div>`}
 <div><h3>Links and chat</h3>${[...(e.links||[]),...(e.comm||[])].map(lk).join('')||'<p>No links added.</p>'}</div>
 ${e.custom?'<button data-gone>Delete this event</button>':''}</div>
 <div class="stick">${bn?`<button data-been="${esc(e.id)}">Undo been</button>`:`<button data-been="${esc(e.id)}">I’ve been</button>`}${bn||(sv&&site(e))?(site(e)?`<a class="btn pri" href="${esc(site(e))}" target="_blank" rel="noopener">Event website</a>`:''):sv?`<button data-save="${esc(e.id)}">Remove</button>`:`<button class="pri" data-save="${esc(e.id)}">Save to my plan</button>`}</div>`;
 $('dlg').scrollTop=y}

function draw(){
 for(const t of TABS)$('v-'+t).hidden=t!==S.tab;$('hd').hidden=S.tab!=='events';
 document.querySelectorAll('nav button').forEach(b=>b.dataset.tab===S.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 const n=all().filter(inPlan).length;$('n').textContent=n?` (${n})`:'';({events,plan,community})[S.tab]()}
const open=(id,to)=>{if(!find(id))return;S.open=id;sheet();if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0;if(to)$(to)?.scrollIntoView()};
const go=t=>{S.tab=t;if(location.hash!=='#'+t)location.hash=t;draw();scrollTo(0,0)};
const redraw=()=>{draw();if($('dlg').open)sheet()};
const icsText=l=>{const x=s=>String(s||'').replace(/([\\;,])/g,'\\$1').replace(/\r?\n/g,'\\n'),st=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Houdini events planner//EN',...l.flatMap(e=>{const n=D(e.end||e.start);n.setDate(n.getDate()+1);return['BEGIN:VEVENT','UID:'+e.id+'@events-planner','DTSTAMP:'+st,'DTSTART;VALUE=DATE:'+e.start.replace(/-/g,''),'DTEND;VALUE=DATE:'+iso(n).replace(/-/g,''),'SUMMARY:'+x(e.name+(e.approx?' (dates to confirm)':'')),'LOCATION:'+x([e.venue,e.city].filter(Boolean).join(', ')),'DESCRIPTION:'+x(e.links?.[0]?.[1]),'END:VEVENT']}),'END:VCALENDAR',''].join('\r\n')};
async function ics(k){const l=k==='all'?all().filter(e=>e.start&&inPlan(e)):[find(k)];
 try{await dls.save({filename:(k==='all'?'events-plan':k)+'.ics',data:icsText(l)})}catch{say('Calendar file was not saved.')}}
async function photos(files){const id=S.open;say('Adding photos');
 for(const f of files)try{const b=await createImageBitmap(f),s=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85)),a=await assets.upload(blob);patch(id,{photos:[...(mine(id).photos||[]),a.id]});say('Photo added')}catch(e){say(e?.message||'That photo could not be added.')}
 if(S.open===id)sheet()}

document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-open],[data-save],[data-been],[data-tab],[data-seg],[data-close],[data-co],[data-clear],[data-add],[data-ics],[data-rm],[data-gone]');if(!b)return;const d=b.dataset;
 if('close'in d)$('dlg').close();
 else if(d.save){const e=find(d.save),on=inPlan(e);patch(d.save,on?{saved:false,status:''}:{saved:true,status:''});redraw();say(on?'Removed from your plan':'Saved to My plan');if(b.classList.contains('heart'))document.querySelector(`.heart[data-save="${CSS.escape(d.save)}"]`)?.focus({preventScroll:true})}
 else if(d.been){const on=been(find(d.been));patch(d.been,on?{status:'',saved:true}:{status:'been'});redraw();say(on?'Moved back to Upcoming':'Added to Been')}
 else if(d.open)open(d.open,d.to);else if(d.tab)go(d.tab);
 else if(d.seg){S.seg=d.seg;plan();document.querySelector(`[data-seg=${d.seg}]`).focus()}
 else if(d.co){const same=S.f.co===d.co&&!$('dlg').open;S.f=$('dlg').open?{...F0,co:d.co}:{...S.f,co:same?'':d.co};if($('dlg').open){$('dlg').close();go('events')}else{events();document.querySelector(`#cos [data-co="${CSS.escape(d.co)}"]`)?.focus({preventScroll:true})}}
 else if('clear'in d){S.f={...F0};$('q').value='';events()}
 else if('add'in d)$('fdlg').showModal();
 else if(d.ics)ics(d.ics);
 else if(d.rm){const id=S.open;patch(id,{photos:(mine(id).photos||[]).filter(x=>x!==d.rm)});sheet();assets?.delete(d.rm).catch(()=>{})}
 else if('gone'in d){if(d.sure){patch(S.open,{gone:true});$('dlg').close()}else{d.sure=1;b.textContent='Tap again to delete'}}});
for(const i of['dlg','sdlg'])$(i).addEventListener('click',e=>{if(e.target===$(i))$(i).close()});
$('dlg').addEventListener('close',()=>{S.open=null;draw()});
$('dlg').addEventListener('input',e=>{if(e.target.id==='notes'){patch(S.open,{notes:e.target.value});$('nl').innerHTML=/https:/.test(e.target.value)?linkify(e.target.value):''}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.k){const i=t.id;patch(t.dataset.id,{[t.dataset.k]:t.checked});redraw();$(i)?.focus({preventScroll:true})}if(t.id==='pf')photos([...t.files])});
$('q').addEventListener('input',e=>{S.f.q=e.target.value;events()});
$('fb').onclick=()=>$('sdlg').showModal();$('show').onclick=()=>$('sdlg').close();
for(const[k,p]of[['co','co'],['rg','rg'],['mo','mo'],['ty','type']])$(k).addEventListener('change',e=>{S.f[p]=e.target.value;events()});
$('deal').addEventListener('change',e=>{S.f.deal=e.target.checked;events()});
const ff=['name','co','start','end','hours','city','url','sum'],readForm=()=>Object.fromEntries(ff.map(k=>[k,$('f-'+k).value]));
$('fclose').onclick=()=>$('fdlg').close();
$('form').addEventListener('submit',e=>{e.preventDefault();const v=readForm();if(v.end&&v.end<v.start){say('The last day is before the first day.');return}
 if(v.url&&!safe(v.url)){say('Use a link that starts with https://');return}
 const id='my-'+Date.now().toString(36),old=(v.end||v.start)<today();patch(id,{saved:!old,status:old?'been':'',ev:{name:v.name,co:v.co.split(',').map(x=>x.trim()).filter(Boolean),start:v.start,end:v.end||v.start,hours:v.hours,city:v.city,sum:v.sum,type:/houdini|sidefx/i.test(v.name+v.co)?['Houdini']:[],links:v.url?[['Event page',v.url]]:[]}});
 $('form').reset();$('fdlg').close();S.seg=old?'been':'up';go('plan');say(old?'Added to Been':'Added to My plan')});
const fromHash=()=>{const t=location.hash.slice(1);if(t==='been'){S.seg='been';return'plan'}return TABS.includes(t)?t:null};
addEventListener('hashchange',()=>{const t=fromHash();if(t&&t!==S.tab){S.tab=t;draw()}});

const refresh=()=>{draw();if($('dlg').open&&document.activeElement?.id!=='notes')sheet()};
async function connect(){
 sync('Saves are kept on this device while your account connects.');
 if(!window.claude?.use){sync('Saves are kept on this device only.');return}
 claude.use('downloads').then(x=>{dls=x;if(x)refresh()});claude.use('assets').then(x=>{assets=x;if(x)refresh()});
 try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);const id=await user?.id();
  if(!db||!id){sync('Saves are kept on this device only.');return}
  col=db.collection('data/users/'+id);
  col.onSnapshot(s=>{if(s.metadata?.fromCache)return;base=Object.fromEntries(s.docs.map(d=>[d.id,{...d.data()}]));LS.set('hep-base',base);if(!ready){ready=true;sync('Saved to your Claude account.')}refresh();flush()},()=>sync('Could not reach your account. Changes are kept on this device.'));
 }catch{sync('Saves are kept on this device only.')}}
const start=d=>{if(d?.f)S={...S,tab:TABS.includes(d.tab)?d.tab:'events',seg:d.seg||'up',f:{...F0,...d.f}};S.tab=fromHash()||S.tab;
 draw();if(d?.open)open(d.open);if(d?.form){ff.forEach(k=>$('f-'+k).value=d.form[k]||'');if(d.formOpen)$('fdlg').showModal()}connect()};
const h=window.claude?.hot;h?.snapshot?.(()=>({tab:S.tab,seg:S.seg,f:S.f,open:S.open,form:readForm(),formOpen:$('fdlg').open}));
h?.ready?h.ready(start):start(h?.data??{});
}
