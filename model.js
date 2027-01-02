// 자료를 계산하는 곳. 화면과 저장을 모르고, 날짜와 자료만 받아 답을 낸다(시험/model.test.js로 확인)
(function(root){
const U=d=>{const [y,m,a]=d.split('-').map(Number);return Date.UTC(y,m-1,a)},iso=t=>new Date(t).toISOString().slice(0,10);
const add=(d,n)=>iso(U(d)+n*864e5),diff=(a,b)=>Math.round((U(b)-U(a))/864e5); // diff(오늘,그날)이 양수면 앞으로
const wd=d=>'일월화수목금토'[new Date(U(d)).getUTCDay()],isWk=d=>'토일'.includes(wd(d));
const md=d=>`${+d.slice(5,7)}월 ${+d.slice(8)}일`,mdw=d=>md(d)+`(${wd(d)})`,ym=d=>d.slice(0,7);
const today=(t=new Date())=>`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
const addM=(m,n)=>{const [y,a]=m.split('-').map(Number),k=y*12+a-1+n;return `${Math.floor(k/12)}-${String(k%12+1).padStart(2,'0')}`},diffM=(a,b)=>{const f=x=>+x.slice(0,4)*12+ +x.slice(5,7);return f(b)-f(a)};
// 그달의 같은 날. 없는 날이면 그달 마지막 날(1월 31일의 다음 달은 2월 28일)
const nextM=(d,n=1)=>{const m=addM(ym(d),n),last=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate();return `${m}-${String(Math.min(+d.slice(8),last)).padStart(2,'0')}`};
const when=(T,d)=>{const n=diff(T,d);return n<0?`${-n}일 지남`:n===0?'오늘까지':n===1?'내일까지':`${md(d)}까지`};
const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0),by=(f)=>(a,b)=>f(a)<f(b)?-1:f(a)>f(b)?1:0;
// 시작 시각. 예전에 적은 것은 시(h)만 있다
const st=l=>l.s||String(l.h).padStart(2,'0')+':00',hm=l=>{const [a,b]=st(l).split(':').map(Number);return a+'시'+(b?` ${b}분`:'')},sortL=a=>[...a].sort(by(l=>l.date+st(l)));
// 다른 교육과 함께 진행한 접수. 실적은 주인 교육에만 적는다
const isSub=(D,l)=>{if(!l.with||l.with===l.id)return false;const o=D.lessons.find(x=>x.id===l.with);return !!o&&!o.with},// 실습장은 여러 곳을 쓸 수 있어 '가실, 나실'처럼 쉼표로 이어 적어 둔다
pls=l=>[...new Set(String(l.place||'').split(', ').filter(Boolean))],
// 실적을 적을 교육: 지난 교육과 오늘 하는 교육. 접수에 있으면 그날 저절로 나온다
due=(D,T)=>sortL(D.lessons.filter(l=>l.date<=T&&l.done==null&&!isSub(D,l))),undone=(D,T)=>sortL(D.lessons.filter(l=>l.date<T&&l.done==null&&!isSub(D,l)));
// 성을 가린다: 홍길동 → ○길동. 이미 가린 이름은 그대로 둔다
const mask=s=>s.normalize('NFC').replace(/([가-힣])(?=[○◯])/g,'$1 ').split(/[^가-힣A-Za-z○◯]+/).map(x=>x.trim()).filter(Boolean).map(x=>/^[○◯]/.test(x)?'○'+x.slice(x.length>3?2:1):[...x].length<2?'○':'○'+[...x].slice([...x].length>=3&&/^(남궁|황보|제갈|사공|선우|서문|독고)/.test(x)?2:1).join(''));
// 전화번호, 주민등록번호, 전자우편으로 보이는 글
// 숫자로만 저장된 주민등록번호와 휴대폰 번호. 앞의 0이 빠졌으면 채워서 생년월일이 맞는지 본다
const numPrivate=(v,c)=>{const s=String(v);if(!/^\d{10,13}$/.test(s)||/,/.test(c.numFmt||''))return false;const r=s.padStart(13,'0'),m=+r.slice(2,4),d=+r.slice(4,6);return /^1[016789]\d{8}$/.test(s)||m>0&&m<13&&d>0&&d<32&&/[1-8]/.test(r[6])};
const noteText=c=>{const n=c.note;return !n?'':typeof n==='string'?n:(n.texts||[]).map(x=>x.text).join('')};
// 숫자로만 저장된 휴대폰 번호(앞의 0이 빠진 것)도 찾는다
const cellPrivate=c=>{const v=c.value,o=v&&typeof v==='object'&&!(v instanceof Date);if(typeof v==='number')return numPrivate(v,c);if(o&&typeof v.result==='number'&&numPrivate(v.result,c))return true;const t=!o?(typeof v==='string'?v:''):[v.richText?v.richText.map(x=>x.text).join(''):'',v.text&&v.text.richText?v.text.richText.map(x=>x.text).join(''):v.text,v.hyperlink&&/^mailto:/i.test(v.hyperlink)?v.hyperlink.slice(7):'',typeof v.result==='string'?v.result:'',typeof v.formula==='string'?(v.formula.match(/"[^"]*"/g)||[]).join(' '):''].join(' ');return isPrivate(t)};
const bookPrivate=wb=>{for(const w of wb.worksheets){if(isPrivate(w.name))return '시트 이름';let bad='';(w._rows||[]).forEach(r=>r&&r._cells.forEach(c=>{if(c&&!bad&&(cellPrivate(c)||isPrivate(noteText(c))))bad=c.address}));if(bad)return `${w.name} 시트의 ${bad} 칸`}return ''};
const isPrivate=s=>/\d{2,4}[-. )]\d{3,4}[-. ]\d{4}|01[016789]\d{7,8}|\d{6}[-\s]?[1-8]\d{6}|[\w.+-]+@[\w-]+\.\w/.test(String(s||''));
const need=(D,T,it)=>sum(D.lessons.filter(l=>l.course===it.course&&l.date>=T&&l.done==null&&diff(T,l.date)<=14),l=>l.count)*(+it.per||0);
const short=(D,T,it)=>Math.max(0,need(D,T,it)-(+it.have||0));
const checked=(D,date,place)=>D.checks.filter(c=>c.date===date&&c.place===place).sort(by(c=>c.at||'')).pop();
// 고치지 않은 이상: 그 실습장의 마지막 점검이 이상이면 남아 있는 것으로 본다
const lastCheck=(D,place)=>D.checks.filter(c=>c.place===place).sort(by(c=>c.date+(c.at||''))).pop();
const ready=(D,T,l)=>{const w=[];if(!l.ok)w.push('확정 전');if(l.date===T){const c=pls(l).map(p=>checked(D,T,p));if(c.some(x=>!x))w.push('점검 전');if(c.some(x=>x&&!x.ok))w.push('이상 있음')}
 if(l.done==null&&D.items.some(it=>{if(it.course!==l.course||!short(D,T,it)||l.date<T||diff(T,l.date)>14)return false;let left=+it.have||0;for(const x of sortL(D.lessons.filter(x=>x.course===it.course&&x.date>=T&&x.done==null))){left-=x.count*it.per;if(x.id===l.id)return left<0}return false}))w.push('물품 모자람');return w};
// 최근 30일에 실적은 적었는데 운영일지가 없는 교육
const noLog=(D,T)=>sortL(D.lessons.filter(l=>l.date<=T&&diff(l.date,T)<=30&&l.done!=null&&!isSub(D,l)&&!(D.logs||[]).some(x=>x.id===l.id)));
// 챙길 일: 적어 둔 자료에서 빠진 것과 기한이 가까운 것을 찾는다. team이 참이면 팀원도 본다
function todos(D,T,me,X={}){const o=[],p=(key,t,due,late,team,y,go,x)=>o.push({key,t,due,w:due?when(T,due):'',late:!!late||!!due&&due<=T,team,y,go,x});
 const td=D.lessons.filter(l=>l.date===T),pl=[...new Set(sortL(td).flatMap(pls))];
 const fs=(D.conf.places||[]).concat(pl.filter(a=>!(D.conf.places||[]).includes(a))).map(a=>({...facSt(D,T,a,X),a,on:facSt(D,T,a,X).a})),ck=(key,name,q)=>{if(!q.length)return;const u=q.filter(f=>f.use),l=u.length&&sortL(td).find(l=>pls(l).some(x=>u.some(f=>f.a===x)));p(key,`${name} 미실시 ${q.length}곳`,T,1,1,`${q.map(f=>f.a).join(', ')}.${l&&key==='chk:pre'&&u.length<q.length?` 오늘 ${hm(l)}부터 교육에 쓰는 곳은 ${u.map(f=>f.a).join(', ')}입니다.`:''}`,'fac');Object.assign(o[o.length-1],{w:l&&key==='chk:pre'?`오늘 ${hm(l)} 전`:'오늘',pl:q.map(f=>f.a)})};
 ck('chk:pre','교육 전 점검',fs.filter(f=>f.k==='pre'||f.k==='both'));ck('chk:post','교육 후 점검',fs.filter(f=>f.on&&(f.k==='post'||f.k==='both')));
 for(const f of fs)if(f.k==='bad'){p('bad:'+f.a,f.a+' 이상 고치기',f.c.date,1,1,`${mdw(f.c.date)} 점검에서 이상이 있다고 적었습니다.${me?' 고친 뒤 다시 점검하고 아래 단추를 눌러 주세요.':''}`,'fac',f.c.note);o[o.length-1].w='고칠 것'}
 for(const r of D.reports)if(!r.done&&diff(T,r.due)<=7)p('rpt:'+r.id,r.title,r.due,0,0,'보고 기한이 가까워졌는데 아직 끝났다는 표시가 없습니다.','rpt',r.text);
 if(me)for(const a of D.asks)if(!a.done){p('ask:'+a.id,a.from+' 문의 답장','',diff(a.date,T)>=2,0,`${mdw(a.date)}에 문의를 받았고 답장했다는 표시가 없습니다.${a.q?' 문의 내용: '+a.q:''}`,'rcv',a.text);o[o.length-1].w=diff(a.date,T)>0?`문의받은 지 ${diff(a.date,T)}일`:'오늘 받음'}
 for(const l of sortL(D.lessons))if(!l.ok&&l.date>=T&&diff(T,l.date)<=14)p('ok:'+l.id,`${l.group||'개인 접수'} 교육 확정`,l.date,diff(T,l.date)<=3,0,`${mdw(l.date)} ${hm(l)}, ${l.count}명 교육이 아직 확정 전입니다.`,'plan'),o[o.length-1].w=l.date===T?'오늘 교육':`${md(l.date)} 교육`;
 for(const i of D.items){const n=short(D,T,i);if(n){const l=sortL(D.lessons.filter(l=>l.course===i.course&&l.date>=T))[0];p('item:'+i.id,i.name+' 채우기',l.date,diff(T,l.date)<=3,0,`앞으로 2주 교육에 ${need(D,T,i)}개가 필요한데 ${+i.have||0}개 남았습니다.`,'bud',`${n}개 모자람`);o[o.length-1].w=l.date===T?'오늘 교육 전':md(l.date)+' 교육 전'}}
 const nd=undone(D,T),ns=sortL(D.lessons.filter(l=>diff(l.date,T)>=3&&diff(l.date,T)<=30&&l.done!=null&&l.score==null));
 if(nd.length){p('done',`실적 입력 ${nd.length}회`,'',diff(nd[0].date,T)>=3,1,`${nd.slice(0,3).map(l=>mdw(l.date)+' '+(l.group||l.course)).join(', ')}${nd.length>3?' 등':''}. 적지 않으면 통계에서 빠집니다.`,'perf');o[o.length-1].w='교육 끝남'}
 const nl=noLog(D,T);if(nl.length){p('log',`운영일지 쓰기 ${nl.length}회`,'',diff(nl[0].date,T)>=3,1,`${nl.slice(0,3).map(l=>mdw(l.date)+' '+(l.group||l.course)).join(', ')}${nl.length>3?' 등':''}. 실적은 적었고 운영일지가 남았습니다.`,'log');o[o.length-1].w='교육 끝남'}
 if(ns.length){p('score',`만족도 점수 입력 ${ns.length}회`,'',0,1,`${ns.slice(0,3).map(l=>mdw(l.date)+' '+(l.group||l.course)).join(', ')}${ns.length>3?' 등':''}. 교육이 끝난 지 3일이 넘었습니다.`,'srv');o[o.length-1].w='점수 없음'}
 for(const a of D.laws)if(diff(T,a.next)<=3)p('law:'+a.id,a.name+' 바뀌었는지 보기',a.next,0,0,a.last?`마지막으로 확인한 날은 ${mdw(a.last)}입니다.`:'확인한 날이 적혀 있지 않습니다.','law');
 if(me&&D.over){p('over',`보관 기간 지난 개인정보 ${D.over}건`,'',1,0,'정해 둔 보관 기간이 지났습니다. 지울 것을 확인해 주세요.','pc');o[o.length-1].w='보관 기간 지남'}
 if(me)for(const m of D.mats){const n=diffM(m.updated,ym(T));if(n>=10){p('mat:'+m.id,m.name+' 자료 살피기','',0,0,`마지막으로 고친 때가 ${n}개월 전입니다. 바뀐 내용이 있는지 살펴보고 고쳐 주세요.`,'doc');o[o.length-1].w=n+'개월 지남'}}
 for(const n of D.mtg)if(n.due&&!n.done&&diff(T,n.due)<=7)p('mtg:'+n.id,n.text,n.due,0,1,`회의에서 정한 일입니다. 적은 사람은 ${n.by}입니다.`,'mtg');
 if(me)for(const t of D.todos)if(!t.done)p('own:'+t.id,t.text,t.due||'',0,0,'직접 적은 할 일입니다.','todo');
 // 주황으로 보일 것(hot): 기한이 지났거나 오늘까지인 것, 오늘 교육 전에 할 것, 고쳐야 할 이상, 끝난 지 3일이 넘은 기록. 나머지는 순서만 앞에 둔다
 for(const q of o){const k=q.key.split(':')[0],l=k==='ok'&&D.lessons.find(l=>'ok:'+l.id===q.key),a=k==='ask'&&D.asks.find(a=>'ask:'+a.id===q.key);q.hot=l?l.date===T:a?diff(a.date,T)>=7:k==='item'?q.w==='오늘 교육 전':q.late}
 return o.filter(q=>me||q.team).map((q,i)=>({...q,i})).sort((a,b)=>(b.late-a.late)||((a.due||'9999')<(b.due||'9999')?-1:(a.due||'9999')>(b.due||'9999')?1:a.i-b.i))}
// 달별 접수 인원(a), 이수 인원(n), 횟수(t). fa는 실적을 적은 교육의 접수 인원이라 이수율은 fa로 낸다
const month=(D,m)=>{const all=D.lessons.filter(l=>ym(l.date)===m),q=all.filter(l=>l.done!=null&&!isSub(D,l)),fin=l=>isSub(D,l)?(D.lessons.find(x=>x.id===l.with)||{}).done!=null:l.done!=null;return {n:sum(q,l=>l.done),t:q.length,a:sum(all,l=>l.count),fa:sum(all.filter(fin),l=>l.count),by:Object.entries(q.reduce((a,l)=>(a[l.course]=(a[l.course]||0)+ +l.done,a),{})).sort((a,b)=>b[1]-a[1])}};
const pct=(n,a)=>a?Math.round(n/a*100):0,year=(D,y)=>{const o={n:0,t:0,a:0,fa:0};for(let i=1;i<13;i++){const m=month(D,`${y}-${String(i).padStart(2,'0')}`);for(const k of ['n','t','a','fa'])o[k]+=m[k]}return {...o,p:pct(o.n,o.fa)}};
const avg=a=>a.length?Math.round(sum(a,l=>l.score)/a.length*10)/10:0;
// 공휴일(대체공휴일과 노동절 포함). 해마다 더한다. 출처: 우주항공청 월력요항을 정리한 github.com/hyunbinseo/holidays-kr
const HOL=new Set('2026-01-01 2026-02-16 2026-02-17 2026-02-18 2026-03-01 2026-03-02 2026-05-01 2026-05-05 2026-05-24 2026-05-25 2026-06-03 2026-06-06 2026-07-17 2026-08-15 2026-08-17 2026-09-24 2026-09-25 2026-09-26 2026-10-03 2026-10-05 2026-10-09 2026-12-25 2027-01-01 2027-02-06 2027-02-07 2027-02-08 2027-02-09 2027-03-01 2027-05-01 2027-05-03 2027-05-05 2027-05-13 2027-06-06 2027-07-17 2027-07-19 2027-08-15 2027-08-16 2027-09-14 2027-09-15 2027-09-16 2027-10-03 2027-10-04 2027-10-09 2027-10-11 2027-12-25 2027-12-27'.split(' '));
// 쉬는 날. 목록에 없는 해는 날짜가 정해진 공휴일만 안다
const off=d=>isWk(d)||HOL.has(d)||['01-01','03-01','05-01','05-05','06-06','07-17','08-15','10-03','10-09','12-25'].includes(d.slice(5));
// 그날 실습장의 점검 상태. 근무일에는 교육이 없어도 교육 전과 교육 후에 점검한다. 쉬는 날에는 교육에 쓰는 곳만 본다
// o: {CK 점검표가 있는 실습장, hm 지금 시각}. k는 bad, pre, post, both, done, rest 가운데 하나이고 a는 지금 챙길 것
// 끝나는 시각. 적지 않은 교육은 시작하고 두 시간 뒤로 본다
const endT=l=>{if(l.e)return l.e;const [a,b]=st(l).split(':').map(Number);return `${String(Math.min(a+2,23)).padStart(2,'0')}:${String(b).padStart(2,'0')}`},lastEnd=q=>q.map(endT).sort().pop()||'';
const facSt=(D,T,p,o={})=>{const c=lastCheck(D,p),f=(o.CK||{})[p],use=D.lessons.some(l=>l.date===T&&pls(l).includes(p)),has=k=>(D.sheets||[]).some(s=>s.kind===k&&s.date===T&&s.place===p),R=(k,s,a=0)=>({k,s,a,use,c});
 if(c&&!c.ok)return R('bad','이상 있음',1);
 if(!f){if(checked(D,T,p))return R('done','완료');return off(T)&&!use?R('rest','쉬는 날'):R('pre','점검 미실시',1)}
 const a=has('d1'),b=has('d2');if(a&&b)return R('done','완료');
 // 교육 후 점검은 그 실습장의 마지막 교육이 끝난 뒤에 챙긴다. 교육에 쓰지 않는 곳은 그날 교육이 모두 끝난 뒤(교육이 없으면 낮 12시)
 const q=D.lessons.filter(l=>l.date===T),pm=(o.hm||'')>=(use?lastEnd(q.filter(l=>pls(l).includes(p))):[lastEnd(q),'12:00'].sort()[1]);
 if(!a&&!b&&!use){if(off(T))return R('rest','쉬는 날');if(f.sea&&(T.slice(5)<'06-22'||T.slice(5)>'09-14'))return R('rest','점검 기간 아님')}
 return a?pm?R('post','교육 후 점검 미실시',1):R('post','교육 전 점검 완료'):b||!pm?R('pre','교육 전 점검 미실시',1):R('both','교육 전·후 점검 미실시',1)};
// 처음 써 볼 때 넣는 가상 자료. 넣는 날을 기준으로 앞뒤 날짜를 잡는다
const COURSES=['시민안전교육(개인)','시민안전교육(단체)','시민안전교육(소방안전관리자)','소방분야 진로탐색(하절기)','소방분야 진로탐색(하절기외)','생존수영','전문교육'],PLACES=['피난기구 실습장','응급처치 실습장','옥내소화전 실습장','비상탈출 실습장','생존수영장'];
// 첫 판의 이름을 그대로 쓰고 있으면 새 이름으로 바꾼다. 크루가 고친 목록은 건드리지 않는다
const OLDC=['시민안전교육','소방분야 진로탐색','완강기 실습','심폐소생술 실습'],OLDP=['응급처치 실습장','완강기 실습장','소화기 실습장','비상탈출 실습장','강의실'],same=(a,b)=>JSON.stringify(a||[])===JSON.stringify(b);
// 전문교육은 2026-12-31에 더했다. 한 번 더한 뒤 목록에서 빼면 다시 넣지 않는다(cv)
const fixConf=c=>{const o={};if(same(c.courses,OLDC)||!c.cv&&same(c.courses,COURSES.slice(0,6)))o.courses=COURSES,o.cv=2;if(same(c.places,OLDP))o.places=PLACES;return Object.keys(o).length?o:null};
// 교육 이름으로 과정 종류(c 시민안전, m 소방안전관리자, y 진로 하절기, z 진로 하절기 외, s 생존수영)와 과정명을 안다
const kindOf=(n,d='')=>/생존수영/.test(n)?'s':/소방안전관리자/.test(n)?'m':/진로/.test(n)?(/하절기\s*외/.test(n)?'z':/하절기/.test(n)?'y':+d.slice(5,7)>=6&&+d.slice(5,7)<=9?'y':'z'):'c',CNAMES=['시민안전교육','소방분야 진로탐색','생존수영'],cname=n=>!n||/시민안전|소방안전관리자|완강기|심폐소생술|진로|생존수영/.test(n)?CNAMES[{c:0,m:0,y:1,z:1,s:2}[kindOf(n||'')]]:n;
function sample(T){const D={lessons:[],checks:[],reports:[],items:[],laws:[],tmr:[],mtg:[],mats:[],asks:[],todos:[],me:[],tel:[],logs:[],sheets:[],msg:[],set:[]};
 const G=['가 초등학교','나 중학교','다 고등학교','라 주민센터','마 회사','바 복지관','사 초등학교','아 중학교'],CN=(g,d)=>{const m=d.slice(5);if(g==null)return 0;if(/학교/.test(G[g])){if(m>='06-22'&&m<='09-14'&&g%2===0)return 5;return g%3===0?1:m>='06-01'&&m<='09-30'?3:4}return g===4?2:1},PL=c=>PLACES[c===5?4:c===4||c===3?3:k%4],work=n=>{let d=T;const s=Math.sign(n);for(let i=Math.abs(n);i>0;){d=add(d,s);if(!off(d))i--}return d};
 let k=0;const L=(n,h,c,g,count,x={})=>{const d=n?work(n):T;D.lessons.push({id:'s'+String(++k).padStart(2,'0'),date:d,h,course:COURSES[CN(g,x.date||d)],place:PL(CN(g,x.date||d)),group:g==null?'':G[g],count,ok:true,done:n<0?count-(k%4?0:2):null,score:n<-3?[4.5,4.7,4.6,4.4,4.8][k%5]:null,names:[],...x})};
 const split=(l,i)=>{const n=l.done,a=l.group.includes('초등')?4:l.group.includes('중학')?3:l.group.includes('고등')?2:l.group.includes('복지')?0:1,z=()=>[0,0,0,0,0],m=z(),f=z(),u=z();if(i%7===3)u[a]=n;else{m[a]=n>>1;f[a]=n-m[a]-1;f[1]+=1}return {m,f,u}};
 [-40,-37,-33,-30,-26,-23,-19,-15,-12,-9,-6].forEach((n,i)=>L(n,i%3?10:14,i%4,i%8,18+(i*5)%13));
 for(let j=11,m0=ym(D.lessons[0].date);j>0;j--)for(const w of [1,2,3]){const m=addM(m0,-j);let d=add(m+'-01',w*7+j%4);while(off(d))d=add(d,1);L(0,j%2?10:14,(j+w)%4,(j*2+w)%8,16+(j*3+w*5)%15,{date:d});const l=D.lessons.at(-1);l.done=l.count-(w%2?0:2);l.score=[4.4,4.6,4.5,4.7][(j+w)%4]}
 L(-5,10,0,2,24,{score:null});L(-2,14,1,3,22,{done:null});
 L(0,10,1,4,20);L(0,14,0,0,25);L(2,14,2,1,28);L(3,10,3,5,24);L(5,10,0,6,26,{ok:false});L(7,14,0,null,4,{names:['○길동','○보기','○시안','○모형']});L(9,10,1,7,24);L(12,10,3,2,22);L(15,14,2,3,18);
 // 실적(성별·연령대별 인원, 교관, 끝난 시각)과 접수 번호를 채운다
 sortL(D.lessons).forEach((l,i)=>{Object.assign(l,{s:st(l),e:l.done==null?'':String(l.h+2).padStart(2,'0')+':00',inst:l.date<T?['팀원 가','팀원 나, 팀원 다','팀원 라','팀원 가, 팀원 나'][i%4]:'',who:l.date<T?['일반시민','의용소방대','일반시민','소방안전관리자'][/학교/.test(l.group)?0:i%4]:'',cname:l.date<T?cname(l.course):'',note:'',...(l.done==null?{}:split(l,i))})});
 const no={};D.lessons.map(l=>({l,r:add(l.date,-14)>T?T:add(l.date,-14)})).sort(by(x=>x.r+x.l.date)).forEach(({l,r},i)=>{const y=(r>T?T:r).slice(0,4);Object.assign(l,{rcvAt:r>T?T:r,seq:no[y]=(no[y]||0)+1,way:['공문','꿈길','유선','인천통합예약시스템','신청서'][i%5]})});
 const cl=sortL(D.lessons.filter(l=>l.done!=null)).at(-3),cy=+T.slice(0,4),tel=n=>['010','0000',String(n).padStart(4,'0')].join('-');D._loc=[];D.certs=[];
 ['홍보기','홍시안','홍모형'].forEach((name,i)=>{D.certs.push({id:'z'+(i+1),year:cy,seq:i+1,lesson:cl.id,issuedOn:T});D._loc.push({id:'z'+(i+1),type:'cert',name,birth:`201${i}-0${i+3}-15`,phone:tel(i+1),email:'',consent:'Y',course:cl.course,date:cl.date,s:cl.s,e:cl.e,hours:'2',place:'가상 체험교육장',inst1:'팀원 가',inst2:'',files:[],updatedAt:T})});
 D.lessons.filter(l=>l.date>=T).forEach((l,i)=>D._loc.push({id:l.id,type:'receipt',contact:['홍담당','홍선생','홍가상'][i%3],phone:tel(i+11),note:'',updatedAt:T}));
 const P=(a,n,ok=true,note='')=>D.checks.push({id:`c${D.checks.length+1}`,date:n?work(n):T,place:PLACES[a],ok,note,by:'호스트',at:'08:40'});P(1,-1);P(2,-1);P(0,-2);
 D.reports=[{id:'r1',title:`${+T.slice(5,7)}월 실적 보고`,due:work(1),done:'',text:'이달 교육 횟수와 이수 인원을 통계 화면에서 옮겨 적습니다.'},{id:'r2',title:'시설 보강 추진 상황 보고',due:work(8),done:'',text:''},{id:'r3',title:'다음 분기 교육계획 제출',due:work(16),done:'',text:''}];
 D.items=[{id:'i1',name:'인공호흡용 얼굴 덮개',have:30,course:COURSES[1],per:1},{id:'i2',name:'실습 장갑',have:120,course:COURSES[4],per:1},{id:'i3',name:'교육 안내지',have:200,course:COURSES[1],per:1}];
 D.laws=[{id:'l1',name:'소방 법령',last:nextM(add(T,6),-1),next:add(T,6)},{id:'l2',name:'화재안전기준',last:nextM(add(T,6),-1),next:add(T,6)},{id:'l3',name:'심폐소생술 교육 기준',last:nextM(add(T,40),-3),next:add(T,40),every:3}];
 D.tmr=[{id:'t1',text:'다음 달 교육 조 편성',by:'호스트',at:work(-1)},{id:'t2',text:'물품 놓는 곳 바꿈',by:'팀원 나',at:work(-3)},{id:'t3',text:'지난달 교육 운영 정리',by:'팀원 가',at:work(-6)}];
 D.msg=[{id:'n1',text:'오후 단체 교육은 20분 늦게 시작합니다. 실습장 정리를 먼저 해 주세요.',by:'팀원 나',at:T,ts:2},{id:'n2',text:'체험복은 세탁 뒤 2층 보관함에 넣어 주세요.',by:'호스트',at:work(-1),ts:1},{id:'n3',text:'응급처치 실습장 열쇠는 사무실에 있습니다.',by:'팀원 가',at:work(-2),ts:0}];
 D.mtg=[{id:'g1',text:'점검표 칸 줄이기',by:'팀원 다',at:work(-3),due:work(4),done:''},{id:'g2',text:'교육 안내문 고치기',by:'팀원 나',at:work(-3),due:'',done:''}];
 const M=ym(T);D.mats=[['심폐소생술',11,1],['완강기',6,1],['생존수영',9,5],['소화기',4,0],['비상탈출',3,2],['진로탐색',1,4]].map((m,i)=>({id:'m'+(i+1),name:m[0],updated:addM(M,-m[1]),course:COURSES[m[2]]||'',memo:'',url:''}));
 D.asks=[{id:'a1',from:G[1],date:work(-2),text:`${mdw(work(18))} 10시, 28명 대상 시민안전교육이 가능합니다. 참가 인원표를 보내 주시면 확정하겠습니다.`,done:''}];
 D.todos=[{id:'o1',text:'교육 사진 정리',due:work(3),done:''}];
 D.me=[{id:'e1',text:'다음 교육에서 해 볼 것',at:work(-1)},{id:'e2',text:'완강기 교육 때 느낀 점',at:work(-4)}];
 D.tel=[['자주 연락하는 학교',['가 초등학교','나 중학교','다 고등학교']],['시설·장비 업체',['가 소방시설','나 전기','다 장비']],['협조 기관',['가 소방서','나 보건소']]].flatMap((g,i)=>g[1].map((n,j)=>({id:`p${i}${j}`,group:g[0],name:n,memo:''})));
 // 최근 교육의 운영일지와 어제 점검표
 const LS=sortL(D.lessons.filter(l=>l.done!=null)).slice(-4,-1);LS.forEach((l,i)=>D.logs.push({id:l.id,date:l.date,kind:kindOf(l.course,l.date),tg:[],sub:[0,1,2],pre:[0,1,2],post:[0,1],acc:'없음',st:[1,2,0,0],att:l.done,sv:l.done-(i%2),prof:'팀원 '+'가나다'[i],note:'',by:'팀원 '+'가나다'[i],at:l.date}));
 D.sheets=[['d1',9,0],['d2',9,-1]].map(([k])=>({id:`${k}-${work(-1)}-3`,kind:k,date:work(-1),place:PLACES[2],r:Array(9).fill('o'),note:'',by:'팀원 가',at:work(-1),hm:k==='d1'?'08:40':'16:10'}));
 const y=+T.slice(0,4);D.conf={courses:COURSES,places:PLACES};D.set=[{id:'budget',v:{[y]:{total:12000000,used:2160000}}}];return D}
root.M={off,facSt,noLog,endT,lastEnd,fixConf,kindOf,cname,CNAMES,pct,st,hm,isSub,pls,due,undone,add,diff,wd,isWk,md,mdw,ym,today,addM,diffM,nextM,when,sum,sortL,mask,isPrivate,bookPrivate,need,short,checked,lastCheck,ready,todos,month,year,avg,sample,COURSES,PLACES};
if(typeof module!=='undefined')module.exports=root.M;
})(typeof window!=='undefined'?window:globalThis);
