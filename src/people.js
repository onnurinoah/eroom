// 사람: 부품(머리, 머리 모양, 옷)을 한 덩어리로 합치고 뼈대로 움직인다. 앞은 -z.
import * as T from 'three';import {lit} from './light.js';import bin from '../out/chars.bin';import meta from '../out/chars.json';
const buf=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength);const BI=Object.fromEntries(meta.bones.map((b,i)=>[b,i]));const J=meta.joints;
const PAR={spine:'hip',neck:'spine',head:'neck',shL:'spine',elL:'shL',shR:'spine',elR:'shR',thL:'hip',knL:'thL',anL:'knL',thR:'hip',knR:'thR',anR:'knR'};
// 앉기: 발은 바닥에 둔 채 엉덩이만 뒤로 내려간다
const L1=J.thL[1]-J.knL[1],L2=J.knL[1]-J.anL[1],TH=1.36,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};export const SITS=['sit','pray','worshipSit','talk','keys','drum'],SIT_BACK=L1*Math.sin(TH);
const geoCache={};function geo(parts){const key=parts.join();if(geoCache[key])return geoCache[key];let nv=0,ni=0;parts.forEach(p=>{nv+=meta.parts[p].v;ni+=meta.parts[p].i});const P=new Float32Array(nv*3),N=new Int8Array(nv*4),SI=new Uint8Array(nv*4),SW=new Uint8Array(nv*4),AO=new Uint8Array(nv*4),RG=new Uint8Array(nv*4),I=new Uint16Array(ni);let v=0,q=0;
 parts.forEach(n=>{const m=meta.parts[n],p=new Int16Array(buf,m.P,m.v*3),nn=new Int8Array(buf,m.N,m.v*3),ao=new Uint8Array(buf,m.AO,m.v),ix=new Uint16Array(buf,m.I,m.i);SI.set(new Uint8Array(buf,m.SI,m.v*4),v*4);SW.set(new Uint8Array(buf,m.SW,m.v*4),v*4);for(let i=0;i<m.v;i++){for(let k=0;k<3;k++){P[(v+i)*3+k]=p[i*3+k]/16000;N[(v+i)*4+k]=nn[i*3+k]}AO[(v+i)*4]=ao[i];RG[(v+i)*4]=m.r}for(let i=0;i<m.i;i++)I[q+i]=ix[i]+v;v+=m.v;q+=m.i});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));const ib=(a,sz,nz)=>new T.InterleavedBufferAttribute(new T.InterleavedBuffer(a,4),sz,0,nz);g.setAttribute('normal',ib(N,3,true));g.setAttribute('ao',ib(AO,1,true));g.setAttribute('reg',ib(RG,1,false));g.setAttribute('skinIndex',new T.BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.BufferAttribute(SW,4,true));g.setIndex(new T.BufferAttribute(I,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,.85,0),1.25);g.boundingBox=new T.Box3(new T.Vector3(-1,0,-1),new T.Vector3(1,1.8,1));return geoCache[key]=g}
const HEAD=`varying vec3 vR;varying float vReg;uniform vec3 pal[7];uniform vec4 look;
float el(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;float d=length(q)-1.;float w=fwidth(d)*.9+.02;return 1.-smoothstep(-w,w,d);}
float ln(float d,float w){float f=fwidth(d)*.9+.0002;return 1.-smoothstep(w-f,w+f,abs(d));}
vec3 facePaint(vec3 c,vec3 r){if(r.z>-.03)return c;vec2 p=vec2(abs(r.x),r.y);float bl=look.x;float sx=sign(r.x);
 c=mix(c,c*vec3(1.05,.74,.70),.42*exp(-dot((p-vec2(.060,1.470))/vec2(.020,.013),(p-vec2(.060,1.470))/vec2(.020,.013))));
 c=mix(c,c*vec3(.93,.80,.76),.5*exp(-pow((p.x-.044)/.026,2.)-pow((p.y-1.516)/.020,2.)));
 vec2 e=vec2(.0435,1.506);float op=mix(1.,.08,bl);float sc=el(p,e,vec2(.0205,.0150*op));vec3 eye=vec3(.90,.88,.86);vec2 ic=e+vec2(-.0008+look.y*sx*.004,.0006);float ir=el(p,ic,vec2(.0128,.0140));vec3 icol=mix(vec3(.10,.050,.026),vec3(.030,.016,.010),smoothstep(-.012,.010,p.y-e.y));eye=mix(eye,icol,ir);eye=mix(eye,vec3(.006),el(p,ic,vec2(.0062,.0068)));vec2 hc=vec2(r.x,r.y)-vec2(sx*e.x+.0042,e.y+.0052);eye=mix(eye,vec3(2.2),el(hc,vec2(0.),vec2(.0033)));eye*=mix(.55,1.,smoothstep(.0145,.004,p.y-e.y));c=mix(c,eye,sc);
 float lx=(p.x-e.x)/.0225;float ly=e.y+.0150*op*sqrt(max(0.,1.-lx*lx*.92));float lid=ln(p.y-ly-.0008,.0021)*step(abs(lx),1.03);c=mix(c,vec3(.022,.014,.012),lid*.95);
 float cr=ln(p.y-ly-.0062,.0007)*step(abs(lx),.85);c=mix(c,c*.72,cr*(1.-bl));
 float bx=(p.x-.045)/.026;float by=1.5405+.0045*(1.-bx*bx)-.0015*bx;float br=ln(p.y-by,.0034*(1.-.45*max(0.,bx)))*smoothstep(1.05,.85,abs(bx));c=mix(c,pal[1]*.9+.012,br*.82);
 float mx=r.x/.0235;float my=1.4425+.0052*mx*mx*(1.+look.z);float open=look.w;float m1=el(vec2(r.x,r.y),vec2(0.,1.4425-.004*open),vec2(.019,.0030+.0105*open));c=mix(c,vec3(.24,.045,.045),m1*step(.03,open));float ml=ln(r.y-my,.0013)*step(abs(mx),1.)*(1.-step(.03,open));float lp=el(vec2(r.x,r.y),vec2(0.,1.4405),vec2(.0205,.0068));c=mix(c,c*vec3(1.0,.70,.68),lp*.55*(1.-m1*step(.03,open)));c=mix(c,vec3(.30,.085,.075),ml*.85);return c;}`;
const BODY=`int ri=int(vReg+.5);vec3 bc=ri==7?pal[0]:ri==0?pal[0]:ri==1?pal[1]:ri==2?pal[2]:ri==3?pal[3]:ri==4?pal[4]:ri==5?pal[5]:pal[6];
{float fw=clamp(1.-fwidth(vR.y)*420.,0.,1.);if(ri==2||ri==5){float k=sin(vR.y*820.)*sin((vR.x+vR.z)*620.);bc*=1.+.07*k*fw;}else if(ri==3){bc*=1.+.10*fw*sin((vR.x+vR.y*1.4+vR.z)*900.);bc*=.92+.16*smoothstep(.25,.75,sin(vR.y*7.+vR.x*9.)*.5+.5);}else if(ri==1){float a=atan(vR.x,vR.z);bc*=.86+.22*sin(a*37.+sin(vR.y*30.)*1.2)*.5+.11;}else if(ri==4){bc=mix(vec3(.62),bc,smoothstep(.022,.026,vR.y));}else if(ri==7)bc=facePaint(bc,vR);}
diffuseColor.rgb=bc;`;
const V3=()=>new T.Vector3(),Q=()=>new T.Quaternion();
const RD={L:new T.Vector3(-.65,-.76,0).normalize(),R:new T.Vector3(.65,-.76,0).normalize()};
const a1=Q(),a2=Q(),v1=V3(),EU=new T.Euler();
const shadowMat=new T.MeshBasicMaterial({color:0x000000,transparent:true,depthWrite:false,opacity:.55});
{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.62)');r.addColorStop(.7,'rgba(255,255,255,.18)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);shadowMat.alphaMap=null;shadowMat.map=t;shadowMat.color.set(0)}
const shGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const SK=[0xf3cfb0,0xefc6a4,0xe6b78f,0xf6d7bd],HR=[0x17110f,0x231815,0x120f10,0x3a2519,0x4a2d1c];
const TOP=[0xe8e2d4,0x2f3f63,0x7c8f73,0xc9a27c,0x8d3b3b,0x5a6b85,0xd9b8b0,0x33363c,0xb7c4d8,0x6d5a7e,0xefe9dc,0xa9693f],BOT=[0x2c3850,0x23262c,0x4a5a78,0x6b6358,0x3a3733,0x8a8272],SH=[0xe9e6df,0x24242a,0xd8d2c4,0x5a3b28];
const STY=[['hoodie','fringe'],['knit','long'],['coat','short'],['tee','fringe'],['knit','bob'],['hoodie','pony'],['coat','long'],['tee','short'],['hoodie','bun'],['coat','bob'],['tee','pony'],['hoodie','short'],['knit','bun']];
const SET={hoodie:['hoodie','pants','hands','shoes','neck'],knit:['knit','skirt','legs','hands','shoes','neck'],coat:['coat','slim','inner','hands','shoes','neck'],tee:['tee','pants','fore','hands','shoes','neck']};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
export function lookFor(seed){const h=typeof seed==='number'?hash('n'+seed*7919):hash(seed);const p=(a,k)=>a[(h>>>k)%a.length];const[o,hr]=STY[(typeof seed==='number'?seed:h)%STY.length];return{o,hr,glasses:(h>>>21)%4===0,skin:p(SK,3),hair:p(HR,6),top:p(TOP,9),bot:p(BOT,13),shoe:p(SH,17),inner:o==='coat'?0xf0ece4:0x1f1d20,s:.96+((h>>>24)%8)*.012}}
export class Fig{
 constructor(L){this.L=L;const parts=[...SET[L.o],'head','h_'+L.hr];if(L.glasses)parts.push('glasses');if(L.scarf)parts.push('scarf');
  this.u={pal:{value:[L.skin,L.hair,L.top,L.bot,L.shoe,L.scarf||L.inner,0x141416].map(c=>new T.Color(c))},look:{value:new T.Vector4(0,0,L.smile??.3,0)}};
  const m=lit(new T.MeshStandardMaterial({color:0xffffff,roughness:.78}),'probe',{key:'fig',uni:this.u,head:HEAD,body:BODY,vhead:'attribute float reg;varying float vReg;varying vec3 vR;',vbody:'vReg=reg;vR=position;'});
  const ob=m.onBeforeCompile;m.onBeforeCompile=s=>{ob(s);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`float roughnessFactor=ri==1?.42:ri==7||ri==0?.52:ri==4?.5:ri==6?.25:.92;if(ri==7&&length((vec2(abs(vR.x),vR.y)-vec2(.0435,1.506))/vec2(.02,.0145))<1.&&vR.z<-.03)roughnessFactor=.12;`).replace('irradiance+=E;',`float nv=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);if(ri==2||ri==3||ri==5)E*=1.+.55*nv*nv*nv;if(ri==0||ri==7)E=mix(E,p0*vec3(1.18,.92,.86),.30);irradiance+=E;`)};
  this.bones=meta.bones.map(n=>{const b=new T.Bone();b.name=n;return b});this.b=Object.fromEntries(meta.bones.map((n,i)=>[n,this.bones[i]]));for(const n in PAR){const p=J[PAR[n]],c=J[n];this.b[n].position.set(c[0]-p[0],c[1]-p[1],c[2]-p[2]);this.b[PAR[n]].add(this.b[n])}this.b.hip.position.set(...J.hip);
  const inv=meta.bones.map(n=>new T.Matrix4().makeTranslation(-J[n][0],-J[n][1],-J[n][2]));this.mesh=new T.SkinnedMesh(geo(parts),m);this.mesh.add(this.b.hip);this.mesh.bind(new T.Skeleton(this.bones,inv),new T.Matrix4());this.mesh.castShadow=true;
  this.g=new T.Group();this.g.add(this.mesh);this.mesh.scale.setScalar(L.s||1);this.shadow=new T.Mesh(shGeo,shadowMat);this.shadow.scale.set(.85,1,.7);this.shadow.position.y=.012;this.shadow.renderOrder=1;this.g.add(this.shadow);
  this.t={};meta.bones.forEach(n=>this.t[n]=Q());this.drop=0;this.tdrop=0;this.tz=0;this.first=true;this.seed=Math.random()*10;this.mode='idle';this.sp=0;this.ph=0;this.nod=0}
 rot(n,x=0,y=0,z=0){this.t[n].setFromEuler(EU.set(x,y,z,'YXZ'))}
 arm(s,u,f){const r=RD[s],k=s==='L'?1:-1;a1.setFromUnitVectors(r,v1.set(u[0]*k,u[1],u[2]).normalize());a2.setFromUnitVectors(r,v1.set(f[0]*k,f[1],f[2]).normalize());this.t['sh'+s].copy(a1);this.t['el'+s].copy(a1).invert().multiply(a2)}
 // 손에 든 것. 입 앞에 왔을 때 똑바로 서 보이게 붙인다.
 hold(o){if(this.held)this.b.elR.remove(this.held);this.held=o;if(!o)return;const f=v1.set(-.5,.9,-.58).normalize();o.quaternion.setFromUnitVectors(RD.R,f).invert();o.position.set(0,.022,-.062).applyQuaternion(o.quaternion).add(v1.set(.182,-.222,-.03));this.b.elR.add(o)}
 emote(k,o){const D={wave:2.4,clap:3,bow:2.7,praise:6,dance:6.2,jump:2.15,eat:8.6};if(!D[k])return;this.hold(k==='eat'?o||null:null);this.em={k,d:D[k]}}
 // mode: idle walk sit pray worship worship1 mic guitar keys drum talk
 update(t,dt,snap){const S=t+this.seed,m=this.mode,br=Math.sin(S*1.7)*.012,sw=Math.sin(S*.62)*.03;let drop=0,hy=0,hz=0;const seated=SITS.includes(m);if(snap||this.first)this.sp=seated?1:0;const was=this.sp;this.sp=seated?Math.min(1,was+dt/1.25):Math.max(0,was-dt/.95);const u=this.sp,mid=u>0&&u<1;
  this.rot('hip',0,0,0);this.rot('spine',.015+br,sw*.5,0);this.rot('neck',0,0,0);this.rot('head',-.02+Math.sin(S*.43)*.03,Math.sin(S*.31)*.16,Math.sin(S*.27)*.02);for(const s of['L','R']){this.rot('th'+s);this.rot('kn'+s);this.rot('an'+s)}
  const rest=()=>{this.arm('L',[-.16,-1,.02+br],[-.10,-1,-.13]);this.arm('R',[-.16,-1,.02-br],[-.10,-1,-.13])};
  const sit=seated||mid;
  if(sit){drop=.30;this.rot('thL',1.36,.07);this.rot('thR',1.36,-.07);this.rot('knL',-1.38);this.rot('knR',-1.38);this.rot('anL',.02);this.rot('anR',.02);this.rot('spine',-.05+br,sw*.4)}
  if(m==='walk'){const p=this.ph,c=Math.sin(p),A=.56;this.rot('thL',c*A+.06);this.rot('thR',-c*A+.06);this.rot('knL',-.12-.85*Math.max(0,Math.cos(p))**1.4);this.rot('knR',-.12-.85*Math.max(0,-Math.cos(p))**1.4);this.rot('anL',.1-.16*c);this.rot('anR',.1+.16*c);const a=c*.52;this.arm('L',[-.17,-1,a],[-.10,-1,a-.42]);this.arm('R',[-.17,-1,-a],[-.10,-1,-a-.42]);this.rot('hip',-.045,c*.09);this.rot('spine',-.02,-c*.15);this.rot('head',.03,c*.05);hy=Math.abs(Math.cos(p))*.028-.012}
  else if(m==='sit'){this.arm('L',[-.18,-1,-.18],[.06,-.62,-1]);this.arm('R',[-.18,-1,-.18],[.06,-.62,-1])}
  else if(m==='talk'){const w=Math.sin(S*1.3)*.25;this.arm('L',[-.2,-1,-.45],[.45,-.12,-1]);this.arm('R',[-.24,-1,-.5],[.12,.15+w,-1]);this.rot('spine',-.12+br,sw);this.rot('head',.02+Math.sin(S*2.1)*.04,Math.sin(S*.5)*.35)}
  else if(m==='pray'){this.arm('L',[-.12,-1,-.42],[.62,.25,-.85]);this.arm('R',[-.12,-1,-.42],[.62,.25,-.85]);this.rot('spine',-.17+br);this.rot('neck',-.18);this.rot('head',-.34,0)}
  else if(m==='worship'){const w=Math.sin(S*1.1)*.05;this.arm('L',[-.55,.55+w,-.42],[-.16,1,-.12]);this.arm('R',[-.55,.55-w,-.42],[-.16,1,-.12]);this.rot('head',.20,0);this.rot('spine',.03,Math.sin(S*1.1)*.05,Math.sin(S*1.1)*.03)}
  else if(m==='mic'||m==='mic1'){this.arm('R',[-.28,-1,-.55],[.62,.86,-.52]);if(m==='mic1'){const w=Math.sin(S*1.1)*.06;this.arm('L',[-.62,.62+w,-.25],[-.20,1,-.10])}else this.arm('L',[-.2,-1,-.3],[.25,-.1+Math.sin(S*1.4)*.12,-1]);this.rot('spine',.02+br,Math.sin(S*1.1)*.06,Math.sin(S*1.1)*.035);this.rot('head',.05,Math.sin(S*.6)*.18)}
  else if(m==='guitar'){const st=Math.sin(S*6.5)*.10;this.arm('L',[-.55,-.75,-.28],[-.42,.42,-.62]);this.arm('R',[-.30,-.95,.02],[.78,-.36+st,-.62]);this.rot('spine',-.03+br,.06+Math.sin(S*1.1)*.04);this.rot('head',-.05,.12+Math.sin(S*.6)*.15)}
  else if(m==='keys'){const w=Math.sin(S*3)*.05;this.arm('L',[-.18,-1,-.42],[.12+w,-.05,-1]);this.arm('R',[-.18,-1,-.42],[.12-w,-.05,-1]);this.rot('spine',-.10+br);this.rot('head',-.14,Math.sin(S*.7)*.12)}
  else if(m==='drum'){const w=Math.sin(S*6.5);this.arm('L',[-.3,-1,-.38],[.3,.05+w*.22,-1]);this.arm('R',[-.34,-.95,-.42],[.2,.14-w*.26,-1]);this.rot('spine',-.08);this.rot('head',-.03+Math.abs(w)*.04,Math.sin(S)*.15)}
  else rest();
  // 몸짓과 간식: 서 있어도 앉아 있어도 겹쳐서 한다
  const e=this.em;if(e){const q=t-(e.t0??(e.t0=t));if(q>e.d||m==='walk'||q<0){this.em=null;this.hold(null)}else{const w=Math.sin(q*11),free=!sit;
   if(e.k==='wave'){this.arm('R',[-.62,.42,-.14],[-.18+w*.5,1,-.12]);this.rot('head',.02,-.08,w*.03)}
   else if(e.k==='clap'){const c=Math.abs(Math.sin(q*9.5));for(const a of['L','R'])this.arm(a,[-.26,-.62,-.62],[.16+.42*c,.42,-1]);this.rot('head',.05+c*.03)}
   else if(e.k==='bow'){const b=sm(0,.6,q)*(1-sm(1.6,2.5,q));if(free){this.rot('spine',-.78*b);this.rot('neck',-.18*b)}else this.rot('spine',-.4*b);this.rot('head',-.3*b);this.arm('L',[-.12,-1,-.02],[.05,-1,-.16]);this.arm('R',[-.12,-1,-.02],[.05,-1,-.16])}
   else if(e.k==='praise'){for(const a of['L','R'])this.arm(a,[-.52,.6+Math.sin(q*2+(a==='L'?0:1))*.06,-.4],[-.12,1,-.1]);this.rot('head',.2);this.rot('spine',.03,Math.sin(q*2)*.07,Math.sin(q*2)*.05)}
   else if(e.k==='dance'){const b=q*7.4,c=Math.sin(b),z=Math.sin(b/2);if(free){const k=.24+.2*Math.abs(c);this.rot('thL',k,.05);this.rot('thR',k,-.05);this.rot('knL',-2*k);this.rot('knR',-2*k);this.rot('anL',k);this.rot('anR',k);drop=.02+.05*Math.abs(c);this.rot('hip',0,z*.4,c*.06)}this.rot('spine',-.04,z*.3,c*.1);this.rot('head',.03,-z*.3,-c*.08);this.arm('L',[-.6,z>0?.6:-.55,-.35],[z>0?-.1:.5,z>0?1:.3,-.6]);this.arm('R',[-.6,z>0?-.55:.6,-.35],[z>0?.5:-.1,z>0?.3:1,-.6])}
   else if(e.k==='jump'&&free){const u=(q%.72)/.72,a=Math.sin(Math.PI*u),c=1-sm(0,.22,u)+sm(.8,1,u);hy=Math.max(0,a-.12)*.42;this.rot('thL',.5*c);this.rot('thR',.5*c);this.rot('knL',-1*c);this.rot('knR',-1*c);this.rot('anL',.5*c);this.rot('anR',.5*c);drop=.09*c;for(const x of['L','R'])this.arm(x,[-.45,.9*a-.4,-.25],[-.15,1.2*a-.3,-.2])}
   else if(e.k==='eat'){const u=(q%1.75)/1.75,g=sm(.05,.38,u)*(1-sm(.66,.95,u));this.arm('R',[-.2,-.86+.1*g,-.5-.1*g],[.34+.16*g,-.12+1.02*g,-1+.42*g]);this.rot('head',-.10*g+.03+(u>.45&&u<.95?Math.sin(q*16)*.022:0),-.06*g);this.rot('spine',-.04*g+br,0);if(!sit)this.arm('L',[-.16,-1,.02],[-.02,-1,-.2])}}}
  const k=snap||this.first?1:1-Math.pow(.0008,dt*(m==='walk'?2.4:this.em?2.6:1.3));if(this.held&&this.em){const q=t-this.em.t0;this.held.scale.setScalar(q>this.em.d-1?.001:1-.62*Math.min(1,q/(this.em.d-1)))}this.first=false;
  if(mid){const D=sm(.14,.84,u),B=Math.sin(Math.PI*Math.min(1,D*.98+.01)),th=TH*D,ps=.30*B+.02*D,le=sm(0,.36,u)*(1-sm(.70,1,u)),rc=sm(.05,.4,u)*(1-sm(.74,.97,u));
   // 몸을 앞으로 숙이고, 손으로 방석을 짚으며 내려앉은 뒤 허리를 편다
   this.rot('hip',0,0,0);this.rot('thL',th,.07*D);this.rot('thR',th,-.07*D);this.rot('knL',-(th+ps));this.rot('knR',-(th+ps));this.rot('anL',ps);this.rot('anR',ps);this.rot('spine',-.05*D-.72*le);this.rot('neck',.20*le);this.rot('head',.16*le-.02,.0);
   const mx=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),q=u>.6?sm(.74,1,u):0,U=mx([-.16,-1,.02],[-.30,-1,.34],rc),F0=mx([-.10,-1,-.13],[-.10,-1,-.02],rc);const UA=mx(U,[-.18,-1,-.18],q),FA=mx(F0,[.06,-.62,-1],q);this.arm('L',UA,FA);this.arm('R',UA,FA);
   for(const n of meta.bones)this.b[n].quaternion.slerp(this.t[n],/^(th|kn|an)/.test(n)?1:1-Math.pow(.0008,dt*2.6));hz=-(L1*Math.sin(TH)-(L1*Math.sin(th)-L2*Math.sin(ps)));this.drop=L1+L2-(L1*Math.cos(th)+L2*Math.cos(ps))}
  else{for(const n of meta.bones)this.b[n].quaternion.slerp(this.t[n],k);this.drop+=(drop-this.drop)*k;
   // 다 일어서면 발이 있던 자리가 새 자리다
   if(was>0&&u===0){const o=SIT_BACK*(this.L.s||1);this.g.position.x-=Math.sin(this.g.rotation.y)*o;this.g.position.z-=Math.cos(this.g.rotation.y)*o;this.drop=0}}
  this.b.hip.position.y=J.hip[1]-this.drop+hy;this.b.hip.position.z=J.hip[2]+hz;this.shadow.position.z=mid?hz*.6:0;
  const bl=(S*.29)%1;this.u.look.value.x=m==='pray'||m==='worship'||m==='mic1'?1:bl>.965?1:0;this.u.look.value.y=Math.sin(S*.5)*.6;this.u.look.value.w=m==='mic'||m==='mic1'?.35+.35*Math.sin(S*4.4)*Math.sin(S*1.9):m==='talk'?.25+.25*Math.sin(S*7)*Math.sin(S*1.3):0;this.shadow.scale.set(sit?.95:.85,1,sit?1.0:.7)}
}
export{shGeo,shadowMat};
