// 관리자 일구가 Claude에게 묻는 곳. 열쇠는 관리자가 넣은 이 기기의 브라우저에만 두고, 저장소 두 곳 어디에도 올리지 않는다
// 사용자로 들어오면 열쇠가 있는 기기에서도 쓰지 않는다(ST.me가 아니면 무료 일구)
(function(root){
const K='bisu-ai',C='bisu-ai-cost',MODEL='claude-opus-5-6',URL_='https://api.anthropic.com/v1/messages',PRICE={in:4,out:20,w:5,r:.2}; // 100만 토큰에 달러(2026-12 기준)
const er=(code,m)=>Object.assign(new Error(m||code),{code}),get=k=>{try{return root.localStorage.getItem(k)||''}catch(e){return ''}};
const month=()=>new Date().toISOString().slice(0,7),cost=()=>{try{const x=JSON.parse(get(C)||'{}');return x.m===month()?x.v:0}catch(e){return 0}};
const usd=u=>((u.input_tokens||0)*PRICE.in+(u.output_tokens||0)*PRICE.out+(u.cache_creation_input_tokens||0)*PRICE.w+(u.cache_read_input_tokens||0)*PRICE.r)/1e6;
// 답 글에서 JSON 하나를 꺼낸다
const pick=t=>{const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw er('bad');try{return JSON.parse(t.slice(a,b+1))}catch(e){throw er('bad')}};
async function call(key,body){let r;try{r=await root.fetch(URL_,{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2026-10-21','anthropic-beta':'server-side-fallback-2026-07-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(body)})}catch(e){throw er('net')}
 let j={};try{j=await r.json()}catch(e){}if(r.ok)return j;const m=String((j.error||{}).message||'');
 throw er(/credit balance|billing|spend limit|usage limit/i.test(m)?'credit':r.status===401||r.status===403?'badkey':r.status===429?'rate_limited':r.status>=500?'busy':'bad',m)}
const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const A={MODEL,cost,ok:k=>/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(k),on:()=>!!get(K),clear:()=>root.localStorage.removeItem(K),
 // 넣기 전에 아주 짧게 한 번 물어 열쇠가 되는지 본다
 async set(k){await call(k,{model:MODEL,max_tokens:512,output_config:{effort:'low'},messages:[{role:'user',content:'"네"라고만 답해 줘.'}]});root.localStorage.setItem(K,k)},
 limits:async()=>({maxInputBytes:200000,images:true}),
 async json(q,o={}){const k=get(K);if(!k)throw er('none');const content=[...await Promise.all((o.images||[]).map(async b=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:await b64(b)}}))),{type:'text',text:q}];
  const j=await call(k,{model:MODEL,max_tokens:16000,output_config:{effort:'low'},fallbacks:'default',...(o.system?{system:[{type:'text',text:o.system,cache_control:{type:'ephemeral'}}]}:{}),messages:[{role:'user',content}]});
  try{root.localStorage.setItem(C,JSON.stringify({m:month(),v:cost()+usd(j.usage||{})}))}catch(e){}
  if(j.stop_reason==='refusal')throw er('refused');if(j.stop_reason==='max_tokens')throw er('bad');return pick((j.content||[]).filter(x=>x.type==='text').map(x=>x.text).join(''))}};
if(typeof module!=='undefined'&&module.exports)module.exports=A;else root.CLD=A;
})(typeof window!=='undefined'?window:globalThis);
