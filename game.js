// Rules, driving, rivals, camera and screens.
{
const $=i=>document.getElementById(i),store={get(k){try{return localStorage.getItem('pf-'+k)}catch{}},set(k,v){try{localStorage.setItem('pf-'+k,v)}catch{}}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,pick=a=>a[Math.random()*a.length|0],esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),num=(k,m)=>{const v=parseInt(store.get(k));return Number.isFinite(v)?((v%m)+m)%m:Math.random()*m|0};
const prof={name:store.get('n')||'',c:num('c',6),look:num('l',30)};
let state='load',set=null,clock=0,now=0,S=new Map(),me=null,wave=-1,gone=new Set(),shake=0,hudAt=0,tannoyAt=0,hinted={},kyle=null,kyleT=0,kyleQuiet=0,kyleSay=0,stats,demo;
const show=s=>{state=s;document.body.className=s};
const elapsed=()=>(performance.now()-set.at)/1000,CAP=8;

// ---------- menu
$('name').value=prof.name;$('name').oninput=e=>{prof.name=e.target.value;store.set('n',prof.name)};
$('cols').innerHTML=COLORS.map((c,i)=>`<button type="button" role="radio" aria-label="Trolley colour ${i+1}" data-i="${i}" style="--c:${c}"></button>`).join('');
const paint=()=>[...$('cols').children].forEach((b,i)=>b.setAttribute('aria-checked',i===prof.c));paint();
const remake=()=>{if(demo)scene.remove(demo);demo=shopper(prof.look,prof.c)};
$('cols').onclick=e=>{const b=e.target.closest('button');if(!b)return;prof.c=+b.dataset.i;store.set('c',prof.c);paint();remake()};
$('look').onclick=()=>{prof.look=(prof.look+1)%30;store.set('l',prof.look);remake()};
let invT;$('invite').onclick=async e=>{const b=e.currentTarget,url=await Net.invite();let t='Link copied';try{if(PHONE&&navigator.share)await navigator.share({title:'Pink Friday',url}),t='Shared';else await navigator.clipboard.writeText(url)}catch(x){t=x.name==='AbortError'?'Invite friends':'Copy the address bar'}b.textContent=t;clearTimeout(invT);invT=setTimeout(()=>b.textContent='Invite friends',2600)};
$('how').textContent=PHONE?'Drag anywhere to steer. Tap Ram to charge.':'Arrows or WASD to steer, Space to ram, E to answer Kyle back.';

// ---------- stock. An item id is wave*100+slot, and its type follows from the round's seed.
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return(h^h>>>13)>>>0};
const types=new Map(),typeOf=id=>{let t=types.get(id);if(!t){const w=WAVES[(id/100|0)-1]||WAVES[0];t=id%100===99?w.hero:w.items[hash(set.id+':'+id)%w.items.length];types.set(id,t)}return t};
const hero=id=>id%100===99,wt=id=>hero(id)?3:1,weight=s=>s.cart.reduce((a,i)=>a+wt(i),0),worth=s=>s.cart.reduce((a,i)=>a+typeOf(i)[1],0),bonus=n=>1+Math.min(CAP,Math.max(0,n-1))*.1;
let held=new Map(); // id -> {k:'cart'|'floor'|'sold', s, i, x, z}
function index(){held=new Map();for(const s of S.values()){s.floor.forEach(f=>held.set(f[0],{k:'floor',s,x:f[1],z:f[2]}));}for(const s of S.values()){s.cart.forEach((id,i)=>held.set(id,{k:'cart',s,i}));s.sold.forEach(id=>{held.set(id,{k:'sold',s});gone.add(id)})}}
const onShelf=id=>!held.has(id)&&!gone.has(id);
const slotAt=n=>n===99?{x:HERO.x,z:HERO.z,y:HERO.y,ax:HERO.x,az:HERO.z+1.45}:SLOTS[n];

// ---------- shoppers
const make=(id,name,c,look,own,i)=>{const p=SPAWN[i%SPAWN.length],s={id,name,c,look,own,x:p[0],z:p[1],a:PI,vx:0,vz:0,dash:0,cd:0,stun:0,imm:0,cart:[],floor:[],sold:[],score:0,hits:0,by:'',claps:0,grab:0,gid:-1,scan:0,mult:1,n:0,g:shopper(look,c),bot:/^b\d$/.test(id),greed:4+Math.random()*3|0,think:0,skill:.8+Math.random()*.12,stuck:0};
 const b=bubble(name,COLORS[c],c===1?'#16181d':'#fff',.72);b.position.set(0,2.25,-1);s.g.add(b);s.tag=b;S.set(id,s);return s};
const drop=s=>{scene.remove(s.g);S.delete(s.id)};
const live=()=>Net.peers().filter(p=>p.st==='shop'),CPUS=[['b0','Gale (CPU)',2,6],['b1','Marina (CPU)',1,13],['b2','Bev (CPU)',4,24]];
function start(){Snd.init();document.activeElement?.blur();const p=live().filter(p=>p.t<ROUND-12&&p.awake).sort((a,b)=>b.t-a.t)[0];set=p?{id:p.set,at:performance.now()-p.t*1000-(performance.now()-p.at)}:{id:Net.id+Date.now().toString(36),at:performance.now()};
 [...S.values()].forEach(drop);types.clear();gone.clear();held.clear();meshes.forEach(m=>scene.remove(m.o));meshes.clear();wave=-1;kyleQuiet=0;kyleSay=0;stats={ram:0,rammed:0,kyle:0,hero:0,items:[],big:0};hinted={};tannoyAt=INTRO+13;count=9;
 const n=live().filter(q=>q.set===set.id).length;me=make(Net.id,prof.name.trim()||'You',prof.c,prof.look,true,n);demo.visible=false;$('pop').replaceChildren();snap=true;show('play')}
$('form').onsubmit=e=>{e.preventDefault();start()};$('again').onclick=start;$('home').onclick=$('quit').onclick=()=>{[...S.values()].forEach(drop);meshes.forEach(m=>scene.remove(m.o));meshes.clear();me=null;demo.visible=true;snap=true;show('menu')};
const mute=()=>{Snd.toggle();$('mute').textContent=Snd.on?'Sound on':'Sound off'};$('mute').onclick=e=>{mute();e.currentTarget.blur()};
// Two people pressing start together: the older round wins, ties go to the lower id.
function sync(){if(elapsed()>4)return;for(const p of live()){const t=p.t+(performance.now()-p.at)/1000;if(p.set!==set.id&&t<8&&(t>elapsed()+.4||(Math.abs(t-elapsed())<=.4&&p.set<set.id))){set={id:p.set,at:performance.now()-t*1000};types.clear();gone.clear();return}}}
// A player in a hidden tab stops drawing, so another player takes over the CPU shoppers.
const awake=()=>!document.hidden&&performance.now()-now<700;
function roster(){const ppl=live().filter(p=>p.set===set.id),host=[...(awake()?[Net.id]:[]),...ppl.filter(p=>p.awake).map(p=>p.id)].sort()[0]||Net.id,seen=new globalThis.Set([Net.id]),bots=Math.max(0,3-ppl.length);
 for(const p of ppl){const q=p.list[0];if(/^b\d$/.test(q.id)||q.id===Net.id)continue;seen.add(q.id);follow(q,p.at);if(p.id===host)p.list.slice(1).forEach(b=>{if(/^b\d$/.test(b.id)&&+b.id[1]<bots){seen.add(b.id);follow(b,p.at)}})}
 CPUS.slice(0,bots).forEach(([id,n,c,l],i)=>{const used=[...S.values()].filter(q=>q.id!==id).map(q=>q.c);if(used.includes(c))c=[0,1,2,3,4,5].find(k=>!used.includes(k));if(host===Net.id){const s=S.get(id)||make(id,n,c,l,true,ppl.length+1+i);s.own=true;seen.add(id)}else if(S.has(id))S.get(id).own=false});
 for(const s of[...S.values()])if(!seen.has(s.id))drop(s)}
function follow(q,at){let s=S.get(q.id);if(s&&(s.c!==q.c||s.name!==q.name)){drop(s);s=null}if(!s){s=make(q.id,q.name,q.c,q.look,false,0);s.x=q.x;s.z=q.z;s.hits=q.hits;s.claps=q.claps}s.own=false;if(s.at!==at){s.at=at;Object.assign(s,{vx:q.vx,vz:q.vz,dash:q.dash,stun:q.stun,cart:q.cart,sold:q.sold,floor:q.floor,score:q.score});s.q=q;
  if(q.hits>s.hits){s.hits=q.hits;crash(s,q.by)}if(q.claps>s.claps){s.claps=q.claps;speak(s.g,pick(CLAPS))}}
 const age=Math.min(.25,(performance.now()-at)/1000),tx=q.x+q.vx*age,tz=q.z+q.vz*age,k=Math.hypot(tx-s.x,tz-s.z)>4?1:.25;s.x=lerp(s.x,tx,k);s.z=lerp(s.z,tz,k);s.a+=wrap(q.a-s.a)*.3}

// ---------- input
const keys={},MAP={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};let ram=0,clap=0;
addEventListener('keydown',e=>{if(state!=='play'||e.metaKey||e.ctrlKey)return;if(MAP[e.code]){e.preventDefault();keys[MAP[e.code]]=1}else if(e.code==='Space'){e.preventDefault();if(!e.repeat)ram=.18}else if(e.code==='KeyE'&&!e.repeat)clap=1;else if(e.code==='KeyM')mute()});
addEventListener('keyup',e=>{keys[MAP[e.code]]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
let drag=null,jx=0,jz=0;const cv=$('c');cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!drag)return;const x=e.clientX-drag[0],y=e.clientY-drag[1],l=Math.hypot(x,y),k=l>8?Math.min(1,l/55)/l:0;jx=x*k;jz=y*k;if(l>80){drag[0]+=x*(1-80/l);drag[1]+=y*(1-80/l)}};cv.onpointerup=cv.onpointercancel=()=>{drag=null;jx=jz=0};
$('bram').onpointerdown=e=>{e.preventDefault();ram=.18};$('bclap').onpointerdown=e=>{e.preventDefault();clap=1};

// ---------- messages
const pop=(t,s='',cls='')=>{const d=document.createElement('div'),b=document.createElement('b'),i=document.createElement('span');d.className=cls;b.textContent=t;i.textContent=s;d.append(b,i);$('pop').replaceChildren(d)};
let annT;const tannoy=t=>{$('ann').textContent=t;$('ann').classList.add('on');clearTimeout(annT);annT=setTimeout(()=>$('ann').classList.remove('on'),5200)};
const speak=(g,t,s=2.4,bg='#fff',y=2.25,z=-1)=>{const u=g.userData;if(u.say)g.remove(u.say);u.say=bubble(t,bg,'#16181d',.72);u.say.position.set(0,y,z);g.add(u.say);u.until=clock+s};
const floats=[];function float(x,z,t,col='#12a77b'){const s=bubble(t,col,'#fff',.8);s.position.set(x,2.3,z);scene.add(s);floats.push({s,t:0})}

// ---------- driving
const puddle=s=>PUDDLES.some(p=>Math.hypot(s.x-p[0],s.z-p[1])<p[2]);
function drive(s,ix,iz,go,dt,lt){const w=weight(s),m=Math.min(1,Math.hypot(ix,iz)),wet=puddle(s),near=kyle.on&&Math.hypot(s.x-kyle.x,s.z-kyle.z)<2.1;s.cd-=dt;s.imm-=dt;s.dash=Math.max(0,s.dash-dt);s.stun=Math.max(0,s.stun-dt);
 let fx=Math.sin(s.a),fz=Math.cos(s.a),f=s.vx*fx+s.vz*fz,l=s.vx*fz-s.vz*fx;const max=(8.6-.36*w)*(wave===3?1.1:1)*(near?.5:1),ac=30-1.1*w;
 if(s.stun>0){s.a+=dt*s.stun*9;f*=1-dt*3;l*=1-dt*3}else{if(m>.1){const d=wrap(Math.atan2(ix,iz)-s.a),r=(9.5-.5*w)*(wet?.35:1)*dt;s.a+=clamp(d,-r,r);f+=ac*m*Math.max(d>-2.4&&d<2.4?.18:-.2,Math.cos(d))*dt*(wet?.35:1)}
  if(go&&s.cd<=0){s.dash=.38;s.cd=2.4;f=Math.max(f,0)+8.2;if(s===me){Snd.fx('dash')}}f-=f*ac/max*dt*(s.dash>0?.25:1)*(wet?.3:1);l*=Math.exp(-dt*(wet?.7:7.5-.4*w))}
 fx=Math.sin(s.a);fz=Math.cos(s.a);s.vx=fx*f+fz*l;s.vz=fz*f-fx*l;s.x+=s.vx*dt;s.z+=s.vz*dt;walls(s,.72)}
function walls(s,r){for(let k=0;k<2;k++)for(const b of BOX){const cx=clamp(s.x,b[0]-b[2],b[0]+b[2]),cz=clamp(s.z,b[1]-b[3],b[1]+b[3]),dx=s.x-cx,dz=s.z-cz,d=Math.hypot(dx,dz);if(d<r)hit(s,d>1e-4?dx/d:0,d>1e-4?dz/d:1,r-d)}
 if(s.x>HX-r)hit(s,-1,0,s.x-HX+r);if(s.x<-HX+r)hit(s,1,0,-HX+r-s.x);if(s.z>ZF-r)hit(s,0,-1,s.z-ZF+r)}
function hit(s,nx,nz,d){s.x+=nx*d;s.z+=nz*d;const v=s.vx*nx+s.vz*nz;if(v<0){s.vx-=nx*v*1.3;s.vz-=nz*v*1.3;if(v<-5&&s===me){shake=Math.max(shake,.25);Snd.fx('bump')}}}
// Each player decides hits on their own shopper, so nobody is knocked by lag they cannot see.
function clash(lt){const l=[...S.values()];for(const v of l)if(v.own)for(const o of l){if(o===v)continue;const dx=v.x-o.x,dz=v.z-o.z,d=Math.hypot(dx,dz)||.01;if(d>1.45)continue;const nx=dx/d,nz=dz/d,c=(o.vx-v.vx)*nx+(o.vz-v.vz)*nz;v.x+=nx*(1.45-d)*.5;v.z+=nz*(1.45-d)*.5;
  if(c>0){const mine=-(v.vx*nx+v.vz*nz),theirs=o.vx*nx+o.vz*nz;if(o.dash>0&&theirs>4&&theirs>mine&&v.imm<=0&&lt>INTRO)spill(v,o,nx,nz);else{v.vx+=nx*c*.55;v.vz+=nz*c*.55}}}}
function spill(v,o,nx,nz){v.imm=2.6;v.stun=.75;v.vx+=nx*7;v.vz+=nz*7;v.hits++;v.by=o.id;let n=Math.ceil(v.cart.length/2);for(;n-->0;){const id=v.cart.pop();let x=v.x,z=v.z;for(let t=0;t<12;t++){const a=Math.random()*7,r=1.5+Math.random()*1.6;x=v.x+Math.cos(a)*r;z=v.z+Math.sin(a)*r;if(!solid(x,z,.6)&&z<ZF-.7)break}v.floor.push([id,x,z])}v.gid=-1;crash(v,o.id)}
function crash(v,by){burst(v.x,1,v.z,26);const o=S.get(by),close=me&&Math.hypot(v.x-me.x,v.z-me.z)<14;if(close)Snd.fx('crash');if(v===me){shake=.8;stats.rammed++;pop(pick(RAMMED),`${o?.name||'Someone'} knocked your stock out.`,'bad')}else if(o===me){shake=.45;stats.ram++;pop(pick(RAM),`You rammed ${v.name}. Grab the goods!`);speak(v.g,pick(['Rude!','I’m telling my followers.','That was MY empowerment.','Violence? In THIS aisle?']))}else if(o&&close)speak(o.g,'Sisterhood!')}

// ---------- grabbing and paying
function grab(s,dt,lt){if(lt<INTRO||s.stun>0)return;let best=null,bd=9;const w=weight(s);
 for(const o of S.values())for(const f of o.floor){const h=held.get(f[0]);if(!h||h.k!=='floor')continue;const d=Math.hypot(s.x-f[1],s.z-f[2]);if(d<1.15&&w+wt(f[0])<=CAP&&s.stun<=0){take(s,f[0]);o.own&&(o.floor=o.floor.filter(q=>q!==f));return}}
 for(let n=0;n<SLOTS.length;n++){const p=SLOTS[n];if(Math.abs(s.x-p.x)>1.7||Math.abs(s.z-p.z)>1.7)continue;const d=Math.hypot(s.x-p.x,s.z-p.z),id=(wave+1)*100+n;if(d<1.62&&d<bd&&onShelf(id)){best=id;bd=d}}
 const h=(wave+1)*100+99;if(lt>INTRO+wave*WAVE+HERO_AT&&onShelf(h)&&Math.hypot(s.x-HERO.x,s.z-HERO.z)<1.85)best=h;
 if(best===null){s.gid=-1;return}if(w+wt(best)>CAP){if(s===me&&!(s.fullAt>clock)){s.fullAt=clock+2.5;Snd.fx('no');pop('Trolley full',hero(best)?'The big one takes 3 spaces.':'Go and pay. This is still capitalism.')}return}
 if(s.gid!==best){s.gid=best;s.grab=hero(best)?.55:.2}s.grab-=dt;if(s.grab<=0)take(s,best)}
function take(s,id){s.cart.push(id);held.set(id,{k:'cart',s,i:s.cart.length-1});s.gid=-1;if(s===me){Snd.fx('grab',s.cart.length);if(hero(id)){pop(typeOf(id)[0],'Everyone has noticed. Run.');Snd.fx('paid')}else{$('last').textContent=typeOf(id)[0];$('last').classList.remove('go');void $('last').offsetWidth;$('last').classList.add('go')}}else if(hero(id))speak(s.g,'MINE.')}
const tillFor=s=>TILLS.find(t=>Math.hypot(s.x-t.x,s.z-t.z)<1.95);
function pay(s,dt){const t=tillFor(s);if(!t||s.stun>0||!s.cart.length){if(s.n&&!s.cart.length&&s.paid){if(s===me){pop('+£'+s.paid,pick(TILL),'good');Snd.fx('paid');stats.big=Math.max(stats.big,s.paid)}burst(s.x,1.6,s.z,24);float(s.x,s.z,'+£'+s.paid)}s.n=0;s.paid=0;s.scan=.3;return}
 if(!s.n){s.n=s.cart.length;s.mult=bonus(s.n);s.paid=0}s.scan-=dt;if(s.scan>0)return;s.scan=.24;const id=s.cart.pop(),v=Math.round(typeOf(id)[1]*s.mult);s.sold.push(id);s.score+=v;s.paid+=v;if(s===me){Snd.fx('beep',s.n-s.cart.length);stats.items.push([typeOf(id)[0],v]);if(hero(id))stats.hero++}if(!s.cart.length)s.scan=0}
// The same item in two trolleys (lag): the lower id keeps it.
function settle(){for(const s of S.values())if(s.own){s.cart=s.cart.filter(id=>{for(const o of S.values())if(o!==s&&(o.sold.includes(id)||(o.cart.includes(id)&&o.id<s.id)))return false;return true});s.floor=s.floor.filter(f=>{for(const o of S.values())if(o.cart.includes(f[0])||o.sold.includes(f[0]))return false;return true})}}

// ---------- CPU shoppers
const GX=43,GZ=28,cell=(x,z)=>[clamp(Math.round(x+21),0,GX-1),clamp(Math.round(z+13),0,GZ-1)],FREE=[];for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++)FREE.push(!solid(i-21,j-13,.74));
function field(x,z){let[i,j]=cell(x,z),q=[],D=new Int16Array(GX*GZ).fill(-1);if(!FREE[j*GX+i]){let b=99;for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++){const u=i+a,v=j+c;if(u<0||v<0||u>=GX||v>=GZ||!FREE[v*GX+u])continue;const d=Math.hypot(u-21-x,v-13-z);if(d<b){b=d;q=[v*GX+u]}}}else q=[j*GX+i];if(!q.length)return D;D[q[0]]=0;for(let h=0;h<q.length;h++){const n=q[h],a=n%GX,b=n/GX|0;for(const[u,v]of[[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){const m=v*GX+u;if(u>=0&&v>=0&&u<GX&&v<GZ&&FREE[m]&&D[m]<0){D[m]=D[n]+1;q.push(m)}}}return D}
const clear=(a,b,c,d)=>{const n=Math.ceil(Math.hypot(c-a,d-b)*2.5);for(let i=1;i<=n;i++)if(solid(lerp(a,c,i/n),lerp(b,d,i/n),.73))return false;return true};
function bot(s,dt,lt){if(lt<INTRO+s.skill*.3)return drive(s,0,0,0,dt,lt);s.think-=dt;const w=weight(s),done=ROUND-lt;
 if(s.think<=0){s.think=.35+Math.random()*.2;const paying=w&&(w>=s.greed||done<12||(s.pay&&w));s.pay=!!paying;s.foe=null;if(paying){const t=TILLS.reduce((a,b)=>Math.hypot(s.x-a.x,s.z-a.z)<Math.hypot(s.x-b.x,s.z-b.z)?a:b);s.goal=[t.x,t.z,1.1]}
  else{s.pay=false;let b=0;s.goal=null;const cand=(x,z,p,k,r)=>{const v=p/(Math.hypot(s.x-x,s.z-z)+3)*k;if(v>b){b=v;s.goal=[x,z,r]}};for(let n=0;n<SLOTS.length;n++){const id=(wave+1)*100+n;if(onShelf(id)){const p=SLOTS[n];cand(p.ax,p.az,typeOf(id)[1]+6,.7+(hash(s.id+id)%60)/100,.35)}}for(const[id,h]of held)if(h.k==='floor'&&w+wt(id)<=CAP)cand(h.x,h.z,typeOf(id)[1]+10,1.6,.2);const h=(wave+1)*100+99;if(lt>INTRO+wave*WAVE+HERO_AT+1&&onShelf(h)&&w<=CAP-3)cand(HERO.x,HERO.z+1.5,typeOf(h)[1],.45,.4);
   for(const o of S.values())if(o!==s&&o.cart.length>3&&s.cd<=0&&o.stun<=0){const d=Math.hypot(o.x-s.x,o.z-s.z);if(d<6&&Math.random()<.3){s.foe=o;s.goal=[o.x,o.z,0]}}}
  s.F=s.goal&&field(s.goal[0],s.goal[1])}
 let ix=0,iz=0,go=0;if(s.goal){let[tx,tz,r]=s.goal;if(s.foe){tx=s.foe.x+s.foe.vx*.2;tz=s.foe.z+s.foe.vz*.2}const d=Math.hypot(tx-s.x,tz-s.z);if(d>r){if(!clear(s.x,s.z,tx,tz)&&s.F){let[i,j]=cell(s.x,s.z),c=j*GX+i;if(s.F[c]<0){let b=9;for(let a=-1;a<=1;a++)for(let e=-1;e<=1;e++){const m=(j+e)*GX+i+a;if(s.F[m]>=0){const q=Math.hypot(i+a-21-s.x,j+e-13-s.z);if(q<b){b=q;c=m}}}}let bx=c%GX-21,bz=(c/GX|0)-13;for(let k=0;k<7;k++){const a=c%GX,b=c/GX|0;for(const m of[c+1,c-1,c+GX,c-GX])if(s.F[m]>=0&&s.F[m]<s.F[c]){c=m;break}const x=c%GX-21,z=(c/GX|0)-13;if(k>0&&!clear(s.x,s.z,x,z))break;bx=x;bz=z}tx=bx;tz=bz}const l=Math.hypot(tx-s.x,tz-s.z)||1,k=s.skill*(s.foe?1:Math.min(1,.35+d/3));ix=(tx-s.x)/l*k;iz=(tz-s.z)/l*k}
  if(s.foe&&d<3.6&&Math.abs(wrap(Math.atan2(tx-s.x,tz-s.z)-s.a))<.3)go=1}
 if(Math.hypot(s.vx,s.vz)<.4&&Math.hypot(ix,iz)>.3){s.stuck+=dt;if(s.stuck>.7){s.jig=.45;s.ja=Math.random()*7;s.stuck=0}}else s.stuck=0;if(s.jig>0){s.jig-=dt;ix=Math.cos(s.ja);iz=Math.sin(s.ja)}drive(s,ix,iz,go,dt,lt)}

// ---------- Kyle walks a fixed loop on the shared clock, so everybody sees him in the same place
const LOOP=[[-18.8,-4.4],[0,-4.4],[9.9,-4.4],[9.9,2],[18.8,2],[18.8,8.4],[4,8.4],[-1.5,2.2],[-9.9,2],[-9.9,8.4],[-18.8,8.4]],SEG=LOOP.map((p,i)=>{const q=LOOP[(i+1)%LOOP.length];return Math.hypot(q[0]-p[0],q[1]-p[1])}),LEN=SEG.reduce((a,b)=>a+b);
function kyleTick(dt,lt){const k=kyle,g=k.g;k.on=lt>INTRO+6&&clock>kyleQuiet;const d=Math.max(0,lt-INTRO)*1.9%LEN;let r=d,i=0;while(r>SEG[i])r-=SEG[i++];const a=LOOP[i],b=LOOP[(i+1)%LOOP.length],f=r/SEG[i];k.x=lerp(a[0],b[0],f);k.z=lerp(a[1],b[1],f);g.visible=lt>INTRO+6;g.position.set(k.x,0,k.z);const dist=me?Math.hypot(me.x-k.x,me.z-k.z):99,want=k.on&&dist<4.5?Math.atan2(me.x-k.x,me.z-k.z):Math.atan2(b[0]-a[0],b[1]-a[1]);g.rotation.y+=wrap(want-g.rotation.y)*Math.min(1,dt*8);step(g.userData,lt*8,1);
 if(k.on&&dist<3.4&&clock>kyleSay){kyleSay=clock+3.4;speak(g,pick(KYLE),3,'#e4e9f0',2.15,0);Snd.fx('kyle');hint('kyle',PHONE?'Kyle slows you down. Tap Reply.':'Kyle slows you down. Press E to answer back.')}if(g.userData.say&&clock>g.userData.until){g.remove(g.userData.say);g.userData.say=null}}
function reply(){me.claps++;const l=pick(CLAPS.filter(c=>kyle.on||!c.includes('Kyle')));speak(me.g,l);if(kyle.on&&Math.hypot(me.x-kyle.x,me.z-kyle.z)<4.8){kyleQuiet=clock+11;stats.kyle++;me.score+=25;me.cd=0;speak(kyle.g,'Oh.',1.6,'#e4e9f0',2.15,0);pop(pick(KYLE_OUT),'+£25 emotional labour, paid at last. Ram recharged.','good');Snd.fx('paid')}}
function step(u,p,k){u.legs[0].rotation.x=Math.sin(p)*.75*k;u.legs[1].rotation.x=-Math.sin(p)*.75*k;u.body.position.y=Math.abs(Math.cos(p))*.045*k}

// ---------- stock on screen
const meshes=new Map(),hot=new THREE.Group();function meshFor(id){let m=meshes.get(id);if(!m){const t=typeOf(id),o=stock(t,hero(id)),p=price(t[1],hero(id));o.add(p);p.position.y=hero(id)?1.25:.82;scene.add(o);m={o,p,key:'',u:1,from:V(),y:hash(id+'y')%60/60-.5};meshes.set(id,m)}return m}
const T_=V();function placeStock(dt,lt){const want=new globalThis.Set();for(let n=0;n<SLOTS.length;n++){const id=(wave+1)*100+n;if(wave>=0&&onShelf(id))want.add(id)}const h=(wave+1)*100+99;if(wave>=0&&lt>INTRO+wave*WAVE+HERO_AT&&onShelf(h))want.add(h);for(const[id,q]of held)if(q.k!=='sold')want.add(id);
 for(const[id,m]of meshes)if(!want.has(id)){scene.remove(m.o);meshes.delete(id)}
 for(const id of want){const fresh=!meshes.has(id),m=meshFor(id),q=held.get(id),n=id%100,k=q?q.k+q.s.id+(q.k==='floor'?q.x.toFixed(1):''):'shelf';let ry=m.y*.5,sc=1;if(q?.k==='cart'){const i=q.i,g=q.s.g;T_.set([-.17,.17,0,-.17,.17,0,-.12,.12][i%8],.56+(i/3|0)*.27,[-.18,-.18,.22,.2,.2,-.16,0,.1][i%8]).applyMatrix4(g.matrixWorld);ry=q.s.a+m.y*2;sc=hero(id)?.95:.78}else if(q){T_.set(q.x,.06+Math.abs(Math.sin(clock*4+n))*.08,q.z);ry=clock*1.5+n}else{const p=slotAt(n);T_.set(p.x,p.y+(n===99?.12+Math.sin(clock*3)*.08:0),p.z);if(n===99){ry=clock*1.6;sc=1.5}else sc=1.12}
  if(fresh){m.key=k;m.u=1;m.pop=0}else if(m.key!==k){m.key=k;m.u=0;m.from.copy(m.o.position)}if(m.u<1){m.u=Math.min(1,m.u+dt*4.2);const e=m.u*m.u*(3-2*m.u);m.o.position.lerpVectors(m.from,T_,e);m.o.position.y+=Math.sin(m.u*PI)*1.3}else m.o.position.copy(T_);m.pop=Math.min(1,(m.pop??1)+dt*4);m.o.rotation.y=ry;m.o.scale.setScalar(sc*(.2+.8*m.pop));m.p.visible=q?.k!=='cart'}}

// ---------- camera, arrow and drawing
const arrow=new THREE.Mesh(new THREE.ShapeGeometry((()=>{const s=new THREE.Shape();s.moveTo(0,.62);s.lineTo(.5,-.1);s.lineTo(.18,-.1);s.lineTo(.18,-.5);s.lineTo(-.18,-.5);s.lineTo(-.18,-.1);s.lineTo(-.5,-.1);return s})()).rotateX(PI/2),new THREE.MeshBasicMaterial({color:'#12a77b',side:THREE.DoubleSide,toneMapped:false}));arrow.visible=false;scene.add(arrow);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.55,.75,7,28,1,true),new THREE.MeshBasicMaterial({color:'#ffd400',transparent:true,opacity:.26,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));scene.add(beam);
let snap=true;const look=V(),cpos=V();
function camera(dt){if(state==='menu'||state==='load'){const w=innerWidth>innerHeight,t=calm?0:clock;demo.position.set(w?2.55:0,0,8.2);demo.rotation.y=-.35+Math.sin(t*.5)*.25;step(demo.userData.p.userData,t*5,.5);cam.position.set(Math.sin(t*.12)*.5,2.7,14.3);cam.lookAt(0,w?1.35:.6,6);sun.target.position.set(0,0,6)}
 else{const f=me||{x:0,z:0,vx:0,vz:0},k=snap?1:1-Math.exp(-dt*5);T_.set(clamp(f.x+f.vx*.28,-HX+5,HX-5),0,clamp(f.z+f.vz*.22,-10,9));look.lerp(T_,k);cpos.set(look.x,cam.aspect<1?14.5:12.6,look.z+(cam.aspect<1?9.5:9.2));cam.position.copy(cpos);const s=calm?0:shake;cam.position.x+=Math.sin(clock*61)*.18*s;cam.position.y+=Math.sin(clock*47)*.18*s;cam.lookAt(look.x,.4,look.z-.3);sun.target.position.copy(look)}
 snap=false;shake=Math.max(0,shake-dt*2);sun.position.copy(sun.target.position).add(T_.set(-6,16,8))}
function drawShoppers(dt){for(const s of S.values()){const g=s.g,u=g.userData,v=Math.hypot(s.vx,s.vz),f=s.vx*Math.sin(s.a)+s.vz*Math.cos(s.a),p=u.p.userData;g.position.set(s.x,0,s.z);g.rotation.y=s.a;u.walk+=f*dt*2.4;step(p,u.walk,Math.min(1,v/4));p.body.rotation.x=lerp(p.body.rotation.x,clamp(v*.03,0,.24)+(s.dash>0?.25:0),.2);p.head.rotation.y=Math.sin(clock*1.3+s.x)*.12;p.head.rotation.z=s.stun>0?Math.sin(clock*22)*.3:0;p.arms[0].rotation.x=p.arms[1].rotation.x=s.stun>0?-1.6+Math.sin(clock*25)*.4:-.12;u.t.rotation.z=s.stun>0?Math.sin(clock*18)*.12:0;u.t.userData.w.forEach(w=>w.rotation.x+=f*dt/.095*.4);u.ring.material.opacity=s.own&&s.imm>0&&Math.sin(clock*24)>0?.25:.9;s.tag.visible=s!==me&&!u.say;if(u.say&&clock>u.until){g.remove(u.say);u.say=null}if(s.dash>0&&Math.random()<.6)burst(s.x-Math.sin(s.a),.2,s.z-Math.cos(s.a),1,['#fff'],1);g.updateMatrixWorld()}}

// ---------- screens
const ranks=()=>[...S.values()].sort((a,b)=>b.score-a.score);let hintT=0;const hint=(k,t)=>{if(hinted[k])return;hinted[k]=1;$('hint').textContent=t;$('hint').classList.add('on');clearTimeout(hintT);hintT=setTimeout(()=>$('hint').classList.remove('on'),5200)};
function hud(lt){const w=weight(me),v=worth(me),b=bonus(me.cart.length),left=Math.max(0,INTRO+WAVE*(Math.max(0,wave)+1)-lt);$('wname').textContent=wave<0?'Doors opening':WAVES[wave].name;$('wyear').textContent=wave<0?'Pink Friday':WAVES[wave].year;$('time').textContent=wave<0?Math.ceil(INTRO-lt):Math.ceil(left);$('time').classList.toggle('hurry',wave>=0&&left<6);$('wbar').innerHTML=WAVES.map((_,i)=>`<i style="--w:${i<wave?100:i>wave?0:100-left/WAVE*100}%"></i>`).join('');
 $('board').innerHTML=ranks().map(s=>`<li class="${s===me?'me':''}"><i style="--c:${COLORS[s.c]}"></i><span>${esc(s.name)}</span><b>£${s.score}</b></li>`).join('');$('slots').innerHTML=[...Array(CAP)].map((_,i)=>`<i class="${i<w?'f':''}"></i>`).join('');$('val').textContent=v?`£${Math.round(v*b)}`:'£0';$('mul').textContent=me.cart.length>1?`×${b.toFixed(1)} for paying ${me.cart.length} at once`:'Not yours until you pay';$('trolley').classList.toggle('full',w>=CAP);$('dash').style.setProperty('--d',clamp(1-me.cd/2.4,0,1)*100+'%');$('dash').firstChild.textContent=me.cd<=0?'Ram ready':'Recharging'}
let count=9;function events(lt){const w=lt<INTRO?-1:Math.min(3,(lt-INTRO)/WAVE|0);if(lt<INTRO){const c=Math.ceil(INTRO-lt);if(c<count){count=c;if(c<=3){pop(String(c),c===3?'They have been queueing since 1848.':'','num');Snd.fx('tick')}else pop('Pink Friday','Grab it, ram them, pay for it. Most money spent wins.')}}
 if(w!==wave){wave=w;const W=WAVES[w];pop(W.name,`${W.year}. ${W.line}`,'wave');Snd.fx(w?'ding':'go');if(w===0)hint('go',PHONE?'Drag to steer. Drive up to a shelf to grab things.':'Steer with arrows or WASD. Drive up to a shelf to grab things.')}
 const hid=(wave+1)*100+99;if(wave>=0&&lt>INTRO+wave*WAVE+HERO_AT&&stats.h!==hid){stats.h=hid;tannoy(`${typeOf(hid)[0]}, £${typeOf(hid)[1]}. Centre plinth. ${pick(HEROLINE)}`);Snd.fx('ding')}
 if(lt>tannoyAt&&lt<ROUND-8){const t=(lt-INTRO)%WAVE;if(t<HERO_AT-3||t>HERO_AT+6){tannoyAt=lt+15;const l=TANNOY.filter(t=>!(stats.said||='').includes(t)),s=pick(l.length?l:TANNOY);stats.said+=s;tannoy(s)}}
 if(weight(me)>=4)hint('pay','Now pay. More items at once pay a bigger bonus.');if(me.sold.length)hint('ram',PHONE?'Tap Ram to hit a rival and spill their trolley.':'Press Space to ram a rival and spill their trolley.');if(ROUND-lt<10&&me.cart.length&&!hinted.end){hint('end','Ten seconds. Unpaid stock counts for nothing!');Snd.fx('no')}}
let overUntil=0;function finish(){show('over');overUntil=performance.now()+2500;$('hint').classList.remove('on');stats.items.sort((a,b)=>b[1]-a[1]);final();Snd.fx(ranks()[0]===me?'paid':'ding')}
// Late payments from other players still arrive for a moment after closing time.
function lateScores(){for(const p of live())if(p.set===set.id)for(const q of p.list){const s=S.get(q.id);if(s&&!s.own)s.score=q.score}final()}
function final(){const l=ranks(),i=l.indexOf(me),un=worth(me);$('final').innerHTML=l.map(s=>`<li><i style="--c:${COLORS[s.c]}"></i>${esc(s.name)}${s===me&&s.name!=='You'?' (you)':''}<b>£${s.score}</b></li>`).join('');
 const top=[...stats.items].sort((a,b)=>b[1]-a[1]).slice(0,5),row=(a,b)=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`;$('rec').innerHTML=top.map(t=>row(t[0],'£'+t[1])).join('')+(stats.items.length>5?row(`${stats.items.length-5} more things you needed`,'£'+stats.items.sort((a,b)=>b[1]-a[1]).slice(5).reduce((a,t)=>a+t[1],0)):'')+(stats.kyle?row(`Emotional labour, Kyle ×${stats.kyle}`,'£'+stats.kyle*25):'')+row('Liberation','out of stock')+row('Patriarchy','still on shelf');$('tot').textContent='£'+me.score;
 $('note').textContent=`Sisters rammed: ${stats.ram}. Times called out: ${stats.rammed}. Biggest single shop: £${stats.big}.`;$('verdict').textContent=un>60?VERDICT.heavy:i===0?VERDICT.first[me.score%2]:i===l.length-1?VERDICT.last[0]:VERDICT.mid[me.score%2]}
function lobby(){const n=live(),all=Net.peers();$('net').textContent={joining:'Joining your crew…',crew:all.length?`${all.length+1} in your crew`:'Your crew link is live. Waiting for friends.',full:'This crew is full. Shopping with CPU rivals.',offline:'Could not reach your crew. Shopping with CPU rivals.',solo:'Shopping with CPU rivals'}[Net.mode];$('go').textContent=n.length?'Join the sale':'Open the doors';$('who').textContent=n.length?`${n.map(p=>p.name).join(', ')} already inside.`:all.length?`${all.map(p=>p.name).join(', ')} waiting outside.`:''}

// ---------- loop. The game runs in fixed small steps, so a slow machine plays by the same rules.
function frame(ts){requestAnimationFrame(frame);const raw=(ts-now)/1000;now=ts;adapt(raw);tick(clamp(raw,0,.1))}
function tick(dt){clock+=dt;if(state==='play'){sync();const lt=elapsed();if(lt>=ROUND)finish();else{roster();index();events(lt);let ix=(keys.r?1:0)-(keys.l?1:0),iz=(keys.d?1:0)-(keys.u?1:0);const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l}if(!l){ix=jx;iz=jz}if(lt<INTRO){ix=iz=0;ram=0}ram-=dt;
   const n=Math.max(1,Math.ceil(dt/.0167));for(let i=0;i<n;i++){for(const s of S.values())if(s.own)s.bot?bot(s,dt/n,lt):drive(s,ix,iz,ram>0,dt/n,lt);clash(lt);for(const s of S.values())if(s.own){walls(s,.72);grab(s,dt/n,lt);pay(s,dt/n)}}settle();index();if(clap)reply();kyleTick(dt,lt);placeStock(dt,lt);
   const h=(wave+1)*100+99,q=held.get(h),up=wave>=0&&lt>INTRO+wave*WAVE+HERO_AT&&!gone.has(h);beam.visible=up;if(up)beam.position.set(q?q.s.x:HERO.x,3.4,q?q.s.z:HERO.z);const pays=weight(me)>=5||(me.cart.length&&ROUND-lt<12);arrow.visible=!!pays&&!tillFor(me);if(pays){const t=TILLS.reduce((a,b)=>Math.hypot(me.x-a.x,me.z-a.z)<Math.hypot(me.x-b.x,me.z-b.z)?a:b),a=Math.atan2(t.x-me.x,t.z-me.z);arrow.position.set(me.x+Math.sin(a)*1.9,.06,me.z+Math.cos(a)*1.9);arrow.rotation.y=a;arrow.scale.setScalar(1+Math.sin(clock*7)*.12)}if(clock>hudAt){hudAt=clock+.08;hud(lt)}}}
 else{beam.visible=arrow.visible=false;kyle.g.visible=false;if(clock>hudAt){hudAt=clock+.3;if(state==='menu')lobby();else if(performance.now()<overUntil)lateScores()}}clap=0;
 TILLS.forEach(t=>t.ring.scale.setScalar(1+Math.sin(clock*4)*.03));for(let i=floats.length;i--;){const f=floats[i];f.t+=dt;f.s.position.y+=dt*1.1;f.s.material.opacity=clamp(2-f.t*1.4,0,1);if(f.t>1.45){scene.remove(f.s);floats.splice(i,1)}}
 const pk=state==='play'&&wave===3?1:0;amb.intensity=lerp(amb.intensity,.62+pk*.3,.03);amb.color.lerp(new THREE.Color(pk?'#ff8abb':'#fff4fa'),.03);if(state==='play'||state==='over')drawShoppers(dt);moveBits(dt);camera(dt);Snd.tick(state==='play',me?Math.hypot(me.vx,me.vz):0,Math.max(0,wave));gl.render(scene,cam)}
const r2=n=>Math.round(n*100)/100,pack=s=>({i:s.id,n:s===me?prof.name.trim()||'Shopper '+Net.id.slice(0,3):s.name,c:s.c,l:s.look,x:r2(s.x),z:r2(s.z),a:r2(s.a),u:r2(s.vx),v:r2(s.vz),d:r2(s.dash),t:r2(s.stun),k:s.cart,o:s.sold,f:s.floor.map(f=>[f[0],r2(f[1]),r2(f[2])]),s:s.score,h:s.hits,b:s.by,q:s.claps});
let beat=0;setInterval(()=>{const t=performance.now();if(state==='play'&&t-now>700){const d=Math.min(.25,(t-Math.max(now,beat))/1000);beat=t;tick(d)}
 if(me&&(state==='play'||(state==='over'&&performance.now()<overUntil)))Net.send({st:'shop',w:awake()?1:0,g:set.id,t:r2(Math.min(ROUND,elapsed())),l:[pack(me),...[...S.values()].filter(s=>s.own&&s!==me).map(pack)]});else if(state!=='load')Net.send({st:'menu',g:'',t:0,l:[{i:Net.id,n:prof.name.trim()||'Shopper '+Net.id.slice(0,3),c:prof.c,l:prof.look}]})},70);
window.pf={S,held,keys,Net,get me(){return me},get T(){return set&&elapsed()},get wave(){return wave},get kyle(){return kyle},get res(){return res},get stats(){return stats},skip(s){set.at-=s*1000}};
(async()=>{Net.start();await Promise.race([Promise.allSettled(["400 20px 'Bowlby One'",'800 20px Figtree'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))]);buildShop();kyle={g:kyleModel(),on:false,x:0,z:0};remake();show('menu');now=performance.now();requestAnimationFrame(frame)})();
}
