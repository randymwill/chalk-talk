/* Chalk Talk optional cloud sync.
   Off by default: nothing leaves the device until a coach starts or joins a sync on the start page.
   Synced: teams (name, color, mascot, roster, Game Day setup), playbook plays and past games.
   Stays on each device: settings, the board you're on, and a game in progress.
   Backend: a free Firebase Cloud Firestore database, reached with plain REST calls (no SDK).
   Each record is one document at spaces/{space}/items/{kind}_{id}; the long random space id in the
   sync code is what lets a device in, so only share the code with your co-coach. */
(()=>{
const CT=window.CT;if(!CT)return;
const KEY='bbw.sync',WATCH=new Set(['bbw.set','bbw.plays','bbw.games']),POLL=15000;
const raw={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let C=raw.get(KEY);if(C&&!C.s)C=null;
const save=()=>{if(C)raw.set(KEY,C);else localStorage.removeItem(KEY)};
let busy=false,again=false,deb=0,timer=0,state='';

/* notice local saves */
const origSet=CT.store.set;
CT.store.set=(k,v)=>{const ok=origSet(k,v);if(C&&WATCH.has(k)){clearTimeout(deb);deb=setTimeout(cycle,1500)}return ok};

/* helpers */
function hash(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return (h>>>0).toString(36)+'.'+s.length}
const b64u=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
function newSpace(){const a=new Uint8Array(24);crypto.getRandomValues(a);return Array.from(a,x=>'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[x%62]).join('')}
const codeOf=c=>'CT-SYNC:'+b64u(JSON.stringify({p:c.p,k:c.k||'',s:c.s}));
function parseCode(t){const m=/CT-SYNC:?\s*([\w-]{20,})/i.exec(String(t||'').replace(/\s+/g,''));if(!m)return null;try{const o=JSON.parse(unb64u(m[1]));return o&&o.p&&o.s&&o.s.length>=20?o:null}catch(e){return null}}
const splitKey=k=>{const i=k.indexOf('_');return [k.slice(0,i),k.slice(i+1)]};
const docId=k=>k.replace(/[^\w-]/g,'_');
/* server times as sortable strings: pad the fraction so 37.1Z sorts before 37.123Z */
const tsn=s=>{if(!s)return '';const m=/^(.*?)(?:\.(\d+))?Z$/.exec(s);return m?m[1]+'.'+(m[2]||'').padEnd(9,'0')+'Z':s};

/* Firestore REST */
const base=()=>localStorage.getItem('bbw.syncBase')||'https://firestore.googleapis.com/v1/';
const root=c=>`projects/${c.p}/databases/(default)/documents`;
async function api(c,path,body){let r;try{r=await fetch(base()+path+(c.k?'?key='+encodeURIComponent(c.k):''),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}catch(e){const x=new Error('offline');x.off=1;throw x}
  if(!r.ok){let m='';try{let j=await r.json();if(Array.isArray(j))j=j[0];m=j.error.message||''}catch(e){}const x=new Error(m||('Error '+r.status));x.status=r.status;throw x}return r.json()}
function friendly(e){if(e.off)return 'No connection. It will sync when you’re back online.';
  if(e.status===403)return 'The database said no. Check the Project ID, that Firestore is created, and the rules from the setup steps.';
  if(e.status===404||/does not exist|not found/i.test(e.message))return 'No Firestore database found for that project ID. Check the ID, and that Firestore is created.';
  if(e.status===400&&/api key/i.test(e.message))return 'That API key didn’t work. Leave it blank or copy it again.';
  return 'Sync problem: '+e.message}
/* read records changed since a server time (or all), oldest first, in pages */
async function fetchSince(c,since){const out=[];let after=null;
  for(;;){const q={from:[{collectionId:'items'}],orderBy:[{field:{fieldPath:'st'},direction:'ASCENDING'},{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:300};
    if(since)q.where={fieldFilter:{field:{fieldPath:'st'},op:'GREATER_THAN_OR_EQUAL',value:{timestampValue:since}}};
    if(after)q.startAt={values:[{timestampValue:after.st},{referenceValue:after.name}],before:false};
    const res=await api(c,`${root(c)}/spaces/${c.s}:runQuery`,{structuredQuery:q});let n=0;
    for(const r of res){if(r.error){const x=new Error(r.error.message||'Query failed');x.status=r.error.code;throw x}const d=r.document;if(!d)continue;n++;const f=d.fields||{},st0=f.st&&f.st.timestampValue,st=tsn(st0);after={st:st0,name:d.name};
      if(!f.k||!f.i)continue;out.push({key:f.k.stringValue+'_'+f.i.stringValue,t:+(f.t&&f.t.integerValue||0),del:!!(f.del&&f.del.booleanValue),d:f.d?f.d.stringValue:'',st})}
    if(n<300)return out}}
async function commit(c,list){for(let i=0;i<list.length;i+=100){const writes=list.slice(i,i+100).map(w=>{const [k,id]=splitKey(w.key);
    return {update:{name:`${root(c)}/spaces/${c.s}/items/${docId(w.key)}`,fields:{k:{stringValue:k},i:{stringValue:id},t:{integerValue:String(w.t)},del:{booleanValue:!!w.del},d:{stringValue:w.del?'':w.d}}},updateTransforms:[{fieldPath:'st',setToServerValue:'REQUEST_TIME'}]}});
  await api(c,`${root(c)}:commit`,{writes})}}

/* what this device has, as records keyed kind_id */
function collect(){CT.syncTeam();const out={};
  CT.S.teams.forEach(t=>{if(t&&t.id)out['team_'+t.id]=JSON.stringify(t)});
  (CT.store.get('bbw.plays')||[]).forEach(x=>{if(x&&x.id)out['play_'+x.id]=JSON.stringify(x)});
  const G=CT.store.get('bbw.games')||[];let ch=0;G.forEach(g=>{if(!g.id){g.id=CT.nid();ch=1}out['game_'+g.id]=JSON.stringify(g)});if(ch)origSet('bbw.games',G);
  return out}
/* mark local changes since the last sync as dirty, stamped with the time they were seen */
function detect(){const cur=collect(),now=Date.now(),M=C.meta,D=C.dirty;
  for(const k in cur){const h=hash(cur[k]),m=M[k];if(m&&!m.del&&m.h===h){delete D[k];continue}if(!D[k]||D[k].h!==h)D[k]={t:now,h}}
  for(const k in M){if(!M[k].del&&!(k in cur)&&!(D[k]&&D[k].del))D[k]={t:now,del:1}}
  for(const k in D){if(D[k].del&&(k in cur))delete D[k]}
  return cur}

/* apply records from the cloud: teams first so plays find their team */
function applyAll(recs,replace){const S=CT.S;let L=CT.store.get('bbw.plays')||[],GL=CT.store.get('bbw.games')||[],curHit=null,curDel=false;
  const T=recs.filter(r=>r.key.startsWith('team_')),Pl=recs.filter(r=>r.key.startsWith('play_')),Gm=recs.filter(r=>r.key.startsWith('game_'));
  if(replace){const keep=S.teams.filter(t=>{const so=CT.teamSoc(t);return !T.some(r=>!r.del&&CT.teamSoc(JSON.parse(r.d))===so)});
    const nt=T.filter(r=>!r.del).map(r=>JSON.parse(r.d)).concat(keep);if(nt.length){S.teams.splice(0,S.teams.length,...nt)}L=L.filter(x=>keep.some(t=>t.id===x.team));GL=[]}
  for(const r of T){const [,id]=splitKey(r.key),i=S.teams.findIndex(t=>t.id===id);
    if(r.del){if(i<0)continue;const t=S.teams[i],so=CT.teamSoc(t),to=S.teams.find(x=>x.id!==id&&CT.teamSoc(x)===so);if(!to)continue;
      if(S.tid===id)CT.useTeam(to.id);S.teams.splice(S.teams.findIndex(t=>t.id===id),1);L.forEach(x=>{if(x.team===id)x.team=to.id});continue}
    const t=JSON.parse(r.d);(t.roster||(t.roster=[])).forEach(x=>CT.pSync(CT.pMig(x)));if(i>=0)S.teams[i]=t;else if(!replace)S.teams.push(t)}
  const ct=S.teams.find(t=>t.id===S.tid)||S.teams[0];S.tid=ct.id;S.roster=ct.roster||(ct.roster=[]);S.uc=ct.uc||S.uc;
  for(const r of Pl){const [,id]=splitKey(r.key),i=L.findIndex(x=>x.id===id);if(CT.P&&CT.P.id===id){curHit=r.del?null:JSON.parse(r.d);curDel=r.del}
    if(r.del){if(i>=0)L.splice(i,1);continue}const x=JSON.parse(r.d);if(i>=0)L[i]=x;else L.unshift(x)}
  for(const r of Gm){const [,id]=splitKey(r.key),i=GL.findIndex(g=>g.id===id);if(r.del){if(i>=0)GL.splice(i,1);continue}const g=JSON.parse(r.d);if(i>=0)GL[i]=g;else GL.push(g)}
  const dt=g=>new Date(g.date||0).getTime()||0;GL.sort((a,b)=>dt(b)-dt(a));
  origSet('bbw.set',S);origSet('bbw.plays',L);origSet('bbw.games',GL);
  if(curDel){CT.P.id=CT.nid();CT.P.name='';CT.ui();origSet('bbw.cur',{P:CT.P,cur:CT.cur})}
  else if(curHit&&!CT.playing&&curHit.data&&Array.isArray(curHit.data.steps)&&curHit.data.steps.length){CT.P=CT.clone(curHit.data);CT.cur=Math.min(CT.cur,CT.P.steps.length-1);origSet('bbw.cur',{P:CT.P,cur:CT.cur});CT.render();CT.ui()}}

/* redraw whatever is showing, unless the coach is in the middle of something */
const $=s=>document.querySelector(s);
const typing=()=>{const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};
const overlayOpen=()=>[...document.querySelectorAll('.rec')].some(e=>e.id!=='syncov'&&!e.hidden&&e.getClientRects().length);
function refresh(){const home=$('#home'),game=$('#game');
  if(home&&!home.hidden){if(home.querySelector('.gate'))CT.showGate();else CT.showHome();return}
  if(game&&!game.hidden){CT.gRender();return}
  CT.render();const bk=$('#sh-book');if(bk&&!bk.hidden)CT.fill.book()}

/* one round: note local changes, take cloud changes, send ours */
async function cycle(){if(!C)return;if(busy){again=true;return}busy=true;state='busy';label();
  try{detect();
    if(!typing()&&!overlayOpen()){
      const since=C.st?new Date(Date.parse(C.st.replace(/(\.\d{3})\d*Z/,'$1Z'))-60000).toISOString():null,recs=await fetchSince(C,since),use=[];
      for(const r of recs){const m=C.meta[r.key],d=C.dirty[r.key];if(r.st&&(!C.st||r.st>C.st))C.st=r.st;
        if(m&&m.t===r.t&&(r.del?m.del:m.h===hash(r.d)))continue;if(d&&d.t>r.t)continue;
        use.push(r);C.meta[r.key]=r.del?{t:r.t,del:1}:{t:r.t,h:hash(r.d)};delete C.dirty[r.key]}
      if(use.length){applyAll(use);detect();refresh()}}
    const cur=collect(),list=Object.entries(C.dirty).filter(([k,d])=>d.del||cur[k]).map(([k,d])=>({key:k,t:d.t,del:d.del,d:cur[k]}));
    if(list.length){await commit(C,list);list.forEach(w=>{const d=C.dirty[w.key];if(d&&d.t===w.t){C.meta[w.key]=w.del?{t:w.t,del:1}:{t:w.t,h:d.h};delete C.dirty[w.key]}})}
    C.last=Date.now();C.err='';state=''}
  catch(e){C.err=friendly(e);state=e.off?'off':'err'}
  save();busy=false;label();if(again){again=false;setTimeout(cycle,300)}}

/* status on the start page button */
function ago(t){const s=Math.round((Date.now()-t)/1000);return s<60?'just now':s<3600?Math.round(s/60)+' min ago':new Date(t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
function status(){if(!C)return 'Sync is off. Everything is saved on this device only.';if(state==='busy')return 'Syncing…';if(C.err)return C.err;return C.last?'Synced '+ago(C.last)+'.':'Not synced yet.'}
function label(){const t=!C?'Sync devices':state==='busy'?'Syncing…':state==='off'?'Sync: offline':C.err?'Sync: needs a look':C.last?'Synced '+ago(C.last):'Sync on';
  document.querySelectorAll('.gsyncL').forEach(e=>{if(e.textContent!==t)e.textContent=t});const s=$('#syncst');if(s)s.textContent=status()}
const home=$('#home');if(home)new MutationObserver(label).observe(home,{childList:true});

/* turning sync on: start a new one, or join with a code */
async function begin(c,mode){c={p:c.p,k:c.k||'',s:c.s,meta:{},dirty:{},st:null};const recs=await fetchSince(c,null);
  const latest={};recs.forEach(r=>{if(!latest[r.key]||r.st>=latest[r.key].st)latest[r.key]=r});const all=Object.values(latest);
  if(mode==='replace')raw.set('bbw.presync',{set:CT.store.get('bbw.set'),plays:CT.store.get('bbw.plays'),games:CT.store.get('bbw.games'),at:Date.now()});
  if(all.length)applyAll(all,mode==='replace');
  all.forEach(r=>{c.meta[r.key]=r.del?{t:r.t,del:1}:{t:r.t,h:hash(r.d)};if(r.st&&(!c.st||r.st>c.st))c.st=r.st});
  C=c;C.on=Date.now();save();refresh();await cycle();return all.length}
function stop(){C=null;save();state='';label()}

/* the sync sheet */
function sheet(view){let ov=$('#syncov');if(!ov){ov=document.createElement('div');ov.id='syncov';ov.className='rec';ov.style.position='fixed';ov.style.zIndex=47;document.body.appendChild(ov);ov.addEventListener('click',onClick);ov.addEventListener('input',onInput)}
  const box=h=>`<div style="width:min(480px,100%);justify-items:stretch;text-align:left;max-height:calc(100vh - 32px);overflow:auto"><b style="font-size:19px">Sync with your co-coach</b>${h}<span class="lbl" id="syncmsg" role="status" style="min-height:1.2em"></span></div>`;
  if(C){ov.innerHTML=box(`<span id="syncst" style="font-weight:600">${CT.esc(status())}</span>
    <span class="lbl">Teams, rosters, plays and past games stay the same on every device that joined this sync. Settings and a game in progress stay on each device.</span>
    <button type="button" class="b go" data-sy="now">Sync now</button>
    <b>Add another device</b><span class="lbl">Send this sync code to your co-coach (or yourself). On the other device, open Chalk Talk, tap Sync devices on the start page, then Join. Anyone with the code can see and change your synced teams, so only share it with people you coach with.</span>
    <div class="row"><button type="button" class="b" data-sy="copy" style="flex:1">Copy sync code</button>${navigator.share?'<button type="button" class="b" data-sy="share" style="flex:1">Send sync code</button>':''}</div>
    <textarea id="sycode" readonly hidden></textarea>
    <button type="button" class="b" data-sy="off">Turn off sync on this device</button><span class="lbl">Turning it off keeps everything on this device. It just stops syncing.</span>
    <button type="button" class="b" data-sy="x">Done</button>`)}
  else if(view==='join'){ov.innerHTML=box(`<span class="lbl">Paste the sync code from the other device. On that device: start page → Sync devices → Copy sync code.</span>
    <button type="button" class="b go" data-sy="clip">Paste</button>
    <textarea id="sypaste" placeholder="Sync code" style="min-height:80px" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>
    <div id="syjoin" style="display:none;gap:10px"><b>What about the teams and plays already on this device?</b>
      <button type="button" class="b go" data-sy="combine">Keep them and combine</button><span class="lbl">Everything here is added to the sync, next to what's already there.</span>
      <button type="button" class="b" data-sy="replace">Use only the synced ones</button><span class="lbl">This device's teams, plays and past games are replaced by the synced ones. A backup is kept on this device.</span></div>
    <button type="button" class="b" data-sy="back">Back</button>`)}
  else if(view==='new'){ov.innerHTML=box(`<span class="lbl">Sync uses a free Google Firebase database that you own. Set it up once (the steps are in the Chalk Talk README), then paste the Project ID here. You can paste the whole firebaseConfig block from Firebase instead and Chalk Talk will pick out what it needs.</span>
    <label class="lbl">Firebase Project ID<input type="text" id="syproj" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="chalk-talk-12345"></label>
    <label class="lbl">Web API key (optional)<input type="text" id="sykey" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="AIza…"></label>
    <button type="button" class="b go" data-sy="start">Start syncing</button><span class="lbl">This device's teams, plays and past games are copied to the database. Then you'll get a sync code for your other devices.</span>
    <button type="button" class="b" data-sy="back">Back</button>`)}
  else{ov.innerHTML=box(`<span class="lbl">Chalk Talk saves everything on this device, and that's how it stays unless you turn on sync. Sync keeps teams, rosters, plays and past games the same on your devices and your co-coach's.</span>
    <button type="button" class="b go" data-sy="join">Join with a sync code</button><span class="lbl">Use this when your co-coach (or your other device) already syncs.</span>
    <button type="button" class="b" data-sy="new">Start a new sync</button><span class="lbl">For the first device. Needs a free Firebase project.</span>
    <button type="button" class="b" data-sy="x">Not now</button>`)}
  ov.hidden=false;label()}
let joinCode=null;
const msg=t=>{const m=$('#syncmsg');if(m)m.textContent=t};
function onInput(e){if(e.target.id==='sypaste')takeJoin(e.target.value,true);
  if(e.target.id==='syproj'){const v=e.target.value,p=/projectId["'\s:]+["']?([\w-]+)/.exec(v),k=/apiKey["'\s:]+["']?([\w-]+)/.exec(v);if(p){e.target.value=p[1];if(k)$('#sykey').value=k[1]}}}
function takeJoin(t,quiet){const c=parseCode(t);joinCode=c;const j=$('#syjoin');if(j)j.style.display=c?'grid':'none';
  if(c)msg('Sync code found. Choose below.');else if(!quiet)msg(String(t||'').trim()?'That doesn’t look like a sync code. Copy it again.':'Paste a sync code first.');else msg('')}
async function onClick(e){const b=e.target.closest('[data-sy]');if(!b)return;const k=b.dataset.sy,ov=$('#syncov');
  if(k==='x'){ov.remove();return}
  if(k==='join'||k==='new'){sheet(k);return}
  if(k==='back'){sheet();return}
  if(k==='now'){await cycle();msg(C&&C.err?'':'Done.');return}
  if(k==='copy'||k==='share'){const code=codeOf(C);
    if(k==='share'){navigator.share({title:'Chalk Talk sync code',text:code}).catch(()=>{});return}
    (navigator.clipboard?navigator.clipboard.writeText(code):Promise.reject()).then(()=>msg('Sync code copied. Paste it on the other device.'),()=>{const ta=$('#sycode');ta.hidden=false;ta.value=code;ta.select();msg('Copy it from the box.')});return}
  if(k==='off'){if(!b.dataset.armed){b.dataset.armed=1;b.textContent='Tap again to turn off sync here';return}stop();sheet();CT.toast('Sync is off on this device');return}
  if(k==='clip'){try{const t=await navigator.clipboard.readText();$('#sypaste').value=t;takeJoin(t)}catch(_){msg('Couldn’t read the clipboard. Press and hold in the box and choose Paste.');$('#sypaste').focus()}return}
  if(k==='combine'||k==='replace'){if(!joinCode){takeJoin($('#sypaste').value);return}
    if(k==='replace'&&!b.dataset.armed){b.dataset.armed=1;b.textContent='Tap again to replace';return}
    msg('Joining…');try{const n=await begin(joinCode,k);sheet();CT.toast(n?'Synced. '+n+' item'+(n===1?'':'s')+' came from the cloud.':'Synced')}catch(err){msg(friendly(err))}return}
  if(k==='start'){const p=($('#syproj').value||'').trim(),key=($('#sykey').value||'').trim();if(!/^[a-z0-9-]{4,40}$/.test(p)){msg('That Project ID doesn’t look right. It is lowercase, like chalk-talk-12345.');return}
    msg('Connecting…');try{await begin({p,k:key,s:newSpace()},'combine');sheet();CT.toast('Sync is on. Copy the sync code for your other devices.')}catch(err){msg(friendly(err))}return}}

document.addEventListener('click',e=>{if(e.target.closest('[data-gsync]'))sheet()});

/* keep it going while the app is open */
function tick(){clearTimeout(timer);if(C&&document.visibilityState==='visible')cycle();timer=setTimeout(tick,POLL)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick()});
window.addEventListener('online',tick);
setInterval(label,30000);
label();tick();
})();
