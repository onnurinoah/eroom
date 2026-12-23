// 보물찾기(2층 예배당)와 3층 카페. 보내 주신 사진을 보고 만든 공간.
import * as T from 'three';
import {Builder,cbox,ccyl,tube,merge,V} from './builder.js';
const PI=Math.PI;
let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
const WARM=0xffe1c6,WARM2=0xffd8b2,WHITE=0xfff6ea,BLUE=0x4a78ff,VIO=0x7a62ff;

// 접이식 의자: 둥근 등받이, 도톰한 방석, 구부린 철관 다리 (앞은 -z)
// 쿠션: 둥근 네모 윤곽을 따라 가운데가 도톰한 방석. 위(+y)가 앉는 면.
function cushion(w,d,th,dome,bend=0,n=24,pw=4.2){const R=[[0,1],[.72,.86],[.945,.36],[1,0],[.965,-.7],[.86,-1],[.45,-1],[0,-1]],p=[],ix=[];
 R.forEach(([r,h])=>{for(let i=0;i<n;i++){const f=i/n*Math.PI*2,a=f+.17*Math.sin(4*f),c=Math.cos(a),q=Math.sin(a),k=r/Math.pow(Math.abs(c)**pw+Math.abs(q)**pw,1/pw),X=c*k*w/2,Z=q*k*d/2;p.push(X,(h>0?h*dome:h*(th-dome))+bend*(X/(w/2))**2,Z)}});
 for(let r=0;r<R.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n,c=a+n,e=b+n;if(r)ix.push(a,b,c);if(r<R.length-2)ix.push(b,e,c)}const l=(R.length-1)*n;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(p.filter((_,i)=>i%3!==1).map(v=>v*2),2));g.setIndex(ix);g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<n;i++){N.setXYZ(i,0,1,0);N.setXYZ(l+i,0,-1,0)}return g}
// 접이식 의자: 등받이까지 한 줄로 휘어 올라간 관, 뒷다리, 책 받침, 도톰한 방석과 등받이
export function foldChair(){
 const back=cushion(.478,.262,.034,.017,.045,24,4.6),seat=cushion(.455,.425,.058,.026,0,24,5);
 const pad=merge([[back,0,.738,.222,-Math.PI/2-.16+Math.PI],[seat,0,.458,-.012,.03]]);
 const side=[[.245,.012,-.30],[.245,.235,-.135],[.245,.46,.055],[.243,.62,.195],[.236,.775,.253],[.215,.858,.272],[.165,.884,.277]];
 const t=[[tube([...side.map(([x,y,z])=>[-x,y,z]),...side.slice().reverse()],.0125,6,2)],
  [tube([[-.217,.012,.30],[-.217,.24,.07],[-.215,.415,-.125],[-.19,.432,-.15],[.19,.432,-.15],[.215,.415,-.125],[.217,.24,.07],[.217,.012,.30]],.0115,6,2)]];
 for(const s of[-1,1]){t.push([ccyl(.0175,.016,.034,8),s*.245,.017,-.297,.62]);t.push([ccyl(.0175,.016,.034,8),s*.217,.017,.296,-.72]);t.push([ccyl(.017,.017,.012,8),s*.233,.315,-.003,0,0,Math.PI/2]);t.push([cbox(.007,.05,.034,.003),s*.232,.452,.05,.5]);t.push([ccyl(.008,.008,.02,6),s*.226,.70,.228,0,0,Math.PI/2])}
 t.push([tube([[-.245,.10,-.235],[.245,.10,-.235]],.009,4,1)]);t.push([tube([[-.217,.10,.212],[.217,.10,.212]],.009,4,1)]);
 for(let i=-2;i<=2;i++)t.push([tube([[i*.075,.19,-.165],[i*.075,.186,.12]],.004,3,1)]);t.push([tube([[-.245,.19,-.165],[.245,.19,-.165]],.0065,4,1)]);t.push([tube([[-.217,.186,.12],[.217,.186,.12]],.0065,4,1)]);
 return{pad,frame:merge(t)}}
const FOLD_OCC=[['fabric',.5,.27,.03,0,.735,.235,-.16],['fabric',.46,.05,.42,0,.455,-.01],['frame',.02,.72,.02,-.245,.42,0,.62],['frame',.02,.72,.02,.245,.42,0,.62],['frame',.02,.55,.02,-.215,.22,.07,-.78],['frame',.02,.55,.02,.215,.22,.07,-.78]];
// 카페의 금속 의자와 노란 스툴
export function tolix(){const t=[];const leg=(x,z,h)=>{const g=ccyl(.014,.026,h,8);return[g,x*1.13,h/2,z*1.13,z*.16/.19*-1*.0+(-z*.42),0,x*.42]};
 for(const a of[-1,1])for(const b of[-1,1])t.push(leg(a*.18,b*.18,.45));
 const seat=merge([[cbox(.42,.03,.42,.014),0,.455,0]]);
 for(const a of[-1,1])t.push([tube([[a*.185,.45,.17],[a*.19,.62,.225],[a*.17,.78,.25],[a*.09,.845,.256]],.0125,6,4)]);t.push([tube([[-.09,.845,.256],[0,.852,.257],[.09,.845,.256]],.0125,6,2)]);t.push([cbox(.13,.37,.008,.003),0,.65,.232,-.13]);t.push([cbox(.4,.035,.4,.012),0,.43,0]);for(const b of[-1,1]){t.push([cbox(.4,.02,.012,.004),0,.24,b*.205]);t.push([cbox(.012,.02,.4,.004),b*.205,.24,0])}
 return{seat,frame:merge(t)}}
export function stool(){const t=[[cbox(.34,.035,.34,.014),0,.455,0],[cbox(.31,.06,.31,.01),0,.42,0]];for(const a of[-1,1])for(const b of[-1,1])t.push([ccyl(.017,.03,.45,8),a*.185,.225,b*.185,-b*.2,0,a*.2]);for(const b of[-1,1]){t.push([cbox(.36,.03,.012,.004),0,.2,b*.19]);t.push([cbox(.012,.03,.36,.004),b*.19,.2,0])}return merge(t)}
const TOL_OCC=[['bronze',.42,.05,.42,0,.445,0],['bronze',.36,.4,.02,0,.66,.23,-.13],['bronze',.03,.45,.03,-.2,.225,-.2],['bronze',.03,.45,.03,.2,.225,-.2],['bronze',.03,.45,.03,-.2,.225,.2],['bronze',.03,.45,.03,.2,.225,.2]];

function micStand(b,x,y,z,h=1.35,boom=0){b.cyl('blk',.13,.13,.02,x,y+.012,z,18);b.cyl('blk',.011,.011,h,x,y+h/2,z,8);if(boom){b.tube('blk',[[x-.1,y+h-.04,z],[x+boom,y+h+.2,z]],.008,6,1);b.prop('blkm',new T.SphereGeometry(.028,12,8),x+boom+.02,y+h+.21,z);b.cyl('blk',.014,.02,.15,x+boom-.04,y+h+.18,z,10,0,0,-1.1)}else{b.cyl('blk',.013,.02,.16,x,y+h+.05,z+.03,10,.5);b.prop('alu',new T.SphereGeometry(.028,12,8),x,y+h+.13,z+.075)}}
export function guitar(b,x,y,z,ry,mat='guitar',lean=-.16,stand=true){const g=[[new T.SphereGeometry(.175,20,12),0,.30,0,0,0,0,[1,1.02,.26]],[new T.SphereGeometry(.135,20,12),0,.52,0,0,0,0,[1,.95,.32]]];const m=b.mtx(x,y,z,lean,ry,0);const P=(mt,geo,...a)=>b.push(b.pr,mt,geo,m.clone().multiply(b.mtx(...a)));g.forEach(([q,a1,a2,a3,r1,r2,r3,s])=>P(mat,q,a1,a2,a3,r1,r2,r3,s));P('blk',ccyl(.045,.045,.004,16),0,.46,.047,PI/2);P('gneck',cbox(.045,.52,.02,.006),0,.86,.03);P('gneck',cbox(.065,.13,.018,.006),0,1.16,.025);P('gneck',cbox(.1,.02,.02,.004),0,.27,.05);for(const s of[-1,1])for(let k=0;k<3;k++)P('steel',ccyl(.007,.007,.03,6),s*.042,1.12+k*.035,.025,0,0,PI/2);
 if(stand)b.tube('blk',[[x-.14,y,z+.1],[x,y+.3,z-.06],[x+.14,y,z+.1]],.01,6,3)}
function wedge(b,x,y,z,ry){const s=new T.Shape();s.moveTo(-.2,0);s.lineTo(.2,0);s.lineTo(.2,.1);s.lineTo(-.02,.34);s.lineTo(-.2,.3);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.56,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,steps:1});g.translate(0,0,-.28);g.deleteAttribute('uv');b.prop('blkm',g,x,y+.008,z,0,ry-PI/2);}
function trackSpot(b,x,y,z,t,mat='metalw',lens='lens',s=1){const d=V(...t).sub(V(x,y,z)).normalize();const pitch=Math.acos(Math.max(-1,Math.min(1,-d.y))),yaw=Math.atan2(d.x,d.z);const m=b.mtx(x,y,z,0,yaw,0).multiply(b.mtx(0,0,0,-pitch,0,0));const P=(mt,g,...a)=>b.push(b.pr,mt,g,m.clone().multiply(b.mtx(...a)));P(mat,ccyl(.062*s,.062*s,.2*s,18),0,-.02,0);P(mat,ccyl(.066*s,.066*s,.03*s,18),0,-.105*s,0);b.push(b.glow,lens,new T.CircleGeometry(.05*s,18),m.clone().multiply(b.mtx(0,-.122*s,0,PI/2)));b.cyl(mat,.012,.012,.16,x,y+.16,z,8);b.box(mat,.05,.04,.16,x,y+.24,z,.006);const L=.15*s;return[x+d.x*L,y+d.y*L,z+d.z*L]}
function ac(b,x,y,z,ceil){b.box('metalw',.92,.24,.92,x,y+.14,z,.02);b.box('metalw',1.04,.05,1.04,x,y,z,.018);b.pic('grille',1,1,x,y-.027,z,PI/2,0);for(const a of[-1,1])for(const c of[-1,1])b.cyl('steel',.006,.006,ceil-y-.2,x+a*.42,(ceil+y+.2)/2,z+c*.42,6)}
function tv(b,x,y,z,ry,w=1.24,tilt=.06,glow='screen'){const h=w*.5625,m=b.mtx(x,y,z,tilt,ry,0);const P=(st,mt,g,...a)=>b.push(st,mt,g,m.clone().multiply(b.mtx(...a)));P(b.pr,'blk',cbox(w+.05,h+.05,.05,.01),0,0,0);P(b.glow,glow,new T.PlaneGeometry(w,h),0,0,.0275);P(b.pr,'blkm',cbox(.3,.3,.12,.01),0,0,-.08)}
function speaker(b,x,y,z,ry,w=.42,h=.3,d=.3,tilt=.12){const m=b.mtx(x,y,z,tilt,ry,0);b.push(b.pr,'blkm',cbox(w,h,d,.03),m);b.push(b.pr,'blk',cbox(w-.05,h-.05,.02,.01),m.clone().multiply(b.mtx(0,0,d/2)))}
function people(){}

export function buildAntioch(){sd=11;const b=new Builder('an');const W=34,D=24,H=3.8,SEATS=[];const SZ=-8.8;
 const q=(m,o,u,v,opt)=>b.quad(m,V(...o),V(...u),V(...v),opt);
 // 바닥
 q('carpet',[-17,0,12],[34,0,0],[0,0,-24],{dens:27});
 // 벽: 아래는 나무 띠, 위는 크림색
 const wallX=(x,z0,z1,dir)=>{const o=dir>0?z1:z0,l=dir>0?z0-z1:z1-z0;q('oak',[x,.1,o],[0,0,l],[0,.95,0]);q('paint',[x,1.05,o],[0,0,l],[0,H-1.05,0]);q('skirt',[x+dir*.012,0,o],[0,0,l],[0,.1,0],{dens:8});b.box('oak',.035,.05,Math.abs(l),x+dir*.012,1.06,(z0+z1)/2,.008)};
 wallX(-17,-9.5,12,1);wallX(17,-9.5,12,-1);
 // 뒷벽과 미디어 부스 창
 const Bx0=4.2,Bx1=9.8,By0=1.05,By1=2.6;const bw=(m,x0,x1,y0,y1,o)=>q(m,[x1,y0,12],[x0-x1,0,0],[0,y1-y0,0],o);
 bw('oak',-17,17,.1,1.05);bw('paint',-17,Bx0,1.05,H);bw('paint',Bx1,17,1.05,H);bw('paint',Bx0,Bx1,By1,H);q('skirt',[17,0,11.988],[-34,0,0],[0,.1,0],{dens:8});b.box('oak',21.2,.05,.035,-6.4,1.06,11.988,.008);b.box('oak',7.2,.05,.035,13.4,1.06,11.988,.008);
 // 부스 안
 const bz=14.9;q('grey',[3.6,0,bz],[6.8,0,0],[0,0,12.12-bz],{dens:10});q('white',[10.4,.0,bz],[-6.8,0,0],[0,2.9,0]);q('white',[3.6,0,bz],[0,0,12.12-bz],[0,2.9,0]);q('white',[10.4,0,12.12],[0,0,bz-12.12],[0,2.9,0]);q('white',[3.6,2.9,12.12],[6.8,0,0],[0,0,bz-12.12],{dens:10});
 b.lbox('white',7,.53,12.06,5.6,1.02,.12,'s',{dens:10});b.lbox('white',3.9,1.45,12.06,.6,2.9,.12,'s',{dens:10});b.lbox('white',10.1,1.45,12.06,.6,2.9,.12,'s',{dens:10});b.lbox('white',7,2.75,12.06,5.6,.3,.12,'s',{dens:10});
 b.box('timber',5.8,.1,.26,7,1.03,12.02,.012);b.box('timber',5.8,.1,.22,7,2.64,12.03,.012);for(const x of[4.15,9.85])b.box('timber',.1,1.7,.22,x,1.84,12.03,.012);
 b.box('tabletop',5,.05,.75,7,.98,12.62,.01);b.pic('mixer',1.6,.6,6.1,1.075,12.6,-PI/2+.12,PI);b.box('blk',1.66,.09,.66,6.1,1.03,12.6,.02);for(const x of[7.75,8.5]){b.box('blk',.62,.38,.03,x,1.36,12.5,.008,0,.08);b.push(b.glow,'daw',new T.PlaneGeometry(.58,.34),b.mtx(x,1.36,12.52,0,.08));b.box('blk',.05,.18,.04,x,1.12,12.5,.006);b.box('blk',.22,.015,.16,x,1.01,12.5,.004)}
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)b.box('foam',.98,.72,.05,4.2+i*1.12,1.42+j*.78,14.86,.02);
 for(const x of[5.4,8.6]){b.shine('lens',new T.CircleGeometry(.07,16),x,2.885,13.4,PI/2);b.cyl('metalw',.09,.09,.02,x,2.892,13.4,18);b.spot([x,2.86,13.4],[x,0,13.3],0xfff0dc,7,35,75)}
 // 무대 뒤 움푹한 벽
 q('white',[-10.2,0,-12],[20.4,0,0],[0,H,0]);q('white',[-10.2,0,-9.5],[0,0,-2.5],[0,H,0]);q('white',[10.2,0,-12],[0,0,2.5],[0,H,0]);
 // 무대 양옆 나무 벽
 for(const s of[-1,1]){const x0=s<0?-17:10.2;q('oak',[x0,.1,-9.5],[6.8,0,0],[0,H-.1,0],{dens:16});q('skirt',[x0,0,-9.488],[6.8,0,0],[0,.1,0],{dens:8});tv(b,s*12.95,2.05,-9.42,0,3.0,0)}
 b.solid(-17,-10.2,-12,-9.4);b.solid(10.2,17,-12,-9.4);
 // 천장: 보와 보 사이 타공 판, 거친 도장
 q('perf',[-17,H,-12],[34,0,0],[0,0,24],{dens:12});
 const beamY=H-.27,bh=.54;for(const z of[-5.2,-.2,4.8,9.6])b.lbox('stucco',0,beamY,z,34,bh,.62,'nsb',{dens:13});
 for(const x of[-5.25,5.25,-11.8,11.8]){const zz=[-12,-5.51,-4.89,-.51,.11,4.49,5.11,9.29,9.91,12];for(let i=0;i<10;i+=2)b.lbox('stucco',x,beamY+.015,(zz[i]+zz[i+1])/2,.78,bh-.03,zz[i+1]-zz[i],'ewb',{dens:13})}
 // 간접등: 벽 위쪽 턱 뒤에서 벽을 쓸어 내리는 빛
 for(const s of[-1,1]){b.lbox('paint',s*16.8,H-.38,1.25,.07,.2,21.4,s<0?'ebt':'wbt',{dens:9});b.lbox('skirt',s*16.9,H-.47,1.25,.2,.02,21.4,'t',{dens:9});b.shine('cove',new T.PlaneGeometry(21.2,.05),s*16.86,H-.4,1.25,0,s*PI/2)}
 b.lbox('paint',0,H-.38,11.8,33.4,.2,.07,'nbt',{dens:9});b.lbox('skirt',0,H-.47,11.9,33.4,.02,.2,'t',{dens:9});b.shine('cove',new T.PlaneGeometry(33.2,.05),0,H-.4,11.86);
 // 기둥
 const pil=(x,z,w,dens=20)=>{b.lbox('white',x,H/2,z,w,H,w,'nsew',{dens});b.lbox('skirt',x,.06,z,w+.02,.12,w+.02,'nsew',{dens:10});b.box('metalw',.075,.12,.012,x-.1,.42,z+w/2+.004,.004)};
 for(const s of[-1,1])for(const z of[-2,5.6]){pil(s*5.25,z,1.1);b.solid(s*5.25-.55,s*5.25+.55,z-.55,z+.55,{tall:1});
  tv(b,s*5.25,2.42,z+.68,0,1.3,.12);speaker(b,s*5.25,3.02,z+.72,0,.5,.3,.3,.3);if(z<0){tv(b,s*5.25,2.42,z-.68,PI,1.2,.12)}}
 for(const s of[-1,1]){pil(s*8.6,-9.3,1);b.solid(s*8.6-.5,s*8.6+.5,-9.8,-8.8,{tall:1})}
 // 무대: 앞모서리가 깎인 두 단
 const F=SZ+2.5;const oct=o=>{const hw=7.6+o,f=F+o,c=1.5+o*.4;return[[-hw,-12],[-hw,f-c],[-hw+c,f],[hw-c,f],[hw,f-c],[hw,-12]]};
 [[1,.2],[.5,.4],[0,.6]].forEach(([o,y],k)=>{const p=oct(o);b.poly('lam',p,y,k==2?24:18);for(let i=0;i<5;i++){const[a,c]=[p[i],p[i+1]];b.quad(k%1?'lam':'lamD',V(a[0],y-.2,a[1]),V(c[0]-a[0],0,c[1]-a[1]),V(0,.2,0),{dens:16});const L=Math.hypot(c[0]-a[0],c[1]-a[1]);b.box('lamD',L,.018,.03,(a[0]+c[0])/2,y-.002,(a[1]+c[1])/2,.006,0,-Math.atan2(c[1]-a[1],c[0]-a[0]))}});
 b.solid(-8.6,8.6,-12,F+1,{stage:true});b.stage={x0:-8.1,x1:8.1,z0:-12,z1:F+.7,y:.6,oct:oct(0)};
 // 현수막
 b.quad('pic:banner',V(-7.4,.78,-11.86),V(14.8,0,0),V(0,2.775,0),{dens:16,fit:true});b.tube('steel',[[-7.45,3.56,-11.86],[7.45,3.56,-11.86]],.018,8,24);
 // 조명 트러스: 관객 쪽에서는 등과 빨간 숫자, 무대 쪽에서는 빛이 보인다
 const tz=-7.0,ty=3.02;for(const[y,z]of[[ty+.26,tz],[ty+.26,tz-.22],[ty+.44,tz-.11]])b.tube('blk',[[-9.4,y,z],[9.4,y,z]],.022,8,30);for(let i=0;i<=30;i++){const x=-9.3+i*.62;b.tube('blk',[[x,ty+.26,tz],[x+.31,ty+.44,tz-.11],[x+.62>9.4?9.4:x+.62,ty+.26,tz]],.009,5,1);}
 for(const x of[-8.8,-4.4,0,4.4,8.8])b.cyl('steel',.01,.01,H-ty-.44,x,(H+ty+.44)/2,tz-.11,6);
 for(let i=0;i<22;i++){const x=-8.9+i*.848,tilt=.62+((i*7)%5)*.04,yw=((i*13)%7-3)*.03;const m=b.mtx(x,ty,tz-.02,0,yw,0),h=m.clone().multiply(b.mtx(0,0,0,-tilt,0,0));const P=(st,mt,g,mm)=>b.push(st,mt,g,mm);const round=i%3!==2;
  if(round){P(b.pr,'blk',ccyl(.13,.105,.2,20),h.clone().multiply(b.mtx(0,0,0,-PI/2+0)));P(b.pr,'blkm',ccyl(.135,.135,.05,20),h.clone().multiply(b.mtx(0,0,-.1,-PI/2)));P(b.pr,'blkm',ccyl(.06,.09,.06,16),h.clone().multiply(b.mtx(0,0,.12,PI/2)))}else{P(b.pr,'blk',cbox(.2,.24,.24,.03),h);for(let k=0;k<4;k++)P(b.pr,'blkm',cbox(.21,.012,.2,.003),h.clone().multiply(b.mtx(0,-.09+k*.055,.02)))}
  P(b.glow,i%3===1?'lensB':'lensW',new T.CircleGeometry(.095,18),h.clone().multiply(b.mtx(0,0,-.128,0,PI,0)));if(round)P(b.glow,'led',new T.PlaneGeometry(.075,.02),h.clone().multiply(b.mtx(0,.03,.152)));
  P(b.pr,'blk',tube([[-.15,0,0],[-.15,.12,0],[0,.2,0],[.15,.12,0],[.15,0,0]],.008,5,3),m);b.box('blk',.05,.08,.05,x,ty+.25,tz,.008)}
 // 흰 가로대와 따뜻한 바 조명
 b.box('metalw',18.6,.1,.08,0,2.96,-8.0,.01);for(let i=0;i<7;i++){const x=-7.5+i*2.5;b.box('blk',1.5,.16,.14,x,2.82,-8.02,.02,.0);for(let k=0;k<4;k++){b.shine('blind',new T.CircleGeometry(.052,16),x-.51+k*.34,2.815,-7.947);b.cyl('blkm',.062,.062,.02,x-.51+k*.34,2.815,-7.955,16,PI/2)}}
 // 가운데 매단 스피커 두 대
 for(const s of[-1,1]){b.box('blkm',1.1,.52,.6,s*.62,3.18,-5.95,.04,.22);b.box('blk',1.02,.44,.02,s*.62,3.115,-5.655,.01,.22);for(const a of[-.4,.4])b.cyl('steel',.007,.007,.4,s*.62+a,3.6,-5.95,6)}
 // 흰 레일, 배관, 에어컨, 둥근 덕트
 for(const x of[-14.4,-8.6,-2.7,0,2.7,8.6,14.4]){b.box('metalw',.045,.05,x?17.6:9.6,x,3.17,x?2.9:6.9,.006);for(const z of[-5,-2,1.6,3.2,6.8,8.4,11]){if(!x&&z<2)continue;b.cyl('metalw',.006,.006,.6,x,3.48,z,5)}
  for(const z of[-3.6,-.9,1.9,4.1,6.6,9.2]){if(!x&&z<3)continue;const t=[x+(((x*7+z*3)|0)%3-1)*.25,0,z-.25];b.spot(trackSpot(b,x,2.93,z,t),t,WARM,25,16,54,.05,{len:2.0,a:.02})}}
 for(const[z,y]of[[-3.3,3.08],[7.4,3.05]]){b.tube('metalw',[[-17,y,z],[-9,y,z],[-8.2,y,z+.05],[-7.4,y+.02,z+.3],[-1,y+.02,z+.3],[0,y+.02,z+.3],[6,y+.02,z+.3],[7,y,z],[17,y,z]],.062,10,5);b.tube('metalw',[[-17,y+.1,z+.16],[17,y+.1,z+.16]],.026,8,40);for(let x=-15;x<=15;x+=3)b.cyl('steel',.006,.006,.7,x,y+.36,z+.05,5)}
 for(const[x,z]of[[0,-2.6],[-8.6,2.2],[8.6,2.2],[-4,7.4]])ac(b,x===-8.6||x===8.6?x*1.18:x,3.12,z,H);
 for(const s of[-1,1]){b.tube('metalw',[[s*16.2,3.26,-9.4],[s*16.2,3.26,-4],[s*16.2,3.26,2],[s*16.2,3.26,11.9]],.2,18,12);for(const z of[-7,-3.5,0,3.5,7,10.4]){b.cyl('metalw',.085,.07,.09,s*16.0,3.22,z,18,0,0,s*PI/2);b.cyl('blkm',.055,.055,.02,s*15.952,3.22,z,14,0,0,s*PI/2);b.cyl('metalw',.212,.212,.05,s*16.2,3.26,z+1.4,18,PI/2)}}
 // 무대 조명
 for(const[x,tx,c,i]of[[-6.6,-5.4,WHITE,34],[-4,-3,WHITE,38],[-1.7,-.6,WHITE,42],[1.7,.6,WHITE,42],[4,3,WHITE,38],[6.6,5.4,WHITE,34]])b.spot([x,2.95,-7.15],[tx,.9,-9.9],c,i,12,34,.09,{len:3.4,a:.075});
 for(const[x,tx,c]of[[-7.8,-6.2,BLUE],[-5.4,-1.5,VIO],[5.4,1.5,VIO],[7.8,6.2,BLUE],[-2.8,-4.8,BLUE],[2.8,4.8,BLUE]])b.spot([x,2.95,-7.15],[tx,1.6,-11.8],c,46,14,36,.09,{len:3.6,a:.10});
 for(const x of[-13.5,13.5])for(const d of[-1.6,1.6]){b.spot(trackSpot(b,x+d,3.1,-7.9,[x+d*.5,1.2,-9.5]),[x+d*.5,1.0,-9.5],WARM2,13,16,46)}
 // 십자가
 b.box('timber',.2,2.7,.16,-9.55,1.35,-8.75,.03,0,.12,0);b.box('timber',1.55,.17,.14,-9.55,1.98,-8.66,.045,0,.12,.02);b.box('timber',.75,.07,.6,-9.55,.035,-8.75,.02,0,.12);b.solid(-10.2,-8.9,-9.4,-8.4);b.spot(trackSpot(b,-10.4,3.1,-7,[-9.55,1.6,-8.75]),[-9.55,1.5,-8.75],WARM2,16,10,26);
 // 무대 위: 강대상, 드럼, 건반, 기타, 보면대, 마이크, 모니터, 줄
 {const x=0,z=-7.35,y=.6;b.box('blk',.62,.035,.46,x,y+.03,z,.012);b.box('steel',.055,1.02,.055,x,y+.55,z+.02,.01);b.box('steel',.3,.02,.2,x,y+1.06,z,.004);b.push(b.pr,'acr',cbox(.72,.02,.46,.006),b.mtx(x,y+1.12,z,.18));b.push(b.pr,'acr',cbox(.66,.34,.012,.004),b.mtx(x,y+.93,z+.2,-.05));b.pic('chlogo',.34,.128,x,y+.95,z+.212,-.05,0,{rough:.4});b.push(b.pr,'paper',cbox(.3,.012,.21,.003),b.mtx(x-.06,y+1.14,z,.18));b.solid(-.36,.36,z-.25,z+.25,{st:1})}
 {const x=5.1,z=-10.6,y=.6;b.box('carpet2',2.5,.012,2.1,x,y+.008,z+.1,.004);b.cyl('redshell',.28,.28,.42,x,y+.29,z+.28,28,PI/2);b.cyl('skin',.265,.265,.43,x,y+.29,z+.28,28,PI/2);b.cyl('alu',.29,.29,.03,x,y+.29,z+.48,28,PI/2);b.cyl('alu',.29,.29,.03,x,y+.29,z+.08,28,PI/2);
  [[-.2,.66,.24,.15,.17,.18],[.17,.67,.24,.165,.18,.18],[.52,.42,-.1,.2,.32,.05],[-.46,.52,-.12,.175,.14,-.04]].forEach(([dx,dy,dz,r,h,ti])=>{b.cyl('redshell',r,r,h,x+dx,y+dy,z+dz,22,-ti);b.cyl('skin',r*.94,r*.94,h+.012,x+dx,y+dy,z+dz,22,-ti);b.cyl('alu',r*1.03,r*1.03,.016,x+dx,y+dy+h/2-.008,z+dz-Math.sin(ti)*h/2,22,-ti)});
  [[-.75,1.02,.18,.2,.16],[.72,1.12,.15,.24,-.14],[-.5,1.2,.42,.19,.2]].forEach(([dx,dy,dz,r,ti])=>{b.prop('brass',new T.LatheGeometry([[.004,.022],[.03,.02],[.05,.006],[r*.6,.002],[r,-.01],[r*.6,-.001],[.02,.004]].map(a=>new T.Vector2(...a)),28),x+dx,y+dy,z+dz,.12,0,ti);b.cyl('steel',.009,.009,dy,x+dx,y+dy/2,z+dz,8);for(const a of[0,2.1,4.2])b.tube('steel',[[x+dx,y+.3,z+dz],[x+dx+Math.cos(a)*.2,y+.01,z+dz+Math.sin(a)*.2]],.006,5,1)});
  b.cyl('blkm',.17,.16,.07,x+.02,y+.48,z-.55,20);b.cyl('steel',.014,.014,.45,x+.02,y+.24,z-.55,8);b.drum=[x+.02,y,z-.55]}
 {const x=-5.2,z=-9.6,y=.6;b.box('blk',1.28,.1,.32,x,y+.92,z,.02);b.pic('keys',1.18,.15,x,y+.9715,z+-.05,-PI/2,PI);for(const s of[-1,1]){b.tube('blk',[[x+s*.45,y,z-.2],[x-s*.0+s*.1,y+.45,z],[x+s*.42,y+.87,z+.05]],.013,6,3)}b.key=[x,y,z-.55];b.box('blk',.62,.42,.34,x-1.45,y+.23,z-.4,.03);b.box('blkm',.56,.3,.02,x-1.45,y+.24,z-.23,.008)}
 guitar(b,-7,.6,-9.9,.35,'guitar');guitar(b,-6.35,.6,-10.5,.15,'guitar2');guitar(b,7,.6,-9.2,-.5,'guitar');
 for(const x of[-3.4,3.1]){b.cyl('blk',.012,.012,1.0,x,1.1,-8.1,8);b.box('blk',.46,.32,.01,x,1.66,-8.1,.004,.45);b.box('paper',.4,.27,.006,x,1.668,-8.094,.002,.45);for(const a of[0,2.1,4.2])b.tube('blk',[[x,.85,-8.1],[x+Math.cos(a)*.26,.61,-8.1+Math.sin(a)*.26]],.008,5,1)}
 micStand(b,-1.95,.6,-7.2);micStand(b,2.62,.6,-7.25);micStand(b,4.0,.6,-7.6,1.3);micStand(b,-5.2,.6,-8.95,1.2,.25);
 for(const[x,z,r]of[[-3.6,-5.05,.12],[-1.35,-4.98,.03],[1.35,-4.98,-.03],[3.6,-5.05,-.12]])wedge(b,x,0,z,r);
 for(const[a,bz2,c]of[[-2.5,-7.2,-6.4],[2.4,-7.25,6.2],[4,-7.6,6.6],[-5,-9.2,-6.9]]){const pts=[[a,.608,bz2]];let x=a,z=bz2;for(let i=0;i<6;i++){x+=(c-a)/6+(R()-.5)*.5;z+=-.18+(R()-.5)*.5;pts.push([x,.606,Math.min(z,-6.7)])}b.tube('cable',pts,.006,5,5)}
 for(const[x,z]of[[-2.9,-7.7],[3.3,-7.0]]){const p=[];for(let i=0;i<22;i++){const a=i*.75;p.push([x+Math.cos(a)*(.16+.02*Math.sin(i)),.607+i*.0009,z+Math.sin(a)*(.13+.02*Math.cos(i*1.3))])}b.tube('cable',p,.006,5,2)}
 for(const x of[-1,1.2])b.cyl('cup',.032,.032,.2,x*1.9,.7,-7.9,12);
 // 무대 오른쪽 아래 건반 자리
 b.lbox('oak',9.9,.42,-4.55,2.4,.84,.09,'nsewt',{dens:14});b.box('tabletop',2.5,.04,.62,9.9,.86,-4.3,.01);b.box('blk',1.35,.1,.34,9.85,.95,-4.25,.02);b.pic('keys',1.24,.16,9.85,1.0015,-4.19,-PI/2,0);b.box('blk',.44,.28,.01,9.85,1.18,-4.42,.004,-.35);b.solid(8.7,11.2,-4.75,-3.9);
 // 카메라 삼각대
 {const x=-1.9,z=9.9;for(const a of[.5,2.6,4.7])b.tube('blk',[[x,1.32,z],[x+Math.cos(a)*.42,.02,z+Math.sin(a)*.42]],.014,6,2);b.cyl('blk',.05,.03,.14,x,1.36,z,14);b.box('blk',.15,.17,.36,x,1.54,z-.02,.03);b.cyl('blkm',.06,.055,.16,x,1.55,z-.27,18,PI/2);b.cyl('blk',.048,.048,.01,x,1.55,z-.352,18,PI/2);b.box('blk',.03,.03,.26,x,1.67,z,.01);b.box('blk',.2,.13,.02,x-.17,1.6,z+.02,.006,0,.9);b.tube('blk',[[x+.03,1.42,z+.05],[x+.12,1.3,z+.42]],.01,6,1);b.solid(x-.35,x+.35,z-.35,z+.35)}
 // 창, 문, 표지
 b.shine('window',new T.PlaneGeometry(2.3,1.35),-16.965,1.95,2,0,PI/2);for(const[y,h]of[[1.25,.09],[2.65,.09]])b.box('timber',.12,h,2.5,-16.95,y,2,.012);for(const z of[.8,2,3.2])b.box('timber',.12,1.42,z===2?.05:.09,-16.95,1.95,z,.012);
 const door=(x,z,ry,sign,w=1.9)=>{const m=b.mtx(x,0,z,0,ry,0),P=(mt,g,...a)=>b.push(b.pr,mt,g,m.clone().multiply(b.mtx(...a)));for(const s of[-1,1]){P('timber',cbox(.1,2.35,.14,.012),s*(w/2+.05),1.175,0);P('door',cbox(w/2-.012,2.2,.05,.008),s*w/4,1.1,.0);P('blkm',cbox(.13,.62,.054,.006),s*w/4+s*.12,1.5,.001);P('steel',ccyl(.011,.011,.34,8),s*.07,1.05,.06);for(const y of[.9,1.2])P('steel',ccyl(.008,.008,.045,6),s*.07,y,.042,PI/2)}P('timber',cbox(w+.2,.1,.14,.012),0,2.33,0);if(sign){P('blk',cbox(1.12,.36,.03,.008),0,2.66,.01);b.push(b.pr,'pic:'+sign,new T.PlaneGeometry(1.06,.331,2,1),m.clone().multiply(b.mtx(0,2.66,.027)))}};
 b.pic('sg_toDM',.01,.01,-12,1,12.5);door(-12,11.94,PI,'sg_toDM');door(-15.4,-9.44,0,null,.9);
 b.pic('sg_AN',1.3,.406,-7.8,2.45,11.97,0,PI);b.push(b.glow,'exit',new T.PlaneGeometry(.36,.18),b.mtx(-10.2,2.55,11.93,0,PI));b.box('metalw',.4,.22,.04,-10.2,2.55,11.96,.008);
 for(const[x,z,ry]of[[-16.6,-1.5,PI/2],[16.6,-1.5,-PI/2],[-16.6,7.5,PI/2],[16.6,7.5,-PI/2]])speaker(b,x,2.45,z,ry,.34,.5,.28,.2);
 // 뒤쪽 안내 테이블과 화분
 b.box('metalw',1.9,.035,.62,13.6,.73,11.3,.01);for(const sx of[-1,1])for(const s of[-1,1])b.cyl('steel',.012,.012,.72,13.6+sx*.85,.36,11.3+s*.24,8);for(let i=0;i<4;i++)b.box(['book','paper','blue','paper'][i],.21,.05+.02*i,.28,12.95+i*.34,.775+.01*i,11.3,.006,0,(i-1.5)*.1);b.solid(12.6,14.6,10.95,11.7);
 {const x=16.2,z=11.2;b.cyl('pot',.2,.26,.42,x,.21,z,20);for(let i=0;i<16;i++){const a=i*2.4,l=.55+R()*.5;b.tube('plant',[[x,.4,z],[x+Math.cos(a)*.12,.4+l*.6,z+Math.sin(a)*.12],[x+Math.cos(a)*(.2+R()*.12),.4+l,z+Math.sin(a)*(.2+R()*.1)]],.008,5,3);const lf=new T.SphereGeometry(.1,8,6);b.prop('plant',lf,x+Math.cos(a)*(.24),.42+l,z+Math.sin(a)*.24,R()*1.2-.6,a,R()-.5,[1,.16,1.7])}}
 // 의자 150석
 const rowZ0=SZ+4.4,list=[];for(let r=0;r<6;r++)for(let c=0;c<25;c++){const x=c<6?-6.3-(5-c)*.64:c<12?-.95-(11-c)*.64:c<18?.95+(c-12)*.64:6.3+(c-18)*.64,z=rowZ0+r*1.1;const j=((r*31+c*17)%9-4);SEATS.push([x,z]);list.push([x,0,z,j*.006])}
 const fc=foldChair();b.instances('fold',[['fabric',fc.pad],['frame',fc.frame]],list,FOLD_OCC);
 const zA=rowZ0-.35,zB=rowZ0+5.9;b.solid(-9.8,-6,zA,zB);b.solid(-4.5,-.65,zA,zB);b.solid(.65,4.5,zA,zB);b.solid(6,10.4,zA,zB);
 b.SEATS=SEATS;b.rowZ0=rowZ0;b.blocks=[[-10,-6],[-4.5,-.65],[.65,4.5],[6,10.4]];
 b.bounds={x0:-17,x1:17,y0:0,y1:3.8,z0:-12,z1:12};b.probe={o:[-16.7,.15,-11.7],n:[36,6,26],s:[33.4/35,3.3/5,26.2/25]};b.eye=[0,1.7,3];b.gain=1.2;
 return b}

export function buildDamascus(){sd=23;const b=new Builder('dm');const W=42,D=36,H=4.8;const q=(m,o,u,v,opt)=>b.quad(m,V(...o),V(...u),V(...v),opt);
 q('concrete',[-21,0,18],[42,0,0],[0,0,-36],{dens:21});
 q('brick',[-21,0,-17.8],[33,0,0],[0,H,0],{dens:20});q('grey',[12,0,-17.8],[9,0,0],[0,H,0],{dens:16});b.box('greyD',.12,H,.1,12,H/2,-17.78,.01);
 q('grey',[21,0,18],[-42,0,0],[0,H,0],{dens:9});q('grey',[-21,0,18],[0,0,-36],[0,H,0],{dens:12});q('grey',[21,0,-18],[0,0,36],[0,H,0],{dens:12});
 for(const[x,z,ry,l]of[[0,17.985,PI,42],[20.985,0,-PI/2,36]])b.box('greyD',l,.12,.03,x,.06,z,.006,0,ry);b.box('greyD',9,1.0,.03,16.5,.5,-17.78,.008);
 q('darkceil',[-21,H,-18],[42,0,0],[0,0,36],{dens:8});for(let k=-3;k<=3;k++)b.lbox('darkbeam',0,H-.26,k*5,42,.52,.56,'nsb',{dens:8});for(const x of[-13,-2.5,8,17])for(let k=-4;k<=3;k++){const z0=k===-4?-18:k*5+.28,z1=k===3?18:(k+1)*5-.28;b.lbox('darkbeam',x,H-.2,(z0+z1)/2,.6,.4,z1-z0,'ewb',{dens:7})}
 // 배관과 덕트
 for(const[z,r,y]of[[-9.3,.3,3.98],[6.2,.3,3.98]]){b.tube('blk',[[-20.9,y,z],[-8,y,z],[4,y,z],[20.9,y,z]],r,18,14);for(let x=-19;x<=19;x+=2.4)b.cyl('blkm',r+.02,r+.02,.05,x,y,z,20,0,0,PI/2)}
 for(const[x,z,l]of[[-13.6,0,34],[-13.3,0,34],[4.4,0,34]])b.tube('blk',[[x,4.1,-l/2],[x,4.1,l/2]],.05,8,20);for(const x of[-4,11.5]){b.box('blkm',.34,.07,34,x,4.05,0,.01)}
 for(const[x,z]of[[-12,-12.2],[6,-12.2],[-12,3],[7.6,8.4],[-2.2,-2.4],[15,-4]])ac(b,x,4.02,z,H);
 // 검은 레일과 조명
 const rail=(x0,x1,z)=>{b.box('blk',x1-x0,.045,.045,(x0+x1)/2,3.86,z,.006);for(let x=x0+1;x<x1;x+=3)b.cyl('blk',.006,.006,.92,x,4.32,z,5)};
 const bs=(x,z,t,cd,inn=14,out=40,cone=null)=>{b.spot(trackSpot(b,x,3.62,z,t,'blk','lens',1.15),t,WARM2,cd,inn,out,.05,cone)};
 rail(-20,20,-15);for(let i=0;i<13;i++){const x=-18.6+i*3.1;bs(x,-15,[x,i<10?2.4:2.2,-17.8],Math.abs(x+4)<5.4?9:i<10?34:30,14,42)}
 rail(-18,20,-6.2);rail(-18,20,3);rail(-18,20,12);
 for(const z of[-6.2,3,12])for(let i=0;i<8;i++){const x=-15+i*4.7;if(Math.abs(x-8)<1&&z===3)continue;const t=[x+((i*5+z)%3)*.2,0,z+(i%2?.8:-.8)];bs(x,z,t,74,15,48,{len:2.6,a:.016})}
 // 종이 공 등
 for(const[x,z,y,r]of[[-6,-11,3.1,.3],[-2.4,-12.6,2.75,.24],[4,-10,2.95,.28],[12.6,-5.4,3.1,.27],[16,1.4,3.0,.3],[-14,6,3.05,.28],[2,9,3.0,.26],[-8.4,-1.8,3.15,.22]]){const g=new T.SphereGeometry(r,40,14);const P=g.attributes.position;for(let i=0;i<P.count;i++){const a=Math.atan2(P.getZ(i),P.getX(i)),k=1-.07*Math.abs(Math.sin(a*20));P.setX(i,P.getX(i)*k);P.setZ(i,P.getZ(i)*k)}g.computeVertexNormals();b.prop('honey',g,x,y,z);b.cyl('blk',.003,.003,H-y-r,x,(H+y+r)/2,z,4)}
 for(const[x,z]of[[-10,-13.4],[1,-13.4],[9.5,-9]]){b.shine('bulb',new T.SphereGeometry(.09,16,12),x,2.95,z);b.cyl('blk',.035,.03,.09,x,3.07,z,12);b.cyl('blk',.004,.004,1.7,x,3.95,z,4)}
 // 파란 네온과 현수막
 b.shine('neon',new T.PlaneGeometry(6.4,1.2),-4,3.15,-17.70);
 b.quad('pic:chplus',V(6.2,2.02,-17.74),V(4.9,0,0),V(0,1.378,0),{dens:20,fit:true});b.tube('steel',[[6.15,3.41,-17.74],[11.15,3.41,-17.74]],.014,8,10);
 // 나무 계단석과 빈백
 for(let s=0;s<3;s++){const h=.45*(s+1),z=-17.8+.65+(2-s)*1.3,z1=z+.65;q('birch',[-19,h,z1],[30,0,0],[0,0,-1.3],{dens:20});q('birch',[-19,s*.45,z1],[30,0,0],[0,.45,0],{dens:18});b.quad('birch',V(11,0,z1),V(0,0,-1.3),V(0,h,0),{dens:12});b.quad('birch',V(-19,0,z1-1.3),V(0,0,1.3),V(0,h,0),{dens:12});b.box('timber',30,.03,.045,-4,h-.004,z1-.01,.008);}
 const bean=(m,x,y,z,s=1)=>{const g=new T.SphereGeometry(.46*s,24,18);const P=g.attributes.position;for(let i=0;i<P.count;i++){let a=P.getX(i),c=P.getY(i),d=P.getZ(i);const w=1+.05*Math.sin(a*14)*Math.cos(d*11);c=c*.62+Math.max(0,-d)*.55*s;c=Math.max(c,-.2*s);P.setXYZ(i,a*1.12*w,c,d*w)}g.computeVertexNormals();b.prop(m,g,x,y+.2*s,z)};
 bean('pink',-17.6,.9,-16);bean('pink',-16.2,1.35,-17.1,.9);bean('green',.4,.45,-14.9);bean('blue',7.6,1.35,-17.1,.95);bean('green',3.2,.9,-15.9,.85);bean('blue',-12.6,.45,-14.7,.9);
 for(const[x,y,z,m]of[[-8,.9,-15.7,'paper'],[-4,.45,-14.4,'book'],[5,.45,-14.5,'paper']])b.box(m,.22,.03,.3,x,y+.016,z,.005,0,.4);
 // 서쪽 낮은 나무 무대, 화면, 블라인드 창
 b.lbox('birch',-18.8,.2,-1,4.4,.4,30,'sen',{dens:12});q('birch',[-21,.4,14],[4.4,0,0],[0,0,-30],{dens:18,swap:true});b.box('timber',.045,.03,30,-16.62,.395,-1,.008);b.solid(-21,-19,-18,-16);b.solid(-18.35,-17.85,.85,1.35);b.solid(-19.5,-18.9,-.65,-.15);b.solid(-20.6,-19.8,2.2,3);b.solid(-17.9,-17.3,1.4,1.75);
 b.box('blk',.06,2.95,5.2,-20.93,2.55,6,.012);b.push(b.glow,'scr2',new T.PlaneGeometry(4.98,2.8),b.mtx(-20.89,2.55,6,0,PI/2));tv(b,-20.86,2.5,-6.6,PI/2,1.7,0,'scr2');
 for(const z of[-12.6,-1.8,11.4]){b.shine('blinds',new T.PlaneGeometry(3.2,2.3),-20.96,2.35,z,0,PI/2);b.box('blkm',.1,.08,3.4,-20.93,3.54,z,.01);b.box('blkm',.12,.06,3.4,-20.92,1.17,z,.01);for(const s of[-1,1])b.box('blkm',.1,2.4,.06,-20.93,2.35,z+s*1.67,.01)}
 b.cyl('blk',.13,.13,.02,-18,.41,1.1,18);micStand(b,-18.1,.4,1.1,1.3);b.box('tabletop',.5,.03,.4,-19.2,1.4,-.4,.01);b.cyl('blk',.02,.02,1,-19.2,.9,-.4,8);b.cyl('blk',.18,.18,.02,-19.2,.41,-.4,18);b.box('alu',.32,.012,.22,-19.2,1.425,-.4,.004);guitar(b,-20.2,.4,2.6,1.3,'guitar');speaker(b,-20.3,2.9,2.4,PI/2-.3,.4,.6,.34);speaker(b,-20.3,2.9,9.6,PI/2+.3,.4,.6,.34);
 for(const z of[-4,1,6,10]){b.spot(trackSpot(b,-16.2,3.62,z,[-18.8,1.2,z+.2],'blk','lens',1.15),[-18.9,1,z+.2],WARM2,30,14,40)}
 // 기둥과 세로 조명
 b.lbox('grey',8,(H+1.1)/2,1,1.5,H-1.1,1.5,'nsew',{dens:16});b.lbox('greyD',8,.55,1,1.54,1.1,1.54,'nsewt',{dens:16});for(const[x,z,ry]of[[8,.22,PI],[7.22,1,-PI/2],[8,1.78,0]]){b.box('blk',.12,2.3,.05,x,2.75,z,.01,0,ry);b.push(b.glow,'strip',cbox(.05,2.2,.02,.006),b.mtx(x,2.75,z,0,ry).multiply(b.mtx(0,0,.03)))}b.solid(7.2,8.8,.2,1.8,{tall:1});
 // 사각 테이블과 의자
 const TABLES=[],ch=[],st=[];let ti=0;for(let gx=-12;gx<=14;gx+=5.2)for(let gz=-7;gz<=12;gz+=4.8){if(gx>6&&gx<10&&gz>-3&&gz<5)continue;const x=gx,z=gz;b.box('tabletop',1.5,.045,1.1,x,.735,z,.012);b.box('blk',1.3,.05,.9,x,.69,z,.01);for(const a of[-1,1])for(const c of[-1,1])b.cyl('blk',.018,.024,.67,x+a*.62,.335,z+c*.42,10);b.solid(x-.75,x+.75,z-.55,z+.55);
  [[0,-.92,PI],[0,.92,0],[-1.12,0,-PI/2],[1.12,0,PI/2]].forEach(([a,c,r],k)=>{const j=((ti*7+k*5)%7-3)*.05;const it=[x+a+j*.4,0,z+c+j*.3,r+j];((ti+k)%5===0?st:ch).push(it)});
  for(let k=0;k<2;k++){const cx=x-.42+k*.7+(ti%3)*.05,cz=z+(k?-.24:.28);b.cyl('cup',.043,.031,.105,cx,.81,cz,16);b.cyl('cup',.045,.045,.008,cx,.862,cz,16)}
  const v=ti%4;if(v===0){b.box('book',.17,.035,.24,x+.1,.775,z+.2,.006,0,.3);b.box('paper',.21,.004,.3,x-.2,.76,z-.2,.001,0,-.2)}else if(v===1){b.box('alu',.33,.014,.23,x+.18,.765,z+.24,.004);b.box('alu',.33,.22,.01,x+.18,.875,z+.115,.004,-.3)}else if(v===2){b.cyl('cup',.05,.04,.16,x,.837,z,14);for(let i=0;i<6;i++){const a=i*1.05;b.tube('plant',[[x,.9,z],[x+Math.cos(a)*.04,1.02,z+Math.sin(a)*.04],[x+Math.cos(a)*.1,1.08+.03*(i%3),z+Math.sin(a)*.1]],.004,4,3);b.prop(['pink','yellow','honey'][i%3],new T.SphereGeometry(.03,8,6),x+Math.cos(a)*.1,1.09+.03*(i%3),z+Math.sin(a)*.1)}}else{for(let i=0;i<3;i++)b.box('paper',.21,.004,.29,x-.35+i*.3,.76,z+(i%2?.25:-.15),.001,0,i*.5)}
  TABLES.push([x,z]);ti++}
 const tl=tolix();b.instances('tolix',[['bronze',tl.frame],['seatwood',tl.seat]],ch,TOL_OCC);b.instances('stool',[['yellow',stool()]],st,TOL_OCC.filter((_,i)=>i!==1).map(a=>['yellow',...a.slice(1)]));b.TABLES=TABLES;
 // 바닥 케이블과 전선 릴
 b.tube('cable',[[-16.5,.01,2],[-15.6,.01,2.6],[-15.2,.01,1.4],[-14.6,.01,2.2],[-14.9,.01,3.4],[-14.1,.01,3.6]],.007,5,8);b.cyl('yellow',.16,.16,.02,-14,.2,3.7,24,PI/2,.5);b.cyl('yellow',.16,.16,.02,-13.9,.2,3.88,24,PI/2,.5);b.cyl('cable',.11,.11,.17,-13.95,.2,3.79,20,PI/2,.5);
 // 문
 const door=(x,z,ry,sign,w=2.4)=>{const m=b.mtx(x,0,z,0,ry,0),P=(mt,g,...a)=>b.push(b.pr,mt,g,m.clone().multiply(b.mtx(...a)));for(const s of[-1,1]){P('greyD',cbox(.1,2.6,.14,.012),s*(w/2+.05),1.3,0);P('door',cbox(w/2-.012,2.45,.05,.008),s*w/4,1.225,0);P('blkm',cbox(.2,1.1,.054,.006),s*w/4,1.5,.001);P('steel',ccyl(.012,.012,.5,8),s*.09,1.1,.065);for(const y of[.88,1.32])P('steel',ccyl(.008,.008,.05,6),s*.09,y,.044,PI/2)}P('greyD',cbox(w+.2,.1,.14,.012),0,2.6,0);P('blk',cbox(1.32,.44,.03,.008),0,3.0,.01);b.push(b.pr,'pic:'+sign,new T.PlaneGeometry(1.26,.394,2,1),m.clone().multiply(b.mtx(0,3,.027)))};
 b.pic('sg_toAN',.01,.01,0,1,18.5);b.pic('sg_DM',.01,.01,0,1,18.5);door(16,-17.74,0,'sg_DM');door(18,17.94,PI,'sg_toAN');b.push(b.glow,'exit',new T.PlaneGeometry(.4,.2),b.mtx(15.6,2.75,17.93,0,PI));b.box('metalw',.44,.24,.04,15.6,2.75,17.965,.008);b.spot(trackSpot(b,18,3.7,15.6,[18,1,17.8],'blk','lens',1.15),[18,1,17.8],WARM2,20,16,46);
 // 음료 바
 b.lbox('birch',0,.5,16.9,6,1,.7,'nsewt',{dens:12});b.box('tabletop',6.2,.05,.86,0,1.02,16.9,.012);b.solid(-3.1,3.1,16.4,18);for(let i=0;i<9;i++)b.cyl('cup',.042,.03,.1+.05*(i%3),-2.2+i*.2+(i>4?1.4:0),1.1+.025*(i%3),16.8+(i%2)*.16,14);b.cyl('steel',.15,.15,.42,-2.7,1.26,16.95,22);b.cyl('blk',.05,.05,.05,-2.7,1.49,16.95,12);b.box('blk',.5,.42,.4,2.5,1.26,16.95,.03);b.box('steel',.3,.08,.02,2.5,1.36,16.74,.01);for(const x of[-1.6,0,1.6]){b.shine('bulb',new T.SphereGeometry(.075,16,12),x,2.25,16.7);b.cyl('brass',.11,.03,.12,x,2.36,16.7,20);b.cyl('blk',.004,.004,2.4,x,3.6,16.7,4)}
 for(let i=0;i<3;i++){b.box('timber',3.6-i*.0,.04,.26,0,1.75+i*.46,17.84,.008);for(let k=0;k<7;k++)if((k*5+i*3)%4)b.cyl(['cup','bronze','pot','plant'][(k+i)%4],.05,.045,.13+.05*((k+i)%3),-1.5+k*.5,1.84+i*.46+.025*((k+i)%3),17.84,14)}
 for(const[x,z]of[[20.2,-16.6],[20.2,8],[-15.6,16.8]]){b.cyl('pot',.24,.3,.5,x,.25,z,22);for(let i=0;i<20;i++){const a=i*2.4,l=.8+R()*.8;b.tube('plant',[[x,.45,z],[x+Math.cos(a)*.14,.45+l*.6,z+Math.sin(a)*.14],[x+Math.cos(a)*.3,.45+l,z+Math.sin(a)*.3]],.009,5,3);b.prop('plant',new T.SphereGeometry(.12,8,6),x+Math.cos(a)*.32,.47+l,z+Math.sin(a)*.32,R()*1.2-.6,a,R()-.5,[1,.14,1.8])}}
 b.bounds={x0:-21,x1:21,y0:0,y1:4.8,z0:-18,z1:18};b.probe={o:[-20.7,.15,-17.7],n:[42,6,36],s:[41.4/41,4.2/5,35.4/35]};b.eye=[1,1.7,5];b.gain=2.3;return b}
