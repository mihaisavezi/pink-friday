// The shop: renderer, geometry helpers, floor plan, stock models, trolleys and people.
const PI=Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const PHONE=matchMedia('(pointer:coarse)').matches;
const scene=new THREE.Scene();scene.background=new THREE.Color('#ffc6dc');scene.fog=new THREE.Fog('#ffc6dc',40,85);
const cam=new THREE.PerspectiveCamera(42,1,.5,140);
const gl=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,powerPreference:'high-performance'});
gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.0;
let res=1;function resize(){gl.setPixelRatio(Math.min(devicePixelRatio,PHONE?1.6:2)*res);gl.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?58:42;cam.updateProjectionMatrix()}addEventListener('resize',resize);resize();

// ---------- geometry: parts are merged into one mesh with colour per vertex
const G={};const rb=(w,h,d,r=.05)=>G[[w,h,d,r]]??=(()=>{r=Math.min(r,w/2.01,h/2.01,d/2.01);const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*r),bevelSize:r,bevelThickness:r,bevelSegments:3,curveSegments:1}).translate(0,0,-(d/2-r))})();
const sph=(r=1,a=20,b=14)=>G['s'+[r,a,b]]??=new THREE.SphereGeometry(r,a,b),cyl=(a,b,h,n=20)=>G['c'+[a,b,h,n]]??=new THREE.CylinderGeometry(a,b,h,n),tor=(r,t,arc=PI*2)=>G['t'+[r,t,arc]]??=new THREE.TorusGeometry(r,t,8,24,arc),cap=(r,h)=>G['p'+[r,h]]??=new THREE.CapsuleGeometry(r,h,6,14),lathe=(...p)=>G['l'+p]??=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),24);
const E_=new THREE.Euler(),M4=new THREE.Matrix4(),QQ=new THREE.Quaternion();
// part: [geometry, colour, position, rotation, scale]
function merge(parts){let n=0,m=0;for(const p of parts){n+=p[0].attributes.position.count;m+=p[0].index?p[0].index.count:p[0].attributes.position.count}const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),I=new Uint32Array(m);let o=0,q=0;const v=V(),c=new THREE.Color(),nm3=new THREE.Matrix3();
 for(const[g,col,t=[0,0,0],r=[0,0,0],s=1]of parts){const sc=Array.isArray(s)?V(...s):V(s,s,s);M4.compose(V(...t),QQ.setFromEuler(E_.set(...r)),sc);nm3.getNormalMatrix(M4);c.set(col);const a=g.attributes.position,b=g.attributes.normal;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(M4).toArray(P,(o+i)*3);v.fromBufferAttribute(b,i).applyMatrix3(nm3).normalize().toArray(N,(o+i)*3);c.toArray(C,(o+i)*3)}
  if(g.index)for(let i=0;i<g.index.count;i++)I[q++]=g.index.getX(i)+o;else for(let i=0;i<a.count;i++)I[q++]=i+o;o+=a.count}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(I,1));return g}
const toy=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.48,clearcoat:.35,clearcoatRoughness:.35}),cloth=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}),gold=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.22,metalness:.55,clearcoat:1});
const mesh=(geo,mat=toy,shadow=true)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=shadow;return m};

// ---------- lettering
function text(t,{w=512,h=128,bg,fg='#fff',font="'Bowlby One'",wt=400,pad=16,r=0}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(bg){x.fillStyle=bg;x.beginPath();x.roundRect(0,0,w,h,r);x.fill()}let z=h*.78;do x.font=`${wt} ${z}px ${font}, sans-serif`;while(x.measureText(t).width>w-pad*2&&(z-=2)>8);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h*.53);const k=new THREE.CanvasTexture(c);k.colorSpace=THREE.SRGBColorSpace;k.anisotropy=8;return k}
const board=(t,w,h,o)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:text(t,{w:Math.round(w/h*160),h:160,...o}),roughness:.6,transparent:!o.bg||!!o.r}));return m};
function bubble(t,bg='#fff',fg='#16181d',k=1){const c=document.createElement('canvas'),x=c.getContext('2d'),f='800 40px Figtree, sans-serif';x.font=f;const L=[];let l='';for(const w of String(t).split(' ')){const n=l?l+' '+w:w;if(x.measureText(n).width>430&&l){L.push(l);l=w}else l=n}L.push(l);const w=Math.max(...L.map(s=>x.measureText(s).width))+48,h=L.length*46+26;c.width=w;c.height=h+16;x.font=f;x.fillStyle=bg;x.beginPath();x.roundRect(0,0,w,h,24);x.fill();x.beginPath();x.moveTo(w/2-14,h-1);x.lineTo(w/2,h+15);x.lineTo(w/2+14,h-1);x.fill();x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';L.forEach((s,i)=>x.fillText(s,w/2,37+i*46));
 const m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:m,depthTest:false,toneMapped:false,fog:false}));s.scale.set(w*.0085*k,(h+16)*.0085*k,1);s.center.set(.5,0);s.renderOrder=9;return s}
const priceMat={};function price(p,hero){const k=p+(hero?'h':'');if(!priceMat[k]){const c=document.createElement('canvas');c.width=160;c.height=88;const x=c.getContext('2d');x.fillStyle=hero?'#ff2d78':p>=35?'#ffd400':'#fff';x.beginPath();x.roundRect(2,2,156,84,18);x.fill();x.fillStyle=hero?'#fff':'#16181d';x.font="400 50px 'Bowlby One', sans-serif";x.textAlign='center';x.textBaseline='middle';x.fillText('£'+p,80,47);const m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace;priceMat[k]=new THREE.SpriteMaterial({map:m,toneMapped:false})}const s=new THREE.Sprite(priceMat[k]);s.scale.set(hero?1.5:.72,hero?.82:.40,1);return s}

// ---------- light
{const s=new THREE.Scene(),add=(c,i,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};s.add(new THREE.Mesh(new THREE.SphereGeometry(20),new THREE.MeshBasicMaterial({color:'#6d4a5e',side:THREE.BackSide})));for(let i=-2;i<=2;i++)add('#fff6ec',3.0,1.6,16,i*4.5,9,0);add('#ff9ec6',.8,20,8,0,2,-14);add('#bfe0ff',.8,20,8,0,2,14);scene.environment=new THREE.PMREMGenerator(gl).fromScene(s,.03).texture}
const sun=new THREE.DirectionalLight('#fff0da',3.1);sun.castShadow=true;sun.shadow.mapSize.set(PHONE?1024:2048,PHONE?1024:2048);Object.assign(sun.shadow.camera,{left:-15,right:15,top:14,bottom:-14,near:1,far:50});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=5;scene.add(sun,sun.target);
const amb=new THREE.HemisphereLight('#fff4fa','#d9668f',.62);scene.add(amb);

// ---------- floor plan. Boxes: x, z, half width, half depth. Slots hold one item each.
const HX=21,ZB=-13,ZF=13.5,BOX=[],SLOTS=[],GOND=[];
for(const z of[-7.6,-1.2,5.2])for(const x of[-14.4,-5.4,5.4,14.4]){if(z===-1.2&&Math.abs(x)<8)continue;GOND.push([x,z]);BOX.push([x,z,2.9,.8]);for(const s of[1,-1])for(const k of[-1.9,0,1.9])SLOTS.push({x:x+k,z:z+s*.45,y:1.02,ax:x+k,az:z+s*1.62})}
for(let x=-17;x<=17;x+=4.25)SLOTS.push({x,z:ZB+.55,y:1.02,ax:x,az:ZB+1.95});BOX.push([0,ZB+.4,HX,.75]);
const HERO={x:0,z:-1.2,y:.75};BOX.push([0,-1.2,.62,.62]);
const TILLS=[{x:-9.5,z:10.2},{x:9.5,z:10.2}];for(const t of TILLS)BOX.push([t.x,t.z+2.0,2.2,.5]);
const PUDDLES=[[-9.9,1.9,1.35],[9.9,-4.4,1.35],[0,7.9,1.3]];
const SPAWN=[[-3,11.6],[3,11.6],[-1,12.2],[1,12.2],[-5,12],[5,12]];
const shop=new THREE.Group();scene.add(shop);
function buildShop(){
 // terrazzo tiles with a pink racing line of an aisle
 const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#fbe6df':'#f3a9c1';x.fillRect(i*256,j*256,256,256)}for(let i=0;i<2600;i++){x.fillStyle=['#ff9dc0','#ffcf70','#9fd9c6','#d9b3c0','#ffffff'][i%5];x.globalAlpha=.55;x.beginPath();x.ellipse(Math.random()*1024,Math.random()*1024,2+Math.random()*6,1.5+Math.random()*3.5,Math.random()*3,0,7);x.fill()}x.globalAlpha=1;x.strokeStyle='#d98ba6';x.lineWidth=3;for(let i=0;i<=4;i++){x.beginPath();x.moveTo(i*256,0);x.lineTo(i*256,1024);x.moveTo(0,i*256);x.lineTo(1024,i*256);x.stroke()}
 const ft=new THREE.CanvasTexture(c);ft.colorSpace=THREE.SRGBColorSpace;ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(8,6);ft.anisotropy=8;const fl=new THREE.Mesh(new THREE.PlaneGeometry(48,36).rotateX(-PI/2),new THREE.MeshPhysicalMaterial({map:ft,roughness:.34,clearcoat:.5,clearcoatRoughness:.12}));fl.receiveShadow=true;shop.add(fl);
 // soft contact shade under furniture
 const sc=document.createElement('canvas');sc.width=sc.height=128;const y=sc.getContext('2d');y.filter='blur(12px)';y.fillStyle='#5b1030';y.fillRect(26,26,76,76);const st=new THREE.CanvasTexture(sc),shade=(x,z,w,d)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w*2.9,d*2.9).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:st,transparent:true,opacity:.6,depthWrite:false}));m.position.set(x,.008,z);shop.add(m)};BOX.forEach(b=>shade(...b));
 const P=[],W='#fff7f2',K='#ff3f7f',D='#c9285f';
 GOND.forEach(([x,z],i)=>{const col=['#ff3f7f','#ffb703','#12a77b','#8a4dff','#2f7dff'][i%5];P.push([rb(5.8,.22,1.6,.05),col,[x,.11,z]],[rb(5.6,.75,.2,.04),W,[x,.6,z]],[rb(5.8,.1,1.6,.04),W,[x,.97,z]],[rb(5.8,.12,.06,.02),col,[x,.92,z+.8]],[rb(5.8,.12,.06,.02),col,[x,.92,z-.8]],[rb(5.4,.62,.14,.05),col,[x,1.42,z]]);for(const e of[-2.8,2.8])P.push([rb(.12,.95,1.5,.04),W,[x+e,.5,z]]);
  for(const s of[1,-1])for(let k=0;k<13;k++){const cc=['#ff9ec4','#ffd977','#9fe0cb','#c9b3ff','#ffffff','#ff6f9f'][(k*7+i*3+(s>0?1:0))%6],h=.3+((k*37+i*11)%5)*.05;P.push([(k+i)%3?rb(.3,h,.32,.04):cyl(.13,.15,h,12),cc,[x-2.5+k*.417,.22+h/2,z+s*.5]])}
  const b=board(DEPTS[i],5.2,.56,{fg:'#fff'});b.position.set(x,1.42,z+.085);shop.add(b)});
 // back wall
 P.push([rb(HX*2+1,5.4,.3,.05),'#ff8fb8',[0,2.7,ZB-.5]],[rb(HX*2,.25,1.5,.05),K,[0,.12,ZB+.4]],[rb(HX*2,.1,1.5,.04),W,[0,.97,ZB+.4]],[rb(HX*2,.12,.06,.02),K,[0,.92,ZB+1.13]],[rb(HX*2,.8,.2,.04),W,[0,.55,ZB]]);for(let k=0;k<92;k++){const h=.3+((k*37)%5)*.05;P.push([k%3?rb(.32,h,.3,.04):cyl(.14,.16,h,12),['#ffd977','#ff9ec4','#ffffff','#9fe0cb','#c9b3ff'][k*3%5],[-20.4+k*.45,.24+h/2,ZB+.8]])}
 for(let k=0;k<43;k++)P.push([rb(.5,.05,.08,.02),k%2?'#ff7aa9':'#ffb0cd',[-21+k,3.9,ZB-.32]]);
 // side walls, windows, front
 for(const s of[-1,1]){P.push([rb(.3,3.2,28,.05),'#ffb0cd',[s*(HX+.4),1.6,0]],[rb(.4,.5,28,.05),K,[s*(HX+.38),.25,0]]);for(const z of[-9,-3,3,9])P.push([rb(.1,1.6,3.8,.05),'#fff0c9',[s*(HX+.23),1.9,z]])}
 for(const s of[-1,1])P.push([rb(15,.5,.4,.1),K,[s*13.6,.25,ZF+.4]],[cyl(.12,.12,3,16),W,[s*6,1.5,ZF+.4]]);
 // tills
 TILLS.forEach((t,i)=>{P.push([rb(4.4,.85,1,.08),W,[t.x,.42,t.z+2]],[rb(4.5,.12,1.1,.05),K,[t.x,.88,t.z+2]],[rb(2.6,.05,.7,.02),'#2a2d35',[t.x-.6,.95,t.z+2]],[rb(.7,.5,.08,.04),'#22252c',[t.x+1.5,1.45,t.z+2],[-.2,0,0]],[cyl(.05,.05,.4,10),'#8b95a3',[t.x+1.5,1.1,t.z+2]]);const g=board('PAY HERE',2.5,.5,{fg:'#fff'});g.position.set(t.x-.6,.45,t.z+1.49);g.rotation.y=PI;shop.add(g);const s=mesh(sph(.7));s.visible=false;
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.62,1.9,48).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:'#12a77b',transparent:true,opacity:.95,toneMapped:false}));ring.position.set(t.x,.03,t.z);const disc=new THREE.Mesh(new THREE.CircleGeometry(1.6,48).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:'#9af0d0',transparent:true,opacity:.5}));disc.position.set(t.x,.02,t.z);const lab=new THREE.Mesh(new THREE.PlaneGeometry(2.2,.75).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:text('TILL',{w:384,h:130,fg:'#0b6b4e'}),transparent:true}));lab.position.set(t.x,.035,t.z);shop.add(ring,disc,lab);t.ring=ring});
 // plinth
 P.push([cyl(.8,.95,.3,32),K,[HERO.x,.15,HERO.z]],[cyl(.62,.7,.45,32),W,[HERO.x,.5,HERO.z]],[tor(.72,.06),'#ffc93c',[HERO.x,.32,HERO.z],[PI/2,0,0]]);
 // plants, balloons, bunting
 for(const[x,z]of[[-19.6,11.6],[19.6,11.6],[-19.8,-10.4],[19.8,-10.4]]){P.push([cyl(.5,.36,.7,18),'#fff',[x,.35,z]]);for(let k=0;k<9;k++)P.push([sph(1,10,8),k%2?'#2f9a63':'#43b978',[x+Math.sin(k*2.4)*.42,1.05+k*.11,z+Math.cos(k*2.4)*.42],[Math.cos(k*2.4)*.7,0,-Math.sin(k*2.4)*.7],[.16,.55,.07]])}
 for(const s of[-1,1])for(let k=0;k<16;k++)P.push([sph(.34,14,10),['#ff3f7f','#ffd977','#fff','#ff9ec4'][k%4],[s*(6+Math.sin(k*2.1)*.35),.4+k*.2,ZF+.4+Math.cos(k*2.1)*.3],[0,0,0],.7+((k*13)%5)*.13]);
 shop.add(mesh(merge(P)));
 const ban=board('LIBERATION SALE: UP TO 79% EQUAL',19,1.5,{fg:'#fff',bg:'#d91e63'});ban.position.set(0,3.0,ZB-.3);shop.add(ban);for(const s of[-1,1]){const b=board(s<0?'SMASH IT (IN PINK)':'RAGE, NOW IN GIFT SETS',7.4,.9,{fg:'#c9285f',bg:'#ffe08a'});b.position.set(s*15,2.9,ZB-.3);shop.add(b)}
 for(const[x,z,r]of PUDDLES){const s=new THREE.Shape();for(let i=0;i<=40;i++){const a=i/40*PI*2,q=r*(1+.13*Math.sin(a*3+x)+.08*Math.sin(a*5));s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}const m=new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-PI/2),new THREE.MeshPhysicalMaterial({color:'#e9c991',roughness:.05,clearcoat:1,transparent:true,opacity:.92}));m.position.set(x,.014,z);m.receiveShadow=true;const g=board('OAT MILK',1.1,.4,{fg:'#7a4e1c'});g.rotation.x=-PI/2;g.position.set(x,.03,z);shop.add(m,g)}}
const solid=(x,z,r)=>x<-HX+r||x>HX-r||z>ZF-r||BOX.some(b=>Math.hypot(Math.max(0,Math.abs(x-b[0])-b[2]),Math.max(0,Math.abs(z-b[1])-b[3]))<r);

// ---------- stock, about 0.6 m tall, standing on y=0
const SHAPE={
 tee:(a,b)=>[[rb(.42,.5,.13,.05),a,[0,.27,0]],[rb(.2,.2,.12,.04),a,[-.27,.42,0],[0,0,.6]],[rb(.2,.2,.12,.04),a,[.27,.42,0],[0,0,-.6]],[sph(.07),b,[-.045,.34,.06],[0,0,0],[1,1,.5]],[sph(.07),b,[.045,.34,.06],[0,0,0],[1,1,.5]],[rb(.1,.1,.05,.02),b,[0,.29,.055],[0,0,PI/4]]],
 mug:(a,b)=>[[cyl(.2,.18,.4,24),a,[0,.2,0]],[cyl(.17,.17,.02,24),'#5a2f1c',[0,.395,0]],[tor(.11,.035),a,[.22,.2,0]],[cyl(.203,.196,.1,24),b,[0,.2,0]]],
 tote:(a,b)=>[[rb(.46,.44,.18,.05),a,[0,.22,0]],[tor(.13,.025,PI),b,[0,.42,.05]],[tor(.13,.025,PI),b,[0,.42,-.05]],[rb(.26,.14,.02,.01),b,[0,.22,.09]]],
 candle:(a,b)=>[[cyl(.17,.17,.34,24),a,[0,.17,0]],[cyl(.173,.173,.13,24),b,[0,.16,0]],[cyl(.012,.012,.08,6),'#222',[0,.37,0]],[sph(.045),'#ffb703',[0,.45,0],[0,0,0],[1,1.7,1]]],
 book:(a,b)=>[[rb(.36,.48,.05,.02),a,[0,.25,.06],[-.12,0,0]],[rb(.33,.45,.09,.01),'#fffaf0',[.01,.25,0],[-.12,0,0]],[rb(.36,.48,.05,.02),a,[0,.25,-.06],[-.12,0,0]],[rb(.24,.12,.02,.005),b,[0,.32,.085],[-.12,0,0]]],
 razor:(a,b)=>[[cap(.05,.4),a,[0,.27,0],[0,0,.2]],[rb(.3,.11,.09,.03),b,[-.07,.55,.02],[0,0,.2]],[rb(.26,.03,.1,.01),a,[-.07,.56,.03],[0,0,.2]]],
 box:(a,b)=>[[rb(.42,.46,.24,.03),a,[0,.23,0]],[rb(.43,.13,.25,.02),b,[0,.27,0]]],
 bottle:(a,b)=>[[cyl(.14,.15,.36,20),a,[0,.18,0]],[sph(.14),a,[0,.36,0],[0,0,0],[1,.7,1]],[cyl(.05,.05,.12,14),a,[0,.47,0]],[cyl(.065,.065,.07,14),b,[0,.55,0]],[cyl(.153,.153,.14,20),b,[0,.19,0]]],
 boots:(a,b)=>[-.12,.12].flatMap(x=>[[cyl(.085,.095,.34,16),a,[x,.31,-.05]],[rb(.17,.14,.34,.06),a,[x,.15,.04]],[rb(.18,.09,.36,.03),b,[x,.045,.04]]]),
 hat:(a,b)=>[[cyl(.36,.38,.04,28),a,[0,.05,0]],[sph(.2),a,[0,.1,0],[0,0,0],[1,.95,1]],[cyl(.205,.205,.06,24),b,[0,.12,0]],[sph(.09),b,[.17,.22,.1]],[cap(.03,.26),b,[.2,.36,0],[0,0,-.5]]],
 towel:(a,b)=>[[cyl(.13,.13,.46,20),a,[0,.13,0],[0,0,PI/2]],[cyl(.135,.135,.07,20),b,[.12,.13,0],[0,0,PI/2]],[cyl(.135,.135,.07,20),b,[-.12,.13,0],[0,0,PI/2]],[rb(.4,.07,.3,.03),a,[0,.03,0]]],
 bra:(a,b)=>[[sph(.17),a,[-.16,.17,0],[0,0,0],[1,1,.8]],[sph(.17),a,[.16,.17,0],[0,0,0],[1,1,.8]],[tor(.16,.02,PI),a,[-.16,.26,-.05]],[tor(.16,.02,PI),a,[.16,.26,-.05]],[sph(.06),b,[.22,.36,.05],[0,0,0],[1,1.8,1]],[sph(.045),'#ffc93c',[.22,.35,.09],[0,0,0],[1,1.5,1]]],
 disc:(a,b)=>[[cyl(.26,.26,.05,32),a,[0,.27,0],[PI/2-.15,0,0]],[cyl(.11,.11,.06,24),b,[0,.27,0],[PI/2-.15,0,0]],[rb(.2,.05,.2,.02),b,[0,.025,0]]],
 crystal:(a,b)=>[[G.oct??=new THREE.OctahedronGeometry(.2),a,[0,.32,0],[0,.4,0],[.8,1.6,.8]],[G.oct,b,[.17,.18,.05],[0,0,-.4],[.5,1,.5]],[G.oct,b,[-.16,.16,.05],[0,0,.4],[.5,.9,.5]],[cyl(.22,.26,.07,16),'#16181d',[0,.03,0]]],
 sack:(a,b)=>[[rb(.46,.5,.28,.12),a,[0,.25,0]],[rb(.3,.2,.02,.01),b,[0,.26,.14]]],
 card:(a,b)=>[[rb(.52,.33,.04,.02),a,[0,.26,0],[-.2,0,.1]],[rb(.52,.07,.045,.01),b,[-.01,.33,.0],[-.2,0,.1]],[rb(.2,.08,.2,.03),b,[0,.04,0]]],
 lamp:(a,b)=>[[cyl(.13,.24,.24,24),a,[0,.46,0]],[cyl(.025,.025,.3,10),'#8b95a3',[0,.2,0]],[cyl(.14,.16,.05,20),b,[0,.025,0]],[sph(.07),b,[0,.36,0]]],
 ballot:(a,b)=>[[rb(.5,.42,.4,.04),a,[0,.21,0]],[rb(.26,.03,.06,.01),b,[0,.425,0]],[rb(.2,.24,.02,.005),'#fff',[0,.52,0],[0,0,.1]]],
 gift:(a,b)=>[[rb(.5,.42,.5,.04),a,[0,.21,0]],[rb(.12,.43,.51,.02),b,[0,.21,0]],[rb(.51,.43,.12,.02),b,[0,.21,0]],[tor(.1,.035),b,[-.1,.5,0],[0,0,.4]],[tor(.1,.035),b,[.1,.5,0],[0,0,-.4]]]};
const stockGeo={};const stock=(t,hero)=>{const k=t[0];stockGeo[k]??=merge(SHAPE[t[2]](t[3],t[4]));return mesh(stockGeo[k],hero?gold:toy)};

// ---------- trolley: faces +z, person stands behind it
const wire=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.strokeStyle='#fff';x.lineWidth=13;x.strokeRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return new THREE.MeshStandardMaterial({color:'#dfe5ee',alphaMap:t,alphaTest:.45,side:THREE.DoubleSide,roughness:.25,metalness:.55})})();
const basket=(()=>{const T=[[-.42,1.0,-.42],[.42,1.0,-.42],[.36,.93,.62],[-.36,.93,.62]],B=[[-.31,.5,-.36],[.31,.5,-.36],[.25,.55,.48],[-.25,.55,.48]],P=[],U=[],q=(a,b,c,d,w,h)=>{P.push(...a,...b,...c,...a,...c,...d);U.push(0,0,w,0,w,h,0,0,w,h,0,h)};for(let i=0;i<4;i++){const j=(i+1)%4;q(B[i],B[j],T[j],T[i],i%2?9:7,4)}q(B[0],B[1],B[2],B[3],6,8);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();return g})();
function tube(a,b,r,c){const A=V(...a),d=V(...b).sub(A),l=d.length(),e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));return[cap(r,l),c,A.add(d.multiplyScalar(.5)).toArray(),[e.x,e.y,e.z]]}
function trolley(col){const g=new THREE.Group(),s='#c3cbd7',P=[tube([-.42,1,-.42],[.42,1,-.42],.03,col),tube([.42,1,-.42],[.36,.93,.62],.03,col),tube([.36,.93,.62],[-.36,.93,.62],.03,col),tube([-.36,.93,.62],[-.42,1,-.42],.03,col),tube([-.4,1.02,-.58],[.4,1.02,-.58],.045,col),tube([-.4,1,-.42],[-.4,1.02,-.58],.025,s),tube([.4,1,-.42],[.4,1.02,-.58],.025,s)];
 for(const x of[-1,1])P.push(tube([x*.31,.5,-.36],[x*.33,.2,-.4],.025,s),tube([x*.33,.2,-.4],[x*.27,.18,.5],.025,s),tube([x*.31,.5,-.36],[x*.42,1,-.42],.02,s));P.push([rb(.62,.2,.05,.03),col,[0,.78,.6],[.12,0,0]]);
 g.add(mesh(merge(P)));const b=mesh(basket,wire);b.receiveShadow=false;g.add(b);g.userData.w=[];for(const[x,z]of[[-.33,-.4],[.33,-.4],[-.27,.48],[.27,.48]]){const w=mesh(G.wheel??=merge([[cyl(.095,.095,.06,18),'#2a2d35',[0,0,0],[0,0,PI/2]],[cyl(.045,.045,.07,12),'#c3cbd7',[0,0,0],[0,0,PI/2]],[rb(.02,.12,.03,.005),'#c3cbd7',[.032,0,0]]]));w.position.set(x,.095,z);g.add(w);g.userData.w.push(w)}return g}

// ---------- people: chunky vinyl figures with swinging legs and proper hair
const SKIN=['#ffd3b5','#eab083','#c07f52','#8a5535','#5c3623'],HAIRC=['#2b1a14','#e2a63b','#8c3a1c','#f25c9a','#1b1b22','#d9d9e2'];
const HAIR={
 bob:c=>[[sph(.32),c,[0,1.52,-.03],[0,0,0],[1.04,1,1.02]],[sph(.2),c,[-.22,1.36,-.04],[0,0,0],[.75,1.05,1.1]],[sph(.2),c,[.22,1.36,-.04],[0,0,0],[.75,1.05,1.1]],[sph(.24),c,[0,1.36,-.16],[0,0,0],[1.1,1,.7]],[sph(.16),c,[.1,1.68,.18],[0,0,-.3],[1.4,.6,.8]]],
 bun:c=>[[sph(.31),c,[0,1.53,-.04],[0,0,0],[1.02,1,1.02]],[sph(.16),c,[0,1.88,-.1]],[tor(.09,.03),'#ff3f7f',[0,1.78,-.09],[PI/2,0,0]],[sph(.13),c,[-.12,1.69,.18],[0,0,.35],[1.4,.55,.8]]],
 pony:c=>[[sph(.31),c,[0,1.53,-.04],[0,0,0],[1.02,1,1.02]],[sph(.1),'#ffd400',[0,1.64,-.33]],[cap(.11,.32),c,[0,1.42,-.46],[.35,0,0]],[sph(.14),c,[.08,1.7,.18],[0,0,-.3],[1.5,.5,.8]]],
 afro:c=>[...Array(15)].map((_,i)=>{const a=i*2.4,y=i/14;return[sph(.19),c,[Math.cos(a)*.27*Math.sqrt(1-(y-.35)**2),1.42+y*.42,-.08+Math.sin(a)*.24*Math.sqrt(1-(y-.35)**2)-.03]]}).concat([[sph(.33),c,[0,1.6,-.08]]]),
 crop:c=>[[sph(.305),c,[0,1.54,-.045],[0,0,0],[1.02,.98,1.02]],[sph(.17),c,[.05,1.75,.1],[.3,0,-.2],[1.3,.7,1]]],
 cap:c=>[[sph(.30),c,[0,1.49,-.05]],[sph(.315),'#5d6b7d',[0,1.56,-.02],[0,0,0],[1,.85,1]],[cyl(.24,.26,.03,24),'#4a5666',[0,1.56,.24],[.12,0,0],[1,1,.9]]]};
const HK=['bob','bun','pony','afro','crop'];
function person({hair='bob',hairc=HAIRC[0],skin=SKIN[1],top='#ff3f7f',leg='#2b2f3a',skirt=false,kyle=false}){const g=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group();const sh='#ffffff';
 const tor_=skirt?[[lathe([.001,.42],[.34,.42],[.33,.46],[.21,.82],[.2,.9],[.22,1.06],[.15,1.19],[.001,1.2]),top]]:[[lathe([.001,.52],[.21,.52],[.235,.6],[.21,.85],[.235,1.04],[.16,1.18],[.001,1.2]),top],[cyl(.215,.2,.14,20),leg,[0,.56,0]]];
 tor_.push([cyl(.085,.1,.12,14),skin,[0,1.22,0]]);if(kyle)tor_.push([rb(.05,.3,.03,.01),'#ffffff',[0,1.02,.21]],[tor(.12,.035),'#46525f',[0,1.18,.0],[PI/2,0,0]]);else tor_.push([tor(.13,.025),'#ffffff',[0,1.17,0],[PI/2,0,0]]);
 body.add(mesh(merge(tor_),cloth));
 const H=[[sph(.285),skin,[0,1.5,.02],[0,0,0],[1,1.02,.98]],[sph(.05),skin,[-.285,1.48,.02]],[sph(.05),skin,[.285,1.48,.02]],[sph(.042),skin,[0,1.46,.31]],...HAIR[hair](hairc)];for(const s of[-1,1])H.push([sph(.045),'#17131a',[s*.105,1.52,.265],[0,0,0],[.8,1.25,.5]],[sph(.014),'#fff',[s*.105+.014,1.545,.292]],[cap(.014,.07),hairc,[s*.105,1.615,.27],[0,0,PI/2+s*(kyle?.05:-.25)]],[sph(.05),'#ff8f9f',[s*.17,1.43,.225],[0,0,0],[1,.6,.4]]);H.push([tor(.06,.014,PI),'#8c2f3a',[0,1.41,.268],[0,0,PI]]);
 const hm=mesh(merge(H));hm.position.y=-1.24;head.position.y=1.24;head.add(hm);body.add(head);g.add(body);
 const arms=[-1,1].map(s=>{const m=mesh(merge([[cap(.062,.2),top,[0,-.11,.05],[-.45,0,s*.25]],[cap(.05,.2),skin,[s*.03,-.22,.23],[-1.25,0,0]],[sph(.066),skin,[s*.03,-.18,.38]]]),cloth);m.position.set(s*.25,1.1,0);body.add(m);return m});
 const legs=[-1,1].map(s=>{const m=mesh(merge([[cap(.075,.3),skirt?skin:leg,[0,-.22,0]],[rb(.15,.12,.28,.05),sh,[0,-.47,.05]],[rb(.155,.04,.29,.015),top,[0,-.52,.05]]]),cloth);m.position.set(s*.11,.55,0);g.add(m);return m});
 g.userData={body,head,arms,legs};return g}
const lookOf=(l,c)=>({hair:HK[l%5],hairc:HAIRC[(l*5+l/5|0)%6],skin:SKIN[(l*2+(l/5|0))%5],top:COLORS[c],leg:['#2b2f3a','#5b3b8c','#23506b'][l%3],skirt:l%2===0});
function shopper(look,c){const g=new THREE.Group(),t=trolley(COLORS[c]),p=person(lookOf(look,c));p.position.z=-1.0;g.add(t,p);const ring=new THREE.Mesh(new THREE.RingGeometry(.86,.98,40).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:COLORS[c],transparent:true,opacity:.9,toneMapped:false}));ring.position.set(0,.025,-.25);g.add(ring);g.userData={t,p,ring,walk:0};scene.add(g);return g}
function kyleModel(){const p=person({hair:'cap',hairc:'#7a4e2d',skin:SKIN[0],top:'#5d6b7d',leg:'#c9b48a',kyle:true});p.scale.setScalar(1.1);const cup=mesh(merge([[cyl(.07,.055,.17,16),'#fff'],[cyl(.074,.074,.03,16),'#6b4a34',[0,.09,0]]]));cup.position.set(.05,-.12,.4);p.userData.arms[1].add(cup);scene.add(p);return p}

// ---------- confetti and stars
const N=PHONE?160:360,conf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.13,.2),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false}),N),bits=Array.from({length:N},()=>({l:0,p:V(),v:V(),r:V()}));let bi=0;conf.frustumCulled=false;scene.add(conf);
function burst(x,y,z,n,cols=['#ff3f7f','#ffd400','#fff','#12a77b'],up=5){for(let i=0;i<n;i++){const b=bits[bi++%N];b.l=1+Math.random()*.6;b.p.set(x,y,z);const a=Math.random()*7,s=1+Math.random()*3;b.v.set(Math.cos(a)*s,up*(.5+Math.random()*.7),Math.sin(a)*s);b.r.set(Math.random()*6,Math.random()*6,Math.random()*6);conf.setColorAt((bi-1)%N,new THREE.Color(cols[i%cols.length]))}if(conf.instanceColor)conf.instanceColor.needsUpdate=true}
const dm=new THREE.Object3D();function moveBits(dt){bits.forEach((b,i)=>{if(b.l>0){b.l-=dt;b.v.y-=9*dt;b.v.multiplyScalar(1-dt*1.2);b.p.addScaledVector(b.v,dt);if(b.p.y<.03){b.p.y=.03;b.v.set(0,0,0)}dm.position.copy(b.p);dm.rotation.set(b.r.x+b.l*6,b.r.y+b.l*5,b.r.z);dm.scale.setScalar(Math.min(1,Math.max(0,b.l)*3))}else dm.scale.setScalar(0);dm.updateMatrix();conf.setMatrixAt(i,dm.matrix)});conf.instanceMatrix.needsUpdate=true}
let slow=0,fast=0;function adapt(dt){if(document.hidden)return;slow=dt>.024?slow+1:Math.max(0,slow-2);if(slow>50&&res>.5){res*=.82;slow=0;resize()}}
