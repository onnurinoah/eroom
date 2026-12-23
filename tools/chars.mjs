// 사람 모델: 부드러운 입체식(SDF)으로 빚고 그물로 뽑아 뼈대 가중치와 그늘을 넣는다. 앞은 -z.
import fs from 'fs';import {MeshoptSimplifier as S} from 'meshoptimizer';await S.ready;
const len=(x,y,z)=>Math.hypot(x,y,z),cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const smin=(a,b,k)=>{const h=cl(.5+.5*(b-a)/k,0,1);return mix(b,a,h)-k*h*(1-h)};const smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(p,c,r)=>{const x=(p[0]-c[0])/r[0],y=(p[1]-c[1])/r[1],z=(p[2]-c[2])/r[2];const k0=len(x,y,z),k1=len(x/r[0],y/r[1],z/r[2]);return k1<1e-9?-Math.min(...r):k0*(k0-1)/k1};
const cap=(p,a,b,r0,r1,ez=1)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[p[0]-a[0],p[1]-a[1],p[2]-a[2]];const t=cl((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d[0]**2+d[1]**2+d[2]**2),0,1);return len(q[0]-d[0]*t,q[1]-d[1]*t,(q[2]-d[2]*t)/ez)-mix(r0,r1,t)};
// 높이마다 타원 단면이 달라지는 몸통
const loft=(p,rows)=>{const y=p[1];let i=0;while(i<rows.length-2&&y>rows[i+1][0])i++;const A=rows[i],B=rows[i+1];const t=ss(A[0],B[0],y);const rx=mix(A[1],B[1],t),rz=mix(A[2],B[2],t),cz=mix(A[3]||0,B[3]||0,t);const x=p[0]/rx,z=(p[2]-cz)/rz;const e=2.5,k=Math.pow(Math.pow(Math.abs(x),e)+Math.pow(Math.abs(z),e),1/e);const d=(k-1)*Math.min(rx,rz);return smax(smax(d,rows[0][0]+.006-y,.016),y-rows[rows.length-1][0],.008)*.88};
// 관절
export const J={hip:[0,.86,0],spine:[0,1.0,0],neck:[0,1.33,.012],head:[0,1.385,.0],shL:[-.150,1.245,.005],elL:[-.325,1.075,.012],wrL:[-.475,.895,-.005],thL:[-.082,.83,0],knL:[-.09,.455,-.004],anL:[-.092,.085,.012]};
const R=a=>[-a[0],a[1],a[2]];Object.assign(J,{shR:R(J.shL),elR:R(J.elL),wrR:R(J.wrL),thR:R(J.thL),knR:R(J.knL),anR:R(J.anL)});
const BN=['hip','spine','neck','head','shL','elL','shR','elR','thL','knL','anL','thR','knR','anR'];const BI=Object.fromEntries(BN.map((b,i)=>[b,i]));
const sideOf=p=>p[0]<0?'L':'R',mir=p=>[-Math.abs(p[0]),p[1],p[2]];
const fold=(p,f,a)=>a*Math.sin(p[1]*f+Math.sin(p[0]*23+p[2]*17)*1.4+p[2]*9);
// ---- 옷과 몸 ----
const armDir=[-.65,-.76,0];
function sleeve(p,r0,r1,r2,cuff){const q=mir(p);let d=cap(q,J.shL,J.elL,r0,r1);d=smin(d,cap(q,J.elL,[-.468,.903,-.004],r1,r2),.02);const el=len(q[0]-J.elL[0],q[1]-J.elL[1],q[2]-J.elL[2]);d+=.0035*Math.sin((q[0]*.65-q[1]*.76)*95+q[2]*30)*Math.exp(-((el/.085)**2));if(cuff){const w=len(q[0]+.452,q[1]-.922,q[2]+.004);d=Math.min(d,cap(q,[-.44,.937,-.003],[-.468,.903,-.004],r2+.005,r2+.004))}return d}
const cutHand=(p,d)=>{const q=mir(p);const t=(q[0]+.472)*armDir[0]+(q[1]-.898)*armDir[1];return Math.max(d,t)};
const tops={
 hoodie:p=>{let d=loft(p,[[.79,.158,.112,.0],[.84,.172,.125,0],[1.0,.170,.122,.002],[1.16,.172,.122,.004],[1.255,.140,.105,.01],[1.31,.085,.082,.012],[1.35,.066,.066,.014]]);d=smin(d,sleeve(p,.068,.058,.047,1),.045);d+=fold(p,58,.0028)*ss(1.05,.88,p[1]);d=Math.min(d,loft(p,[[.775,.150,.106,0],[.805,.158,.112,0],[.835,.154,.108,0]]));const q=[p[0],p[1]-1.315,p[2]-.075];const hood=Math.hypot(Math.hypot(q[0],q[1]*1.1+q[2]*.55)-.085,(q[2]-q[1]*.35)*.8)-.034;d=smin(d,hood,.03);const pk=Math.max(Math.abs(p[0])-.10+Math.max(0,p[1]-.92)*.6,Math.abs(p[1]-.925)-.065);if(p[2]<0)d-=.006*ss(.012,-.012,pk);return cutHand(p,d)},
 knit:p=>{let d=loft(p,[[.80,.142,.105,0],[.86,.150,.112,0],[1.0,.142,.104,0],[1.15,.150,.112,-.002],[1.25,.126,.094,.008],[1.31,.070,.068,.012],[1.355,.058,.058,.013]]);d=smin(d,sleeve(p,.056,.048,.040,1),.04);d+=fold(p,50,.002)*ss(1.1,.9,p[1]);d=Math.min(d,loft(p,[[1.325,.058,.058,.012],[1.35,.062,.062,.013],[1.375,.056,.056,.012]]));return cutHand(p,d)},
 coat:p=>{let d=loft(p,[[.60,.182,.135,.004],[.80,.172,.13,.002],[1.0,.158,.118,.002],[1.16,.170,.12,.004],[1.258,.142,.1,.01],[1.31,.085,.078,.012],[1.35,.068,.066,.014]]);d=smin(d,sleeve(p,.062,.054,.047,0),.035);d+=fold(p,30,.002)*ss(1.05,.7,p[1]);if(p[2]<0){const v=Math.abs(p[0])-(.012+Math.max(0,p[1]-1.02)*.17+Math.max(0,.86-p[1])*.14);d=smax(d,-(v+.004)*.9-Math.max(0,p[2]+.03)*2,.006);const lap=Math.abs(v-.022)-.02;if(p[1]>1.0&&p[1]<1.33)d-=.006*ss(.012,-.006,lap)}const q=[p[0],p[1]-1.325,p[2]-.03];const col=Math.hypot(Math.hypot(q[0],q[2]*1.1)-.082,q[1]*.6)-.02;if(p[2]>-.05)d=smin(d,col,.012);return cutHand(p,d)},
 tee:p=>{let d=loft(p,[[.77,.158,.112,0],[.86,.160,.115,0],[1.0,.156,.112,.002],[1.16,.166,.116,.004],[1.255,.136,.098,.01],[1.31,.080,.076,.012],[1.348,.062,.062,.014]]);const q=mir(p);let s=cap(q,J.shL,[-.29,1.115,.01],.066,.066);const t=(q[0]+.272)*armDir[0]+(q[1]-1.136)*armDir[1];s=Math.max(s,t);d=smin(d,s,.035);d+=fold(p,52,.003)*ss(1.1,.86,p[1]);return d}
};
const bottoms={
 pants:p=>{const q=mir(p);let d=loft(p,[[.70,.130,.10,0],[.80,.142,.107,0],[.88,.136,.102,0],[.93,.130,.098,0]]);let l=cap(q,[-.082,.80,0],[-.09,.455,-.004],.083,.066,1.05);l=smin(l,cap(q,[-.09,.455,-.004],[-.092,.070,.010],.066,.066),.02);const kn=(q[1]-.45)/.09;l+=.0025*Math.sin(q[1]*88+q[2]*22)*Math.exp(-kn*kn)+.003*Math.sin(q[1]*120+q[0]*30)*ss(.17,.09,q[1]);l=Math.max(l,.055-p[1]);return smin(d,l,.03)},
 slim:p=>{const q=mir(p);let d=loft(p,[[.70,.124,.096,0],[.80,.136,.104,0],[.88,.128,.098,0],[.95,.122,.094,0]]);let l=cap(q,[-.08,.80,0],[-.088,.455,-.004],.078,.055,1.05);l=smin(l,cap(q,[-.088,.455,-.004],[-.092,.085,.012],.055,.043),.02);l+=.002*Math.sin(q[1]*110+q[2]*22)*Math.exp(-(((q[1]-.45)/.07)**2));l=Math.max(l,.075-p[1]);return smin(d,l,.028)},
 skirt:p=>{const a=Math.atan2(p[2],p[0]);const w=ss(.92,.4,p[1]);let d=loft(p,[[.31,.215,.19,0],[.5,.19,.165,0],[.72,.158,.128,0],[.86,.138,.106,0],[.95,.128,.098,0]]);d+=.010*w*Math.sin(a*11);return d}
};
const legs=p=>{const q=mir(p);let l=cap(q,[-.075,.6,0],[-.082,.42,.0],.055,.045);l=smin(l,cap(q,[-.082,.42,0],[-.09,.08,.012],.046,.032),.02);return Math.max(l,.04-p[1])};
const shoes=p=>{const q=mir(p);let d=ell(q,[-.096,.052,-.055],[.046,.044,.098]);d=smin(d,ell(q,[-.093,.062,.018],[.040,.050,.046]),.03);d=Math.max(d,.022-p[1]);const sole=Math.max(Math.hypot(Math.max(0,Math.abs(q[0]+.095)-.012),Math.max(0,Math.abs(p[2]+.036)-.078))-.0335,Math.abs(p[1]-.016)-.015);return Math.min(d,sole)};
const hands=p=>{const q=mir(p);const c=[-.505,.862,-.008];let d=ell(q,c,[.034,.040,.026]);d=smin(d,cap(q,[-.475,.895,-.005],[-.50,.87,-.007],.024,.027),.02);d=smin(d,cap(q,[-.515,.845,-.010],[-.535,.812,-.017],.025,.019,.9),.02);d=smin(d,cap(q,[-.492,.868,-.026],[-.508,.838,-.052],.012,.0105),.012);return d};
const forearm=p=>{const q=mir(p);let d=cap(q,[-.27,1.14,.01],J.elL,.044,.039);return smin(d,cap(q,J.elL,J.wrL,.039,.026),.02)};
const neckS=p=>cap(p,[0,1.27,.02],[0,1.42,.008],.05,.046);
const innerS=p=>loft(p,[[.80,.13,.092,0],[1.0,.125,.09,0],[1.2,.14,.09,.002],[1.31,.075,.062,.012],[1.35,.055,.052,.012]]);
// ---- 머리 ---- (머리 중심 HC)
const HC=[0,1.505,-.012];
const skull=p=>{let d=ell(p,[0,1.525,.004],[.108,.118,.118]);d=smin(d,ell(p,[0,1.468,-.030],[.084,.090,.086]),.055);d=smin(d,ell(p,[0,1.425,-.052],[.044,.034,.046]),.05);return d};
const headS=p=>{const a=Math.abs(p[0]);let d=skull(p);d=smin(d,ell([a,p[1],p[2]],[.046,1.468,-.088],[.032,.028,.026]),.03);d=smin(d,ell(p,[0,1.480,-.121],[.0125,.013,.0145]),.016);d=smin(d,cap(p,[0,1.520,-.112],[0,1.486,-.121],.006,.009),.014);d=smax(d,-ell([a,p[1],p[2]],[.043,1.512,-.133],[.026,.017,.021]),.022);const ear=smax(ell([a,p[1],p[2]],[.111,1.494,.010],[.014,.031,.021]),-ell([a,p[1],p[2]],[.124,1.496,.002],[.010,.018,.012]),.006);d=smin(d,ear,.008);return smin(d,cap(p,[0,1.35,.012],[0,1.44,.0],.044,.045),.03)};
const strand=(p,f,a)=>{const t=Math.atan2(p[0],p[2]);return a*(Math.sin(t*f+p[1]*14)+.6*Math.sin(t*f*1.73+p[1]*-9+1.3))};
const face=(p,y0,w)=>{return smax(smax((p[2]+.045),p[1]-y0,.012),Math.abs(p[0])-w,.02)};// 얼굴을 덮지 않을 영역(<0 안쪽)
const hairs={
 // 짧은 머리: 앞머리를 옆으로 넘기고 옆은 짧게
 short:p=>{let d=ell(p,[0,1.545,.006],[.121,.118,.128]);d=smin(d,ell(p,[.022,1.622,-.050],[.082,.044,.072]),.035);const hl=1.572+.016*Math.sin(p[0]*17+.7);d=smax(d,-smax((p[2]+.052),p[1]-hl,.014),.01);d=smax(d,1.487-p[1]+Math.max(0,-p[2])*.55,.012);const side=smax(skull(p)-.0075,1.470-p[1]+Math.max(0,-p[2])*.2,.01);d=Math.min(d,smax(side,-(p[2]+.018),.008));return d+strand(p,17,.0024)},
 // 이마를 덮는 앞머리
 fringe:p=>{let d=ell(p,[0,1.542,.004],[.125,.120,.130]);const hl=1.548+.005*Math.sin(p[0]*95)-Math.abs(p[0])*.06;d=smax(d,-smax((p[2]+.045),p[1]-hl,.008),.008);d=smax(d,1.482-p[1]+Math.max(0,-p[2])*.35,.012);const side=smax(skull(p)-.009,1.462-p[1],.01);d=Math.min(d,smax(side,-(p[2]+.012),.008));return d+strand(p,19,.0028)},
 // 단발
 bob:p=>{let d=ell(p,[0,1.545,.006],[.127,.122,.132]);let b=loft(p,[[1.392,.112,.098,.016],[1.43,.132,.116,.012],[1.50,.133,.124,.006],[1.56,.12,.12,.004]]);d=smin(d,b,.03);const hl=1.546-Math.abs(p[0])*.05+.004*Math.sin(p[0]*110);d=smax(d,-smax(smax((p[2]+.030),p[1]-hl,.01),Math.abs(p[0])-.086-Math.max(0,1.47-p[1])*.06,.02),.012);d=smax(d,-cap(p,[0,1.30,.0],[0,1.46,-.005],.062,.085),.012);return d+strand(p,15,.0026)},
 // 긴 생머리
 long:p=>{let d=ell(p,[0,1.545,.006],[.126,.121,.131]);let b=loft(p,[[1.07,.085,.030,.112],[1.18,.115,.040,.103],[1.33,.128,.062,.074],[1.45,.132,.112,.018],[1.55,.122,.12,.004]]);d=smin(d,b,.03);const hl=1.592-Math.abs(p[0]-.02)*.55;d=smax(d,-smax(smax((p[2]+.022),p[1]-hl,.012),Math.abs(p[0])-.088,.02),.012);d=smax(d,-cap(p,[0,1.28,-.01],[0,1.46,-.012],.075,.085),.014);d=smax(d,-(p[2]+.02)-Math.max(0,p[1]-1.42)*2,.02);return d+strand(p,14,.0028)*(p[1]<1.4?.8:1)+(p[1]<1.36?.0022*Math.sin(p[0]*150):0)},
 // 하나로 묶은 머리
 pony:p=>{let d=ell(p,[0,1.543,.004],[.119,.117,.127]);const hl=1.600-Math.abs(p[0])*.75;d=smax(d,-smax((p[2]+.018),p[1]-hl,.012),.01);d=smax(d,1.465-p[1]+Math.max(0,.05-p[2])*.35,.012);let t=cap(p,[0,1.585,.120],[0,1.55,.172],.026,.036);t=smin(t,cap(p,[0,1.55,.172],[0,1.40,.170],.036,.030),.03);t=smin(t,cap(p,[0,1.40,.170],[.01,1.29,.150],.030,.008),.02);d=smin(d,t+.002*Math.sin(p[0]*160+p[1]*20),.012);return d+strand(p,16,.002)},
 // 뒤로 올린 머리
 bun:p=>{let d=ell(p,[0,1.543,.004],[.119,.117,.127]);const hl=1.592-Math.abs(p[0]+.015)*.6;d=smax(d,-smax((p[2]+.018),p[1]-hl,.012),.01);d=smax(d,1.462-p[1]+Math.max(0,.05-p[2])*.35,.012);const q=[p[0],p[1]-1.622,p[2]-.085];const an=Math.atan2(q[1],q[0]);d=smin(d,ell(p,[0,1.622,.085],[.054,.050,.048])+.004*Math.sin(an*5+q[2]*60),.01);return d+strand(p,16,.002)}
};
const glasses=p=>{const q=[Math.abs(p[0]),p[1]-1.508,p[2]];const zf=-.128+q[0]*q[0]*3.2;const r=Math.hypot(Math.max(0,Math.abs(q[0]-.047)-.014),Math.max(0,Math.abs(q[1])-.010));let d=Math.hypot(r-.017,q[2]-zf)-.0028;d=Math.min(d,cap(q,[0,.004,-.1285],[.018,.004,-.127],.0026,.0026));return Math.min(d,cap(q,[.078,.004,-.112],[.115,.002,.012],.0028,.0026))};
const scarf=p=>{const a=Math.atan2(p[2]-.012,p[0]);const rr=Math.hypot(p[0],(p[2]-.012)*1.05);let d=Math.hypot(rr-.083,(p[1]-1.335-.012*Math.sin(a+1.2))*.72)-.036;d+=.005*Math.sin(a*3+p[1]*90);d=smin(d,smax(ell(p,[.045,1.20,-.128],[.044,.125,.022]),1.095-p[1],.01),.02);return d};

// ---- 표면 그물 뽑기 ----
function mesh(f,lo,hi,h){const n=[0,1,2].map(k=>Math.ceil((hi[k]-lo[k])/h)+1),[nx,ny,nz]=n;const D=new Float32Array(nx*ny*nz);const at=(i,j,k)=>i+nx*(j+ny*k);
 // 거친 칸으로 먼저 훑어 빈 곳은 건너뛴다
 const B=4;for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const c=f([lo[0]+(i+B/2)*h,lo[1]+(j+B/2)*h,lo[2]+(k+B/2)*h]);const skip=Math.abs(c)>h*B*1.9+.03;for(let kk=k;kk<Math.min(nz,k+B);kk++)for(let jj=j;jj<Math.min(ny,j+B);jj++)for(let ii=i;ii<Math.min(nx,i+B);ii++)D[at(ii,jj,kk)]=skip?c:f([lo[0]+ii*h,lo[1]+jj*h,lo[2]+kk*h])}
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let s=[0,0,0],c=0;const v=q=>D[at(i+(q&1),j+(q>>1&1),k+(q>>2&1))];for(const[a,b]of[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]){const A=v(a),Bv=v(b);if((A<0)!==(Bv<0)){const t=A/(A-Bv);for(let q=0;q<3;q++)s[q]+=((a>>q&1)*(1-t)+(b>>q&1)*t);c++}}if(c){id[at(i,j,k)]=P.length/3;P.push(lo[0]+(i+s[0]/c)*h,lo[1]+(j+s[1]/c)*h,lo[2]+(k+s[2]/c)*h)}}
 const Q=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=D[at(i,j,k)]<0;if(s!==(D[at(i+1,j,k)]<0))Q(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j-1,k)],id[at(i,j,k)],!s);if(s!==(D[at(i,j+1,k)]<0))Q(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k-1)],id[at(i,j,k)],!s);if(s!==(D[at(i,j,k+1)]<0))Q(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i-1,j,k)],id[at(i,j,k)],!s)}
 return{P:new Float32Array(P),I:new Uint32Array(I)}}
const grad=(f,p,e=.0012)=>{const g=[0,1,2].map(k=>{const a=p.slice(),b=p.slice();a[k]+=e;b[k]-=e;return f(a)-f(b)});const l=len(...g)||1;return g.map(v=>v/l)};
function part(f,lo,hi,h,tris){const m=mesh(f,lo,hi,h);let I=m.I;if(I.length/3>tris){[I]=S.simplify(m.I,m.P,3,tris*3,.02,[])}const map=new Map(),P=[],N=[],X=[];for(const i of I){let k=map.get(i);if(k===undefined){k=P.length/3;map.set(i,k);let p=[m.P[i*3],m.P[i*3+1],m.P[i*3+2]];const g=grad(f,p),d=f(p);p=p.map((v,q)=>v-g[q]*cl(d,-.004,.004));P.push(...p);N.push(...grad(f,p,.003))}X.push(k)}
 let fl=0;for(let t=0;t<X.length;t+=3){const[a,b,c]=[X[t],X[t+1],X[t+2]];const u=[0,1,2].map(k=>P[b*3+k]-P[a*3+k]),w=[0,1,2].map(k=>P[c*3+k]-P[a*3+k]);const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];let s=0;for(let k=0;k<3;k++)s+=n[k]*(N[a*3+k]+N[b*3+k]+N[c*3+k]);if(s<0){X[t+1]=c;X[t+2]=b;fl++}}return{P,N,I:X}}
// ---- 뼈대 가중치 ----
const W0=(o)=>{const w=Object.entries(o).filter(e=>e[1]>.01).sort((a,b)=>b[1]-a[1]).slice(0,4);const s=w.reduce((a,b)=>a+b[1],0);const id=[0,0,0,0],wt=[0,0,0,0];w.forEach(([k,v],i)=>{id[i]=BI[k];wt[i]=v/s});return[id,wt]};
const armT=p=>{const q=mir(p);return[(q[0]-J.shL[0])*armDir[0]+(q[1]-J.shL[1])*armDir[1],(q[0]-J.elL[0])*armDir[0]+(q[1]-J.elL[1])*armDir[1],q]};
const torsoW=p=>{const s=ss(.88,1.10,p[1]),n=ss(1.30,1.37,p[1])*.6;return{hip:(1-s)*(1-n),spine:s*(1-n),neck:n}};
const skin={
 top:p=>{const S2=sideOf(p),[t,e,q]=armT(p);const perp=len(q[0]-(J.shL[0]+armDir[0]*t),q[1]-(J.shL[1]+armDir[1]*t),q[2]);let a=ss(-.055,.075,t)*ss(.13,.085,perp)*ss(-.10,-.155,q[0]);const o=torsoW(p);for(const k in o)o[k]*=1-a;const el=ss(-.05,.05,e);o['sh'+S2]=a*(1-el);o['el'+S2]=a*el;const l=ss(.86,.74,p[1])*.75*(1-a);if(l>0){const sd2=ss(-.05,.05,p[0]);o.hip=(o.hip||0)*(1-l);o.thL=l*(1-sd2);o.thR=l*sd2}return W0(o)},
 bottom:p=>{const S2=sideOf(p);const t=ss(.88,.74,p[1]+Math.max(0,.05-Math.abs(p[0]))*.8);const k=ss(.51,.40,p[1]),a=ss(.12,.06,p[1]);const c=ss(-.02,.02,p[0]);const o={hip:1-t};o['th'+S2]=t*(1-k);o['kn'+S2]=t*k*(1-a);o['an'+S2]=t*k*a;return W0(o)},
 skirt:p=>{const t=ss(.90,.70,p[1]);const c=ss(-.09,.09,p[0]);const k=ss(.52,.36,p[1])*.85;return W0({hip:1-t,thL:t*(1-c)*(1-k),thR:t*c*(1-k),knL:t*(1-c)*k,knR:t*c*k})},
 leg:p=>{const S2=sideOf(p),k=ss(.50,.40,p[1]),a=ss(.12,.06,p[1]);return W0({['th'+S2]:1-k,['kn'+S2]:k*(1-a),['an'+S2]:k*a})},
 shoe:p=>W0({['an'+sideOf(p)]:1}),hand:p=>W0({['el'+sideOf(p)]:1}),fore:p=>{const[,e]=armT(p);const el=ss(-.05,.05,e);return W0({['sh'+sideOf(p)]:1-el,['el'+sideOf(p)]:el})},
 neck:p=>{const h=ss(1.35,1.41,p[1]),s=ss(1.33,1.28,p[1]);return W0({spine:s,neck:(1-s)*(1-h),head:(1-s)*h})},head:p=>W0({head:1}),scarf:p=>W0({spine:.75,neck:.25})
};
// 영역: 0 피부 1 머리카락 2 윗옷 3 아래옷 4 신발 5 안쪽/강조 6 안경 7 얼굴
const A=[-.62,-.01,-.30],Z=[.62,1.4,.30];
const LIB={};
const def=(n,f,lo,hi,h,t,reg,sk)=>{LIB[n]={f,lo,hi,h,t,reg,sk}};
def('hoodie',tops.hoodie,A,Z,.0085,2300,2,'top');def('knit',tops.knit,A,Z,.0085,2000,2,'top');def('coat',tops.coat,A,Z,.0085,2600,2,'top');def('tee',tops.tee,A,Z,.0085,1700,2,'top');
def('pants',bottoms.pants,A,Z,.0085,1500,3,'bottom');def('slim',bottoms.slim,A,Z,.0085,1500,3,'bottom');def('skirt',bottoms.skirt,A,Z,.0085,1300,3,'skirt');def('legs',legs,A,Z,.0085,500,5,'leg');
def('shoes',shoes,[-.2,-.01,-.2],[.2,.16,.14],.005,900,4,'shoe');def('hands',hands,[-.6,.74,-.09],[.6,.96,.06],.0045,900,0,'hand');def('fore',forearm,[-.56,.84,-.08],[.56,1.22,.09],.007,500,0,'fore');def('neck',neckS,[-.09,1.23,-.07],[.09,1.45,.1],.007,220,0,'neck');def('inner',innerS,A,Z,.009,700,5,'top');
def('head',headS,[-.17,1.32,-.19],[.17,1.67,.16],.0042,2600,7,'head');for(const k in hairs)def('h_'+k,hairs[k],[-.19,1.0,-.19],[.19,1.72,.24],.0052,k==='long'||k==='pony'?2300:1900,1,'head');
def('glasses',glasses,[-.14,1.45,-.16],[.14,1.56,.04],.0022,1100,6,'head');def('scarf',scarf,[-.16,1.06,-.18],[.16,1.42,.16],.006,1300,5,'scarf');
export const OUT={};const bodyAll={hoodie:['hoodie','pants'],knit:['knit','skirt'],coat:['coat','slim','inner'],tee:['tee','pants']};
const aoF=(n,p,N)=>{// 옷끼리 맞닿은 곳과 턱 밑을 어둡게
 const fs2=n.startsWith('h_')||n==='glasses'?[skull,LIB[n].f]:n==='head'?[headS,tops.tee]:n==='legs'||n==='skirt'?[bottoms.skirt,legs]:n==='pants'||n==='slim'||n==='shoes'?[bottoms.pants,shoes,LIB[n].f]:n==='scarf'?[scarf,skull]:n==='neck'?[skull,tops.tee]:n==='inner'?[tops.coat]:[LIB[n].f,skull,bottoms.slim];let o=0,w=1;for(let i=1;i<=5;i++){const h=.012+.022*i*i*.35;const q=p.map((v,k)=>v+N[k]*h);let d=1;for(const f of fs2)d=Math.min(d,f(q));if(q[1]<.2)d=Math.min(d,q[1]);o+=w*Math.max(0,h-d)/h;w*=.72}return cl(1-o*.42,.12,1)};
let tot=0;const bufs=[];const meta={bones:BN,joints:J,parts:{}};let off=0;const put=b=>{const pad=(4-off%4)%4;if(pad){bufs.push(Buffer.alloc(pad));off+=pad}const o=off;bufs.push(Buffer.from(b.buffer,b.byteOffset,b.byteLength));off+=b.byteLength;return o};
const only=process.argv[2];
for(const n in LIB){if(only&&!n.match(only))continue;const L=LIB[n],g=part(L.f,L.lo,L.hi,L.h,L.t);const nv=g.P.length/3;const P=new Int16Array(nv*3),N=new Int8Array(nv*3),SI=new Uint8Array(nv*4),SW=new Uint8Array(nv*4),AO=new Uint8Array(nv);
 for(let i=0;i<nv;i++){const p=g.P.slice(i*3,i*3+3),nn=g.N.slice(i*3,i*3+3);for(let k=0;k<3;k++){P[i*3+k]=Math.round(p[k]*16000);N[i*3+k]=Math.round(nn[k]*127)}const[a,w]=skin[L.sk](p);let s=0;for(let k=0;k<4;k++){SI[i*4+k]=a[k];SW[i*4+k]=Math.round(w[k]*255);s+=SW[i*4+k]}SW[i*4]+=255-s;AO[i]=Math.round(aoF(n,p,nn)*255)}
 meta.parts[n]={r:L.reg,v:nv,i:g.I.length,P:put(P),N:put(N),SI:put(SI),SW:put(SW),AO:put(AO),I:put(new Uint16Array(g.I))};tot+=g.I.length/3;console.log(n,nv,g.I.length/3)}
fs.writeFileSync('out/chars.bin',Buffer.concat(bufs));fs.writeFileSync('out/chars.json',JSON.stringify(meta));console.log('KB',off>>10);
