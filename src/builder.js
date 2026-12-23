// 공간을 쌓는 도구. 같은 코드가 페이지와 빛 굽기(tools/bake.cjs) 양쪽에서 돌아 순서와 좌표가 늘 같다.
import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export const lin=h=>new T.Color(h).toArray();
// 재질표: lm=라이트맵, v=꼭짓점에 구운 빛, probe=빛 격자
export const MATS={
 carpet:{map:'carpet',h:'carpet_h',hs:1.1,tile:[1,1],rough:.96,avg:0x666462},
 oak:{map:'oak',h:'oak_h',hs:.7,tile:[1.9,1.5],rough:.5,avg:0xc79a66,color:0xf6ece2},
 lam:{map:'lam',h:'lam_h',hs:.5,tile:[2.6,1.5],rough:.3,avg:0xb98050,color:0xf0ece6},
 lamD:{map:'lam',h:'lam_h',hs:.5,tile:[2.6,1.5],rough:.45,avg:0x8a5a35,color:0xa88a74},
 birch:{map:'oak',h:'oak_h',hs:.5,tile:[2.6,2.1],rough:.42,avg:0xcfa673,color:0xffffff},
 paint:{h:'pebble_h',hs:.16,tile:[.9,.9],rough:.86,color:0xeae3d4,avg:0xeae3d4},
 white:{h:'pebble_h',hs:.12,tile:[.9,.9],rough:.8,color:0xf0ece3,avg:0xf0ece3},
 stucco:{h:'pebble_h',hs:1.5,tile:[.8,.8],rough:.95,color:0xe6d9c1,avg:0xe6d9c1},
 perf:{map:'perf',tile:[.42,.42],rough:.9,avg:0xdedad0},
 skirt:{color:0x35423f,rough:.5},
 brick:{map:'brick',h:'brick_h',hs:2.4,tile:[2.4,1.05],rough:.88,avg:0xc6bdaf},
 concrete:{map:'concrete',rmap:'concrete_r',tile:[7,7],rough:1,avg:0x504e4a},
 grey:{h:'pebble_h',hs:.14,tile:[.9,.9],rough:.82,color:0x74756c,avg:0x74756c},
 greyD:{h:'pebble_h',hs:.14,tile:[.9,.9],rough:.7,color:0x3f423f,avg:0x3f423f},
 darkceil:{map:'board',tile:[4,4],rough:.95,color:0x7d776c,avg:0x45413b},
 darkbeam:{map:'board',tile:[4,4],rough:.95,color:0x9a9284,avg:0x524d45},
 metalw:{color:0xe9e6de,rough:.42,metal:.1},blk:{color:0x15161a,rough:.46,metal:.25},blkm:{color:0x1b1c20,rough:.7},rubber:{color:0x101113,rough:.6},
 steel:{color:0xc9cdd2,rough:.24,metal:1,avg:0x9a9da0},alu:{color:0xb9bcc0,rough:.4,metal:.9,avg:0x8f9296},brass:{color:0xd8b25a,rough:.28,metal:1,avg:0xa9853c},bronze:{color:0x7d6447,rough:.38,metal:.85,avg:0x5a4631},
 yellow:{color:0xf0b90a,rough:.34,metal:.1},seatwood:{color:0x9a5a38,rough:.4,avg:0x9a5a38},tabletop:{color:0x4a342a,rough:.36},timber:{map:'oak',tile:[3.2,3.4],rough:.75,avg:0xd6b384,color:0xfff2dc},
 door:{color:0x8f918c,rough:.45,metal:.25},cup:{color:0xf4f1ea,rough:.6},paper:{color:0xf2efe6,rough:.9},book:{color:0x3b2a4a,rough:.6},redshell:{color:0x7c1626,rough:.2,metal:.25},skin:{color:0xf0ebdf,rough:.5},guitar:{color:0xb06a2c,rough:.25},guitar2:{color:0x2a3f7a,rough:.2},gneck:{color:0x2c1a10,rough:.4},plant:{color:0x4f7a48,rough:.8},pot:{color:0xe8e2d6,rough:.6},honey:{color:0xf3efe6,rough:.95},pink:{color:0xc8285e,rough:.95},green:{color:0x59b566,rough:.95},blue:{color:0x3f78c8,rough:.95},foam:{color:0xb9b6ae,rough:1},ply:{map:'oak',tile:[3,3],rough:.5,avg:0xc99a66},
 fabric:{color:0x8ad2f3,rough:.92},frame:{color:0xb7bbc1,rough:.33,metal:.85,avg:0x8f9296},plaid:{map:'plaid',tile:[.5,.5],rough:.95,avg:0xc9ceb9},cable:{color:0x0f1012,rough:.55},redc:{color:0xb3261e,rough:.4},
 // 게임 자리, 기도함, 간식부스에 쓰는 빛깔
 walnut:{map:'oak',tile:[1.6,1.6],rough:.5,color:0x8a5c3c,avg:0x6a4228},maple:{map:'oak',tile:[1.4,1.4],rough:.45,color:0xffe9c8,avg:0xd9b27c},cream:{color:0xf6ead2,rough:.8},rug:{map:'plaid',tile:[.6,.6],rough:.98,color:0xb98a6a},wine:{color:0x7a2331,rough:.7},navyp:{color:0x20304f,rough:.55},teal:{color:0x1f6f6b,rough:.5},gold:{color:0xe0a93a,rough:.32,metal:.6},stoneB:{color:0x101114,rough:.22},stoneW:{color:0xf7f5ee,rough:.25},canvasR:{color:0xd8412f,rough:.85},canvasW:{color:0xfff4de,rough:.85},bung:{color:0xd08a3c,rough:.6},broth:{color:0xc98a4a,rough:.12},eomuk:{color:0xe4bd82,rough:.6},sauce:{color:0xc4260f,rough:.25},ricec:{color:0xe8512c,rough:.35},tang:{color:0xf58a1f,rough:.45},cocoa:{color:0x4a2614,rough:.3},cloth:{color:0xffffff,rough:.95},parch:{color:0xf0d9a4,rough:.85}
};
const EM=(c,i,vis)=>({em:c,i,vis});
export const GLOW={ // em: 굽는 빛, vis: 화면에 보이는 밝기
 lens:EM(0xfff0d8,0,2.8),lensW:EM(0xfff3e2,0,3),lensB:EM(0x5f8cff,0,2.6),cove:EM(0xffdcae,9,2.0),led:EM(0xff2a1c,0,2.2),blind:EM(0xffdfb0,0,.85),strip:EM(0xffecc8,7,3.0),bulb:EM(0xffd6a0,6,2.0),dot:EM(0x44ff88,0,1.6),
 screen:EM(0x8a90ee,.35,1),scr2:EM(0x8a90ee,1.1,1.15,'scr2'),exit:EM(0x18c768,.7,1.3),window:EM(0x3fb0c4,.9,.75),blinds:EM(0x7f93b4,.55,.42),neon:EM(0x3c50ff,75,1),daw:EM(0x4c7dff,.25,.8)
};
export class Builder{
 constructor(name){this.name=name;this.charts=[];this.lm={};this.pr={};this.glow={};this.decal={};this.inst={};this.occ=[];this.spots=[];this.cones=[];this.solids=[]}
 // ---- 라이트맵을 받는 평면 ----
 quad(mat,o,u,v,{dens=14,fit=false,uv0=[0,0],swap=false,flipU=false}={}){const n=u.clone().cross(v).normalize(),lu=u.length(),lv=v.length();
  const c={o,u,v,n,w:Math.max(4,Math.round(lu*dens)),h:Math.max(4,Math.round(lv*dens))};this.charts.push(c);const b=this.lm[mat]||(this.lm[mat]={p:[],n:[],uv:[],c:[],st:[],i:[]});const k=b.p.length/3;const t=MATS[mat].tile||[1,1];
  [[0,0],[1,0],[1,1],[0,1]].forEach(([s,r])=>{const p=o.clone().addScaledVector(u,s).addScaledVector(v,r);b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);const su=flipU?1-s:s;if(fit)b.uv.push(su,r);else if(swap)b.uv.push(r*lv/t[0]+uv0[0],su*lu/t[1]+uv0[1]);else b.uv.push(su*lu/t[0]+uv0[0],r*lv/t[1]+uv0[1]);b.c.push(this.charts.length-1);b.st.push(s,r)});b.i.push(k,k+1,k+2,k,k+2,k+3);return c}
 // 위를 보는 다각형 바닥(무대)
 poly(mat,pts,y,dens=18,rot=false){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;pts.forEach(([x,z])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)});const o=V(x0,y,z1),u=V(x1-x0,0,0),v=V(0,0,z0-z1);
  this.charts.push({o,u,v,n:V(0,1,0),w:Math.round((x1-x0)*dens),h:Math.round((z1-z0)*dens)});const b=this.lm[mat]||(this.lm[mat]={p:[],n:[],uv:[],c:[],st:[],i:[]});const k=b.p.length/3,t=MATS[mat].tile;
  pts.forEach(([x,z])=>{b.p.push(x,y,z);b.n.push(0,1,0);b.uv.push(x/t[0],-z/t[1]);b.c.push(this.charts.length-1);b.st.push((x-x0)/(x1-x0),(z1-z)/(z1-z0))});for(let i=1;i<pts.length-1;i++)b.i.push(k,k+i,k+i+1)}
 // 라이트맵 상자. f: 그릴 면
 lbox(mat,x,y,z,w,h,d,f='nsewt',o={}){const X=x-w/2,Y=y-h/2,Z=z-d/2;const q=(oo,u,v)=>this.quad(mat,oo,u,v,o);
  if(f.includes('s'))q(V(X,Y,Z+d),V(w,0,0),V(0,h,0));if(f.includes('n'))q(V(X+w,Y,Z),V(-w,0,0),V(0,h,0));if(f.includes('e'))q(V(X+w,Y,Z+d),V(0,0,-d),V(0,h,0));if(f.includes('w'))q(V(X,Y,Z),V(0,0,d),V(0,h,0));
  if(f.includes('t'))q(V(X,Y+h,Z+d),V(w,0,0),V(0,0,-d));if(f.includes('b'))q(V(X,Y,Z),V(w,0,0),V(0,0,d))}
 // ---- 소품(꼭짓점에 구운 빛) ----
 push(store,mat,g,m,uvs){const b=store[mat]||(store[mat]={p:[],n:[],uv:[],i:[]});const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,k=b.p.length/3,nm=new T.Matrix3().getNormalMatrix(m),v=V();const s=uvs||1;
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();b.n.push(v.x,v.y,v.z);b.uv.push(U?U.getX(i)*s:0,U?U.getY(i)*s:0)}
  if(g.index)for(let i=0;i<g.index.count;i++)b.i.push(k+g.index.getX(i));else for(let i=0;i<P.count;i++)b.i.push(k+i)}
 mtx(x,y,z,rx=0,ry=0,rz=0,s=1){return new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?V(s,s,s):V(...s))}
 prop(mat,g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,uvs=1){this.push(this.pr,mat,g,this.mtx(x,y,z,rx,ry,rz,s),uvs)}
 box(mat,w,h,d,x,y,z,b=.012,rx=0,ry=0,rz=0){this.prop(mat,cbox(w,h,d,b),x,y,z,rx,ry,rz)}
 cyl(mat,r0,r1,h,x,y,z,seg=16,rx=0,ry=0,rz=0){this.prop(mat,ccyl(r0,r1,h,seg),x,y,z,rx,ry,rz)}
 tube(mat,pts,r,rad=6,sub=4){this.prop(mat,tube(pts,r,rad,sub))}
 // 빛나는 면(조명을 받지 않음)
 shine(kind,g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){this.push(this.glow,kind,g,this.mtx(x,y,z,rx,ry,rz,s))}
 // 그림이 붙는 면
 pic(tex,w,h,x,y,z,rx=0,ry=0,{glow=null,rough=.6}={}){const g=new T.PlaneGeometry(w,h);if(glow){this.push(this.glow,glow,g,this.mtx(x,y,z,rx,ry,0))}else{MATS['pic:'+tex]=MATS['pic:'+tex]||{map:tex,rough,avg:0x999999,fit:true};this.push(this.pr,'pic:'+tex,new T.PlaneGeometry(w,h,Math.max(1,Math.round(w*2)),Math.max(1,Math.round(h*2))),this.mtx(x,y,z,rx,ry,0))}}
 instances(name,parts,list,occ){this.inst[name]={parts,list};if(occ)list.forEach(q=>{const m=this.mtx(q[0],q[1],q[2],0,q[3]||0,0);occ.forEach(([mat,w,h,d,x,y,z,rx=0])=>this.occ.push([mat,new T.BoxGeometry(w,h,d),m.clone().multiply(this.mtx(x,y,z,rx))]))})}
 spot(p,t,color,cd,inn=18,out=46,r=.06,cone=null){const P=V(...p),D=V(...t).sub(P).normalize();this.spots.push({p:P,d:D,c:lin(color).map(v=>v*cd),ci:Math.cos(inn*Math.PI/180),co:Math.cos(out*Math.PI/180),r});if(cone)this.cones.push({p:P,d:D,color,...cone})}
 solid(x0,x1,z0,z1,o={}){this.solids.push({x0,x1,z0,z1,...o})}
 // ---- 라이트맵 자리 배치 ----
 pack(W=2048){const pad=2;const ord=this.charts.map((c,i)=>i).sort((a,b)=>this.charts[b].h-this.charts[a].h||a-b);let x=0,y=0,row=0;ord.forEach(i=>{const c=this.charts[i],w=c.w+pad*2,h=c.h+pad*2;if(x+w>W){x=0;y+=row;row=0}c.px=x+pad;c.py=y+pad;x+=w;row=Math.max(row,h)});this.LW=W;this.LH=Math.ceil((y+row)/64)*64;return this}
 lmGeo(mat){const b=this.lm[mat],g=new T.BufferGeometry();const l=new Float32Array(b.c.length*2);b.c.forEach((ci,k)=>{const c=this.charts[ci];l[k*2]=(c.px+.5+b.st[k*2]*(c.w-1))/this.LW;l[k*2+1]=(c.py+.5+b.st[k*2+1]*(c.h-1))/this.LH});g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setAttribute('lmuv',new T.BufferAttribute(l,2));g.setIndex(b.i);return g}
 static geo(b){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.p.length/3>65535?new T.Uint32BufferAttribute(b.i,1):new T.Uint16BufferAttribute(b.i,1));return g}
}
// 모서리가 부드러운 상자: 꼭짓점 24개, 모서리 면이 빛을 받아 진짜 물건처럼 보인다
export function cbox(w,h,d,b=.012){b=Math.min(b,w/2.01,h/2.01,d/2.01);const p=[],n=[],uv=[],ix=[];const id={};const H=[w/2,h/2,d/2];
 for(let c=0;c<8;c++)for(let a=0;a<3;a++){const s=[c&1?1:-1,c&2?1:-1,c&4?1:-1];const q=[0,1,2].map(k=>s[k]*(k===a?H[k]:H[k]-b));id[c+'_'+a]=p.length/3;p.push(...q);const nn=[0,0,0];nn[a]=s[a];n.push(...nn);const e=[0,1,2].filter(k=>k!==a);uv.push(q[e[a===1?0:1]]*.5+.5,q[e[a===1?1:0]]*.5+.5)}
 const tri=(a,b2,c)=>{const A=[0,1,2].map(k=>p[a*3+k]),B=[0,1,2].map(k=>p[b2*3+k]),C=[0,1,2].map(k=>p[c*3+k]);const u=B.map((v,k)=>v-A[k]),v=C.map((q,k)=>q-A[k]);const cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const m=[0,1,2].map(k=>A[k]+B[k]+C[k]);if(cr[0]*m[0]+cr[1]*m[1]+cr[2]*m[2]>0)ix.push(a,b2,c);else ix.push(a,c,b2)};
 const quad=(a,b2,c,e)=>{tri(a,b2,c);tri(b2,e,c)};
 for(let a=0;a<3;a++)for(const s of[0,1]){const o=[0,1,2].filter(k=>k!==a);const C=(i,j)=>(s<<a)|(i<<o[0])|(j<<o[1]);quad(id[C(0,0)+'_'+a],id[C(1,0)+'_'+a],id[C(0,1)+'_'+a],id[C(1,1)+'_'+a])}
 for(let a=0;a<3;a++){const o=[0,1,2].filter(k=>k!==a);for(const i of[0,1])for(const j of[0,1]){const c0=(i<<o[0])|(j<<o[1]),c1=c0|(1<<a);quad(id[c0+'_'+o[0]],id[c1+'_'+o[0]],id[c0+'_'+o[1]],id[c1+'_'+o[1]])}}
 for(let c=0;c<8;c++)tri(id[c+'_0'],id[c+'_1'],id[c+'_2']);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}
export function ccyl(r0,r1,h,seg=16){const b=Math.min(.012,h*.2,r0*.3||.01,r1*.3||.01);const pts=[];if(r1>0.001){pts.push([0,h/2,0,1],[r1-b,h/2,0,1],[r1,h/2-b,1,0])}else pts.push([0,h/2,.7,.7]);if(r0>0.001)pts.push([r0,-h/2+b,1,0],[r0-b,-h/2,0,-1],[0,-h/2,0,-1]);
 const p=[],n=[],uv=[],ix=[];for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a);pts.forEach(([r,y,nr,ny])=>{p.push(r*c,y,r*s);n.push(nr*c,ny,nr*s);uv.push(i/seg,y/h+.5)})}const k=pts.length;for(let i=0;i<seg;i++)for(let j=0;j<k-1;j++){const a=i*k+j,b2=a+k;ix.push(a,b2,a+1,b2,b2+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}
export function tube(pts,r,rad=6,sub=4){const P=pts.map(q=>V(...q));const c=P.length>2?new T.CatmullRomCurve3(P,false,'centripetal',.5):new T.LineCurve3(P[0],P[1]);const seg=P.length>2?(P.length-1)*sub:Math.max(1,sub);const g=new T.TubeGeometry(c,seg,r,rad,false);return g}
export function merge(list){const b={p:[],n:[],uv:[],i:[]},B=new Builder('tmp');list.forEach(([g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1])=>B.push({x:b},'x',g,B.mtx(x,y,z,rx,ry,rz,s)));return Builder.geo(b)}
export {V};
MATS['carpet2']={color:0x4a3f4a,rough:1};MATS['acr']={color:0xeaf4ff,rough:.06,acr:true};
MATS['pic:banner']={map:'banner',rough:.7,avg:0x9aa4f0,fit:true,self:.16};MATS['pic:chplus']={map:'chplus',rough:.8,avg:0xd5d9f4,fit:true,self:.05};
