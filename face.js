// 민드의 모습. 몸 그림 여섯 장을 겹쳐 두고 상황에 맞는 한 장만 보인다. 휴대폰의 민드 단추에는 얼굴이 나온다. 그림은 AI 생성 이미지
const FACE=(()=>{const KS=['calm','listen','think','talk','alert','done'],SAY={calm:'',listen:'듣고 있습니다',think:'자료를 살펴보는 중입니다',talk:'읽어 주는 중입니다',alert:'오늘 챙길 일이 남아 있습니다',done:'저장했습니다'};let el=null,at='calm',alertTo=0,doneTo=0,tm=0,bt='';
const late=()=>typeof TD==='function'&&D.conf&&D.conf.id&&TD().some(q=>q.late);
const now=()=>{const a=document.getElementById('aq'),n=Date.now();return AI.sp?'talk':AI.busy?'think':AI.on||a&&a.value.trim()?'listen':n<doneTo?'done':n<alertTo?'alert':'calm'};
const make=()=>{el=document.createElement('figure');el.className='mdf';el.innerHTML=`<div role="img" aria-label="민드">${KS.map(k=>`<img src="room/mind-${k}.webp" alt="" class="${k==='calm'?'on':''}" data-k="${k}" width="600" height="710">`).join('')}</div><figcaption>AI 생성 이미지</figcaption><b role="status"></b>`;at='calm'};
// 새 그림을 위에 올려 나타나게 하고, 다 나타난 뒤에 앞 그림을 내린다. 둘이 함께 흐려져 얼굴이 두 겹으로 보이는 일이 없다
const show=async k=>{if(!el||k===at)return;const q=x=>el.querySelector(`[data-k="${x}"]`),n=q(k);at=k;el.querySelector('b').textContent=SAY[k];try{await n.decode()}catch(e){}if(at!==k)return;const old=el.querySelector('.on.up')||el.querySelector('.on');if(old===n)return;for(const i of el.querySelectorAll('img'))i.className=i===old?'on':'';void n.offsetWidth;n.className='on up';setTimeout(()=>{if(at===k)for(const i of el.querySelectorAll('img'))i.className=i===n?'on':''},260)};
// 단추의 얼굴
const button=()=>{const i=document.querySelector('#jv img');if(!i)return;const k=Date.now()<doneTo?'done':late()?'alert':'calm';if(k!==bt){bt=k;i.src=`room/mind-${k}-face.webp`}};
const up=()=>{button();if(el&&el.isConnected)show(now());clearTimeout(tm);const n=Date.now(),t=[doneTo,alertTo].filter(x=>x>n);if(t.length)tm=setTimeout(up,Math.min(...t)-n+20)};
return {up,mount(){const p=document.getElementById('mf');if(p){if(!el)make();p.replaceWith(el);el.querySelector('b').textContent=SAY[at]}up()},open(){alertTo=late()?Date.now()+3000:0},done(){doneTo=Date.now()+2800;up()},at:()=>at,now}})();
