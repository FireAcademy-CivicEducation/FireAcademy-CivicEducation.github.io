// 날씨 그림과 시간별 선. 그림은 모두 직접 그린 것이고 색은 app.css의 --w로 시작하는 값에서 받는다
const WXV=(()=>{
// 인천의 달마다 대략 해 뜨는 때와 지는 때. 낮 그림과 밤 그림을 가르는 데만 쓴다
const UP=[7.8,7.3,6.7,5.9,5.3,5.2,5.4,5.8,6.3,6.7,7.2,7.7],DN=[17.5,18.1,18.6,19,19.5,19.9,19.9,19.4,18.7,17.9,17.4,17.3],night=at=>{const m=+at.slice(5,7)-1,h=+at.slice(11);return h<UP[m]||h>=DN[m]};
const sun=(x,y,r)=>`<g class="wi-s"><circle cx="${x}" cy="${y}" r="${r}"/><path d="${[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);return `M${(x+c*(r+2.4)).toFixed(1)} ${(y+s*(r+2.4)).toFixed(1)}L${(x+c*(r+4.6)).toFixed(1)} ${(y+s*(r+4.6)).toFixed(1)}`}).join('')}"/></g>`;
const moon=(x,y,k)=>`<path class="wi-m" transform="translate(${x} ${y}) scale(${k})" d="M3.5-9.4A9.5 9.5 0 1 0 9.6 3 8 8 0 0 1 3.5-9.4z"/>`;
const cloud=(x,y,k,c='')=>`<path class="wi-c ${c}" transform="translate(${x} ${y}) scale(${k})" d="M-7 6A5 5 0 0 1-7.4-4 7 7 0 0 1 5.8-5.4 5.8 5.8 0 0 1 6.6 6z"/>`;
const drop=(x,y)=>`<path class="wi-r" d="M${x} ${y}l-1.4 5"/>`,flake=(x,y)=>`<path class="wi-f" d="M${x} ${y-2.8}v5.6M${x-2.4} ${y-1.4}l4.8 2.8M${x+2.4} ${y-1.4}l-4.8 2.8"/>`;
const kind=o=>o.rain==='소나기'?'shower':o.rain==='비'?'rain':o.rain==='눈'?'snow':o.rain?'sleet':o.sky==='맑음'?'clear':o.sky==='구름 많음'?'some':o.sky==='흐림'?'gray':'';
const pic=o=>{const k=kind(o),n=night(o.at),lum=(x,y,s)=>n?moon(x,y,s*.105):sun(x,y,s*.72);
 const g={clear:n?moon(15,16,1.15):sun(16,16,6.4),some:lum(21,11,7)+cloud(14,19,1.15),gray:cloud(20,12,.9,'b')+cloud(14,19,1.15),
 rain:cloud(16,12,1.25)+drop(11,22.5)+drop(17,22.5)+drop(23,22.5),snow:cloud(16,11.5,1.25)+flake(9.5,25)+flake(16,27)+flake(22.5,25),sleet:cloud(16,11.5,1.25)+drop(11,22.5)+flake(20,25.5),shower:lum(23,9,6)+cloud(14,14,1.1)+drop(10,23)+drop(16,23)+drop(22,23)}[k]||'';
 return `<svg class="wi" viewBox="0 0 32 32" role="img" aria-label="${o.rain||o.sky||'하늘 상태 모름'}${k==='clear'&&n?'(밤)':''}">${g}</svg>`};
// 바람이 불어 가는 쪽을 가리키는 화살표. 기상청 값은 불어오는 쪽이라 반대로 돌린다
const FROM=['북','북동','동','남동','남','남서','서','북서'],from=v=>FROM[Math.round(v/45)%8];
const arrow=o=>o.vec==null?'':`<svg class="wi" viewBox="0 0 32 32" role="img" aria-label="${from(o.vec)}풍"><path class="wi-a" transform="rotate(${Math.round(o.vec+180)%360} 16 16)" d="M16 26V7M9.5 13.5L16 7l6.5 6.5"/></svg>`;
const M_={t:{n:'날씨',v:o=>o.t,l:v=>v+'°',p:pic},r:{n:'강수',v:o=>o.pop,l:v=>v+'%',bar:1,p:o=>`<span class="am">${o.rain?esc(o.amt||''):''}</span>`},w:{n:'바람',v:o=>o.wind,l:v=>Math.round(v)+'',p:arrow},h:{n:'습도',v:o=>o.hum,l:v=>v+'%',p:()=>''}};
// 칸마다 앞뒤 칸과 이어지는 선 조각을 그린다. 칸이 몇 개 보이든 선이 맞는다. 값이 없는 칸은 -만 적고 그리지 않는다
const cols=(a,m,lab)=>{const X=M_[m],v=a.map(X.v),ok=v.filter(x=>x!=null),lo=X.bar||!ok.length?0:Math.min(...ok),hi=X.bar||!ok.length?100:Math.max(...ok),sp=Math.max(hi-lo,m==='t'?6:m==='w'?4:20),md=(hi+lo)/2,y=x=>x==null?null:X.bar?100-x:Math.round(50-(x-md)/sp*90);
 return a.map((o,i)=>{const c=y(v[i]),p=y(v[i-1]),n=y(v[i+1]),no=c==null;
 return `<li ${lab?lab(o):''}><div class="wl ${X.bar?'br':''}" style="--y:${no?100:c}%">${no?'':X.bar?'<i></i>':`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${p==null?50:0} ${p==null?c:(p+c)/2}L50 ${c}${n==null?'':`L100 ${(n+c)/2}`}"/></svg><i></i>`}<b>${no?'-':X.l(v[i])}</b></div>${X.p(o)}<span class="hh">${o.top||+o.at.slice(11)+'시'}</span>${o.sub||''}</li>`}).join('')};
return {pic,night,kind,from,cols,MODES:M_}})();
if(typeof module!=='undefined'&&module.exports)module.exports=WXV;
