// 기상청 날씨. 앱이 공공데이터포털의 기상청 단기예보와 기상특보를 직접 부른다. 인증키와 지역은 팀 저장소에 둔다(앱 코드에는 없음)
(function(root){
const API='https://apis.data.go.kr/1360000/',RAIN={1:'비',2:'비나 눈',3:'눈',4:'소나기'},SKY={1:'맑음',3:'구름 많음',4:'흐림'};
// 지역의 대략 가운데 위치. 예보는 5km 칸 단위라 이 정도면 충분하다
const AREA={강화:[37.747,126.488],'영종·인천공항':[37.49,126.53],'중구·동구 원도심':[37.473,126.63],'서구 청라·가정':[37.535,126.66],검단:[37.6,126.67],계양:[37.545,126.737],부평:[37.507,126.722],미추홀:[37.463,126.65],남동:[37.447,126.731],'연수·송도':[37.4,126.65]};
// 기상청이 쓰는 칸 번호로 바꾸는 식(람베르트 정각원추 도법)
const grid=(la,lo)=>{const D=Math.PI/180,re=6371.00877/5,s1=30*D,s2=60*D,t=x=>Math.tan(Math.PI*.25+x*.5),sn=Math.log(Math.cos(s1)/Math.cos(s2))/Math.log(t(s2)/t(s1)),sf=t(s1)**sn*Math.cos(s1)/sn,ro=re*sf/t(38*D)**sn,ra=re*sf/t(la*D)**sn;let th=lo*D-126*D;if(th>Math.PI)th-=2*Math.PI;if(th<-Math.PI)th+=2*Math.PI;th*=sn;return {nx:Math.floor(ra*Math.sin(th)+43+.5),ny:Math.floor(ro-ra*Math.cos(th)+136+.5)}};
const kst=t=>new Date(t.getTime()+9*36e5).toISOString(); // 한국 시각을 글로
// 예보는 2시부터 3시간마다 나오고 10분쯤 뒤에 받을 수 있다. 넉넉히 15분을 둔다
const base=t=>{let x=kst(new Date(t.getTime()-15*6e4)),h=+x.slice(11,13);h=h-((h+1)%3);if(h<2){x=kst(new Date(t.getTime()-15*6e4-864e5));h=23}return {d:x.slice(0,10).replace(/-/g,''),t:String(h).padStart(2,'0')+'00'}};
const key=k=>/%[0-9A-F]{2}/i.test(k)?k:encodeURIComponent(k);
// 강수량과 적설. '1.0mm', '1mm 미만', '30.0~50.0mm', '1cm 미만' 같은 글로 온다
const amt=(v,u)=>/^[\d.]+$/.test(v)?+v+u:String(v).replace(/\.0(?=\D|$)/g,'');
// 글피부터는 3시간마다 나오고 바람과 강수량이 1, 2, 3 같은 등급으로 온다. 그때는 far로 적고 두 값을 버린다
const ms=o=>Date.parse(o.at.replace(' ','T')+':00:00Z'),rough=l=>{l.forEach((o,i)=>{const n=l[i+1]?ms(l[i+1])-ms(o):i?ms(o)-ms(l[i-1]):0;if(n>=108e5){o.far=1;delete o.wind;delete o.amt}});return l};
// 받은 줄을 시각마다 하나로 모은다: {at:'2027-01-05 10', t 기온, sky, rain, pop 비 올 확률, wind 바람, vec 불어오는 쪽(도), hum 습도, amt 강수량이나 적설}
const hours=rows=>{const m={};for(const r of rows){const at=`${r.fcstDate.slice(0,4)}-${r.fcstDate.slice(4,6)}-${r.fcstDate.slice(6)} ${r.fcstTime.slice(0,2)}`,o=m[at]=m[at]||{at},v=r.fcstValue;if(r.category==='TMP')o.t=+v;else if(r.category==='SKY')o.sky=SKY[v]||'';else if(r.category==='PTY')o.rain=RAIN[v]||'';else if(r.category==='POP')o.pop=+v;else if(r.category==='WSD')o.wind=+v;else if(r.category==='VEC')o.vec=+v;else if(r.category==='REH')o.hum=+v;else if((r.category==='PCP'||r.category==='SNO')&&!/없음/.test(v))o.amt=[o.amt,amt(v,r.category==='SNO'?'cm':'mm')].filter(Boolean).join(', ')}return rough(Object.values(m).filter(o=>o.t!=null).sort((a,b)=>a.at<b.at?-1:1))};
// 밤까지 다 나오지 않은 날은 뺀다. 몇 시간치로 최저와 최고를 말하지 않으려는 것
const whole=(h,today)=>{const ok=new Set(h.filter(o=>o.at.slice(11)>='21').map(o=>o.at.slice(0,10)));return h.filter(o=>o.at.slice(0,10)<=today||ok.has(o.at.slice(0,10)))};
const words=o=>`${o.t}도, ${o.rain||o.sky||'하늘 상태 모름'}${o.pop?`, 비 올 확률 ${o.pop}%`:''}${o.wind!=null?`, 바람 ${wind(o)}`:''}`;
const wind=o=>o.wind==null?'':`${Math.round(o.wind)}m/s`;
// 특보 글에서 인천이 든 줄만
const alerts=t=>String(t||'').split(/[\r\n]+/).map(x=>x.replace(/^\s*[oO○*-]\s*/,'').trim()).filter(x=>/인천/.test(x)&&x.includes(':')).map(x=>x.split(':')[0].trim());
const W={AREA,grid,base,hours,whole,alerts,words,wind,st:{h:[],al:[],at:0,err:'',k:''},on:()=>{},cfg:()=>null,
 ready:()=>{const c=W.cfg();return !!(c&&c.key&&c.area&&AREA[c.area])},
 async ask(c,now=new Date()){const g=grid(...AREA[c.area]),b=base(now),one=async u=>{let r;try{r=await root.fetch(API+u)}catch(e){throw new Error('기상청 자료를 받는 곳에 연결하지 못했습니다.')}if(r.status===401||r.status===403)throw new Error('기상청 인증키가 맞지 않거나 아직 쓸 수 없는 상태입니다. 활용신청을 한 직후라면 한두 시간 뒤 다시 해 주세요.');if(!r.ok)throw new Error(`기상청이 답하지 않습니다(${r.status}).`);let j;try{j=await r.json()}catch(e){throw new Error('기상청의 답을 읽지 못했습니다. 인증키를 확인해 주세요.')}const h=(j.response||{}).header||{};if(h.resultCode==='03')return [];if(h.resultCode!=='00')throw new Error(`기상청이 자료를 주지 않았습니다(${h.resultMsg||'까닭 모름'}).`);const B=j.response.body||{},i=(B.items||{}).item,a=Array.isArray(i)?i:i?[i]:[];a.total=+B.totalCount||a.length;return a};
  const q=`?serviceKey=${key(c.key)}&dataType=JSON&numOfRows=`,rows=[];for(let p=1;p<=6;p++){const a=await one(`VilageFcstInfoService_2.0/getVilageFcst${q}1000&pageNo=${p}&base_date=${b.d}&base_time=${b.t}&nx=${g.nx}&ny=${g.ny}`);rows.push(...a);if(!a.length||rows.length>=a.total)break}const h=whole(hours(rows),kst(now).slice(0,10));let al=[],ae='';try{al=(await one(`WthrWrnInfoService/getPwnStatus${q}10&pageNo=1`)).slice(0,1).flatMap(x=>alerts(x.t6))}catch(e){ae='특보는 받지 못했습니다.'}return {h,al,ae}},
 // 30분에 한 번만 새로 받는다. 실패하면 5분 뒤에 다시 받는다
 async load(force){const c=W.cfg();if(!W.ready())return;const k=c.area+c.key;if(W.busy||!force&&W.st.k===k&&Date.now()-W.st.at<18e5)return;W.busy=1;try{const r=await W.ask(c);W.st={...r,at:Date.now()-(r.ae?15e5:0),err:'',k}}catch(e){W.st={...(W.st.k===k?W.st:{h:[],al:[]}),at:Date.now()-15e5,err:e.message,k}}W.busy=0;W.on()},
 at:(d,h)=>W.st.h.find(o=>o.at===`${d} ${String(h).padStart(2,'0')}`),now:()=>{const x=kst(new Date());return W.at(x.slice(0,10),x.slice(11,13))||W.st.h.find(o=>o.at>=x.slice(0,13).replace('T',' '))},day:d=>W.st.h.filter(o=>o.at.startsWith(d)),
 // 지금부터 n시간
 next:(n,t=new Date())=>{const x=kst(t).slice(0,13).replace('T',' ');const a=W.st.h.filter(o=>o.at>=x),e=a.findIndex(o=>o.far);return (e<0?a:a.slice(0,e)).slice(0,n)}};
if(typeof module!=='undefined'&&module.exports)module.exports=W;else root.WX=W;
})(typeof window!=='undefined'?window:globalThis);
