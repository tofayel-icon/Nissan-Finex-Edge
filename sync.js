addEventListener('load',()=>{
const C=window.SYNC||{},box=document.createElement('section');document.querySelector('#view').before(box);
if(!C.apiKey||!C.databaseURL||!store){box.innerHTML='<span class="mut">Sync is off. Add your Firebase details in config.js.</span>';return}
const base=C.databaseURL.replace(/\/$/,''),J=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},W=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let auth=J('ictauth'),token='',exp=0,busy=false,again=false;
function draw(msg=''){box.innerHTML=auth?`<div class="row"><span style="flex:1">${esc(auth.email)} <span class="mut">${esc(msg)}</span></span><button data-sync="now">Sync now</button><button data-sync="out">Sign out</button></div>`:`<div class="row"><b>Sync devices</b><input id="em" type="email" placeholder="Email" autocomplete="username"><input id="pw" type="password" placeholder="Password" autocomplete="current-password"><button class="pri" data-sync="in">Sign in</button><button data-sync="new">Create account</button><span class="mut">${esc(msg)}</span></div>`}
const queue=(id,t)=>{const q=J('ictq')||{};q[id]=t;W('ictq',q)};
async function idToken(){if(token&&Date.now()<exp)return token;const j=await(await fetch('https://securetoken.googleapis.com/v1/token?key='+C.apiKey,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:auth.refresh})})).json();if(!j.id_token)throw Error('Please sign out and sign in again.');auth.refresh=j.refresh_token;W('ictauth',auth);exp=Date.now()+35e5;return token=j.id_token}
async function api(path,method,body){const r=await fetch(`${base}/users/${auth.uid}/trades${path}.json?auth=${await idToken()}`,{method,body});if(!r.ok)throw Error(r.status===401?'Database rules are blocking access.':'Sync failed.');return r.json()}
const key=a=>JSON.stringify([...a].sort((x,y)=>String(x.id).localeCompare(y.id)));
async function sync(){if(!auth)return;if(busy){again=true;return}busy=true;
try{for(const[id,t]of Object.entries(J('ictq')||{})){await api('/'+id,t?'PUT':'DELETE',t?JSON.stringify(JSON.stringify(t)):undefined);const q=J('ictq')||{};if(JSON.stringify(q[id])===JSON.stringify(t)){delete q[id];W('ictq',q)}}
const remote=Object.values(await api('','GET')||{}).map(s=>JSON.parse(s));
if(!Object.keys(J('ictq')||{}).length){if(key(remote)!==key(trades)){trades=remote;W('ictj',trades);if(tab!=='Log trade'&&!document.querySelector('input:focus'))render()}draw('Synced '+new Date().toLocaleTimeString())}}
catch(e){draw(e instanceof TypeError?'Offline. Changes will sync later.':e.message)}
finally{busy=false;if(again){again=false;sync()}}}
async function login(create){const email=document.querySelector('#em').value.trim(),password=document.querySelector('#pw').value;
try{const j=await(await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${create?'signUp':'signInWithPassword'}?key=${C.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})})).json();
if(j.error)return draw(j.error.message.replace(/_/g,' ').toLowerCase());
auth={uid:j.localId,refresh:j.refreshToken,email};W('ictauth',auth);token=j.idToken;exp=Date.now()+35e5;
if(J('ictowner')!==auth.uid){trades.forEach(t=>queue(t.id,t));W('ictowner',auth.uid)}draw('Syncing…');sync()}catch{draw('Could not reach Firebase.')}}
const local=store;store={put:async t=>{await local.put(t);if(auth){queue(t.id,t);sync()}},del:async id=>{await local.del(id);if(auth){queue(id,null);sync()}}};
box.addEventListener('click',e=>{const a=e.target.dataset.sync;if(a==='in')login(false);if(a==='new')login(true);if(a==='now')sync();if(a==='out'){auth=null;token='';localStorage.removeItem('ictauth');localStorage.removeItem('ictq');draw()}});
draw();sync();setInterval(()=>{if(!document.hidden)sync()},20000);addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
});
