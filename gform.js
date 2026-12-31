// 구글폼 만족도 설문. 앞부분은 사용자의 구글 계정에서 도는 글(Apps Script)을 만들고, 뒷부분은 팀 저장소에 모인 집계(db/svr.json)를 읽는다
// 앱은 구글에 바로 묻지 않는다. 구글 쪽 글이 응답을 제출할 때마다(놓친 것은 5분마다) 세어 숫자만 넣는다. 글로 적은 답과 이름은 넣지 않는다
(function(root){
// 아래 함수는 구글 계정에서 돈다. 앱에서는 부르지 않고 글로만 꺼내 쓴다
function GAS(){
// ▼ 이 함수를 한 번 실행합니다
function start(){
  api('get');
  var P=PropertiesService.getScriptProperties(),V=forms(P),now={},log=[];
  Object.keys(SET).forEach(function(k){
    var sig=hash(JSON.stringify(SET[k])),old=Object.keys(V).filter(function(v){return V[v].k===k&&V[v].sig===sig})[0];
    if(old){now[k]=old;return}
    var n=1;while(V[k+n])n++;
    V[k+n]=make(k,sig);now[k]=k+n;P.setProperty('F:'+k+n,JSON.stringify(V[k+n]));
  });
  Object.keys(V).forEach(function(v){var on=now[V[v].k]===v;if(on===!V[v].end)return;if(on)delete V[v].end;else V[v].end=Date.now();P.setProperty('F:'+v,JSON.stringify(V[v]))});
  ScriptApp.getProjectTriggers().forEach(function(t){if(['collect','sent'].indexOf(t.getHandlerFunction())>=0)ScriptApp.deleteTrigger(t)});
  ScriptApp.newTrigger('collect').timeBased().everyMinutes(5).create();
  var fast=1;try{Object.keys(now).forEach(function(k){ScriptApp.newTrigger('sent').forForm(V[now[k]].id).onFormSubmit().create()})}catch(e){fast=0}
  keep(P,edit(function(D){
    var m=D.main=D.main||{};m.last=m.last||{};m.seen=m.seen||{};m.f=m.f||{};m.url={};m.fast=fast;
    Object.keys(now).forEach(function(k){var v=now[k];m.f[v]={k:k,qs:SET[k].qs};m.url[k]={v:v,url:V[v].url,res:V[v].res}});
    m.at=new Date().toISOString();return [m.last,m.seen];
  }));
  Object.keys(now).forEach(function(k){
    var c=0;try{var r=UrlFetchApp.fetch(V[now[k]].url,{followRedirects:false,muteHttpExceptions:true});c=r.getResponseCode()}catch(e){}
    log.push(SET[k].n+(c===200?': 됨':': 폼은 만들었지만 누구나 열 수 있는지 확인해 주세요. '+V[now[k]].edit));
  });
  Logger.log('끝났습니다. 비서 앱을 새로 열면 QR이 나옵니다.\n'+(fast?'응답은 제출하는 즉시 셉니다.\n':'응답은 5분마다 셉니다.\n')+log.join('\n'));
}
// 만든 폼의 목록. 폼 하나를 속성 하나에 적는다
function forms(P){var V={};P.getKeys().forEach(function(n){if(n.indexOf('F:')===0)V[n.slice(2)]=JSON.parse(P.getProperty(n))});return V}
function make(k,sig){
  var S=SET[k],f=FormApp.create(S.n+' 만족도 설문');
  f.setDescription('교육을 더 좋게 만드는 데만 씁니다. 이름과 연락처는 적지 마세요.');
  f.setCollectEmail(false).setLimitOneResponsePerUser(false).setAllowResponseEdits(false).setShowLinkToRespondAgain(false);
  f.setConfirmationMessage('응답해 주셔서 고맙습니다.');
  var c=f.addTextItem().setTitle(CODE).setHelpText('QR로 열면 저절로 채워집니다. 고치지 말고 그대로 두세요.').setRequired(true);
  var ids=S.qs.map(function(q){
    return (q.t==='w'?f.addParagraphTextItem().setTitle(q.q).setHelpText('이름이나 연락처는 적지 마세요.').setRequired(false):
      f.addMultipleChoiceItem().setTitle(q.q).setChoiceValues(q.t==='5'?S5:q.o).setRequired(true)).getId();
  });
  if(f.setPublished)f.setPublished(true);
  return {k:k,sig:sig,id:f.getId(),c:c.getId(),q:ids,url:f.createResponse().withItemResponse(c.createResponse(CODE)).toPrefilledUrl(),res:f.getSummaryUrl(),edit:f.getEditUrl()};
}
// 설문을 제출하면 곧바로 돈다. 여러 명이 한꺼번에 내면 하나만 기다렸다가 모아서 센다
function sent(){var C=CacheService.getScriptCache();if(C.get('WAIT'))return;C.put('WAIT','1',60);gather(30000,C)}
// 5분마다 저절로 돈다. 바로 세지 못한 응답이 있으면 여기서 센다. 새 응답이 없으면 GitHub에 묻지도 않는다
function collect(){gather(1000)}
function gather(ms,C){
  var K=LockService.getScriptLock(),ok=K.tryLock(ms);
  if(C){if(ok)Utilities.sleep(1500);C.remove('WAIT')} // 지운 뒤에 온 응답은 다음 차례가 센다
  if(!ok)return;
  try{
    // LAST까지는 모두 셌다. 조금 늦게 나타나는 응답이 있어 LAST는 20초 앞까지만 옮기고, 그 뒤의 것은 센 표시를 SEEN에 둔다
    var P=PropertiesService.getScriptProperties(),V=forms(P),L=JSON.parse(P.getProperty('LAST')||'{}'),S=JSON.parse(P.getProperty('SEEN')||'{}'),end=Date.now()-20000,got={},any=0;
    Object.keys(V).forEach(function(v){
      if(V[v].end&&(C||V[v].end<Date.now()-30*864e5))return; // 문항을 고치기 전의 폼은 5분마다 30일까지만 본다
      var a;try{a=FormApp.openById(V[v].id).getResponses(new Date(L[v]||0))}catch(e){return}
      a=a.map(function(r){return {t:r.getTimestamp().getTime(),r:r}}).filter(function(x){return x.t>(L[v]||0)}).map(function(x){return {t:x.t,s:hash(x.r.getId()).replace(/-/g,'').slice(0,12),i:x.r.getItemResponses().map(function(y){return [y.getItem().getId(),y.getResponse()]})}});
      if(a.some(function(r){return (S[v]||[]).indexOf(r.s)<0})){got[v]=a;any=1}
    });
    if(!any)return;
    var last=edit(function(D){
      var got1=0,m=D.main=D.main||{};m.last=m.last||{};m.seen=m.seen||{};m.f=m.f||{};
      Object.keys(got).forEach(function(v){
        if(!m.f[v])return;got1=1;var o=m.last[v]||0,q=m.seen[v]||[],n=o;
        got[v].forEach(function(r){if(r.t>o&&q.indexOf(r.s)<0)add(D,v,m.f[v],r,V[v]);if(r.t<=end)n=Math.max(n,r.t)});
        m.last[v]=n;m.seen[v]=got[v].filter(function(r){return r.t>n}).map(function(r){return r.s});
      });
      if(!got1)return null; // 집계 파일이 지워졌다. 「실행」을 다시 누르면 처음부터 센다
      m.at=new Date().toISOString();return [m.last,m.seen];
    });
    if(last)keep(P,last);
  }finally{K.releaseLock()}
}
function keep(P,x){P.setProperty('LAST',JSON.stringify(x[0]));P.setProperty('SEEN',JSON.stringify(x[1]))}
// 응답 하나를 그 교육의 숫자에 더한다. 글로 적은 답은 몇 명이 적었는지만 센다
function add(D,v,F,r,f){
  var m={};r.i.forEach(function(x){m['i'+x[0]]=x[1]});
  var id=/^\d{4}-\d\d-\d\d \d\d?:\d\d ([a-z0-9]{2,24})$/.exec(String(m['i'+f.c]||'').trim());id=id&&id[1]!=='main'?id[1]:'etc';
  var has=function(i){return Object.prototype.hasOwnProperty.call(D,i)};if(has(id)&&D[id].v!==v)id+='~'+v;
  var d=has(id)?D[id]:(D[id]={v:v,n:0,a:F.qs.map(function(q){return q.t==='w'?[0]:(q.t==='5'?S5:q.o).map(function(){return 0})})});
  d.n++;d.at=new Date(r.t).toISOString();
  F.qs.forEach(function(q,i){var x=m['i'+f.q[i]];if(x==null||x==='')return;if(q.t==='w'){d.a[i][0]++;return}var j=(q.t==='5'?S5:q.o).indexOf(x);if(j>=0)d.a[i][j]++});
}
// 팀 저장소의 db/svr.json 하나만 읽고 쓴다. 그사이 다른 저장이 끼어들면 다시 읽어 더한다
function edit(f){
  for(var i=0;i<4;i++){
    var g=api('get'),D=g.body,out=f(D);if(!out)return null;var s='{\n'+Object.keys(D).sort().map(function(k){return JSON.stringify(k)+':'+JSON.stringify(D[k])}).join(',\n')+'\n}\n';
    if(api('put',{message:'만족도 응답 모으기',content:Utilities.base64Encode(s,Utilities.Charset.UTF_8),sha:g.sha}))return out;
    Utilities.sleep(1500*(i+1));
  }
  throw new Error('GitHub에 저장하지 못했습니다. 5분 뒤 저절로 다시 합니다.');
}
function api(m,b){
  var t=PropertiesService.getScriptProperties().getProperty('GITHUB');
  if(!t)throw new Error('먼저 왼쪽 톱니바퀴(프로젝트 설정)의 스크립트 속성에 GITHUB 라는 이름으로 열쇠를 넣어 주세요.');
  var r=UrlFetchApp.fetch('https://api.github.com/repos/'+OWNER+'/bisu-team/contents/db/svr.json',{method:m,muteHttpExceptions:true,headers:{Authorization:'Bearer '+t.trim(),Accept:'application/vnd.github+json'},contentType:'application/json',payload:b?JSON.stringify(b):undefined}),c=r.getResponseCode();
  if(c===401)throw new Error('GITHUB 열쇠가 맞지 않거나 기한이 지났습니다.');
  if(m==='get'){if(c===404)return {body:{}};if(c!==200)throw new Error('GitHub이 답하지 않습니다('+c+').');var j=JSON.parse(r.getContentText());return {sha:j.sha,body:JSON.parse(Utilities.newBlob(Utilities.base64Decode(j.content.replace(/\s/g,''))).getDataAsString('UTF-8'))}}
  if(c===409||c===422)return false;
  if(c===403||c===404)throw new Error('이 열쇠로는 bisu-team에 저장할 수 없습니다. 열쇠를 만들 때 고른 저장소와 Contents 권한(Read and write)을 확인해 주세요.');
  if(c>=300)throw new Error('GitHub이 저장하지 않았습니다('+c+').');
  return true;
}
function hash(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,s,Utilities.Charset.UTF_8).map(function(b){return ((b+256)%256).toString(16)}).join('-')}
}
const body=()=>{const s=GAS.toString();return s.slice(s.indexOf('{')+1,s.lastIndexOf('}')).trim()};
// 앱에 적힌 지금의 문항을 넣어 글을 만든다. 열쇠는 넣지 않는다
const script=(owner,set,s5)=>`// 비서 앱 만족도 설문. 위쪽의 「실행」을 한 번 누르면 구글폼 ${Object.keys(set).length}개를 만들고, 그 뒤로 응답이 올 때마다 그 수를 비서 앱에 넣습니다.\n${body()}\nvar OWNER=${JSON.stringify(owner)},CODE='교육코드',S5=${JSON.stringify(s5)};\nvar SET=${JSON.stringify(set,null,1)};\n`;
// 집계 읽기. L은 svr 묶음의 문서들
const main=L=>L.find(x=>x.id==='main')||{},link=(L,k)=>((main(L).url||{})[k])||null,docs=(L,id)=>L.filter(x=>x.id===id||x.id.startsWith(id+'~'));
// 여러 교육의 숫자를 문항 이름으로 합친다
const total=(L,ds,s5)=>{const F=main(L).f||{},m=new Map();let n=0;for(const d of ds){const f=F[d.v];if(!f||!Array.isArray(d.a))continue;n+=+d.n||0;f.qs.forEach((q,i)=>{const o=q.t==='5'?s5:q.t==='1'?q.o:['적은 사람'],k=q.t+q.q;if(!m.has(k))m.set(k,{q:q.q,t:q.t,c:new Map(o.map(x=>[x,0]))});const c=m.get(k).c;o.forEach((x,j)=>c.set(x,(c.get(x)||0)+(+(d.a[i]||[])[j]||0)))})}
 return {n,q:[...m.values()].map(x=>{const o=[...x.c],s=o.reduce((a,y)=>a+y[1],0),r={q:x.q,t:x.t,o,s};if(x.t==='5'&&s){r.avg=o.reduce((a,y,i)=>a+y[1]*(5-i),0)/s;r.good=Math.round((o[0][1]+o[1][1])/s*1000)/10}return r})}};
// 그 교육의 만족도: 「교육 전반」을 물은 문항(운영계획의 기준), 없으면 마지막 다섯 단계 문항
const whole=t=>{const a=t.q.filter(x=>x.t==='5'&&x.s);return a.find(x=>/전반/.test(x.q))||a[a.length-1]||null};
// 응답이 있는 교육에 점수를 붙인다. 붙인 점수는 sa로 알아보고 저장할 때는 뺀다
const mark=(les,L,s5)=>{const g={};for(const d of L)if(d.id!=='main')(g[d.id.split('~')[0]]=g[d.id.split('~')[0]]||[]).push(d);for(const l of les)if(l.sa||l.score==null){const w=g[l.id]&&whole(total(L,g[l.id],s5));if(w){l.score=Math.round(w.avg*10)/10;l.sa=1}else if(l.sa){l.score=null;delete l.sa}}};
const clean=d=>{if(!d||!d.sa)return d;const {sa,...x}=d;return {...x,score:null}};
const GF={GAS,script,main,link,docs,total,whole,mark,clean};
if(typeof module!=='undefined'&&module.exports)module.exports=GF;else root.GF=GF;
})(typeof window!=='undefined'?window:globalThis);
