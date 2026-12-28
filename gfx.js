// Renderer: HDR pipeline, ambient occlusion, bloom, planar floor reflections, film grade and quality levels.
const PI=Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const PHONE=matchMedia('(pointer:coarse)').matches;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.15,420);
const gl=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:false,powerPreference:'high-performance'});
gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.shadowMap.autoUpdate=false;gl.toneMapping=THREE.NoToneMapping;gl.autoClear=true;
const QUAL={Ultra:{ao:1,refl:.6,px:2,bloom:1},High:{ao:1,refl:.4,px:1.4,bloom:1},Low:{ao:0,refl:0,px:PHONE?1.5:1,bloom:1}},QN=Object.keys(QUAL);
let qname=(()=>{try{const q=localStorage.getItem('pf-q');if(QUAL[q])return q}catch{}return PHONE?'Low':'Ultra'})(),qpick=false,res=1;
const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.1)*.125+vn(p*8.2)*.0625;}
vec3 bump(vec3 n,vec3 vp,float h){vec3 a=dFdx(vp),b=dFdy(vp),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);return normalize(abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));}`;

// ---------- floor mirror: the scene is drawn once more from below the floor, then blurred by roughness
const reflRT=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),reflU={uRefl:{value:reflRT.texture},uRM:{value:new THREE.Matrix4()},uRO:{value:1}},vcam=new THREE.PerspectiveCamera(),mirrors=[];
function reflective(mat,strength=.9,blur=3,rough=''){mat.onBeforeCompile=s=>{Object.assign(s.uniforms,reflU);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWP;uniform sampler2D uRefl;uniform mat4 uRM;uniform float uRO;${NOISE}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nfloat sm=fbm(vWP*vec3(.55,1.,.55));roughnessFactor*=.65+sm*.9;${rough}`)
 .replace('#include <opaque_fragment>',`vec4 rp=uRM*vec4(vWP,1.);vec2 ruv=rp.xy/rp.w+(vec2(vn(vWP*9.),vn(vWP*9.+7.))-.5)*.006*roughnessFactor;float ndv=clamp(dot(normalize(vViewPosition),normal),0.,1.);float fr=.05+.95*pow(1.-ndv,4.);
 float lod=clamp(roughnessFactor*${blur.toFixed(1)}*3.6,0.,5.);vec3 rc=textureLod(uRefl,ruv,lod).rgb*.6+textureLod(uRefl,ruv+vec2(0.,.004),lod+1.).rgb*.4;outgoingLight=mix(outgoingLight,min(rc,vec3(6.)),clamp(fr*${strength.toFixed(2)}+.05,0.,.85)*uRO);
 #include <opaque_fragment>`)};mat.customProgramCacheKey=()=>'refl'+strength+blur+rough;return mat}
function mirror(){const p=cam.position,d=V(),u=V(0,1,0).applyQuaternion(cam.quaternion);cam.getWorldDirection(d);vcam.position.set(p.x,-p.y,p.z);vcam.up.set(u.x,-u.y,u.z);vcam.lookAt(p.x+d.x,-p.y-d.y,p.z+d.z);vcam.near=cam.near;vcam.far=cam.far;vcam.updateMatrixWorld();vcam.projectionMatrix.copy(cam.projectionMatrix);vcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
 reflU.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);mirrors.forEach(m=>m.visible=false);gl.setRenderTarget(reflRT);gl.clear();gl.render(scene,vcam);gl.setRenderTarget(null);mirrors.forEach(m=>m.visible=true)}

// ---------- post
const comp=new THREE.EffectComposer(gl,new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,samples:4}));comp.addPass(new THREE.RenderPass(scene,cam));
const ao=new THREE.GTAOPass(scene,cam,8,8);ao.updateGtaoMaterial({radius:.55,distanceExponent:1.6,thickness:1.2,scale:1.25,samples:12,distanceFallOff:1,screenSpaceRadius:false});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,radiusExponent:1,rings:2,samples:12});ao.blendIntensity=.95;
{const ss=ao.setSize.bind(ao);ao.setSize=(w,h)=>ss(Math.ceil(w/2),Math.ceil(h/2));ao.overrideVisibility=function(){scene.traverse(o=>{this._visibilityCache.set(o,o.visible);if(o.isSprite||o.isPoints||o.isLine||o.material?.transparent||o.userData.noao)o.visible=false})};ao.restoreVisibility=function(){scene.traverse(o=>{if(this._visibilityCache.has(o))o.visible=this._visibilityCache.get(o)});this._visibilityCache.clear()}}comp.addPass(ao);
const bloom=new THREE.UnrealBloomPass(new THREE.Vector2(8,8),.34,.62,1.05);comp.addPass(bloom);
const film=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},uT:{value:0},uSpeed:{value:0},uHurt:{value:0},uExp:{value:1.0},uAsp:{value:1}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform float uT,uSpeed,uHurt,uExp,uAsp;
 vec3 aces(vec3 c){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(b*c,0.,1.);}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 c=vUv-.5;float r=dot(c*vec2(uAsp>1.?1.:uAsp,1.),c);vec3 col;vec2 ca=c*r*.006*(1.+uHurt*5.);
 if(uSpeed>.01){col=vec3(0.);for(int i=0;i<8;i++){float k=1.-uSpeed*r*.35*(float(i)+h(vUv+uT))/8.;col+=vec3(texture2D(tDiffuse,.5+c*k+ca).r,texture2D(tDiffuse,.5+c*k).g,texture2D(tDiffuse,.5+c*k-ca).b);}col/=8.;}
 else col=vec3(texture2D(tDiffuse,vUv+ca).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-ca).b);
 col=max(col,0.)*uExp*1.55;col=aces(col);float l=dot(col,vec3(.2126,.7152,.0722));
 col=mix(col,col*vec3(.93,.99,1.10)+vec3(.0,.004,.014),(1.-smoothstep(0.,.45,l))*.8);col=mix(col,col*vec3(1.05,1.0,.94),smoothstep(.4,1.,l));l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,mix(1.13,.05,uHurt));
 col*=1.-smoothstep(.12,.62,r)*.55;col=mix(12.92*col,1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,step(.0031308,col));col+=(h(vUv*913.+fract(uT))-.5)*.022;gl_FragColor=vec4(col,1.);}`});film.renderToScreen=true;comp.addPass(film);
function resize(){const q=QUAL[qname],w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio,q.px)*res;gl.setPixelRatio(pr);gl.setSize(w,h,false);comp.setPixelRatio(pr);comp.setSize(w,h);ao.enabled=!!q.ao;reflU.uRO.value=q.refl?1:0;if(q.refl)reflRT.setSize(Math.ceil(w*pr*q.refl),Math.ceil(h*pr*q.refl));cam.aspect=w/h;film.uniforms.uAsp.value=cam.aspect;cam.updateProjectionMatrix()}addEventListener('resize',resize);
function setQuality(q,byHand){qname=q;res=1;if(byHand){qpick=true;try{localStorage.setItem('pf-q',q)}catch{}}resize()}
// Order matters: shadows once, mirror, main image, then speech bubbles on top without any film effect.
function render(dt){film.uniforms.uT.value=(film.uniforms.uT.value+dt)%10;gl.shadowMap.needsUpdate=true;cam.layers.set(0);cam.updateMatrixWorld();if(QUAL[qname].refl)mirror();comp.render(dt);gl.autoClear=false;gl.setRenderTarget(null);gl.clearDepth();cam.layers.set(1);gl.render(scene,cam);cam.layers.set(0);gl.autoClear=true}
// Too slow: first fewer pixels, then a lower quality level. A level picked by hand is kept.
let slow=0;function adapt(dt){if(document.hidden||dt>.25)return;slow=dt>.024?slow+1:Math.max(0,slow-2);if(slow>45){slow=0;if(res>.62){res*=.84;resize()}else if(!qpick&&qname!=='Low')setQuality(QN[QN.indexOf(qname)+1])}}

// ---------- sky and light: a permanent Vice-coast sunset outside the shop windows
const SUN=V(-7,7.4,21).normalize(),sunCol=new THREE.Color('#ff9a5c');
const sky=new THREE.Mesh(new THREE.SphereGeometry(300,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uS:{value:SUN},uT:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 uS;uniform float uT;${NOISE}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.),s=max(dot(n,uS),0.);vec3 c=mix(vec3(1.9,.72,.22),vec3(1.25,.27,.36),smoothstep(0.,.16,y));c=mix(c,vec3(.42,.13,.46),smoothstep(.12,.36,y));c=mix(c,vec3(.06,.05,.24),smoothstep(.3,.85,y));c=mix(c*.6,c,.4+.6*smoothstep(-.6,.9,dot(normalize(n.xz),normalize(uS.xz))));
 vec2 q=n.xz/(n.y+.13);float f=fbm(vec3(q*1.3+uT*.006,1.))+.35*fbm(vec3(q.x*2.,q.y*7.,4.));float k=smoothstep(.55,.95,f)*smoothstep(.01,.12,n.y);vec3 cl=mix(vec3(.45,.12,.32),vec3(2.4,.75,.42),pow(s,2.)*.8+.15);c=mix(c,cl,k*.75);
 c+=vec3(2.6,1.1,.4)*pow(s,28.)*.6+vec3(4.,2.,.9)*pow(s,300.)+vec3(34.,18.,8.)*smoothstep(.9991,.9995,s);if(n.y<0.)c=vec3(.3,.12,.16);gl_FragColor=vec4(c,1.);}`}));sky.userData.noao=true;scene.add(sky);
const sun=new THREE.DirectionalLight(sunCol,6.5);sun.castShadow=true;sun.shadow.mapSize.setScalar(PHONE?2048:4096);Object.assign(sun.shadow.camera,{left:-26,right:26,top:12,bottom:-11,near:1,far:75});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=3;sun.position.copy(SUN).multiplyScalar(42);scene.add(sun,sun.target);
const key=new THREE.DirectionalLight('#fff1e6',1.25);key.castShadow=true;key.shadow.mapSize.setScalar(PHONE?1024:2048);Object.assign(key.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:.5,far:9});key.shadow.bias=-.0008;key.shadow.normalBias=.03;key.shadow.radius=7;scene.add(key,key.target);
const amb=new THREE.HemisphereLight('#ffe9f2','#7a4b66',.42);scene.add(amb);
const pmrem=new THREE.PMREMGenerator(gl);
{const s=new THREE.Scene(),k=sky.clone();s.add(k);scene.environment=pmrem.fromScene(s,.02).texture}
// Photograph the finished shop, so chrome and glass reflect the real room.
function bakeEnv(){const rt=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType}),c=new THREE.CubeCamera(.2,400,rt);c.position.set(0,2.4,3);const o=reflU.uRO.value;reflU.uRO.value=0;gl.shadowMap.needsUpdate=true;scene.add(c);c.update(gl,scene);scene.remove(c);scene.environment=pmrem.fromCubemap(rt.texture).texture;reflU.uRO.value=o;rt.dispose()}
