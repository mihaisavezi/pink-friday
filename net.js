// Browser to browser play (WebRTC through Trystero), only between people who opened the same invite link (#crew=...).
// Each player owns their own shopper. The live player with the lowest id also runs the CPU shoppers.
const Net={mode:'solo',seen:new Map(),id:Math.random().toString(36).slice(2,10),crew:'',
 start(){const c=/^#crew=([a-z0-9]{8,24})$/.exec(location.hash);if(c)return this.join(c[1])},
 async invite(){if(!this.crew){const c=[...crypto.getRandomValues(new Uint8Array(12))].map(b=>(b%36).toString(36)).join('');history.replaceState(null,'','#crew='+c);this.join(c)}return location.href},
 async join(crew){this.crew=crew;this.mode='joining';try{const{joinRoom}=await import('https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm');
   this.p2p=joinRoom({appId:'mihaisavezi/pink-friday',password:crew,maxUsers:6,identity:'none'},crew);this.act=this.p2p.makeAction('s');
   this.act.onMessage((p,{peerId})=>{const q=clean(p);if(q)this.seen.set(peerId,{...q,at:performance.now()})});this.p2p.onPeerLeave(({peerId})=>this.seen.delete(peerId));
   this.p2p.onError(e=>{if(e.code==='room-full'&&!Object.keys(this.p2p.getPeers()).length)this.mode='full'});this.mode='crew'}catch(e){console.warn('Multiplayer unavailable',e);this.mode='offline'}},
 send(p){if(this.act&&Object.keys(this.p2p.getPeers()).length)Promise.resolve(this.act.send(p)).catch(()=>{})},
 peers(){const now=performance.now();for(const[k,v]of this.seen)if(now-v.at>5000)this.seen.delete(k);return[...this.seen.values()]}};
addEventListener('hashchange',()=>{if(/^#crew=/.test(location.hash)&&location.hash!=='#crew='+Net.crew)location.reload()});
// Other players' data is untrusted: every field is coerced.
const nm=(v,a,b,d=0)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d,ids=l=>Array.isArray(l)?l.slice(0,90).map(v=>nm(v,0,499)|0):[],str=(s,n)=>String(s??'').slice(0,n);
function cleanShopper(s){if(!s||typeof s!=='object'||!/^[a-z0-9]{2,10}$/.test(s.i))return null;return{id:s.i,name:str(s.n,14)||'shopper',c:nm(s.c,0,5)|0,look:nm(s.l,0,29)|0,x:nm(s.x,-40,40),z:nm(s.z,-40,40),a:nm(s.a,-1e4,1e4),vx:nm(s.u,-25,25),vz:nm(s.v,-25,25),dash:nm(s.d,0,1),stun:nm(s.t,0,3),cart:ids(s.k).slice(0,9),sold:ids(s.o),floor:(Array.isArray(s.f)?s.f.slice(0,24):[]).filter(Array.isArray).map(f=>[nm(f[0],0,499)|0,nm(f[1],-40,40),nm(f[2],-40,40)]),score:nm(s.s,0,1e6)|0,hits:nm(s.h,0,1e6)|0,by:str(s.b,10),claps:nm(s.q,0,1e6)|0,mt:nm(s.m,0,60),pelts:nm(s.p,0,1e6)|0,pb:str(s.pb,10),pi:nm(s.pi,0,499)|0,th:cleanThrow(s.w)}}
// A throw: number, item, start x and z, direction x and z, start time, flight time.
function cleanThrow(w){return Array.isArray(w)&&w.length===8&&w.every(Number.isFinite)?{n:w[0],id:nm(w[1],0,499)|0,x:nm(w[2],-40,40),z:nm(w[3],-40,40),ux:nm(w[4],-1,1),uz:nm(w[5],-1,1),t:nm(w[6],0,ROUND),d:nm(w[7],.02,2)}:null}
function clean(p){if(!p||typeof p!=='object')return null;const l=(Array.isArray(p.l)?p.l.slice(0,6):[]).map(cleanShopper).filter(Boolean);if(!l.length)return null;return{id:l[0].id,name:l[0].name,st:p.st==='shop'?'shop':'menu',awake:p.w!==0,set:str(p.g,40),t:nm(p.t,0,ROUND),list:l}}
