// GitHub 비공개 저장소 2개에 저장하고 불러온다. 관리자 자료(adm)와 팀 자료(team)를 서로 다른 저장소에 둔다
// 묶음(lessons, checks 등) 하나가 파일 하나(db/lessons.json)이고, 넣은 파일은 files/ 아래에 둔다
// 저장은 잠깐 모아 한 번에 올린다. 다른 기기가 먼저 올렸으면 그 내용을 받은 뒤 내 것만 얹어 다시 올린다
(function(root){
const API='https://api.github.com',REPO={team:'bisu-team',adm:'bisu-admin'},err=(code,m,status)=>Object.assign(new Error(m),{code,status});
const enc=new TextEncoder(),b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const blobSha=async s=>{const b=enc.encode(s),h=enc.encode(`blob ${b.length}\0`),a=new Uint8Array(h.length+b.length);a.set(h);a.set(b,h.length);return [...new Uint8Array(await crypto.subtle.digest('SHA-1',a))].map(x=>x.toString(16).padStart(2,'0')).join('')};
// 문서 하나가 한 줄. 바뀐 줄만 기록에 남고, 이름 순서라 어느 기기에서 써도 같은 글이 된다
const dump=o=>'{\n'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+JSON.stringify(o[k])).join(',\n')+'\n}\n';
const nap=ms=>new Promise(r=>setTimeout(r,ms));
function client(token,fetch_){return async function call(method,url,body,o={}){let r;try{r=await fetch_(API+url,{method,cache:'no-store',headers:{Accept:o.accept||'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(o.etag?{'If-None-Match':o.etag}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})}catch(e){throw err('unavailable','인터넷 연결을 확인해 주세요.')}
 if(r.ok||r.status===304)return o.raw?r:r.json();
 let m='';try{m=(await r.json()).message||''}catch(e){}
 if(r.status===401)throw err('revoked','열쇠가 맞지 않거나 쓸 수 있는 날이 지났습니다.',401);
 if(r.status===429||r.status===403&&(r.headers.get('x-ratelimit-remaining')==='0'||/rate limit|abuse/i.test(m)))throw err('resource_exhausted','잠깐 동안 너무 많이 저장했습니다. 조금 뒤 다시 해 주세요.',r.status);
 if(r.status>=500)throw err('unavailable','GitHub이 잠시 답하지 않습니다.',r.status);
 throw err(r.status===403||r.status===404?'denied':'bad_request',m||'GitHub이 거절했습니다.',r.status)}}
// 저장소 하나
function repo(call,owner,name,opt){const at=`/repos/${encodeURIComponent(owner)}/${name}`,R={name,branch:'main',head:'',tree:'',blobs:{},files:{},data:{},subs:new Set(),q:[],past:new Set(),ready:null,etag:''};
 const heard=cs=>{for(const s of [...R.subs])if(!cs||cs.has(s.c))s.f()};
 R.info=()=>call('GET',at);
 const headNow=async()=>{const r=await call('GET',`${at}/commits/${encodeURIComponent(R.branch)}`,null,{raw:1,accept:'application/vnd.github.sha',etag:R.etag});if(r.status===304)return R.head;const sha=(await r.text()).trim();R.nextTag=r.headers.get('etag')||'';return sha};
 // 새로 올라온 것이 있으면 바뀐 묶음만 받는다. 방금 내가 올린 것보다 앞선 답이 오면 무시한다
 const pull0=async()=>{let h;try{h=await headNow()}catch(e){if(e.status!==409)throw e;await call('PUT',`${at}/contents/README.md`,{message:'저장소 준비',content:b64(enc.encode('비서 앱이 자료를 저장하는 곳입니다. 직접 고치지 마세요.\n')),branch:R.branch});h=await headNow()}
  if(h===R.head){R.etag=R.nextTag||R.etag;return}if(R.past.has(h))return;const tag=R.nextTag;
  const cm=await call('GET',`${at}/git/commits/${h}`),t=await call('GET',`${at}/git/trees/${cm.tree.sha}?recursive=1`),blobs={},files={};if(t.truncated)throw err('bad_request','저장소에 파일이 너무 많습니다.');
  for(const x of t.tree)if(x.type==='blob'){const m=/^db\/([a-z_]+)\.json$/.exec(x.path);if(m)blobs[m[1]]=x.sha;else if(x.path.startsWith('files/'))files[x.path.slice(6)]={sha:x.sha,size:x.size||0}}
  const ch=[...new Set([...Object.keys(blobs),...Object.keys(R.blobs)])].filter(c=>blobs[c]!==R.blobs[c]),got={};
  await Promise.all(ch.map(async c=>{if(!blobs[c]){got[c]={};return}const s=await(await call('GET',`${at}/git/blobs/${blobs[c]}`,null,{raw:1,accept:'application/vnd.github.raw+json'})).text();try{got[c]=JSON.parse(s)}catch(e){throw err('bad_request',`저장소의 db/${c}.json 파일을 읽을 수 없습니다. 직접 고쳤다면 되돌려 주세요.`)}}));
  if(R.head)R.past.add(R.head);Object.assign(R,{head:h,tree:cm.tree.sha,blobs,files,etag:tag});Object.assign(R.data,got);if(ch.length)heard(new Set(ch))};
 // 받기와 올리기는 한 줄로 세운다
 let line=Promise.resolve();const seq=f=>{const p=line.then(f,f);line=p.catch(()=>{});return p};
 R.pull=()=>seq(pull0);R.start=()=>R.ready||(R.ready=R.pull().catch(e=>{R.ready=null;throw e}));
 const send=async ops=>{for(let i=0;;i++){if(i||!R.head)await pull0();const nd={},nf={};
   for(const o of ops)if(o.file)nf[o.file]=o.sha;else{const m=nd[o.c]=nd[o.c]||{...(R.data[o.c]||{})};if(o.d)m[o.id]=o.d;else delete m[o.id]}
   const tree=[],sha={};for(const c in nd){const s=dump(nd[c]);sha[c]=await blobSha(s);if(sha[c]!==R.blobs[c]&&(R.blobs[c]||Object.keys(nd[c]).length))tree.push({path:`db/${c}.json`,mode:'100644',type:'blob',content:s});else if(!R.blobs[c])delete sha[c]}
   for(const f in nf)if(nf[f]?(R.files[f]||{}).sha!==nf[f]:R.files[f])tree.push({path:'files/'+f,mode:'100644',type:'blob',sha:nf[f]});
   if(!tree.length)return;
   const t=await call('POST',`${at}/git/trees`,{base_tree:R.tree,tree}),k=await call('POST',`${at}/git/commits`,{message:`자료 저장 ${ops.length}건`,tree:t.sha,parents:[R.head]});
   try{await call('PATCH',`${at}/git/refs/heads/${encodeURIComponent(R.branch)}`,{sha:k.sha,force:false})}catch(e){if(![409,422].includes(e.status)||i>=7)throw [409,422].includes(e.status)?err('unavailable','여러 기기에서 한꺼번에 저장하고 있습니다. 다시 눌러 주세요.'):e;await nap((opt.back||250)*(i+1)+Math.random()*(opt.back||250));continue}
   R.past.add(R.head);R.head=k.sha;R.tree=t.sha;R.etag='';for(const c in nd){R.data[c]=nd[c];if(sha[c])R.blobs[c]=sha[c]}for(const f in nf)if(nf[f])R.files[f]={sha:nf[f],size:(ops.find(o=>o.file===f)||{}).size||0};else delete R.files[f];heard(new Set(Object.keys(nd)));return}};
 let tm=null;const flush=()=>{tm=null;seq(async()=>{const a=R.q;R.q=[];if(!a.length)return;try{await send(a.flatMap(x=>x.ops));a.forEach(x=>x.ok())}catch(e){a.forEach(x=>x.no(e))}})};
 // 여러 건을 한 번의 저장으로 올린다. 올라간 뒤에 끝난다
 R.write=ops=>ops.length?new Promise((ok,no)=>{R.q.push({ops,ok,no});if(!tm)tm=setTimeout(flush,opt.wait??120)}):Promise.resolve();
 R.blob=async(u)=>(await call('POST',`${at}/git/blobs`,{content:b64(u),encoding:'base64'})).sha;
 R.read=async f=>{const x=R.files[f];if(!x)throw err('denied','저장소에 이 파일이 없습니다.',404);return new Uint8Array(await(await call('GET',`${at}/git/blobs/${x.sha}`,null,{raw:1,accept:'application/vnd.github.raw+json'})).arrayBuffer())};
 return R}
// 열쇠로 두 저장소를 열어 본다. 팀 저장소는 꼭 열려야 하고, 관리자 저장소는 관리자 기기에서만 열린다
async function open({token,owner,fetch:f=(...a)=>root.fetch(...a),every=30000,wait,back}){const call=client(token,f),S={owner,repos:{},adm:false};
 for(const k of ['team','adm']){const r=repo(call,owner,REPO[k],{wait,back});let i;try{i=await r.info()}catch(e){if(e.code!=='denied')throw e;if(k==='adm')continue;throw err('denied',`이 열쇠로는 ${owner}의 ${REPO.team} 저장소를 열 수 없습니다. 조직 이름과, 열쇠를 만들 때 고른 저장소를 확인해 주세요.`)}
  if(i.private!==true)throw err('public',`${REPO[k]} 저장소가 공개로 되어 있어 연결하지 않았습니다. GitHub에서 비공개(Private)로 바꿔 주세요.`);r.branch=i.default_branch||'main';
  S.repos[k]=r}
 S.adm=!!S.repos.adm;
 // 쓸 수 있는 열쇠인지: 어디에도 이어지지 않는 작은 조각을 하나 올려 본다. 빈 저장소는 먼저 준비한다
 S.check=async()=>{for(const r of Object.values(S.repos)){try{await r.start();await r.blob(enc.encode('확인'))}catch(e){if(e.code==='denied')throw err('denied',`${r.name} 저장소에 저장할 수 없는 열쇠입니다. 열쇠의 Contents 권한을 Read and write로 바꿔 주세요.`);throw e}}};
 const of=p=>{const [k,,c]=p.split('/'),r=S.repos[k];return {r,c}},no=()=>err('denied','이 기기의 열쇠로는 열 수 없는 자료입니다.');
 S.db={collection:p=>{const {r,c}=of(p);return {doc:id=>({set:d=>r?r.write([{c,id,d}]):Promise.reject(no()),delete:()=>r?r.write([{c,id,d:null}]):Promise.reject(no())}),
   onSnapshot:(f,bad=()=>{})=>{let on=1;if(!r){setTimeout(()=>on&&bad(no()));return()=>{on=0}}const s={c,f:()=>on&&f({docs:Object.entries(r.data[c]||{}).map(([id,d])=>({id,data:()=>structuredClone(d)})),metadata:{fromCache:false}})};r.start().then(()=>{if(on){r.subs.add(s);s.f()}},e=>on&&bad(e));return()=>{on=0;r.subs.delete(s)}}}},
  batch:async ops=>{const g={};for(const o of ops){const {r,c}=of(o.p);if(!r)throw no();(g[r.name]=g[r.name]||{r,a:[]}).a.push({c,id:o.id,d:o.d})}let n=0;for(const {r,a} of Object.values(g)){try{await r.start();await r.write(a)}catch(e){if(n)e.partial=1;throw e}n++}}};
 // 넣은 파일. 번호 앞부분이 어느 저장소인지 알려 준다
 const fr=id=>S.repos[String(id).split('-')[0]];
 S.assets={upload:async(b,o={})=>{const k=o.to||'adm',r=S.repos[k];if(!r)throw no();await r.start();const u=new Uint8Array(await b.arrayBuffer()),id=o.id||`${k}-${Date.now().toString(36)}${Math.random().toString(36).slice(2,8)}`,sha=await r.blob(u);await r.write([{file:id,sha,size:u.length}]);return {id}},
  ids:k=>Object.keys((S.repos[k]||{files:{}}).files),has:id=>{const r=fr(id);return !!r&&!!r.files[id]},delete:async id=>{const r=fr(id);if(r)await r.write([{file:id,sha:null}])},read:async id=>{const r=fr(id);if(!r)throw no();await r.start();if(!r.files[id])await r.pull();return r.read(id)},
  list:async()=>({usage:{bytes:Object.values(S.repos).flatMap(r=>Object.values(r.files)).reduce((n,x)=>n+x.size,0)}})};
 // 다른 기기가 올린 것 받기. 화면을 보고 있을 때만 묻는다
 S.poll=()=>Promise.all(Object.values(S.repos).map(r=>r.ready?r.pull().then(()=>0,e=>e):0)).then(a=>{const e=a.find(Boolean);S.bad&&S.bad(e||null)});
 let iv=every?setInterval(()=>{if(!root.document||!root.document.hidden)S.poll()},every):null;S.close=()=>{clearInterval(iv);iv=null};
 return S}
// 이 기기에 둔 열쇠
const KEY='bisu-gh',saved=()=>{try{const x=JSON.parse(root.localStorage.getItem(KEY)||'null');return x&&x.t&&x.o?x:null}catch(e){return null}};
const GH={REPO,open,dump,blobSha,saved,now:null,
 owner:()=>{const m=/^([a-z0-9-]+)\.github\.io$/i.exec(root.location?root.location.hostname:'');return m?m[1]:''},
 okOwner:o=>/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(o),okToken:t=>/^github_pat_[A-Za-z0-9_]{20,}$/.test(t),
 async use(o,t){const s=await open({owner:o,token:t});if(GH.now)GH.now.close();return GH.now=s},
 async link(o,t){const s=await open({owner:o,token:t});try{await s.check()}catch(e){s.close();throw e}root.localStorage.setItem(KEY,JSON.stringify({o,t}));if(GH.now)GH.now.close();return GH.now=s},
 unlink(){root.localStorage.removeItem(KEY);if(GH.now)GH.now.close();GH.now=null},
 // 앱이 쓰는 기능. sample은 관리자가 이 기기에 Claude 열쇠를 넣었을 때만 있다(claude.js)
 cap:n=>n==='assets'?GH.now&&GH.now.assets:n==='sample'?(root.CLD&&root.CLD.on()?root.CLD:null):n==='tts'&&root.speechSynthesis?{speak:t=>new Promise(r=>{const u=GH.u=new SpeechSynthesisUtterance(t);u.lang='ko-KR';u.onend=u.onerror=()=>r();root.speechSynthesis.cancel();root.speechSynthesis.speak(u)}),stop:async()=>root.speechSynthesis.cancel()}:null};
if(typeof module!=='undefined'&&module.exports)module.exports=GH;else root.GH=GH;
})(typeof window!=='undefined'?window:globalThis);
