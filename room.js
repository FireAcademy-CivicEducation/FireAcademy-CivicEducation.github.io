// 첫 화면(상황실)에 켜진 화면들. 벽의 큰 화면 mid, 양옆 left·right, 위의 작은 판 sign, 책상 위 모니터 m1~m3
// 휴대폰은 큰 화면 하나를 옆으로 밀어 세 가지(s0~s2)를 보고, 모니터에는 횟수만(n1~n3) 둔다
const ROOM=(()=>{
const mn=x=>x.slice(0,2)*60+ +x.slice(3),W=t=>`<span class="w">${t}</span>`,D_=d=>`${+d.slice(5,7)}. ${+d.slice(8)}.`;
// 창 하나: 제목 줄과 내용
const win=(k,t,r,b,c='')=>`<div class="bar"><button data-go="${k}"><b>${t}</b></button>${r?`<span>${r}</span>`:''}</div><div class="bd ${c}">${b}</div>`;
const hd=(k,t,r,c='')=>`<h3 class="hd ${c}"><button data-go="${k}">${t}</button>${r?`<span>${r}</span>`:''}</h3>`;
// 겹치는 교육은 아래 줄로 내린다. 두 줄까지 그리고 나머지는 수만 적는다
const lanes=q=>{const e=[];return q.map(l=>{const a=mn(M.st(l)),b=Math.max(mn(M.endT(l)),a+30);let i=e.findIndex(x=>x<=a);if(i<0)i=e.length;e[i]=b;return {l,a,b,i}})};
// 오늘 시간표. 보통 9시부터 17시까지이고, 더 이르거나 늦은 교육이 있으면 늘린다
const day=()=>{const q=lanes(on(T)),now=mn(hm());if(!q.length){const n=next()[0];return `<div class="day"><div class="tr no"><p>${n?`다음 교육 ${mdw(n.date)} ${M.hm(n)}<b>${esc(nm(n))}, ${n.count}명</b>`:'잡힌 교육이 없습니다'}</p></div></div>`}
 const lo=Math.min(540,...q.map(x=>Math.floor(x.a/60)*60)),hi=Math.max(1020,...q.map(x=>Math.ceil(x.b/60)*60)),X=m=>((m-lo)/(hi-lo)*100).toFixed(2)+'%',st=hi-lo>600?180:120,tk=[];for(let m=lo;m<=hi;m+=st)tk.push(m);
 const n=Math.min(2,Math.max(...q.map(x=>x.i))+1),hid=q.filter(x=>x.i>1).length;
 return `<div class="day"><div class="tks">${tk.map(m=>`<span class="${m===hi?'e':''}" style="left:${X(m)}">${m/60}시</span>`).join('')}</div><div class="tr">${tk.map(m=>`<u style="left:${X(m)}"></u>`).join('')}${q.filter(x=>x.i<2).map(x=>`<p class="${n>1?'h':''} ${x.l.done!=null?'dn':''}" style="left:${X(x.a)};width:calc(${X(lo+x.b-x.a)} - 1px);${n>1?`top:${x.i?'51%':'3px'};bottom:${x.i?'3px':'51%'}`:''}" title="${esc(nm(x.l))}"><b>${esc(nm(x.l))}</b><span>${x.l.done??x.l.count}명</span></p>`).join('')}${now>=lo&&now<=hi?`<s style="left:${X(now)}"></s>`:''}</div>${hid?`<em class="mo2">같은 시간에 ${hid}회 더 있음</em>`:''}</div>`};
const edu=c=>`<h2><button data-go="edu">${headE(on(T))}</button>${c||''}</h2>${day()}`;
// 시설 점검. 챙길 곳을 먼저 적는다
const fst=f=>{const a=f.filter(x=>x.a);return a.length?W(a.every(x=>x.k!=='bad')?`미실시 ${a.length}곳`:`챙길 곳 ${a.length}곳`):!f.length?'':f.every(x=>x.k==='rest')?'쉬는 날':f.some(x=>x.k==='post')?'교육 후 점검 남음':'점검 완료'},sn=p=>esc(p.replace(/ 실습장$/,''));
const fac=()=>{const f=facs().sort((a,b)=>(b.a||0)-(a.a||0));return `${hd('fac','시설 점검',fst(f))}<div class="fa">${f.map(x=>`<button class="${x.a?'o':''}" data-go="fac:${esc(x.p)}"><i></i><b>${sn(x.p)}</b><span>${x.s}</span></button>`).join('')||'<p class="s1">실습장이 없습니다</p>'}</div>`};
const facP=()=>{const f=facs(),a=f.filter(x=>x.a),t=a.every(x=>x.k==='bad')?'이상 있음':a.every(x=>x.k==='post')?'교육 후 점검 전':a.some(x=>x.k==='bad')?'챙길 곳':'점검 전';return hd('fac','시설 점검',a.length?W(`${a.slice(0,2).map(x=>sn(x.p)).join(', ')}${a.length>2?` 외 ${a.length-2}곳`:''} ${t}`):fst(f))};
// 이번 달 달력. 파랑은 준비됨, 주황은 준비 전, 가는 줄은 제2캠퍼스 교육훈련
const mon=()=>{const m=ym(T),c=cal(m),n=notReady(m),z=CAMP.month(m).length;return `${hd('plan',`${+m.slice(5)}월 교육 ${c.q.length}회`,n?W(`준비 전 ${n}회`):c.q.length?'모두 준비됨':'','gp')}<div class="mcal" style="grid-template-columns:repeat(${c.c},1fr);grid-template-rows:20px repeat(${c.rows},1fr)">${c.head.map(x=>`<em>${x}</em>`).join('')}${c.a.map(x=>x?`<div class="${x.d===T?'now':''} ${x.z.length?'c2':''}" data-go="plan:${x.d}"><i>${x.n}</i>${x.k?`<b class="${x.a?'w':''}">${x.k}<u>회</u></b>`:''}</div>`:'<div></div>').join('')}${'<div></div>'.repeat(c.c*c.rows-c.a.length)}</div><p class="lg"><span><b>1회</b> 준비됨${ST.me?'':'(물품 제외)'}</span><span class="w"><b>1회</b> 준비 전</span>${z?'<span class="l2">제2캠퍼스</span>':''}</p>`};
// 오늘의 사고와 과거의 사고
const acc=()=>{NEWS.load();const c=caseOf(T),n=newsOf().find(n=>n.items.length),x=n&&n.items[0];return `<div class="ac ${x&&x.t.length>17?'lng':''}"><p class="k">${x&&n.id!==T?md(n.id)+' 소식':'오늘의 사고'}${n&&n.items.length>1?` ${n.items.length}건`:''}</p>${x?`<h2><button data-go="acc:n">${esc(x.t)}</button></h2><p class="s1 o1">${[x.p,(okS(x.u)[0]||{}).n].filter(Boolean).map(esc).join(', ')}</p>`:`<p class="no">${NEWS.err?'소식을 받지 못했습니다':NEWS.got?'새로 들어온 소식이 없습니다':'소식을 받는 중입니다'}</p>`}<p class="k past">과거의 사고</p><h3><button data-go="acc:${c.d}">${esc(c.t)}</button></h3><p class="s1">${dd(c.d)} ${esc(c.p)}</p></div>`};
// 날씨: 앞으로 여섯 시간의 기온을 선으로 잇는다
const wea=()=>{if(!WX.ready())return ST.me?`<div class="we">${hd('wx','날씨','','ho')}<p class="s1">지역과 인증키를 넣으면 날씨가 나옵니다</p></div>`:'';WX.load();const s=WX.st,l=WX.next(6).filter(o=>o.t!=null),o=l[0],al=s.al[0]?s.al[0]+(s.al.length>1?` 외 ${s.al.length-1}건`:''):'',ar=esc(WX.cfg().area.split('·')[0]),ex=s.err?'새로 받지 못함':s.ae?'특보 받지 못함':'';
 const rt=al?W(esc(al)+(ex?', '+ex:'')):o?ex||`지금 ${o.t}°, ${o.rain||o.sky||''}`.replace(/, $/,''):'',h=hd('wx',`${ar} ${al&&o?o.t+'°':'날씨'}`,rt,'ho');if(!l.length)return `<div class="we">${h}<p class="s1">${s.err?'날씨를 받지 못했습니다. 눌러서 까닭을 볼 수 있습니다.':s.at?'예보가 아직 나오지 않았습니다.':'날씨를 받는 중입니다.'}</p></div>`;
 const t=l.map(o=>o.t),a=Math.min(...t),b=Math.max(...t),y=v=>b>a?(v-a)/(b-a)*100:50,x=i=>(i+.5)/l.length*100;
 return `<div class="we" data-go="wx">${h}<div class="wln" role="img" aria-label="${l.map(o=>`${+o.at.slice(11)}시 ${o.t}도`).join(', ')}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${l.map((o,i)=>`${x(i).toFixed(2)} ${(100-y(o.t)).toFixed(1)}`).join('L')}"/></svg>${l.map((o,i)=>`<i style="left:${x(i)}%;bottom:${y(o.t)}%"><b>${o.t}°</b></i>`).join('')}</div><div class="wp">${l.map(o=>`<div>${WXV.pic(o)}<span>${+o.at.slice(11)}시</span></div>`).join('')}</div></div>`};
// 실적: 끝난 교육이 있는 달까지 석 달. 눈금은 0부터
const res=()=>{const m0=ym(T),e=M.month(D,m0).t?0:-1,ms=[-2,-1,0].map(i=>M.addM(m0,i+e)),v=ms.map(m=>M.month(D,m).n),sp=[5,10,20,50,100,200,300,500,1000,2000].find(x=>x*3>=Math.max(...v))||Math.ceil(Math.max(...v)/3),mx=sp*3,p=D.lessons.filter(l=>l.score!=null&&ms.includes(ym(l.date))),a=M.avg(p);
 return `${hd('stat','최근 3개월 이수',`모두 ${(v[0]+v[1]+v[2]).toLocaleString()}명`)}<div class="ch" role="img" aria-label="${ms.map((m,i)=>`${+m.slice(5)}월 ${v[i]}명`).join(', ')}">${[3,2,1,0].map(i=>`<u style="bottom:${i/3*100}%"><em>${i*sp}</em></u>`).join('')}<div class="ba">${v.map((n,i)=>`<i style="height:${n/mx*100}%" class="${i===2?'l':''}"><b>${n}명</b></i>`).join('')}</div></div><div class="mn">${ms.map(m=>`<span>${+m.slice(5)}월</span>`).join('')}</div>${hd('srv','같은 기간 만족도',p.length?`<b>${a}</b> / 5점`:'적은 점수 없음','ho')}<div class="sg" aria-hidden="true">${[0,1,2,3,4].map(i=>`<i><s style="width:${Math.max(0,Math.min(1,a-i))*100}%"></s></i>`).join('')}</div>`};
const sign=()=>{const q=TD(),n=q.length,m=D.msg.length;return `<button class="${q.some(x=>x.hot)?'w':''}" data-go="todo">${ST.me?'해야 할 일':'팀이 해야 할 일'} <b>${n}건</b></button><button data-go="msg">전달사항 <b>${m}건</b></button>`};
// 책상 위 모니터: 교육마다 꼭 할 일 세 가지
const row=(a,b,d,c='')=>`<button class="rw ${c}" data-do="${d}"><b>${a}</b><span>${b}</span></button>`,R3=k=>ROW.edu().find(r=>r[3]===k),rt=r=>r[2]?W(`<b>${r[1]}</b>`):r[1],ok=t=>`<p class="no">${t}</p>`;
// 세 줄에 담는다. 남은 것은 마지막 줄에 「외 몇 회」로 적는다
const trio=(q,n,f)=>q.slice(0,n).map((l,i)=>f(l,i===n-1&&q.length>n?` 외 ${q.length-n}회`:'')).join('');
const wn=l=>`${l.date===T?M.hm(l):D_(l.date)} ${esc(nm(l))}`;
const m1=()=>{const q=M.due(D,T),f=q[0],n=hm();return win('perf','실적 입력',rt(R3('perf')),f?trio(q,2,(l,x)=>row(wn(l)+x,l.date<T?W('안 적음'):M.st(l)>n?'교육 전':'적기','pf:perf|done:'+l.id,l===f?'on':''))+`<button class="ip" data-do="pf:perf|done:${f.id}"><span>${esc(nm(f))} 이수</span><b>명</b></button>`:ok(D.lessons.length?'실적을 모두 적었습니다':'아직 교육이 없습니다'))};
const m2=()=>{const a=noLog(),q=a.filter(l=>l.done!=null),w=q.length?q:a;return win('log','운영일지<u> 쓰기</u>',rt(R3('log')),w.length?trio(w,3,(l,x)=>row(wn(l)+x,l.done!=null?'쓰기':'교육 뒤 쓰기','pf:log|log:'+l.id)):ok(D.lessons.length?'운영일지를 모두 적었습니다':'아직 교육이 없습니다'))};
const m3=()=>{const l=svL()[0],u=l&&qrU(l);return win('srv','만족도<u> 설문</u>',rt(R3('srv')),l?`<button class="qx" data-go="qr:${l.id}">${u?`<i class="qi">${qrSvg(u)}</i>`:''}<span><b>${l.date===T?'오늘 '+M.hm(l):D_(l.date)}<br>${esc(nm(l))}</b>${u?'눌러서 QR 크게 보기':'설문 연결 전'}</span></button>`:ok('지금 설문할 교육이 없습니다'))};
const mm=(k,t,s)=>{const r=R3(k),n=+(/(\d+)회/.exec(r[1])||[])[1]||0;return `<button class="mm" data-go="${k}"><b>${t}</b><span class="${r[2]?'w':''}"><b>${n}</b>회</span><em>${r[2]?s:n?'오늘 적을 것':r[1]}</em></button>`};
// 시설 줄이 다 들어가지 않는 낮은 창에서는 마지막 줄에 「외 몇 곳」을 적는다. 챙길 곳이 앞에 온다
const fit=()=>{const e=document.querySelector('#r-mid .fa');if(!e)return;const q=[...e.querySelectorAll('[data-go^="fac:"]')],o=e.querySelector('.more');if(o)o.remove();q.forEach(x=>x.hidden=false);const n=Math.floor(e.clientHeight/(q[0]?q[0].offsetHeight:24));if(!n||q.length<=n)return;const k=q.slice(n-1),w=k.filter(x=>x.matches('.o')).length;k.forEach(x=>x.hidden=true);e.insertAdjacentHTML('beforeend',`<button class="more ${w?'o':''}" data-go="fac"><i></i><b>외 ${k.length}곳</b><span>${w?`챙길 곳 ${w}곳`:''}</span></button>`)};
return {sign,m1,m2,m3,fit,
mid:()=>win('edu','오늘',`${md(T)} ${M.wd(T)}요일 <b>${hm()}</b>`,`<div class="L">${edu()}${fac()}</div><div class="R">${mon()}</div>`,'sp'),
left:()=>win('acc','사고와 날씨','',acc()+wea()),right:()=>win('stat','실적과 만족도','',res()),
s0:()=>edu(`<span class="nw">지금 ${hm()}</span>`)+facP()+mon(),s1:()=>acc()+wea(),s2:res,
n1:()=>mm('perf','실적 입력','안 적음'),n2:()=>mm('log','운영일지','안 적음'),n3:()=>mm('srv','만족도','점수 없음')}})();
