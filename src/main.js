import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {buildAntioch,buildDamascus,guitar} from './halls.js';
import {Builder,MATS,GLOW,ccyl} from './builder.js';
import {lit,U,probeTex,RANGE} from './light.js';
import {Fig,lookFor,SIT_BACK,shGeo,shadowMat} from './people.js';
import {buildCafe,PLACES,HIDE} from './cafe.js';
import {setupPlay} from './play.js';
import {goodG} from './games.js';
import {TEX,BAKE} from './assets.js';
(async()=>{
const loadEl=document.getElementById('load'),say=t=>{if(loadEl)loadEl.textContent=t};
const AN={x:0,z:0},DM={x:200,z:0};
const ROOMS=[
 {id:'chest',area:'보물찾기',name:'보물함',x:AN.x+PLACES.chest[0],z:AN.z+PLACES.chest[1],r:1.55,desc:'말씀 두루마리 일곱 개를 다 찾으면 열려요.',act:[['보물함 보기','chest']]},
 {id:'antioch',area:'보물찾기',name:'보물찾기',x:AN.x,z:AN.z+2,r:7,desc:'CH+ 주일예배를 드리는 예배당이에요. 매주 일요일 오후 5시 30분.',link:true},
 {id:'toDM',area:'보물찾기',name:'3층 카페 가는 문',x:AN.x-12,z:AN.z+10.6,r:1.8,desc:'3층 카페로 가요.',go:[['3층 카페로','dm']]},
 {id:'arcade',area:'3층 카페',name:'오락기',x:DM.x+19.6,z:PLACES.arcade[1],r:1.9,desc:'블록을 쌓아 줄을 채워요.',act:[['블록 쌓기','block']]},
 {id:'games',area:'3층 카페',name:'게임 자리',x:DM.x+18.2,z:.6,r:5.6,desc:'앉아서 함께 두거나, 혼자면 컴퓨터와 둬요.',act:[['오목','omok'],['뒤집기','rev'],['짝 맞추기','pair'],['블록 쌓기','block']]},
 {id:'pray',area:'3층 카페',name:'중보기도함',x:DM.x+18.8,z:PLACES.pray[1],r:2.5,desc:'기도제목을 적어 넣어 주세요.',act:[['중보기도함 열기','pray']]},
 {id:'snack',area:'3층 카페',name:'간식부스',x:DM.x+PLACES.snack[0]+1.6,z:PLACES.snack[1],r:2.3,desc:'따뜻한 간식을 골라 드세요.',act:[['간식 고르기','snack']]},
 {id:'cards',area:'3층 카페',name:'나눔 카드',x:DM.x+PLACES.cards[0],z:PLACES.cards[1]-.6,r:1.5,desc:'한 장 뽑아 순원들과 이야기해요.',act:[['카드 뽑기','cards']]},
 {id:'toAN',area:'3층 카페',name:'보물찾기 가는 문',x:DM.x+18,z:DM.z+16,r:1.8,desc:'2층 보물찾기로 가요.',go:[['보물찾기로','an']]},
 {id:'damascus',area:'3층 카페',name:'3층 카페',x:DM.x,z:DM.z-2,r:matchMedia('(pointer: coarse)').matches?7:15,desc:'주일 순모임, 평일 새벽 대학로 홀리스타, A/S 기도회를 드리는 곳이에요.',link:true,act:[['게임하기','togames'],['중보기도함','topray'],['간식부스','tosnack']]}
];
const SPOTS={dm:[DM.x+16.2,DM.z+14.7,1.32],an:[AN.x-10.4,AN.z+9,-.55]};
const store={get(k){try{return localStorage.getItem(k)||''}catch(e){return ''}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const okLink=u=>/^https:\/\/[^\s"'<>]+$/i.test(u);

const LINKS={};window.__LINKS=LINKS;const getLink=id=>LINKS[id]||store.get('edu-'+id);
document.getElementById('rooms').innerHTML=ROOMS.filter(r=>r.link).map(r=>`<div class="room"><span class="fl">${r.area==='보물찾기'?'2층':'3층'}</span><h3>${r.name}</h3><p>${r.desc}</p><label for="ln-${r.id}">모임 링크 (https로 시작)</label><input id="ln-${r.id}" type="url" inputmode="url" placeholder="https://zoom.us/j/..." value="${esc(store.get('edu-'+r.id))}"></div>`).join('');
let cur=null;
let saveT=null;document.querySelectorAll('.rooms input').forEach(i=>i.addEventListener('input',()=>{const id=i.id.slice(3);const v=i.value.trim();store.set('edu-'+id,v);LINKS[id]=v;cur=null;lastArea='';clearTimeout(saveT);saveT=setTimeout(()=>{if(window.__db){const o={};document.querySelectorAll('.rooms input').forEach(x=>{o[x.id.slice(3)]=x.value.trim()});window.__db.doc('config/links').set(o).then(()=>{document.getElementById('savenote').textContent='저장했어요. 들어오는 모두에게 같은 링크가 보여요.'}).catch(()=>{document.getElementById('savenote').textContent='저장하지 못했어요. 편집 권한이 있는지 확인해 주세요.'})}},700)}));

const stage=document.getElementById('stage'),zoneEl=document.getElementById('zone'),floorEl=document.getElementById('floor');
const phone=matchMedia('(pointer: coarse)').matches||Math.min(innerWidth,innerHeight)<600;
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
if(!renderer.capabilities.isWebGL2){say('이 기기의 브라우저는 3D를 열 수 없어요. 브라우저를 새 버전으로 올려 주세요.');return}
let PR=Math.min(devicePixelRatio||1,phone?1.6:1.5);renderer.setPixelRatio(PR);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.NoToneMapping;
stage.prepend(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();const d=document.createElement('div');d.id='load';d.textContent='화면이 잠시 멈췄어요. 새로고침해 주세요.';stage.append(d)});
const scene=new T.Scene();scene.background=new T.Color(0x050506);const camera=new T.PerspectiveCamera(56,1,.08,90);
// ---------- 그림 불러오기 ----------
const IMG={};{const ks=Object.keys(TEX);let n=0;await Promise.all(ks.map(async k=>{const im=new Image();im.src=TEX[k];try{await im.decode()}catch(e){await new Promise(r=>{if(im.complete)r();else{im.onload=im.onerror=r}})}IMG[k]=im;say('3D 공간을 불러오는 중… '+Math.round(++n/ks.length*70)+'%')}))}
const pause=()=>new Promise(r=>setTimeout(r,0));await pause();
const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy()),texC={};
function tex(k,srgb=true,wrap=true){const id=k+srgb;if(texC[id])return texC[id];const t=new T.Texture(IMG[k]);t.wrapS=t.wrapT=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;t.anisotropy=aniso;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return texC[id]=t}
// 높이 그림에서 요철(법선)을 만든다
function nrm(k,str){const id='n:'+k+str;if(texC[id])return texC[id];const im=IMG[k],w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const s=g.getImageData(0,0,w,h).data,d=new Uint8Array(w*h*4);const q=str*w/512*2.2/255;for(let y=0;y<h;y++){const y0=((y+h-1)%h)*w,y1=((y+1)%h)*w,yy=y*w;for(let x=0;x<w;x++){const dx=(s[(yy+(x+w-1)%w)*4]-s[(yy+(x+1)%w)*4])*q,dy=(s[(y1+x)*4]-s[(y0+x)*4])*q,l=1/Math.sqrt(dx*dx+dy*dy+1),o=((h-1-y)*w+x)*4;d[o]=(dx*l*.5+.5)*255;d[o+1]=(dy*l*.5+.5)*255;d[o+2]=(l*.5+.5)*255;d[o+3]=255}}const t=new T.DataTexture(d,w,h,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return texC[id]=t}
const camT=window.__camT=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=576;c.getContext('2d').fillRect(0,0,1024,576);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;return t})();
const mats={};
function material(k,mode,hall){const id=k+'|'+mode+(mode==='lm'?hall.name:'');if(mats[id])return mats[id];const d=MATS[k],o={color:d.color??0xffffff,roughness:d.rough??.7,metalness:d.metal||0};if(d.map)o.map=tex(d.map,true,!d.fit);if(d.h){o.normalMap=nrm(d.h,d.hs||1)}if(d.rmap)o.roughnessMap=tex(d.rmap,false);if(d.self){o.emissive=0xffffff;o.emissiveMap=o.map;o.emissiveIntensity=d.self}if(d.acr){o.transparent=true;o.opacity=.17;o.depthWrite=false;o.side=T.DoubleSide}
 return mats[id]=lit(new T.MeshStandardMaterial(o),mode,{lm:mode==='lm'?hall.lm:null,key:(d.map?'m':'')+(d.h?'n':'')})}
const range2=new Float32Array(256);for(let i=0;i<256;i++)range2[i]=i/255;
const coneMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:'attribute vec3 col;varying vec3 c,n,v;varying float t;void main(){c=col;t=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 c,n,v;varying float t;void main(){float f=abs(dot(normalize(n),normalize(v)));float a=pow(clamp(f,0.,1.),2.4)*pow(clamp(t,0.,1.),1.7)*smoothstep(0.,.5,length(v)*.4);gl_FragColor=vec4(max(c,vec3(0.))*a,1.);}'});
const people=[];
async function mount(b,bk,ox){b.pack();const g=new T.Group();g.position.x=ox;const hall={name:b.name,g,b};
 hall.lm=new T.Texture(IMG['lm_'+b.name]);hall.lm.minFilter=hall.lm.magFilter=T.LinearFilter;hall.lm.generateMipmaps=false;hall.lm.needsUpdate=true;
 for(const k in b.lm){const m=new T.Mesh(b.lmGeo(k),material(k,'lm',hall));g.add(m)}
 let off=0;for(const k in b.pr){const p=b.pr[k],n=p.p.length/3,geo=Builder.geo(p);geo.setAttribute('irr',new T.BufferAttribute(bk.vx.subarray(off,off+n*3),3,true));off+=n*3;const m=new T.Mesh(geo,material(k,'v',hall));if(MATS[k].acr)m.renderOrder=3;g.add(m)}
 if(off!==bk.vx.length)console.error('구운 빛과 모형 수가 다름',b.name,off,bk.vx.length);
 for(const k in b.glow){const d=GLOW[k],map=k==='screen'?camT:IMG[d.map||k]?tex(d.map||k,true,false):null;const m=new T.MeshBasicMaterial({color:k==='neon'?new T.Color(2.6,3.1,6.5):map?new T.Color(d.vis,d.vis,d.vis):new T.Color(d.em).multiplyScalar(d.vis),map,side:map?T.FrontSide:T.DoubleSide});if(k==='neon'){m.blending=T.AdditiveBlending;m.transparent=true;m.depthWrite=false}g.add(new T.Mesh(Builder.geo(b.glow[k]),m))}
 hall.inst={};for(const n in b.inst){const{parts,list}=b.inst[n];const mm=list.map(q=>b.mtx(q[0],q[1],q[2],0,q[3]||0,0));hall.inst[n]=parts.map(([mk,geo])=>{const P=geo.attributes.position,N=geo.attributes.normal,ao=new Float32Array(P.count);for(let i=0;i<P.count;i++)ao[i]=Math.min(1,.42+P.getY(i)*1.05)*(N.getY(i)<-.4?.55:1);geo.setAttribute('ao',new T.BufferAttribute(ao,1));const im=new T.InstancedMesh(geo,material(mk,'probe',hall),list.length);mm.forEach((m,i)=>im.setMatrixAt(i,m));im.instanceMatrix.needsUpdate=true;g.add(im);return im})}
 {const gs=[];const V=new T.Vector3(0,-1,0);b.cones.forEach(c=>{const g0=new T.CylinderGeometry(.05,.05+c.len*Math.tan(.30),c.len,28,1,true);g0.translate(0,-c.len/2,0);const m=new T.Matrix4().compose(c.p,new T.Quaternion().setFromUnitVectors(V,c.d),new T.Vector3(1,1,1));g0.applyMatrix4(m);gs.push([g0,new T.Color(c.color).multiplyScalar(c.a)])});if(gs.length){const P=[],N=[],UV=[],C=[],I=[];gs.forEach(([q,c])=>{const k=P.length/3;P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);UV.push(...q.attributes.uv.array);for(let i=0;i<q.attributes.position.count;i++)C.push(c.r,c.g,c.b);for(const i of q.index.array)I.push(k+i)});const q=new T.BufferGeometry();[['position',P,3],['normal',N,3],['uv',UV,2],['col',C,3]].forEach(([n,a,s])=>q.setAttribute(n,new T.Float32BufferAttribute(a,s)));q.setIndex(I);const m=new T.Mesh(q,coneMat);m.renderOrder=4;g.add(m)}}
 const pt=probeTex(bk.pb,b.probe.n),pr=b.probe;hall.use=()=>{U.tP0.value=pt[0];U.tP1.value=pt[1];U.pMin.value.set(pr.o[0]-pr.s[0]/2+ox,pr.o[1]-pr.s[1]/2,pr.o[2]-pr.s[2]/2);U.pSize.value.set(pr.n[0]*pr.s[0],pr.n[1]*pr.s[1],pr.n[2]*pr.s[2]);U.bMin.value.set(b.bounds.x0+ox,b.bounds.y0,b.bounds.z0);U.bMax.value.set(b.bounds.x1+ox,b.bounds.y1,b.bounds.z1);U.bPos.value.set(b.eye[0]+ox,b.eye[1],b.eye[2]);U.gain.value=b.gain||1;if(hall.env)scene.environment=hall.env};
 scene.add(g);await pause();return hall}
say('3D 공간을 불러오는 중… 78%');await pause();
const hA=await mount(buildAntioch(),BAKE.an,AN.x);say('3D 공간을 불러오는 중… 86%');await pause();
const hD=await mount(buildDamascus(),BAKE.dm,DM.x);say('3D 공간을 불러오는 중… 93%');await pause();
const SEATS=hA.b.SEATS,TABLES=hD.b.TABLES;const solids=[...hA.b.solids,...hD.b.solids.map(s=>({...s,x0:s.x0+DM.x,x1:s.x1+DM.x}))];
const cafe=buildCafe({hA,hD,material,shadow:{geo:shGeo,mat:shadowMat}});solids.push(...cafe.solids.map(s=>s.an?s:{...s,x0:s.x0+DM.x,x1:s.x1+DM.x}));cafe.lamps.forEach((l,i)=>{U.lampP.value[i].set(l.p[0]+DM.x,l.p[1],l.p[2],l.p[3]);U.lampC.value[i].set(l.c.r,l.c.g,l.c.b)});{const u=hD.use;hD.use=()=>{u();U.nLamp.value=9}}{const u=hA.use;hA.use=()=>{u();U.nLamp.value=0}}window.__stage=hA.b.stage;window.__seat={parts:hA.inst.fold,SEATS,rowZ0:hA.b.rowZ0};const taken=new Set([3,16,40,58,77,95,121]);
// ---------- 사람 ----------
const seatKey={};function npc(h,x,y,z,ry,mode,look,o={}){const f=new Fig({...lookFor(look),...o});f.mode=mode;f.seed=look*3.7+1;f.g.position.set(x,y,z);f.g.rotation.y=ry;h.g.add(f.g);people.push(f);f.hall=h;return f}
const gear=(f,bone,build,pos,q)=>{const b=new Builder('g');build(b);const g=new T.Group();for(const k in b.pr){const geo=Builder.geo(b.pr[k]);geo.setAttribute('ao',new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1),1));const m=new T.Mesh(geo,material(k,'probe',f.hall));m.castShadow=true;m.frustumCulled=false;g.add(m)}g.position.set(...pos);g.quaternion.copy(q);f.b[bone].add(g)};
const micIn=f=>gear(f,'elR',b=>{b.cyl('blk',.012,.016,.16,0,0,0,12);b.prop('alu',new T.SphereGeometry(.026,14,10),0,.095,0)},[.185,-.225,-.02],new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.25,-.45,-.95).normalize()));
const sitAt=(h,x,z,ry,mode,look,y=0)=>npc(h,x+Math.sin(ry)*(h===hA?.075:.05),y,z+Math.cos(ry)*(h===hA?.075:.05),ry,mode,look);
[[3,'sit'],[16,'pray'],[40,'sit'],[58,'sit'],[77,'pray'],[95,'sit'],[121,'sit']].forEach(([i,m],k)=>sitAt(hA,SEATS[i][0],SEATS[i][1],0,m,[1,3,5,7,4,6,9][k]));
micIn(npc(hA,-2.5,.6,-7.75,Math.PI,'mic1',1+13,{top:0xf1e9dc,bot:0x6e5a49,hair:0x2a1a14,skin:0xf6d7bd}));
{const f=npc(hA,2.4,.6,-7.85,Math.PI-.12,'guitar',3+13*2,{top:0xeef0f2,bot:0x31405e,glasses:false});const m=new T.Matrix4().makeBasis(...(()=>{const Y=new T.Vector3(-.92,.38,-.06).normalize(),Z=new T.Vector3(0,.06,-1).normalize(),X=Y.clone().cross(Z).normalize();Z.copy(X).cross(Y);return[X,Y,Z]})());gear(f,'spine',b=>guitar(b,0,-.42,0,0,'guitar',0,false),[.08,-.03,-.165],new T.Quaternion().setFromRotationMatrix(m))}
{const d=hA.b.drum;npc(hA,d[0],.6+.03,d[2]+.02,Math.PI,'drum',7+13,{top:0x3e4a63})}
npc(hA,6.3,.0,13.35,0,'keys',11);
{const near=(x,z)=>{let b=null,bd=9;for(const n of['tolix','stool'])for(const q of hD.b.inst[n].list){const d=Math.hypot(q[0]-x,q[2]-z);if(d<bd){bd=d;b=q}}return b};[[1,0,'talk',5],[1,1,'sit',1],[6,0,'sit',4],[6,1,'talk',11],[9,0,'talk',6],[9,1,'sit',10]].forEach(([t,s,m,l])=>{const q=TABLES[t]&&near(TABLES[t][0],TABLES[t][1]+(s?.92:-.92));if(q)sitAt(hD,q[0],q[2],q[3],m,l+13)})}
npc(hD,-10,.45,-14.35,Math.PI,'sit',4+26);npc(hD,-5.6,.45,-14.35,Math.PI+.2,'talk',8+26);micIn(npc(hD,-17.6,.4,1.5,-Math.PI/2,'mic',2+13));
npc(hD,PLACES.snack[0]-.95,0,PLACES.snack[1]+.35,-Math.PI/2,'idle',9+26,{o:'knit',top:0xc8402f,bot:0x2b2a30,inner:0xffffff,s:1});
const meF=window.__meF=new Fig({o:'hoodie',hr:'fringe',skin:0xf3cfb0,hair:0x1c1311,top:0xff7a3d,bot:0x2c3850,shoe:0xf1eee6,inner:0xffffff,s:1});const me=meF.g;scene.add(me);
// ---------- 움직이는 그림자 ----------
const sun=new T.DirectionalLight(0xffffff,0);sun.castShadow=true;sun.shadow.mapSize.set(phone?768:1024,phone?768:1024);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.5,far:14});sun.shadow.radius=5;sun.shadow.bias=-.002;sun.shadow.normalBias=.02;scene.add(sun,sun.target);
{const sm=new T.ShadowMaterial({opacity:.42,depthWrite:false});const pl=(g,w,d,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),sm);m.position.set(x,y,z);m.receiveShadow=true;m.renderOrder=2;g.add(m)};pl(hA.g,34,18.4,0,.008,2.8);{const s=new T.Shape();hA.b.stage.oct.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));const m=new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI/2),sm);m.position.y=.608;m.receiveShadow=true;m.renderOrder=2;hA.g.add(m)}pl(hD.g,37.6,32,2.2,.008,2);pl(hD.g,4.4,30,-18.8,.408,-1)}
// 문 앞 바닥 표시
const markers=[];{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);for(let i=0;i<3;i++){g.strokeStyle=`rgba(255,255,255,${[.9,.25,.12][i]})`;g.lineWidth=[5,16,34][i];g.beginPath();g.arc(0,0,94,0,7);g.stroke()}const t=new T.CanvasTexture(c);ROOMS.filter(r=>r.go).forEach(r=>{const m=new T.Mesh(new T.PlaneGeometry(1.9,1.9).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:t,color:new T.Color(.5,1.0,1.7),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.position.set(r.x,.02,r.z);m.renderOrder=3;scene.add(m);markers.push(m)})}
// ---------- 반사: 홀을 직접 찍어 만든다 ----------
{const pm=new T.PMREMGenerator(renderer);const tmp=new T.Scene();tmp.background=new T.Color(.25,.2,.16);scene.environment=pm.fromScene(tmp).texture;const rt=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType});const cc=new T.CubeCamera(.1,80,rt);scene.add(cc);me.visible=false;for(const[h,o]of[[hA,hD],[hD,hA]]){h.g.visible=true;o.g.visible=false;h.use();cc.position.copy(U.bPos.value);cc.update(renderer,scene);h.env=pm.fromCubemap(rt.texture).texture;await pause()}scene.remove(cc);rt.dispose();pm.dispose();me.visible=true}
let hallNow=null;const setHall=h=>{if(hallNow===h)return;hallNow=h;hA.g.visible=h===hA;hD.g.visible=h===hD;h.use();markers[0].visible=h===hA;markers[1].visible=h===hD};
// ---------- 화면 마무리: 계단 현상 줄이기, 은은한 빛 번짐, 색 보정 ----------
const composer=new EffectComposer(renderer,new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType}));composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new T.Vector2(256,256),.22,.55,1.15);composer.addPass(bloom);
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},ex:{value:1}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float t,ex;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+t)*43758.5);}
vec3 tm(vec3 x){x=max(vec3(0.),x);x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);return mix(1.055*pow(x,vec3(1./2.4))-.055,x*12.92,step(x,vec3(.0031308)));}
void main(){vec2 d=vUv-.5;vec3 c=texture2D(tDiffuse,vUv).rgb*ex;c*=1.-dot(d,d)*.62;float m=max(c.r,max(c.g,c.b));vec3 a=tm(c);float l=dot(a,vec3(.3,.59,.11));a=mix(vec3(l),a,1.04);a=mix(a,a*vec3(.95,.985,1.06),(1.-smoothstep(0.,.35,l))*.8);a+=(h(vUv*913.)-.5)*.016;gl_FragColor=vec4(a,1.);}`});composer.addPass(grade);
// ---------- 조작 ----------
const keys={};let stageVisible=true;
new IntersectionObserver(es=>{stageVisible=es[0].isIntersecting}).observe(stage);
const typing=()=>/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||'');
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&!typing()&&!window.__modal){keys[k]=1;if(stageVisible)e.preventDefault()}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const pad={};
document.querySelectorAll('.pad button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();pad[k]=1},off=()=>{pad[k]=0};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off)});
let yaw=0,pitch=.2,drag=null;
const cv=renderer.domElement;
// 왼쪽 단추를 누른 채 끌 때만 돈다. 뗀 신호를 놓쳐도(다른 창, 오른쪽 메뉴, 앱 안 화면) 다음 움직임에서 알아채고 놓는다.
const ray=new T.Raycaster(),ndc=new T.Vector2();let tapAt=0,farAt=-1e9;
const aim=(x,y,parts)=>{const r=cv.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);return ray.intersectObjects(parts,true)[0]};
function tap(x,y){if(performance.now()-tapAt<350)return;tapAt=performance.now();if(window.__sitting||act||window.__modal)return;if(hallNow===hA){const h=aim(x,y,window.__seat.parts),q=window.__tapHall(x,y,aim);if(q&&!(h&&h.distance<q.d))q.go();else if(h&&h.instanceId!=null)window.__sit(h.instanceId)}else window.__tapCafe&&window.__tapCafe(x,y,aim)}
function drop(e,cancel){const d=drag;drag=null;cv.style.cursor='';if(d&&d.far)farAt=performance.now();if(!d||cancel||d.far)return;tap(d.x0,d.y0)}
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0){drag=null;return}drag={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,far:false};try{cv.setPointerCapture(e.pointerId)}catch(x){}});
let hovT=0;addEventListener('pointermove',e=>{if(!drag){if(e.target===cv&&e.pointerType==='mouse'&&performance.now()-hovT>90&&!window.__sitting&&!act){hovT=performance.now();cv.style.cursor=aim(e.clientX,e.clientY,hallNow===hA?[...window.__seat.parts,cafe.chest]:cafe.hits)?'pointer':''}return}if(e.pointerId!==drag.id)return;if(e.pointerType==='mouse'&&!(e.buttons&1)){drop(e);return}if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>7)drag.far=true;if(drag.far){yaw-=(e.clientX-drag.x)*.006;pitch=Math.min(.5,Math.max(-.12,pitch+(e.clientY-drag.y)*.004))}drag.x=e.clientX;drag.y=e.clientY});
for(const n of['pointerup','mouseup'])addEventListener(n,e=>{if(drag&&(e.pointerId==null||e.pointerId===drag.id))drop(e)},true);
cv.addEventListener('click',e=>{if(!drag&&performance.now()-farAt>400)tap(e.clientX,e.clientY)});
for(const[o,n]of[[window,'pointercancel'],[window,'blur'],[cv,'contextmenu'],[cv,'lostpointercapture']])o.addEventListener(n,e=>{if(n!=='lostpointercapture')drop(e,true)});
const sitBtn=document.getElementById('sitbtn');let sitNear=-1,sitT=0;
function seatHint(t){if(t-sitT<.15&&t>=sitT)return;sitT=t;let b=-1;if(hallNow===hA&&!act&&!window.__sitting&&me.position.y<.3){let d=1.9;SEATS.forEach((q,i)=>{const e=Math.hypot(q[0]-me.position.x,q[1]-me.position.z);if(e<d&&free(i)){d=e;b=i}})}if(b!==sitNear){sitNear=b;sitBtn.hidden=b<0}}
sitBtn.addEventListener('click',()=>{if(sitNear>=0){const i=sitNear;sitNear=-1;sitBtn.hidden=true;window.__sit(i)}});
addEventListener('keydown',e=>{if(e.repeat||typing()||e.metaKey||e.ctrlKey||e.altKey||window.__modal)return;if(e.code==='KeyE'){if(window.__sitting)window.__stand();else sitBtn.click()}});
// 의자에 앉기: 통로로 걸어가 의자 앞에서 돌아서고, 천천히 앉은 다음 앉은 눈높이로 옮겨 간다
let act=null;const ui=on=>{document.getElementById('seatbar').hidden=!on;document.getElementById('slideview').hidden=!on};
const free=i=>{const q=SEATS[i];if(taken.has(i))return false;for(const o of(window.__others||new Map()).values())if(o.sit&&o.h==='a'&&Math.hypot(o.tx-q[0],o.tz-q[1])<.35)return false;return true};
const lane=i=>{const q=SEATS[i],B=hA.b.blocks,k=B.findIndex(b=>q[0]>b[0]&&q[0]<b[1]),b=B[k],l=k?(B[k-1][1]+b[0])/2:b[0]-.45,r=k<3?(b[1]+B[k+1][0])/2:b[1]+.45;return q[0]-l<r-q[0]?l:r};
window.__sit=i=>{let q=SEATS[i];if(!q||act||window.__sitting)return;if(!free(i)){let b=-1,d=9;SEATS.forEach((p,k)=>{const e=Math.hypot(p[0]-q[0],p[1]-q[1]);if(e<d&&free(k)){d=e;b=k}});if(b<0)return;i=b;q=SEATS[i]}
 const z0=hA.b.rowZ0-.8,z1=hA.b.rowZ0+6.4,ax=lane(i),lz=q[1]-.52,off=SIT_BACK,P=[[me.position.x,me.position.z]];if(me.position.y>.3)P[0]=[ax,z0];else if(P[0][1]>z0&&P[0][1]<z1&&Math.abs(P[0][0]-ax)>.5)P.push([P[0][0],z1],[ax,z1]);else if(P[0][1]>=z1)P.push([ax,z1]);else if(P[0][1]<=z0)P.push([ax,z0]);P.push([ax,lz],[q[0],lz],[q[0],q[1]+.075-off]);
 let len=0;for(let k=1;k<P.length;k++)len+=Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]);
 // 너무 멀면 가까운 데서부터 걷는다
 while(len>13&&P.length>3){const a=P[0],b=P[1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),cut=len-13;if(d>cut){a[0]+=(b[0]-a[0])*cut/d;a[1]+=(b[1]-a[1])*cut/d;len=13}else{P.shift();len-=d}}
 me.visible=true;act={k:'go',i,q,P,n:1,sp:Math.min(5.2,Math.max(3.1,len/2.4)),ax,lz,t:0};me.position.x=P[0][0];me.position.z=P[0][1];if(reduce){me.position.x=q[0];me.position.z=q[1]+.075;me.rotation.y=0;window.__sitting={i};meF.mode='sit';meF.sp=1;settle()}};
function settle(){if(act&&act.cafe){const a=act;act=null;meF.sp=1;window.__onSat(a.cafe,a.seat);return}act=null;me.visible=false;me.position.set(act_q()[0],0,act_q()[1]+.075);me.rotation.y=0;yaw=0;pitch=.2;ui(true);const sz=document.getElementById('seatzoom'),L=getLink('antioch');if(okLink(L)){sz.href=L;sz.hidden=false}else sz.hidden=true;window.__hook&&window.__hook('sit')}
const act_q=()=>SEATS[window.__sitting.i];
// 카페 게임 자리에 앉기
function sitCafe(id,n){const Q=cafe.seats[id]&&cafe.seats[id][n];if(!Q||act||window.__sitting)return false;const x=Q[0]+DM.x,z=Q[1],ry=Q[2],bx=Math.sin(ry),bz=Math.cos(ry),S=[x+bx*.05,z+bz*.05],lz=S[1]-bz*SIT_BACK,ax=DM.x+17.3,p=me.position;meF.em=null;meF.hold(null);
 if(p.x<DM.x+15.4||p.x>DM.x+18||Math.abs(p.z-lz)>4.5){p.set(DM.x+16.3,0,lz+(p.z>lz?1.4:-1.4));snap=true}const P=[[p.x,p.z],[ax,lz],[S[0]-bx*SIT_BACK,lz]];act={k:'go',q:[x,z],S,ry,P,n:1,sp:2.7,ax,lz,t:0,cafe:id,seat:n};if(reduce){p.set(S[0],0,S[1]);me.rotation.y=ry;window.__sitting={i:-1,cafe:id,a:act};meF.mode='sit';meF.sp=1;settle()}return true}
window.__stand=now=>{if(now&&act&&!window.__sitting&&act.k!=='go'){act=null;meF.sp=0;meF.mode='idle';return}const C=window.__sitting&&window.__sitting.cafe&&window.__sitting.a;if(C){window.__sitting=null;play.hide(true);meF.mode='idle';if(now){act=null;meF.sp=0;me.position.set(C.ax,0,C.lz)}else act={k:'up',q:C.q,ry:C.ry,ax:C.ax,lz:C.lz,t:0,cafeUp:1};return}if(act&&act.k==='go'){act=now?null:{...act,k:'out',P:[[me.position.x,me.position.z],[act.ax,me.position.z>act.lz+.6?me.position.z:act.lz]],n:1,sp:4};return}if(!window.__sitting)return;const i=window.__sitting.i,q=SEATS[i];window.__sitting=null;me.visible=true;ui(false);meF.mode='idle';if(now){act=null;meF.sp=0;me.position.set(lane(i),0,q[1]-.52)}else act={k:'up',i,q,ax:lane(i),lz:q[1]-.52,t:0};window.__hook&&window.__hook('stand')};
function stroll(dt){const a=act,p=me.position;a.t+=dt;const face=(w,r)=>{let d=w-me.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));me.rotation.y+=d*(1-Math.exp(-dt*r));return Math.abs(d)};
 if(a.k==='go'||a.k==='out'){let m=a.sp*dt;while(m>0&&a.n<a.P.length){const[tx,tz]=a.P[a.n],dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),last=a.k==='go'&&a.n===a.P.length-1;if(last){m=Math.min(m,1.1*dt)}if(d<=m){p.x=tx;p.z=tz;m-=d;a.n++}else{p.x+=dx/d*m;p.z+=dz/d*m;m=0}if(d>.01)last?face(a.ry||0,9):face(Math.atan2(-dx,-dz),14)}
  if(a.n<a.P.length){walkT+=dt*(a.sp*2.2);return a.n<a.P.length-1||a.k==='out'?'walk':'idle'}
  if(a.k==='out'){act=null;return'idle'}a.k='turn';a.t=0;return'idle'}
 if(a.k==='turn'){if(face(a.ry||0,11)<.03||a.t>.9){me.rotation.y=a.ry||0;a.k='sit';a.t=0;window.__sitting=a.cafe?{i:-1,cafe:a.cafe,a}:{i:a.i};p.x=a.S?a.S[0]:a.q[0];p.z=a.S?a.S[1]:a.q[1]+.075;meF.sp=1e-6;return'sit'}return'idle'}
 if(a.k==='sit'){if(meF.sp>=1&&(a.w=(a.w||0)+dt)>.65)settle();return'sit'}
 if(a.k==='up'){if(meF.sp<=0&&a.t>.1){a.k='out';a.P=[[p.x,p.z],[p.x,a.lz],[a.ax,a.lz]];a.n=1;a.sp=3.2}return'idle'}}
const play=window.__play=setupPlay({material,me,meF,hA,hD,DM,cafe,store,jump,phone,yawNow:()=>yaw,sitCafe,state:()=>({busy:!!(act||window.__sitting),walking:!!(act&&act.k!=='sit'),moving:meF.mode==='walk'})});
document.getElementById('standbtn').addEventListener('click',()=>window.__stand());
function jump(x,z,face){if(window.__sitting||act)window.__stand(true);me.position.set(x,0,z);yaw=face||0;me.rotation.y=yaw;camera.position.set(x+Math.sin(yaw)*4,2.4,z+Math.cos(yaw)*4);cur=undefined;snap=true}
let snap=true;
const TP=[['2층 보물찾기',AN.x,AN.z+7,0],['3층 카페',DM.x+16.2,DM.z+14.7,1.32]];
document.getElementById('tp').innerHTML=TP.map((t,i)=>`<button data-i="${i}">${t[0]}</button>`).join('');
document.getElementById('tp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=TP[b.dataset.i];jump(t[1],t[2],t[3])});
zoneEl.addEventListener('click',e=>{const b=e.target.closest('button[data-go]');if(!b){const c=e.target.closest('button[data-act]');if(c)window.__act(c.dataset.act);return}const s=SPOTS[b.dataset.go];jump(s[0],s[1],s[2])});
// 카페 무대와 계단석의 높이
const ground=(x,z)=>{if(x<100)return 0;const l=x-DM.x;let y=l<-16.6&&z>-16&&z<14?.4:0;if(l>-19&&l<11&&z<-13.9)y=Math.max(y,z<-16.5?1.35:z<-15.2?.9:.45);return y};
function blocked(x,z){if(ground(x,z)-me.position.y>.62)return true;if(x<100&&(x<-16.6||x>16.6||z<-11.6||z>11.6))return true;if(x>100&&(x<DM.x-20.6||x>DM.x+20.6||z<DM.z-17.6||z>DM.z+17.6))return true;const up=me.position.y>.3;for(const s of solids){if(s.st&&!up)continue;const m=.24;if(!(s.stage&&window.__leader)&&x>s.x0-m&&x<s.x1+m&&z>s.z0-m&&z<s.z1+m)return true}return false}
const area=x=>x>100?'3층 카페':'보물찾기';
function showZone(r){if(cur===r)return;cur=r;if(!r){zoneEl.style.display='none';return}
 let act='';
 if(r.go)act=r.go.map(([t,k])=>`<button data-go="${k}">${t}</button>`).join('');
 if(r.act)act+=r.act.map(([t,k])=>`<button class="${r.link?'alt':''}" data-act="${k}">${t}</button>`).join('');
 if(r.link){const link=getLink(r.id);act=(okLink(link)?`<a href="${esc(link)}" target="_blank" rel="noopener">온라인 모임 들어가기</a>`:(window.__leader?`<span class="no">⚙ 설정에서 이 홀의 줌 링크를 넣으면 들어가기 버튼이 생겨요.</span>`:''))+act}
 zoneEl.innerHTML=`<h3>${r.name}</h3><p>${r.desc}</p><div class="acts">${act}</div>`;zoneEl.style.display='block'}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setPixelRatio(PR);renderer.setSize(w,h,false);composer.setPixelRatio(PR);composer.setSize(w,h);bloom.resolution.set(w/2,h/2);camera.aspect=w/h;camera.fov=w<h?66:56;camera.updateProjectionMatrix()}
const ro=new ResizeObserver(resize);ro.observe(stage);resize();
const clock=new T.Clock(),camPos=new T.Vector3(),look=new T.Vector3(),lookS=new T.Vector3();
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastArea='',walkT=0,slow=0,now=0,frameDt=.016,ups=0,fc=0;
// 기둥이 가리면 카메라를 앞으로 당긴다
function clear(x0,z0,x1,z1){let k=1;for(const s of solids){if(!s.tall)continue;const dx=x1-x0,dz=z1-z0,m=.16;let a=0,b=1;for(const[p,d,lo,hi]of[[x0,dx,s.x0-m,s.x1+m],[z0,dz,s.z0-m,s.z1+m]]){if(Math.abs(d)<1e-6){if(p<lo||p>hi){a=2;break}continue}let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];a=Math.max(a,u);b=Math.min(b,v)}if(a<=b&&a<k)k=Math.max(.16,a)}return k}
jump(AN.x,AN.z+7,0);
function loop(){requestAnimationFrame(loop);if(!stageVisible)return;const raw=clock.getDelta(),dt=frameDt=Math.min(raw,.05),t=now=clock.elapsedTime;
 if(raw<.5){slow=raw>.034?slow+1:Math.max(0,slow-1.5);if(slow>50){slow=0;if(PR>.85){PR=Math.max(.8,PR*.82);resize()}else if(bloom.enabled){bloom.enabled=false}}}
 let f=(keys.w||keys.arrowup||pad.f?1:0)-(keys.s||keys.arrowdown||pad.b?1:0);
 let s=(keys.d||keys.arrowright||pad.r?1:0)-(keys.a||keys.arrowleft||pad.l?1:0);
 if((f||s)&&(window.__sitting||act&&act.k==='go'))window.__stand();if(act)f=s=0;const moving=!!(f||s);let gait=moving?'walk':'idle';if(act)gait=stroll(dt);
 if(moving){const sp=3.9*dt,len=Math.hypot(f,s);f/=len;s/=len;
  const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*sp,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*sp;
  if(!blocked(me.position.x+dx,me.position.z))me.position.x+=dx;
  if(!blocked(me.position.x,me.position.z+dz))me.position.z+=dz;
  const target=Math.atan2(-dx,-dz);let d=target-me.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));me.rotation.y+=d*(1-Math.exp(-dt*12));walkT+=dt*8.6}
 const st=window.__stage,onStage=st&&me.position.x>st.x0&&me.position.x<st.x1&&me.position.z>st.z0&&me.position.z<st.z1;
 me.position.y+=((onStage&&!window.__sitting?st.y:ground(me.position.x,me.position.z))-me.position.y)*(1-Math.exp(-dt*14));
 meF.mode=window.__sitting?'sit':gait;meF.ph=walkT;if(!window.__sitting||act||meF.sp<1||window.__sitting.cafe||meF.em)meF.update(reduce?0:t,dt,snap&&!act);
 const a=area(me.position.x);setHall(a==='보물찾기'?hA:hD);
 const an=a==='보물찾기',dist=meF.em&&!moving?(meF.em.k==='eat'?1.75:2.9):an?4.3:4.7,pt=Math.min(pitch,an?.30:.40);
 const show=act&&(act.k==='sit'||act.k==='turn'||act.k==='go'&&act.n>=act.P.length-1||act.k==='up'&&act.t<.75);
 if(show&&(act.cafe||act.cafeUp)){const q=act.q,bz=Math.cos(act.ry);camPos.set(q[0]-2.1,1.72,q[1]-bz*.35);look.set(q[0]+.1,.82,q[1]-bz*.3)}
 else if(window.__sitting&&window.__sitting.cafe){const a=window.__sitting.a,bz=Math.cos(a.ry),L=phone?0:.42;camPos.set(a.q[0]-.72*bz,1.92,a.q[1]+bz*.62);look.set(a.q[0]+L*bz,.62,a.q[1]-bz*.92)}
 else if(show){const q=act.q,sd=Math.sign(act.ax-q[0]);camPos.set(q[0]+sd*1.25,1.95,q[1]-1.45);look.set(q[0],.74,q[1]-.16)}
 else if(window.__sitting){camPos.set(me.position.x,1.27,me.position.z-.10);look.set(me.position.x*.35+Math.sin(-yaw)*6,1.75-(pitch-.2)*6,AN.z-11)}
 else{const k=clear(me.position.x,me.position.z,me.position.x+Math.sin(yaw)*dist,me.position.z+Math.cos(yaw)*dist),D=dist*k;camPos.set(me.position.x+Math.sin(yaw)*Math.cos(pt)*D+Math.cos(yaw)*.12,me.position.y+1.42+Math.sin(pt)*D*.92,me.position.z+Math.cos(yaw)*Math.cos(pt)*D-Math.sin(yaw)*.12);
  if(an){camPos.x=Math.max(-16.3,Math.min(16.3,camPos.x));camPos.z=Math.max(-11.3,Math.min(11.6,camPos.z));camPos.y=Math.min(camPos.y,2.72)}else{camPos.x=Math.max(DM.x-20.3,Math.min(DM.x+20.3,camPos.x));camPos.z=Math.max(-17.2,Math.min(15.9,camPos.z));camPos.y=Math.min(camPos.y,3.3)}
  look.set(me.position.x-Math.sin(yaw)*1.2,me.position.y+1.36,me.position.z-Math.cos(yaw)*1.2)}
 const ck=snap?1:1-Math.exp(-dt*(show?5.5:window.__sitting?4.5:9));camera.position.lerp(camPos,ck);lookS.lerp(look,ck);camera.lookAt(lookS);
 if(!reduce)for(const p of people)if(p.hall===hallNow)p.update(t,dt,snap);if(reduce&&snap)people.forEach(p=>p.update(0,dt,true));markers.forEach((m,i)=>{m.material.opacity=.55+(reduce?0:Math.sin(t*2+i)*.25)});
 sun.target.position.set(me.position.x-Math.sin(yaw)*2.5,0,me.position.z-Math.cos(yaw)*2.5);sun.position.copy(sun.target.position).add(look.set(1.6,7,-1.2));
 window.__relink=()=>{lastArea='';cur=undefined};if(a!==lastArea){const zb=document.getElementById('zoombtn');if(zb){const L=getLink(an?'antioch':'damascus');if(okLink(L)){zb.href=L;zb.hidden=false}else zb.hidden=true}lastArea=a;window.__hook&&window.__hook('hall');floorEl.textContent=an?'2층 · 보물찾기':'3층 · 카페'}
 let hit=null;for(const r of ROOMS)if(Math.hypot(me.position.x-r.x,me.position.z-r.z)<r.r){hit=r;break}showZone(hit);
 grade.uniforms.t.value=t%10;
 if(window.__mp){window.__mp.sendPresence();window.__mp.stepOthers()}
 seatHint(t);window.__frame&&window.__frame(t);play.tick(t,Math.min(raw,.1),camera,hallNow);snap=false;if(!window.__modal||fc++%(phone?4:2)===0)composer.render();if(loadEl&&loadEl.isConnected)loadEl.remove()}
// ---- 함께 있는 사람들: room presence + 채팅 ----
{
const whoEl=document.getElementById('who'),logEl=document.getElementById('chatlog'),formEl=document.getElementById('chatf'),inEl=document.getElementById('chatin'),noteEl=document.getElementById('chatnote');
const others=window.__others=new Map();let roomRef=null,userRef=null,canChat=true;
const names={};
async function nameOf(by){if(!by||!userRef)return '참여자';if(names[by])return names[by];try{const ps=await userRef.profiles([by]);names[by]=(ps&&ps[by]&&ps[by].name)||'참여자'}catch(e){names[by]='참여자'}return names[by]}
function tag(text,bg){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.font='700 48px "Noto Sans KR",sans-serif';const w=Math.min(500,g.measureText(text).width+56);g.fillStyle=bg;g.beginPath();g.roundRect((512-w)/2,24,w,80,40);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,66);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true,toneMapped:false}));s.scale.set(1.36,.34,1);s.renderOrder=10;return s}
const mkT={};function markTex(talk){if(mkT[talk])return mkT[talk];const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.fillStyle=talk?'#22b45f':'rgba(20,24,40,.8)';g.beginPath();g.arc(48,48,44,0,7);g.fill();g.strokeStyle=g.fillStyle='#fff';g.lineWidth=6;g.lineCap='round';g.beginPath();g.roundRect(38,20,20,36,10);g.fill();g.beginPath();g.arc(48,46,19,0,Math.PI);g.moveTo(48,65);g.lineTo(48,76);g.stroke();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return mkT[talk]=t}
// 이름표 위의 마이크 표시: 켜면 보이고, 말하는 동안 초록이 된다
window.__mark=(g,on,talk)=>{let m=g.userData.mk;if(!on){if(m)m.visible=false;return}if(!m){m=g.userData.mk=new T.Sprite(new T.SpriteMaterial({depthTest:false,transparent:true,toneMapped:false}));m.scale.set(.24,.24,1);m.position.y=2.2;m.renderOrder=11;g.add(m)}m.visible=true;const t=markTex(talk?1:0);if(m.material.map!==t){m.material.map=t;m.material.needsUpdate=true}};
function mkAvatar(key){const f=new Fig(lookFor(key));f.g.userData.f=f;scene.add(f.g);return f.g}
function addLine(name,text,mine,ch='all'){const d=document.createElement('div');d.className='msg'+(mine?' me':'');d.dataset.ch=ch;d.hidden=(window.__chatTab||'all')!==ch;const n=document.createElement('b');n.textContent=name;const t=document.createElement('span');t.textContent=text;d.append(n,t);logEl.append(d);while(logEl.children.length>80)logEl.firstChild.remove();logEl.scrollTop=logEl.scrollHeight}
function count(){const n=roomRef?roomRef.peers().filter(p=>p.kind==='viewer').length:1;whoEl.textContent=`지금 ${Math.max(1,n)}명 함께 있어요`}
window.__addLine=addLine;addLine('안내','이 공간에 들어온 사람들이 아바타로 보이고, 여기서 함께 이야기할 수 있어요. 다른 사람 가까이 가면 1:1 대화를 열 수 있어요.',false);
formEl.addEventListener('submit',async e=>{e.preventDefault();const t=inEl.value.trim().slice(0,200);if(!t)return;inEl.value='';if(window.__chatTab==='dm'){if(!(await window.__sendPair(t)))addLine('안내','1:1 대화 상대와 연결이 끊겼어요.',false,'dm');return}
 if(!roomRef){addLine('나',t,true);return}
 try{await roomRef.emit('chat',{t})}catch(err){if(err&&err.code==='not_permitted'){canChat=false;noteEl.textContent='보기 권한으로 들어오셔서 채팅은 읽기만 할 수 있어요.';addLine('나',t,true)}}});
let lastSent=0,lastKey='';
function sendPresence(){if(!roomRef)return;const now=performance.now();if(now-lastSent<120)return;const h=me.position.x>100?'d':'a';const k=[h,me.position.x.toFixed(1),me.position.z.toFixed(1),me.rotation.y.toFixed(2),window.__sitting?1:0,me.position.y.toFixed(1)].join();if(k===lastKey)return;lastKey=k;lastSent=now;roomRef.presence({h,x:+me.position.x.toFixed(2),z:+me.position.z.toFixed(2),r:+me.rotation.y.toFixed(2),s:window.__sitting?1:0,y:+me.position.y.toFixed(2)}).catch(()=>{})}
function stepOthers(){const myH=me.position.x>100?'d':'a';const kk=1-Math.exp(-frameDt*9);others.forEach(o=>{{const f=o.g.userData.f;let mv=Math.hypot(o.tx-o.g.position.x,o.tz-o.g.position.z);if(o.sit&&f.mode!=='sit'){if(mv<1.6){o.g.position.set(o.tx,0,o.tz);o.g.rotation.y=o.tr;f.sp=Math.max(f.sp,1e-6)}else{o.g.position.set(o.tx,0,o.tz);f.sp=1}}f.mode=o.sit?'sit':mv>.12&&f.sp<=0?'walk':'idle';if(o.g.visible){f.ph+=frameDt*9;f.update(now,frameDt)}else f.sp=o.sit?1:0;if(f.sp>0&&!o.sit)return}o.g.position.x+=(o.tx-o.g.position.x)*kk;o.g.position.y+=((o.ty||0)-o.g.position.y)*kk;o.g.position.z+=(o.tz-o.g.position.z)*kk;let d=o.tr-o.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));o.g.rotation.y+=d*kk;o.g.visible=o.h===myH;if(o.bubble&&performance.now()>o.bt){o.g.remove(o.bubble);o.bubble=null}})}
window.__mp={sendPresence,stepOthers:()=>{stepOthers();window.__checkNear&&window.__checkNear(others,names)}};
(async()=>{const cl=window.claude;if(!cl||!cl.use){whoEl.textContent='혼자 둘러보는 중';return}
 try{userRef=await cl.use('user')}catch(e){}
 try{roomRef=await cl.use('room')}catch(e){roomRef=null}
 try{if(userRef){const myId=await userRef.id();const n=myId?await nameOf(myId):'나';const tg=tag((n&&n!=='참여자'?n:'나')+' (나)','rgba(255,122,61,.9)');tg.position.y=1.98;me.add(tg)}}catch(e){}
 if(!roomRef){window.__isLeaderReady&&window.__isLeaderReady(userRef,null);whoEl.textContent='혼자 둘러보는 중';noteEl.textContent='지금은 혼자 보고 있어서 채팅이 다른 사람에게 가지 않아요.';return}
 window.__room=roomRef;window.__isLeaderReady&&window.__isLeaderReady(userRef,roomRef);roomRef.on('invite',m=>window.__onInvite&&window.__onInvite(m,others));
 roomRef.onPeers(ch=>{ch.left.forEach(p=>{const o=others.get(p.peer);if(o){scene.remove(o.g);others.delete(p.peer)}});
  ch.peers.forEach(p=>{if(p.sameTab||p.kind!=='viewer')return;const s=p.presence||{};if(typeof s.x!=='number'||typeof s.z!=='number')return;let o=others.get(p.peer);
   if(!o){o={g:mkAvatar(p.by||p.peer),tx:s.x,tz:s.z,tr:0,h:'a'};o.g.position.set(s.x,0,s.z);others.set(p.peer,o);nameOf(p.by).then(n=>{o.name=n;const tg=tag(n,'rgba(20,24,40,.8)');tg.position.y=1.98;o.g.add(tg)})}
   o.tx=s.x;o.tz=s.z;o.sit=!!s.s;o.ty=o.sit?0:(typeof s.y==='number'?Math.max(0,s.y):0);o.tr=typeof s.r==='number'?s.r:0;o.h=s.h==='d'?'d':'a';o.pg=goodG(s.g)?s.g:null;window.__emoteOther&&window.__emoteOther(o,s)});count()},e=>{whoEl.textContent='혼자 둘러보는 중'});
 roomRef.on('chat',async m=>{const t=m&&m.data&&typeof m.data.t==='string'?m.data.t.slice(0,200):'';if(!t)return;const mine=m.sameTab;const n=mine?'나':await nameOf(m.by);addLine(n,t,mine);
  if(!mine){const o=others.get(m.peer);if(o){if(o.bubble)o.g.remove(o.bubble);o.bubble=tag(t.length>18?t.slice(0,18)+'…':t,'rgba(255,122,61,.92)');o.bubble.position.y=2.38;o.g.add(o.bubble);o.bt=performance.now()+6000}}});
 count();
})();
}

// ---- 1:1 대화 (가까이 가면) ----
{
const nearEl=document.getElementById('near'),tabsEl=document.getElementById('ctabs');
let pair=null,pairName='',pairPeer='',myPeer='';
function pairRoomName(a,b){return ('dm-'+[a,b].sort().join('-')).toLowerCase().replace(/[^a-z0-9_.-]/g,'').slice(0,48)}
async function openPair(peer,label){const R=window.__room;if(!R)return;if(pair&&pairPeer===peer){setTab('dm');return}if(pair){try{await pair.leave()}catch(e){}}
 const name=pairRoomName(myPeer,peer);try{pair=await R.join(name)}catch(e){window.__addLine('안내','1:1 대화를 열지 못했어요.',false);return}
 pairPeer=peer;pairName=label;document.getElementById('tabdm').textContent='1:1 · '+label;document.getElementById('tabdm').hidden=false;setTab('dm');
 window.__addLine('안내',label+'님과 1:1 대화를 시작했어요.',false,'dm');
 pair.on('chat',m=>{const t=m&&m.data&&typeof m.data.t==='string'?m.data.t.slice(0,200):'';if(t)window.__addLine(m.sameTab?'나':label,t,m.sameTab,'dm')})}
window.__openPair=openPair;
window.__sendPair=async t=>{if(!pair)return false;try{await pair.emit('chat',{t});return true}catch(e){return false}};
let tab='all';function setTab(t){tab=t;window.__chatTab=t;tabsEl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));document.querySelectorAll('#chatlog .msg').forEach(m=>m.hidden=(m.dataset.ch||'all')!==t)}
window.__setTab=setTab;window.__chatTab='all';
tabsEl.addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(b)setTab(b.dataset.t)});
// near detection each frame
let nearPeer=null;
window.__checkNear=(others,names)=>{const R=window.__room;if(!R){nearEl.hidden=true;return}
 if(!myPeer){const mine=R.peers().find(p=>p.sameTab);if(mine)myPeer=mine.peer}
 let best=null,bd=2.6;others.forEach((o,peer)=>{if(!o.g.visible)return;const d=Math.hypot(o.g.position.x-me.position.x,o.g.position.z-me.position.z);if(d<bd){bd=d;best=peer}});
 if(best!==nearPeer){nearPeer=best;if(best){const o=others.get(best);nearEl.innerHTML='';const b=document.createElement('button');b.textContent=(o.name||'참여자')+'님과 1:1 대화';b.onclick=()=>{R.emit('invite',{to:best}).catch(()=>{});openPair(best,o.name||'참여자')};nearEl.append(b);nearEl.hidden=false}else nearEl.hidden=true}};
window.__onInvite=(m,others)=>{if(!m||!m.data||m.data.to!==myPeer||m.sameTab)return;const o=others.get(m.peer);const label=(o&&o.name)||'참여자';
 nearEl.innerHTML='';const s=document.createElement('span');s.textContent=label+'님이 1:1 대화를 청했어요 ';const b=document.createElement('button');b.textContent='대화하기';b.onclick=()=>{openPair(m.peer,label);nearEl.hidden=true};nearEl.append(s,b);nearEl.hidden=false};
}

// ---- 인도자 화면 글: 무대 화면·TV에 함께 띄우기 ----
{
const slideEl=document.getElementById('slidetext'),leadEl=document.getElementById('lead'),leadIn=document.getElementById('leadin');
let cur='';
function drawSlide(text){cur=text;const t=window.__camT;if(!t)return;if(window.__sharing){slideEl.textContent=text||'아직 띄운 화면이 없어요.';return}const c=t.image,g=c.getContext('2d');const w=c.width,h=c.height;const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#2a2f7c');gr.addColorStop(1,'#6b74dc');g.setTransform(1,0,0,1,0,0);g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.arc(140,90,210,0,7);g.arc(920,520,250,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.beginPath();g.arc(512,860,520,Math.PI*1.1,Math.PI*1.9);g.stroke();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
 const lines=(text||'CH PLUS · Beyond').split('\n').slice(0,6);const fs=lines.length>3?52:72;g.font=`700 ${fs}px "Noto Sans KR",sans-serif`;
 const wrapped=[];lines.forEach(L=>{let row='';for(const ch of L){if(g.measureText(row+ch).width>w*.86){wrapped.push(row);row=ch}else row+=ch}wrapped.push(row)});
 const lh=fs*1.35,top=h/2-(wrapped.length-1)*lh/2;wrapped.slice(0,8).forEach((L,i)=>g.fillText(L,w/2,top+i*lh));t.needsUpdate=true;slideEl.textContent=text||'아직 띄운 화면이 없어요.'}
drawSlide('');window.__redraw=()=>drawSlide(cur);
window.__setLeader=ok=>{window.__leader=ok;leadEl.hidden=!ok;document.getElementById('gear').hidden=!ok;window.__relink&&window.__relink()};
window.__isLeaderReady=async(userRef,roomRef)=>{let ok=false;try{ok=!!(userRef&&await userRef.canEdit())}catch(e){}
 window.__setLeader(ok);
 let db=null;try{db=await window.claude.use('db')}catch(e){}
 if(db){window.__db=db;try{if(userRef&&userRef.can)window.__canWrite=await userRef.can('data.write')}catch(e){}
  db.doc('config/links').onSnapshot(sn=>{if(!sn.exists)return;const d=sn.data()||{};['antioch','damascus'].forEach(k=>{if(typeof d[k]==='string'){window.__LINKS[k]=d[k];const inp=document.getElementById('ln-'+k);if(inp&&document.activeElement!==inp)inp.value=d[k]}});window.__relink&&window.__relink()},()=>{});
  db.doc('config/slide').onSnapshot(sn=>{const d=sn.exists?sn.data():null;drawSlide(d&&typeof d.t==='string'?d.t.slice(0,400):'')},()=>{});
 }else if(roomRef){roomRef.on('slide',m=>{const t=m&&m.data&&typeof m.data.t==='string'?m.data.t.slice(0,400):'';drawSlide(t)});if(ok)roomRef.onPeers(ch=>{if(ch.joined.length&&cur)roomRef.emit('slide',{t:cur}).catch(()=>{})})}};
document.getElementById('leadf').addEventListener('submit',async e=>{e.preventDefault();const t=leadIn.value.trim().slice(0,400);const R=window.__room;drawSlide(t);if(window.__db){try{await window.__db.doc('config/slide').set({t})}catch(err){}}else if(R){try{await R.emit('slide',{t})}catch(err){}}});
document.getElementById('stagebtn').addEventListener('click',()=>{if(window.__leader){if(window.__sitting||act)window.__stand(true);me.position.set(AN.x,.6,-8.05);me.rotation.y=Math.PI;snap=true;yaw=Math.PI}});
}

{const g=document.getElementById('gear'),st=document.getElementById('settings');g.addEventListener('click',()=>{st.hidden=false});document.getElementById('closeset').addEventListener('click',()=>{st.hidden=true});
const ct=document.getElementById('chattoggle'),ch=document.getElementById('chat');ct.addEventListener('click',()=>{const open=ch.classList.toggle('open');stage.classList.toggle('chatopen',open);ct.setAttribute('aria-expanded',open);ct.textContent=open?'닫기':'채팅'});setTimeout(()=>{const h=document.querySelector('.hint');if(h)h.style.display='none'},9000);}
window.__ground=ground;window.__blocked=blocked;window.__scrolls=HIDE;window.__dbg={scene,camera,renderer,me,people,hA,hD,U,composer,grade,bloom,set:(x,z,y,p)=>{me.position.set(x,0,z);yaw=y;pitch=p??pitch;snap=true}};
loop();
})().catch(e=>{console.error(e);const l=document.getElementById('load');if(l)l.textContent='3D를 불러오지 못했어요. 새로고침해 주세요.'});
