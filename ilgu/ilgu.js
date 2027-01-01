// 일구: 소방청 캐릭터 「일구」의 기본모양(훈령 제375호 별표 4)을 보고 만든 3D 모형. 모델 파일 없이 이 코드가 모양을 만듦
// 길이 단위는 기본모양 그림의 점. 발바닥이 y=0, 키 약 540
import * as T from './three/three.module.js';
const C={beige:0xfbe2c0,orange:0xffa456,navy:0x515b6f,yellow:0xffcf6e,pad:0x555555,ink:0x0b0b0b};
const V3=(x,y,z)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=t=>{t=cl(t);return t*t*(3-2*t)};
const mat=c=>new T.MeshLambertMaterial({color:c}),INK=new T.MeshBasicMaterial({color:C.ink}),LEG=new T.MeshBasicMaterial({color:0xc08f63});
// 표에서 사이 값 읽기. 값과 값 사이를 꺾이지 않는 곡선으로 이음
const tab=(a,x)=>{const n=a.length-1;if(x<=a[0][0])return a[0].slice(1);if(x>=a[n][0])return a[n].slice(1);let i=1;while(x>a[i][0])i++;const h=a[i][0]-a[i-1][0],t=(x-a[i-1][0])/h,sl=(k,j)=>(a[k][j]-a[k-1][j])/(a[k][0]-a[k-1][0]),g=(k,j)=>{if(k===0)return sl(1,j);if(k===n)return sl(n,j);const p=sl(k,j),q=sl(k+1,j);return p*q<=0?0:2*p*q/(p+q)};
 return a[i].slice(1).map((v,m)=>{const j=m+1,u=t*t*(3-2*t);return lerp(a[i-1][j],v,u)+h*(t*(1-t)*(1-t)*g(i-1,j)-t*t*(1-t)*g(i,j))})};
// 가로 단면을 쌓아 만든 면. f(u,v): u 0~1 둘레, v 0~1 아래에서 위
function surf(f,nu=48,nv=32,close=true){const p=[],id=[],w=nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=f(i/nu,j/nv);p.push(q.x,q.y,q.z)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i,b=a+1,c=a+w,d=c+1;id.push(a,b,d,a,d,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);g.computeVertexNormals();
 if(close){const n=g.attributes.normal,s=V3(),e=V3();for(let j=0;j<=nv;j++){const a=j*w,b=a+nu;s.fromBufferAttribute(n,a).add(e.fromBufferAttribute(n,b)).normalize();n.setXYZ(a,s.x,s.y,s.z);n.setXYZ(b,s.x,s.y,s.z)}
  for(const j of[0,nv]){s.set(0,0,0);const o=j*w,p0=V3().fromBufferAttribute(g.attributes.position,o),p1=V3().fromBufferAttribute(g.attributes.position,o+(nu>>1));if(p0.distanceTo(p1)<.5){for(let i=0;i<nu;i++)s.add(e.fromBufferAttribute(n,o+i));s.normalize();for(let i=0;i<=nu;i++)n.setXYZ(o+i,s.x,s.y,s.z)}}}
 return g}
// 부분마다 번호(id)를 붙임. 앞에 있는 부분이 뒤의 다른 부분에 옅은 그늘을 드리우게 함(아래 render)
let ID=0;const idm=[],idMat=i=>idm[i]??=new T.MeshBasicMaterial({color:new T.Color().setRGB(i/255,0,0),side:T.DoubleSide,toneMapped:false});
const AO={ao:{value:null},aoS:{value:new T.Vector2(1,1)}};
// 재질에 그늘과, 둘레로 갈수록 조금 짙어지는 색을 더함. 자기 번호의 그늘만 읽어 가장자리가 계단처럼 보이지 않음
const shade=(m,id)=>{m.onBeforeCompile=q=>{Object.assign(q.uniforms,AO,{pid:{value:id/255}});q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D ao;uniform vec2 aoS;uniform float pid;').replace('#include <opaque_fragment>',`vec2 aoP=gl_FragCoord.xy*aoS;ivec2 aoB=ivec2(floor(aoP-1.5)),aoM=textureSize(ao,0)-1;vec2 aoF=fract(aoP-1.5);float aoN=0.,aoW=0.;
for(int y=0;y<5;y++)for(int x=0;x<5;x++){vec4 a=texelFetch(ao,clamp(aoB+ivec2(x,y)-ivec2(0),ivec2(0),aoM),0);float w=(x==0?1.-aoF.x:x==4?aoF.x:1.)*(y==0?1.-aoF.y:y==4?aoF.y:1.)*step(abs(a.g-pid),.0015);aoN+=a.r*w;aoW+=w;}
float aoV=aoW>0.?aoN/aoW:0.,rim=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight*=mix(vec3(1.),vec3(.46,.29,.2),aoV)*mix(vec3(1.),vec3(.62,.47,.37),rim);
#include <opaque_fragment>`)};return m};
function part(to,g,c,id){const i=id??++ID;c=c.isMaterial?c:mat(c);if(c.isMeshLambertMaterial)shade(c,i);const m=new T.Mesh(g,c);m.userData.id=i;to.add(m);return m}
const line=(to,pts,r=2.5)=>{const c=new T.CatmullRomCurve3(pts);const m=part(to,new T.TubeGeometry(c,Math.max(12,pts.length*6),r,8),LEG,1);for(const q of[pts[0],pts[pts.length-1]]){part(to,new T.SphereGeometry(r,10,8),LEG,1).position.copy(q)}return m};
const ball=(rx,ry,rz)=>{const g=new T.SphereGeometry(1,48,32);g.scale(rx,ry,rz);g.computeVertexNormals();return g};
const sq=(a,n)=>{const c=Math.cos(a),s=Math.sin(a);return[Math.sign(c)*Math.pow(Math.abs(c),2/n),Math.sign(s)*Math.pow(Math.abs(s),2/n)]};
// 몸통 단면: [높이, 반너비, 반깊이]
const SH=[[88,121,86],[96,121,87],[138,116,84],[178,107,76],[205,92,66],[224,72,56],[240,52,46]],LO=[[0,86,46],[3,93,51],[10,99,55],[40,107,67],[70,113,76],[104,115,80]];
const ring=(T_,a,y,k=0)=>{const[w,d]=tab(T_,y),[c,s]=sq(a,2.35);return V3(c*(w+k),y,s*(d+k))};
// 머리: 위는 둥글고 아래는 통통함
const HY=214,HH=138;
function headP(a,f,k=0){const n=Math.cos(f),r0=Math.sin(f),e=n<0?2.75:2.15,r=Math.pow(1-Math.pow(Math.abs(n),e),1/e)||0,wide=1+.035*cl(-n*1.6,-1,1),[c,s]=sq(a,2.12);
 const p=V3(c*r*(139*wide+k),HY+HH+n*(HH+k)-0,s*r*(139*wide+k)-4);const m=Math.exp(-((p.x/56)**2+((p.y-336)/46)**2));if(p.z>0)p.z+=15*m*ss(p.z/60);return p}
export const STATES={idle:{},listen:{browUp:.7,smile:.3},think:{lookX:.8,lookUp:.8,browIn:.5,flat:.7},talk:{browUp:.3},notice:{browUp:1,open:.75},done:{joy:1,open:.7},run:{open:.55,browUp:.6},reach:{open:.25,browUp:.8}};
const KEYS=['joy','lookX','lookUp','browUp','browIn','open','round','smile','flat'];
const DUR={bow:2.6,wave:3,point:3,look:3.6},RUN=15;
export class Ilgu{
 constructor(){this.object=new T.Group();this.v=Object.fromEntries(KEYS.map(k=>[k,0]));this.v.blink=0;this.state='idle';this.act=null;this.t=0;this.ta=0;this.tb=2;this.ts=0;this.syl=[0,0];this.onend=null;this.sp={l:0,lv:0,r:0,rv:0};this.build();this.pose(this.target(),1);this.face()}
 async load(){return this}
 build(){const R=new T.Group();R.scale.setScalar(1/540);R.position.y=-.5;this.object.add(R);const N=this.n={};const grp=(k,p,x,y,z)=>{const g=N[k]=new T.Group();g.position.set(x,y,z);p.add(g);return g};
  const hips=grp('hips',R,0,0,0),chest=grp('chest',hips,0,70,0),B=new T.Group();B.position.y=-70;chest.add(B);
  // 아랫몸
  const low=this.low=part(hips,surf((u,v)=>{const a=-u*2*Math.PI;if(v<.04)return ring(LO,a,0).multiply(V3(v/.04,1,v/.04));if(v>.96){const p=ring(LO,a,104);return p.multiply(V3((1-v)/.04,1,(1-v)/.04))}return ring(LO,a,104*(v-.04)/.92)},56,40),C.beige);
  this.low0=[low.geometry.attributes.position.array.slice(),low.geometry.attributes.normal.array.slice()];this.la=0;this.seam=new T.Group();hips.add(this.seam);
  for(const s of[1,-1])line(this.seam,[3,18,36,54].map(y=>ring(LO,s*Math.PI/2,y,.6)));
  // 윗옷
  part(B,surf((u,v)=>{const a=-u*2*Math.PI;if(v<.05)return ring(SH,a,88).multiply(V3(v/.05,1,v/.05));if(v>.96)return ring(SH,a,240).multiply(V3((1-v)/.04,1,(1-v)/.04));return ring(SH,a,88+152*(v-.05)/.91)},56,44),C.orange);
  // 옆구리 남색
  for(const s of[1,-1]){const mid=s>0?0:Math.PI,A=y=>.92*Math.pow(cl((158-y)/68),.62),y0=90,y1=158;
   const g=surf((u,v)=>{const y=lerp(y0,y1,v),a=A(y);return ring(SH,mid+lerp(a,-a,u),y,.9)},40,48,false);part(B,g,C.navy)}
  // 깃
  const col=surf((u,v)=>{const a=-u*2*Math.PI,y=lerp(lerp(212,230,ss((Math.sin(a)+.35)/.6)),233,v);return ring(SH,a,y,lerp(7,-6,v*v))},64,12);part(B,col,C.navy);
  for(const s of[1,-1])part(B,surf((u,v)=>{const x=lerp(1,68,u),b=186+(x<29?.92:1.32)*(Math.sqrt((x-29)**2+16)-4),y=lerp(Math.min(b,232),232,v),[w,d]=tab(SH,y);return V3(s*x,y,(d+5)*Math.pow(Math.max(0,1-Math.pow(x/(w+5),2.35)),1/2.35))},64,10,false),new T.MeshLambertMaterial({color:C.navy,side:T.DoubleSide}));
  // 팔
  for(const[k,s]of[['armR',-1],['armL',1]]){const a=grp(k,B,s*88,196,0);const L=132;
   const arm=surf((u,v)=>{const b=-u*2*Math.PI;let y,q;if(v<.3){const f=v/.3*Math.PI/2;y=-L+38-38*Math.cos(f);q=38*Math.sin(f)}else if(v<.7){const f=(v-.3)/.4;y=lerp(-L+38,-20,f);q=lerp(38,34,f)}else{const f=(v-.7)/.3*Math.PI/2;y=-20+34*Math.sin(f);q=34*Math.cos(f)}return V3(Math.cos(b)*q,y,Math.sin(b)*q*.94)},36,40);const am=part(a,arm,C.beige);
   const sl=surf((u,v)=>{const b=-u*2*Math.PI;let y,q;if(v<.08){y=-46;q=lerp(30,37,v/.08)}else if(v<.2){const f=(v-.08)/.12*Math.PI/2;y=-43-3*Math.cos(f);q=37+3*Math.sin(f)}else if(v<.5){const f=(v-.2)/.3;y=lerp(-43,-14,f);q=lerp(40,38,f)}else{const f=(v-.5)/.5*Math.PI/2;y=-14+38*Math.sin(f);q=38*Math.cos(f)}return V3(Math.cos(b)*q,y,Math.sin(b)*q*.95)},36,32);part(a,sl,C.orange);
   // 발바닥 무늬
   const pd=mat(C.pad),pad=(x,y,rx,ry)=>{const g=ball(rx,ry,4),m=part(a,g,pd,am.userData.id);const z=-Math.sqrt(Math.max(0,1-(x/38)**2))*36*(y<-L+38?Math.sqrt(Math.max(.05,1-((-L+38-y)/38)**2)):1);m.position.set(x,y,z+.9);m.rotation.set((y<-L+38)?Math.asin(cl((-L+38-y)/38))*-.9:0,Math.asin(cl(x/38,-1,1))*.9,0)};
   pad(0,-84,21,15.5);pad(-20,-105,7,7);pad(0,-110,8,8);pad(20,-105,7,7)}
  // 꼬리
  const ti=++ID,tl=grp('tail',hips,30,92,-62);for(const[l,y,q,a,b]of[[62,20,.30,56,14],[52,5,.02,44,13],[38,-7,-.26,32,12]]){const g=ball(a,b,12);g.rotateZ(q);g.translate(l,y,0);g.rotateY(.62);part(tl,g,C.beige,ti)}
  // 머리
  const H=grp('head',B,0,222,0),HB=new T.Group();HB.position.y=-222;H.add(HB);
  const hd=part(HB,surf((u,v)=>headP(-u*2*Math.PI,Math.PI*(1-v)),112,80),C.beige);
  const cv=this.cv=document.createElement('canvas');cv.width=cv.height=1024;const tx=this.tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
  const fg=surf((u,v)=>headP(lerp(Math.PI-.12,.12,u),lerp(2.75,.7,v),.35),88,72,false),fp=fg.attributes.position,uv=[];for(let i=0;i<fp.count;i++)uv.push((faceU(fp.getX(i),fp.getZ(i)+4)+150)/300,(fp.getY(i)-200)/300);fg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const fm=new T.Mesh(fg,shade(new T.MeshLambertMaterial({map:tx,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}),hd.userData.id));HB.add(fm);
  const nose=ball(9.5,6.5,6);const nm=part(HB,nose,INK,hd.userData.id);nm.position.set(0,361,headFront(361)+1);
  // 귀
  for(const[k,s]of[['earR',-1],['earL',1]]){const e=grp(k,HB,s*66,462,-6);const g=surf((u,v)=>{const b=s*u*2*Math.PI;let p,w;if(v<.5){p=.66*v/.5;w=lerp(14,56,ss(p/.66))*Math.min(1,v/.04)}else{const f=(v-.5)*Math.PI;p=.66+.34*Math.sin(f);w=56*Math.cos(f)}const h=13*w/Math.sqrt(w*w+300);return V3(s*168*p,Math.cos(b)*w-6*Math.sin(p*2.6),Math.sin(b)*h)},56,64);g.rotateX(-.85);
   part(e,g,C.beige)}
  // 모자. cq(y): 높이 y에서의 반너비
  const cq=y=>{const e=cl((y-4)/68);return 73*Math.pow(1-Math.pow(e,5),1/2.1)-7*e*(1-e*.4)};
  const K=new T.Group();K.position.set(0,464,-8);HB.add(K);
  const kp=part(K,surf((u,v)=>{const a=-u*2*Math.PI,[c,s]=sq(a,2.2);let y,q;if(v<.05){y=0;q=69*v/.05}else if(v<.12){const f=(v-.05)/.07*Math.PI/2;y=4-4*Math.cos(f);q=69+4*Math.sin(f)}else{const f=(v-.12)/.88*Math.PI/2,e=Math.sin(f);y=4+68*e;q=v>.999?0:cq(y)}return V3(c*q*.98,y-(s>0?8*s*(1-cl(y/60)):0),s*q*(s>0?1.22:1.02))},96,72),C.navy);
  // 챙: 모자 앞 둘레를 따라가며 나왔다가 양 끝에서 모자 안으로 들어감
  const br=surf((u,v)=>{const b=u*2*Math.PI,t=v,a=lerp(.10,.90,t)*Math.PI,[c,s]=sq(a,2.2),o=62*Math.pow(Math.sin(t*Math.PI),.75),k=(Math.cos(b)+1)/2,x0=c*66,z0=s*80,e=o*k,X=x0+c*e*.12,Z=z0+s*e;return V3(X,20-.43*e-.0022*e*e-.0014*X*X+Math.sin(b)*3.4,Z)},40,72);part(K,br,C.navy);
  const ye=mat(C.yellow);for(const[x,y,a,b]of[[0,9,7,9],[0,-9,8,9],[-10,0,10,6.5],[10,0,10,6.5],[0,0,5,5]]){const m=part(K,ball(a,b,1.8),ye,kp.userData.id);const X=x,Y=38+y;const yy=(Y+8)/(1+8/60),q=cq(yy);m.position.set(X,Y,q*1.22*Math.pow(1-Math.pow(Math.abs(X)/q,2.2),1/2.2)+.3);m.rotation.set(-Math.atan((cq(yy-3)-cq(yy+3))/6*1.1),Math.asin(X/69)*1.1,0)}
  // 모자 뒤 구멍
  const hp=(x,y)=>{const q=cq(y);return V3(x,y,-q*1.02*Math.pow(1-Math.pow(Math.abs(x)/(q*.98),2.2),1/2.2)-.8)};
  const hg=surf((u,v)=>{const x=lerp(-20,20,u),h=17*Math.sqrt(Math.max(0,1-(x/20)**2));return hp(x,8+h*v)},24,8,false);part(K,hg,new T.MeshLambertMaterial({color:C.beige,side:T.DoubleSide}));
  this.R=R}
 // 얼굴 그림: 기본모양의 눈, 눈썹, 볼, 입을 그대로 그리고 표정 값으로 바꿈
 face(){const v=this.v,key=[...KEYS,'blink'].map(k=>v[k].toFixed(2)).join();if(key===this.fk)return;this.fk=key;const x=this.cv.getContext('2d'),k=1024/300;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,1024,1024);x.setTransform(k,0,0,k,512,0);x.lineCap=x.lineJoin='round';
  // 화면 좌표: 가로 가운데 0, 세로 0이 높이 500
  const Y=h=>500-h,ell=(a,b,c,d,r=0)=>{x.beginPath();x.ellipse(a,b,c,d,r,0,7);x.fill()};
  x.fillStyle='#f4c08e';for(const s of[-1,1])ell(s*94,Y(336)-v.joy*4,37,35);
  x.strokeStyle='#d9b48b';x.lineWidth=7;for(const s of[-1,1]){const b=Y(404)-v.browUp*9+v.browIn*5;x.beginPath();x.moveTo(s*46,b+1-v.browUp*1+v.browIn*5);x.quadraticCurveTo(s*55,b-4,s*63,b+3);x.stroke()}
  x.fillStyle=x.strokeStyle='#0b0b0b';for(const s of[-1,1]){const ex=s*49+v.lookX*5,ey=Y(374)-v.lookUp*5;if(v.joy>.5){x.lineWidth=5.6;x.beginPath();x.moveTo(ex-11,ey+4);x.quadraticCurveTo(ex,ey-14*v.joy,ex+11,ey+4);x.stroke()}else{const h=12*(1-v.blink)*(1-v.joy)*(1+.08*v.browUp);if(h<2.4){x.lineWidth=5;x.beginPath();x.moveTo(ex-9,ey+1);x.quadraticCurveTo(ex,ey+5,ex+9,ey+1);x.stroke()}else{ell(ex,ey,7.2,h);if(h>8){x.fillStyle='#fff';ell(ex+1.8,ey-h*.45,2,2.6);x.fillStyle='#0b0b0b'}}}}
  const my=Y(347),w=30*(1-.3*v.round)*(1-.25*v.flat),up=(4+3*v.smile)*(1-v.flat),o=Math.max(v.open,v.round*.45);
  if(o>.04){const a=(24+2*v.open)*(1-.42*v.round),d=62*o;x.beginPath();x.moveTo(-a,my+3);x.quadraticCurveTo(-a*.5,my+7,0,my+1);x.quadraticCurveTo(a*.5,my+7,a,my+3);x.bezierCurveTo(a*1.12,my+3+d*.75,a*.62,my+3+d,0,my+3+d);x.bezierCurveTo(-a*.62,my+3+d,-a*1.12,my+3+d*.75,-a,my+3);x.closePath();x.fillStyle='#ffa9ac';x.fill();x.lineWidth=5.2;x.stroke()}
  x.lineWidth=5.2;x.beginPath();x.moveTo(-w,my-up);x.quadraticCurveTo(-w*.62,my+6,0,my);x.quadraticCurveTo(w*.62,my+6,w,my-up);x.stroke();
  this.tx.needsUpdate=true}
 // t초의 자세. 팔은 [가리키는 쪽 x,y,z, 발바닥이 앞을 보는 정도 0~1], 나머지는 [x,y,z] 회전(라디안)
 target(){const t=this.act?this.ta:this.t,b=Math.sin(this.t*2.1),S=(p,q=0)=>Math.sin(t*Math.PI*2/p+q);
  const P={y:0,sq:.006*b,chest:[0,0,0],head:[.01*b,0,.02*Math.sin(this.t*.9)],armR:[-.30,-1,.10+.02*b,0],armL:[.30,-1,.10+.02*b,0],earR:.62+.03*b,earL:.62+.03*b,tail:.14*Math.sin(this.t*4)};
  const k=this.act||this.state;
  if(k==='listen'){P.head=[.05+.07*Math.max(0,S(2.6)),0,.17];P.chest=[.03,0,.02];P.earL=.2+.05*S(2.6);P.earR=.45}
  if(k==='think'){P.head=[-.08,.22+.04*S(5),-.10];P.armR=[.24,.85,.62,1,Math.PI];P.tail=.1*Math.sin(this.t*2);P.earR=.7;P.earL=.62}
  if(k==='talk'){P.head=[.03+.045*S(1.3),.07*S(3.1),.05*S(2.3)];P.armR=[-.8,-.05+.25*S(1.7),.55,1];P.armL=[.8,-.05+.25*S(1.7,2),.55,1];P.y=3*Math.abs(S(1.3))}
  if(k==='notice'){const j=Math.max(0,S(1.1));P.y=9*j;P.armL=[.36,1.3,.42,1];P.head=[-.05,-.04,-.07];P.earL=.05-.2*j;P.earR=.12-.2*j;P.tail=.3*Math.sin(this.t*11)}
  if(k==='done'){const j=Math.max(0,S(.9));P.y=10*j;P.head=[-.03+.05*S(.9),0,.06*S(1.8)];P.armR=[-.8,.8+.15*j,.45,1];P.armL=[.8,.8+.15*j,.45,1];P.earL=P.earR=.12-.25*j;P.tail=.32*Math.sin(this.t*12)}
  // 달리기: 몸을 앞으로 숙이고 팔을 번갈아 흔든다. 다리는 legs()가 움직인다
  if(k==='run'){const q=Math.sin(t*RUN);P.y=17*Math.abs(Math.cos(t*RUN));P.chest=[.24,.12*q,0];P.head=[-.12,-.1*q,.05*q];P.armR=[-.42,-.75,1.1*q,0];P.armL=[.42,-.75,-1.1*q,0];P.earL=P.earR=.1-.3*Math.cos(t*RUN*2);P.tail=.35*q}
  if(k==='reach'){P.chest=[.14,0,0];P.head=[-.06,0,.05];P.armR=[-.05,.02,1,0];P.armL=[.3,-.9,.3,0];P.earL=P.earR=.3;P.tail=.3*Math.sin(this.t*12)}
  if(this.act){const D=DUR[k],e=ss(t/.35)*ss((D-t)/.45);const M=(a,c)=>a.map((v,i)=>lerp(v,c[i],e));
   if(k==='bow'){const f=ss((t-.15)/.55)*ss((D-.35-t)/.6);P.chest=[.42*f,0,0];P.head=[.22*f,0,0];P.armR=[-.18,-1,.12+.25*f,0];P.armL=[.18,-1,.12+.25*f,0];P.earL=P.earR=.62-.45*f}
   if(k==='wave'){P.armR=M(P.armR,[-.55+.28*Math.sin(t*9),1.1,.4,1]);P.head=M(P.head,[-.02,0,.10]);P.earL=lerp(P.earL,.1+.1*Math.sin(t*9),e);P.earR=lerp(P.earR,.0,e);P.tail=.3*Math.sin(this.t*11)}
   if(k==='point'){P.armL=M(P.armL,[1,.12,.35,.5]);P.head=M(P.head,[0,.38,-.04]);P.chest=M(P.chest,[0,.12,0])}
   if(k==='look'){const l=Math.sin(ss(t/D)*Math.PI*2);P.head=[.02,-.62*l,-.05*l];P.chest=[0,-.10*l,0]}}
  return P}
 pose(P,a){const n=this.n,q=this.q??={};const f=(k,v)=>q[k]=q[k]===undefined?v:lerp(q[k],v,a),r=(k,A)=>A.map((v,i)=>f(k+i,v));
  n.hips.position.y=f('y',P.y);const s=f('sq',P.sq);n.chest.scale.set(1-s*.6,1+s,1-s*.6);n.chest.rotation.set(...r('c',P.chest));n.head.rotation.set(...r('h',P.head));
  for(const k of['armR','armL']){const g=k==='armL'?1:-1,d=r(k,[...P[k],0].slice(0,5)),D=V3(d[0],d[1],d[2]).normalize(),Q=n[k].quaternion.setFromUnitVectors(V3(0,-1,0),D),W=V3(0,0,1).applyQuaternion(Q.clone().invert()),h=Math.max(0,D.y+.15);
   Q.multiply(new T.Quaternion().setFromAxisAngle(V3(0,1,0),d[3]*Math.atan2(-W.x,-W.z)+d[4]));n[k].position.set(g*(88+10*h),196+6*h,46*h)}
  this.eT=[f('eR',P.earR),f('eL',P.earL)];n.tail.rotation.y=f('t',P.tail);this.ears(0)}
 // 아랫몸을 가운데에서 둘로 나누어 번갈아 내딛는다. 멈추면 처음 모양으로 돌아온다
 legs(dt){const on=this.state==='run'&&!this.act?1:0,A=this.la=on||this.la>.02?lerp(this.la,on,1-Math.exp(-dt*14)):0;if(!A&&!this.lm)return;this.lm=A>0;this.seam.visible=!A;const g=this.low.geometry,p=g.attributes.position,n=g.attributes.normal,[a,b]=this.low0;if(!A){p.array.set(a);n.array.set(b);p.needsUpdate=n.needsUpdate=true;return}
  const q=Math.sin(this.t*RUN),c=Math.cos(this.t*RUN);for(let i=0;i<a.length;i+=3){const s=cl(a[i]/10,-1,1),w=cl(1-a[i+1]/96);p.array[i]=a[i];p.array[i+1]=a[i+1]+A*w*Math.max(0,s*c)*34;p.array[i+2]=a[i+2]+A*w*s*q*64}p.needsUpdate=true;g.computeVertexNormals()}
 ears(dt){const e=this.sp,h=this.n.head.rotation.x*1.1+this.n.chest.rotation.x*.5-this.n.hips.position.y*.018;
  if(dt)for(const k of['l','r']){const g=this.eT[k==='l'?1:0]+h;e[k+'v']+=((g-e[k])*130-e[k+'v']*11)*dt;e[k]+=e[k+'v']*dt}else if(!this.run){e.r=this.eT[0]+h;e.l=this.eT[1]+h}
  this.n.earR.rotation.set(0,-.12,e.r);this.n.earL.rotation.set(0,.12,-e.l)}
 setState(k){this.state=k;this.act=null;this.t=0}
 play(k){if(this.act===k)return;this.act=k;this.ta=0}
 goal(k){if(this.act)return({bow:{smile:.6},wave:{open:.85,browUp:.6},point:{open:.35+.2*Math.sin(this.ta*9),browUp:.5},look:{browUp:.4,lookX:-Math.sin(ss(this.ta/DUR.look)*Math.PI*2)}})[this.act][k]||0;if(this.state==='talk'&&k==='open')return this.syl[0];if(this.state==='talk'&&k==='round')return this.syl[1];return STATES[this.state][k]||0}
 update(dt){this.run=true;this.t+=dt;if(this.act&&(this.ta+=dt)>=DUR[this.act]){this.act=null;this.t=0;this.onend&&this.onend()}
  this.pose(this.target(),1-Math.exp(-dt*(this.state==='run'?24:10)));this.legs(dt);this.ears(Math.min(dt,.034));
  if((this.ts-=dt)<0){const r=Math.random();this.syl=r<.17?[0,0]:r<.4?[.25,.8]:[.3+Math.random()*.5,0];this.ts=.1+Math.random()*.09+(r<.05?.35:0)}
  for(const k of KEYS){const s=k==='open'||k==='round'?22:12;this.v[k]=lerp(this.v[k],this.goal(k),1-Math.exp(-dt*s))}
  this.tb-=dt;let b=0;if(this.tb<.16)b=this.tb>.1?(.16-this.tb)/.06:this.tb>.07?1:Math.max(0,this.tb/.07);if(this.tb<=0)this.tb=2+Math.random()*3;this.v.blink=b;this.face()}
 // 움직임을 끈 상태: 자세와 표정만 바로 바꿈
 still(k=this.state,t=.8,o={}){this.run=false;if(DUR[k]){this.act=k;this.ta=t}else{this.state=k;this.act=null}this.t=t;this.pose(this.target(),1);for(const q of KEYS)this.v[q]=o[q]??(k==='talk'&&q==='open'?.5:this.goal(q));this.v.blink=o.blink||0;this.face();if(DUR[k])this.act=null}
}
// 볼과 눈이 옆에서 늘어나 보이지 않게 얼굴 그림을 머리 둘레를 따라 감음
function faceU(x,z){return lerp(x,Math.atan2(x,z)*128,.6)}
// 그늘까지 그리기. (1) 부분 번호와 깊이를 작게 그림 (2) 앞 부분에 가까운 곳의 그늘을 계산 (3) 그 그늘을 재질이 읽으며 본 화면을 그림
const shS=new T.Scene(),shC=new T.OrthographicCamera(-1,1,1,-1,0,1),shM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},z:{value:null},r:{value:new T.Vector2()},e:{value:0},nf:{value:new T.Vector2()}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D t,z;uniform vec2 r,nf;uniform float e;varying vec2 u;
float D(vec2 p){float d=texture2D(z,p).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
void main(){vec4 c=texture2D(t,u);if(c.a<.5){gl_FragColor=vec4(0.);return;}float d0=D(u),n=0.,q=0.,h=6.2832*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
for(int i=0;i<18;i++){float f=(float(i)+.5)/18.,a=h+float(i)*2.39996,w=1.1-f;vec2 p=u+vec2(cos(a),sin(a))*r*f;vec4 b=texture2D(t,p);q+=w;if(b.a>.5&&abs(b.r-c.r)>.002)n+=w*smoothstep(0.,e,d0-D(p));}
gl_FragColor=vec4(min(1.,n/q*1.7),c.r,0.,1.);}`});
shS.add(new T.Mesh(new T.PlaneGeometry(2,2),shM));let rt=null,ra=null;const sz=new T.Vector2();
export function render(r,scene,cam,obj){r.getDrawingBufferSize(sz);const k=r.getPixelRatio()>1.4?.5:1,W=Math.ceil(sz.x*k),H=Math.ceil(sz.y*k);
 if(!rt){rt=new T.WebGLRenderTarget(W,H,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(W,H)});ra=new T.WebGLRenderTarget(W,H,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});AO.ao.value=ra.texture}else if(rt.width!==W||rt.height!==H){rt.setSize(W,H);ra.setSize(W,H)}
 AO.aoS.value.set(W/sz.x,H/sz.y);const back=[],bg=scene.background;scene.background=null;scene.traverse(m=>{if(!m.isMesh)return;const i=m.userData.id;back.push([m,m.material,m.visible]);if(i===undefined)m.visible=false;else m.material=idMat(i)});
 r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(scene,cam);for(const[m,a,v]of back){m.material=a;m.visible=v}scene.background=bg;
 const w=19/540*obj.scale.x*H/(2*Math.tan(cam.fov*Math.PI/360)*cam.position.distanceTo(obj.getWorldPosition(V3()))),U=shM.uniforms;U.t.value=rt.texture;U.z.value=rt.depthTexture;U.r.value.set(w/W,w/H);U.e.value=9/540*obj.scale.x;U.nf.value.set(cam.near,cam.far);
 r.setRenderTarget(ra);r.render(shS,shC);r.setRenderTarget(null);r.render(scene,cam)}
function headFront(y){let z=0;for(let f=.4;f<2.8;f+=.01){const p=headP(Math.PI/2,f);if(Math.abs(p.y-y)<1.6)z=Math.max(z,p.z)}return z}
