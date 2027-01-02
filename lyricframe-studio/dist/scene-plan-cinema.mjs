// A deterministic, real GPU film pipeline. All inputs are bounded scene data, not user shaders.
// Half-float linear HDR, depth-texture reconstruction, light-space shadow tests, lens DOF,
// multiscale bloom and filmic output. Low-power path is explicit, not fake HDR.
export const CINEMA_DEFAULT=Object.freeze({exposure:1.05,bloom:.42,aperture:.38,volume:.32,ambientOcclusion:.65,saturation:1.12,grain:.028,vignette:.21});
export function filmSettings(spec,look='film'){
 if(look==='classic'||spec?.cinema===false)return null;
 return {...CINEMA_DEFAULT,...spec?.cinema,quality:look==='balanced'?'balanced':'film'};
}
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const depthFns=`
float viewDepth(vec2 uv){float d=texture2D(depthTex,clamp(uv,0.,1.)).r;return nearFar.x*nearFar.y/(nearFar.y-d*(nearFar.y-nearFar.x));}
vec3 worldAt(vec2 uv,float d){vec4 p=invVP*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}`;
// Half-float render targets can contain non-finite highlights from a
// near-singular light/material sample. Filtering one NaN spreads it over a
// whole bloom mip tile and produces a black rectangle after tone mapping.
// Sanitize every radiance sample before post-processing accumulation; keep the
// physical HDR range above white, but bound values before nonlinear math.
const finiteHDR=`
float safeLight(float x){return x>=0.?min(x,64.):0.;}
vec3 safeLight(vec3 x){return vec3(safeLight(x.r),safeLight(x.g),safeLight(x.b));}
bool finiteLight(vec3 x){return all(greaterThanEqual(x,vec3(0.)))&&all(lessThanEqual(x,vec3(65504.)));}
float safeTransmittance(float x){return x>=0.&&x<=1.?x:1.;}
`;
const VOLUME=`
varying vec2 vUv;uniform sampler2D depthTex,shadowTex;uniform mat4 invVP,shadowMatrix;uniform vec2 nearFar;uniform vec3 eye,sunDir,sunColor,fogColor;uniform float amount,hasShadow,steps;uniform vec2 noiseScale;
uniform vec3 pointPos[3],pointColor[3];uniform float pointPower[3];
#include <packing>
${depthFns}
${finiteHDR}
float visibility(vec3 p){if(hasShadow<.5)return 1.;vec4 q=shadowMatrix*vec4(p,1.);vec3 s=q.xyz/q.w;if(min(s.x,s.y)<0.||max(s.x,s.y)>1.||s.z>1.||s.z<0.)return 1.;
float depth=unpackRGBAToDepth(texture2D(shadowTex,s.xy));return smoothstep(-.007,.003,depth-s.z+.001);}
void main(){
 float depth=texture2D(depthTex,vUv).r;vec3 end=worldAt(vUv,min(depth,.9999));vec3 ray=normalize(end-eye);float distance=min(length(end-eye),38.);
 float stepSize=distance/steps,trans=1.;vec3 scattering=vec3(0.);
 // Forward-scattering lobe, plus diffuse skylight. Shadow test at every world-space sample.
 float mu=dot(ray,sunDir),phase=.19+1.12*pow(max(mu,0.),6.);
 // Stable spatial dithering (no frame-dependent state).
 float jitter=fract(52.9829189*fract(dot(floor(vUv*noiseScale),vec2(.06711056,.00583715))));
 for(int i=0;i<24;i++){if(float(i)>=steps)break;
  vec3 p=eye+ray*((float(i)+.24+.52*jitter)*stepSize);
  float rho=amount*.043*exp(-max(p.y,0.)*.093)*(.73+.27*sin(p.x*.42+p.z*.33)*sin(p.y*.7+p.z*.13));
  float a=1.-exp(-rho*stepSize);
  float shadow=visibility(p);
  vec3 lit=fogColor*.37+sunColor*phase*(.055+.945*shadow);
  for(int k=0;k<3;k++){vec3 d=pointPos[k]-p;float r=dot(d,d);lit+=pointColor[k]*pointPower[k]/(1.+r*2.3)*.36;}
  scattering+=trans*a*lit;trans*=1.-a;
 }
 gl_FragColor=vec4(safeLight(scattering),safeTransmittance(trans));
}`;
const BLUR=`
varying vec2 vUv;uniform sampler2D inputTex;uniform vec2 offset;uniform float threshold;
${finiteHDR}
void main(){vec3 c=vec3(0.);float g[5];g[0]=.227027;g[1]=.1945946;g[2]=.1216216;g[3]=.054054;g[4]=.016216;
for(int i=-4;i<=4;i++){vec3 v=safeLight(texture2D(inputTex,clamp(vUv+offset*float(i),0.,1.)).rgb);
float l=max(v.r,max(v.g,v.b));if(threshold>0.)v*=smoothstep(threshold,threshold+1.1,l);
c+=v*g[i<0?-i:i];}gl_FragColor=vec4(safeLight(c),1.);}`;
const FINISH=`
varying vec2 vUv;uniform sampler2D picture,depthTex,volumeTex,bloomA,bloomB,bloomC;uniform vec2 res,nearFar;uniform mat4 invVP;uniform float exposure,bloom,aperture,focus,ao,saturation,grain,vignette,volumeOn,focusMix;
${depthFns}
${finiteHDR}
// Recover isolated invalid source texels from nearby valid radiance. This
// branch is rarely taken; ordinary pixels retain their authored color.
vec3 pictureAt(vec2 uv){
 vec3 raw=texture2D(picture,clamp(uv,0.,1.)).rgb;
 if(finiteLight(raw))return safeLight(raw);
 vec3 sum=vec3(0.);float n=0.;
 for(int i=0;i<4;i++){float a=float(i)*1.5707963268;vec2 q=clamp(uv+vec2(cos(a),sin(a))*2./res,0.,1.);vec3 v=texture2D(picture,q).rgb;if(finiteLight(v)){sum+=safeLight(v);n+=1.;}}
 return n>0.?sum/n:safeLight(raw);
}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 float d=viewDepth(vUv);vec3 c=pictureAt(vUv);vec2 px=1./res;
 // Circle of confusion scales with actual lens depth, not the screen edge.
 float coc=clamp(abs(d-focus)/max(d,.15)*aperture*focusMix,0.,1.);
 float radius=coc*min(res.x,res.y)*.032;vec3 accum=c;float weight=1.;
 for(int i=0;i<12;i++){float a=float(i)*2.399963;float r=sqrt((float(i)+.5)/12.);
 vec2 uv=clamp(vUv+vec2(cos(a),sin(a))*r*radius*px,0.,1.);
 float other=viewDepth(uv);float w=(radius>.65?1.:0.)*(d<focus?1.:smoothstep(d-.7,d+.3,other));
 accum+=pictureAt(uv)*w;weight+=w;}
 c=accum/weight;
 // Bounded depth-neighbour occlusion at two world-relative screen radii.
 float occ=0.;float span=clamp(55./max(d,1.),2.,12.)*min(res.x,res.y)/540.;
 for(int j=0;j<8;j++){float a=float(j)*.785398;vec2 dir=vec2(cos(a),sin(a));float h=viewDepth(vUv+dir*px*span);
 float delta=d-h;occ+=smoothstep(.035,.25,delta)*(1.-smoothstep(.38,1.5,delta));}
 c*=1.-ao*.32*(occ/8.);
 vec4 fog=texture2D(volumeTex,vUv);c=c*mix(1.,safeTransmittance(fog.a),volumeOn)+safeLight(fog.rgb)*volumeOn;
 vec3 glow=safeLight(texture2D(bloomA,vUv).rgb)*.50+safeLight(texture2D(bloomB,vUv).rgb)*.31+safeLight(texture2D(bloomC,vUv).rgb)*.19;
 c+=glow*bloom;
 vec2 q=vUv-.5;c*=exposure*(1.-vignette*dot(q,q)*1.55);
 float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,saturation),0.);
 c*=mix(vec3(.95,.98,1.055),vec3(1.045,1.015,.96),smoothstep(.06,.95,l));
 c=aces(safeLight(c));c=mix(c,smoothstep(vec3(0.),vec3(1.),c),.13);
 // Deterministic grain, before the output colorspace conversion.
 c=max(c+(hash(floor(vUv*res))-.5)*grain*.26,0.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
export function createFilmPipeline(T,R,W,H,look='film'){
 const makeTarget=(w,h,depth=false,hdr=true)=>{
  const r=new T.WebGLRenderTarget(Math.max(1,w),Math.max(1,h),{type:hdr?T.HalfFloatType:undefined,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:depth,stencilBuffer:false});
  if(depth)r.depthTexture=new T.DepthTexture(r.width,r.height,T.UnsignedIntType);
  return r;
 };
 let available=look==='film'&&!!T.HalfFloatType&&!!R.getContext().getExtension('EXT_color_buffer_float'),why=available?'HDR depth + volumetric':look==='classic'?'Classic · SDR low power':look==='balanced'?'Balanced · SDR single pass':'Film · SDR fallback (float unavailable)';
 const all=[],materials=[];
 let raw,volume,mips,quad,postScene,postCamera,blur,vol,finish;
 const u=(d)=>Object.fromEntries(Object.entries(d).map(([k,value])=>[k,{value}]));
 const owned=(...args)=>{const r=makeTarget(...args);all.push(r);return r};
 const material=(shader,uniforms)=>{
  const m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:shader,uniforms:u(uniforms),depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending});
  materials.push(m);return m;
 };
 function pass(m,target){quad.material=m;R.setRenderTarget(target);R.render(postScene,postCamera)}
 function set(m,d){for(const [k,value] of Object.entries(d))m.uniforms[k].value=value}
 function ensure(){
  if(raw||!available)return;
  try{
   raw=owned(W,H,true);R.setRenderTarget(raw);
   const gl=R.getContext();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('HDR framebuffer unavailable');
   R.setRenderTarget(null);
   const divisor=look==='balanced'?4:3;volume=owned(Math.ceil(W/divisor),Math.ceil(H/divisor));
   mips=[2,4,8].map(n=>[owned(Math.ceil(W/n),Math.ceil(H/n)),owned(Math.ceil(W/n),Math.ceil(H/n))]);
   postScene=new T.Scene();postCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;postScene.add(quad);
   blur=material(BLUR,{inputTex:null,offset:new T.Vector2(),threshold:0});
   const v=()=>new T.Vector3(),colors=()=>Array.from({length:3},v);
   vol=material(VOLUME,{depthTex:raw.depthTexture,shadowTex:raw.texture,invVP:new T.Matrix4(),shadowMatrix:new T.Matrix4(),nearFar:new T.Vector2(),eye:v(),sunDir:v(),sunColor:v(),fogColor:v(),amount:0,hasShadow:0,steps:look==='balanced'?10:20,noiseScale:new T.Vector2(volume.width,volume.height),pointPos:colors(),pointColor:colors(),pointPower:[0,0,0]});
   finish=material(FINISH,{picture:raw.texture,depthTex:raw.depthTexture,volumeTex:volume.texture,bloomA:mips[0][1].texture,bloomB:mips[1][1].texture,bloomC:mips[2][1].texture,res:new T.Vector2(W,H),nearFar:new T.Vector2(),invVP:new T.Matrix4(),exposure:1,bloom:0,aperture:0,focus:9,ao:0,saturation:1,grain:0,vignette:0,volumeOn:1,focusMix:1});
  }catch(e){available=false;why='Film · SDR fallback (framebuffer unavailable)';R.setRenderTarget(null);disposeTargets()}
 }
 function disposeTargets(){all.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());quad?.geometry.dispose();raw=null}
 function render(scene,camera,v,settings,focus,transition=0){
  ensure();
  if(!available||!settings){R.setRenderTarget(null);R.toneMapping=settings?T.ACESFilmicToneMapping??4:T.NoToneMapping??0;R.toneMappingExposure=settings?Math.min(1.15,settings.exposure):1;R.render(scene,camera);return false}
  R.toneMapping=T.NoToneMapping??0;R.toneMappingExposure=1;
  R.setRenderTarget(raw);R.render(scene,camera);
  const inverse=new T.Matrix4().multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
  const L=v.light,sh=L?.shadow?.map;
  const sun=(L?.position??new T.Vector3(4,8,8)).clone().sub(L?.target?.position??new T.Vector3()).normalize();
  const sunColor=(L?.color??new T.Color('#ffe7c5')).clone().multiplyScalar(Math.min(1.9,L?.intensity??1.3)*.70);
  const points=(v.pointLights??[]).slice(0,3),pos=[],cols=[],power=[];
  for(let i=0;i<3;i++){const p=points[i];pos.push(p?.position??new T.Vector3());cols.push(p?.color??new T.Color(0));power.push(p?Math.min(4,p.intensity*.13):0)}
  const nearFar=new T.Vector2(camera.near,camera.far);
  // Reduce DEPTH based effects at matched portal joins (portal image is a flat aperture).
  const edge=1-transition;
  set(vol,{invVP:inverse,nearFar,eye:camera.position,sunDir:sun,sunColor,fogColor:new T.Color(v.spec.lighting?.fog?.color??v.spec.background),amount:settings.volume*edge,hasShadow:sh?1:0,shadowTex:sh?.texture??raw.texture,shadowMatrix:L?.shadow?.matrix??new T.Matrix4(),pointPos:pos,pointColor:cols,pointPower:power});pass(vol,volume);
  let source=raw.texture;
  for(let i=0;i<mips.length;i++){
   const [a,b]=mips[i];set(blur,{inputTex:source,offset:new T.Vector2(1/a.width,0),threshold:i===0?1.05:0});pass(blur,a);
   set(blur,{inputTex:a.texture,offset:new T.Vector2(0,1/b.height),threshold:0});pass(blur,b);source=b.texture;
  }
  set(finish,{invVP:inverse,nearFar,exposure:settings.exposure,bloom:settings.bloom,aperture:settings.aperture,focus,ao:settings.ambientOcclusion*edge,saturation:settings.saturation,grain:settings.grain,vignette:settings.vignette,focusMix:edge,volumeOn:1});
  pass(finish,null);return true;
 }
 return {render,ensure,get hdr(){ensure();return available},get status(){return why},dispose:disposeTargets};
}

// Directional sky, not a screen-fixed gradient. Seeded star cells and soft horizon.
// Built-in fog still handles legacy scenes; film look mixes actual air scattering.
export function addFilmSky(T,scene,spec){
 const ground=new T.Color(spec.lighting?.fog?.color??spec.background),zenith=new T.Color(spec.cinema?.sky??spec.background);
 const night=zenith.r+zenith.g+zenith.b<.32;
 const horizon=ground.clone().lerp(new T.Color(night?'#8991c9':'#ffeaca'),night?.14:.47);
 const top=zenith.clone().lerp(new T.Color(night?'#101c42':'#70c9ee'),night?.50:.48);
 const dir=new T.Vector3(...(spec.lighting?.key?.position??[4,8,8])).normalize();
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,uniforms:{top:{value:top},horizon:{value:horizon},sun:{value:dir},sunTint:{value:new T.Color(spec.lighting?.key?.color??'#ffe7a8')},night:{value:night?1:0}},vertexShader:'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec3 direction;uniform vec3 top,horizon,sun,sunTint;uniform float night;
float h(vec3 p){p=fract(p*.3183+.1)*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){vec3 d=normalize(direction);vec3 c=mix(horizon,top,pow(max(d.y,0.),.5));float k=max(dot(d,normalize(sun)),0.);
c+=sunTint*(pow(k,18.)*.28+pow(k,2100.)*(night>.5?1.4:4.));
vec3 p=d*104.;float star=h(floor(p));c+=night*step(.980,star)*(1.-smoothstep(.06,.16,length(fract(p)-.5)))*2.8*max(d.y,.05);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
 const sky=new T.Mesh(new T.SphereGeometry(90,24,16),m);sky.renderOrder=-1000;sky.frustumCulled=false;scene.add(sky);return sky;
}

export function createWorldParticles(T,a){
 if(!a||a.density===0)return null;
 const count=Math.round(180*a.density),kind=a.kind,geo=new T.BoxGeometry(1,1,1);
 const mat=new T.MeshStandardMaterial({color:a.color,roughness:.64,emissive:kind==='fireflies'?a.color:'#000000',emissiveIntensity:kind==='fireflies'?2.3:0});
 if(!count){geo.dispose();mat.dispose();return null}
 const mesh=new T.InstancedMesh(geo,mat,count),dummy=new T.Group();mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const rand=i=>{const x=Math.sin(i*127.1+93.7)*43758.5453;return x-Math.floor(x)},wrap=(x,s)=>((x%s)+s)%s;
 const seeds=Array.from({length:count},(_,i)=>Array.from({length:6},(_,j)=>rand(i*7+j)));
 function update(t){
  for(let i=0;i<count;i++){
   const q=seeds[i],fall=kind==='rain'?8:kind==='snow'?.31:kind==='petals'?.45:kind==='dust'?.095:0;
   const x=wrap(q[0]*22+t*(kind==='petals'?.38:.10)+Math.sin(t*.62+i)*.36,22)-11;
   const y=wrap(q[1]*8-fall*t+(kind==='fireflies'?Math.sin(t*1.2+i)*.7:0),8)+.12;
   const z=wrap(q[2]*26+t*.06,26)-16;
   dummy.position.set(x,y,z);dummy.rotation.set(q[3]*6+t*.4,q[4]*6+t*.6,q[5]*6+t*.4);
   const r=(.045+q[4]*.07)*(kind==='dust'?.45:1);
   if(kind==='rain'){dummy.rotation.set(.1,0,-.1);dummy.scale.set(.015,.35+q[3]*.18,.015)}
   else if(kind==='petals')dummy.scale.set(r*1.5,r*.7,r*.18);
   else {const pulse=kind==='fireflies'?.65+.35*Math.sin(t*3+i):1;dummy.scale.setScalar(r*pulse);}
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 }
 return {mesh,update,dispose(){mesh.dispose();geo.dispose();mat.dispose()}};
}
