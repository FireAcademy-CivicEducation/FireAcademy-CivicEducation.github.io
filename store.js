// 저장하는 곳. 호스트 자료(adm)와 팀 자료(team)를 GitHub 비공개 저장소 2개에 나눠 둔다. 올리고 받는 일은 gh.js가 한다
const COL={lessons:'team',checks:'team',laws:'adm',msg:'team',tmr:'team',mtg:'team',members:'team',fix:'team',conf:'team',logs:'team',sheets:'team',sv:'team',svr:'team',reports:'adm',items:'adm',mats:'adm',asks:'adm',todos:'adm',me:'adm',tel:'adm',certs:'adm',files:'adm',set:'adm',lock:'adm',base:'team'};
const D=Object.fromEntries(Object.keys(COL).map(k=>[k,[]]));D.conf={};
const STO={db:null,mode:'',subs:{},want:new Set(),got:{},on:()=>{},fail:()=>{},net:()=>{}};
const path=c=>`${COL[c]}/db/${c}`,wait=ms=>new Promise(r=>setTimeout(r,ms)),strip=({id,...x})=>x;
// 전에 「관리자」로 적어 둔 적은 사람은 「호스트」로 보여 준다
const HN=x=>x&&(x.by==='관리자'||x.rby==='관리자')?{...x,...(x.by==='관리자'?{by:'호스트'}:{}),...(x.rby==='관리자'?{rby:'호스트'}:{})}:x;
const setD=(c,a)=>{a=a.map(HN);if(c==='conf')D.conf=a.find(x=>x.id==='main')||{};else D[c]=a;if(c==='base')setBase();if(c==='svr'||c==='lessons')GF.mark(D.lessons,D.svr,KD.S5)};
// 처음 자료: 공개되는 앱 코드에 두지 않는 양식(운영일지, 문항, 점검표)과 교육훈련 일정, 날씨 설정
const baseOf=k=>D.base.find(x=>x.id===k),setBase=()=>{P.fill((baseOf('cert')||{}).v);KD.fill((baseOf('forms')||{}).v);CAMP.fill((baseOf('camp')||{}).v)},hasBase=()=>!!baseOf('forms')&&!!baseOf('cert');
const mem={};
// 한 해 예산. 호스트 저장소의 set 묶음에 둔다
const BUD=()=>((D.set||[]).find(x=>x.id==='budget')||{}).v||{},budOf=y=>BUD()[y]||{total:0,used:0};
// 전에 팀 저장소에 두었던 보고, 물품, 확인할 법령, 예산을 호스트 저장소로 옮긴다. 호스트 저장소에 먼저 쓰고, 다 쓴 뒤에 팀 저장소에서 지운다
// 중간에 끊기면 다음에 다시 한다. 붙은 파일은 번호의 앞부분만 바꿔 같은 이름으로 두므로 다시 해도 겹치지 않고, 호스트 저장소에 있는 것을 보고 나서 팀 것을 지운다. 옮긴 건수를 돌려준다
async function toAdm(){if(!STO.db||!GH.now||!GH.now.adm)return 0;await GH.now.poll();const A=GH.now.assets,get=c=>new Promise((ok,no)=>{const f=STO.db.collection('team/db/'+c).onSnapshot(s=>{ok(s.docs.map(d=>({...d.data(),id:d.id})));setTimeout(()=>f())},no)}),now=c=>new Promise((ok,no)=>{const f=STO.db.collection('adm/db/'+c).onSnapshot(s=>{ok(new Set(s.docs.map(d=>d.id)));setTimeout(()=>f())},no)}),add=[],del=[];
 const B=D.conf.budget;
 const mv=async f=>{if(!/^team-/.test(f.id))return f;const id='adm-'+f.id.slice(5);if(!A.has(id)){let u;try{u=await A.read(f.id)}catch(e){if(e.status===404)return f;throw e}await A.upload(new Blob([u]),{to:'adm',id})}return {...f,id}};
 for(const c of ['reports','items','laws']){const q=await get(c);if(!q.length)continue;const has=await now(c);for(const o of q){del.push({p:'team/db/'+c,id:o.id,d:null});const d=strip(o);if((d.fs||[]).length){const fs=[];for(const f of d.fs)fs.push(await mv(f));d.fs=fs}if(!has.has(o.id))add.push({p:'adm/db/'+c,id:o.id,d})}}
 if(B)add.push({p:'adm/db/set',id:'budget',d:{v:{...B,...BUD()}}});if(add.length)await STO.db.batch(add);
 if(B){const {budget,...r}=strip(D.conf);await put1({c:'conf',id:'main',d:r})}
 if(del.length)await STO.db.batch(del);for(const i of A.ids('team'))if(/^team-/.test(i)&&A.has('adm-'+i.slice(5)))await A.delete(i).catch(()=>{});return del.length+(B?1:0)}
// 이 기기에 넣어 둔 열쇠로 연다. 결과: '' 열림, 'none' 열쇠 없음, 그 밖에는 까닭
async function openStore(){STO.db=null;STO.mode='';const k=GH.saved();if(!k)return 'none';try{useStore(await GH.use(k.o,k.t));return ''}catch(e){return e}}
function useStore(s){STO.db=s.db;STO.mode='db';s.bad=e=>STO.net(e)}
function watch(names){STO.want=new Set(names);for(const c of Object.keys(COL)){const want=names.includes(c);if(!want){if(STO.subs[c])STO.subs[c]();delete STO.subs[c];STO.got[c]=0;setD(c,[])}
 else if(want&&!STO.subs[c]){if(!STO.db){STO.subs[c]=()=>{};STO.got[c]=1;setD(c,Object.values(mem[c]||{}));continue}
 STO.subs[c]=STO.db.collection(path(c)).onSnapshot(s=>{setD(c,s.docs.map(d=>({...d.data(),id:d.id})));if(!s.metadata.fromCache)STO.got[c]=1;STO.on(c)},e=>{delete STO.subs[c];STO.want.has(c)&&!['revoked','denied','public'].includes(e&&e.code)&&setTimeout(()=>STO.want.has(c)&&!STO.subs[c]&&watch([...STO.want]),5000);STO.fail(e)})}}}
const loaded=names=>names.every(c=>STO.got[c]);
// 하나 쓰기. d가 null이면 지운다. 잠깐 막힌 것은 조금 쉬었다가 다시 한다
async function put1({c,id,d}){d=GF.clean(d);if(!STO.db){const m=mem[c]=mem[c]||{};if(d)m[id]={...d,id};else delete m[id];setD(c,Object.values(m));STO.on(c);return}
 const r=STO.db.collection(path(c)).doc(id);for(let i=0;;i++)try{await(d?r.set(d):r.delete());const a=(c==='conf'?(D.conf.id?[D.conf]:[]):D[c]).filter(x=>x.id!==id);if(STO.subs[c])setD(c,d?[...a,{...d,id}]:a);return}catch(e){if(i>4||!['unavailable','resource_exhausted'].includes(e&&e.code))throw e;await wait(400*2**i+Math.random()*300)}}
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const find=(c,id)=>c==='_loc'?LOC.map.get(id)||null:c==='conf'?(D.conf.id?D.conf:null):D[c].find(x=>x.id===id)||null;
// 여러 건은 저장소마다 한 번에 올린다
async function putAll(ops,step){ops=ops.map(o=>({...o,d:GF.clean(o.d)}));if(!ops.length)return;if(!STO.db||ops.length===1){for(const [i,o] of ops.entries()){await put1(o);step&&step(i+1,ops.length)}return}
 step&&step(0,ops.length);for(let i=0;;i++)try{await STO.db.batch(ops.map(o=>({p:path(o.c),id:o.id,d:o.d})));break}catch(e){if(i>3||!['unavailable','resource_exhausted'].includes(e&&e.code))throw e;await wait(600*2**i)}
 for(const {c,id,d} of ops)if(STO.subs[c]){const a=(c==='conf'?(D.conf.id?[D.conf]:[]):D[c]).filter(x=>x.id!==id);setD(c,d?[...a,{...d,id}]:a)}step&&step(ops.length,ops.length)}
// 이 기기에 둘 것(_loc)을 먼저 쓰고, 앱 저장소에 쓰지 못하면 되돌린다
async function saveAll(ops,step){const lo=ops.filter(o=>o.c==='_loc'),old=lo.map(o=>{const p=LOC.map.get(o.id);return {id:o.id,d:p?strip(p):null}});await locWrite(lo);try{await putAll(ops.filter(o=>o.c!=='_loc'),step)}catch(e){if(lo.length&&!e.partial)await locWrite(old).catch(()=>{});throw e}fdTouch()}
async function hash(salt,pin){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pin));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const mkPin=async pin=>{const salt=newId();return {salt,pin:await hash(salt,pin)}},okPin=async(m,p)=>await hash(m.salt,p)===m.pin;
// 호스트 비밀번호. 글자 그대로는 저장하지 않고, 20만 번 섞은 값만 호스트 자료에 둔다
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),mix=async(p,salt,it)=>b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:it},await crypto.subtle.importKey('raw',new TextEncoder().encode(p.normalize('NFC')),'PBKDF2',false,['deriveBits']),256));
const mkKey=async p=>{const salt=b64(crypto.getRandomValues(new Uint8Array(16)));return {salt,it:200000,key:await mix(p,salt,200000)}},okKey=async(k,p)=>await mix(p,k.salt,k.it)===k.key;
