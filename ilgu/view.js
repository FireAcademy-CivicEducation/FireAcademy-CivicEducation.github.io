// 일구 3D를 민드 화면에 그린다. 민드 화면을 처음 열 때만 불러온다. 모양과 동작은 ilgu.js가 만든다
import * as T from './three/three.module.js';
import {Ilgu,render} from './ilgu.js';
const ST={calm:'idle',listen:'listen',think:'think',talk:'talk',alert:'notice',done:'done'},AT={calm:0,listen:.6,think:1,talk:.9,alert:.28,done:.22},SLOW=window.ILGU_SLOW||120;
// 보는 크기: [높이, 너비, 가운데]. 몸, 얼굴
const V={body:[1.16,1.04,.02],face:[.66,.66,.2]};
// on(true): 한 장면을 제대로 그린 뒤 3D가 보임, on(false): 멈춘 그림으로 돌아감
export async function make(on){
 const cv=document.createElement('canvas'),r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));
 const s=new T.Scene(),cam=new T.PerspectiveCamera(22,1,.1,20),dl=new T.DirectionalLight(0xffffff,.95);s.add(new T.HemisphereLight(0xffffff,0xe6dcd4,2.55));dl.position.set(1.2,2,3);cam.add(dl);s.add(cam);
 const m=new Ilgu(),g=m.object;s.add(g);
 {const k=document.createElement('canvas');k.width=k.height=128;const x=k.getContext('2d'),q=x.createRadialGradient(64,64,4,64,64,62);q.addColorStop(0,'rgba(50,35,28,.42)');q.addColorStop(1,'rgba(50,35,28,0)');x.fillStyle=q;x.fillRect(0,0,128,128);const p=new T.Mesh(new T.PlaneGeometry(.44,.34),new T.MeshBasicMaterial({map:new T.CanvasTexture(k),transparent:true,depthWrite:false}));p.rotation.x=-Math.PI/2;p.position.y=-.499;g.add(p)}
 await m.load();
 // 기기의 「동작 줄이기」가 켜져 있어도 일구는 움직인다(제자리의 작은 움직임이고, 단추로 멈출 수 있다). 화면 전체가 다가가는 효과만 CSS에서 뺀다
 const X={cv,n:0,seen:false,off:false,rest:false};let k='calm',ang=0,last=0,raf=0,gaps=[],skip=5,up=false,bad=false;r.debug.onShaderError=()=>{bad=true};
 const fail=()=>{X.off=true;up=false;stop();on(false)};
 const draw=(w=cv.clientWidth,h=cv.clientHeight,v=V.body)=>{if(!w||!h||X.off)return;const p=r.getPixelRatio();if(cv.width!==Math.floor(w*p)||cv.height!==Math.floor(h*p))r.setSize(w,h,false);const t=Math.tan(11*Math.PI/180);cam.aspect=w/h;cam.position.set(0,v[2],Math.max(v[0]/2/t,v[1]/2/t/cam.aspect));cam.updateProjectionMatrix();try{render(r,s,cam,g)}catch(e){bad=true}if(bad){fail();return}X.n++;if(!up){up=true;on(true)}};
 const stop=()=>{cancelAnimationFrame(raf);raf=0;last=0};
 // 너무 느린 기기에서는 멈춘 그림으로 바꾼다
 const slow=d=>{if(skip>0){skip--;return false}gaps.push(d);if(gaps.length<12)return false;gaps.sort((a,b)=>a-b);const mid=gaps[6];gaps=[];return mid>SLOW};
 // 1초에 서른 번까지만 그린다
 const tick=t=>{raf=requestAnimationFrame(tick);if(last&&t-last<30)return;const d=last?t-last:0;last=t;if(d&&d<2000&&slow(d)){fail();return}const e=Math.min(.05,d/1000);m.update(e);g.rotation.y+=(ang-g.rotation.y)*(1-Math.exp(-e*13));draw()};
 // 입구에서 다른 창이 위를 덮고 있으면 그리지 않는다
 const dt=document.getElementById('dt'),under=()=>!!dt&&!dt.hidden&&!dt.contains(cv);
 const go=()=>{if(X.off||!X.seen||document.hidden||under()){stop();return}if(X.rest){stop();m.still(ST[k],AT[k]);draw()}else if(!raf)raf=requestAnimationFrame(tick)};
 X.set=x=>{if(x===k)return;k=x;if(X.rest)go();else m.setState(ST[k])};
 // 맞이하기: 허리 숙여 인사한 뒤 손을 흔든다. 움직임을 멈춰 두었으면 하지 않는다
 X.hi=()=>{if(X.rest||X.off)return;m.onend=()=>{m.onend=null;m.play('wave')};m.act=null;m.play('bow')};
 // 문으로 달려가기: a는 몸을 돌릴 각도, s는 run(달리기), reach(손잡이 잡기), done(문을 열고 기뻐하기)
 X.act=(s,a)=>{ang=a;m.onend=null;if(!X.off)m.setState(s)};
 X.home=()=>{if(ang||m.state!==ST[k]){ang=0;g.rotation.y=0;m.setState(ST[k])}};
 // 움직임 멈추기 단추
 X.pause=x=>{X.rest=x;if(!x)m.setState(ST[k]);go()};
 const again=()=>{X.off=bad=false;skip=5;gaps=[];m.setState(ST[k]);go()};
 // 버리고 새로 만들 때
 X.kill=()=>{X.off=true;X.seen=false;stop();ob.forEach(o=>o.disconnect());document.removeEventListener('visibilitychange',go);cv.removeEventListener('webglcontextlost',fail);cv.removeEventListener('webglcontextrestored',again);r.dispose();r.forceContextLoss()};
 X.shot=(x,w,h,v)=>{stop();m.still(ST[x],AT[x]);draw(w,h,V[v]);return cv.toDataURL('image/webp',.9)};
 // 안 보일 때는 그리지 않는다
 const ob=[new IntersectionObserver(a=>{X.seen=a[a.length-1].isIntersecting;go()}),new MutationObserver(go),new ResizeObserver(()=>{if(X.seen&&!under())draw()})];ob[0].observe(cv);ob[2].observe(cv);if(dt)ob[1].observe(dt,{attributes:true,attributeFilter:['hidden']});document.addEventListener('visibilitychange',go);
 cv.addEventListener('webglcontextlost',fail);cv.addEventListener('webglcontextrestored',again);
 return X}
