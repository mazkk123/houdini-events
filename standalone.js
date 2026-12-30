// Runs the planner without Claude: plan in localStorage, photos in IndexedDB, both on this device.
{
const urls={};
const store=new Promise((ok,no)=>{const r=indexedDB.open('hep-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,f)=>{const t=(await store).transaction('p',mode),q=f(t.objectStore('p'));return new Promise((ok,no)=>{t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
const put=async(id,blob)=>{const b=await blob.arrayBuffer();await tx('readwrite',s=>s.put(b,id));urls[id]=URL.createObjectURL(blob)};
const load=async()=>{const k=await tx('readonly',s=>s.getAllKeys()),v=await tx('readonly',s=>s.getAll());k.forEach((x,i)=>urls[x]??=URL.createObjectURL(new Blob([v[i]],{type:'image/jpeg'})))};
const save=(name,data,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
const assets={src:id=>urls[id],upload:async b=>{const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);await put(id,b);return{id}},delete:async id=>{await tx('readwrite',s=>s.delete(id));delete urls[id]}};
window.claude={use:async n=>n==='downloads'?{save:async({filename,data})=>save(filename,data,'text/calendar')}:n==='assets'?load().then(()=>assets,()=>null):null};
navigator.storage?.persist?.();
const get=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return{}}};
document.getElementById('backup').onclick=()=>save('events-plan-backup.json',JSON.stringify({plan:{...get('hep-base'),...get('hep-queue')}}),'application/json');
document.getElementById('restore').onchange=async e=>{const m=document.getElementById('bmsg');try{const p=JSON.parse(await e.target.files[0].text()).plan;if(!p||typeof p!=='object'||Array.isArray(p)||Object.values(p).some(x=>!x||typeof x!=='object'))throw 0;localStorage.setItem('hep-queue',JSON.stringify({...get('hep-queue'),...p}));location.reload()}catch{m.textContent='That file is not a planner backup.'}};
}
