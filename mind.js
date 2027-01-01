// 무료 일구. AI 없이 정해 둔 말본으로 물음을 알아듣고, 앱에 적어 둔 자료에서 찾아 답한다. 아무 데도 보내지 않는다
// MIND.answer(물은 말, 자료 D, 오늘 T, 바깥 X) → {say 답, form 채울 칸, go 열 화면, no 못 알아들음}
// X: {me 호스트인지, M, CAMP, names 화면 이름, can 열 수 있는 화면인지, todos, wx 날씨}
(function(root){
const WD='월화수목금토일',P2=n=>String(n).padStart(2,'0'),n_=n=>(+n||0).toLocaleString('en-US'),cut=(a,n)=>a.length>n?`${a.slice(0,n).join(', ')} 외 ${a.length-n}건`:a.join(', ');
// 받침에 맞춰 토씨를 붙인다
const J=(w,a,b)=>{const c=[...String(w).replace(/[^가-힣0-9]+$/,'')].pop()||'',k=c.charCodeAt(0),on=/[0-9]/.test(c)?'013678'.includes(c):k>=44032&&(k-44032)%28>0;return w+(on?a:b)};
const real=(y,m,d)=>{const x=new Date(Date.UTC(y,m-1,d));return x.getUTCMonth()===m-1&&x.getUTCDate()===d?`${y}-${P2(m)}-${P2(d)}`:''};
// 말 속의 날짜와 기간. {a,b,l 이름,d 하루인지,rest 날짜를 뺀 나머지}
function when(q,T,M,fut){const mon=M.add(T,-WD.indexOf(M.wd(T))),y=+T.slice(0,4),R=(m,a,b,l)=>({a,b,l,d:a===b,rest:q.replace(m,' ')}),day=(m,d,l)=>R(m,d,d,l||M.mdw(d));let m;
 const mo=(m,x,l)=>R(m,x+'-01',M.add(M.addM(x,1)+'-01',-1),l);
 if(m=/(\d{4})[-.년]\s*(\d{1,2})[-.월]\s*(\d{1,2})일?/.exec(q)){const d=real(+m[1],+m[2],+m[3]);if(d)return day(m[0],d)}
 if(m=/(?:(내년|작년|올해)\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(q)){let yy=y+({내년:1,작년:-1}[m[1]]||0),d=real(yy,+m[2],+m[3]);if(d&&!m[1]){if(fut&&M.diff(T,d)<-60||M.diff(T,d)<-300)d=real(y+1,+m[2],+m[3]);else if(!fut&&M.diff(T,d)>300)d=real(y-1,+m[2],+m[3])}if(d)return day(m[0],d)}
 if(m=/(지지난|지난|저번|이번|금|다다음|다음|담|차)\s*주(?!소|민|차|년)(?:\s*([월화수목금토일])요일)?/.exec(q)){const k={지지난:-2,지난:-1,저번:-1,이번:0,금:0,다음:1,담:1,차:1,다다음:2}[m[1]],s=M.add(mon,7*k);if(m[2])return day(m[0],M.add(s,WD.indexOf(m[2])));return R(m[0],s,M.add(s,6),{'-2':'지지난주',"-1":'지난주',0:'이번 주',1:'다음 주',2:'다다음 주'}[k])}
 for(const [w,k] of [['그저께',-2],['그제',-2],['어제',-1],['오늘',0],['금일',0],['내일모레',2],['모레',2],['내일',1],['명일',1],['글피',3]])if(q.includes(w))return day(w,M.add(T,k),['그저께','어제','오늘','내일','모레','글피'][k+2]);
 if(m=/(\d{1,2})\s*일\s*(뒤|후|전)/.exec(q))return day(m[0],M.add(T,(m[2]==='전'?-1:1)*m[1]));
 if(m=/([월화수목금토일])요일/.exec(q)){let d=M.add(mon,WD.indexOf(m[1]));if(fut&&d<T)d=M.add(d,7);return day(m[0],d)}
 if(m=/(지난|저번|이번|다음|담)\s*달|이달|금월/.exec(q)){const k={지난:-1,저번:-1,다음:1,담:1}[m[1]]||0,x=M.addM(M.ym(T),k);return mo(m[0],x,['지난달','이번 달','다음 달'][k+1])}
 if(m=/(?:(\d{4}|내|작)\s*년\s*|올해\s*)?(\d{1,2})\s*월(?!요일)/.exec(q)){// 해를 말하지 않으면: 지난 일을 물으면 지난 달 가운데, 아니면 가까운 달
  const md_=+m[2]- +T.slice(5,7),st=/이수|실적|만족|통계|끝난|했/.test(q),yy=!m[1]?/올해/.test(m[0])?y:st?(md_>0?y-1:y):md_< -6?y+1:md_>6?y-1:y:m[1]==='내'?y+1:m[1]==='작'?y-1:+m[1];if(+m[2]>=1&&+m[2]<=12)return mo(m[0],`${yy}-${P2(+m[2])}`,(yy===y?'':yy+'년 ')+ +m[2]+'월')}
 if(m=/(작년|지난해|올해|금년|내년|(\d{4})년)/.exec(q)){const yy=m[2]?+m[2]:y+({작년:-1,지난해:-1,내년:1}[m[1]]||0);return R(m[0],yy+'-01-01',yy+'-12-31',yy===y?'올해':yy+'년')}
 if(m=/(\d{1,2})\s*일(?!지)/.exec(q)){let d=real(y,+T.slice(5,7),+m[1]);if(fut&&d&&d<T){const x=M.addM(M.ym(T),1);d=real(+x.slice(0,4),+x.slice(5),+m[1])}if(d)return day(m[0],d)}
 return null}
// 시각. 오전·오후를 말하지 않으면 1시~6시는 오후로 본다
function clock(q){let m=/(오전|오후|아침|저녁|낮)?\s*(\d{1,2})\s*:\s*(\d{2})/.exec(q)||/(오전|오후|아침|저녁|낮)?\s*(\d{1,2})\s*시(?!간)\s*(?:(\d{1,2})\s*분|(반))?/.exec(q);if(!m)return null;let h=+m[2],i=m[4]?30:+(m[3]||0);if(h>24||i>59)return null;if(/오후|저녁|낮/.test(m[1]||'')&&h<12)h+=12;else if(!m[1]&&h>=1&&h<=6)h+=12;return {s:P2(h%24)+':'+P2(i),rest:q.replace(m[0],' ')}}
const SY=[['pc',/개인정보/],['log',/운영\s*일지/],['sheets',/점검표/],['stats',/자세한 통계/],['stat',/통계/],['certs',/이수증/],['led',/대장/],['srv',/만족도|설문/],['perf',/실적/],['acc',/사고\s*사례|사고\s*소식/],['laws',/법령 원문|소방 법령/],['law',/법령/],['wx',/날씨/],['bud',/예산|물품/],['rpt',/보고/],['doc',/강의\s*자료/],['fac',/시설/],['tel',/연락처|전화번호/],['mtg',/회의|결정/],['tmr',/팀\s*기록/],['me',/내\s*기록/],['xl',/엑셀/],['fix',/고칠\s*점/],['rcv',/접수/],['plan',/일정|달력/],['msg',/전달/],['todo',/할\s*일/]];
const WHAT=me=>`이렇게 물어보실 수 있습니다. 「이번 주 교육」, 「지난달 이수 인원」, 「점검할 곳」, 「실적 안 적은 교육」, 「나 중학교 언제 와?」${me?', 「모자란 물품」, 「내일 10시 단체 30명 접수 넣어 줘」':''}`;
function answer(q0,D,T,X){const M=X.M,q=String(q0||'').normalize('NFC').replace(/[?!~]+/g,' ').replace(/\s+/g,' ').trim(),me=X.me,L=M.sortL(D.lessons),nm=l=>l.group||'개인 접수',out=(say,go,form)=>({say,go:go&&X.can(go)?go:'',form:form||null}),has=r=>r.test(q),sum=M.sum;
 if(!q)return out(WHAT(me));
 // 적어 넣기: 칸만 채우고 저장은 사람이 누른다
 if(has(/(넣어|추가|등록|적어|더해|잡아|기록|메모|만들어)\s*해?\s*(줘|주세요|줄래|둬|놔|달라|주라)/)&&!has(/적어\s*(둔|놓은)/)){
  if(has(/전달/))return out('전달사항 화면을 열어 적어 주세요. 이름과 날짜가 함께 남습니다.','msg');
  if(!me&&!has(/실적/))return out('그 내용을 적어 넣는 일은 호스트가 할 수 있습니다. 실적, 운영일지, 점검, 전달사항은 화면에서 직접 적으실 수 있습니다.');
  const w=when(q,T,M,1),c=clock(w?w.rest:q),t0=(c?c.rest:w?w.rest:q),num=/(\d{1,5})\s*(명|개|장|벌|켤레)/.exec(t0),clean=s=>s.replace(/(까지|으로|에게|에서)(?=\s|$)/g,' ').replace(/(을|를|에|로|은|는)(?=\s|$)/g,' ').replace(/(좀|꼭|새로|하나)(?=\s|$)/g,' ').replace(/(넣어|추가|등록|적어|더해|잡아|기록|메모|만들어)\s*해?\s*(줘|주세요|줄래|둬|놔|달라|주라)\.?/g,' ').replace(/\s+/g,' ').trim(),F=(kind,v,go,t,id)=>out(t+' 확인하고 저장해 주세요.',go,{kind,id,v});
  if(has(/실적/)){const a=L.filter(l=>l.date<=T&&l.done==null&&!M.isSub(D,l)&&(!w||l.date>=w.a&&l.date<=w.b)&&true),g=a.filter(l=>l.group&&q.includes(l.group)),b=g.length?g:a;if(b.length!==1)return out(b.length?`실적을 적을 교육이 ${b.length}회 있습니다. 실적 화면에서 골라 주세요. ${cut(b.map(l=>`${M.mdw(l.date)} ${nm(l)}`),4)}.`:'그때는 실적을 적을 교육이 없습니다.','perf');return F('done',{tot:num&&num[2]==='명'?num[1]:''},'perf',`${M.mdw(b[0].date)} ${nm(b[0])} 교육의 실적 칸을 열어 두었습니다.`,b[0].id)}
  const h={rpt:has(/보고/),law:has(/법령|기준/),item:has(/물품/),own:has(/할\s*일/)};
  if(h.own){const s=clean(t0.replace(/할\s*일(로|에)?/g,' '));return F('own',{text:s,due:w&&w.d?w.a:''},'todo',s?`할 일 「${s}」 칸을 채워 두었습니다.`:'할 일 칸을 열어 두었습니다. 내용을 적어 주세요.')}
  if(h.rpt){const s=clean(t0.replace(/보고\s*(기한|서)?(로|에|을|를)?(?=\s|$)/g,m=>m));const title=s.replace(/^(보고|기한)\s+(?=\S)/,'').replace(/\s*기한$/,'');return F('rpt',{title,due:w&&w.d?w.a:''},'rpt','보고 칸을 채워 두었습니다.')}
  if(h.item){const s=clean(t0.replace(num?num[0]:/$^/,' ').replace(/물품(에|으로)?/g,' '));return F('item',{name:s,have:num?num[1]:''},'bud','물품 칸을 채워 두었습니다.')}
  if(h.law)return F('law',{name:clean(t0.replace(/확인할|법령(에|으로)?$/g,' ')),next:w&&w.d?w.a:''},'law','확인할 법령 칸을 채워 두었습니다.');
  if(has(/접수|교육|수업|체험|방문|견학/)||c&&num){const cs=(D.conf.courses||[]),sp=s=>s.replace(/[\s()]/g,''),course=cs.find(n=>sp(q).includes(sp(n)))||(has(/생존\s*수영/)?cs.find(n=>/생존수영/.test(n)):has(/진로/)?cs.find(n=>/진로/.test(n)&&(w&&+w.a.slice(5,7)>=6&&+w.a.slice(5,7)<=9)===!/하절기외/.test(n)):has(/안전관리자/)?cs.find(n=>/안전관리자/.test(n)):has(/개인/)?cs.find(n=>/개인/.test(n)):has(/단체/)?cs.find(n=>/단체/.test(n)):''),place=(D.conf.places||[]).filter(n=>sp(q).includes(sp(n))).join(', '),
    g=(/([가-힣A-Za-z0-9]+\s)?[가-힣A-Za-z0-9]*(학교|유치원|어린이집|복지관|주민센터|회사|센터|협회|병원|시청|구청|대학|공단|공사)/.exec(t0.replace(/^(오전|오후)\s/,''))||[''])[0].trim();
   if(w&&!w.d)return out(`${w.l} 가운데 어느 날인지 알려 주시면 접수 칸을 채워 드리겠습니다.`,'rcv');
   const v={date:w?w.a:'',s:c?c.s:'',course:course||'',group:g,count:num?num[1]:'',place};return F('lesson',v,'rcv',`접수 칸을 채워 두었습니다. ${[w&&M.mdw(w.a),c&&c.s,g,num&&num[1]+'명',course].filter(Boolean).join(', ')||'빈칸을 적어 주세요'}.`)}
  const s=clean(t0);return s?F('own',{text:s,due:w&&w.d?w.a:''},'todo',`할 일 「${s}」로 채워 두었습니다.`):out(WHAT(me))}
 if(has(/(고쳐|수정해|바꿔|지워|삭제해|취소해)\s*(줘|주세요)/))return out('고치기와 지우기는 제가 할 수 없습니다. 그 화면에서 직접 해 주세요.',(SY.find(s=>s[1].test(q))||[''])[0]);
 // 화면 열기
 if(has(/(열어|이동|들어가|띄워|화면)/)){const s=SY.find(s=>s[1].test(q));if(s)return X.can(s[0])?out(`${X.names[s[0]]||'그'} 화면입니다.`,s[0]):out('그 화면은 호스트만 볼 수 있습니다.')}
 const w=when(q,T,M),one=l=>`${M.hm(l)} ${nm(l)} ${l.count}명(${l.course})`,inR=(l,r)=>l.date>=r.a&&l.date<=r.b;
 // 단체 이름으로 묻기
 const gs=[...new Set(L.map(l=>l.group).filter(Boolean))].sort((a,b)=>b.length-a.length),qs=q.replace(/\s/g,''),g=gs.find(n=>qs.includes(n.replace(/\s/g,'')));
 if(g){const a=L.filter(l=>l.group===g&&(!w||inR(l,w))),f=a.filter(l=>l.date>=T),p=a.filter(l=>l.date<T);if(!a.length)return out(`${w.l}에는 ${g} 교육이 없습니다.`,'plan');return out(`${J(g,'은','는')} ${f.length?`${cut(f.map(l=>`${M.mdw(l.date)} ${M.hm(l)} ${l.count}명${l.ok?'':'(확정 전)'}`),3)} 교육이 잡혀 있습니다.`:'앞으로 잡힌 교육이 없습니다.'}${p.length?` 마지막으로 온 날은 ${M.mdw(p.at(-1).date)}${p.at(-1).done!=null?`이고 ${p.at(-1).done}명이 이수했습니다`:'입니다'}.`:''}`,'plan')}
 if(has(/날씨|기온|몇\s*도|비\s*(와|오|올)|눈\s*(와|오|올)|추워|더워|특보/))return X.wx?out(X.wx(w&&w.d?w.a:T,w&&w.d?w.l:'오늘'),'wx'):out('날씨를 아직 연결하지 않았습니다.','wx');
 if(has(/사고\s*(사례|소식)/))return out('사고 사례 화면에서 과거의 사고 사례를 보실 수 있습니다.','acc');
 if(has(/이수증/))return me?out(`올해 발급한 이수증은 ${D.certs.filter(c=>c.year===+T.slice(0,4)).length}장입니다.`,'certs'):out('이수증은 호스트만 볼 수 있습니다.');
 if(has(/연락처|전화번호|문의/)){if(!me)return out('연락처와 문의는 호스트만 볼 수 있습니다.');if(has(/문의/)){const a=D.asks.filter(a=>!a.done);return out(a.length?`답장할 문의가 ${a.length}건 있습니다. ${cut(a.map(x=>x.from),4)}입니다.`:'답장할 문의가 없습니다.','rcv')}return out('연락처 화면에서 찾아보실 수 있습니다.','tel')}
 if(!me&&has(/예산|물품|보고(?!\s*(싶|나서|갈|가))|법령|화재안전기준|행정/))return out('보고, 예산, 물품, 법령 자료는 호스트만 볼 수 있습니다.');
 if(has(/예산/)){const b=(((D.set||[]).find(x=>x.id==='budget')||{}).v||{})[T.slice(0,4)];return out(b&&b.total?`올해 예산 ${n_(b.total)}원 가운데 ${n_(b.used)}원을 썼습니다. 집행률은 ${Math.round(b.used/b.total*100)}%입니다.`:'올해 예산을 아직 적지 않았습니다.','bud')}
 const it=D.items.find(i=>qs.includes(i.name.replace(/\s/g,''))||i.name.split(' ').some(x=>x.length>1&&!/^(실습|교육)/.test(x)&&q.includes(x)));
 if(it||has(/물품|모자란|부족/)){if(it&&!has(/모자란 물품/)){const n=M.short(D,T,it);return out(`${J(it.name,'은','는')} ${it.have||0}개 있습니다.${it.loc?` 보관 위치는 ${it.loc}입니다.`:has(/어디|위치/)?' 보관 위치는 적혀 있지 않습니다.':''}${n?` 앞으로 2주 교육에 ${n}개가 모자랍니다.`:' 앞으로 2주 교육에 모자라지 않습니다.'}`,'bud')}const a=D.items.map(i=>[i,M.short(D,T,i)]).filter(x=>x[1]);return out(a.length?`앞으로 2주 교육에 모자란 물품은 ${a.length}종입니다. ${cut(a.map(([i,n])=>`${i.name} ${n}개`),5)}입니다.`:'앞으로 2주 교육에 모자란 물품은 없습니다.','bud')}
 if(has(/점검|시설|실습장/)){const a=X.st||(D.conf.places||[]).map(p=>({p,...M.facSt(D,T,p)})),one=a.find(x=>qs.includes(x.p.replace(/\s|실습장/g,''))),ns=k=>a.filter(x=>k.includes(x.k)).map(x=>x.p),b=ns(['bad']),e=ns(['pre','both']),o=ns(['post','both']);
  if(one)return out(`${J(one.p,'은','는')} ${one.k==='bad'?`이상이 있다고 적혀 있습니다${one.c.note?` (${one.c.note})`:''}`:one.k==='done'?'오늘 점검을 마쳤습니다':one.k==='rest'?(one.s==='쉬는 날'?'오늘 쉬는 날이라 점검하지 않습니다':'지금 점검하는 기간이 아닙니다'):'오늘 '+one.s+'입니다'}.${one.c?` 마지막 점검은 ${M.mdw(one.c.date)}입니다.`:''}`,'fac');
  return out(`${e.length?`교육 전 점검을 하지 않은 곳은 ${e.join(', ')}입니다. `:''}${o.length?`교육 후 점검을 하지 않은 곳은 ${o.join(', ')}입니다. `:''}${e.length||o.length?'':M.off(T)?'오늘은 쉬는 날이라 점검할 곳이 없습니다. ':'오늘 점검을 모두 마쳤습니다. '}${b.length?`이상이 남아 있는 곳은 ${b.join(', ')}입니다.`:'이상이 남아 있는 곳은 없습니다.'}`,'fac')}
 if(has(/운영\s*일지/)){const a=L.filter(l=>l.date<=T&&M.diff(l.date,T)<=30&&l.done!=null&&!M.isSub(D,l)&&!D.logs.some(x=>x.id===l.id));return out(a.length?`최근 30일 교육 가운데 운영일지를 적지 않은 것이 ${a.length}회 있습니다. ${cut(a.map(l=>`${M.mdw(l.date)} ${nm(l)}`),3)}입니다.`:'최근 30일 교육의 운영일지를 모두 적었습니다.','log')}
 if(has(/만족도|설문|점수/)){const r=w||{a:T.slice(0,4)+'-01-01',b:T.slice(0,4)+'-12-31',l:'올해'},a=L.filter(l=>l.score!=null&&inR(l,r));return out(a.length?`${r.l} 만족도 평균은 5점 만점에 ${M.avg(a)}점입니다. 교육 ${a.length}회의 점수로 냈습니다.`:`${r.l}에 적은 만족도 점수가 없습니다.`,'srv')}
 if(has(/실적/)&&has(/안\s*적|빠진|적을|남은/)){const a=M.due(D,T);return out(a.length?`실적을 적을 교육이 ${a.length}회 있습니다. ${cut(a.map(l=>`${M.mdw(l.date)} ${nm(l)}`),4)}입니다.`:'실적을 모두 적었습니다.','perf')}
 if(has(/이수|참여\s*인원|실적|몇\s*명|인원|통계/)&&!has(/예정|잡힌/)){const r=w||{a:T.slice(0,4)+'-01-01',b:T.slice(0,4)+'-12-31',l:'올해'},a=L.filter(l=>inR(l,r)),f=a.filter(l=>l.done!=null&&!M.isSub(D,l)),n=a.filter(l=>l.done==null&&!M.isSub(D,l));if(!a.length)return out(`${r.l}에는 교육이 없습니다.`,'stat');return out(`${r.l} 접수는 ${a.length}건 ${n_(sum(a,l=>l.count))}명이고, 끝난 교육 ${f.length}회에서 ${n_(sum(f,l=>l.done))}명이 이수했습니다.${n.length?` 아직 하지 않았거나 실적을 적지 않은 교육이 ${n.length}회 있습니다.`:''}`,'stat')}
 if(has(/보고(?!\s*(싶|나서|갈|가))/)){const a=D.reports.filter(r=>!r.done).sort((a,b)=>a.due<b.due?-1:1).filter(r=>!w||r.due>=w.a&&r.due<=w.b);return out(a.length?`${w?w.l+' ':'남은 '}보고는 ${a.length}건입니다. ${cut(a.map(r=>`${r.title}(${M.when(T,r.due)})`),4)}입니다.`:`${w?w.l+'에 ':''}남은 보고가 없습니다.`,'rpt')}
 if(has(/법령|화재안전기준/)){const a=[...D.laws].sort((a,b)=>a.next<b.next?-1:1);return out(a.length?`확인할 법령은 ${cut(a.map(l=>`${l.name}(${M.md(l.next)})`),4)}입니다.`:'확인할 법령을 적어 두지 않았습니다.','law')}
 if(has(/전달/)){const a=[...(D.msg||[])].sort((a,b)=>(b.ts||0)-(a.ts||0));return out(a.length?`전달사항은 ${a.length}건입니다. 가장 새것은 ${J(a[0].by||'팀원','이','가')} ${M.mdw(a[0].at)}에 남긴 「${a[0].text}」입니다.`:'남긴 전달사항이 없습니다.','msg')}
 if(has(/회의|결정|정한\s*일/)){const a=D.mtg.filter(x=>!x.done);return out(a.length?`마치지 않은 회의 결정은 ${a.length}건입니다. ${cut(a.map(x=>x.text+(x.due?`(${M.when(T,x.due)})`:'')),4)}입니다.`:'마치지 않은 회의 결정이 없습니다.','mtg')}
 if(has(/강의\s*자료|오래된\s*자료/)){if(!me)return out('강의자료는 호스트만 볼 수 있습니다.');const a=D.mats.filter(m=>M.diffM(m.updated,M.ym(T))>=10);return out(`강의자료는 ${D.mats.length}종입니다. ${a.length?`고친 지 10개월이 넘은 것은 ${a.map(m=>m.name).join(', ')}입니다.`:'오래된 자료는 없습니다.'}`,'doc')}
 if(has(/할\s*일|빠진|챙길|급한|밀린/)){const a=X.todos;return out(a.length?`${me?'해야 할 일은':'팀이 해야 할 일은'} ${a.length}건입니다. ${cut(a.map(x=>`${x.t}(${x.w})`),5)}입니다.`:'해야 할 일이 없습니다.','todo')}
 // 제2캠퍼스 교육훈련
 const cz=X.CAMP.R.filter(r=>qs.includes(r.k.replace(/\s/g,''))||qs.includes(r.n.replace(/\s/g,'')));if(cz.length)return out(`제2캠퍼스 ${cut(cz.map(r=>`${r.n} ${M.md(r.a)}${r.a===r.b?'':`부터 ${M.md(r.b)}까지`}`),4)}입니다.`,'plan');
 if(has(/캠퍼스|교육\s*훈련/)){const r=w||{a:T,b:M.add(T,30),l:'앞으로 30일'},a=X.CAMP.R.filter(x=>x.a<=r.b&&x.b>=r.a);return out(a.length?`${r.l} 제2캠퍼스 교육훈련은 ${a.length}개 과정입니다. ${cut(a.map(x=>x.n),4)}입니다.`:`${r.l} 제2캠퍼스 교육훈련은 없습니다.`,'plan')}
 if(has(/확정/)){const a=L.filter(l=>!l.ok&&l.date>=T);return out(a.length?`확정 전인 교육은 ${a.length}건입니다. ${cut(a.map(l=>`${M.mdw(l.date)} ${nm(l)} ${l.count}명`),4)}입니다.`:'확정 전인 교육이 없습니다.','rcv')}
 // 교육 일정
 if(has(/다음\s*(교육|수업|일정)/)&&!w){const l=L.find(l=>l.date>T);return out(l?`다음 교육은 ${M.mdw(l.date)} ${one(l)}입니다.`:'앞으로 잡힌 교육이 없습니다.','plan')}
 if(w||has(/교육|일정|수업|접수|스케줄/)){const r=w||{a:T,b:M.add(T,14),l:'앞으로 2주'},a=L.filter(l=>inR(l,r)),z=X.CAMP.R.filter(x=>x.a<=r.b&&x.b>=r.a);return out(`${a.length?`${r.l} 교육은 ${a.length}회, 접수 ${n_(sum(a,l=>l.count))}명입니다. ${cut(a.map(l=>(r.d?'':M.mdw(l.date)+' ')+one(l)),4)}입니다.`:`${r.l}${r.d&&!/오늘|내일|어제|모레|글피/.test(r.l)?'에':''} 시민체험팀 교육이 없습니다.`}${z.length?` 제2캠퍼스 교육훈련은 ${cut(z.map(x=>x.n),2)}입니다.`:''}`,'plan')}
 if(has(/^(안녕|고마워|감사|수고)/))return out(has(/안녕/)?`안녕하세요. 일구입니다. ${WHAT(me)}`:'도움이 되었다니 다행입니다.');
 // 낱말로 찾기. 호스트 자료(내 기록)는 호스트에게만
 const ws=q.split(' ').map(x=>x.replace(/(에서|에게|으로|이랑|은|는|이|가|을|를|에|의|로|과|와|도)$/,'')).filter(x=>x.length>1&&!/^(알려|보여|찾아|어디|언제|뭐야|무엇|있어|있나|관련|내용|주세요|해줘)/.test(x)),hit=(a,f,go)=>a.filter(x=>ws.some(k=>String(f(x)).includes(k))).map(x=>[f(x),go]);
 const F=ws.length?[...hit(D.msg||[],x=>x.text,'msg'),...hit(D.tmr,x=>x.text,'tmr'),...hit(D.mtg,x=>x.text,'mtg'),...(me?[...hit(D.reports,x=>x.title,'rpt'),...hit(D.laws,x=>x.name,'law'),...hit(D.mats,x=>x.name+' 자료','doc'),...hit(D.me,x=>x.text,'me'),...hit(D.todos.filter(t=>!t.done),x=>x.text,'todo')]:[])]:[];
 if(F.length)return out(`적어 둔 자료에서 ${F.length}건을 찾았습니다. ${cut(F.map(x=>`「${x[0]}」`),4)}입니다.`,F[0][1]);
 const s=SY.find(s=>s[1].test(q));if(s&&X.can(s[0]))return out(`${X.names[s[0]]} 화면에서 보실 수 있습니다.`,s[0]);
 return {...out(`알아듣지 못했습니다. ${WHAT(me)}`),no:1}}
const MIND={answer,when,clock,WHAT};if(typeof module!=='undefined'&&module.exports)module.exports=MIND;else root.MIND=MIND;
})(typeof window!=='undefined'?window:globalThis);
