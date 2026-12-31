// 제2캠퍼스 교육훈련 일정을 계산하는 곳. 일정은 공개되는 이 파일에 두지 않고, 팀 저장소의 「처음 자료」에서 받아 채운다
// R 과정 {n 이름, k 달력에 쓰는 짧은 이름, a 시작, b 끝, c 인원}, YR 날짜가 하나씩 정해지지 않은 연중 교육
(function(root){
const R=[],YR=[],wk=d=>{const x=new Date(d+'T00:00:00Z').getUTCDay();return x===0||x===6},hit=(a,b,m)=>a.slice(0,7)<=m&&b.slice(0,7)>=m;
const C={R,YR,fill:x=>{R.splice(0,R.length,...((x||{}).R||[]));YR.splice(0,YR.length,...((x||{}).YR||[]))},on:d=>wk(d)?[]:R.filter(r=>r.a<=d&&d<=r.b),month:m=>R.filter(r=>hit(r.a,r.b,m)),first:(r,m)=>{let d=m+'-01';while(wk(d))d=d.slice(0,8)+String(+d.slice(8)+1).padStart(2,'0');return d<r.a?r.a:d},year:m=>YR.filter(y=>y.p.some(p=>hit(p[0],p[1],m)))};
if(typeof module!=='undefined')module.exports=C;else root.CAMP=C})(this);
