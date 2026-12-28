// The jokes. Targets: brands selling liberation, online pile-ons, and men explaining trolleys.
const COLORS=['#ff3f7f','#ffb703','#12a77b','#2f7dff','#8a4dff','#ff6a2b'];
const INTRO=5,WAVE=34,ROUND=INTRO+WAVE*4,HERO_AT=9;
// Item: name, price, shape, main colour, second colour
const WAVES=[
 {name:'First Wave',year:'1910s',line:'Everyone wants the vote. We have tea towels.',hero:['The Vote (last one)',45,'ballot','#ffc93c','#7a4b00'],items:[
  ['Votes for Women tea towel',6,'towel','#f4f1e6','#6b3fa0'],['Extremely large hat',14,'hat','#6b3fa0','#e9e2c8'],['Sash, slogan sold separately',9,'towel','#2f8f5b','#ffffff'],['Bicycle, scandalous (bell only)',8,'mug','#c9ced6','#8b95a3'],['Pamphlet for your husband to hide',5,'book','#e8d7a5','#6b3fa0'],['Sensible boots for marching',12,'boots','#3a2a22','#8a6a4a'],['Smelling salts, extra strong',7,'bottle','#a7d8c9','#6b3fa0']]},
 {name:'Second Wave',year:'1970s',line:'Buy one, burn one.',hero:['Your own bank account',80,'card','#ffc93c','#8a5200'],items:[
  ['Bra, pre-burnt',15,'bra','#3b2f2f','#e2571e'],['Dungarees of independence',22,'tee','#3f6fb5','#ffc93c'],['A fondue set of one’s own',18,'mug','#e2571e','#ffc93c'],['The Big Book of No',16,'book','#c7362f','#fff3d6'],['Consciousness-raising biscuits',11,'box','#c98a2b','#fff3d6'],['Candle, for the bra',13,'candle','#e8a13a','#fff3d6'],['Housework, unassembled',10,'box','#6f8f4e','#fff3d6']]},
 {name:'Third Wave',year:'1990s',line:'Girl power! Batteries not included.',hero:['Girl Power, bottled',120,'bottle','#ffc93c','#ff3f7f'],items:[
  ['Empowering platform boots',34,'boots','#ff5fb0','#ffffff'],['Ironic lipstick',19,'candle','#d11a4a','#c9ced6'],['Girl group CD (you are the sensible one)',21,'disc','#b9c6ff','#8a4dff'],['Zine with staples and rage',17,'book','#16181d','#7dff6a'],['Crop top of agency',26,'tee','#7dd3ff','#ff5fb0'],['Butterfly clips, militant',18,'crystal','#8a4dff','#ff9ed2'],['Mini handbag, fits one opinion',30,'tote','#ff5fb0','#ffffff']]},
 {name:'Fourth Wave',year:'Now',line:'EVERYTHING IS EMPOWERING. EVERYTHING MUST GO.',hero:['The Patriarchy, gift-wrapped. Smash at home',220,'gift','#ffc93c','#ff3f7f'],items:[
  ['Razor',4,'razor','#5d6b7d','#c9ced6'],['Same razor, but pink',39,'razor','#ff3f7f','#ffd0e2'],['Statement tee (statement pending)',45,'tee','#ffffff','#ff3f7f'],['Girlboss mug, sweat not included',32,'mug','#ff8fbd','#ffffff'],['Candle: Smells Like Boundaries',48,'candle','#ffd0e2','#ff3f7f'],['Tote bag about your other tote bags',36,'tote','#f3e7cf','#16181d'],['Crystal that reports to HR',52,'crystal','#c79bff','#ffffff'],['EmpowHer Cement, 25 kg of brave',28,'sack','#ff8fbd','#ffffff'],['Water, for her',29,'bottle','#ff9ed2','#ffffff'],['Apology notebook, pre-written',34,'book','#ffe08a','#16181d'],['Pen for ladies',25,'razor','#c79bff','#ffd0e2'],['Self-care invoice (net 30)',41,'card','#ffffff','#ff3f7f'],['Ally badge, gold tier',55,'disc','#ffd76a','#ff3f7f'],['Gaslight, dimmable',44,'lamp','#ffd0e2','#ffe9a8']]}];
// The Mega Discount: hold it for MEGA_HOLD seconds, then pay, and the whole trolley counts double.
const MEGA=['The Mega Discount',0,'coupon','#ffc93c','#ff3f7f'],MEGA_HOLD=8,MEGA_AT=[INTRO+WAVE+17,INTRO+WAVE*2+17,INTRO+WAVE*3+4],MEGA_SPOTS=[[0,2.2],[-9.9,-4.4],[9.9,2],[0,-5.6]];
const HEAVY=['sack','boots','book','ballot','gift','crystal'];
const THREW=['Feedback delivered','Constructive criticism','You spoke your truth','Resources: shared','Open dialogue'];
const PELTED=['Feedback received','You have been reached out to','A difficult conversation','That was a journey'];
const OUCH=['Ow! Is that recycled?','I felt that. As a brand.','Keep the receipt!','That was in the sale!','I am a verified customer!'];
const MEGA_GOT=['MINE. Equally.','I’m sharing it with nobody.','Sisterhood is paused.','My discount, my rules.'];
// How the CPU shoppers play. Every level has human limits.
// react: seconds before they respond. sight: metres they can see. pause: hesitation after each item. wob: steering error. miss: aim error.
const LEVELS=[
 {name:'Easy',line:'Just browsing',greed:-2,speed:.54,react:.75,sight:7,pause:[2.3,4.4],think:.9,wob:.34,miss:.34,toss:.25,ram:.25,hunt:.15,noise:1.1},
 {name:'Normal',line:'Regular shoppers',greed:-1,speed:.66,react:.48,sight:10,pause:[1.2,2.5],think:.6,wob:.2,miss:.2,toss:.5,ram:.5,hunt:.4,noise:.8},
 {name:'Hard',line:'Queued since 5 am',greed:0,speed:.86,react:.3,sight:14,pause:[.15,.5],think:.42,wob:.1,miss:.11,toss:.75,ram:.7,hunt:.8,noise:.6}];
const DEPTS=['Pink Tax','Self-Care','Girlboss','Allyship','Statements','For Her','Also For Her','Boundaries','Journeys','Guilt'];
const KYLE=['Actually, it’s called a cart.','The normal razor is the same razor, you know.','Not all shoppers.','As a father of daughters, I also have a trolley.','You’re holding the handle wrong.','I’m a feminist, but where are the drills?','You’d shop better if you smiled.','Where is International Men’s Aisle?','I read half a book about this.','You throw like a girl. Statistically.','Technically, that is a voucher.','Devil’s advocate: what if you put it back?'];
const KYLE_HIT=['Actually, ow.','Not all heads.','I was mid-sentence!'];
const CLAPS=['Per my last trolley.','Sir, this is a shop.','Thank you, Kyle.','Did the till ask?','Unsubscribe.','Aisle be the judge of that.'];
const KYLE_OUT=['Kyle has gone to explain the car park.','Kyle is starting a podcast in Homeware.','Kyle is “just browsing questions”.'];
const RAM=['Sisterhood!','Lifting women up','Made space for yourself','Smashed the glass trolley','Networking'];
const RAMMED=['You have been called in','Your trolley was problematic','Called out, then knocked out','Your stock has been redistributed'];
const TILL=['Unexpected feminist in the bagging area.','Your receipt is a safe space.','Would you like to round up to end sexism?','You saved £0 and learned a lot.','Please wait for assistance. It has been since 1848.','Thank you for your bravery. Do you have a loyalty card?','2% of the profit goes to a woman. She owns the shop.'];
const TANNOY=['Would the owner of the patriarchy please return to the information desk.','Staff announcement: we see you, we hear you, aisle five.','This store now stands with women. Please keep the entrance clear.','Pink items cost more because they believe in themselves.','A customer has been offended in Self-Care. Clean-up is not her job.','The men’s toilets are closed for reflection.','Our CEO has listened. He has now stopped.','Equality is out of stock. A similar item is a mug.'];
const HEROLINE=['Last one!','While stocks last (one)','Do not form an orderly queue'];
const CAUGHT=['Mutual aid','Solidarity, delivered','Sharing the load','Community care'];
const VERDICT={teamWin:['Your crew won liberation. Please share one tote bag.','Collective action works. So does ramming.'],teamLost:['The CPUs shopped better together. They do not even have hands.','Your crew was seen, heard, and outspent by software.'],first:['You won liberation. It is non-refundable.','Top shopper. The system is exactly the same, but you have a tote bag.'],heavy:'Your trolley was full at closing. Unpaid items have been returned to the patriarchy.',mid:['A nuanced performance. You came for change and got £3.40 of it.','You were heard, seen, and out-shopped.'],last:['You bought less than everyone. Online, this is being called a boycott.']};
