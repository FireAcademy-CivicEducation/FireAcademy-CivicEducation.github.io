// 이름, 생년월일, 연락처를 두는 곳. 이 기기에만 둔다: PC 앱으로 설치하면 폴더, 아니면 브라우저 안(IndexedDB)
// 앱 저장소(db)에는 접수 번호, 날짜, 단체 이름, 인원, 실적의 운영 교관 이름과 계급이 올라간다. 폴더 이름은 기존 실적관리앱의 폴더와 겹치지 않게 정했다
const FD_ROOT='D:\\',FD_DIR=FD_ROOT+'비서 앱',FD_STAT=FD_DIR+'\\교육실적',FD_DATA=FD_DIR+'\\앱자료',FD_JSON=FD_DATA+'\\기록.json';
const LOC={map:new Map(),ok:false,err:'',st:'wait',d:null,install:'',warn:'',meta:{},sig:{},q:Promise.resolve(),timer:null,on:()=>{},say:()=>{},caps:{}};
const SET=()=>(D.set||[]).find(x=>x.id==='main')||{},isWin=()=>LOC.st==='on',msgOf=e=>e&&(e.message||e.code)||String(e);
// 폴더를 쓰기로 한 뒤 웹이나 휴대폰에서 열면 적지 않는다(두 곳에 나뉘지 않게)
const locOpen=()=>LOC.ok&&(LOC.st==='on'||!SET().folder);
const locWhy=()=>LOC.st==='ask'||LOC.st==='denied'?'「개인정보 보관」 화면에서 폴더 사용을 먼저 허락해 주세요.':LOC.st==='err'?LOC.err:LOC.st==='web'&&SET().folder?'이름과 연락처는 PC 앱에서 적어 주세요.':LOC.err||'아직 불러오는 중입니다. 잠시 뒤 다시 눌러 주세요.';
const LDB=(()=>{let p=null;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('assistant-app-local',1);r.onupgradeneeded=()=>{r.result.createObjectStore('rows',{keyPath:'id'});r.result.createObjectStore('meta')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}).catch(e=>{p=null;throw e}));
 const run=async(s,m,f)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error)})};
 return {all:()=>run('rows','readonly',s=>s.getAll()),write:(put,del)=>run('rows','readwrite',s=>{put.forEach(r=>s.put(r));del.forEach(i=>s.delete(i))}),get:k=>run('meta','readonly',s=>s.get(k)),set:(k,v)=>run('meta','readwrite',s=>{s.put(v,k)})}})();
// [{id,d}] d가 null이면 지운다. 다 쓴 뒤에만 화면의 자료를 바꾼다
async function locWrite(ops){if(!ops.length)return;if(!LOC.ok)throw Object.assign(new Error(locWhy()),{code:'local'});
 const m=new Map(LOC.map);for(const o of ops)o.d?m.set(o.id,{...o.d,id:o.id}):m.delete(o.id);
 if(isWin())await fdSave(m);else{await LDB.write(ops.filter(o=>o.d).map(o=>({...o.d,id:o.id})),ops.filter(o=>!o.d).map(o=>o.id));LOC.meta.changed=1;await LDB.set('changed',1);try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}}
 LOC.map=m;fdTouch()}
const cap=async n=>n==='sample'&&!ST.me?null:GH.cap(n)||null; // Claude는 관리자로 들어왔을 때만
// 기록이 남아 있는데 이 기기에 개인정보가 없는 것, 기록은 지워졌는데 개인정보만 남은 것, 보관 기간이 지난 것
const locGone=()=>!LOC.ok||LOC.st==='web'&&SET().folder?[]:[...D.certs.filter(c=>!c.purged),...D.lessons.filter(l=>l.pc&&!l.purged)].filter(x=>!LOC.map.has(x.id));
const locOrphan=()=>{if(!locOpen()||!STO.got.certs||!STO.got.lessons||!STO.got.tel)return [];const ids=new Set([...D.lessons,...D.certs,...D.tel].map(x=>x.id));return [...LOC.map.keys()].filter(i=>!ids.has(i))};
const locOver=()=>{const k=+SET().keep||0;if(!k||!locOpen())return [];const cut=(+T.slice(0,4)-k)+T.slice(4);const ids=new Set(D.lessons.map(l=>l.id));return [...D.lessons.filter(l=>l.date<cut&&(LOC.map.has(l.id)||D.certs.some(c=>c.lesson===l.id&&LOC.map.has(c.id)))),...D.certs.filter(c=>!ids.has(c.lesson)&&LOC.map.has(c.id)&&(LOC.map.get(c.id).date||c.issuedOn)<cut)]};
// 폴더를 쓰기 시작하면 이름과 연락처는 PC 앱에서만 적게 한다(두 곳에 나뉘지 않게). 「개인정보 보관」에서 끌 수 있다
function fdOnly(){if(!isWin()||LOC.only||!STO.got.set||SET().folder!=null)return;LOC.only=1;put1({c:'set',id:'main',d:{...strip(SET()),folder:true}}).then(()=>LOC.on()).catch(()=>{LOC.only=0})}
async function locInit(){let d=await cap('desktop');LOC.d=d;if(!d||!d.fs||await d.os.platform().catch(()=>'')!=='win32'){try{LOC.install=d&&d.install?await d.install.state():''}catch(e){}LOC.st='web';
  try{const r=await LDB.all();LOC.map=new Map(r.map(x=>[x.id,x]));LOC.meta={backupAt:await LDB.get('backupAt'),changed:await LDB.get('changed')};LOC.ok=true}catch(e){LOC.err='이 창에서는 기기 안에 저장할 수 없습니다. 시크릿 창이 아닌 보통 창으로 열어 주세요.'}LOC.on();return}
 d.app.dock.setIcon(fdIcon()).catch(()=>{});await fdCheck()}
function fdIcon(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#101a21';g.fillRect(0,0,256,256);g.fillStyle='#1b46e0';g.fillRect(36,48,184,112);g.fillStyle='#eef3f6';g.fillRect(56,120,32,24);g.fillRect(100,96,32,48);g.fillRect(144,72,32,72);g.fillRect(84,184,88,20);return c.toDataURL('image/png')}
async function fdCheck(n=6){const s=await LOC.d.permissions.state('full-access').catch(()=>'unavailable');if(s==='granted')return fdOpen();if(s==='unavailable'&&n>0){setTimeout(()=>fdCheck(n-1),2000);return}
 LOC.st=s==='prompt'?'ask':s==='denied'?'denied':'err';LOC.err='폴더 사용을 허락할 수 없는 상태입니다. Claude 데스크톱 앱에 로그인했는지 확인하고 다시 열어 주세요.';LOC.ok=false;LOC.on()}
async function fdAsk(){try{LOC.st==='denied'?await LOC.d.permissions.manage():await LOC.d.permissions.request(['full-access'])}catch(e){}await fdCheck(0)}
async function fdRead(p){const v=JSON.parse(await LOC.d.fs.readFile(p,'utf8'));if(!v||v.mark!==P.OWN||!Array.isArray(v.rows))throw new Error('이 앱의 기록 파일이 아닙니다.');return v.rows}
async function fdOpen(){const fs=LOC.d.fs;try{if(!await fs.exists(FD_ROOT))throw new Error('이 PC에 D 드라이브가 없습니다.');for(const p of ['접수','이수증','교육실적','앱자료'])await fs.mkdir(`${FD_DIR}\\${p}`,{recursive:true});
  let r;if(await fs.exists(FD_JSON)){try{r=await fdRead(FD_JSON)}catch(e){r=await fdRead(FD_JSON+'.bak')}}else if(await fs.exists(FD_JSON+'.bak'))r=await fdRead(FD_JSON+'.bak');else r=await LDB.all().catch(()=>[]);
  LOC.map=new Map(r.map(x=>[x.id,x]));if(!await fs.exists(FD_JSON))await fdSave(LOC.map);try{LOC.sig=JSON.parse(localStorage.getItem('as-fd')||'{}')}catch(e){}LOC.st='on';LOC.err='';LOC.ok=true;fdTouch();fdOnly()}
 catch(e){LOC.st='err';LOC.ok=false;LOC.err=`폴더의 기록을 열지 못했습니다. ${msgOf(e)} 기록을 지키려고 아무것도 바꾸지 않았습니다.`}LOC.on()}
const fdRun=f=>LOC.q=LOC.q.catch(()=>{}).then(f),fdBusy=e=>['EBUSY','EPERM','EACCES'].some(c=>msgOf(e).startsWith(c));
// 새 파일에 다 쓴 다음 이름을 바꿔, 쓰다 멈춰도 앞 기록이 남게 한다
const fdSave=map=>fdRun(async()=>{const fs=LOC.d.fs,t=FD_JSON+'.새로쓰는중';await fs.writeFile(t,JSON.stringify({mark:P.OWN,savedAt:new Date().toISOString(),rows:[...map.values()]},null,1),'utf8');if(await fs.exists(FD_JSON))await fs.copyFile(FD_JSON,FD_JSON+'.bak');await fs.rename(t,FD_JSON)});
function fdTouch(ms=1200){if(!isWin()||!loaded(['lessons','certs','set']))return;clearTimeout(LOC.timer);LOC.timer=setTimeout(()=>fdRun(fdSync).catch(e=>{LOC.warn='엑셀 대장을 만들지 못했습니다. 기록은 저장되어 있습니다. '+msgOf(e);fdTouch(60000);LOC.on()}),ms)}
const fdMark=(k,v)=>{LOC.sig[k]=v;try{localStorage.setItem('as-fd',JSON.stringify(LOC.sig))}catch(e){}},stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${M.today()} ${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`};
const fdPath={s:y=>`${FD_STAT}\\${y}년 교육 실적 관리대장.xlsx`,r:y=>`${FD_DIR}\\접수\\${y}년 접수·관리대장.xlsx`,c:y=>`${FD_DIR}\\이수증\\${y}년 이수증 발급대장.xlsx`};
// 바뀐 해의 대장만 다시 만든다. 엑셀에서 고쳐 둔 실적 대장은 지우지 않고 따로 남긴다
async function fdSync(){if(!isWin()||!loaded(['lessons','certs','set']))return;const fs=LOC.d.fs,busy=[],yr=s=>+String(s||'').slice(0,4),L=D.lessons,C=D.certs;
 const src={s:[P.recs(L),x=>yr(x.date)],r:[L.filter(l=>l.seq),l=>yr(l.rcvAt)],c:[C,c=>c.year]};
 for(const k of ['s','r','c']){const [a,f]=src[k],ys=new Set([...a.map(f),...Object.keys(LOC.sig).filter(x=>x[0]===k).map(x=>+x.slice(1))]);for(const y of ys){if(!y)continue;const q=a.filter(x=>f(x)===y),path=fdPath[k](y),has=await fs.exists(path);if(!q.length&&!has)continue;
  const rel=k==='c'?[...q,...L.filter(l=>q.some(c=>c.lesson===l.id))]:q,ver=String(P.crc(new TextEncoder().encode(JSON.stringify([rel,k==='s'?SET():rel.map(x=>LOC.map.get(x.id)||0)])))),was=LOC.sig[k+y]||{};if(has&&was.ver===ver)continue;
  // 개인정보가 하나도 없는 상태로 있던 대장을 덮지 않는다
  const own=k==='c'?q.filter(x=>!x.purged):k==='r'?q.filter(x=>x.pc&&!x.purged):[],lost=own.filter(x=>!LOC.map.has(x.id)).length;if(has&&lost&&lost===own.length)continue;
  try{const now=has?P.crc(await fs.readFile(path)):0;if(has&&(now!==was.crc||lost)){const to=`${k==='s'?FD_STAT+'\\엑셀에서 고친 판':FD_DATA+'\\이전 대장'}`;await fs.mkdir(to,{recursive:true});await fs.copyFile(path,`${to}\\${stamp()} ${path.split('\\').pop()}`);if(k==='s'&&was.crc)LOC.say('엑셀에서 직접 고친 관리대장이 있어 「엑셀에서 고친 판」 폴더에 따로 남겼습니다.')}
   const XL=await xlLib(),b=await P.bytes(XL,k==='s'?P.perfBook(XL,y,q,SET()):P.ledger(XL,{L,C,loc:LOC.map,year:y,part:k}));await fs.writeFile(path,b);fdMark(k+y,{ver,crc:P.crc(b)})}catch(e){busy.push(path.split('\\').pop()+(fdBusy(e)?'':` (${msgOf(e)})`))}}}
 const w=busy.length?`${busy.join(', ')} 파일을 새로 고치지 못했습니다. 엑셀에서 열려 있으면 닫아 주세요. 기록은 저장되어 있습니다.`:'';if(busy.length)fdTouch(20000);if(w!==LOC.warn){LOC.warn=w;LOC.on()}}
const libs={},lib=(src,f)=>f()?Promise.resolve(f()):libs[src]||(libs[src]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=()=>res(f());s.onerror=()=>{delete libs[src];rej(new Error('파일을 만드는 도구를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'))};document.head.append(s)}));
const xlLib=()=>lib('exceljs.min.js',()=>window.ExcelJS),certTpl=async()=>{const t=((baseOf('cert')||{}).v||{}).tpl;if(!t)throw new Error('이수증 양식이 없습니다. 설정에서 처음 자료 파일을 다시 넣어 주세요.');return t};
// 내려받기
async function saveFile(name,data){const b=new Blob([data]);const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return 1}
// 이수증 한글 파일. 한글 파일(.hwpx)로 바로 받는다
async function saveCerts(cs,open){const TPL=await certTpl(),name=P.certName(cs,LOC.map),b=P.hwpx(TPL,cs,LOC.map);
 if(!isWin()){await saveFile(name,b);return '이수증 한글 파일을 받았습니다.'}
 const dir=`${FD_DIR}\\이수증\\${cs[0].year}년`,path=`${dir}\\${name}`;await LOC.d.fs.mkdir(dir,{recursive:true});try{await LOC.d.fs.writeFile(path,b)}catch(e){if(!fdBusy(e))throw e;if(!open)throw new Error('이수증 파일이 한글에서 열려 있습니다. 닫고 다시 눌러 주세요.')}
 const add=cs.map(c=>LOC.map.get(c.id)).filter(l=>!(l.files||[]).includes(path)).map(({id,...l})=>({id,d:{...l,files:[...(l.files||[]),path]}}));if(add.length)await locWrite(add);if(open)await LOC.d.shell.openPath(path);return `이수증을 저장했습니다. ${path}`}
// 이 기록들만 쓰던 이수증 파일을 휴지통으로 옮긴다. 다른 사람과 함께 든 파일은 둔다
async function trashCerts(rows,keep){if(!isWin())return '';const ids=new Set(rows.map(r=>r.id)),other=new Set([...LOC.map.values()].filter(l=>!ids.has(l.id)).flatMap(l=>l.files||[]));let sh=0,no=0;for(const p of new Set(rows.flatMap(r=>r.files||[]))){if(p===keep||!p.startsWith(FD_DIR+'\\이수증\\')||p.includes('..'))continue;if(other.has(p)){sh++;continue}try{if(await LOC.d.fs.exists(p))await LOC.d.shell.trashItem(p)}catch(e){no++}}
 return sh?' 여러 명이 함께 든 이수증 파일은 폴더에 그대로 있습니다.':no?' 이수증 파일은 옮기지 못했으니 폴더에서 직접 지워 주세요.':''}
async function fdShow(k){const f=fdPath[k](ST.yr||T.slice(0,4)),dir={s:FD_STAT,r:FD_DIR+'\\접수',c:FD_DIR+'\\이수증'}[k];try{await LOC.d.fs.exists(f)?await LOC.d.shell.showItemInFolder(f):await LOC.d.shell.openPath(dir)}catch(e){LOC.say(`폴더를 열지 못했습니다. 탐색기에서 ${dir} 폴더를 열어 주세요.`)}}
