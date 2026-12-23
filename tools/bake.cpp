// Diffuse GI baker: lightmap charts, vertex irradiance, L1-SH probes. Spot + area lights, multi-bounce.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <omp.h>
using namespace std;typedef float F;
struct V{F x,y,z;V(F a=0,F b=0,F c=0):x(a),y(b),z(c){}V operator+(V o)const{return{x+o.x,y+o.y,z+o.z};}V operator-(V o)const{return{x-o.x,y-o.y,z-o.z};}V operator*(F s)const{return{x*s,y*s,z*s};}V operator*(V o)const{return{x*o.x,y*o.y,z*o.z};}F operator[](int i)const{return(&x)[i];}};
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static inline V norm(V a){return a*(1/sqrtf(dot(a,a)+1e-20f));}static inline V vmin(V a,V b){return{min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}static inline V vmax(V a,V b){return{max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Rng{uint64_t s;Rng(uint64_t a){s=a*0x9E3779B97F4A7C15ull+0x1234567;next();next();}uint32_t next(){s^=s<<13;s^=s>>7;s^=s<<17;return(uint32_t)(s>>32);}F f(){return next()*2.3283064e-10f*.999999f;}};
struct Tri{V a,e1,e2,n;int m;};struct Mat{V al,em;};struct Spot{V p,d,c;F ci,co,r;};struct Chart{V o,u,v,n;int w,h;};
vector<Tri>T;vector<Mat>M;vector<Spot>S;vector<Chart>C;
struct Node{V lo,hi;int l,r,s,n;};vector<Node>N;vector<int>ID;
int build(int s,int e){int id=N.size();N.push_back({});V lo(1e9,1e9,1e9),hi(-1e9,-1e9,-1e9),cl=lo,ch=hi;for(int i=s;i<e;i++){Tri&t=T[ID[i]];V b=t.a+t.e1,c=t.a+t.e2;lo=vmin(lo,vmin(t.a,vmin(b,c)));hi=vmax(hi,vmax(t.a,vmax(b,c)));V m=(t.a+b+c)*(1/3.f);cl=vmin(cl,m);ch=vmax(ch,m);}
 N[id].lo=lo-V(1e-4,1e-4,1e-4);N[id].hi=hi+V(1e-4,1e-4,1e-4);N[id].s=s;N[id].n=e-s;N[id].l=-1;if(e-s<=3)return id;
 F best=1e30;int bx=-1,bb=0;const int B=16;for(int ax=0;ax<3;ax++){F w=ch[ax]-cl[ax];if(w<1e-6)continue;int cnt[B]={};V l[B],h[B];for(int i=0;i<B;i++){l[i]=V(1e9,1e9,1e9);h[i]=V(-1e9,-1e9,-1e9);}
  for(int i=s;i<e;i++){Tri&t=T[ID[i]];V b=t.a+t.e1,c=t.a+t.e2;F m=(t.a[ax]+b[ax]+c[ax])/3;int k=min(B-1,(int)((m-cl[ax])/w*B));cnt[k]++;l[k]=vmin(l[k],vmin(t.a,vmin(b,c)));h[k]=vmax(h[k],vmax(t.a,vmax(b,c)));}
  F ra[B];int rc[B];V L(1e9,1e9,1e9),H(-1e9,-1e9,-1e9);int c=0;for(int i=B-1;i>0;i--){L=vmin(L,l[i]);H=vmax(H,h[i]);c+=cnt[i];V d=H-L;ra[i]=c?d.x*d.y+d.y*d.z+d.z*d.x:0;rc[i]=c;}
  L=V(1e9,1e9,1e9);H=V(-1e9,-1e9,-1e9);c=0;for(int i=0;i<B-1;i++){L=vmin(L,l[i]);H=vmax(H,h[i]);c+=cnt[i];if(!c||!rc[i+1])continue;V d=H-L;F co=c*(d.x*d.y+d.y*d.z+d.z*d.x)+rc[i+1]*ra[i+1];if(co<best){best=co;bx=ax;bb=i;}}}
 int mid;if(bx<0)mid=(s+e)/2;else{F w=ch[bx]-cl[bx];mid=partition(ID.begin()+s,ID.begin()+e,[&](int i){Tri&t=T[i];F m=(t.a[bx]*3+t.e1[bx]+t.e2[bx])/3;return min(B-1,(int)((m-cl[bx])/w*B))<=bb;})-ID.begin();if(mid==s||mid==e)mid=(s+e)/2;}
 int l=build(s,mid);int r=build(mid,e);N[id].l=l;N[id].r=r;return id;}
struct Hit{F t;int i;};
static inline bool boxhit(const Node&n,V o,V inv,F tm,F&t0){F a=(n.lo.x-o.x)*inv.x,b=(n.hi.x-o.x)*inv.x,lo=min(a,b),hi=max(a,b);a=(n.lo.y-o.y)*inv.y;b=(n.hi.y-o.y)*inv.y;lo=max(lo,min(a,b));hi=min(hi,max(a,b));a=(n.lo.z-o.z)*inv.z;b=(n.hi.z-o.z)*inv.z;lo=max(lo,min(a,b));hi=min(hi,max(a,b));t0=lo;return hi>=max(lo,0.f)&&lo<tm;}
bool trace(V o,V d,F tm,Hit&h,bool any){V inv(1/(fabsf(d.x)<1e-9f?1e-9f:d.x),1/(fabsf(d.y)<1e-9f?1e-9f:d.y),1/(fabsf(d.z)<1e-9f?1e-9f:d.z));int st[64],sp=0;st[sp++]=0;h.t=tm;h.i=-1;F t0;
 while(sp){const Node&n=N[st[--sp]];if(!boxhit(n,o,inv,h.t,t0))continue;if(n.l<0){for(int k=n.s;k<n.s+n.n;k++){const Tri&t=T[ID[k]];V p=cross(d,t.e2);F det=dot(t.e1,p);if(fabsf(det)<1e-12f)continue;F id=1/det;V q=o-t.a;F u=dot(q,p)*id;if(u<0||u>1)continue;V r=cross(q,t.e1);F v=dot(d,r)*id;if(v<0||u+v>1)continue;F tt=dot(t.e2,r)*id;if(tt>1e-4f&&tt<h.t){h.t=tt;h.i=ID[k];if(any)return true;}}}
  else{F a,b;bool ha=boxhit(N[n.l],o,inv,h.t,a),hb=boxhit(N[n.r],o,inv,h.t,b);if(ha&&hb){if(a<b){st[sp++]=n.r;st[sp++]=n.l;}else{st[sp++]=n.l;st[sp++]=n.r;}}else if(ha)st[sp++]=n.l;else if(hb)st[sp++]=n.r;}}
 return h.i>=0;}
V AMB;vector<int>AL;vector<F>AC;F ATot=0;
static void basis(V n,V&t,V&b){t=norm(fabsf(n.x)>.5f?cross(n,V(0,1,0)):cross(n,V(1,0,0)));b=cross(n,t);}
// one light sample: returns radiance*geometry arriving from direction wi (as irradiance without cosine at receiver)
struct LS{V wi,E;};
static inline bool vis(V p,V q){V d=q-p;F l=sqrtf(dot(d,d));Hit h;return !trace(p,d*(1/l),l-2e-3f,h,true);}
struct Cand{V wi,e,q;F w;};
template<class Fn>void lights(V p,V n,Rng&r,Fn fn,bool allspots){
 int ns=S.size();Cand pick;F W=0;for(int k=0;k<ns;k++){const Spot&s=S[k];V q=s.p;if(s.r>0){V t,b;basis(s.d,t,b);F a=6.2831853f*r.f(),R=s.r*sqrtf(r.f());q=q+t*(cosf(a)*R)+b*(sinf(a)*R);}V d=q-p;F l2=dot(d,d);F l=sqrtf(l2);V wi=d*(1/l);F c=-dot(wi,s.d);if(c<=s.co)continue;F cn=dot(wi,n);if(!allspots&&cn<=0)continue;F x=min(1.f,(c-s.co)/(s.ci-s.co));x=x*x*(3-2*x);V e=s.c*(x/max(l2,.05f));if(allspots){fn(wi,e,q);continue;}F w=(e.x+e.y+e.z)*cn;if(w<=0)continue;W+=w;if(r.f()*W<w){pick={wi,e,q,w};}}
 if(!allspots&&W>0)fn(pick.wi,pick.e*(W/pick.w),pick.q);
 if(ATot>0){F WA=0;Cand pa;const int NC=6;for(int j=0;j<NC;j++){F u=r.f()*ATot;int k=lower_bound(AC.begin(),AC.end(),u)-AC.begin();k=min(k,(int)AL.size()-1);const Tri&t=T[AL[k]];F a=sqrtf(r.f()),b=r.f();V q=t.a+t.e1*(a*(1-b))+t.e2*(a*b);V e=M[t.m].em;F pw=(e.x+e.y+e.z);V d=q-p;F l2=dot(d,d);V wi=d*(1/sqrtf(l2));F c=-dot(wi,t.n);if(c<=0)continue;F cn=n.x==0&&n.y==0&&n.z==0?1.f:dot(wi,n);if(cn<=0)continue;V E=e*(c/max(l2,1e-3f)*ATot/pw);F w=(E.x+E.y+E.z)*cn;WA+=w;if(r.f()*WA<w)pa={wi,E,q,w};}
  if(WA>0)fn(pa.wi,pa.e*(WA/pa.w/NC),pa.q);}}
static V cosdir(V n,Rng&r){V t,b;basis(n,t,b);F u=r.f(),a=6.2831853f*r.f(),s=sqrtf(u);return norm(t*(cosf(a)*s)+b*(sinf(a)*s)+n*sqrtf(max(0.f,1-u)));}
// radiance leaving hit surface toward ray, excluding emission
V radiance(V o,V d,Rng&r,int&back,F&dist){V L,thr(1,1,1);back=0;dist=1e9;for(int b=0;b<7;b++){Hit h;if(!trace(o,d,1e4,h,false))break;const Tri&t=T[h.i];V n=t.n;if(b==0)dist=h.t;if(dot(n,d)>0){if(b==0)back=1;break;}
  V al=M[t.m].al;V p=o+d*h.t+n*1.5e-3f;V E;L=L+thr*AMB*(.35f+al.y);lights(p,n,r,[&](V wi,V e,V q){F c=dot(wi,n);if(c>0&&vis(p,q))E=E+e*c;},false);
  thr=thr*al;L=L+thr*E*(1/3.14159265f);F q=max(thr.x,max(thr.y,thr.z));if(b>2){if(r.f()>q)break;thr=thr*(1/q);}o=p;d=cosdir(n,r);}return L;}
int main(int c,char**v){FILE*f=fopen(v[1],"rb");int spp=atoi(v[3]);if(c>6)AMB=V(atof(v[4]),atof(v[5]),atof(v[6]));int H[8];fread(H,4,8,f);auto R3=[&](){F a[3];fread(a,4,3,f);return V(a[0],a[1],a[2]);};auto R1=[&](){F a;fread(&a,4,1,f);return a;};
 for(int i=0;i<H[1];i++){Mat m;m.al=R3();m.em=R3();M.push_back(m);}for(int i=0;i<H[0];i++){Tri t;t.a=R3();V b=R3(),cc=R3();t.m=(int)R1();t.e1=b-t.a;t.e2=cc-t.a;V n=cross(t.e1,t.e2);if(dot(n,n)<1e-14f)continue;t.n=norm(n);T.push_back(t);}
 for(int i=0;i<H[2];i++){Spot s;s.p=R3();s.d=norm(R3());s.c=R3();s.ci=R1();s.co=R1();s.r=R1();S.push_back(s);}
 for(int i=0;i<H[3];i++){Chart k;k.o=R3();k.u=R3();k.v=R3();k.n=R3();k.w=(int)R1();k.h=(int)R1();C.push_back(k);}
 vector<V>P;for(int i=0;i<H[4];i++)P.push_back(R3());vector<V>VP,VN;for(int i=0;i<H[5];i++){VP.push_back(R3());VN.push_back(R3());}fclose(f);
 ID.resize(T.size());for(size_t i=0;i<T.size();i++)ID[i]=i;N.reserve(T.size()*2);build(0,T.size());
 for(size_t i=0;i<T.size();i++){V e=M[T[i].m].em;F p=e.x+e.y+e.z;if(p>0){V x=cross(T[i].e1,T[i].e2);ATot+=p*.5f*sqrtf(dot(x,x));AL.push_back(i);AC.push_back(ATot);}}
 fprintf(stderr,"tris %zu nodes %zu area %zu spots %zu charts %zu probes %zu verts %zu\n",T.size(),N.size(),AL.size(),S.size(),C.size(),P.size(),VP.size());
 struct Job{int k,y;};vector<Job>J;vector<size_t>off;size_t tot=0;for(size_t k=0;k<C.size();k++){off.push_back(tot);tot+=(size_t)C[k].w*C[k].h;for(int y=0;y<C[k].h;y++)J.push_back({(int)k,y});}
 vector<F>out(tot*4),pout(P.size()*13),vout(VP.size()*4);
 // gather irradiance over a small footprint
 auto gather=[&](auto pos,V n,int N0,Rng&r,F*o4){V E;int bk=0;int side=max(1,(int)sqrtf(N0));int n2=side*side;V t,b;basis(n,t,b);for(int i=0;i<n2;i++){V p=pos(r)+n*2e-3f;if(i%4==0||n2<16){F w=n2<16?1:(F)n2/((n2+3)/4);lights(p,n,r,[&](V wi,V e,V q){F cc=dot(wi,n);if(cc>0&&vis(p,q))E=E+e*(cc*w);},true);}
   F u=(i%side+r.f())/side,a=6.2831853f*((i/side+r.f())/side),s=sqrtf(u);V d=norm(t*(cosf(a)*s)+b*(sinf(a)*s)+n*sqrtf(max(0.f,1-u)));int back;F ds;V L=radiance(p,d,r,back,ds);bk+=back;F m=max(L.x,max(L.y,L.z));if(m>6)L=L*(6/m);E=E+L*3.14159265f;}
  E=E*(1.f/n2);o4[0]=E.x;o4[1]=E.y;o4[2]=E.z;o4[3]=(F)bk/n2;};
 #pragma omp parallel for schedule(dynamic,2)
 for(size_t j=0;j<J.size();j++){const Chart&k=C[J[j].k];int y=J[j].y;Rng r(j*7919+13);for(int x=0;x<k.w;x++){F*o=&out[(off[J[j].k]+(size_t)y*k.w+x)*4];gather([&](Rng&r){F s=min(1.f,max(0.f,(x-.5f+r.f()*1.0f)/(k.w-1))),t=min(1.f,max(0.f,(y-.5f+r.f()*1.0f)/(k.h-1)));s=.0005f+s*.999f;t=.0005f+t*.999f;return k.o+k.u*s+k.v*t;},k.n,spp,r,o);}}
 #pragma omp parallel for schedule(dynamic,64)
 for(size_t i=0;i<VP.size();i++){Rng r(i*104729+7);V p=VP[i],n=VN[i];gather([&](Rng&){return p+n*4e-3f;},n,spp,r,&vout[i*4]);}
 int ps=spp*2;
 #pragma omp parallel for schedule(dynamic,8)
 for(size_t i=0;i<P.size();i++){Rng r(i*31337+3);V p=P[i];V c0,cx,cy,cz;int bk=0;F mind=1e9;auto acc=[&](V L,V d){c0=c0+L*.282095f;cx=cx+L*(.488603f*d.x);cy=cy+L*(.488603f*d.y);cz=cz+L*(.488603f*d.z);};for(int s=0;s<ps;s++){lights(p,V(0,0,0),r,[&](V wi,V e,V q){if(vis(p,q))acc(e,wi);},true);F z=1-2*(s+r.f())/ps,a=6.2831853f*r.f(),q=sqrtf(max(0.f,1-z*z));V d(q*cosf(a),z,q*sinf(a));int back;F ds;V L=radiance(p,d,r,back,ds);bk+=back;acc(L*12.5663706f,d);}
  F w=1.f/ps;F*o=&pout[i*13];V q[4]={c0*(w*.886227f),cx*(w*1.023327f),cy*(w*1.023327f),cz*(w*1.023327f)};for(int a=0;a<4;a++){o[a*3]=q[a].x;o[a*3+1]=q[a].y;o[a*3+2]=q[a].z;}o[12]=(F)bk/ps;}
 f=fopen(v[2],"wb");fwrite(out.data(),4,out.size(),f);fwrite(vout.data(),4,vout.size(),f);fwrite(pout.data(),4,pout.size(),f);fclose(f);}
