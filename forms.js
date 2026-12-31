// 과정별 운영일지, 만족도 문항, 시설 점검표를 다루는 곳. 양식의 내용은 공개되는 이 파일에 두지 않고, 팀 저장소의 「처음 자료」에서 받아 채운다
(function(root){
// n 과정, t 운영일지 제목, tg 교육 대상, sub 과목과 내용, st 운영 인력
const LOGF=Object.fromEntries([['c','시민안전교육'],['m','소방안전관리자'],['y','진로탐색(하절기)'],['z','진로탐색(하절기 외)'],['s','생존수영']].map(([k,n])=>[k,{n,t:n+' 운영일지',tg:[],sub:[],pre:[],post:[],st:[]}]));
// 문항 종류: 5 다섯 단계, 1 하나 고르기, w 글로 적기
const S5=['매우 만족','만족','보통','불만족','매우 불만족'],SVD={c:[],m:[],y:[],z:[],s:[]};
// 점검표. d 일일 [대상, 교육 전, 교육 종료 시], w 주간·m 월간 [대상, 확인 사항]. 글자 하나는 묶음 이름
const CK={};
// 처음 자료로 채운다. 비어 있던 자리에 넣으므로 이 파일에는 양식의 내용이 없다
const fill=x=>{const f=x||{};for(const k in LOGF)if((f.LOGF||{})[k])Object.assign(LOGF[k],f.LOGF[k]);for(const k in SVD)if((f.SVD||{})[k])SVD[k]=f.SVD[k];for(const k in CK)delete CK[k];Object.assign(CK,f.CK||{})};
// 점검 때의 이름과 기간
const CKN={d1:'교육 전',d2:'교육 종료 시',w:'주간',m:'월간'},OX={o:'○',t:'△',x:'X'};
const ckRows=(p,k)=>{const c=CK[p];if(!c)return [];let g='';const a=k[0]==='d'?c.d:c[k];return a.flatMap(x=>typeof x==='string'?(g=x,[]):[{g,t:x[0],h:k==='d2'?x[2]:x[1]}])};
const mon=(M,d)=>M.add(d,-((['월','화','수','목','금','토','일'].indexOf(M.wd(d))))),ckKey=(M,k,d)=>k==='w'?mon(M,d):k==='m'?d.slice(0,7):d,ckId=(M,k,d,p)=>`${k}-${ckKey(M,k,d)}-${CK[p].i}`;
// 그 날짜에 쓰는 문항. 고친 문항은 정한 날부터 쓴다
const svVs=(doc,k)=>doc&&doc.vs&&doc.vs.length?doc.vs:[{from:'2000-01-01',qs:SVD[k]}],svAt=(doc,k,d)=>[...svVs(doc,k)].sort((a,b)=>a.from<b.from?-1:1).filter((v,i)=>!i||v.from<=d).pop();
const svPut=(doc,k,qs,from)=>{const vs=svVs(doc,k).filter(v=>v.from!==from);return {...(doc||{}),vs:[...vs,{from,qs}].sort((a,b)=>a.from<b.from?-1:1)}};
// 설문 주소로 쓸 수 있는 곳: 네이버폼, 구글폼
const svOk=x=>!x||/^https:\/\/(form\.naver\.com|m\.form\.naver\.com|naver\.me|docs\.google\.com\/forms|forms\.gle)\/\S+$/.test(x),svNv=x=>/^https:\/\/((m\.)?form\.naver\.com|naver\.me)\//.test(x||''),
// 교육 번호: 월일-시분. 같은 시각에 시작하는 교육이 더 있으면 둘째부터 끝에 순서를 붙인다
svNo=(l,s,L=[])=>{const i=L.filter(x=>x.date===l.date&&x.s===s).map(x=>x.id).sort().indexOf(l.id);return l.date.slice(5).replace('-','')+'-'+s.replace(':','')+(i>0?'-'+(i+1):'')};
// QR에 넣을 주소. own은 앱이 만든 폼: 교육 번호(id)로 세므로 단체 이름을 넣지 않는다. 구글폼의 「미리 채워진 링크」에 적은 교육코드 자리를 그 교육의 이름으로 바꾼다
const svUrl=(url,l,s,own)=>{const c=encodeURIComponent(`${l.date} ${s} ${own?l.id:l.group||'개인'}`);return String(url||'').replace(new RegExp(`교육코드|${encodeURIComponent('교육코드')}`,'gi'),()=>c)};
root.KD={fill,LOGF,SVD,S5,CK,CKN,OX,ckRows,ckKey,ckId,mon,svVs,svAt,svPut,svUrl,svOk,svNv,svNo};if(typeof module!=='undefined')module.exports=root.KD;
})(typeof window!=='undefined'?window:globalThis);
