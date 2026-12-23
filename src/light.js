// 구운 빛을 재질에 입힌다. 실시간 조명 없이 라이트맵, 꼭짓점 빛, 빛 격자만 읽어서 폰에서도 가볍다.
import * as T from 'three';
export const RANGE=10;
export const U={tP0:{value:null},tP1:{value:null},pMin:{value:new T.Vector3()},pSize:{value:new T.Vector3(1,1,1)},bMin:{value:new T.Vector3()},bMax:{value:new T.Vector3()},bPos:{value:new T.Vector3()},spec:{value:1},gain:{value:1},nLamp:{value:0},lampP:{value:Array.from({length:9},()=>new T.Vector4())},lampC:{value:Array.from({length:9},()=>new T.Vector3())}};
const env=T.ShaderChunk.envmap_physical_pars_fragment.replace(/reflectVec = inverseTransformDirection\( reflectVec, viewMatrix \);/,`reflectVec=inverseTransformDirection(reflectVec,viewMatrix);
 {vec3 a=(bMax-vWP)/reflectVec,b=(bMin-vWP)/reflectVec,m=max(a,b);float d=min(m.x,min(m.y,m.z));vec3 q=vWP+reflectVec*max(d,0.)-bPos;reflectVec=normalize(mix(q,reflectVec,.12));}`);
if(!env.includes('bPos'))console.error('env patch');
export function lit(mat,mode,{lm=null,head='',body='',vhead='',vbody='',uni={},key=''}={}){
 mat.envMapIntensity=1;mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U,uni);if(lm)s.uniforms.tLM={value:lm};
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
varying vec3 vWP;${mode==='lm'?'attribute vec2 lmuv;varying vec2 vLm;':mode==='v'?'attribute vec3 irr;varying vec3 vIrr;':'attribute float ao;varying float vAo;'}${vhead}`).replace('#include <project_vertex>',`#include <project_vertex>
{vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWP=(modelMatrix*wq).xyz;}${mode==='lm'?'vLm=lmuv;':mode==='v'?'vIrr=irr;':'vAo=ao;'}${vbody}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform highp sampler3D tP0,tP1;uniform vec3 pMin,pSize,bMin,bMax,bPos;uniform float spec,gain;uniform int nLamp;uniform vec4 lampP[9];uniform vec3 lampC[9];${mode==='lm'?'uniform sampler2D tLM;varying vec2 vLm;':mode==='v'?'varying vec3 vIrr;':'varying float vAo;'}${head}`)
  .replace('#include <envmap_physical_pars_fragment>',env).replace('#include <map_fragment>','#include <map_fragment>\n'+body)
  .replace('#include <lights_fragment_maps>',`
vec3 pc=(vWP-pMin)/pSize;vec3 p0=texture(tP0,pc).rgb;p0*=p0*${RANGE.toFixed(1)};vec3 pd=(texture(tP1,pc).rgb-.5)*4.;vec3 wN=inverseTransformDirection(normal,viewMatrix);
${mode==='probe'?`vec3 E=p0*max(.14+.10*dot(wN,vec3(0.,-1.,0.)),1.+dot(pd,wN)*.92)*vAo;`:`${mode==='lm'?'vec3 E=texture2D(tLM,vLm).rgb;':'vec3 E=vIrr;'}E*=E*${RANGE.toFixed(1)};vec3 wG=inverseTransformDirection(nonPerturbedNormal,viewMatrix);E*=clamp((1.35+dot(pd,wN))/(1.35+dot(pd,wG)),.45,1.7);`}
E*=gain;
// 간식부스, 기도함 같은 곳의 작은 등불
for(int i=0;i<9;i++){if(i>=nLamp)break;vec3 q=lampP[i].xyz-vWP;float d2=dot(q,q),w=1.-d2/(lampP[i].w*lampP[i].w);if(w>0.)E+=lampC[i]*w*w*max(0.,dot(wN,q)/sqrt(d2+1e-4)*.8+.2)/(d2+.35)${mode==='probe'?'*mix(1.,vAo,.7)':''};}
irradiance+=E;
#if defined(USE_ENVMAP)
{float l0=dot(p0,vec3(.3,.6,.1)),l1=dot(E,vec3(.3,.6,.1));radiance+=getIBLRadiance(geometryViewDir,normal,material.roughness)*spec*clamp(.12+.95*l1/(l0+.01),0.,1.15);}
#endif`).replace('#include <opaque_fragment>','#include <opaque_fragment>\nif(any(isnan(gl_FragColor.rgb))||any(isinf(gl_FragColor.rgb)))gl_FragColor.rgb=vec3(0.);gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,5.);')};
 mat.customProgramCacheKey=()=>mode+key;return mat}
export function probeTex(bin,n){const N=n[0]*n[1]*n[2],a=new Uint8Array(N*4),b=new Uint8Array(N*4);for(let i=0;i<N;i++){for(let k=0;k<3;k++){a[i*4+k]=bin[i*6+k];b[i*4+k]=bin[i*6+3+k]}a[i*4+3]=b[i*4+3]=255}return[a,b].map(d=>{const t=new T.Data3DTexture(d,...n);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t})}
