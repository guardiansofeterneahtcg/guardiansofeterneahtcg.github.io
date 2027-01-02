// Guardians of Eternea - playable match (rules engine + computer opponent + board UI)
(function(){
'use strict';
const G={};
// ---------------- card definitions (from cards.js) ----------------
const KIND={Creature:'C',Action:'A',Ring:'R',Perma:'P',Attachment:'T',Landscape:'L'};
const SPARKS=['Sparky','Sleeping Spark','Evolved Spark','Sprox','Sproximus','Sproxymoron'];
function tagsFor(n){const t=[];if(/Trox|Sprox/.test(n))t.push('trox');if(/Phoenix/.test(n))t.push('phoenix');if(SPARKS.includes(n))t.push('spark');
 if(/Sentinel/.test(n))t.push('sentinel');if(/^Pale /.test(n)||n=='Queen of the Pale')t.push('pale');if(/^Rimefolk/.test(n))t.push('snow');return t}
let DEF={};
function defs(){if(Object.keys(DEF).length)return DEF;(window.CARDS||[]).forEach(c=>{DEF[c.n]={name:c.n,kind:KIND[c.t]||'A',cont:c.c,stars:c.s||0,role:c.r||'',pw:c.p==null?(c.t=='Creature'?50:0):c.p,vg:c.v||0,
 tags:tagsFor(c.n),text:c.d||'',abil:c.a||'',img:c.img||'',art:c.art||'',type:c.t}});return DEF}
const DECKS={
 Ignar:{land:'Flare Peaks',land2:'Ashen Caldera',list:[['Trox-Baby',2],['Phoenix-Baby',2],['Cinder',1],['Sparky',2],['Fruladin',2],['Rhoneus',2],['Forcy',1],['Trox-Teen',2],['Tunk - Sentinel',2],['Rotan',2],['Katunk - Sentinel',1],['Phoenix - Teen',1],['Sun Ring',1],['Ring Of Fury',2],['Flaming Bullet',2],['Inferni Talisman',1],['Village 1/3',1],['Sleeping Spark',2],['Bellowdrake - Smith',1],['Baby Drake',1],['Evolved Spark',1],['Sparkified',1],['Sprox',1],['Firestorm',1],['Sproximus',1],['Cinder Drake',2],['Storm Colossus',2]]},
 Kronesis:{land:'Frostfang Spire',land2:'Rimehorn Valley',list:[['Icyscrub',2],['Pale Shrimp',2],['Pale Jellyfish',2],['Pale Unicuda',2],['Pale Mimic',1],['Rimefolk Scout',2],['Frocrabula',1],['Rimefolk Protector',2],['Rimewall - Sentinel',1],['Unicuda',2],['Frost Narwhal',1],['Kronch Chomp',1],['Pale Kraken',2],['Queen of the Pale',1],['Mermada',1],['Frosthold Warden',1],['Permafrost - Sentinel',1],['Megathero - Teen',1],['Ice Shard',1],['Thaw',1],['Riptide',1],['Cold Snap',1],['Blizzard',1],['Ring of Rime',2],['Village 1/3',1],['Meteor',1],['Frostbite',1],['Wildfire',1],['Rimefolk Lamplighter',1],['Pale Eel',1],['Glacier Tortoise',1]]}
};
const short=n=>n.replace(' - Sentinel','').replace(' - Teen','-Teen').replace(' - Smith','').replace(' 1/3','').replace('The Sky Is Falling','Sky Is Falling');
G.short=short;
// ---------------- rng ----------------
function rnd(S){let t=(S.seed+=0x6D2B79F5)>>>0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const die=S=>1+Math.floor(rnd(S)*6);
// ---------------- setup ----------------
const LANDN={'Frostfang Peaks':'Frostfang Spire','Rimehorn Heights':'Rimehorn Valley'};const OLDN={'Sprox Overlord':'Sproximus','Sproxentaneous':'Sproxymoron','Ashling':'Sprox','Static Golem':'Sproximus','Storm Colossus':'Sproxymoron','Magma Golem':'Sproximus','Ashfall Colossus':'Sproxymoron'};
function mkPlayer(S,deckName,name){const D=defs(),dk=DECKS[deckName],deck=[];if(dk&&dk.list)dk.list=dk.list.map(([n,x])=>[OLDN[n]||n,x]);
 dk.list.forEach(([n,x])=>{for(let i=0;i<x;i++){const d=D[n];if(!d)return;deck.push(Object.assign({id:++S.uid},JSON.parse(JSON.stringify(d))))}});
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(rnd(S)*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 return{name,deckName,land:(LANDN)[dk.land]||dk.land,deck,hand:[],disc:[],lanes:[null,null,null],open:1,lo:[false,true,false],lh:[0,0,0],built:0,ring:null,perma:null,hp:18,res:0,T:0,done:0,
  plays:0,sold:false,moved:false,attacked:false,flare:false,ff:false,kindle:false,firstC:false,rotan:-1,shrimpT:-1}}
G.newGame=function(o){const S={lc:!!o.lc,nocatch:!!o.nocatch,reshuf:!!o.reshuf,sd:o.sd||0,chartL:!!o.chartL,big:o.big,hits:!!o.hits,lk2:o.lk2||0,ovf:!!o.ovf,gl:!!o.gl,lk:o.lk||3,lhp:o.lhp||300,mode:o.mode||'',rg:o.rg||3,seed:(o.seed>>>0)||((Math.random()*4e9)>>>0),uid:0,p:[],log:[],ev:[],phase:'setup',diff:o.diff||'normal',turnNo:0,winner:null};
 const you=o.you||'Ignar',them=o.them||(you=='Ignar'?'Kronesis':'Ignar');
 S.p=[mkPlayer(S,you,'You'),mkPlayer(S,them,'Opponent')];if(o.diff=='expert'||o.diff=='extreme'){S.boss=1;S.p[1].hp=S.p[1].mhp=o.diff=='extreme'?26:23}
 S.p.forEach(P=>P.lh=[S.lhp,S.lhp,S.lhp]);S.first=rnd(S)<.5?0:1;S.act=0;if(S.mode=='build'&&o.sv=='two'){const q=S.p[1-S.first];q.open=2;q.lo[0]=true}S.sv=o.sv||'none';
 S.p.forEach(pl=>draw(S,pl,7,true));if(o.diff=='extreme')draw(S,S.p[1],1,true);
 // computer places its free 1-star creatures right away
 S.twoSetup=!!o.online;const ai=S.p[1];if(!o.online&&!o.nosetup)ai.hand.filter(c=>c.kind=='C'&&c.stars==1).sort((a,b)=>(b.pw+b.vg)-(a.pw+a.vg)).slice(0,3).forEach(c=>{const l=ai.lanes.findIndex((x,j)=>!x&&isOpen(S,1,j));if(l>=0){ai.hand.splice(ai.hand.indexOf(c),1);place(S,1,c,l)}});
 log(S,(S.first==0?'You go first':'Your opponent goes first')+'. The first player can\x27t attack on their first turn.','g');
 if(o.nosetup){S.phase='main';S.act=S.first;startTurn(S)}
 return S};
// ---------------- helpers ----------------
function log(S,t,k){S.log.push({t,k:k||''})}
function ev(S,e){S.ev.push(e)}
function elemOf(c){const d=DEF[c.name]||{};if(d.cont=='Ignar')return (c.tags||[]).includes('spark')?'spark':'fire';if(d.cont=='Kronesis')return /Pale|Unicuda|Shrimp|Jelly|Angler|Narwhal|crab|Mermada|Kronch/i.test(c.name)?'sea':'ice';return 'arcane'}
const opp=i=>1-i;
function ownerOf(S,c){for(let i=0;i<2;i++)if(S.p[i].lanes.some(x=>x&&x.id==c.id))return i;return -1}
function laneOf(S,i,c){return S.p[i].lanes.findIndex(x=>x&&x.id==c.id)}
function byId(S,id){for(let i=0;i<2;i++){const c=S.p[i].lanes.find(x=>x&&x.id==id);if(c)return[i,c]}return[-1,null]}
G.byId=byId;
const has=(c,n)=>c&&(c.name==n||c.copy==n);
const onField=(S,i,n)=>S.p[i].lanes.some(x=>x&&x.name==n);
function draw(S,pl,n,setup){for(let k=0;k<n;k++){if(!pl.deck.length&&!setup&&S.reshuf&&!pl.resh&&pl.disc.length){pl.resh=1;pl.deck=pl.disc.splice(0);for(let q=pl.deck.length-1;q>0;q--){const j=Math.floor(rnd(S)*(q+1));[pl.deck[q],pl.deck[j]]=[pl.deck[j],pl.deck[q]]}pl.deck.forEach(c=>{c.dmg=0;c.bpw=0;c.bvg=0});pl.hp-=1;S.rs=(S.rs||0)+1;log(S,(pl.name=='You'?'You shuffle your':'They shuffle their')+' discard pile into a new deck: −1 Health.','y')}
 if(pl.deck.length)pl.hand.push(pl.deck.pop());else if(!setup){pl.hp-=2;log(S,(pl.name=='You'?'Your':'Their')+' deck is empty: −2 Health.','r')}}}
function frosted(S,i,c){return S.p[i].done<(c.frostEnd||-1)}
function frozen(S,i,c){return S.p[i].done<(c.freezeEnd||-1)}
function iced(S,c){const i=ownerOf(S,c);return i>=0&&(frosted(S,i,c)||frozen(S,i,c))}
G.frosted=frosted;G.frozen=frozen;
const noIce=c=>c.name=='Forcy'||c.name=='Rimewall - Sentinel';
function frost(S,i,c){if(!c||noIce(c))return false;if(frosted(S,i,c))return false;c.frostEnd=S.p[i].done+(S.act==i?2:1);log(S,short(c.name)+' is Frosted.','b');ev(S,{k:'frost',id:c.id});return true}
function freeze(S,i,c){if(!c||noIce(c)||c.bracelet)return false;if(S.p[i].done<(c.freezeImm||-1))return false;c.freezeEnd=S.p[i].done+(S.act==i?2:1);c.freezeImm=c.freezeEnd+1;log(S,short(c.name)+' is Frozen.','b');ev(S,{k:'freeze',id:c.id});return true}
function chart(p){return p<10?0:p<150?1:p<300?2:p<450?3:p<600?4:5}
G.chart=chart;
function bellowFor(S,i,c){const b=S.p[i].lanes.find(x=>x&&x.name=='Bellowdrake - Smith');return b&&c.name!=b.name&&(b.choice=='drake'?/drake/i.test(c.name):c.tags.includes(b.choice))}
function pow(S,i,c,t,att){const pl=S.p[i],o=S.p[opp(i)],L=laneOf(S,i,c);let p=c.pw+(c.bpw||0);if(S.mode=='blind'&&att&&pl.focus===L)p+=100;
 if(c.name=='Rhoneus'&&att&&!c.rho)p+=150;if(pl.land=='Rimehorn Valley'&&/Rime/.test(c.name))p+=50;
 if(/drake/i.test(c.name)&&pl.lanes.some(x=>x&&x.id!=c.id&&x.name=='Cinder Drake'))p+=50;if(c.tags.includes('spark')&&pl.lanes.some(x=>x&&x.id!=c.id&&x.name=='Sprox'))p+=50;if(c.name=='Sproximus')p+=50*Math.min(2,c.oc||0);
 if(c.name=='Forcy'&&L>=0&&!o.lanes[L])p+=150;
 if(c.name=='Rimehorn Ram'&&att&&(L==0||L==2))p+=100;
 if(c.hfT===pl.T&&S.act==i)p+=50;
 if(c.name=='Rimefolk Hunter'&&att&&t&&frosted(S,opp(i),t))p+=100;
 if(c.name=='Tunk - Sentinel'&&att&&t&&t.role=='Attacker')p+=100;
 if(pl.ring){const r=pl.ring.name;
  if(r=='Ring Of Fury'&&c.stars<=2&&c.cont=='Ignar'&&c.basePw<=150)p+=50;
  if(r=='Ring of Rime'&&att&&c.role=='Attacker'&&t&&iced(S,t))p+=50}

 if(has(c,'Pale Unicuda'))p+=50*pl.lanes.filter(x=>x&&x.id!=c.id&&x.tags.includes('pale')).length;
  if(c.tags.includes('pale')&&pl.lanes.some(x=>x&&x.id!=c.id&&has(x,'Queen of the Pale')))p+=50;if(has(c,'Queen of the Pale'))p+=c.qb||0;
 if(c.tags.includes('pale')&&c.name!='Pale Shrimp'&&pl.shrimpT==pl.T&&S.act==i)p+=50;
 if(pl.perma&&pl.perma.name=='Sparkified'&&pl.perma.tgt==c.id)p+=50;
 if(c.talisman)p+=50;
 if(c.tags.includes('snow')&&onField(S,i,'Frosthold Warden'))p+=50;
 if(bellowFor(S,i,c))p+=50;
 if(c.name=='Phoenix - Teen'&&c.form=='sizzle')p+=100;
 if(frosted(S,i,c))p-=50;
 return Math.max(0,p)}
function maxV(S,i,c){const pl=S.p[i];let v=c.vg+(c.bvg||0);if(c.name=='Sproximus')v+=50*Math.min(2,c.oc||0);if(pl.land=='Rimehorn Valley'&&/Rime/.test(c.name))v-=50;const L=laneOf(S,i,c);
 if(c.tags.includes('snow')){[L-1,L+1].forEach(j=>{if(j>=0&&j<3&&pl.lanes[j]&&pl.lanes[j].name=='Rimefolk Protector')v+=50});if(onField(S,i,'Frosthold Warden'))v+=50}
 if(bellowFor(S,i,c))v+=50;
 if(c.tags.includes('pale')&&pl.lanes.some(x=>x&&x.id!=c.id&&has(x,'Pale Kraken')))v+=50;
 if(pl.perma&&pl.perma.name=='Sparkified'&&pl.perma.tgt==c.id&&pl.perma.wasSpark)v+=50;
 return v}
const remV=(S,i,c)=>maxV(S,i,c)-c.dmg+(S.mode=='blind'&&S.p[i].dfocus===laneOf(S,i,c)?100:0);
G.pow=pow;G.maxV=maxV;G.remV=remV;
function canAttack(S,i,c){const pl=S.p[i];if(pl.attacked&&S.mode!='form')return false;if(S.first==i&&pl.T==1)return false;if(frozen(S,i,c))return false;if(c.name=='Sleeping Spark'&&!c.woke)return false;return true}
G.canAttack=canAttack;
const ORD=[1,0,2];function isOpen(S,i,l){return S.mode!='build'||S.p[i].lo[l]}
function nextLane(S,i){return ORD.find(l=>!S.p[i].lo[l])}
function laneCost(S,i){return S.p[i].open+1-((S.sv=='disc'||(S.sv=='first'&&!S.p[i].built))&&i!=S.first?1:0)}
G.isOpen=isOpen;G.nextLane=nextLane;G.laneCost=laneCost;
function laneTgt(S,i,c){const o=S.p[opp(i)],L=laneOf(S,i,c);if(o.lo[L])return L;for(const j of[L-1,L+1,L-2,L+2])if(j>=0&&j<3&&o.lo[j])return j;return -1}
G.laneTgt=laneTgt;
function targetOf(S,i,c,aim){const o=S.p[opp(i)];const m=o.lanes.find(x=>x&&x.name=='Mermada');if(m)return m;let L=laneOf(S,i,c);if(S.gl&&S.mode=='build'){const lj=laneTgt(S,i,c);if(lj>=0)return o.lanes[lj]||null;return null}const a=(aim==null?(c._aim==null?L:c._aim):aim);
 if(c.name=='Pale Eel'&&o.lanes[a])return o.lanes[a];
 if(S.mode!='form')return o.lanes[L]||null;
 const here=o.lanes[a];if(here&&here.role=='Defender')return here;
 for(const j of[a-1,a+1]){const d=o.lanes[j];if(j>=0&&j<3&&d&&d.role=='Defender'&&d.blk!==S.turnNo&&!frozen(S,opp(i),d)){if(!S._peek)d.blk=S.turnNo;return d}}
 return here||null}
G.targetOf=targetOf;
function cost(S,i,card){let s=card.stars;if(card.name=='Sproxymoron'){const m=S.p[i].lanes.filter(Boolean);if(m.length&&m.every(x=>x.tags.includes('spark')))return 0}if(card.tags.includes('phoenix')&&card.name!='Phoenix-Baby'&&S.p[i].kindle)s=Math.max(0,s-2);return s}
G.cost=cost;
// ---------------- creatures in and out ----------------
function place(S,i,card,lane){const pl=S.p[i];const c=card;c.dmg=0;c.bpw=0;c.bvg=0;c.basePw=c.pw;c.atk=0;c.playedT=pl.T;
 pl.lanes[lane]=c;if(pl.land=='Frostfang Spire'&&!pl.firstC){c.bvg+=50;log(S,'Frostfang Spire: '+short(c.name)+' gets +50 Vigor.','b')}pl.firstC=true;if(pl.land=='Ashen Caldera'&&!pl.firstA&&c.role=='Attacker'){pl.firstA=true;c.bpw+=50;log(S,'Ashen Caldera: '+short(c.name)+' gets +50 Power.','y')}ev(S,{k:'place',id:c.id,i,st:c.stars||0,nm:c.name});return c}
// Landscapes are used by clicking them. manual: this player clicks, it doesn't go off alone
function manual(S,i){return !!S.lc&&(i==0||!!S.online)}
function ffLane(S,i){const pl=S.p[i],o=S.p[opp(i)];for(const id of (pl.ffC||[]).slice().reverse()){const L=pl.lanes.findIndex(x=>x&&x.id==id),t=o.lanes[L];if(L>=0&&t&&!frosted(S,opp(i),t)&&!noIce(t))return L}return -1}
function landReady(S,i){const pl=S.p[i];if(S.phase!='main'||S.need||S.act!=i)return false;if(pl.land=='Flare Peaks')return !pl.flare&&pl.res<9&&pl.hp>1;if(!manual(S,i))return false;
 if(pl.land=='Frostfang Spire')return !pl.ff&&ffLane(S,i)>=0;if(pl.land=='Ashen Caldera')return (pl.calB||0)>0&&pl.res<9;return false}
G.landReady=landReady;
function useLand(S,i){const pl=S.p[i],oi=opp(i),o=S.p[oi];if(!landReady(S,i))return;ev(S,{k:'land',i});
 if(pl.land=='Frostfang Spire'){const t=o.lanes[ffLane(S,i)];pl.ff=true;log(S,'Frostfang Spire:','b');frost(S,oi,t)}
 else if(pl.land=='Ashen Caldera'){const n=Math.min(pl.calB,9-pl.res);pl.calB=0;pl.res+=n;log(S,'Ashen Caldera: +'+n+' Resource'+(n>1?'s':'')+'.','y')}}
function destroy(S,i,c,o){o=o||{};const pl=S.p[i],L=laneOf(S,i,c);if(L<0)return;pl.lanes[L]=null;pl.disc.push(c);
 ev(S,{k:'die',id:c.id,i,lane:L,nm:c.name});
  if(c.tags.includes('pale'))pl.lanes.forEach(x=>{if(x&&has(x,'Queen of the Pale')&&(x.qb||0)<150){x.qb=(x.qb||0)+50;log(S,'Royal Brood! '+short(x.name)+' gets +50 Power.','b')}});
 if(!o.quiet)log(S,short(c.name)+(o.sac?' is sacrificed.':' is destroyed.'),o.sac?'g':'r');
 if(!o.sac&&!o.noHp&&c.role=='Attacker'&&c.stars>=3){pl.hp-=1;log(S,(i==0?'Your':'Their')+' Guardian loses 1 Health (a 3★+ Attacker fell).','r');ev(S,{k:'face',i,amt:1})}
 if(pl.perma&&pl.perma.name=='Sparkified'&&pl.perma.tgt==c.id)pl.perma.tgt=null;
 if(pl.land=='Ashen Caldera'&&!o.sac&&pl.calT!==S.turnNo){pl.calT=S.turnNo;if(manual(S,i)){pl.calB=(pl.calB||0)+1;log(S,'Ashen Caldera saved 1 Resource. Click it on your turn to take it.','y')}else{ev(S,{k:'land',i});pl.res=Math.min(9,pl.res+1);log(S,'Ashen Caldera: +1 Resource.','y')}}
 if(c.name=='Phoenix - Elder'&&!c.reborn&&!o.sac){c.reborn=true;const k=pl.disc.indexOf(c);if(k>=0)pl.disc.splice(k,1);c.dmg=0;c.bpw=0;c.bvg=0;c.frostEnd=-1;c.freezeEnd=-1;pl.hand.push(c);log(S,'Rebirth! Phoenix-Elder returns to '+(i==0?'your':'their')+' hand.','y')}
 if(o.noTrig)return;
 if(c.tags.includes('spark'))pl.lanes.forEach(x=>{if(x&&x.name=='Evolved Spark'&&x.bpw<200){x.bpw=Math.min(200,x.bpw+100);log(S,'Evolved Spark gets +100 Power.','g')}});
 if(c.name=='Cinder'){const t=S.p[opp(i)].lanes[L];if(t){log(S,'Ember Burst hits '+short(t.name)+' for 50.','y');hurt(S,opp(i),t,50,{})}}
 if(c.name=='Abyssal Angler'&&o.by){const[bi,bc]=byId(S,o.by);if(bc){log(S,'Lure: the attacker gets Frozen.','b');freeze(S,bi,bc)}}
 checkDeaths(S)}
function hurt(S,i,c,amt,o){o=o||{};if(!c||laneOf(S,i,c)<0)return false;
 if(c.shield&&amt>0){c.shield=false;log(S,short(c.name)+'\x27s Shield blocks it.','g');return false}
 if(o.attack&&c.name=='Frocrabula')amt=Math.max(0,amt-50);
 if(c.name=='Glacier Tortoise'&&amt>150){amt=150;log(S,'Ancient Shell: only 150 gets through.','b')}
 c.dmg+=amt;ev(S,{k:'hit',id:c.id,amt,i,l:laneOf(S,i,c),big:!!o.attack});
 if(remV(S,i,c)<=0){destroy(S,i,c,{by:o.by});return true}
 if(c.name=='Sparky'&&amt>0&&!c.lit){c.lit=true;c.bpw=Math.min(c.bpw+50,300-c.pw);log(S,'Lightbulb! Sparky gets +50 Power.','y')}
 if(c.name=='Sleeping Spark'&&o.attack&&!c.woke){c.woke=true;const r=remV(S,i,c),p=c.pw;c.pw=r;c.vg=p;c.dmg=0;c.bvg=0;log(S,'Sleeping Spark wakes up: '+r+' Power, '+p+' Vigor!','y')}
 return false}
function checkDeaths(S){for(let i=0;i<2;i++)S.p[i].lanes.forEach(c=>{if(c&&remV(S,i,c)<=0)destroy(S,i,c,{})})}
// ---------------- turns ----------------
function startTurn(S){const i=S.act,pl=S.p[i],o=S.p[opp(i)];pl.T++;S.turnNo++;if(S.sd&&S.turnNo>=S.sd){pl.hp-=1;log(S,'Sudden death: −1 Health.','r');checkEnd(S);if(S.phase=='over')return}
 if(S.mode=='blind'){const pick=(P,f)=>{const ls=[0,1,2].filter(l=>P.lanes[l]);if(!ls.length)return Math.floor(rnd(S)*3);if(rnd(S)<.5)return ls.sort((a,b)=>f(b)-f(a))[0];return ls[Math.floor(rnd(S)*ls.length)]};
  const guess=()=>{const ls=[0,1,2].filter(l=>pl.lanes[l]);if(!ls.length)return Math.floor(rnd(S)*3);return rnd(S)<.5?ls.sort((a,b)=>(pl.lanes[b].pw+(pl.lanes[b].bpw||0))-(pl.lanes[a].pw+(pl.lanes[a].bpw||0)))[0]:ls[Math.floor(rnd(S)*ls.length)]};
  pl.dfocus=-1;o.focus=-1;pl.focus=-1;o.dfocus=-1;
  if(S.human&&i==0){o.dfocus=guess();S.need={kind:'atk'}}
  else if(S.human&&i==1){pl.focus=pick(pl,l=>pl.lanes[l].pw+(pl.lanes[l].bpw||0));S.need={kind:'def'}}
  else{pl.focus=pick(pl,l=>pl.lanes[l].pw+(pl.lanes[l].bpw||0));o.dfocus=rnd(S)<.5?pl.focus:pick(o,l=>o.lanes[l].vg)}}
 pl.builtT=false;Object.assign(pl,{faced:false,plays:0,sold:false,moved:false,attacked:false,flare:false,ff:false,ffC:[]});
 pl.lanes.forEach(c=>{if(c)c.atk=0});
 let n=1+(!S.nocatch&&o.hp-pl.hp>=3?1:0)+(pl.T==1&&pl.land=='Flare Peaks'?1:0);
 log(S,(i==0?'Your':'Their')+' turn '+pl.T+'. '+(i==0?'You draw ':'They draw ')+n+'.',i==0?'t':'o');
 draw(S,pl,n);pl.res=Math.min(9,pl.res+(S.rg||3)+(S.boss===i?1:0)+(pl.T==1&&pl.land=='Rimehorn Valley'?1:0));
 if(pl.perma&&pl.perma.name=='Village 1/3'){pl.res=Math.min(9,pl.res+1);log(S,'Village: +1 Resource.','g')}
 if(pl.perma&&pl.perma.name=='Sparkified'&&!pl.lanes.some(x=>x&&x.id==pl.perma.tgt)){const ms=pl.lanes.filter(Boolean).sort((a,b)=>pow(S,i,b)-pow(S,i,a));if(ms.length){const T=ms[0];pl.perma.tgt=T.id;pl.perma.wasSpark=T.tags.includes('spark')&&!T.sparked;if(!T.tags.includes('spark')){T.tags.push('spark');T.sparked=1}log(S,'Sparkified moves to '+short(T.name)+'.','y')}}
 pl.lanes.forEach(c=>{if(!c)return;
  if(c.name=='Katunk - Sentinel'&&pl.perma&&pl.perma.name=='Village 1/3'&&c.bpw<200){c.bpw+=50;log(S,'Blazing Will: Katunk gets +50 Power.','y')}
  if(c.name=='Permafrost - Sentinel'&&pl.perma&&pl.perma.name=='Village 1/3'){const t=bestEnemy(S,i,x=>!frosted(S,opp(i),x)&&!noIce(x));if(t){log(S,'Eternal Watch:','b');frost(S,opp(i),t)}}
  if(c.name=='Phoenix - Teen'){const r=die(S);const was=c.form,o0=[pow(S,i,c),remV(S,i,c),maxV(S,i,c)];c.form=r<=3?'spark':'sizzle';ev(S,{k:'roll',id:c.id,i,al:laneOf(S,i,c),n:r,ok:r>3?1:2,t:r<=3?'Spark Form!':'Sizzle Form! +100',o:o0});
   if(c.form=='spark'&&was!='spark'){const p=c.pw;c.pw=c.vg;c.vg=p;if(c.dmg>=maxV(S,i,c))c.dmg=maxV(S,i,c)-10}
   if(c.form!='spark'&&was=='spark'){const p=c.pw;c.pw=c.vg;c.vg=p}
   log(S,'Phoenix-Teen rolls a '+r+': '+(c.form=='spark'?'Spark Form (Power and Vigor swap).':'Sizzle Form (+100 Power).'),'y')}});
 checkDeaths(S);checkEnd(S)}
function endTurn(S){const i=S.act,pl=S.p[i],o=S.p[opp(i)];
 if(pl.ring&&pl.ring.name=='Sun Ring'){const ts=o.lanes.filter(x=>x&&x.dmg>0);if(ts.length){log(S,'Sun Ring burns every damaged enemy for 50.','y');ts.forEach(t=>hurt(S,opp(i),t,50,{}))}}
 pl.lanes.slice().forEach((c,L)=>{if(c&&c.name=='Static Golem'&&laneOf(S,i,c)>=0){const t=o.lanes[laneOf(S,i,c)];if(t){log(S,'Discharge zaps '+short(t.name)+' for 50.','y');hurt(S,opp(i),t,50,{})}}});
 pl.lanes.forEach(c=>{if(c&&c.name=='Trap-Trap'&&c.playedT!=pl.T){c.bpw-=100;log(S,'Burnout: Trap-Trap loses 100 Power.','y');if(c.pw+c.bpw<=0){destroy(S,i,c,{sac:true,quiet:true,noHp:true});log(S,'Trap-Trap burns out and is discarded.','g')}}});
 pl.done++;checkEnd(S);if(S.phase=='over')return;
 if(S.turnNo>=80){S.phase='over';S.winner=-1;log(S,'The match runs long and ends in a draw.','g');return}
 S.act=opp(i);startTurn(S)}
function checkEnd(S){const a=S.p[0].hp<=0,b=S.p[1].hp<=0;if(!a&&!b)return;S.phase='over';S.winner=a&&b?-1:a?1:0;
 log(S,S.winner==0?'Their Guardian falls. You win!':S.winner==1?'Your Guardian falls. You lose.':'Both Guardians fall. It\x27s a draw.','g')}
function bestEnemy(S,i,f){const o=opp(i);const ts=S.p[o].lanes.filter(x=>x&&(!f||f(x)));if(!ts.length)return null;return ts.sort((a,b)=>pow(S,o,b)-pow(S,o,a))[0]}
// ---------------- legal actions ----------------
G.legal=function(S){const i=S.act,pl=S.p[i],o=S.p[opp(i)],A=[];if(S.need)return [0,1,2].map(l=>({t:'focus',lane:l}));if(S.phase=='setup'){
  pl.hand.forEach(c=>{if(c.kind=='C'&&c.stars==1)pl.lanes.forEach((x,l)=>{if(!x&&isOpen(S,i,l))A.push({t:'setup',card:c.id,lane:l})})});if(!pl.mull&&!pl.lanes.some(Boolean))A.push({t:'mull'});A.push({t:'setupDone'});return A}
 if(S.phase!='main')return A;
 if(!pl.mull&&!S.need)A.push({t:'mull'});
 const mine=pl.lanes.filter(Boolean),theirs=o.lanes.filter(Boolean),targetable=theirs.filter(x=>x.name!='Forcy'),empt=[0,1,2].filter(l=>!pl.lanes[l]&&isOpen(S,i,l));if(S.mode=='build'&&pl.open<3&&pl.res>=laneCost(S,i)&&!pl.builtT)[0,1,2].forEach(l=>{if(!pl.lo[l])A.push({t:'build',lane:l})});
 if(pl.plays<2)pl.hand.forEach(c=>{if(cost(S,i,c)>pl.res)return;const P=x=>A.push(Object.assign({t:'play',card:c.id},x));const n=c.name;
  if(c.kind=='C'){
   if(n=='Trox-Teen')pl.lanes.forEach((x,l)=>{if(x&&x.name=='Trox-Baby')P({lane:l,label:'Evolve Trox-Baby'})});
   empt.forEach(l=>{if(n=='Rimefolk Scout'&&theirs.some(x=>!noIce(x))){theirs.filter(x=>!noIce(x)).forEach(t=>P({lane:l,tgt:t.id,label:'Frost '+short(t.name)}))}
    else if(n=='Bellowdrake - Smith'){P({lane:l,choice:'sentinel',label:'Boost Sentinels'});P({lane:l,choice:'spark',label:'Boost Sparks'});P({lane:l,choice:'drake',label:'Boost Drakes'})}
    else if(n=='Pale Mimic'&&mine.some(x=>x.tags.includes('pale'))){mine.filter(x=>x.tags.includes('pale')).forEach(t=>P({lane:l,tgt:t.id,label:'Copy '+short(t.name)}))}
    else P({lane:l})});return}
  if(c.kind=='R'){P({});return}
  if(c.kind=='P'){if(n=='Sparkified'){mine.forEach(t=>P({tgt:t.id,label:'Sparkify '+short(t.name)}))}else P({});return}
  if(c.kind=='T'){mine.forEach(t=>{if(n=='Inferni Talisman'&&!(t.role=='Attacker'&&t.stars>=3&&t.stars<=4&&t.basePw<=200&&!t.talisman))return;if(n=='Pearl Bracelet'&&t.bracelet)return;P({tgt:t.id})});return}
  switch(n){
   case 'Flaming Bullet':case 'Ice Shard':targetable.forEach(t=>P({tgt:t.id}));break;
   case 'Meteor':targetable.forEach(t=>P({tgt:t.id,label:'Hit '+short(t.name)+' for 100'}));if(o.ring)P({ring:1,label:'Destroy their '+o.ring.name});break;
   case 'Sparky Spark Spark':targetable.filter(t=>t.dmg>0).forEach(t=>P({tgt:t.id}));break;
   case 'Boiling Blood':if(mine.length&&targetable.length){const sets=[];for(let a=0;a<mine.length;a++){sets.push([mine[a]]);for(let b=a+1;b<mine.length;b++)sets.push([mine[a],mine[b]])}
    sets.forEach(st=>targetable.forEach(t=>P({tgt:t.id,sac:st.map(x=>x.id),label:'Sacrifice '+st.map(x=>short(x.name)).join(' + ')+' ('+st.reduce((q,x)=>q+pow(S,i,x),0)+')'})))}break;
   case 'The Sky Is Falling':P({});break;
   case 'Thaw':if(mine.length)mine.forEach(t=>P({tgt:t.id,mine:1}));else P({});break;
   case 'Shatter':targetable.filter(t=>frozen(S,opp(i),t)).forEach(t=>P({tgt:t.id}));break;
   case 'Riptide':targetable.forEach(t=>[0,1,2].forEach(l=>{if(!o.lanes[l]&&isOpen(S,opp(i),l))P({tgt:t.id,lane2:l,label:'Pull '+short(t.name)+' to lane '+(l+1)})}));break;
   case 'Cold Snap':case 'Blizzard':if(theirs.length)P({});break;
   case 'Wildfire':if(o.ring||o.perma)P({});break;
   case 'Firestorm':targetable.forEach(t=>P({tgt:t.id}));break;
   case 'Frostbite':targetable.filter(t=>!noIce(t)).forEach(t=>P({tgt:t.id,label:(frosted(S,opp(i),t)?'Freeze ':'Frost ')+short(t.name)}));break;
   case 'Hearthfire':if(mine.length)P({});break;
  }});
 if(!pl.sold){pl.hand.forEach(c=>A.push({t:'sell',card:c.id}));mine.forEach(c=>A.push({t:'sell',card:c.id,board:1}))}
 if(!pl.moved)mine.forEach(c=>empt.forEach(l=>A.push({t:'move',c:c.id,lane:l})));
if(S.mode=='build'&&!S.gl&&o.open>1)mine.forEach(c=>{if(canAttack(S,i,c)&&c.atk==0&&!targetOf(S,i,c)&&o.lo[laneOf(S,i,c)])A.push({t:'attack',c:c.id,raze:1})});
 mine.forEach(c=>{if(canAttack(S,i,c)&&c.atk==0&&!(S.mode=='ready'&&pl.faced&&!targetOf(S,i,c))){const L=laneOf(S,i,c);(c.name=='Pale Eel'?[0,1,2].filter(l=>l==L||o.lanes[l]):S.mode=='form'&&c.role=='Attacker'?[L-1,L,L+1]:[L]).forEach(a=>{if(a>=0&&a<3)A.push({t:'attack',c:c.id,aim:a})})}});
 if(pl.land=='Flare Peaks'&&!pl.flare&&pl.res<9&&pl.hp>1)A.push({t:'flare'});
 if(pl.land!='Flare Peaks'&&landReady(S,i))A.push({t:'land'});
 A.push({t:'end'});return A};
// ---------------- applying actions ----------------
function take(arr,id){const k=arr.findIndex(c=>c.id==id);return k<0?null:arr.splice(k,1)[0]}
G.apply=function(S,a){const i=S.act,pl=S.p[i],o=S.p[opp(i)],oi=opp(i),who=i==0?'You':'They';
 if(a.t=='setup'){const c=take(pl.hand,a.card);place(S,i,c,a.lane);log(S,(i==0?'You place ':'They place ')+short(c.name)+' for free.',i==0?'t':'o');return}
 if(a.t=='mull'){if(pl.mull||(S.phase!='setup'&&S.phase!='main'))return;pl.mull=1;const n=pl.hand.length;pl.deck.push(...pl.hand.splice(0));for(let q=pl.deck.length-1;q>0;q--){const j=Math.floor(rnd(S)*(q+1));[pl.deck[q],pl.deck[j]]=[pl.deck[j],pl.deck[q]]}draw(S,pl,n,true);log(S,(i==0?'You':'They')+' mulligan and draw a new hand of '+n+'.',i==0?'t':'o');return}
 if(a.t=='setupDone'){if(S.twoSetup&&i==0){S.act=1;return}S.phase='main';S.act=S.first;startTurn(S);return}
 if(S.phase!='main')return;
 if(a.t!='focus')pl.acted=1;
 if(a.t=='end'){log(S,(i==0?'You end':'They end')+' the turn.',i==0?'t':'o');endTurn(S);return}
 if(a.t=='land'){useLand(S,i);checkEnd(S);return}
 if(a.t=='flare'){pl.flare=true;ev(S,{k:'land',i});pl.hp-=1;pl.res=Math.min(9,pl.res+1);log(S,'Flare Peaks: '+(i==0?'you':'they')+' lose 1 Health for 1 Resource.','y');ev(S,{k:'face',i,amt:1});checkEnd(S);return}
 if(a.t=='sell'){pl.sold=true;let c;if(a.board){const L=pl.lanes.findIndex(x=>x&&x.id==a.card);c=pl.lanes[L];pl.lanes[L]=null;pl.disc.push(c);if(pl.perma&&pl.perma.tgt==c.id)pl.perma.tgt=null;
   if(c.role=='Attacker'&&c.stars>=3){pl.hp-=1;ev(S,{k:'face',i,amt:1})}}else{c=take(pl.hand,a.card);pl.disc.push(c)}
  pl.res=Math.min(9,pl.res+1);log(S,who+' sell '+short(c.name)+' for 1 Resource'+(a.board&&c.role=='Attacker'&&c.stars>=3?' (−1 Health)':'')+'.','g');ev(S,{k:'sell'});checkDeaths(S);checkEnd(S);return}
 if(a.t=='move'){pl.moved=true;const L=pl.lanes.findIndex(x=>x&&x.id==a.c);const c=pl.lanes[L];pl.lanes[L]=null;pl.lanes[a.lane]=c;log(S,who+' move '+short(c.name)+' to lane '+(a.lane+1)+'.',i==0?'t':'o');ev(S,{k:'move',id:c.id});checkDeaths(S);return}
 if(a.t=='build'){const cs=laneCost(S,i);pl.res-=cs;const nl=(a.lane!=null&&!pl.lo[a.lane])?a.lane:nextLane(S,i);pl.lo[nl]=true;pl.lh[nl]=S.lhp;pl.open++;pl.builtT=true;pl.built++;ev(S,{k:'build',i,lane:nl});log(S,who+' build lane '+(nl+1)+' for '+cs+(cs==1?' Resource':' Resources')+'.',i==0?'t':'o');ev(S,{k:'place'});return}
 if(a.t=='focus'){const P=S.p[0],B=S.p[1];if(S.need.kind=='atk')P.focus=a.lane;else P.dfocus=a.lane;S.need=null;
  const af=S.act==0?P.focus:B.focus,df=S.act==0?B.dfocus:P.dfocus;
  log(S,(S.act==0?'You strike at lane '+(af+1)+'. They guard lane '+(df+1):'They strike at lane '+(af+1)+'. You guard lane '+(df+1))+'.'+(af===df?' Same lane! The guard is ready for it.':''),af===df?'b':'y');return}
 if(a.t=='attack'&&a.raze){const c=pl.lanes.find(x=>x&&x.id==a.c),L=laneOf(S,i,c),o=S.p[opp(i)];pl.attacked=true;c.atk++;const dm=S.chartL?chart(pow(S,i,c,null,true)):S.hits?(pow(S,i,c,null,true)>=(S.big||9999)?2:1):pow(S,i,c,null,true);o.lh[L]-=dm;log(S,short(c.name)+' hits '+(i==0?'their':'your')+' empty lane '+(L+1)+' for '+dm+(S.chartL?' damage ('+(S.lhp-Math.max(0,o.lh[L]))+'/'+S.lhp+').':' ('+Math.max(0,o.lh[L])+' left).'),'y');if(o.lh[L]<=0){o.lo[L]=false;o.open--;o.lh[L]=S.lhp;log(S,(i==0?'Their':'Your')+' lane '+(L+1)+' is destroyed!','r');if(S.lk2){o.hp-=S.lk2;S.ld=(S.ld||0)+1;log(S,(i==0?'Their':'Your')+' Guardian loses '+S.lk2+' Health.','r');ev(S,{k:'face',i:oi,amt:S.lk2,hit:1})}}ev(S,{k:'atk',id:c.id,i,al:L,ti:opp(i),tl:-1,el:elemOf(c),st:c.stars,nm:c.name});checkEnd(S);return}
 if(a.t=='attack'){const c=pl.lanes.find(x=>x&&x.id==a.c);pl.attacked=true;c._aim=a.aim;doAttack(S,i,c,false);if(c)c._aim=null;checkEnd(S);return}
 if(a.t!='play')return;
 const c=take(pl.hand,a.card),cs=cost(S,i,c);pl.res-=cs;pl.plays++;const n=c.name;
 log(S,who+' play '+short(n)+(cs?' ('+cs+'★)':'')+'.',i==0?'t':'o');ev(S,{k:'play',kind:c.kind,i,name:n,id:c.id});
 if(c.tags.includes('phoenix')&&n!='Phoenix-Baby'&&pl.kindle){pl.kindle=false}
 const T=a.tgt!=null?byId(S,a.tgt)[1]:null;
 if(c.kind=='C'){
  let lane=a.lane;
  if(n=='Trox-Teen'&&pl.lanes[lane]&&pl.lanes[lane].name=='Trox-Baby'){const b=pl.lanes[lane];pl.lanes[lane]=null;pl.disc.push(b);place(S,i,c,lane);c.bvg+=50;log(S,'Trox-Baby grows into Trox-Teen (+50 Vigor).','y')}
  else if(n=='Sproxymoron'&&pl.lanes[lane]&&pl.lanes[lane].name=='Sprox'){const b=pl.lanes[lane];pl.lanes[lane]=null;pl.disc.push(b);place(S,i,c,lane);log(S,'Full Charge! Sproxymoron replaces Sprox.','y')}else place(S,i,c,lane);if(/Sprox/.test(n))pl.sproxN=(pl.sproxN||0)+1;if(c.kind=='C'&&c.tags.includes('spark'))pl.lanes.forEach(x=>{if(x&&x.id!=c.id&&x.name=='Sproximus'&&(x.oc||0)<2){x.oc=(x.oc||0)+1;log(S,'Overcharge! Sproximus gets +50/+50.','y')}});if(n=='Sproxymoron'){log(S,'Full Charge zaps every enemy creature for 50.','y');o.lanes.slice().forEach(t=>{if(t)hurt(S,oi,t,50,{})})}if(n=='Sprox'&&pl.lanes.filter(x=>x&&x.id!=c.id&&x.tags.includes('spark')).length>=2){const L2=[0,1,2].find(l=>!pl.lanes[l]&&isOpen(S,i,l)),f=pl.hand.find(x=>x.name=='Sproximus');if(L2!=null&&f){take(pl.hand,f.id);place(S,i,f,L2);pl.sproxN++;log(S,'Spark Charge! Sproximus is played for free.','y');ev(S,{k:'play',kind:'C',i,name:f.name,id:f.id})}}
  if(n=='Phoenix-Baby'){pl.kindle=true;log(S,'Kindle: the next Phoenix costs 2 less.','y')}
  if(n=='Icyscrub'){draw(S,pl,1);log(S,'Burrow: draw a card.','b')}
  if(n=='Storm Colossus'){log(S,'Thunderstorm hits every creature for 50, except Sparks.','y');o.lanes.slice().forEach(t=>{if(t&&!t.tags.includes('spark'))hurt(S,oi,t,50,{})});pl.lanes.slice().forEach(t=>{if(t&&t.id!=c.id&&!t.tags.includes('spark'))hurt(S,i,t,50,{})})}
  if(n=='Ashling'&&pl.lanes.some(x=>x&&x.id!=c.id&&x.tags.includes('spark'))){c.bpw+=50;log(S,'Kindled: Ashling gets +50 Power.','y')}
  if(n=='Rimefolk Lamplighter'&&pl.lanes.some(x=>x&&x.id!=c.id&&x.tags.includes('snow'))){draw(S,pl,1);log(S,'Light the Way: draw a card.','b')}
  if(n=='Pale Shrimp'){pl.shrimpT=pl.T;log(S,'Flicker: other Pale creatures get +50 Power this turn.','b')}
  if(n=='Rimefolk Scout'&&T){log(S,'Spotter:','b');frost(S,oi,T)}
  if(n=='Bellowdrake - Smith'){c.choice=a.choice||'spark';log(S,'Spark Brighter: '+(c.choice=='spark'?'Sparks':c.choice=='drake'?'Drakes':'Sentinels')+' get +50/+50.','y')}
  if(n=='Pale Mimic'&&T){c.copy=T.copy||T.name;log(S,'Copycat: Mimic copies '+short(T.name)+'.','b')}
  if(n=='Frost Narwhal'){const ts=o.lanes.filter(x=>x&&frosted(S,oi,x));if(ts.length){log(S,'Ice Breaker hits every Frosted enemy for 50.','b');ts.forEach(t=>hurt(S,oi,t,50,{}))}}
  if(n=='Megathero - Teen'){const k=o.lanes.filter(x=>x&&iced(S,x)).length;c.pw=Math.min(450,50+200*k);c.basePw=c.pw;if(k==3)c.bvg+=100;log(S,'Megathero rises with '+c.pw+' Power.','b')}
  if(pl.land=='Frostfang Spire'&&manual(S,i))(pl.ffC=pl.ffC||[]).push(c.id);
  else if(pl.land=='Frostfang Spire'&&!pl.ff){const L=laneOf(S,i,c),t=o.lanes[L];if(t&&!frosted(S,oi,t)&&!noIce(t)){pl.ff=true;ev(S,{k:'land',i});log(S,'Frostfang Spire:','b');frost(S,oi,t)}}
  checkDeaths(S);checkEnd(S);return}
 if(c.kind=='R'){if(pl.ring){pl.disc.push(pl.ring);log(S,'The old '+pl.ring.name+' is replaced.','g')}pl.ring=c;return}
 if(c.kind=='P'){if(pl.perma)pl.disc.push(pl.perma);pl.perma=c;if(n=='Sparkified'&&T){c.tgt=T.id;c.wasSpark=T.tags.includes('spark')&&!T.sparked;if(!T.tags.includes('spark')){T.tags.push('spark');T.sparked=1}log(S,short(T.name)+' is Sparkified.','y')}return}
 if(c.kind=='T'){if(T){if(n=='Inferni Talisman')T.talisman=true;else T.bracelet=true;log(S,short(T.name)+' gets the '+n+'.','y')}pl.disc.push(c);return}
 pl.disc.push(c);
 switch(n){
  case 'Flaming Bullet':if(hurt(S,oi,T,50,{})){o.hp-=1;log(S,'Flaming Bullet: their Guardian loses 1 Health.','r');ev(S,{k:'face',i:oi,amt:1})}break;
  case 'Ice Shard':if(!hurt(S,oi,T,50,{}))frost(S,oi,T);break;
  case 'Meteor':if(a.ring){o.disc.push(o.ring);log(S,'Meteor smashes '+o.ring.name+'.','r');o.ring=null}else hurt(S,oi,T,100,{});break;
  case 'Sparky Spark Spark':if(hurt(S,oi,T,100,{})){const r=o.lanes.filter(x=>x&&x.dmg>0&&x.name!='Forcy').sort((a,b)=>remV(S,oi,a)-remV(S,oi,b))[0];if(r){log(S,'The spark jumps to '+short(r.name)+'.','y');hurt(S,oi,r,50,{})}}break;
  case 'Boiling Blood':{const sc=a.sac.map(id=>byId(S,id)[1]).filter(Boolean);const d=sc.reduce((q,x)=>q+pow(S,i,x),0);sc.forEach(x=>destroy(S,i,x,{sac:true}));if(T&&laneOf(S,oi,T)>=0){log(S,'Boiling Blood deals '+d+' to '+short(T.name)+'.','r');hurt(S,oi,T,d,{})}break}
  case 'The Sky Is Falling':log(S,'The sky is falling! Every 4★ or smaller creature is destroyed.','r');[0,1].forEach(s=>S.p[s].lanes.forEach(x=>{if(x&&x.stars<=4)destroy(S,s,x,{noHp:true,noTrig:true,quiet:true})}));break;
  case 'Thaw':if(T){T.frostEnd=-1;T.freezeEnd=-1;log(S,short(T.name)+' thaws out.','b')}draw(S,pl,1);break;
  case 'Shatter':hurt(S,oi,T,150,{});break;
  case 'Riptide':{const L=laneOf(S,oi,T);o.lanes[L]=null;o.lanes[a.lane2]=T;log(S,'Riptide drags '+short(T.name)+' to lane '+(a.lane2+1)+'.','b');ev(S,{k:'move',id:T.id});if(pl.lanes[a.lane2])freeze(S,oi,T);break}
  case 'Cold Snap':o.lanes.forEach(x=>{if(x)frost(S,oi,x)});break;
  case 'Wildfire':{if(o.ring){o.disc.push(o.ring);log(S,'Wildfire burns '+o.ring.name+'.','r');o.ring=null}if(o.perma){const q=o.perma,sm=q.name.match(/ (\d)\/(\d)$/);if(sm&&+sm[1]>1&&defs()[q.name.replace(/ \d\/\d$/,' '+(sm[1]-1)+'/'+sm[2])]){q.name=q.name.replace(/ \d\/\d$/,' '+(sm[1]-1)+'/'+sm[2]);log(S,'Wildfire burns '+short(q.name)+' down a stage.','r')}else{if(q.name=='Sparkified'){const t=o.lanes.find(x=>x&&x.id==q.tgt);if(t&&t.sparked){t.tags=t.tags.filter(z=>z!='spark');t.sparked=0}}o.disc.push(q);log(S,'Wildfire burns '+q.name+'.','r');o.perma=null}}break}
  case 'Blizzard':o.lanes.slice().forEach(x=>{if(x&&!hurt(S,oi,x,50,{}))frost(S,oi,x)});break;
  case 'Firestorm':{const L=laneOf(S,oi,T),nb=[L-1,L+1].map(j=>j>=0&&j<3?o.lanes[j]:null).filter(Boolean);hurt(S,oi,T,100,{});if(nb.length)log(S,'Firestorm spreads 50 to the creatures next to it.','y');nb.forEach(x=>hurt(S,oi,x,50,{}));break}
  case 'Frostbite':if(T){if(frosted(S,oi,T))freeze(S,oi,T);else frost(S,oi,T)}break;
  case 'Hearthfire':pl.lanes.forEach(x=>{if(x){x.frostEnd=-1;x.freezeEnd=-1;x.hfT=pl.T}});log(S,'Hearthfire: your creatures thaw out and get +50 Power this turn.','y');break;
 }
 checkDeaths(S);checkEnd(S)};
function doAttack(S,i,c,extra){const pl=S.p[i],oi=opp(i),o=S.p[oi];if(!c||laneOf(S,i,c)<0)return;c.atk++;
 const t=targetOf(S,i,c);
 if(c.bracelet){const ac=o.lanes[laneOf(S,i,c)];if(ac){log(S,'Pearl Bracelet:','b');frost(S,oi,ac)}}
 if(!t&&S.gl&&S.mode=='build'&&laneTgt(S,i,c)>=0){const L=laneTgt(S,i,c),dm=pow(S,i,c,null,true);o.lh[L]-=dm;log(S,short(c.name)+' hits '+(i==0?'their':'your')+' lane '+(L+1)+' for '+dm+' ('+Math.max(0,o.lh[L])+' left).','y');ev(S,{k:'atk',id:c.id,i,al:laneOf(S,i,c),ti:oi,tl:-1,el:elemOf(c),st:c.stars,nm:c.name});
  if(o.lh[L]<=0){o.lo[L]=false;o.open--;o.lh[L]=S.lhp;o.hp-=S.lk;S.ld=(S.ld||0)+1;log(S,(i==0?'Their':'Your')+' lane '+(L+1)+' is destroyed! '+(i==0?'Their':'Your')+' Guardian loses '+S.lk+' Health.','r');ev(S,{k:'face',i:oi,amt:S.lk,hit:1})}checkEnd(S);return}
 if(!t){pl.faced=true;const p=pow(S,i,c,null,true),h=chart(p);if(c.name=='Rhoneus')c.rho=1;o.hp-=h;log(S,short(c.name)+' hits '+(i==0?'their':'your')+' Guardian with '+p+' Power: −'+h+' Health.','r');ev(S,{k:'atk',id:c.id,i,al:laneOf(S,i,c),ti:oi,tl:-1,el:elemOf(c),st:c.stars,nm:c.name});ev(S,{k:'face',i:oi,amt:h,by:c.id,hit:1});checkEnd(S);return}
 if(!has(t,'Kronch Chomp')){const k=o.lanes.find(x=>x&&x.name=='Kronch Chomp'&&x.id!=t.id);if(k){log(S,'Chomp! Kronch bites '+short(c.name)+' for 50 first.','b');if(hurt(S,i,c,50,{}))return}}
 const p=pow(S,i,c,t,true);if(c.name=='Rhoneus')c.rho=1;
 log(S,short(c.name)+' attacks '+short(t.name)+' for '+p+'.',i==0?'t':'o');ev(S,{k:'atk',id:c.id,tgt:t.id,i,al:laneOf(S,i,c),ti:oi,tl:laneOf(S,oi,t),el:elemOf(c),st:c.stars,nm:c.name});
 const tn=t.name,tCopy=t.copy,anyOtherPale=o.lanes.some(x=>x&&x.id!=t.id&&x.tags.includes('pale'));
 const sb=S.mode=='ready'&&!t.atk&&!frozen(S,oi,t)?Math.floor(pow(S,oi,t,null,false)*(t.role=='Defender'?1:.5)):0;
 const rv0=remV(S,oi,t),tL=laneOf(S,oi,t);
 const killed=hurt(S,oi,t,p,{attack:1,by:c.id});if(pl.land=='Rimehorn Valley'&&/Rime/.test(c.name)&&laneOf(S,oi,t)>=0&&!noIce(t)&&!frosted(S,oi,t)){ev(S,{k:'land',i});log(S,'Rimehorn Valley:','b');frost(S,oi,t)}
 if(S.ovf&&S.gl&&S.mode=='build'&&killed&&p>rv0&&tL>=0&&o.lo[tL]&&!o.lanes[tL]){const ov=p-rv0;o.lh[tL]-=ov;log(S,'Overflow: '+ov+' spills onto lane '+(tL+1)+' ('+Math.max(0,o.lh[tL])+' left).','y');if(o.lh[tL]<=0){o.lo[tL]=false;o.open--;o.lh[tL]=S.lhp;o.hp-=S.lk;S.ld=(S.ld||0)+1;log(S,'Lane '+(tL+1)+' is destroyed! Guardian loses '+S.lk+' Health.','r');ev(S,{k:'face',i:oi,amt:S.lk,hit:1});checkEnd(S)}}
 if(sb>0&&laneOf(S,i,c)>=0){log(S,short(tn)+' strikes back for '+sb+'.','y');ev(S,{k:'atk',id:t.id,tgt:c.id,i:oi,al:laneOf(S,oi,t)<0?laneOf(S,i,c):laneOf(S,oi,t),ti:i,tl:laneOf(S,i,c),el:elemOf(t),st:t.stars});hurt(S,i,c,sb,{})}
 if(laneOf(S,i,c)>=0){
  if(tn=='Trox Beetle'){log(S,'Molten Shell burns '+short(c.name)+' for '+Math.floor(p/2)+'.','y');hurt(S,i,c,Math.floor(p/2),{})}
  if(tn=='Pale Kraken'||tCopy=='Pale Kraken'){log(S,'Scars!','b');hurt(S,i,c,50,{})}
  if(laneOf(S,i,c)>=0&&(tn=='Pale Jellyfish'||tCopy=='Pale Jellyfish')){log(S,'Sting!','b');frost(S,i,c);if(anyOtherPale)hurt(S,i,c,50,{})}
  if(laneOf(S,i,c)>=0&&tn=='Mermada')frost(S,i,c)}
 if(c.name=='Abyss Leviathan'&&!killed&&laneOf(S,oi,t)>=0){log(S,'Tidal Crush:','b');freeze(S,oi,t)}
 if(killed&&c.name=='XXNoScorch'){o.hp-=1;log(S,'Scorch: '+(i==0?'their':'your')+' Guardian loses 1 Health.','r');ev(S,{k:'face',i:oi,amt:1});checkEnd(S)}
 if(false&&o.rhT!==S.turnNo&&laneOf(S,i,c)>=0&&!noIce(c)){o.rhT=S.turnNo;o.rhA=false;ev(S,{k:'land',i:oi});log(S,'Rimehorn Valley:','b');frost(S,i,c)}
 if(killed&&laneOf(S,i,c)>=0){
  if(c.name=='Rotan'&&pl.rotan!=pl.T){pl.rotan=pl.T;pl.res=Math.min(9,pl.res+1);log(S,'Soul Steal: +1 Resource.','y')}
  if(!extra&&c.atk<2){let again=false;
   if(c.talisman){again=true;ev(S,{k:'tal',id:c.id,i,al:laneOf(S,i,c)});log(S,'Inferni Talisman: '+short(c.name)+' attacks again!','y')}
   else if(c.name=='Fruladin'){const r=die(S);ev(S,{k:'roll',id:c.id,i,al:laneOf(S,i,c),n:r,ok:r>=5?1:0,t:r>=5?'Attack again!':'No luck'});if(r>=5){again=true;log(S,'Burning Passion: rolled a '+r+', Fruladin attacks again!','y')}else log(S,'Burning Passion: rolled a '+r+'.','g')}
   if(again&&!frozen(S,i,c))doAttack(S,i,c,true)}}
 checkDeaths(S)}
// ---------------- computer opponent ----------------
function clone(S){const s=JSON.parse(JSON.stringify(Object.assign({},S,{log:[],ev:[]})));return s}
function cval(S,i,c){return c.stars*5+pow(S,i,c)/16+Math.max(0,remV(S,i,c))/28+(c.talisman?6:0)+(c.bracelet?3:0)}
function evalS(S,me,hard){const o=opp(me),P=S.p[me],O=S.p[o];
 if(S.phase=='over')return S.winner==me?1e6:S.winner==-1?0:-1e6;
 let v=(P.hp-O.hp)*13+P.hp*(P.hp<=5?4:0)-O.hp*(O.hp<=5?3:0);
 P.lanes.forEach(c=>{if(c)v+=cval(S,me,c)});O.lanes.forEach(c=>{if(c)v-=cval(S,o,c)});
 v+=P.res*1.4+P.hand.length*2.2-O.hand.length*.8;
 if(S.gl&&S.mode=='build'){[0,1,2].forEach(l=>{if(O.lo[l])v+=(S.lhp-O.lh[l])/S.lhp*S.lk*11;if(P.lo[l])v-=(S.lhp-P.lh[l])/S.lhp*S.lk*11});v+=(P.open-O.open)*4}
 if(P.ring)v+=9;if(P.perma)v+=9;if(O.ring)v-=7;if(O.perma)v-=7;if(P.kindle)v+=2;
 if(hard){const merO=O.lanes.some(x=>x&&x.name=='Mermada'),merP=P.lanes.some(x=>x&&x.name=='Mermada');
  // what each side threatens to do to the other Guardian next turn
  let mine=0,theirs=0;
  P.lanes.forEach((c,l)=>{if(c&&!merO&&!O.lanes[l]&&!(c.name=='Sleeping Spark'&&!c.woke))mine=Math.max(mine,chart(pow(S,me,c,null,true)))});
  O.lanes.forEach((c,l)=>{if(c&&!merP&&!P.lanes[l]&&!(c.name=='Sleeping Spark'&&!c.woke)&&!(S.p[o].done+1<(c.freezeEnd||-1)))theirs=Math.max(theirs,chart(pow(S,o,c,null,true)))});
  v+=mine*5-theirs*(S.act==me?9:4);
  if(theirs>=P.hp)v-=400;
  // creatures of ours the enemy can kill next turn
  O.lanes.forEach((c,l)=>{if(!c)return;const t=merP?P.lanes.find(x=>x&&x.name=='Mermada'):P.lanes[l];if(t&&pow(S,o,c,t,true)>=remV(S,me,t))v-=cval(S,me,t)*.45})}
 return v}

function rollTurn(s,who,lim,pol){let n=0;while(s.winner==null&&s.phase!='over'&&s.act==who&&n++<lim){const d=s.diff;s.diff=pol||'hard';const a=G.aiNext(s);s.diff=d;G.apply(s,a)}}
G.aiNext=function(S){const i=S.act,A=G.legal(S).filter(a=>a.t!='mull'),hard=S.diff=='hard'||S.diff=='expert'||S.diff=='expert1'||S.diff=='extreme',expert=S.diff=='expert'||S.diff=='expert1'||S.diff=='extreme',XT=S.diff=='extreme',x2=0;
 if(S.mode=='build'){const rz=A.filter(a=>a.raze);if(rz.length){const pl=S.p[i],o=S.p[opp(i)];if((S.razeMode!='rare'&&o.open>=pl.open)||rnd(S)<(S.razeP||.4))return rz[0]}}
 if(S.mode=='build'&&A.some(a=>a.t=='build')){const pl=S.p[i],o=S.p[opp(i)],full=[0,1,2].every(l=>!isOpen(S,i,l)||pl.lanes[l]),hasC=pl.hand.some(c=>c.kind=='C'&&cost(S,i,c)<=pl.res-laneCost(S,i));if(o.open>pl.open||(full&&(hasC||pl.res>=5))||(pl.T>=3&&rnd(S)<.35))return{t:'build'}}
 if(S.phase!='main')return{t:'end'};
 {const pl=S.p[i];if(S.diff!='easy'&&!pl.mull&&!S.need&&pl._mq!==S.turnNo){pl._mq=S.turnNo;const n=pl.hand.length,plays=A.filter(a=>a.t=='play').length;if(n>=3&&plays==0&&pl.deck.length>=n&&G.legal(S).some(a=>a.t=='mull'))return{t:'mull'}}}
 if(S.diff=='easy'){
  const pl=S.p[i],plays=A.filter(a=>a.t=='play'),atk=A.filter(a=>a.t=='attack');
  if(plays.length&&rnd(S)<.75){const pref=plays.filter(a=>{const c=pl.hand.find(x=>x.id==a.card);return c&&c.kind=='C'});const pool=pref.length&&rnd(S)<.7?pref:plays;return pool[Math.floor(rnd(S)*pool.length)]}
  if(atk.length&&rnd(S)<.85){const face=atk.filter(a=>!targetOf(S,i,S.p[i].lanes.find(x=>x&&x.id==a.c)));return (face.length&&rnd(S)<.6?face:atk)[Math.floor(rnd(S)*(face.length&&rnd(S)<.6?face.length:atk.length))]||atk[0]}
  return{t:'end'}}
 const base=evalS(S,i,hard);let best=null,bv=-1e9;const sc=[];
 A.forEach(a=>{if(a.t=='end')return;let tot=0;const runs=(a.t=='attack'&&hard)?3:1;
  for(let r=0;r<runs;r++){const s=clone(S);s.seed=(s.seed+r*7919)>>>0;G.apply(s,a);tot+=evalS(s,i,hard)}
  let v=tot/runs-base;
  if(a.t=='sell')v-=hard?2.5:5;
  if(a.t=='move')v-=.5;
  if(S.diff=='normal')v+=(rnd(S)-.5)*6;
  sc.push([v,a]);if(v>bv){bv=v;best=a}});
 if(expert&&sc.length){sc.sort((x,y)=>y[0]-x[0]);const C=sc.slice(0,XT?7:5).map(x=>x[1]).concat([{t:'end'}]);let eb=null,ev2=-1e9;
  C.forEach(a=>{let tot=0;const RN=XT?3:2;for(let r=0;r<RN;r++){const s=clone(S);s.seed=(s.seed+r*104729+7)>>>0;G.apply(s,a);if(a.t!='end')rollTurn(s,i,14);if(S.xo)rollTurn(s,opp(i),14);tot+=evalS(s,i,true)}const v=tot/RN;if(v>ev2){ev2=v;eb=a}});
  return eb||{t:'end'}}
 return(best&&bv>(hard?.4:1.2))?best:{t:'end'}};
// hint for the player whose turn it is: what a Hard opponent would do in their shoes (never changes S)
G.hint=function(S){if(S.need)return null;const pl=S.p[S.act];
 if(S.phase=='setup'){const c=pl.hand.filter(c=>c.kind=='C'&&c.stars==1).sort((a,b)=>(b.pw+b.vg)-(a.pw+a.vg))[0];const l=pl.lanes.findIndex((x,j)=>!x&&isOpen(S,S.act,j));return c&&l>=0?{t:'setup',card:c.id,lane:l}:{t:'setupDone'}}
 if(S.phase!='main')return null;if(pl.land!='Flare Peaks'&&landReady(S,S.act))return{t:'land'};const s=clone(S);s.diff='hard';return G.aiNext(s)};
G.DECKS=DECKS;G.defs=defs;
window.GOEGame=G;
})();
// =====================================================================
// Board UI
(function(){
'use strict';
const G=window.GOEGame,$=id=>document.getElementById(id);
const sfx=(n,v,p)=>{try{return window.SFX&&window.SFX(n,v,p)}catch(e){}};
let lastSt=3;const hitSnd=(n,v)=>{const st=lastSt||3,tier=st<=2?0:st<=4?1:2;sfx(n,v*[.75,1,1.25][tier],[1.18,1,.84][tier]);if(st>=5)setTimeout(()=>sfx('crunch2',.35*(st>=6?1.4:1),.8),30);if(st>=6)sfx('placeA',.3,.9)};
let S=null,sel=null,mode=null,busy=false,seen={log:0},opts={you:'Ignar',diff:'normal'};
let rec=null,rp=null,hintC={k:'',a:null},hintOpen=false,pig={turn:-1,since:99,n:0,timer:null};
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let hintsOn=store.get('goe-hints',true);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ORB={Ignar:'fire',Kronesis:'water',Share:'share'};
const orb=(k,big)=>`<img class="gorb" src="res/${k}${big?'_l':''}.png" alt="">`;
const orbK=i=>S&&S.p[i]?(ORB[(G.defs()[S.p[i].land]||{}).cont]||'share'):'share';
const orbT=(s,k)=>esc(s).replace(/★/g,`<img class="gorb t" src="res/${k||'share'}.png" alt=" Resources">`);
const ICON={Creature:r=>r=='Defender'?'ox/ic_shield.png':'ox/ic_sword.png',Action:c=>c=='Kronesis'?'ox/ic_ice.png':'ox/ic_flame.png',Ring:()=>'ox/ic_gem.png',Perma:()=>'ox/ic_chest.png',Attachment:()=>'ox/ic_lock.png',Landscape:()=>'ox/ic_coins.png'};
const css=`
#gm{position:fixed;inset:0;z-index:36;background:#000b;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .25s steps(3)}
#gm.on{opacity:1;pointer-events:auto}
#gm.on .gwin{transform:none}
#gm .gwin{width:100vw;height:100dvh;max-width:none;max-height:none;border-radius:0}
.gbody{flex:1;min-height:0;display:flex;background:#2b241c;border:2px solid var(--edge);box-shadow:inset 0 0 0 1px #4f4535;overflow:hidden}
.gsetup{flex:1;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:16px;align-items:center;text-align:center}
.gsetup h3{margin:0;font:700 18px Cinzel,serif}
.gpick{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.gopt{width:170px;padding:10px 8px;background:#3a3024;border:2px solid var(--edge);box-shadow:inset 1px 1px 0 #5a4e3c;color:var(--or);text-shadow:1px 1px 0 #000;font:700 16px Cinzel,serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px}
.gopt img{height:86px;image-rendering:pixelated}
.gopt small{font:400 13px "Alegreya Sans",sans-serif;color:#d8c8a8}
.gopt{background:linear-gradient(#00000038,#00000070),url(wood3.png) 0 0/192px 96px #4a3622!important;box-shadow:inset 1px 1px 0 #9a7a52,inset -1px -1px 0 #1e140a,0px 4px 0 #0008!important}
.gopt.on{background:linear-gradient(#ffcf6a22,#00000040),url(wood3.png) 0 0/192px 96px #6a4a28!important;outline:2px solid var(--yel)}
.gopt.gnewdk{background:linear-gradient(#00000060,#00000090),url(wood3.png) 0 0/192px 96px #3a2a1a!important}.gopt:disabled{opacity:.5;cursor:default}
.gnewdk{border-style:dashed}
.gorg{display:flex;align-items:center;gap:6px;margin:0 10px;font:700 13px 'RuneScape UF',Cinzel,serif;color:#ffd24a;text-shadow:1px 1px 0 #000;white-space:nowrap}.gorgb{width:300px;height:30px;image-rendering:pixelated;border:2px solid #000;box-shadow:0 0 0 1px #5a4a32;background:#1a120a}.gorgn{color:#9fe070}@media(max-width:640px){.gorgl{display:none}.gorgb{width:150px;height:15px}}
.gask{position:absolute;inset:0;z-index:40;background:#000a;display:grid;place-items:center}.gask .panel{padding:16px 22px;max-width:360px;text-align:center;color:#f0e0c0;font:16px "Alegreya Sans",sans-serif}.gask p{margin:0 0 12px}.gask .panel>div{display:flex;gap:8px;justify-content:center}
.gsel{background:#1c1610;border:2px solid var(--edge);color:#f0e0c0;font:14px "Alegreya Sans",sans-serif;padding:4px 6px}
.gdb{flex:1;display:flex;min-height:0}
.gdbl{flex:1;overflow:auto;padding:8px;min-width:0}
.gdbf{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;position:sticky;top:-8px;background:#2b241c;padding:4px 0;z-index:2}.gdbf .gsel{flex:1;min-width:140px}.gdbf .gbtn.on,.gdland .gbtn.on{outline:2px solid var(--yel)}
.gdbg{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.gdc{display:flex;flex-direction:column;gap:3px}.gdc .gc{aspect-ratio:440/635;height:auto}.gdc.in .gc{outline:2px solid var(--yel)}
.gdcb{display:flex;align-items:center;justify-content:space-between;gap:2px}.gdcb .gbtn{min-height:24px;padding:0 8px}.gdcb b{font:700 13px "Alegreya Sans",sans-serif;color:#e8d8b8}
.gdbr{width:290px;flex:none;border-left:2px solid var(--edge);padding:8px;display:flex;flex-direction:column;gap:8px;overflow:auto;color:#e8d8b8;font:14px "Alegreya Sans",sans-serif}
.gdlab{display:flex;flex-direction:column;gap:3px;font-weight:700;color:var(--or)}
.gdland{display:flex;flex-direction:column;gap:4px}.gdland .gbtn{justify-content:flex-start;display:flex;align-items:center;gap:4px}
.gdcnt{font:700 18px Cinzel,serif;color:#ff8a6a}.gdcnt.ok{color:#7dff7d}.gdcnt small{display:block;font:12px "Alegreya Sans",sans-serif;color:#b9a888}
.gdlist{flex:1;min-height:80px;overflow:auto;background:#0004;border:1px solid #000;padding:4px}
.gdrow{display:flex;align-items:center;gap:6px;padding:2px 0;border-bottom:1px solid #0006}.gdrow span{width:22px;color:var(--yel);font-weight:700}.gdrow b{flex:1;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gdrow i{font-style:normal;display:flex;align-items:center}.gdrow .gbtn{min-height:22px;padding:0 7px}
.gdbt{display:flex;flex-wrap:wrap;gap:5px}
@media(max-width:760px){.gdb{flex-direction:column}.gdbr{width:auto;border-left:0;border-top:2px solid var(--edge);max-height:48%}.gdbg{grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}}
.gopt:hover{filter:brightness(1.15)}
.gnote{font-size:13px;color:#b9a888;max-width:560px}
.gmain{flex:1;min-width:0;display:flex;flex-direction:column;padding:6px;gap:4px;overflow:auto;position:relative}
.gside{width:270px;flex:none;display:flex;flex-direction:column;border-left:2px solid var(--edge);background:#231d16}
.ghead{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:4px 6px;background:#3a3024;border:1px solid var(--edge);box-shadow:inset 1px 1px 0 #5a4e3c}
.gg{display:flex;align-items:center;gap:6px;font:700 15px Cinzel,serif;color:var(--or);text-shadow:1px 1px 0 #000;margin-right:auto;min-width:150px}
.gg img{width:24px;height:24px;image-rendering:pixelated}
.ghp{width:110px;height:14px;background:#300;border:1px solid #000;position:relative}
@media(min-width:1180px){#gm .ghead{position:relative}#gm .ghead .gface{position:absolute;left:50%;top:50%;transform:translate(calc(-100% + 172px),-50%);margin:0!important;min-width:0!important;gap:8px;white-space:nowrap}#gm .ghead .ghp{width:340px;height:20px;border:2px solid #000;box-shadow:0 0 0 2px #6a5a42}#gm .ghead .ghp b{font-size:13px;line-height:16px}#gm .ghead .gst+.gslot{margin-left:auto}}
.ghp em{display:none}
.ghp.hpfull i::before{-webkit-mask:none!important;mask:none!important}
.ghp.el-Ignar,.ghp.el-Kronesis{background:#120806!important;overflow:visible}
.ghp.el-Ignar{box-shadow:0 0 0 2px #e0440c,0 0 0 4px #2a0800!important}
.ghp.el-Kronesis{box-shadow:0 0 0 2px #4aa0e8,0 0 0 4px #061630!important;background:#04102a!important}
.ghp.el-Ignar i,.ghp.el-Kronesis i{background:none!important;overflow:visible}
.ghp.el-Ignar i::before,.ghp.el-Kronesis i::before{content:"";position:absolute;left:0;right:0;bottom:0;image-rendering:pixelated;background-repeat:repeat-x}
.ghp.el-Ignar i::before{-webkit-mask:linear-gradient(#000,#000) 0 0/calc(100% - 14px) 100% no-repeat,url(arena/hpm_fire.png) 100% 0/14px 30px no-repeat;mask:linear-gradient(#000,#000) 0 0/calc(100% - 14px) 100% no-repeat,url(arena/hpm_fire.png) 100% 0/14px 30px no-repeat;height:30px;background-image:url(arena/hp_fire.png);background-size:64px 480px;animation:hpfire 1.6s steps(16) infinite}
.ghp.el-Kronesis i::before{-webkit-mask:linear-gradient(#000,#000) 0 0/calc(100% - 14px) 100% no-repeat,url(arena/hpm_water.png) 100% 0/14px 22px no-repeat;mask:linear-gradient(#000,#000) 0 0/calc(100% - 14px) 100% no-repeat,url(arena/hpm_water.png) 100% 0/14px 22px no-repeat;height:22px;background-image:url(arena/hp_water.png);background-size:64px 352px;animation:hpwater 1.6s steps(16) infinite,hpflow 8s steps(64) infinite}
@keyframes hpfire{from{background-position-y:0}to{background-position-y:-480px}}
@keyframes hpwater{from{background-position-y:0}to{background-position-y:-352px}}
@keyframes hpflow{from{background-position-x:0}to{background-position-x:64px}}
.ghp.el-Ignar i::before,.ghp.el-Kronesis i::before,.gseam,.gseam i,.gchip,.gaura,.gaurb,.glane.tg,.gc.tg,.gslot.tg,.gface.tg,.ghint,.gc.sel{animation-delay:var(--ad,0s)!important}.gseam i+i{animation-delay:calc(var(--ad,0s) - 3s)!important}
.ghp.el-Ignar::after,.ghp.el-Kronesis::after{display:none;content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(var(--seg) - 2px),#0006 calc(var(--seg) - 2px) var(--seg));pointer-events:none;z-index:1}
.ghp.el-Ignar b,.ghp.el-Kronesis b{z-index:2;text-shadow:2px 2px 0 #000;left:auto!important;right:6px!important;text-align:right}
.ghp i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#5fdf5f 0 28%,#2fbf2f 28% 72%,#0b7a0b 72%)}
.ghp b{position:absolute;inset:0;font:700 11px "Alegreya Sans",sans-serif;color:#fff;text-align:center;line-height:13px;text-shadow:1px 1px 0 #000}
.gst{font:600 13px "Alegreya Sans",sans-serif;color:#e8d8b8;display:flex;align-items:center;gap:3px;padding:2px 6px;background:#0005;border:1px solid #000}
.gst img{width:24px;height:24px;image-rendering:pixelated}.gst img.gorb{width:20px;height:20px}
.gslot{width:64px;height:40px;border:1px dashed #8a7a5a;background:#0003;font:600 10px "Alegreya Sans",sans-serif;color:#b9a888;display:grid;place-items:center;text-align:center;cursor:pointer;overflow:hidden;line-height:1.05;padding:1px}
#gm .glanes{position:relative}.gland{position:absolute;left:14px;top:50%;transform:translateY(-50%);width:min(118px,calc((100% - 506px)/2 - 22px));padding:0;border:0;background:none;cursor:pointer;display:block;z-index:2}.gland .gc{display:block;position:relative;width:100%;height:auto;aspect-ratio:440/635;cursor:pointer;pointer-events:none}.gzone.ig .gland .gc{outline:2px solid #c2561c}.gzone.kr .gland .gc{outline:2px solid #86ade0}.gland .gcf{height:100%;position:absolute;inset:0}.gland .gcf img{max-width:78%}#gm .gland.arm .gc{outline:3px solid #8fd3ff}#gm .gland.rdy .gc{outline:3px solid #ffd24a;animation:glnd 1s steps(1) infinite}@keyframes glnd{0%{box-shadow:0 0 0 7px #ffb02a88}50%{box-shadow:0 0 0 4px #ffb02a44}}.gland:hover .gc,.gland:focus-visible .gc{outline-color:#ffd24a}.gland .gcf i{display:none!important}.gland .gcf img[src^="ox/"]{width:84%!important;height:auto!important;max-width:none}#gm .ginfo.lnd{flex:none;min-height:0;overflow:visible}
@media(max-width:1000px){#gm .glanes{grid-template-columns:minmax(0,96px) repeat(3,minmax(0,150px))}.gland{position:relative;left:0;top:0;transform:none;width:100%;align-self:center}}
.gdie,.gdiesh{position:absolute;left:0;top:0;z-index:62;pointer-events:none;image-rendering:pixelated}.gdie{background:url(ox/dice.png) 0 0 no-repeat}.gdiesh{background:#000;z-index:61;opacity:.4;clip-path:polygon(12% 0,88% 0,88% 25%,100% 25%,100% 75%,88% 75%,88% 100%,12% 100%,12% 75%,0 75%,0 25%,12% 25%)}.gdiet{position:absolute;transform:translateX(-50%);z-index:63;pointer-events:none;white-space:nowrap;font:700 17px "Alegreya Sans",sans-serif;background:#1c1610;border:2px solid #000;box-shadow:inset 0 0 0 1px #6a5a42;padding:3px 10px;color:#eadcc0;text-shadow:1px 1px 0 #000;display:flex;align-items:center;gap:8px}.gdiet.y{color:#7dff6a}.gdiet.o{color:#ffd24a}.gdiet.n{color:#b9a888}
.gslot.full{border-style:solid;border-color:#c9a24a;color:#ffd27a;background:#3a2a14}
.glanes{display:grid;grid-template-columns:repeat(3,minmax(0,150px));justify-content:center;gap:8px 28px;justify-items:center;padding:4px 0}
.glane{width:100%;max-width:150px;aspect-ratio:.72;border:2px dashed #6a5a42;background:#0002;display:grid;place-items:center;position:relative;border-radius:0;color:#7a6a52;font:600 12px "Alegreya Sans",sans-serif}
.glane{position:relative}.gfoc{position:absolute;left:50%;transform:translateX(-50%);bottom:-2px;font:800 11px Cinzel,serif;padding:1px 5px;border:1px solid #000;white-space:nowrap;z-index:3}.gfoc.a{background:#ffb02a;color:#2a1000}.gfoc.d{background:#8fd3ff;color:#001a2a;top:-2px;bottom:auto}.gfp{min-width:0!important;padding:8px 10px!important}
.gc.spent{transform:rotate(-7deg);filter:brightness(.6) saturate(.6)}.gc.spent::after{content:'SPENT';position:absolute;left:50%;top:40%;transform:translateX(-50%) rotate(7deg);font:800 11px Cinzel,serif;background:#000c;color:#ff981f;padding:1px 5px;border:1px solid #ff981f;z-index:4}
.glh{display:block;font:700 11px Cinzel,serif;color:#e8c068;margin-top:4px}.gclosed{color:#7a6a52;font-style:italic}.glane:has(.gclosed){background:url(arena/darkpat.png) 0 0/16px 16px;image-rendering:pixelated;border-style:dotted!important;opacity:.7}
.gonline{margin:14px auto 4px;max-width:560px;padding:12px 16px 14px;background:url(stone.png) var(--stone,#4a4034);background-size:128px;image-rendering:pixelated;border:2px solid var(--edge,#1a140e);box-shadow:inset 1px 1px 0 var(--hi,#7a6a52),inset -1px -1px 0 #2a241c,0px 4px 0 #000a;text-align:center}
.gonline h3{margin:0 0 4px}.gonline *{image-rendering:auto}.gonline .gnote{color:#e8d8b8;text-shadow:1px 1px 0 #000}
.gonline .gtog{justify-content:center;flex-wrap:wrap}
.gchat{height:150px;overflow:auto;background:#0008;border:1px solid #000;padding:6px 8px;font-size:13px;line-height:1.35;margin-top:6px;text-align:left}.gchat .me b{color:#9fe09f}.gchat b{color:#ffd27a}.glob{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 8px;background:#0007;border:1px solid #000;margin-top:5px}.mchat{margin-top:8px}.mchat .gchat{height:110px}#gnetmsg{margin:0}#gnetmsg.on{margin-top:10px;padding:8px 10px;background:#0009;border:1px solid #000;box-shadow:inset 0 0 0 1px #5a4a36;color:#f2e6cf;text-align:center}
.gcode{display:inline-block;font:800 30px Cinzel,serif;letter-spacing:6px;color:#ffb02a;background:#000a;border:2px solid #8a6a2a;padding:2px 12px;margin:6px 0;text-shadow:2px 2px 0 #000}
.gmid{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin:10px 0;font:600 14px "Alegreya Sans",sans-serif;color:var(--yel);text-shadow:1px 1px 0 #000;text-align:center;position:relative}
.gmid::before{content:"";position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;background:linear-gradient(90deg,#0000,#8a6a2a 12%,#e8c068 50%,#8a6a2a 88%,#0000);box-shadow:0 1px 0 #000a,0 -1px 0 #000a}
.gmid span{position:relative;padding:4px 14px;background:#231d16;border:1px solid #8a6a2a;box-shadow:inset 1px 1px 0 #5a4e3c,0px 4px 0 #000a;max-width:86%}
.garena{position:relative;display:flex;flex-direction:column;gap:4px;isolation:isolate;border:1px solid #000;box-shadow:inset 0 0 0 8px #000c}
.gfloor{position:absolute;left:0;right:0;top:0;bottom:0;z-index:-1;background-size:720px auto;background-repeat:repeat;image-rendering:pixelated;pointer-events:none}
.gfloor.ig{background:linear-gradient(#0003,#0003),url(arena/ignar_px.png) 0 0/640px 400px}
.gfloor.far{background-position:0 0,210px 130px}
.gfloor.kr{background:linear-gradient(#0a183a50,#0a183a40),url(arena/kronesis_px.png) 0 0/640px 400px}
.gfloorw{position:absolute;left:0;right:0;bottom:0;top:0;z-index:-1;pointer-events:none;filter:drop-shadow(0 -4px 0 #000)}
.gfloorw .gfloor{-webkit-mask:url(arena/scallop.png) 0 calc(var(--split,50%) - 20px)/36px 20px repeat-x,linear-gradient(#000,#000) 0 var(--split,50%)/100% 100% no-repeat;mask:url(arena/scallop.png) 0 calc(var(--split,50%) - 20px)/36px 20px repeat-x,linear-gradient(#000,#000) 0 var(--split,50%)/100% 100% no-repeat}
.garena .gzone{background:none!important;box-shadow:none!important;border-color:#0000!important}
.garena .gmid::before{display:none}
.garena .glane{border:2px solid #fff3;background:#0003;box-shadow:none;border-radius:0}


.gslash{position:absolute;z-index:22;pointer-events:none;height:10px;transform-origin:50% 50%}
.gslash b{position:absolute;inset:0;display:block;clip-path:polygon(0 62%,8% 40%,18% 22%,32% 9%,50% 2%,68% 9%,82% 22%,92% 40%,100% 62%,88% 56%,74% 50%,58% 46%,42% 46%,26% 50%,12% 56%)}
.gspeed{position:absolute;z-index:21;pointer-events:none;height:4px}
.gfoc img{width:16px;height:16px;image-rendering:pixelated;vertical-align:-3px}
.gback{position:absolute;inset:0;background:url(img/back.jpg) center/cover;border:1px solid #000;z-index:2;pointer-events:none}
#gcut{position:fixed;z-index:9000;overflow:hidden;cursor:pointer;display:none}
#gcut .dim{position:absolute;inset:0;background:#000;opacity:0}
#gcut .bar{position:absolute;left:0;right:0;height:16%;background:#000}#gcut .bar.t{top:0}#gcut .bar.b{bottom:0}
#gcut .band{position:absolute;left:0;right:0;overflow:hidden}
#gcut .bi{position:absolute;left:0;top:0;background-repeat:repeat-x;background-position:0 0;image-rendering:pixelated}

#gcut .lines i{position:absolute;height:8px;background:var(--hi);opacity:.8}
#gcut .art{position:absolute;top:4%;height:92%;left:50%;transform:translateX(-50%);filter:drop-shadow(6px 6px 0 #000);opacity:0}
#gcut .art.card{top:12%;height:76%;border:3px solid #000}.art.icon{top:calc(50% - 192px);height:384px;width:384px;image-rendering:pixelated}@media (max-width:760px){#gcut .art.icon{top:calc(50% - 96px);height:192px;width:192px}}
#gcut .nm{position:absolute;left:5%;top:54%;font:700 clamp(20px,4.2vw,40px) Cinzel,Georgia,serif;color:#ffe08a;text-shadow:3px 3px 0 #000,-1px -1px 0 #000;white-space:nowrap}
#gcut .st{position:absolute;left:5%;top:67%;display:flex;gap:4px}#gcut .st img{width:40px;height:40px;image-rendering:pixelated;filter:drop-shadow(4px 4px 0 #000)}@media (max-width:760px){#gcut .st img{width:20px;height:20px}}
#gcut .dmg canvas{display:block;image-rendering:pixelated}#gcut .dmg{position:absolute;right:5%;top:38%;font:700 clamp(28px,6vw,60px) Cinzel,Georgia,serif;color:#ff4a2a;text-shadow:4px 4px 0 #000,-2px -2px 0 #000;white-space:nowrap;opacity:0}
#gcut .edge{position:absolute;left:-10%;right:-10%;height:88px;transform:skewY(-6deg);background:repeat-x 0 center/1920px 88px;image-rendering:pixelated;animation:cutflow 8s steps(64) infinite;opacity:0}
#gcut .edge.t{top:calc(30% - 44px)}#gcut .edge.b{top:calc(70% - 44px)}
@keyframes cutflow{to{background-position-x:-1920px}}
#gcut .flm{position:absolute;left:-10%;right:-10%;top:calc(70% - 120px);height:96px;transform:skewY(-6deg);background:repeat-x 0 0/192px 384px;image-rendering:pixelated;animation:cutflm .5s steps(4) infinite;opacity:0}
@keyframes cutflm{to{background-position-y:-384px}}
#gcut .rays{position:absolute;left:50%;top:50%;width:160vmax;height:160vmax;margin:-80vmax 0 0 -80vmax;background:repeating-conic-gradient(var(--hi) 0 5deg,#0000 5deg 22.5deg);opacity:0}
#gcut .tag{position:absolute;left:5%;top:45%;font:700 clamp(11px,1.7vw,17px) Cinzel,Georgia,serif;letter-spacing:3px;color:#000;background:var(--hi);padding:4px 12px;box-shadow:4px 4px 0 #000;opacity:0;white-space:nowrap}
#gcut .tag.hit{background:#ff3a1a;color:#fff;text-shadow:2px 2px 0 #000}
#gcut .sp i{position:absolute;width:8px;height:8px;background:var(--hi);box-shadow:4px 4px 0 #000}
#gcut .sp i.b{width:12px;height:12px}
#gcut .sp i.bub{width:20px;height:20px;background:url(arena/bubble.png) 0 0/20px 20px;box-shadow:none;image-rendering:pixelated}
#gcut .fl{position:absolute;inset:0;background:#fff;opacity:0}
#gcut .nm.tb{left:50%;top:50%;transform:translate(-50%,-50%);font-size:clamp(28px,6vw,64px);letter-spacing:4px}
.garena .gzone.ig .glane{border:2px solid #c2561c;box-shadow:inset 0 0 0 2px #1a0e08,inset 0 0 0 4px #ff7a1a40;color:#ffcf8a}
.garena .gzone.kr .glane{border:2px solid #86ade0;box-shadow:inset 0 0 0 2px #0a183a,inset 0 0 0 4px #d6ecff40;color:#e6f2ff}

.ghand .gc{transition:transform .12s steps(3)}
.ghand .gc:hover{transform:translateY(-12px) scale(1.06);z-index:3;position:relative}
.gc.sel{animation:gselp 1s steps(4) infinite}
@keyframes gselp{0%,49%{outline:2px solid #ffe94a;outline-offset:1px}50%,100%{outline:2px solid #8a6a2a;outline-offset:1px}}
.gbanner{position:absolute;left:0;right:0;top:calc(var(--split,50%) - 24px);z-index:40;pointer-events:none;text-align:center;font:700 26px "Alegreya Sans",sans-serif;letter-spacing:3px;color:#ffff00;text-shadow:2px 2px 0 #000;padding:8px 0;background:#120c08e8;border-top:3px solid #c8a04a;border-bottom:3px solid #c8a04a;box-shadow:0 3px 0 #000,0 -3px 0 #000;image-rendering:pixelated}
.gbanner.ig{color:#ffb040}.gbanner.kr{color:#bfe6ff}
.ghurt{position:absolute;inset:0;z-index:35;pointer-events:none;box-shadow:inset 0 0 0 8px #c41a0a,inset 0 0 0 12px #5a0a04}
.gwhite{position:absolute;inset:0;z-index:34;pointer-events:none;background:#fff}
.gshard{position:absolute;z-index:16;pointer-events:none}
.gseam{position:absolute;left:0;right:0;top:calc(var(--split,50%) - 44px);height:88px;z-index:-1;pointer-events:none;background:url(arena/mix_anim.png?v=1) repeat-x 0 0/1920px 352px;image-rendering:pixelated;animation:gseamf 40s steps(160) infinite,gseamfl .5s steps(4) infinite}
@keyframes gseamf{to{background-position-x:1920px}}@keyframes gseamfl{to{background-position-y:-352px}}
.gseam i{position:absolute;left:0;right:0;top:-24px;height:48px;background:url(arena/steam.png) repeat-x 0 0/192px 48px;image-rendering:pixelated;animation:gsteam 5s steps(10) infinite;opacity:.8}
.gseam i+i{background-position:96px 0;animation-duration:7s;animation-delay:-3s}
@keyframes gsteam{0%{transform:translateY(10px);opacity:0}30%{opacity:.75}100%{transform:translateY(-26px);opacity:0}}
@media (prefers-reduced-motion:reduce){.gseam,.gseam i{animation:none}}
.gpillar{position:absolute;z-index:16;pointer-events:none;transform-origin:50% 100%}.gpillar.fire{background:repeating-linear-gradient(0deg,#ffb02a 0 4px,#0000 4px 8px)}.gpillar.ice{background:repeating-linear-gradient(0deg,#d8f4ff 0 4px,#0000 4px 8px)}
.gring{box-shadow:none!important;border-radius:0!important;border-style:dashed!important}
.gsplat{position:absolute;z-index:20;pointer-events:none;width:48px;height:48px;margin:-24px 0 0 -24px;background:url(arena/splat_red.png) center/48px 48px;image-rendering:pixelated;display:grid;place-items:center;font:700 15px "Alegreya Sans",sans-serif;color:#fff;text-shadow:1px 1px 0 #000}.gsplat.blue{background-image:url(arena/splat_blue.png)}
.gfloat.land{color:#ffe08a!important}
.gzone{padding:6px;position:relative;border:1px solid #000;display:flex;flex-direction:column;gap:4px}
.gzone.opp{background:#4a181080;box-shadow:inset 0 0 0 1px #a0402a55,inset 0 -4px 0 #000}
.gzone.me{background:#122c4478;box-shadow:inset 0 0 0 1px #3a7aa055,inset 0 4px 0 #000}
#gfx{position:absolute;inset:0;pointer-events:none;z-index:15;overflow:hidden}
.gplace{position:absolute;display:block;border:3px solid #fff;box-sizing:border-box}
.gpart{position:absolute;display:block;image-rendering:pixelated;box-shadow:0 0 0 1px #0004}
.gring{position:absolute;display:block;width:72px;height:72px;border-radius:0;border:4px solid #fff;box-shadow:0 0 0 4px #fff8}
.gring.fire{border-color:#ffb02a;box-shadow:0 0 0 4px #ff6a1a}.gring.spark{border-color:#ffe94a;box-shadow:0 0 0 4px #ffd000}.gring.ice{border-color:#d8f4ff;box-shadow:0 0 0 4px #8fd3ff}.gring.sea{border-color:#7fd8ff;box-shadow:0 0 0 4px #2a9ad8}.gring.arcane{border-color:#c08aff;box-shadow:0 0 0 4px #8a4ad8}.gring.dust{border-color:#b9a888;box-shadow:none}.gring.blood{border-color:#ff5a3a;box-shadow:0 0 0 4px #a01010}
.gproj{position:absolute;left:0;top:0;display:block;width:30px;height:30px;border-radius:50%}
.gproj.big{width:46px;height:46px}
.gproj.fire{background:radial-gradient(circle at 60% 50%,#fffbe0 0 22%,#ffb02a 22% 42%,#ff5a1a 42% 64%,#0000 64%);box-shadow:0 0 0 8px #ff6a1a99;border-radius:40% 60% 60% 40%/50%}
.gproj.ice{width:46px;height:14px;border-radius:0;background:linear-gradient(90deg,#0000 0 30%,#8fd3ff 30% 70%,#ffffff 70%);clip-path:polygon(0 50%,70% 0,100% 50%,70% 100%);box-shadow:0 0 0 4px #8fd3ff}
.gproj.ice.big{width:64px;height:20px}
.gproj.sea{background:radial-gradient(circle at 40% 35%,#ffffff 0 16%,#7fd8ff 16% 36%,#2a9ad8 36% 64%,#0000 64%);box-shadow:0 0 0 4px #2a9ad899}
.gproj.arcane{background:radial-gradient(circle,#ffffff 0 18%,#c08aff 18% 40%,#8a4ad8 40% 64%,#0000 64%);box-shadow:0 0 0 4px #8a4ad899}
.gvig{position:absolute;inset:0;display:block;box-shadow:inset 0 0 0 32px #c0100099}
.gc{position:relative;width:100%;height:100%;cursor:pointer;border-radius:0;overflow:hidden;background:#111;box-shadow:0px 4px 0 #000a;transition:transform .15s steps(2)}
.gc>img.full{width:100%;height:100%;object-fit:cover;image-rendering:pixelated;display:block}
.gcf{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:4px 3px;gap:2px;text-align:center;border:3px solid #6a1e10;background:linear-gradient(#8a2a14 0 34%,#62200e 34% 68%,#3a1208 68%)}
.gcf.Kronesis{border-color:#123a5a;background:linear-gradient(#1f5f8f 0 34%,#164a72 34% 68%,#0b2238 68%)}.gcf.Share{border-color:#555;background:linear-gradient(#7a7a84 0 34%,#54545c 34% 68%,#2e2e36 68%)}
.gcf b{font:700 10px Cinzel,serif;color:#ffe6b0;line-height:1.05;text-shadow:1px 1px 0 #000}
.gcf img{flex:1;min-height:0;max-width:92%;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 2px 0 #000a)}
.gcf img[src^="ox/"]{flex:none;width:48px;height:48px;margin:auto 0;filter:drop-shadow(0 4px 0 #000a)}
@media (min-width:761px){.glane .gcf img[src^="ox/"]{width:96px;height:96px}}
@media (max-width:760px){.ghand .gcf img[src^="ox/"],.glane .gcf img[src^="ox/"]{width:24px;height:24px}}
.gcf i{font:400 8.5px/1.1 "Alegreya Sans",sans-serif;color:#f0e2c8;font-style:normal;max-height:4.4em;overflow:hidden}
.gbad{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:2px 3px;background:#000c}
.gbad span{font:700 12px "Alegreya Sans",sans-serif;color:#fff;text-shadow:1px 1px 0 #000;display:flex;align-items:center;gap:1px}
.gbad img{width:14px;height:14px;image-rendering:pixelated}
.gbad .hurt{color:#ff6b5a}.gbad .up{color:#7dff7d}.gbad .down{color:#9cd4ff}
.gfx{position:absolute;top:2px;left:2px;display:flex;gap:1px}
.gfx img{width:16px;height:16px;image-rendering:pixelated;filter:drop-shadow(1px 1px 0 #000)}
.gfx{z-index:3;flex-direction:column;align-items:flex-start;gap:3px;top:3px;left:3px}
.gchip{display:flex;align-items:center;gap:3px;padding:1px 5px 1px 2px;background:#000d;border:2px solid #000;box-shadow:inset 0 0 0 1px var(--cc);font:700 11px "Alegreya Sans",sans-serif;color:var(--cc);text-shadow:1px 1px 0 #000;animation:gchp 1.2s steps(2) infinite;white-space:nowrap}
.gchip img{width:16px!important;height:16px!important}
.gchip.ice{--cc:#bfe6ff}.gchip.fire{--cc:#ffb03a}.gchip.gem{--cc:#ffd6f4}
@keyframes gchp{50%{box-shadow:inset 0 0 0 1px #fff}}
.gice{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(#9cd4ff30,#9cd4ff30),url(arena/icepat.png) 0 0/16px 16px;image-rendering:pixelated;border:4px solid #bfe6ff;box-shadow:inset 0 0 0 4px #2a6ab8}
.gice.z{background:linear-gradient(#d6f0ff66,#9cd4ff55),url(arena/icepat.png) 0 0/16px 16px;border-color:#fff}
.gbad span{font-size:14px!important}.gbad img{width:16px!important;height:16px!important}
.gbad .up,.gbad .down,.gbad .hurt{background:#000c;padding:0 3px;border:1px solid currentColor}
@media (max-width:760px){.gchip{font-size:0;padding:1px;gap:0}.gchip img{width:12px!important;height:12px!important}.gbad span{font-size:12px!important}}
.gaura{position:absolute;z-index:1;pointer-events:none;opacity:.9;background:url(arena/aura_fire.png?v=2) 0 0/192px 384px repeat-x;image-rendering:pixelated;animation:gaura .5s infinite}
.gaura.kr{background-image:url(arena/aura_ice.png)}
.gcrack{position:absolute;inset:0;z-index:2;pointer-events:none;background:url(arena/crack1.png) center/150px 216px no-repeat;image-rendering:pixelated}
.gcrack.c2{background-image:url(arena/crack2.png)}.gcrack.c3{background-image:url(arena/crack3.png)}
@keyframes gaura{0%{background-position:0 0;animation-timing-function:steps(1,end)}25%{background-position:0 -96px;animation-timing-function:steps(1,end)}50%{background-position:0 -192px;animation-timing-function:steps(1,end)}75%{background-position:0 -288px;animation-timing-function:steps(1,end)}100%{background-position:0 -288px}}
.gc .gbad{z-index:3}
.gaurb{position:absolute;z-index:4;pointer-events:none;border:4px solid #e0281a;box-shadow:0 0 0 2px #000;animation:gaurb .4s steps(2) infinite}
.gaurb.kr{border-color:#6ab8ff}
@keyframes gaurb{50%{border-color:#ff8a3a}}
.gaurb.kr{animation-name:gaurbk}@keyframes gaurbk{50%{border-color:#e6f6ff}}
.gstb{position:absolute;z-index:5;pointer-events:none;transform:translateX(-50%);font:700 11px "Alegreya Sans",sans-serif;color:#ffe08a;background:#2a0e04;border:2px solid #000;box-shadow:inset 0 0 0 1px #e0281a;padding:0 5px;white-space:nowrap;text-shadow:1px 1px 0 #000}
.gstb.kr{background:#06122e;box-shadow:inset 0 0 0 1px #6ab8ff;color:#e6f6ff}
.gcost{position:absolute;top:2px;right:2px;font:700 12px "Alegreya Sans",sans-serif;color:#fff;background:#000b;border:1px solid #000;padding:0 3px;display:flex;align-items:center;gap:1px}
.gcost .gorb{width:20px;height:20px}
.gorb{image-rendering:pixelated;vertical-align:middle}#gm img.gorb.t{display:inline-block!important;width:1.15em!important;height:1.15em!important;max-width:none!important;vertical-align:-.22em!important;margin:0 1px!important;float:none!important}
.gc.frost{box-shadow:0 0 0 2px #9cd4ff,0px 4px 0 #000a}.gc.frozen{box-shadow:0 0 0 3px #e8f6ff,0 0 0 4px #9cd4ff}
.gc.sel{outline:3px solid var(--yel);outline-offset:1px;transform:translateY(-3px)}
.glane.tg,.gc.tg,.gslot.tg,.gface.tg{outline:3px solid #3f3;outline-offset:1px;animation:gpulse .8s steps(2) infinite;cursor:pointer}
@keyframes gpulse{50%{outline-color:#bfffbf}}
.gc.act{box-shadow:0 0 0 2px #ffd200,0 0 0 4px #ffb000}
.gc.shake{animation:gshake .35s steps(4)}
@keyframes gshake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.ghand{display:flex;justify-content:safe center;gap:6px;overflow-x:auto;padding:6px 4px 8px;min-height:130px;background:#1c1712;border:1px solid var(--edge)}
.ghand .gcard{flex:none;width:86px;height:124px}
.ghand .gcard:hover{z-index:4}
.ghand .gc.dim{filter:brightness(.55) saturate(.6)}
.ginfo{padding:8px;border-bottom:2px solid var(--edge);min-height:120px;font:14px/1.35 "Alegreya Sans",sans-serif;color:#e8d8b8;overflow:auto;max-height:46%}
.ginfo h4{margin:0 0 2px;font:700 16px Cinzel,serif;color:var(--or);text-shadow:1px 1px 0 #000}
.ginfo .sub{color:#b9a888;font-size:12px;margin-bottom:4px}
.ginfo .bt{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
.gbtn{min-height:32px;padding:3px 10px;background:linear-gradient(#ffffff1a 0 50%,#0002 50%),url(wood3.png) #5b3a20;background-size:auto,192px;image-rendering:pixelated;border:2px solid var(--edge);box-shadow:inset 1px 1px 0 #8a7a62;color:var(--or);font:700 13px "Alegreya Sans",sans-serif;text-shadow:1px 1px 0 #000;cursor:pointer}
.gbtn:hover{filter:brightness(1.2)}.gbtn:disabled{opacity:.45;cursor:default;filter:none}
.gbtn.big{min-height:40px;font-size:15px}
.gctl{display:flex;flex-wrap:wrap;gap:5px;padding:8px;border-bottom:2px solid var(--edge)}
.gflags{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px;border-bottom:2px solid var(--edge);font:600 12px "Alegreya Sans",sans-serif}
.gflags span{padding:1px 6px;background:#0005;border:1px solid #000;color:#b9a888}.gflags span.ok{color:#7dff7d}.gflags span.used{color:#777;text-decoration:line-through}
.glog{flex:1;overflow:auto;padding:6px 8px;font:13px/1.35 "Alegreya Sans",sans-serif;background:url(paper.png) #d8c49a;background-size:256px;color:#2a1a0e}
.glog p{margin:0 0 2px}.glog .t{color:#0a2fbf}.glog .o{color:#6a1e8a}.glog .r{color:#a01010}.glog .y{color:#7a4a00}.glog .b{color:#0b5a8a}.glog .g{color:#333}
.gfloat{position:absolute;z-index:5;pointer-events:none;font:700 20px "Alegreya Sans",sans-serif;color:#ffff00;text-shadow:2px 2px 0 #000;animation:gfloat 1.1s steps(9) forwards}
.gfloat.face{color:#ffd200;font-size:24px}.gfloat.ice{color:#bfe8ff;font-size:16px}
@keyframes gfloat{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-38px);opacity:0}}
.gover{position:absolute;inset:0;background:#000b;display:grid;place-items:center;z-index:9}
.gask{position:absolute;inset:0;background:#0008;display:grid;place-items:center;z-index:9500}
.gask .panel{padding:18px 24px;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center;max-width:90%}
.gover .panel{padding:18px 24px;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}
.gover h3{margin:0;font:700 28px Cinzel,serif}

.gcf i.lng{font-size:7.4px;line-height:1.08;max-height:none}.glane .gcf{padding-bottom:20px}
.gpop{position:absolute;z-index:7;background:#2b241cf2;border:2px solid var(--edge);box-shadow:inset 0 0 0 1px #6d6150,0px 4px 0 #000c;padding:6px;display:flex;flex-direction:column;gap:4px;min-width:150px;max-width:220px}
.gpop .gph{display:flex;align-items:center;gap:6px}.gpop .gph b{flex:1;font:700 13px Cinzel,serif;color:var(--or);text-shadow:1px 1px 0 #000}
.gpx{width:22px;height:22px;border:1px solid var(--edge);background:#5a160c;color:#ffd27a;font:700 12px sans-serif;cursor:pointer;padding:0}
.gpop .gbtn{width:100%}.gpop .gtip{padding:0 2px;color:#e8d8b8}
.gtip{font:12px "Alegreya Sans",sans-serif;color:#b9a888;padding:4px 8px}
.ghint{outline:3px dashed #ffe14a!important;outline-offset:1px;animation:ghb .8s steps(2) infinite}
@keyframes ghb{50%{outline-color:#ff8a1a}}
#gm .gwin{position:relative}
#ghl{position:absolute;inset:0;pointer-events:none;z-index:20;overflow:hidden}
#gctl{display:flex!important;flex-direction:column;gap:8px;padding:10px!important}
#gctl>.gbtn{display:flex!important;align-items:center;justify-content:flex-start;gap:10px;width:100%;margin:0!important;min-height:40px;padding:6px 12px!important;white-space:nowrap;font-size:15px;text-align:left}
#gctl>.gbtn small{font-size:13px}
#gctl>#gend{order:-1;min-height:48px;font-size:18px;justify-content:center}
#gctl>#ghtog{min-height:32px;font-size:13px;margin-top:4px!important;opacity:.9}
#gctl .gico{width:20px;height:20px;image-rendering:pixelated;flex:none}
#gctl .gorb{width:16px;height:16px}
#gm.gplaying .garena{z-index:50}
.ghand{position:relative;overflow:visible!important;gap:10px!important;padding-right:10px!important;align-items:center}
.ghcards{flex:1;min-width:0;display:flex;justify-content:center;gap:6px;overflow:visible;padding:10px 4px 8px;align-self:stretch;align-items:center}
.ghcards .gcard+.gcard{margin-left:var(--ov,0px)}
.ghand{overflow:visible!important}
.gdeck{position:relative;flex:none;width:86px;height:124px;margin:0 10px 0 4px;pointer-events:auto}
.gdeck i{position:absolute;inset:0;background:url(img/back.jpg) center/cover;border:2px solid #000;image-rendering:pixelated}
.gdeck i:nth-child(1){transform:translate(4px,4px);filter:brightness(.6)}.gdeck i:nth-child(2){transform:translate(2px,2px);filter:brightness(.8)}
.gdeck b{position:absolute;right:-6px;bottom:-6px;z-index:2;background:#000;border:2px solid #b9a888;color:#f3e3c0;font:700 12px "Alegreya Sans",sans-serif;padding:0 4px;line-height:16px}
.ghand .gc .gback{z-index:5}
@media(max-width:760px){.gdeck{margin:0 6px 0 2px}}
@media(max-width:760px){#gm .ghead .gface{flex:1 1 100%!important;order:0!important;margin-right:0!important}#gm .ghead .gface .ghp{flex:1 1 auto;width:auto!important;max-width:none!important;height:16px}#gm .ghead .gst{order:1}}
.gpig{position:absolute;width:72px;height:72px;image-rendering:pixelated}
.gscr{position:absolute;width:48px;height:48px;image-rendering:pixelated;pointer-events:auto;cursor:pointer;filter:drop-shadow(2px 2px 0 #0008)}
.gscr.land{animation:gsb 1.2s steps(2) infinite,gsglow 1.2s steps(1) infinite}@keyframes gsglow{0%{filter:drop-shadow(2px 2px 0 #0008)}25%{filter:drop-shadow(2px 0 0 #ffd24a) drop-shadow(-2px 0 0 #ffd24a) drop-shadow(0 2px 0 #ffd24a) drop-shadow(0 -2px 0 #ffd24a) drop-shadow(2px 2px 0 #0008)}50%{filter:drop-shadow(2px 0 0 #ffd24a) drop-shadow(-2px 0 0 #ffd24a) drop-shadow(0 2px 0 #ffd24a) drop-shadow(0 -2px 0 #ffd24a) drop-shadow(2px 0 0 #ff8a1a) drop-shadow(-2px 0 0 #ff8a1a) drop-shadow(0 2px 0 #ff8a1a) drop-shadow(0 -2px 0 #ff8a1a) drop-shadow(2px 2px 0 #0008)}75%{filter:drop-shadow(2px 0 0 #ffd24a) drop-shadow(-2px 0 0 #ffd24a) drop-shadow(0 2px 0 #ffd24a) drop-shadow(0 -2px 0 #ffd24a) drop-shadow(2px 2px 0 #0008)}}@keyframes gsb{50%{transform:translateY(-3px)}}
.gpnote{position:absolute;width:250px;padding:10px 12px 12px;pointer-events:auto;background:url(paper.png) #e9d9b0;background-size:256px;border:2px solid #6b4a24;box-shadow:3px 3px 0 #0008;color:#3a2412;font:15px/1.35 "Alegreya Sans",sans-serif;transform:rotate(-1.5deg)}
.gpnote b{display:block;font:700 15px Cinzel,serif;color:#7a1a10;margin-bottom:3px}
.gpnote .gpx{position:absolute;right:6px;top:6px}
.gpnote small{display:block;margin-top:6px;color:#6a5030;font-size:12px}
.gtog{display:flex;gap:6px;align-items:center;justify-content:center;font:600 14px "Alegreya Sans",sans-serif;color:#d8c8a8}
.gtog .gbtn.on{outline:2px solid var(--yel)}
.grps{width:min(560px,100%);display:flex;flex-direction:column;gap:5px}
.grpi{display:flex;align-items:center;gap:8px;padding:5px 8px;background:#0004;border:1px solid #000;box-shadow:inset 1px 1px 0 #5a4e3c;font:14px "Alegreya Sans",sans-serif;color:#e8d8b8;text-align:left}
.grpi span{flex:1}.grpi i{font-style:normal;font-weight:700}.grpi i.w{color:#7dff7d}.grpi i.l{color:#ff7a6a}
.grpc{display:flex;flex-wrap:wrap;gap:5px;align-items:center;width:100%}
.grpc .gbtn{min-width:38px}.grpc .gstep{font:600 13px "Alegreya Sans",sans-serif;color:#d8c8a8;margin-left:auto}
.grpbar{width:100%;height:8px;background:#0007;border:1px solid #000;cursor:pointer;position:relative}.grpbar i{position:absolute;left:0;top:0;bottom:0;background:#c9a13a}
.gohand{display:flex;gap:3px;justify-content:center;flex-wrap:wrap;opacity:.85;padding:3px 0}.gohand .gc{width:34px;height:48px}.gohand .gc .gcf i{display:none}.gohand .gc .gcf b{font-size:8px}
@media(max-width:760px){
#gm .gwin{width:100vw;height:100dvh;max-width:none;max-height:none;padding:4px;border-radius:0}
#gm .wtop{padding:2px 4px 4px;gap:6px}#gm .wtop img{width:28px!important;height:28px!important}
#gtitle{font-size:14px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#gm .wtop .gbtn{min-height:28px;padding:2px 8px;font-size:12px}
.gside{max-height:36%!important}.ginfo{max-height:84px!important;font-size:13px;padding:6px}.ginfo h4{font-size:14px}
.gflags{padding:4px 6px}.gctl{padding:5px;gap:4px}.gctl .gbtn.big{min-height:32px;font-size:13px}.gctl .gbtn{min-height:30px;font-size:12px}
.glog{min-height:44px;font-size:12px}
.ghand .gcard{width:58px!important;height:82px!important}.gdeck{width:58px!important;height:82px!important}.ghand{min-height:88px!important;padding:4px;position:sticky;bottom:-6px;z-index:6;box-shadow:0px -4px 0 #0008}
.glane{max-width:68px}.glanes{gap:5px;padding:2px 0}
.ghead{gap:3px;padding:3px;font-size:12px}.ghead .gg{font-size:13px}.ghp{width:56px!important}.gst{font-size:12px;padding:1px 4px}.gslot{width:44px!important;height:28px!important;font-size:9px!important}
.gmid{min-height:26px!important;margin:4px 0!important;font-size:12px!important}.gmid span{padding:2px 8px}.gzone{padding:3px;gap:2px}
.glane{max-width:56px!important}.gslot{height:22px!important;width:40px!important}.ghead{padding:2px!important}
.gside{max-height:32%!important}.glog{max-height:52px}
.gsetup{padding:10px;gap:10px}.gsetup h3{font-size:15px}
.gpick .gopt{width:calc(50% - 6px);min-width:0;padding:8px 4px;font-size:14px}.gpick .gopt img{height:56px}.gpick .gopt small{font-size:12px}
.grpi{font-size:13px}.gpnote{width:220px}
.gdbf .gbtn{font-size:12px;padding:2px 7px;min-height:28px}
}
@media(max-width:760px){.glane{max-width:92px}.gcf i{display:none}.gmid{min-height:22px;font-size:13px}.ghead{padding:3px}.gbody{flex-direction:column}.gside{width:auto;border-left:0;border-top:2px solid var(--edge);max-height:42%}.ginfo{max-height:none;min-height:0}.gslot{width:54px;height:36px}.ghand .gcard{width:70px;height:100px}.gdeck{width:70px;height:100px}.ghand{min-height:108px}.gg{min-width:0}.ghp{width:70px}}

@media(max-width:760px){
#gm .ghead::before{content:'';flex-basis:100%;order:2;height:0}
#gm .ghead .gslot{order:3;flex:1 1 0;width:auto!important;height:24px!important;font-size:10px!important;white-space:nowrap}
#gm .gg{min-width:0!important}
#gm .glanes{grid-template-columns:minmax(0,62px) repeat(3,minmax(0,84px))!important;gap:4px 8px!important;padding:2px 0!important}.gland .gcf b{font-size:9px!important;line-height:1}
#gm .glane{max-width:90px!important}
#gm .gpig{width:36px;height:36px}
#gm .ginfo{max-height:none!important;font-size:12.5px!important;line-height:1.25}
#gm .gside{max-height:38%!important;overflow-y:auto}
}
.ghelms{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}.ghelm{width:44px;height:44px;padding:2px;background:#2a2219;border:1px solid #000;cursor:pointer}.ghelm img{width:36px;height:36px;image-rendering:pixelated}.ghelm.on{outline:2px solid var(--yel)}

@media(max-width:760px){#gm .ghand{position:relative!important;bottom:auto!important;box-shadow:none!important}#gm .ghead{position:relative;z-index:7}}
@media(min-width:761px) and (max-width:1100px) and (max-aspect-ratio:5/4){#gm .gside{width:220px!important}#gm .glanes{gap:6px 12px!important}#gm .gmain{justify-content:space-evenly}#gm .ginfo{font-size:13px}}

#gctl>#gmlog{display:none!important}
@media(max-width:760px){
#gm .gbody{flex-direction:column!important}
#gm .gside{order:-1;max-height:none!important;flex-direction:row!important;align-items:center;border-top:0!important;border-bottom:2px solid var(--edge);overflow:visible!important;position:relative;z-index:30}
#gm .ginfo,#gm .gflags,#gm .glog{display:none!important}
#gm.glogon .ginfo,#gm.glogon .gflags,#gm.glogon .glog{display:block!important}
#gm.glogon .gside{flex-direction:column!important;align-items:stretch}#gm.glogon #gctl{order:-1}#gm.glogon .gflags{display:flex!important}#gm.glogon .glog{max-height:30vh!important;overflow-y:auto}
#gm #gctl{flex-direction:row!important;flex-wrap:wrap;justify-content:center;gap:8px!important;padding:5px!important;width:100%}
#gm #gctl>:is(#gend,#gbld,#gmull,#ghtog,#gmlog){width:54px!important;height:54px!important;min-height:0!important;padding:0!important;margin:0!important;font-size:0!important;line-height:0!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:0!important;position:relative;flex:none;opacity:1}
#gm #gctl>:is(#gend,#gbld,#gmull,#ghtog,#gmlog) .gico{width:32px!important;height:32px!important;margin:0!important;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
#gm #gctl>.gbtn small{position:absolute;right:4px;bottom:2px;font:800 13px "Alegreya Sans",sans-serif;color:#fff;text-shadow:1px 1px 0 #000}
#gm #gctl>.gbtn .gorb{display:none!important}
#gm #gctl>#gmlog{display:grid!important}
#gm.glogon #gctl>#gmlog{outline:2px solid var(--yel)}
}
@media(max-width:760px){
#gm .glanes{grid-template-columns:minmax(0,96px) repeat(3,minmax(0,1fr))!important;gap:6px 8px!important}
#gm .glane{max-width:max(96px,calc((100dvh - 290px)*.34))!important;aspect-ratio:.66!important}
#gm .gland{max-width:96px}
#gm .ghand .gcard{width:88px!important;height:126px!important}#gm .gdeck{width:84px!important;height:120px!important}#gm .ghand{min-height:140px!important}
#gm .gmain{justify-content:space-evenly}
#gm.gselx:not(.glogon) .ginfo{display:block!important;position:absolute;left:0;right:0;top:100%;z-index:31;pointer-events:none;background:#231d16f0;border:2px solid var(--edge);border-top:0;font-size:15px!important;line-height:1.3!important;padding:6px 10px!important;max-height:none!important}
}
@media(min-width:600px) and (max-width:760px){
#gm .ghand .gcard{width:110px!important;height:158px!important}#gm .gdeck{width:104px!important;height:150px!important}#gm .ghand{min-height:172px!important}
#gm #gctl>:is(#gend,#gbld,#gmull,#ghtog,#gmlog){width:64px!important;height:64px!important}#gm #gctl>:is(#gend,#gbld,#gmull,#ghtog,#gmlog,#gwatch) .gico{width:38px!important;height:38px!important}
#gm .gland{max-width:120px}#gm .glanes{grid-template-columns:minmax(0,120px) repeat(3,minmax(0,1fr))!important}
}

@media(min-width:600px) and (max-width:760px){#gm .ghead{flex-wrap:nowrap!important}#gm .ghead::before{display:none!important}#gm .ghead .gslot{order:0!important;flex:0 0 64px!important;width:64px!important}#gm .ghead .gface{flex:1 1 auto;min-width:0}#gm .ghead .ghp{flex:1 1 auto;min-width:60px;width:auto!important}}
@media(max-width:760px) and (max-height:820px){#gm .ghand .gcard{width:80px!important;height:114px!important}#gm .gdeck{width:76px!important;height:108px!important}#gm .ghand{min-height:122px!important}}
@media(max-width:1000px){#gm.gfit .gmain .glane{max-width:var(--lw)!important}
#gm.gfit .gmain .gland{max-width:var(--lw)!important}#gm.gfit .gmain .glanes{grid-template-columns:minmax(0,var(--lw)) repeat(3,minmax(0,var(--lw)))!important;justify-content:center!important}}
`;
const ORG=38;
function orgDraw(){const cv=$('gorgc');if(!cv)return;const x=cv.getContext('2d'),W=cv.width,H=cv.height;x.imageSmoothingEnabled=false;
 const D=G.defs(),src=[];for(const n in D){const d=D[n];if(d.type!='Creature')continue;const f=d.art?d.art:(d.img&&CUTS.has(d.img)?d.img:null);if(f&&!src.includes('dbcut/'+f+'.png'))src.push('dbcut/'+f+'.png')}
 for(let k=src.length-1;k>0;k--){const j=(k*7919)%(k+1);[src[k],src[j]]=[src[j],src[k]]}
 const ims=src.map(u=>{const im=new Image();im.src=u;return im});let left=ims.length;
 const paint=()=>{x.clearRect(0,0,W,H);x.fillStyle='#1a120a';x.fillRect(0,0,W,H);const n=ims.length,step=W/Math.max(1,n-1);
  ims.forEach((im,k)=>{if(!im.naturalWidth)return;const h=H*(k%2?1.15:1.35),w=h*im.naturalWidth/im.naturalHeight;x.drawImage(im,Math.round(k*step-w/2),Math.round(H-h+(k%3)),Math.round(w),Math.round(h))});
  const fx=Math.round(W*ORG/100),dat=x.getImageData(0,0,W,H),a=dat.data;
  for(let y=0;y<H;y++)for(let q=0;q<W;q++){const o=(y*W+q)*4;if(q>=fx){const g=(a[o]*.3+a[o+1]*.59+a[o+2]*.11)*.35+12;a[o]=g;a[o+1]=g*.95;a[o+2]=g*.85}else if(!a[o+3]){a[o]=26;a[o+1]=18;a[o+2]=10}a[o+3]=255}
  x.putImageData(dat,0,0);x.fillStyle='#ffd24a';x.fillRect(fx,0,1,H);x.fillStyle='#0008';x.fillRect(fx+1,0,1,H)};
 ims.forEach(im=>{im.onload=im.onerror=()=>{if(--left<=0)paint()}});paint()}
function build(){if($('gm'))return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 const d=document.createElement('div');d.id='gm';d.setAttribute('aria-hidden','true');
 d.innerHTML=`<div class="panel win gwin" role="dialog" aria-label="Play a Match"><div class="wtop"><img class="px" src="ox/ic_sword.png" alt="" style="width:40px;height:40px"><h2 class="rs" id="gtitle">Play a Match</h2><div class="gorg" title="How much of this area has been reworked by hand"><span class="gorgl">Organic</span><canvas class="gorgb" id="gorgc" width="300" height="30"></canvas><span class="gorgn">${ORG}%</span></div><button class="gbtn" id="gnew" style="display:none">New match</button><button class="x" id="gx" aria-label="Close">✕</button></div><div class="gbody" id="gbody"></div></div>`;
 document.body.appendChild(d);try{orgDraw()}catch(e){}
 const live=()=>S&&!rp&&S.phase!='over'&&S.phase!=null;const tryClose=()=>{if(live())ask('Leave this match? You will lose your progress.','Leave match',close);else close()};$('gx').onclick=tryClose;addEventListener('beforeunload',e=>{if(d.classList.contains('on')&&live()){e.preventDefault();e.returnValue=''}});$('gnew').onclick=()=>{if(!S||rp||S.phase=='over')setupScreen();else ask('Leave this match and start a new one?','Leave match',setupScreen)};
 
 addEventListener('keydown',e=>{if(e.key=='Escape'&&d.classList.contains('on')&&!$('gask'))tryClose();
  if(rp&&d.classList.contains('on')){if(e.key=='ArrowRight'){e.preventDefault();rpGo(rp.k+1,true)}else if(e.key=='ArrowLeft'){e.preventDefault();rpGo(rp.k-1)}else if(e.key==' '){e.preventDefault();rpPlay()}}})}
// in-page yes/no box (browser pop-ups are blocked inside some pages)
function ask(msg,yes,cb){const w=document.querySelector('#gm .gwin');const old=$('gask');if(old)old.remove();
 const d=document.createElement('div');d.id='gask';d.className='gask';
 d.innerHTML=`<div class="panel"><p>${esc(msg)}</p><div><button class="gbtn big" id="gaskn">Cancel</button><button class="gbtn big" id="gasky">${esc(yes)}</button></div></div>`;
 w.appendChild(d);sfx('open',.4);$('gaskn').onclick=()=>{d.remove();sfx('close',.4)};$('gasky').onclick=()=>{d.remove();cb()};$('gasky').focus()}
const WARN={
 title:`Before you play WARNING`,
 text:`This area was generated using AI as I told the guy I commissioned that I wanted NO AI and yet this dumbass used AI but instead of deleting this area I am slowly revamping it back to the organicness like the main area sigh....`
};
function open(){build();$('gm').classList.add('on');$('gm').setAttribute('aria-hidden','false');if(!S)setupScreen();else render();
 let seen=false;try{seen=sessionStorage.getItem('goeWarn')=='1'}catch(e){}if(seen||$('gm').querySelector('.gwarn'))return;
 const d=document.createElement('div');d.className='gwarn';d.style.cssText='position:absolute;inset:0;background:#000c;display:grid;place-items:center;z-index:9600';
 d.innerHTML=`<div class="panel" style="padding:18px 24px;text-align:center;display:flex;flex-direction:column;gap:12px;align-items:center;max-width:min(520px,90%)"><h3 class="rs">${esc(WARN.title)}</h3><p style="margin:0;color:#e8d8b8;white-space:pre-line">${esc(WARN.text)}</p><div style="display:flex;gap:8px"><button class="gbtn big" data-ok>Continue</button><button class="gbtn big" data-back>Back</button></div></div>`;
 $('gm').appendChild(d);d.querySelector('[data-ok]').onclick=()=>{try{sessionStorage.setItem('goeWarn','1')}catch(e){}d.remove();sfx('click')};d.querySelector('[data-back]').onclick=()=>{d.remove();close()}}
function close(){if(S&&S.online){netClose();S=null}pigClear();rpStop();$('gm').classList.remove('on');$('gm').setAttribute('aria-hidden','true')}
window.openMatch=open;
// ---------------- setup screen ----------------
const STARTER={Ignar:['dbcut/troxbaby.png','Fire. Big hits, sparks and sacrifice.'],Kronesis:['dbcut/mermada.png','Ice and sea. Frost, Freeze and walls.']};
function myDecks(){return store.get('goe-decks',[])}
function dkKey(d){return 'deck:'+d.id}
function dkCount(d){return d.list.reduce((a,[n,x])=>a+x,0)}
function dkCont(d){return (G.defs()[d.land]||{}).cont||'Ignar'}
function dkOk(d){const n=dkCount(d);return n==40}
function regDecks(){myDecks().forEach(d=>{G.DECKS[dkKey(d)]={land:d.land,list:d.list,name:d.name}})}
function dname(k){if(G.DECKS[k]&&G.DECKS[k].name)return G.DECKS[k].name;const d=myDecks().find(x=>dkKey(x)==k);return d?d.name:k}
function dkArt(d){const D=G.defs();for(const[n]of d.list){const x=D[n];if(x&&x.type=='Creature'&&x.art)return 'dbcut/'+x.art+'.png'}return STARTER[dkCont(d)][0]}
function randDeck(){const D=G.defs(),R=a=>a[Math.floor(Math.random()*a.length)];const lands=Object.values(D).filter(x=>x.type=='Landscape'&&STARTER[x.cont]);const land=R(lands),P=pool(land.cont).slice().sort(()=>Math.random()-.5),L={},n=()=>Object.values(L).reduce((a,b)=>a+b,0),add=(c,k)=>{L[c.name]=Math.min(2,(L[c.name]||0)+k)};
 const cr=P.filter(c=>c.type=='Creature'),ot=P.filter(c=>c.type!='Creature');
 cr.filter(c=>c.stars<=1).forEach(c=>{if(n()<9)add(c,2)});
 for(let i=0;i<200&&Object.entries(L).filter(([k])=>D[k].type=='Creature').reduce((a,b)=>a+b[1],0)<24;i++){const c=R(cr);if(Math.random()<1.4/(c.stars||1))add(c,1)}
 for(let i=0;i<200&&n()<40;i++)add(R(ot.length?ot:P),1);
 for(let i=0;i<300&&n()<40;i++)add(R(P),1);
 G.DECKS['Random deck']={land:land.name,list:Object.entries(L),name:'Random '+land.cont+' deck'};return 'Random deck'}
const META={Ignar:[["Trox-Baby",2],["Phoenix-Baby",2],["Cinder",2],["Trap-Trap",1],["Frusk-Spirit",1],["Sparky",2],["Fruladin",2],["Rhoneus",2],["Forcy",1],["Trox-Teen",2],["Tunk - Sentinel",2],["Rotan",2],["Katunk - Sentinel",1],["Phoenix - Teen",1],["Sun Ring",1],["Ring Of Fury",2],["Boiling Blood",1],["Village 1/3",1],["Sparky Spark Spark",2],["Sleeping Spark",1],["Bellowdrake - Smith",1],["Baby Drake",1],["Meteor",1],["The Sky Is Falling",1],["Trox Beetle",2],["Evolved Spark",1],["Sparkified",2]],Kronesis:[["Pale Shrimp",2],["Pale Jellyfish",2],["Pale Unicuda",2],["Pale Mimic",1],["Rimefolk Scout",2],["Frocrabula",2],["Rimefolk Protector",1],["Rimewall - Sentinel",2],["Unicuda",2],["Abyssal Angler",2],["Frost Narwhal",1],["Kronch Chomp",1],["Pale Kraken",1],["Mermada",1],["Frosthold Warden",1],["Permafrost - Sentinel",1],["Megathero - Teen",1],["Ice Shard",2],["Thaw",2],["Riptide",1],["Cold Snap",2],["Blizzard",1],["Ring of Rime",2],["Village 1/3",1],["Meteor",2],["The Sky Is Falling",1],["Queen of the Pale",1]]};
function metaDeck(){const c=Math.random()<.5?'Ignar':'Kronesis';G.DECKS['Meta deck']={land:G.DECKS[c].land,list:META[c].map(x=>x.slice()),name:c+' meta deck'};return 'Meta deck'}
function botDeck(){let t=opts.them;if(!t)t=opts.diff=='easy'?'rstart':opts.diff=='normal'?'rdeck':'meta';if(t=='rstart')return Math.random()<.5?'Ignar':'Kronesis';if(t=='rdeck')return randDeck();if(t=='meta')return metaDeck();return t}
function autoThem(){const k=opts.you;const c=STARTER[k]?k:dkCont(myDecks().find(x=>dkKey(x)==k)||{land:'Flare Peaks'});return c=='Ignar'?'Kronesis':'Ignar'}
const HELMS=['','yin','yang','fire','earth','nature','metal','lightning','organism','water'];function helmSrc(h){return HELMS.includes(h)&&h?'ic/helm_'+h+'.png':'ox/ic_helm.png'}
function prof(){return{name:String(store.get('goe-name','')||'').slice(0,16),helm:String(store.get('goe-helm','')||'')}}
let custAfter=null;
function custDot(){const d=document.getElementById('custDot');if(d)d.classList.toggle('on',!store.get('goe-cust-seen',false))}
function custOpen(after){custAfter=after||null;store.set('goe-cust-seen',true);custDot();let box=document.getElementById('custBox');
 if(!box){box=document.createElement('div');box.id='custBox';box.innerHTML='<div class="panel cb" style="position:relative"><button class="x cx" id="custX" aria-label="Close">✕</button><h3>Your Guardian</h3><div class="cprev"><img id="custImg" alt=""><b id="custName"></b></div><label for="custIn">Name</label><input id="custIn" maxlength="16" placeholder="You"><div class="cnote" id="custNote"></div><label>Helmet</label><div class="chelms" id="custHelms"></div><button class="cdone" id="custDone">Done</button></div>';document.body.appendChild(box);
  box.addEventListener('click',e=>{if(e.target===box)custClose()});box.querySelector('#custX').onclick=custClose;box.querySelector('#custDone').onclick=custClose;
  const inp=box.querySelector('#custIn');inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Enter')custClose()});
  inp.oninput=()=>{const v=inp.value.slice(0,16),n=box.querySelector('#custNote');if(hasBad(v)){n.textContent='That name isn\x27t allowed.';store.set('goe-name','')}else{n.textContent='';store.set('goe-name',v)}custPaint()}}
 box.querySelector('#custIn').value=prof().name;box.querySelector('#custNote').textContent='';custPaint();box.classList.add('on');try{sfx('open')}catch(e){};setTimeout(()=>box.querySelector('#custIn').focus(),50)}
function custPaint(){const p=prof(),box=document.getElementById('custBox');if(!box)return;box.querySelector('#custImg').src=helmSrc(p.helm);box.querySelector('#custName').textContent=safeName(p.name)||'You';
 const H=box.querySelector('#custHelms');H.innerHTML=HELMS.map(h=>`<button class="${p.helm==h?'on':''}" data-helm="${h}" title="${h?h[0].toUpperCase()+h.slice(1):'Steel'}"><img src="${helmSrc(h)}" alt=""></button>`).join('');
 H.querySelectorAll('[data-helm]').forEach(b=>b.onclick=()=>{store.set('goe-helm',b.dataset.helm);try{sfx('tab')}catch(e){}custPaint()})}
function custClose(){const box=document.getElementById('custBox');if(box)box.classList.remove('on');try{sfx('close')}catch(e){}if(custAfter){const f=custAfter;custAfter=null;f()}}
(function custInit(){const go=()=>{const b=document.getElementById('custBtn');if(b)b.onclick=()=>custOpen();custDot()};if(document.readyState=='loading')document.addEventListener('DOMContentLoaded',go);else go()})();
function who(i){if(i==0){const p=prof();return{name:p.name||'You',helm:p.helm}}if(S&&S.online){const n=S.guest?S.hname:S.gname,h=S.guest?S.hhelm:S.ghelm;return{name:n||'Opponent',helm:h||''}}return{name:'Opponent',helm:''}}
function setupScreen(){pigClear();rpStop();rp=null;S=null;sel=null;mode=null;$('gnew').style.display='none';$('gtitle').textContent='Play a Match';
 const D=myDecks();if(!STARTER[opts.you]&&!D.some(d=>dkKey(d)==opts.you))opts.you='Ignar';
 if(opts.them&&!STARTER[opts.them]&&!['rstart','rdeck','meta'].includes(opts.them)&&!D.some(d=>dkKey(d)==opts.them))opts.them=null;
 const deckOpt=(k,img,t,desc,ok)=>`<button class="gopt ${opts.you==k?'on':''}" data-deck="${k}" ${ok===false?'disabled title="Needs exactly 40 cards"':''}><img src="${img}" alt="">${esc(t)}<small>${desc}</small></button>`;
 const dif=(k,t,desc)=>`<button class="gopt ${opts.diff==k?'on':''}" data-diff="${k}">${t}<small>${desc}</small></button>`;
 const them=[['','Picked by difficulty'],['Ignar','Ignar starter'],['Kronesis','Kronesis starter'],['rstart','Random starter'],['rdeck','Random deck'],['meta','Meta deck']].concat(D.filter(dkOk).map(d=>[dkKey(d),d.name]));
 const cur=D.find(d=>dkKey(d)==opts.you);
 $('gbody').innerHTML=`<div class="gsetup">
 <div class="gtog" style="justify-content:center"><img src="${helmSrc(prof().helm)}" alt="" style="width:36px;height:36px;image-rendering:pixelated">Playing as <b>${esc(prof().name||'You')}</b><button class="gbtn" id="gcust">Customize</button></div>
 <h3 class="rs">Choose your deck</h3>
 <div class="gpick">${deckOpt('Ignar',STARTER.Ignar[0],'Ignar','Starter deck. '+STARTER.Ignar[1])}${deckOpt('Kronesis',STARTER.Kronesis[0],'Kronesis','Starter deck. '+STARTER.Kronesis[1])}
 ${D.map(d=>deckOpt(dkKey(d),dkArt(d),d.name,`${esc(dkCont(d))} · ${dkCount(d)} cards${dkOk(d)?'':' (not ready)'}`)).join('')}
 <button class="gopt gnewdk" id="gbuild"><img src="ox/ic_chest.png" alt="">Build a deck<small>Make your own from any cards.</small></button></div>
 ${cur?`<div class="gtog"><button class="gbtn" id="gedit">Edit ${esc(cur.name)}</button><button class="gbtn" id="gdelc">Delete ${esc(cur.name)}</button></div>`:''}
 <h3 class="rs">Choose your opponent</h3>
 <div class="gpick">${dif('easy','Easy','Plays almost at random. Uses a starter deck.')}${dif('normal','Normal','Makes solid plays. Builds its own deck.')}${dif('hard','Hard','Thinks ahead. Uses a meta deck.')}${dif('expert','Expert','Plans its whole turn with a meta deck. Starts with 23 Health and gets +1 Resource a turn.')}${dif('extreme','Extreme','Checks more plays than Expert. Meta deck, 26 Health, an extra card and +1 Resource a turn.')}</div>
 <div class="gtog">Their deck:<select id="gthem" class="gsel">${them.map(([k,t])=>`<option value="${esc(k)}" ${(opts.them||'')==k?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
 <div class="gtog"><img src="ox/pigeon1.png" alt="" style="width:48px;height:48px;image-rendering:pixelated" title="Mermus">Hints from Mermus the pigeon:<button class="gbtn ${hintsOn?'on':''}" data-hint="1">On</button><button class="gbtn ${hintsOn?'':'on'}" data-hint="0">Off</button></div>
 <div class="gtog">Big card cut-ins:${[['all','Always'],['first','First time only'],['off','Off']].map(([k,t])=>`<button class="gbtn ${cutMode()==k?'on':''}" data-cutm="${k}">${t}</button>`).join('')}</div>
 <button class="gbtn big" id="gstart">Start the match</button>
 <div class="gonline"><h3 class="rs">Play online with a friend</h3>
 <p class="gnote" style="margin-top:0">Pick your deck above first. One of you hosts and shares the code, the other joins with it.</p>
 <div class="gtog"><button class="gbtn big" id="ghost">Host a game</button><input id="gcodein" class="gsel" maxlength="5" placeholder="CODE" style="width:90px;text-transform:uppercase;text-align:center;font:700 16px Cinzel,serif"><button class="gbtn big" id="gjoin">Join</button></div>
 <div id="gnetmsg" class="gnote"></div>
 <h3 class="rs">Open matches</h3><div id="globby"></div>
</div>
 ${replayList()}
 <p class="gnote">Kronesis cards are still drafts, so their text may change. Both Guardians start at 18 Health.</p></div>`;
 $('gbody').querySelectorAll('[data-deck]').forEach(b=>b.onclick=()=>{opts.you=b.dataset.deck;sfx('tab');setupScreen()});
 $('gbody').querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{opts.diff=b.dataset.diff;sfx('tab');setupScreen()});
 $('gbody').querySelectorAll('[data-cutm]').forEach(b=>b.onclick=()=>{store.set('goe-cuts',b.dataset.cutm);sfx('tab');setupScreen()});
 $('gbody').querySelectorAll('[data-hint]').forEach(b=>b.onclick=()=>{setHints(b.dataset.hint=='1');setupScreen()});
 $('gbody').querySelectorAll('[data-rp]').forEach(b=>b.onclick=()=>watch(store.get('goe-replays',[])[+b.dataset.rp]));
 $('gthem').onchange=e=>{opts.them=e.target.value||null;sfx('tab')};
 $('gbuild').onclick=()=>builder(null);if($('gedit'))$('gedit').onclick=()=>builder(cur);if($('gdelc'))$('gdelc').onclick=()=>delDeck(cur);
 $('gstart').onclick=start;$('gcust').onclick=()=>{sfx('tab');custOpen(()=>setupScreen())};$('ghost').onclick=()=>{sfx('tab');netHost()};$('gjoin').onclick=()=>{sfx('tab');netJoin($('gcodein').value)};$('gcodein').onkeydown=e=>{if(e.key=='Enter')$('gjoin').click()};lobConnect();lobDraw()}
// ---------------- deck builder ----------------
let bd=null;
const KORD={Creature:0,Action:1,Ring:2,Perma:3,Attachment:4};
function pool(cont){const D=G.defs();return Object.values(D).filter(d=>d.type!='Landscape'&&(d.cont==cont||d.cont=='Share')&&!(d.type=='Creature'&&!(d.vg>0))).sort((a,b)=>(a.cont=='Share')-(b.cont=='Share')||KORD[a.type]-KORD[b.type]||a.stars-b.stars||a.name.localeCompare(b.name))}
function builder(d){pigClear();S=null;$('gnew').style.display='none';
 bd=d?JSON.parse(JSON.stringify(d)):{id:Date.now().toString(36),name:'My deck '+(myDecks().length+1),land:'Flare Peaks',list:[]};bd.q=bd.q||'';bd.f=bd.f||'';
 $('gtitle').textContent=d?'Edit deck':'Build a deck';drawBuilder()}
function delDeck(d){ask(`Delete \x22${d.name}\x22? This can\x27t be undone.`,'Delete deck',()=>{store.set('goe-decks',myDecks().filter(x=>x.id!=d.id));if(opts.you==dkKey(d))opts.you='Ignar';if(opts.them==dkKey(d))opts.them=null;sfx('close');setupScreen()})}
function bcount(n){const e=bd.list.find(x=>x[0]==n);return e?e[1]:0}
function badd(n,k){const e=bd.list.find(x=>x[0]==n);const c=e?e[1]:0,nc=Math.max(0,Math.min(n=='Sprox'?4:2,c+k));if(nc==c){sfx('click',.3);return}
 if(k>0&&dkCount(bd)>=40){sfx('click',.3);return}
 if(e)e[1]=nc;else bd.list.push([n,nc]);bd.list=bd.list.filter(x=>x[1]>0);sfx(k>0?'pop':'tab',.5);drawBuilder()}
function drawBuilder(){const D=G.defs(),cont=dkCont(bd),n=dkCount(bd);
 const lands=Object.values(D).filter(x=>x.type=='Landscape');
 const P=pool(cont).filter(c=>(!bd.f||c.type==bd.f)&&(!bd.q||(c.name+' '+c.text+' '+c.abil).toLowerCase().includes(bd.q.toLowerCase())));
 const rows=bd.list.slice().sort((a,b)=>{const x=D[a[0]]||{},y=D[b[0]]||{};return KORD[x.type]-KORD[y.type]||x.stars-y.stars||a[0].localeCompare(b[0])});
 const gb=$('gbody'),sc=gb.querySelector('.gdbl')?gb.querySelector('.gdbl').scrollTop:0;
 gb.innerHTML=`<div class="gdb"><div class="gdbl"><div class="gdbf">
  <input class="gsel" id="gq" placeholder="Search cards" value="${esc(bd.q)}">
  ${['','Creature','Action','Ring','Perma','Attachment'].map(t=>`<button class="gbtn ${bd.f==t?'on':''}" data-f="${t}">${t?t+'s':'All'}</button>`).join('')}</div>
  <div class="gdbg">${P.map(c=>{const k=bcount(c.name);return `<div class="gdc ${k?'in':''}" data-n="${esc(c.name)}" title="${esc(c.name+(c.text?': '+c.text.replace(/(\d)★/g,'$1-Resource'):''))}"><div class="gc">${cardFace({name:c.name})}<span class="gcost">${c.stars}${orb(ORB[c.cont]||'share')}</span></div><div class="gdcb"><button class="gbtn" data-k="-1" aria-label="Remove one">−</button><b>${k}/${c.name=='Sprox'?4:2}</b><button class="gbtn" data-k="1" aria-label="Add one">+</button></div></div>`}).join('')||'<p class="gtip">No cards match.</p>'}</div></div>
 <div class="gdbr"><label class="gdlab">Deck name<input class="gsel" id="gdn" maxlength="28" value="${esc(bd.name)}"></label>
  <div class="gdlab">Landscape<div class="gdland">${lands.map(l=>`<button class="gbtn ${bd.land==l.name?'on':''}" data-land="${esc(l.name)}">${orb(ORB[l.cont])} ${esc(l.name)}</button>`).join('')}</div></div>
  <div class="gdcnt ${n==40?'ok':''}">${n}/40 cards <small>${n>40?'(take out '+(n-40)+')':n<40?'('+(40-n)+' more, up to 2 of each)':'(ready!)'}</small></div>
  <div class="gdlist">${rows.map(([nm,x])=>`<div class="gdrow"><span>${x}×</span><b title="${esc(nm)}">${esc(G.short(nm))}</b><i>${(D[nm]||{}).stars||0}${orb(ORB[(D[nm]||{}).cont]||'share')}</i><button class="gbtn" data-r="${esc(nm)}" aria-label="Remove one">−</button></div>`).join('')||'<p class="gtip">Click cards on the left to add them. Cards from your Landscape\x27s continent and Share cards can go in.</p>'}</div>
  <div class="gdbt"><button class="gbtn" id="gdfill">Start from the ${cont} starter</button><button class="gbtn" id="gdclr">Clear</button>
  ${myDecks().some(x=>x.id==bd.id)?'<button class="gbtn" id="gddel">Delete deck</button>':''}</div>
  <div class="gdbt"><button class="gbtn" id="gdback">Back</button><button class="gbtn big" id="gdsave">Save deck</button></div></div></div>`;
 gb.querySelector('.gdbl').scrollTop=sc;
 gb.querySelectorAll('.gdc').forEach(e=>{const nm=e.dataset.n;e.querySelector('.gc').onclick=()=>badd(nm,1);e.oncontextmenu=ev=>{ev.preventDefault();badd(nm,-1)};e.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>badd(nm,+b.dataset.k))});
 gb.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>badd(b.dataset.r,-1));
 gb.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{bd.f=b.dataset.f;sfx('tab');drawBuilder()});
 gb.querySelectorAll('[data-land]').forEach(b=>b.onclick=()=>{bd.land=b.dataset.land;const c=dkCont(bd);bd.list=bd.list.filter(([nm])=>{const x=D[nm];return x&&(x.cont==c||x.cont=='Share')});sfx('tab');drawBuilder()});
 const q=$('gq');q.oninput=()=>{bd.q=q.value;const pos=q.selectionStart;drawBuilder();const q2=$('gq');q2.focus();q2.setSelectionRange(pos,pos)};
 $('gdn').oninput=e=>{bd.name=e.target.value};
 $('gdfill').onclick=()=>{bd.list=JSON.parse(JSON.stringify(G.DECKS[cont].list)).map(([a,b])=>[a,Math.min(2,b)]);sfx('magic',.5);drawBuilder()};
 $('gdclr').onclick=()=>{bd.list=[];drawBuilder()};
 if($('gddel'))$('gddel').onclick=()=>delDeck(bd);
 $('gdback').onclick=setupScreen;
 $('gdsave').onclick=()=>{const L=myDecks(),o={id:bd.id,name:(bd.name||'My deck').trim().slice(0,28)||'My deck',land:bd.land,list:bd.list};const k=L.findIndex(x=>x.id==o.id);if(k>=0)L[k]=o;else L.push(o);store.set('goe-decks',L);if(dkOk(o))opts.you=dkKey(o);sfx('magic');setupScreen()}}
function setHints(v){hintsOn=v;store.set('goe-hints',v);sfx('tab')}
function replayList(){const L=store.get('goe-replays',[]);if(!L.length)return '';
 return `<h3 class="rs">Your last matches</h3><div class="grps">${L.map((r,k)=>`<div class="grpi"><span>${esc(r.you)} vs ${esc(r.them)} · ${esc(r.diff[0].toUpperCase()+r.diff.slice(1))} · <i class="${r.res==0?'w':r.res==1?'l':''}">${r.res==0?'Won':r.res==1?'Lost':'Draw'}</i><br><small style="color:#b9a888">${esc(new Date(r.when).toLocaleDateString(undefined,{month:'short',day:'numeric'}))} · ${r.acts.length} moves</small></span><button class="gbtn" data-rp="${k}">Watch replay</button></div>`).join('')}</div>`}
function start(){cutSeen=new Set();lastAct=null;pigClear();pig.turn=-1;pig.since=99;pig.n=0;rpStop();rp=null;regDecks();const seed=((Math.random()*4e9)>>>0)||7;const them=botDeck();const MO={rg:3,mode:'build',lhp:3,chartL:true,lk2:3,nocatch:true,nosetup:true,lc:true};S=G.newGame(Object.assign({you:opts.you,them,diff:opts.diff,seed},MO));S.human=1;rec={v:2,mo:MO,rg:S.rg,mode:'build',when:Date.now(),you:dname(opts.you),them:dname(them),yk:opts.you,tk:them,decks:{[opts.you]:G.DECKS[opts.you],[them]:G.DECKS[them]},diff:opts.diff,seed,acts:[]};seen.log=0;sel=null;mode=null;$('gnew').style.display='';
 $('gtitle').textContent=`${rec.you} vs ${rec.them} · ${opts.diff[0].toUpperCase()+opts.diff.slice(1)}`;
 board();sfx('open');render();if(S.phase=='main'&&S.act==1)setTimeout(()=>{if(S&&S.phase=='main'&&S.act==1&&!busy)aiLoop()},1400)}
function board(){$('gbody').innerHTML=`<div class="gmain" id="gmain"></div><div class="gside"><div class="ginfo" id="ginfo"></div><div class="gflags" id="gflags"></div><div class="gctl" id="gctl"></div><div class="glog" id="glog"></div>${S&&S.online?`<div class="mchat"><div id="mchatlog" class="gchat"></div><div class="gtog"><input id="mchatin" class="gsel" maxlength="120" placeholder="Chat..." style="flex:1;min-width:0"><button class="gbtn" id="mchatsend">Send</button></div></div>`:''}</div>`;if($('mchatsend')){$('mchatsend').onclick=mchatSend;$('mchatin').onkeydown=e=>{e.stopPropagation();if(e.key=='Enter')mchatSend()};mchatDraw()}}
// ---------------- drawing ----------------
const def=c=>G.defs()[c.name]||{};
const ICOB={'Wildfire':'hearth','Ashen Caldera':'caldera','Frostfang Spire':'peaks','Rimehorn Valley':'peaks','Frostbite':'snow','Blizzard':'snow','Cold Snap':'snow','Riptide':'wave','Ring of Rime':'ringrime','Moon Ring':'ringmoon','Pearl Bracelet':'bracelet','Rimefolk Lamplighter':'lantern','Rimefolk Hunter':'spear'};
const icoOf=(n,t,sub)=>ICOB[n]?`ox/md_${ICOB[n]}.png`:(ICON[t]||ICON.Action)(sub);
function cardFace(c,o){o=o||{};const d=def(c);let h='';
 if(d.img)h=`<img class="full" src="dbimg/${d.img}.png?v=4" alt="${esc(c.name)}">`;
 else{const art=d.art?`dbcut/${d.art}.png?v=4`:icoOf(c.name,d.type,d.role||d.cont);h=`<div class="gcf ${d.cont}"><b>${esc(G.short(c.name))}</b><img src="${art}" alt=""><i${(d.text||'').length>90?' class="lng"':''}>${esc(d.abil?d.abil+': ':'')}${orbT(d.text||'',ORB[d.cont])}</i></div>`}
 return h}
function creatureEl(i,c,lane){const rl=rp||seen.log>=S.log.length?null:S.ev.slice(-14).find(e=>e.k=='roll'&&e.o&&e.id==c.id&&!rollDone.has(e)),p=rl?rl.o[0]:G.pow(S,i,c),v=rl?rl.o[1]:G.remV(S,i,c),mv=rl?rl.o[2]:G.maxV(S,i,c);const fx=[];
 const chip=(src,t,lab,k)=>`<span class="gchip ${k}" title="${t}"><img src="${src}" alt="">${lab}</span>`;
 if(G.frosted(S,i,c))fx.push(chip('ox/ic_ice.png','Frosted','Frost','ice'));if(G.frozen(S,i,c))fx.push(chip('ic/ice.png','Frozen','Frozen','ice'));
 if(c.talisman)fx.push(chip('ox/sm_flame.png','Inferni Talisman','Talisman','fire'));if(c.bracelet)fx.push(chip('ox/sm_gem.png','Pearl Bracelet','Bracelet','gem'));
 const ice=G.frozen(S,i,c)?'<i class="gice z"></i>':G.frosted(S,i,c)?'<i class="gice"></i>':'';const dr=c.dmg>0?c.dmg/Math.max(1,mv):0,crk=dr>.66?3:dr>.33?2:dr>0?1:0,crack=crk?`<i class="gcrack c${crk}"></i>`:'';
 const pc=p>c.basePw?'up':p<c.basePw?'down':'',vc=c.dmg>0?'hurt':(mv>c.vg?'up':'');
 const cls=['gc',G.frozen(S,i,c)?'frozen':G.frosted(S,i,c)?'frost':''];
 if(sel&&sel.id==c.id)cls.push('sel');if(i==S.act&&i==0&&S.phase=='main'&&G.canAttack(S,0,c)&&!c.atk)cls.push('act');if(S.mode=='ready'&&c.atk)cls.push('spent');
 return `<div class="${cls.join(' ')}" data-id="${c.id}">${cardFace(c)}${ice}<div class="gfx">${fx.join('')}</div><div class="gbad"><span class="${pc}"><img src="ox/sm_sword.png" alt="">${p}</span><span class="${vc}"><img src="ox/sm_heart.png" alt="">${v}</span></div></div>`}
function slot(pl,k,label,i){const c=pl[k];return `<div class="gslot ${c?'full':''}" data-slot="${k}" data-side="${i}" title="${c?esc(c.name+': '+(def(c).text||'')):label}">${c?esc(G.short(c.name)):label}</div>`}
function head(i){const pl=S.p[i],k=ORB[(G.defs()[pl.land]||{}).cont]||'share';const hp=Math.max(0,pl.hp);
 return `<div class="ghead"><div class="gg gface" data-face="${i}"><img src="${helmSrc(who(i).helm)}" alt="">${esc(who(i).name)}<span class="ghp ${hp>=(pl.mhp||18)?'hpfull':''} el-${(G.defs()[pl.land]||{}).cont||'none'}" style="--seg:${100/(pl.mhp||18)}%"><i style="width:${Math.min(100,hp/(pl.mhp||18)*100)}%"><em class="t"></em><em class="f"></em></i><b>${hp}/${pl.mhp||18}</b></span></div>
 <span class="gst" title="Resources">${orb(k)}${pl.res}/9</span><span class="gst" title="Cards in deck"><img src="ox/sm_chest.png" alt="">${pl.deck.length}</span><span class="gst" title="Cards in hand"><img src="ic/card.png" alt="">${pl.hand.length}</span>
 ${slot(pl,'ring','Ring',i)}${slot(pl,'perma','Perma',i)}</div>`}
function landTag(i){const pl=S.p[i];if(rp)return null;if(i==0&&S.act==0&&!busy&&G.landReady(S,0))return['rdy'];if(i==0&&pl.rhA)return['arm'];return null}
function lanes(i){const pl=S.p[i];return `<div class="glanes"><button class="gland${landTag(i)?' '+landTag(i)[0]:''}" data-land="${i}" aria-label="${esc((i?'Their':'Your')+' Landscape: '+pl.land)}" title="${esc(pl.land+': '+(G.defs()[pl.land]||{}).text)}"><span class="gc">${cardFace({name:pl.land})}</span></button>${pl.lanes.map((c,l)=>`<div class="glane" data-lane="${l}" data-side="${i}">${c?creatureEl(i,c,l):(G.isOpen(S,i,l)?(S.mode=='build'?`empty<small class="glh">Lane damage ${'●'.repeat(S.lhp-S.p[i].lh[l])}${'○'.repeat(S.p[i].lh[l])}</small>`:'empty'):'<span class="gclosed">not built</span>')}${!S.need&&S.p[i].focus===l?'<b class="gfoc a"><img src="ox/sm_sword.png" alt=""> +100</b>':''}${!S.need&&S.p[i].dfocus===l?'<b class="gfoc d"><img src="ox/sm_shield.png" alt=""> +100</b>':''}</div>`).join('')}</div>`}
function zk(i){const d=G.defs()[S.p[i].land||'']||{};return d.cont=='Kronesis'||/Frost/.test(S.p[i].land||'')?'kr':'ig'}
function arenaSplit(){const A=$('garena');if(!A)return;const m=A.querySelector('.gmid');if(m)A.style.setProperty('--split',(m.offsetTop+m.offsetHeight/2)+'px');
 if(S&&S.phase=='main'&&S.act!==lastAct){const was=lastAct;lastAct=S.act;if(was!==null)turnBanner(S.act==0?'YOUR TURN':(S.online?'THEIR TURN':'OPPONENT\'S TURN'),zk(S.act))}}
let lastAct=null;
function snapMove(x0,y0,x1,y1,n,ex){const f=[];for(let i=0;i<=n;i++){const u=i/n,o={transform:`translate(${Math.round((x0+(x1-x0)*u)/4)*4}px,${Math.round((y0+(y1-y0)*u)/4)*4}px)`,easing:'steps(1,end)'};if(ex)Object.assign(o,ex(u));f.push(o)}return f}
function cineBars(ms){const W=document.querySelector('#gm .gwin');if(!W||calm())return;const mk=top=>{const b=document.createElement('i');b.style.cssText=`position:absolute;left:0;right:0;${top?'top':'bottom'}:0;height:11%;background:#000;z-index:9100;pointer-events:none`;W.appendChild(b);b.animate([{transform:`translateY(${top?-100:100}%)`},{transform:'none',offset:.15},{transform:'none',offset:.85},{transform:`translateY(${top?-100:100}%)`}],{duration:ms,easing:'steps(8)',fill:'forwards'});setTimeout(()=>b.remove(),ms+20)};mk(1);mk(0);
 const d=document.createElement('i');d.style.cssText='position:absolute;inset:0;background:#000;z-index:14;pointer-events:none';const A=document.getElementById('garena');(A||W).appendChild(d);d.animate([{opacity:0},{opacity:.55,offset:.15},{opacity:.55,offset:.8},{opacity:0}],{duration:ms,easing:'steps(6)',fill:'forwards'});setTimeout(()=>d.remove(),ms+20)}
function hitLight(el,big){if(!el||calm())return;const c=ctr(el),st=lastSt||3,n=st<=2?1:st<=4?2:3,cols=ECOL[lastEl]||ECOL.dust,m=big?1.3:1;
 [['#ffffff',0],[cols[1],70],[cols[2],140]].slice(0,n).forEach(([col,dl])=>PX.ring(c.x,c.y,12,110*m,col,300,dl,n>1?2:1));
 PX.spikes(c.x,c.y,8+n*5,14,(70+n*22)*m,['#ffffff',cols[1],cols[2]],290)}
function burstFx(bar,below,col,big){const W=document.querySelector('#gm .gwin');if(!W||!bar||calm())return;const wr=W.getBoundingClientRect(),br=bar.getBoundingClientRect(),k=zoomK(),sc=big?3:2,w=256*sc,h=160*sc,cx=(br.left-wr.left)/k+br.width/k/2,y=below?(br.bottom-wr.top)/k-2*sc:(br.top-wr.top)/k-h+2*sc;
 const e=document.createElement('i');e.style.cssText=`position:absolute;left:${g4(cx-w/2)}px;top:${g4(y)}px;width:${w}px;height:${h}px;z-index:9050;pointer-events:none;image-rendering:pixelated;background:url(arena/burst_${col}.png?v=3) 0 0/${w}px ${h*20}px;${below?'':'transform:scaleY(-1);'}`;W.appendChild(e);
 e.animate([{backgroundPosition:'0 0'},{backgroundPosition:`0 ${-h*20}px`}],{duration:big?1150:950,easing:'steps(20,end)',fill:'forwards'});setTimeout(()=>e.remove(),(big?1150:950)+30)}
function eruptFx(top,col,big){const W=document.querySelector('#gm .gwin');if(!W||calm())return;const h=big?288:192,sc=h/96,e=document.createElement('i');
 e.style.cssText=`position:absolute;left:0;right:0;${top?'top':'bottom'}:0;height:${h}px;z-index:9050;pointer-events:none;image-rendering:pixelated;background:url(arena/erupt_${col}.png) repeat-x 0 0/${256*sc}px ${960*sc}px;${top?'transform:scaleY(-1);':''}`;W.appendChild(e);
 e.animate([{backgroundPosition:`0 0`},{backgroundPosition:`${-64*sc}px ${-960*sc}px`}],{duration:big?900:700,easing:'steps(10,end)',fill:'forwards'});setTimeout(()=>e.remove(),(big?900:700)+30)}
function shockFx(col,x,y,dl,sc){const W=document.querySelector('#gm .gwin');if(!W||calm())return;setTimeout(()=>{try{MDFX.shock(W,x,y,col,140*(sc||2))}catch(_){}},dl||0)}
function winRain(W){const cs=['#ffffff','#fff3b0','#ffd24a','#ff8a1a'],ww=W.clientWidth,hh=W.clientHeight;for(let k=0;k<90;k++){const d=document.createElement('i'),sz=k%5==0?8:4,x=g4(Math.random()*ww),dl=Math.random()*1400,dur=900+Math.random()*900;d.style.cssText=`position:absolute;left:${x}px;top:-12px;width:${sz}px;height:${sz}px;background:${cs[k%4]};z-index:9140;pointer-events:none;opacity:0`;W.appendChild(d);
 const kf=[];for(let q=0;q<=10;q++){const u=q/10;kf.push({transform:`translate(${g4(Math.sin(u*6+k)*14)}px,${g4(u*(hh+24))}px)`,opacity:q==0?1:u>.85?0:1,easing:'steps(1,end)'})}d.animate(kf,{duration:dur,delay:dl,fill:'both'});setTimeout(()=>d.remove(),dl+dur+30)}}
function finale(el,i){const L=fxLayer(),W=document.querySelector('#gm .gwin');if(!L||!W||calm())return;cutHold=Math.max(cutHold,Date.now()+5600);cineBars(5200);
 const won=i==1,bar=el.querySelector('.ghp')||el,ig=(bar.className||'').includes('Ignar');
 // the beaten Guardian's health bar shatters
 setTimeout(()=>{bar.animate([{filter:'brightness(1)'},{filter:'brightness(3)',easing:'steps(1,end)'},{filter:'brightness(1.4)',offset:.5},{filter:'brightness(.5) grayscale(1)'}],{duration:500,fill:'forwards'})},650);
 // the field shakes apart: every creature on the losing side flashes
 setTimeout(()=>{document.querySelectorAll(`#gmain .glane[data-side="${i}"] [data-id]`).forEach((c,n)=>setTimeout(()=>{c.animate([{filter:'brightness(1)'},{filter:'brightness(2.6)',easing:'steps(1,end)'},{filter:'brightness(.4) grayscale(1)'}],{duration:300,fill:'forwards'});shake(c,8,300)},n*90))},900);
 // big result banner
 setTimeout(()=>{if(!won){deathBanner(W);return}try{overlay('gwhite',180,.7)}catch(_){}shake(arenaEl(),18,600);sfx('orbfin',.8,won?1:.7);setTimeout(()=>sfx(won?'placeA':'crunch2',.6,won?1.1:.6),120);
  const A0=arenaEl()||W,wr0=W.getBoundingClientRect(),ar0=A0.getBoundingClientRect(),k0=zoomK(),acx=(ar0.left-wr0.left)/k0+ar0.width/k0/2,acy=(ar0.top-wr0.top)/k0+ar0.height/k0/2,fs=Math.round(Math.max(30,Math.min(64,ar0.width/k0/15)));
  const col='#ffd24a',c2='#ff8a1a',pk=Math.max(2,Math.floor(ar0.width/k0/122));
  ['w1','w2'].forEach((q,j)=>setTimeout(()=>{const n=pxWord(W,q,acx,acy+(j?7:-7)*pk,pk,9200);n.animate([{transform:'scale(3)',opacity:0},{transform:'scale(1)',opacity:1,offset:.05},{transform:`translateY(${pk}px)`,offset:.07},{transform:'none',offset:.09},{transform:'none',opacity:1}],{duration:2300,easing:'steps(46)'});if(j){shake(arenaEl(),10,260);sfx('placeA',.5,.9)}setTimeout(()=>n.remove(),2300-j*200)},j*200));
  {const cx=acx,cy=acy;if(won){shockFx('gold',cx,cy,0,2);shockFx('gold',cx,cy,220,3);shockFx('blue',cx,cy,480,2);shockFx('gold',cx,cy,760,4);winRain(W)}else{shockFx('red',cx,cy,0,2);shockFx('red',cx,cy,300,3)}}
  const ac=ctr(W);[[0,'#ffffff'],[90,col],[180,c2],[300,'#ffffff']].slice(0,1).forEach(([dl,cc])=>{const ring=document.createElement('i');ring.style.cssText=`position:absolute;left:0;top:0;width:0;height:0;z-index:9150;pointer-events:none;box-sizing:border-box;border:0 solid ${cc};opacity:0`;W.appendChild(ring);
   const cx=acx,cy=acy;ring.animate(Array.from({length:10},(_,k)=>{const R=40+k*60;return{left:g4(cx-R*1.6)+'px',top:g4(cy-R*.7)+'px',width:g4(R*3.2)+'px',height:g4(R*1.4)+'px',borderWidth:(k<9?(k<4?12:6):0)+'px',opacity:k<9?1:0,easing:'steps(1,end)'}}),{duration:560,delay:dl,fill:'both'});setTimeout(()=>ring.remove(),dl+600)});
 },3000)}
// hand-cut words for losing, winning and the last hit: [width, height, picture], one picture pixel is k screen px
const PXW={"l1":[112,13,"iVBORw0KGgoAAAANSUhEUgAAAHAAAAANAgMAAAAMMgLHAAAADFBMVEUAAACcHBQAAAAAAAChzRoFAAAABHRSTlP//wAA0w5UhgAAATdJREFUeNpVzLFLAlEAgPHvnpc+hMAsE8LqsAZpiXAqbrhqjHAJCaeQ/gG3oOXhJC42NRVYUGg01NjUJbY5NLnUUGFTBCdRGV13DUbQb/uWT1NGuV3L97xwFd5Lj7vhtpjYqOWOi1vBvBZzlgdbs7r2ve7lAuZQ+ujZL9y00qv1hf25wLZ9OxrXvcbDSi8Q42PqNXtxF4yL+vjYW0CAfikBVOccxE4P7n3JpodEJDJIAKi4gB/pB02aiJALgGbCpI1nemQAKqguAhQAjuLJggEd1wC0RVzE78WPQgL4QjUV4NuEEJCYd4BG/+7YdJXmYDqA+NRDI43rM+tFFTq+bkcLEXd6+ErX9yzLocYMYSUwwgdrS0iqSJCQQgghUMowUqpshE7tUlJIIyk5RBWlLGkn/MmWDf75ARibZEhYAKOeAAAAAElFTkSuQmCC"],"l2":[84,13,"iVBORw0KGgoAAAANSUhEUgAAAFQAAAANAgMAAABKhKFtAAAADFBMVEUAAACcHBQAAAAAAAChzRoFAAAABHRSTlP//wAA0w5UhgAAAQZJREFUeNolxiFIA1EcwOHf+++Jj5vihqdJRNCwzaJ9wokMBgZXBKMOBDGZRLC8MrDZxOYhCGPJZFNPWRvW03hBBWXKGRxTxp3BL32qBU+F8PxogybQ2z3Z8aln5rONm1VbXEyLRdXbXsiOZC+ul9REXOmMF3T4zujb4cPa2ZavM0b2uPIiAoipTn0ipBgEzMDTXSg/JwiggzYCP/HvXc0qbBuAHF8INdxcV5PKMRawMQMyK6fJ5HDhvvP96Cy/5i/H8snsy5yAvkUDJg2iZEahAAGq+qOceNPlGKW1dvFi3CFPgBYlt1FZ9wBElPUjZ985aIal0I/A0DdilW/qPgD0zGbf+f8fZz5T3VODXgQAAAAASUVORK5CYII="],"w1":[116,13,"iVBORw0KGgoAAAANSUhEUgAAAHQAAAANAgMAAAAF2aK9AAAADFBMVEUAAADowDAAAAAAAABmwvYAAAAABHRSTlP//wAA0w5UhgAAATZJREFUeNptzK9LQ1EcQPFzvz7xMoO/ZhCGXobgolPjgmsaRBgiaBpisW1ZkMvSwzKTGEQtggyLCDbxIfsDBgPDMIjM5NA3kCl4ec+g0VM/cFRlz/jFr0wr2jfR5qR+Pkw8yGSxRiQ9vaWS+fBx1uuMqdujz+uuG5k/f43LjWbrdGf3OCs4Z96/h9yd0L5yvGFK3ePORIElZiJxMUAA2KoDOfiCp3jIbUdopEQAKgRgKoB4GABsnTpisEk8UDl4WSTKRawCVLFdRGM6OA2hJQX0ezgDqDwOASDWxKO/x29s3QJxwMCfsgj3lNugwoCuVSEuBPpWHgdPsl7spZrNZemN38wVGh8LUZCZ3iD9wQVGA3CWuEDQnKFBrWEQEcFPCxUq2oj1bVq0SevEzCW+1r6q8W/rNYAfzwVvkny6V5AAAAAASUVORK5CYII="],"w2":[84,13,"iVBORw0KGgoAAAANSUhEUgAAAFQAAAANAgMAAABKhKFtAAAADFBMVEUAAADowDAAAAAAAABmwvYAAAAABHRSTlP//wAA0w5UhgAAAP9JREFUeNolwb1Kw1AYgOH3fIk2nBQMaDaHoghpJ3+gU4V0VrCISmfRxQtwcTk4Fa8iONWKIl5AG7EgLm52UIS6SpEURVRC4uDzKBMcN4PBaQswhwcRX4bWrvV4u3C5ZsorOxebr547t7/4MX2+ah1dP+v7ZX1WL8+/VO98t/ogviUwGQ6JpRfvZcjsOzkOAqShPYKEPiDYcR+h8ZP83jQMtSkMgMcY4YoZb2SjUHUwkJAiwCjbiE0ueTzMSpg0LCBg97CBbi1BkZUUoPwktIpj9+ntc30pTsEuJoVvDAjQ3qpQgontEESIAkeblnSomLajAdH6RHX4N6gAZE0dAX+AU1EDXdzLMQAAAABJRU5ErkJggg=="],"f1":[81,21,"iVBORw0KGgoAAAANSUhEUgAAAFEAAAAVAgMAAABDKOrfAAAADFBMVEXw6NgAAAAAAAAAAACgVFTdAAAABHRSTlP//wAA0w5UhgAAAQBJREFUeNpV0D1u3EAMhuFnJrvNqplCarayW9t38LhN5WKukj6XyA1SKQqgG0S+gatcQgqgKilWgFLIcjYEAf7g40uC4cuguR+ah3p8Kev3Yhya/FPmnJ2f2hzar6Fts3P7OWLhYvDmFmIJZSzh8UdfsPZKyMSEVyyJ2SI5EGkyyYgOJCK/YEPuFhkLwmOPenzves1bvr5PROtwhHpyecn/CPYd19ywCY6ZtVv7/7VhCwsmkXqrC6GAbyIpv4Hn/ZQhctwhU91kXAZxZhfxxGwmdujWfu3VJsbOdHXDcv2LD59O1c1NdXt/+/Dn46nKp+quuvsdkyw5OoRDkpNnz/Jf5wxO6+nw0ZgAAAAASUVORK5CYII="],"f2":[73,21,"iVBORw0KGgoAAAANSUhEUgAAAEkAAAAVAgMAAAB3USvDAAAADFBMVEXEKBoAAAAAAAAAAABqmKtKAAAABHRSTlP//wAA0w5UhgAAAO5JREFUeNpVzy1y40AQhuFnJjIfIJE9gvcICzyGm9DxffYSuYGRI2AUGukQCc5iCQgZrFOlBZOfyltN+qu3q7vD/aDb9aFY+1CmsUzjVubHUTidjsIph1MOfyLeMFgYasUSyrTJLX23O2sVmoSRvNaB/I9IQnAd92USILKoNAkzorVva5bgoXpkH6wGolBmX9nT+d0bfCPS7c6f7dzORII31uGbB67VDftMZKUeuWBTveuAPuzOfatNhWaxWK2CK/Xfm8vrS/j9ePl7dzuNd5ef2zh/7tAkGo1Ac+hoD6TNoUu/nikPMWGPLMkpk/J/0YNOESwpOxsAAAAASUVORK5CYII="]};
function pxWord(W,id,x,y,k,z){const d=PXW[id],n=new Image();n.alt='';n.src='data:image/png;base64,'+d[2];n.style.cssText=`position:absolute;left:${Math.round(x-d[0]*k/2)}px;top:${Math.round(y-d[1]*k/2)}px;width:${d[0]*k}px;height:${d[1]*k}px;max-width:none;z-index:${z};pointer-events:none;image-rendering:pixelated`;W.appendChild(n);return n}
function deathBanner(W){const A0=arenaEl()||W,wr0=W.getBoundingClientRect(),ar0=A0.getBoundingClientRect(),k0=zoomK(),L=(ar0.left-wr0.left)/k0,T=(ar0.top-wr0.top)/k0,w=ar0.width/k0,h=ar0.height/k0,fs=Math.round(Math.max(30,Math.min(60,w/15)));
 sfx('orbfin',.7,.45);setTimeout(()=>sfx('crunch2',.35,.4),200);
 const dim=document.createElement('i');dim.style.cssText=`position:absolute;left:${L}px;top:${T}px;width:${w}px;height:${h}px;z-index:9140;pointer-events:none;background:#000`;W.appendChild(dim);
 dim.animate([{opacity:0},{opacity:.5,offset:.25},{opacity:.5,offset:.85},{opacity:0}],{duration:4000,easing:'ease-in-out',fill:'forwards'});
 const k=Math.max(2,Math.floor(w/122)),cx=L+w/2,cy=T+h/2,band=document.createElement('i'),bh=34*k;band.style.cssText=`position:absolute;left:${L}px;top:${Math.round(cy-bh/2)}px;width:${w}px;height:${bh}px;z-index:9150;pointer-events:none;background:#000`;W.appendChild(band);
 band.animate([{transform:'scaleY(0)'},{transform:'scaleY(1)',offset:.09},{transform:'scaleY(1)',offset:.93},{transform:'scaleY(0)'}],{duration:4000,easing:'steps(40)',fill:'forwards'});
 const t=['l1','l2'].map((q,j)=>{const n=pxWord(W,q,cx,cy+(j?7:-7)*k,k,9200);n.animate([{opacity:0},{opacity:0,offset:.1+j*.08},{opacity:1,offset:.26+j*.08},{opacity:1,offset:.86},{opacity:0,offset:.92},{opacity:0}],{duration:4000,easing:'steps(24)',fill:'forwards'});return n});
 setTimeout(()=>{dim.remove();band.remove();t.forEach(q=>q.remove())},4050)}
// hand-drawn pixel numbers: one flat colour, thin black line, no shadow. every pixel is 4 screen px like the hit effects
const PXD={'0':[0x1e,0x33,0x33,0x33,0x33,0x33,0x33,0x33,0x1e,6],'1':[0x6,0xe,0x1e,0x6,0x6,0x6,0x6,0x6,0xf,5],'2':[0x1e,0x33,0x23,0x3,0x6,0xc,0x19,0x33,0x3f,6],'3':[0x1e,0x33,0x23,0x6,0xe,0x3,0x23,0x33,0x1e,6],'4':[0xe,0x1e,0x36,0x26,0x66,0x7f,0x6,0x6,0xf,7],'5':[0x3f,0x33,0x31,0x3e,0x3,0x3,0x23,0x33,0x1e,6],'6':[0xe,0x18,0x30,0x3e,0x33,0x33,0x33,0x33,0x1e,6],'7':[0x3f,0x33,0x23,0x6,0x6,0xc,0xc,0x18,0x18,6],'8':[0x1e,0x33,0x33,0x33,0x1e,0x33,0x33,0x33,0x1e,6],'9':[0x1e,0x33,0x33,0x33,0x33,0x1f,0x3,0x6,0x1c,6],'+':[0x0,0x0,0xc,0xc,0x3f,0x3f,0xc,0xc,0x0,6],'−':[0,0,0,0,15,15,0,0,0,4]};
function pxNum(t,col,k){let w=2;for(const c of t)w+=(PXD[c][9]+(c=='−'?2:1))*k;w-=k;const h=9*k+2,o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');
 for(const p of[0,1]){let x=1;for(const c of t){const d=PXD[c],n=d[9];for(let y=0;y<9;y++)for(let q=0;q<n;q++)if(d[y]>>(n-1-q)&1){if(p){g.fillStyle=col;g.fillRect(x+q*k,1+y*k,k,k)}else{g.fillStyle='#000';g.fillRect(x+q*k-1,1+y*k,k+2,k);g.fillRect(x+q*k,y*k,k,k+2)}}x+=(n+(c=='−'?2:1))*k}}
 o.style.width=w*4+'px';o.style.height=h*4+'px';return o}
function guardFx(el,i,amt,st,final){st=st||3;const tier=st<=2?0:st<=4?1:2,W=document.querySelector('#gm .gwin');if(!W||!el||calm())return;const bar=el.querySelector('.ghp')||el,mine=i==0;
 const wr=W.getBoundingClientRect(),br=bar.getBoundingClientRect(),k=zoomK(),x=(br.left-wr.left)/k+br.width/k/2,y=i==1?(br.bottom-wr.top)/k+10:(br.top-wr.top)/k-10,kind=zk(1-i)=='kr'?'water':'fire';
 cutHold=Math.max(cutHold,Date.now()+(final?4200:1300+Math.min(5,st)*200));
 const pw=final?1:Math.max(0,Math.min(1,(st-1)/4));try{window.MDFX&&MDFX.play(W,x,y,kind,{final:!!final,scale:final?1.2:.85+.35*pw,power:pw})}catch(_){}
 if(tier==2||final){try{overlay('gwhite',140,.6)}catch(_){}shake(arenaEl(),final?20:16,final?900:560)}else shake(arenaEl(),4+st*2,260+st*40);
 // big damage number that hangs around like Master Duel
 const n=pxNum('−'+amt,kind=='water'?'#6cb8f0':'#e03a1c',final?4:tier==0?2:3);
 n.style.cssText+=`;position:absolute;left:${g4(x)}px;top:${g4(y+(mine?-60:70))}px;z-index:9070;pointer-events:none;image-rendering:pixelated;transform:translate(-50%,-50%)`;W.appendChild(n);
 const D=final?3800:2300;n.animate([{transform:'translate(-50%,-50%) scale(3)',opacity:0},{transform:'translate(-50%,-50%) scale(.9)',opacity:1,offset:.06},{transform:'translate(-50%,-50%) scale(1.06)',offset:.1},{transform:'translate(-50%,-50%) scale(1)',offset:.14},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.85},{transform:'translate(-50%,-58%) scale(1)',opacity:0}],{duration:D,easing:'steps(40)',fill:'forwards'});setTimeout(()=>n.remove(),D+20);
 if(!mine){sfx('orbfin',tier==2||final?.75:.5,tier==2||final?.95:1.15);setTimeout(()=>sfx('placeA',.3,1.3),90)}else sfx('crunch2',tier==2?.6:.45,.75);if(tier==2||final)setTimeout(()=>sfx('crunch2',.5,.6),60)}
function finalBanner(){const W=document.querySelector('#gm .gwin');if(!W||calm())return;const A=arenaEl()||W,a=ctr(A),D=1800,
 rW=W.getBoundingClientRect(),rA=A.getBoundingClientRect(),L=rA.left-rW.left,T=rA.top-rW.top,aw=rA.width,ah=rA.height,
 k=Math.max(2,Math.floor(aw*.86/159)),bh=Math.max(18,Math.round(ah*.14)),C=document.createElement('div');C.style.cssText=`position:absolute;left:${L}px;top:${T}px;width:${aw}px;height:${ah}px;overflow:hidden;pointer-events:none;z-index:9200`;W.appendChild(C);setTimeout(()=>C.remove(),D+50);
 const add=(css,z)=>{const e=document.createElement('i');e.style.cssText=`position:absolute;pointer-events:none;z-index:${z};`+css;C.appendChild(e);return e};
 // darken the board and close black bars in from top and bottom
 add(`left:0;top:0;width:${aw}px;height:${ah}px;background:#000`,1).animate([{opacity:0},{opacity:.5,offset:.1},{opacity:.5,offset:.88},{opacity:0}],{duration:D,easing:'steps(12)',fill:'forwards'});
 [0,1].forEach(j=>add(`left:0;top:${j?ah-bh:0}px;width:${aw}px;height:${bh}px;background:#000`,5).animate([{transform:`translateY(${j?bh:-bh}px)`},{transform:'none',offset:.08},{transform:'none',offset:.92},{transform:`translateY(${j?bh:-bh}px)`}],{duration:D,easing:'steps(16)',fill:'forwards'}));
 const w1=PXW.f1[0]*k,w2=PXW.f2[0]*k,gp=5*k,tot=w1+gp+w2,y=a.y-T,ax=a.x-L,X=[ax-tot/2+w1/2,ax+tot/2-w2/2],far=aw*.6,N=[];
 [['f1',0,-1,180],['f2',1,1,420]].forEach(([q,j,s,dl])=>setTimeout(()=>{const n=pxWord(C,q,X[j],y,k,10);N[j]=n;sfx('whoosh',.5,j?.8:.95);
  const mv=n.animate([{transform:`translateX(${s*far}px)`},{transform:'none'}],{duration:240,easing:'steps(8)'});
  n.animate([{opacity:1},{opacity:1,offset:.9},{opacity:0}],{duration:D-dl,easing:'steps(4)',fill:'forwards'});
  mv.onfinish=()=>{if(!j){shake(arenaEl(),6,140);sfx('clash',.4,1.25);return}
   // the clash: both words knock back a pixel step, steel rings out
   sfx('clash',.75,1);shake(arenaEl(),14,320);N.forEach((m,i)=>m&&m.animate([{transform:`translateX(${(i?1:-1)*k*3}px)`},{transform:'none'}],{duration:160,easing:'steps(3)'}))}},dl));}
function pxBanner(t,kr,W,H,BH,SL){const P=4,lw=Math.ceil(W/P),lh=Math.ceil(H/P),cv=document.createElement('canvas');cv.width=lw;cv.height=lh;const g=cv.getContext('2d');
 const pal=kr?['#040a24','#0c2a78','#1a54c8','#3a86f0','#9cd0ff']:['#1a0602','#6a1606','#b8380c','#f07a1a','#ffd27a'];
 const bh=BH||Math.round(lh*.42),slope=SL==null?-.1:SL,mid=lh/2;
 for(let x=0;x<lw;x++){const off=Math.round((x-lw/2)*slope),top=Math.round(mid-bh/2+off),bot=top+bh;
  for(let y=top;y<bot;y++){const d=Math.abs(y-(top+bh/2))/(bh/2);let c=d>.82?1:d>.55?2:d>.25?3:4;
   if(d>.48&&d<.62&&((x+y)&1))c=3; if(d>.75&&d<.9&&((x+y)&1))c=1;
   g.fillStyle=pal[c];g.fillRect(x,y,1,1)}
  g.fillStyle='#000';g.fillRect(x,top-2,1,2);g.fillRect(x,bot,1,2);g.fillStyle=pal[4];g.fillRect(x,top,1,1);g.fillRect(x,bot-1,1,1)}
 const mk=()=>{const c=document.createElement('canvas');c.width=lw;c.height=lh;c.style.cssText=`position:absolute;left:0;top:0;width:${lw*P}px;height:${lh*P}px;image-rendering:pixelated;pointer-events:none`;return c};
 const st=mk(),sg=st.getContext('2d');st.width=lw*2;st.style.width=lw*2*P+'px';
 for(let n=0;n<22;n++){const y0=Math.round(mid-bh/2+3+Math.random()*(bh-6)),x0=Math.floor(Math.random()*lw*2),len=6+Math.floor(Math.random()*26);sg.fillStyle=n%3?pal[4]:'#ffffff';for(let x=x0;x<x0+len;x++){const xx=x%(lw*2),off=Math.round((xx%lw-lw/2)*slope);sg.fillRect(xx,y0+off,1,1)}}
 const tx=mk(),g2=tx.getContext('2d');
 const tc=document.createElement('canvas'),fs=BH?Math.max(9,Math.min(14,Math.round(bh*.8))):Math.max(9,Math.min(18,Math.round(bh*.5)));tc.width=lw;tc.height=lh;const tg=tc.getContext('2d');tg.font=`700 ${fs}px Cinzel,Georgia,serif`;tg.textAlign='center';tg.textBaseline='middle';try{tg.letterSpacing=BH?'1px':'0px'}catch(e){};tg.fillStyle='#fff';tg.fillText(t,lw/2,mid+1);
 const td=tg.getImageData(0,0,lw,lh).data,on=(x,y)=>x>=0&&y>=0&&x<lw&&y<lh&&td[(y*lw+x)*4+3]>110;
 const ty0=Math.round(mid-fs/2),ty1=Math.round(mid+fs/2);
 for(let y=0;y<lh;y++)for(let x=0;x<lw;x++){if(on(x,y))continue;if(on(x-1,y-1)){g2.fillStyle='#000';g2.fillRect(x,y,1,1)}}
 for(let y=0;y<lh;y++)for(let x=0;x<lw;x++){if(on(x,y))continue;if(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)){g2.fillStyle='#000';g2.fillRect(x,y,1,1)}}
 for(let y=0;y<lh;y++)for(let x=0;x<lw;x++)if(on(x,y)){const f=(y-ty0)/Math.max(1,ty1-ty0);g2.fillStyle=f<.35?'#fff6c8':f<.7?'#ffd34a':'#e08a1a';g2.fillRect(x,y,1,1)}
 cv.style.cssText=`position:absolute;left:0;top:0;width:${lw*P}px;height:${lh*P}px;image-rendering:pixelated;pointer-events:none`;return {band:cv,streak:st,text:tx}}
function turnBanner(t,k){try{turnBanner0(t,k)}catch(e){cutBusy=false;const C=document.getElementById('gcut');if(C){C.style.display='none';C.innerHTML=''}}}
function turnBanner0(t,k){if(calm()||rp||cutBusy)return;const A=$('garena');if(!A)return;cutBusy=true;
 let C=document.getElementById('gcut');if(!C){C=document.createElement('div');C.id='gcut';document.body.appendChild(C)}
 C.innerHTML='';const r=A.getBoundingClientRect(),sp=parseFloat(A.style.getPropertyValue('--split'))||r.height/2,zk2=(r.height/A.offsetHeight)||1,H=136;
 Object.assign(C.style,{display:'block',pointerEvents:'none',left:Math.round(r.left)+'px',top:Math.round(r.top+sp*zk2-H/2)+'px',width:Math.round(r.width)+'px',height:H+'px'});
 const B=pxBanner(t,k=='kr',r.width,H,13,-.035);[B.band,B.streak,B.text].forEach(e=>C.appendChild(e));B.streak.style.opacity=0;
 const W=Math.round(r.width/4)*4,F={fill:'forwards'};sfx('whoosh',.4);
 B.band.animate([...snapMove(-W,0,16,0,6),...snapMove(16,0,0,0,2).slice(1)],{duration:240,...F});
 B.text.animate([...snapMove(W,0,-16,0,7),...snapMove(-16,0,0,0,2).slice(1)],{duration:280,delay:120,fill:'both'});
 setTimeout(()=>{B.streak.style.opacity=1;B.streak.animate(snapMove(0,0,-W,0,24),{duration:900,iterations:2,...F});sfx('tab',.35,.8)},250);
 setTimeout(()=>B.text.animate([{filter:'brightness(1)'},{filter:'brightness(1.6)',easing:'steps(1,end)'},{filter:'brightness(1)'}],{duration:240}),560);
 const t2=setTimeout(()=>{B.band.animate(snapMove(0,0,W,0,6),{duration:200,...F});B.streak.animate(snapMove(-W/2,0,W,0,6),{duration:200,...F});B.text.animate(snapMove(0,0,-W,0,6),{duration:200,...F});
  setTimeout(()=>{C.style.display='none';C.innerHTML='';C.style.pointerEvents='';cutBusy=false},220)},1050)}
function zbg(i){const k=zk(i);return k=='kr'?'background:linear-gradient(#06142ecc,#06142ebb),url(bg/kr4.jpg) center/cover':'background:linear-gradient(#2a0804cc,#2a0804bb),url(bg/ig6.jpg) center/cover'}
function render(){if(!S)return;const me=S.p[0];
 const prompt=rp?rpPrompt():S.phase=='setup'?'Free setup: pick a 1★ creature from your hand, then an empty lane. Up to three.':S.phase=='over'?'':S.need?(S.need.kind=='atk'?'Secretly pick your STRIKE lane (+100 Power when attacking from it).':'They are about to attack! Secretly pick your GUARD lane (+100 Vigor there).'):S.act==0?(mode=='move'?'Pick an empty lane to move to.':mode=='build'?'Pick which lane to build.':'Your turn.'):S.online?'Your friend is taking their turn...':'Opponent is thinking...';
 $('gmain').innerHTML=`${rp?`<div class="gohand">${S.p[1].hand.map(c=>`<div class="gc" title="${esc(c.name)}">${cardFace(c)}</div>`).join('')}</div>`:''}<div class="garena" id="garena"><div class="gfloor ${zk(1)} far"></div>${zk(0)!=zk(1)?`<div class="gfloorw"><div class="gfloor ${zk(0)} near"></div></div><div class="gseam"><i></i><i></i></div>`:''}<div class="gzone opp ${zk(1)}">${head(1)}${lanes(1)}</div><div class="gmid"><span>${orbT(prompt,orbK(0))}</span></div><div class="gzone me ${zk(0)}">${lanes(0)}${head(0)}</div></div><div class="ghand" id="ghand"><div class="ghcards">${me.hand.map((c,hi)=>{const cs=G.cost(S,0,c);const dim=S.phase=='main'&&(cs>me.res||me.plays>=2);
  const hn=me.hand.length,hm=hi-(hn-1)/2;return `<div class="gcard" style="--fr:${Math.max(-10,Math.min(10,hm*2.2)).toFixed(1)}deg;--fy:${Math.round(Math.min(14,hm*hm*1.1))}px;--sw:${(hi*-0.37).toFixed(2)}s"><div class="gc ${sel&&sel.id==c.id?'sel':''} ${dim?'dim':''}" data-hid="${c.id}">${cardFace(c)}<span class="gcost">${cs}${orb(ORB[def(c).cont]||'share')}</span></div></div>`}).join('')||'<span class="gtip">No cards in hand.</span>'}</div><div class="gdeck" id="gdeck" title="Your deck">${me.deck.length?'<i></i><i></i><i></i>':''}<b>${me.deck.length}</b></div></div>`;
 // flags + controls
 const pl=me,my=S.act==0&&S.phase=='main';
 $('gflags').innerHTML=S.phase=='main'?`<span class="${pl.plays>=2?'used':'ok'}">Cards ${pl.plays}/2</span>${S.mode=='ready'?'':`<span class="${pl.attacked?'used':'ok'}">Attack</span>`}<span class="${pl.moved?'used':'ok'}">Move</span><span class="${pl.sold?'used':'ok'}">Sell</span><span class="${my&&G.landReady(S,0)?'ok':'used'}">Landscape</span>`:'';
 const L=my?G.legal(S):[];
 if(rp){rpControls();info();flushLog();return}
 $('gctl').innerHTML=S.need?[0,1,2].map(l=>`<button class="gbtn big gfp" data-fl="${l}"><img src="ox/${S.need.kind=='atk'?'ic_sword':'ic_shield'}.png" alt="" style="width:16px;height:16px;image-rendering:pixelated;vertical-align:-3px"> Lane ${l+1}</button>`).join(''):S.phase=='setup'?(S.act==0?`${G.legal(S).some(x=>x.t=='mull')?'<button class="gbtn big" id="gmull" title="Shuffle your hand back and draw a new one. Only once, and only before you place anything.">Mulligan: new hand</button>':''}<button class="gbtn big" id="gdone">Done, start the match</button>`:`<div class="gtip">Your friend is placing their free creatures...</div>`):S.phase=='main'?`${my&&L.some(x=>x.t=='mull')?'<button class="gbtn" id="gmull" title="Shuffle your hand back into your deck and draw the same number. Once per match, any time on your turn."><img class="gico" src="ic/card.png" alt="">Mulligan</button>':''}<button class="gbtn big" id="gend" ${my?'':'disabled'}><img class="gico" src="ox/ic_sword.png" alt="">End turn</button>`:`<button class="gbtn big" id="gagain">Play again</button><button class="gbtn big" id="gwatch">Watch replay</button>`;
 if(S.phase=='main'&&my&&L.some(a=>a.t=='build'))$('gctl').insertAdjacentHTML('afterbegin',`<button class="gbtn" id="gbld" title="Build a new lane for ${G.laneCost(S,0)} Resources"><img class="gico" src="ox/ic_coins.png" alt="">${mode=='build'?'Cancel':'Build lane <small>'+G.laneCost(S,0)+'</small>'+orb(ORB[opts.you]||'fire')}</button>`);
 if(S.phase!='over'&&!S.online)$('gctl').insertAdjacentHTML('beforeend',`<button class="gbtn" id="ghtog" title="Every now and then Mermus the pigeon drops a hint scroll"><img class="gico" src="ox/pigeon0.png" alt="">Hints: ${hintsOn?'On':'Off'}</button>`);
 if($('ghtog'))$('ghtog').onclick=()=>{setHints(!hintsOn);if(!hintsOn)pigClear();render()};
 if(!$('gmlog'))$('gctl').insertAdjacentHTML('beforeend',`<button class="gbtn" id="gmlog" title="Turn info and match log"><img class="gico" src="ox/hint_scroll.png" alt="">Log</button>`);$('gmlog').onclick=()=>{const m=document.getElementById('gm');m.classList.toggle('glogon');sfx('tab')};
 if($('gwatch'))$('gwatch').onclick=()=>watch(rec);
 $('gctl').querySelectorAll('[data-fl]').forEach(b=>b.onclick=()=>{const n0=S.ev.length;run({t:'focus',lane:+b.dataset.fl});sfx('tab');render();fx(n0);if(S.phase=='main'&&S.act==1&&!busy)aiLoop()});
 if($('gbld'))$('gbld').onclick=()=>{sel=null;const B=G.legal(S).filter(a=>a.t=='build');if(mode=='build'){mode=null;render();return}if(B.length==1){mode=null;doAct(B[0]);return}mode='build';sfx('tab');render()};
 if($('gdone'))$('gdone').onclick=()=>{sel=null;doAct({t:'setupDone'})};
 if($('gmull'))$('gmull').onclick=()=>{sel=null;dealSeen=new Set();doAct({t:'mull'})};
 if(S.phase=='main'&&S.act==0&&!S.online&&!S.guest&&!rp&&!S._mAsk&&L0mull()){S._mAsk=1;const SS=S;setTimeout(()=>{if(S!==SS||!L0mull())return;askSure('Your opening hand','Keep these cards, or shuffle them back into your deck and draw a new hand? You get one mulligan per match, and you can also use it later on your turn.',()=>{},{sure:false,yes:'Keep hand',no:'Mulligan',onNo:()=>{if(S===SS&&L0mull()){sel=null;dealSeen=new Set();doAct({t:'mull'})}}})},1700)}
 if($('gend'))$('gend').onclick=()=>{sel=null;mode=null;doAct({t:'end'})};
 if($('gagain'))$('gagain').onclick=setupScreen;
 info();highlight();showHint();pigCheck();flushLog();
 if(S.phase=='over'){if(S._fin==null){if(S.ev.slice(-12).some(q=>q.k=='face'))S._fin=Date.now()+7000;else if(S.winner==0||S.winner==1){const li=1-S.winner;S._fin=Date.now()+7600;setTimeout(()=>{try{const el=document.querySelector(`#gm .gface[data-face="${li}"]`);if(!el)return;const W=document.querySelector('#gm .gwin'),bar=el.querySelector('.ghp')||el;if(W&&window.MDFX&&!calm()){const wr=W.getBoundingClientRect(),br=bar.getBoundingClientRect(),k=zoomK();MDFX.play(W,(br.left-wr.left)/k+br.width/k/2,li==1?(br.bottom-wr.top)/k+10:(br.top-wr.top)/k-10,zk(1-li)=='kr'?'water':'fire',{final:true,scale:1.2,power:1});overlay('gwhite',140,.6);shake(arenaEl(),20,900)}sfx('orbfin',.8,.8);finale(el,li)}catch(_){}},500)}else S._fin=0}if(Date.now()<S._fin){const SS=S;clearTimeout(window._finT);window._finT=setTimeout(()=>{if(S===SS&&S.phase=='over'&&!document.querySelector('#gm .gover'))overScreen()},S._fin-Date.now()+40)}else if(!document.querySelector('#gm .gover'))overScreen()}
 wire()}
function L0mull(){try{return S&&S.act==0&&G.legal(S).some(x=>x.t=='mull')}catch(e){return false}}
function askSure(title,txt,yes,o){o=o||{};const W=document.querySelector('#gm .gwin');if(!W||W.querySelector('.gask'))return;sfx('tab',.4);
 const d=document.createElement('div');d.className='gask';d.innerHTML=`<div class="panel"><h3 class="rs">${esc(title)}</h3><p style="margin:0;color:#e8d8b8">${esc(txt)}</p>${o.sure===false?'':'<p style="margin:0;color:#ffd24a">Are you sure?</p>'}<div style="display:flex;gap:8px"><button class="gbtn big" data-y>${esc(o.yes||'Yes')}</button><button class="gbtn big" data-n>${esc(o.no||'No')}</button></div></div>`;W.appendChild(d);
 const close=()=>{d.remove();document.removeEventListener('keydown',kb,true)},kb=e=>{if(e.key=='Escape'){e.stopPropagation();close()}else if(e.key=='Enter'){e.stopPropagation();e.preventDefault();close();yes()}};document.addEventListener('keydown',kb,true);
 d.querySelector('[data-y]').onclick=()=>{close();yes()};d.querySelector('[data-n]').onclick=()=>{close();sfx('click');o.onNo&&o.onNo()};d.onclick=e=>{if(e.target===d){close();sfx('click');o.onNo&&o.onNo()}};
 d.querySelector('.panel').animate([{transform:'scale(.85)',opacity:0},{transform:'scale(1.03)',opacity:1,offset:.6},{transform:'scale(1)'}],{duration:220,easing:'steps(6)'})}
function overScreen(){const w=S.winner;const d=document.createElement('div');d.className='gover';
 d.innerHTML=`<div class="panel"><h3 class="rs">${w==0?'Victory!':w==1?'Defeated':'Draw'}</h3><p style="margin:0;color:#e8d8b8">${w==0?'Their Guardian has fallen.':w==1?'Your Guardian has fallen.':'Nobody wins this one.'}</p><div style="display:flex;gap:8px"><button class="gbtn big" id="gre">Rematch</button><button class="gbtn big" id="gset">Change deck or difficulty</button></div><button class="gbtn" id="grw">Watch the replay</button></div>`;
 $('gmain').appendChild(d);$('gre').onclick=start;$('gset').onclick=setupScreen;$('grw').onclick=()=>watch(rec);sfx(w==0?'magic':'close')}
function flushLog(){const box=$('glog');if(!box)return;if(!seen.log)rollOK=0;for(;seen.log<S.log.length;seen.log++){const e=S.log[seen.log];if(!rp&&seen.log>=rollOK&&/roll(s|ed) a \d/.test(e.t)){if(!rollT)rollT=setTimeout(rollOpen,7000);break}const p=document.createElement('p');p.className=e.k;p.innerHTML=orbT(e.t,e.k=='t'?orbK(0):e.k=='o'?orbK(1):'share');box.appendChild(p)}while(box.children.length>120)box.firstChild.remove();box.scrollTop=box.scrollHeight}
// ---------------- selection + targets ----------------
function actsFor(){if(!S||S.act!=0||busy||rp)return[];const L=G.legal(S);if(mode=='build')return L.filter(a=>a.t=='build');if(!sel)return[];
 if(S.phase=='setup')return L.filter(a=>a.t=='setup'&&a.card==sel.id);
 if(mode=='move')return L.filter(a=>a.t=='move'&&a.c==sel.id);
 if(sel.kind=='hand')return L.filter(a=>a.t=='play'&&a.card==sel.id);return[]}
function highlight(){const A=actsFor();const q=s=>$('gmain').querySelector(s);
 A.forEach(a=>{if(a.t=='setup'||a.t=='move'||a.t=='build'){const e=q(`.glane[data-side="0"][data-lane="${a.lane}"]`);e&&e.classList.add('tg');return}
  if(a.lane!=null){const own=S.p[0].lanes[a.lane];const e=own?q(`[data-id="${own.id}"]`):q(`.glane[data-side="0"][data-lane="${a.lane}"]`);e&&e.classList.add('tg')}
  else if(a.tgt!=null){const e=q(`[data-id="${a.tgt}"]`);e&&e.classList.add('tg')}
  else if(a.ring){const e=q(`.gslot[data-slot="ring"][data-side="1"]`);e&&e.classList.add('tg')}})}
function info(){try{$('ginfo').classList.remove('lnd')}catch(e){}const box=$('ginfo');if(!box)return;
 if(rp){const f=rp.frames[rp.k];box.innerHTML=`<h4>Replay</h4>${esc(rp.r.you)} vs ${esc(rp.r.them)} on ${esc(rp.r.diff)}. Their hand is shown at the top. Use the buttons, or the arrow keys and space bar.${f.say?`<div class="sub" style="margin-top:6px">Last move: ${esc(f.say)}</div>`:''}`;return}
 if(!sel){box.innerHTML=S.phase=='setup'?`<h4>Setting up</h4>Place up to three 1${orbT('★',orbK(0))} creatures from your hand into your lanes for free, then press Done.`:S.phase=='main'&&S.act==0?`<h4>Your turn</h4>Pick a card in your hand to play it, or one of your creatures to attack, move or sell it. Glowing spots show where you can play.`:`<h4>${S.phase=='over'?'Match over':'Opponent\x27s turn'}</h4>Watch the chat log below.`;return}
 const [side,c]=sel.kind=='hand'?[0,S.p[0].hand.find(x=>x.id==sel.id)]:G.byId(S,sel.id);if(!c){sel=null;return info()}
 const d=def(c);const A=actsFor();const L=S.phase=='main'&&S.act==0?G.legal(S):[];
 let stats=d.type=='Creature'?(sel.kind=='hand'?`${d.pw==null?'?':c.pw} Power · ${c.vg} Vigor`:`${G.pow(S,side,c)} Power · ${G.remV(S,side,c)}/${G.maxV(S,side,c)} Vigor`):'';
 let h=`<h4>${esc(G.short(c.name))}</h4><div class="sub">${esc(d.cont)} ${esc(d.type)}${d.role?' · '+d.role:''} · ${G.cost(S,0,c)}${orbT('★',ORB[d.cont])}${stats?' · '+stats:''}</div>${d.abil?`<b>${esc(d.abil)}:</b> `:''}${orbT(d.text||'No ability.',ORB[d.cont])}`;
 if(sel.kind=='board'&&side==1){const t=null;h+=`<div class="gtip">Enemy creature.</div>`}
 const bt=[];
 if(sel.kind=='hand'&&S.phase=='main'&&S.act==0&&!sel.menu){
  if(A.length&&A.every(a=>a.lane==null&&a.tgt==null&&!a.ring))A.forEach((a,k)=>bt.push(`<button class="gbtn" data-a="${k}">Play${a.label?': '+esc(a.label):''}</button>`));
  else if(A.length)h+=`<div class="gtip">Pick a glowing spot to play it.</div>`;
  else h+=`<div class="gtip">${G.cost(S,0,c)>S.p[0].res?'Not enough Resources.':S.p[0].plays>=2?'You already played 2 cards this turn.':'Nothing to use it on right now.'}</div>`;
  const s=L.find(a=>a.t=='sell'&&a.card==c.id&&!a.board);if(s)bt.push(`<button class="gbtn" data-sell="hand">Sell for 1 Resource</button>`)}
 if(sel.kind=='board'&&side==0&&S.phase=='main'&&S.act==0){const at=L.find(a=>a.t=='attack'&&a.c==c.id);
  if(at){const t=G.targetOf(S,0,c);const p=G.pow(S,0,c,t,true);bt.push(`<button class="gbtn" id="gatk">Attack ${t?esc(G.short(t.name))+' ('+p+')':'their Guardian (−'+G.chart(p)+')'}</button>`);if(c.name=='Pale Eel')S.p[1].lanes.forEach((x,l)=>{if(x&&x!==t&&L.some(q=>q.t=='attack'&&q.c==c.id&&q.aim==l))bt.push(`<button class="gbtn" data-aim="${l}">Slither: attack ${esc(G.short(x.name))} (${G.pow(S,0,c,x,true)})</button>`)});if(L.some(a=>a.t=='attack'&&a.raze&&a.c==c.id))bt.push(`<button class="gbtn" id="graze">Attack their empty lane (+${G.chart(G.pow(S,0,c,null,true))} damage)</button>`)}
  else h+=`<div class="gtip">${S.p[0].attacked?'You already attacked this turn.':S.first==0&&S.p[0].T==1?'No attacks on your first turn.':G.frozen(S,0,c)?'Frozen: it can\x27t attack this turn.':c.name=='Sleeping Spark'&&!c.woke?'It can\x27t attack until it\x27s been attacked.':''}</div>`;
  if(L.some(a=>a.t=='move'&&a.c==c.id))bt.push(`<button class="gbtn" id="gmove">${mode=='move'?'Cancel move':'Move'}</button>`);
  if(L.some(a=>a.t=='sell'&&a.card==c.id))bt.push(`<button class="gbtn" data-sell="board">Sell for 1${c.role=='Attacker'&&c.stars>=3?' (−1 Health)':''}</button>`)}
 if(sel.menu){h+=`<div class="gtip">Choose one:</div>`;sel.menu.forEach((a,k)=>bt.push(`<button class="gbtn" data-m="${k}">${esc(a.label||'Play')}</button>`))}
 const tipRe=/<div class="gtip">[\s\S]*?<\/div>/g;const tips=(h.match(tipRe)||[]).filter(t=>!/>\s*<\/div>$/.test(t)&&!/Enemy creature/.test(t));
 box.innerHTML=h.replace(tipRe,'');
 const old=document.querySelector('.gpop');if(old)old.remove();
 let pop=box;
 if(bt.length||tips.length){const gm=$('gmain'),el=sel.at?gm.querySelector(`.glane[data-side="${sel.at[0]}"][data-lane="${sel.at[1]}"]`):gm.querySelector(sel.kind=='hand'?`[data-hid="${c.id}"]`:`[data-id="${c.id}"]`);
  if(el){pop=document.createElement('div');pop.className='gpop';
   pop.innerHTML=`<div class="gph"><b>${esc(G.short(c.name))}</b><button class="gpx" aria-label="Close">✕</button></div>${tips.join('')}${bt.join('')}`;gm.appendChild(pop);
   const er=el.getBoundingClientRect(),mr=gm.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
   let x=er.left-mr.left+gm.scrollLeft+er.width/2-pw/2,y=sel.kind=='hand'&&!sel.at?er.top-mr.top+gm.scrollTop-ph-6:er.top-mr.top+gm.scrollTop+Math.max(4,(er.height-ph)/2);
   x=Math.max(4,Math.min(x,gm.scrollWidth-pw-4));y=Math.max(gm.scrollTop+4,y);pop.style.left=x+'px';pop.style.top=y+'px';
   pop.querySelector('.gpx').onclick=()=>{sel=null;mode=null;render()}}
  else box.innerHTML+=(tips.join(''))+(bt.length?`<div class="bt">${bt.join('')}</div>`:'')}
 pop.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=A[+b.dataset.a];sel=null;doAct(a)});
 pop.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const a=sel.menu[+b.dataset.m];sel=null;doAct(a)});
 pop.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{const id=c.id,bd=b.dataset.sell=='board';sel=null;mode=null;doAct(bd?{t:'sell',card:id,board:1}:{t:'sell',card:id})});
 if($('gatk'))$('gatk').onclick=()=>{const id=c.id;sel=null;mode=null;doAct({t:'attack',c:id})};document.querySelectorAll('#gm [data-aim]').forEach(b=>b.onclick=()=>{const id=c.id,am=+b.dataset.aim;sel=null;mode=null;doAct({t:'attack',c:id,aim:am})});if($('graze'))$('graze').onclick=()=>{const id=c.id;sel=null;mode=null;doAct({t:'attack',c:id,raze:1})};
 if($('gmove'))$('gmove').onclick=()=>{mode=mode=='move'?null:'move';render()}}
function wire(){const m=$('gmain');if(rp)return;
 m.querySelectorAll('[data-hid]').forEach(e=>e.onclick=()=>{const id=+e.dataset.hid;mode=null;sel=sel&&sel.id==id&&!sel.menu?null:{kind:'hand',id};sfx('tab');render()});
 m.querySelectorAll('.glane').forEach(e=>e.onclick=ev=>{const side=+e.dataset.side,l=+e.dataset.lane;const cEl=ev.target.closest('[data-id]');
  const A=actsFor();
  // clicking a glowing target
  let hits=[];
  if(cEl){const id=+cEl.dataset.id;hits=A.filter(a=>a.tgt==id||(side==0&&a.lane==l&&S.p[0].lanes[l]&&S.p[0].lanes[l].id==id&&a.tgt==null))}
  else if(side==0)hits=A.filter(a=>(a.t=='setup'||a.t=='move'||a.t=='play'||a.t=='build')&&a.lane==l);
  if(hits.length==1){sel=null;mode=null;doAct(hits[0]);return}
  if(hits.length>1){sel=Object.assign({},sel,{menu:hits,at:[side,l]});sfx('tab');render();return}
  if(cEl){const id=+cEl.dataset.id;mode=null;sel=sel&&sel.id==id?null:{kind:'board',id};sfx('tab');render()}});
 m.querySelectorAll('.gland').forEach(e=>e.onclick=()=>{const n=S.p[+e.dataset.land].land;sel=null;if(e.dataset.land=='0'&&!rp&&!busy&&S.act==0&&G.landReady(S,0)){if(n=='Flare Peaks'){render();askSure('Use Flare Peaks?','You lose 1 Health to gain 1 Resource this turn.',()=>doAct({t:'flare'}));}else doAct({t:'land'})}else render();const b=$('ginfo');if(b)b.classList.add('lnd'),b.innerHTML=`<h4>${esc(n)}</h4><small>${+e.dataset.land?'Their':'Your'} Landscape</small><br>${esc((G.defs()[n]||{}).text||'').replace(' PASSIVE:','<br><b>PASSIVE:</b>').replace('START:','<b>START:</b>')}`});
 m.querySelectorAll('.gslot[data-slot]').forEach(e=>e.onclick=()=>{const A=actsFor().filter(a=>a.ring&&e.dataset.side=='1'&&e.dataset.slot=='ring');if(A.length){sel=null;doAct(A[0])}})}
// ---------------- running actions ----------------
function run(a){if(rec&&!rp)rec.acts.push([a,S.seed]);G.apply(S,a);if(S.phase=='over'&&rec&&!rec.saved){rec.saved=1;rec.res=S.winner;const L=store.get('goe-replays',[]);L.unshift(Object.assign({},rec,{saved:undefined}));store.set('goe-replays',L.slice(0,5))}}
function doAct(a){if(!S||busy||rp)return;if(S.guest){if(S.act!=0&&a.t!='setupDone')return;hintOpen=false;sel=null;mode=null;busy=true;netSend({t:'act',a});return}hintOpen=false;const nt=$('gnote2');if(nt)nt.remove();const n0=S.ev.length;run(a);render();fx(n0);
 if(S.online){netSync();return}
 if(S.phase=='main'&&S.act==1)aiLoop()}
// ---------------- battle effects ----------------
const ECOL={fire:['#fff1a8','#ffb02a','#ff6a1a','#c42a0a'],spark:['#fffde0','#ffe94a','#ffd000','#ffffff'],ice:['#ffffff','#d8f4ff','#8fd3ff','#4aa8e8'],sea:['#e8fbff','#7fd8ff','#2a9ad8','#0d5a9a'],arcane:['#f4d8ff','#c08aff','#8a4ad8','#5a2a9a'],dust:['#e8d8b8','#b9a888','#8a7a62','#5a4e3c'],blood:['#ffffff','#ffd0c0','#ff5a3a','#a01010']};
const calm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
let lastRects={},handRects={},placeA={};
function placeAnim(id,el,kf,o){placeA[id]={kf,o,t0:performance.now(),z:el.style.zIndex};return el.animate(kf,o)}
function placeResume(){const now=performance.now();for(const id in placeA){const a=placeA[id],el=now-a.t0;if(el>=a.o.duration){delete placeA[id];continue}const n=document.querySelector(`#gmain [data-id="${id}"]`);if(!n||n.getAnimations().length)continue;if(a.z){n.style.zIndex=a.z;n.style.position='relative';setTimeout(()=>{n.style.zIndex=''},a.o.duration-el+20)}n.animate(a.kf,Object.assign({},a.o,{delay:-el}))}}const _render0=render;render=function(){const keep=[...document.querySelectorAll('#gmain .gkeep')].map(n=>{const p=n.parentElement;return{n,sel:p&&p.classList.contains('glane')?`.glane[data-side="${p.dataset.side}"][data-lane="${p.dataset.lane}"]`:'#garena'}});{const g=$('gm');if(g)g.style.setProperty('--ad',(-Math.round(performance.now()))+'ms')}const pr={},ph={};document.querySelectorAll('#gmain [data-id]').forEach(e=>{pr[e.dataset.id]=e.getBoundingClientRect()});document.querySelectorAll('#ghand [data-hid]').forEach(e=>{ph[e.dataset.hid]=e.getBoundingClientRect()});_render0();keep.forEach(k=>{const t=document.querySelector('#gmain '+k.sel);if(t&&!k.n.isConnected)t.appendChild(k.n)});lastRects=pr;handRects=Object.assign(handRects,ph);try{const hc=document.querySelector('#ghand .ghcards'),cs=hc&&hc.querySelectorAll('.gcard');if(cs&&cs.length>1){const cw=cs[0].offsetWidth,av=hc.clientWidth-12,need=cs.length*cw+(cs.length-1)*6;hc.style.setProperty('--ov',need>av?Math.floor((av-cs.length*cw)/(cs.length-1))-6+'px':'0px')}}catch(e){}try{arenaSplit()}catch(e){};try{dealIn()}catch(e){};try{placeResume()}catch(e){};try{applyStreak()}catch(e){}};

const CUTS=new Set(['shrimp','paleuni','mimic','kraken','unicuda','rimescout','rimeprot','leviathan','babydrake','beetle','bellowdrake','cinder','evolved','forcy','frocrabula','fruladin','frusk','icyscrub','katunk','kraken','kronch','mermada','mimic','paleuni','phoenix','phoenixbaby','queen','rhoneus','rimehornram','rotan','shrimp','sleeping','sparky','talisman','traptrap','troxbaby','troxteen','tunk','unicuda','sprox','sproximus','sproxymoron','cinderdrake']);
let cutBusy=false,cutDmg=null,cutSlam=false;
let cutSeen=new Set(),cutHold=0;function cutMode(){return store.get('goe-cuts','all')}
function sfxLat(){try{return window.SFXLAT?window.SFXLAT():0}catch(e){return 0}}
function cutIn(nm,mode,who){if(calm()||cutBusy)return;const cm=cutMode();if(cm=='off')return;if(cm=='first'){const kk=nm+'|'+mode;if(cutSeen.has(kk))return;cutSeen.add(kk)}const cd=(window.CARDS||[]).find(c=>c.n==nm);if(!cd)return;const A=$('garena');if(!A)return;
 cutBusy=true;cutDmg=null;cutSlam=false;let C=document.getElementById('gcut');if(!C){C=document.createElement('div');C.id='gcut';document.body.appendChild(C)}C.style.pointerEvents='auto';C.style.cursor='default';
 const kr=cd.c=='Kronesis',hi=kr?'#bfe6ff':'#ffb03a',bg=kr?'linear-gradient(90deg,#06122e 0 18%,#123a78 18% 34%,#2f6bb8 34% 66%,#123a78 66% 82%,#06122e 82%)':'linear-gradient(90deg,#3a0e04 0 18%,#7a2008 18% 34%,#c2410c 34% 66%,#7a2008 66% 82%,#3a0e04 82%)';
 const artOnly=!cd.img&&!!cd.art,hasCut=artOnly||(!!cd.img&&CUTS.has(cd.img)),noArt=!cd.img&&!cd.art,src=artOnly?'dbcut/'+cd.art+'.png':noArt?icoOf(nm,cd.t,cd.t=='Creature'?cd.r:cd.c):hasCut?'dbcut/'+cd.img+'.png':'img/'+cd.img+'.jpg';
 const fx=kr?'water':'fire',tg=mode=='hit'?(who===0?'ATTACKS THEIR GUARDIAN':who===1?'ATTACKS YOUR GUARDIAN':'ATTACKS THE GUARDIAN'):(who===1?'THEY SUMMON':'SUMMONED');
 C.innerHTML=`<div class="dim"></div><div class="band"><div class="bi" style="background-image:url(arena/cut_band_${fx}.png?v=2)"></div></div><div class="sp"></div><img class="art ${noArt?'icon':hasCut?'':'card'}" src="${src}" alt=""><div class="tag ${mode=='hit'?'hit':''}">${tg}</div><div class="nm">${esc(nm)}</div><div class="st">${`<img src="res/${kr?'water':'fire'}_l.png" alt="">`.repeat(cd.s||0)}</div><div class="dmg"></div><div class="bar t"></div><div class="bar b"></div><div class="fl"></div>`;
 const r=A.getBoundingClientRect();Object.assign(C.style,{display:'block',left:Math.round(r.left)+'px',top:Math.round(r.top)+'px',width:Math.round(r.width)+'px',height:Math.round(r.height)+'px'});C.style.setProperty('--hi',hi);
 const q=k=>C.querySelector(k),F={fill:'forwards'};
 if(hasCut){const im=q('.art'),fit=()=>{const n=im.naturalHeight/3;if(!n)return;let z=Math.max(1,Math.round(r.height*.92/n));while(z>1&&n*z>r.height*.98)z--;im.style.height=n*z+'px';im.style.width=im.naturalWidth/3*z+'px';im.style.top=Math.round((r.height-n*z)/2)+'px';im.style.imageRendering='pixelated'};im.complete&&im.naturalHeight?fit():im.onload=fit}
 {const AH=r.height,sc=Math.max(1,Math.min(4,Math.floor(AH*.66/96))),bh=96*sc,bt=Math.round((AH-bh)/2/sc)*sc,b=q('.band');
  Object.assign(b.style,{top:bt+'px',height:bh+'px'});const bi=q('.bi'),tw=480*sc;Object.assign(bi.style,{width:(r.width+tw)+'px',height:bh+'px',backgroundSize:tw+'px '+(bh*4)+'px'});
  bi.animate([{transform:'translateX(0)'},{transform:'translateX('+(-tw)+'px)'}],{duration:kr?16000:12000,iterations:Infinity,easing:'steps(480)'});
  bi.animate([{backgroundPositionY:'0px'},{backgroundPositionY:(-bh*4)+'px'}],{duration:kr?900:440,iterations:Infinity,easing:'steps(4)'});
  const a=q('.art'),bar=Math.ceil(AH*.16);if(!a.classList.contains('icon')){a.style.top=bar+'px';a.style.height=(AH-2*bar)+'px'}
  const P=(k,f)=>{const e=q(k);if(e)e.style.top=Math.round(bt+bh*f)+'px'};P('.tag',.44);P('.nm',.53);P('.st',.72);P('.dmg',.46)}
 sfx('whoosh',.55);
 q('.dim').animate([{opacity:0},{opacity:.6}],{duration:200,easing:'steps(4)',...F});
 q('.bar.t').animate([{transform:'translateY(-100%)'},{transform:'none'}],{duration:220,easing:'steps(5)',...F});
 q('.bar.b').animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:220,easing:'steps(5)',...F});
 q('.band').animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:240,easing:'steps(6)',...F});
 q('.tag').animate([{transform:'translateX(-140%)',opacity:1},{transform:'none',opacity:1}],{duration:220,delay:260,easing:'steps(5)',...F});
 q('.art').animate([{transform:'translateX(60%) scale(1.15)',opacity:0},{transform:'translateX(-50%) scale(1.15)',opacity:1,offset:.5},{transform:'translateX(-50%) scale(1)',opacity:1}],{duration:420,delay:180,easing:'steps(9)',...F});
 q('.nm').animate([{transform:'translateX(-130%)'},{transform:'none'}],{duration:260,delay:330,easing:'steps(6)',fill:'both'});
 const orbs=[...q('.st').children],ns=orbs.length,gap=Math.max(160,260-ns*15);
 if(mode=='sum'){orbs.forEach((o,k)=>{o.style.opacity=0;setTimeout(()=>{o.style.opacity=1;
   o.animate([...snapMove(0,-120,0,-44,7,u=>({opacity:Math.min(1,u*2.5)})),...snapMove(0,-44,0,-52,2).slice(1),...snapMove(0,-52,0,8,2).slice(1),...snapMove(0,8,0,0,1).slice(1)],{duration:420,fill:'forwards'});
   setTimeout(()=>{if(done)return;o.animate([{filter:'brightness(4) drop-shadow(4px 4px 0 #000)',easing:'steps(1,end)'},{filter:'brightness(1) drop-shadow(4px 4px 0 #000)'}],{duration:180});shake(C,5+k*2,160);q('.fl').animate([{opacity:.25+k*.04},{opacity:0}],{duration:110,easing:'steps(2)'});
    if(k==ns-1)setTimeout(()=>{if(done)return;q('.fl').animate([{opacity:.85},{opacity:0}],{duration:220,easing:'steps(4)'});shake(C,14,420);shake(arenaEl(),10,420)},20)},345)},560+k*gap);
   setTimeout(()=>{if(done)return;{const h=sfx('orb',.5+k*.05,1+k*.07),pv=orbStrike.h;if(pv&&pv.g){try{pv.g.gain.setTargetAtTime(0,pv.g.context.currentTime,.03)}catch(e){}}orbStrike.h=h;if(k==ns-1)setTimeout(()=>{if(!done)sfx('orbfin',.6+ns*.05,1+(ns-5)*.04)},110)}},Math.max(0,560+k*gap+340-sfxLat()))})}
 else q('.st').animate([{opacity:0},{opacity:1}],{duration:200,delay:450,easing:'steps(4)',fill:'both'});
 const showDmg=()=>{if(!cutDmg)return;const d=q('.dmg');if(!d)return;{const m=/^−(\d+)/.exec(cutDmg);d.textContent='';if(m)d.appendChild(pxNum('−'+m[1],kr?'#6cb8f0':'#e03a1c',r.width<600?2:4));else d.textContent=cutDmg}d.animate([{transform:'scale(2.2)',opacity:0},{transform:'scale(.9)',opacity:1,offset:.6},{transform:'scale(1)',opacity:1}],{duration:300,easing:'steps(6)',...F})};
 C._dmg=showDmg;
 const burst=()=>{const sp=q('.sp'),ar=q('.art').getBoundingClientRect(),cr=C.getBoundingClientRect(),cx=Math.round((ar.left+ar.width/2-cr.left)/4)*4,cy=Math.round((ar.top+ar.height*.45-cr.top)/4)*4;for(let i=0;i<22;i++){const e=document.createElement('i');e.className=kr?'bub':i%3==0?'b':'';e.style.left=cx+'px';e.style.top=cy+'px';sp.appendChild(e);const an=Math.random()*Math.PI*2,d=120+Math.random()*260;e.animate(snapMove(0,0,Math.cos(an)*d,Math.sin(an)*d*.7,8,u=>({opacity:1-u*u})),{duration:520+Math.random()*200,fill:'forwards'})}};
 const t1=setTimeout(()=>{cutSlam=true;q('.fl').animate([{opacity:.85},{opacity:0}],{duration:160,easing:'steps(3)'});shake(C,8,320);burst();showDmg()},520);
 let done=false;const end=()=>{if(done)return;done=true;clearTimeout(t1);clearTimeout(t2);
  q('.band').animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 0 100%)'}],{duration:240,easing:'steps(6)',...F});['.art','.nm','.tag','.st','.dmg'].forEach(k=>{const e=q(k);if(!e)return;e.animate([{opacity:getComputedStyle(e).opacity},{transform:'translateX(-160%)',opacity:0}],{duration:240,easing:'steps(6)',...F})});
  q('.dim').animate([{opacity:.6},{opacity:0}],{duration:240,easing:'steps(4)',...F});
  q('.bar.t').animate([{transform:'none'},{transform:'translateY(-100%)'}],{duration:240,easing:'steps(5)',...F});q('.bar.b').animate([{transform:'none'},{transform:'translateY(100%)'}],{duration:240,easing:'steps(5)',...F});
  setTimeout(()=>{C.style.display='none';C.innerHTML='';cutBusy=false},260)};
 const cdur=mode=='hit'?1500:Math.max(1400,560+ns*gap+1100),t2=setTimeout(end,cdur);C.onclick=null;cutHold=Date.now()+cdur+500;return cdur}
function cutDamage(txt){if(!cutBusy)return;cutDmg=txt;const C=document.getElementById('gcut');if(cutSlam&&C&&C._dmg)C._dmg()}
let stkS=null,STK={},lastAtkId=null,lastAtkSide=0;
function markDmg(){if(!S||lastAtkId==null)return;if(S!==stkS){stkS=S;STK={}}const T=S.p[lastAtkSide].T,r=STK[lastAtkId]||{t:-9,n:0,side:lastAtkSide};if(r.t===T)return;r.n=(r.t===T-1)?r.n+1:1;r.t=T;STK[lastAtkId]=r;applyStreak()}
function applyStreak(){const box=$('gmain');if(!box||!S)return;if(S!==stkS){stkS=S;STK={}}box.querySelectorAll('.gaura,.gaurb,.gstb').forEach(e=>e.remove());if(calm())return;
 for(const id in STK){const r=STK[id];if(r.n<2||S.p[r.side].T-r.t>1)continue;const el=box.querySelector(`.glane .gc[data-id="${id}"]`);if(!el)continue;const ln=el.closest('.glane');if(!ln)continue;
  const k='',x=el.offsetLeft,y=el.offsetTop,w=el.offsetWidth,h=el.offsetHeight,big=r.n>=3,fh=big?56:40;
  const a=document.createElement('i');a.className='gaura '+k;Object.assign(a.style,{left:'0',bottom:'0',width:'100%',height:'96px',filter:big?'brightness(1.25)':''});
  const b=document.createElement('i');b.className='gaurb '+k;Object.assign(b.style,{left:(x-3)+'px',top:(y-3)+'px',width:(w+6)+'px',height:(h+6)+'px'});
  const t=document.createElement('b');t.className='gstb '+k;t.textContent='STREAK x'+r.n;Object.assign(t.style,{left:(x+w/2)+'px',top:(y-12)+'px'});
  el.appendChild(a);ln.append(b,t)}}
let dealS=null,dealSeen=new Set(),dealT={};
function dealIn(){const H=$('ghand');if(!H||!S)return;if(S!==dealS){dealS=S;dealSeen=new Set();dealT={}}
 const cards=[...H.querySelectorAll('.gc[data-hid]')],fresh=cards.filter(c=>!dealSeen.has(c.dataset.hid));cards.forEach(c=>dealSeen.add(c.dataset.hid));
 if(calm()||rp)return;const now=performance.now(),D=420;
 if(fresh.length){if(fresh.length>=4)sfx('shuffle',.5);const base=fresh.length>=4?380:0;fresh.forEach((c,i)=>{const t0=now+base+i*110;dealT[c.dataset.hid]={t:t0,i,n:fresh.length};setTimeout(()=>{sfx('deal',.5,1+i*.06);const dk=$('gdeck');if(dk)dk.animate([{transform:'translateY(-4px)'},{transform:'none'}],{duration:160,easing:'steps(2)'})},base+i*110)})}
 const dk=$('gdeck'),hr=(dk||H).getBoundingClientRect(),k=zoomK();
 cards.forEach(c=>{const d=dealT[c.dataset.hid];if(!d)return;const el=now-d.t;if(el>D){delete dealT[c.dataset.hid];return}
  const w=c.parentElement,r=w.getBoundingClientRect(),dx=(hr.left+hr.width/2-(r.left+r.width/2))/k,dy=(hr.top+hr.height/2-(r.top+r.height/2))/k,ang=(d.i-(d.n-1)/2)*3,P='perspective(600px) ';
  if(el<210){const b=document.createElement('i');b.className='gback';c.appendChild(b);setTimeout(()=>b.remove(),210-el)}
  w.animate([{transform:`translate(${dx}px,${dy}px) rotate(12deg) scale(.84)`,opacity:0},{transform:`translate(${dx}px,${dy}px) rotate(12deg) scale(.84)`,opacity:1,offset:.02},{transform:`translate(${dx*.45}px,${dy*.45-60}px) rotate(${ang-8}deg) scaleX(0)`,offset:.5},{transform:`translate(${dx*.2}px,${dy*.2-24}px) rotate(${ang-3}deg) scaleX(1)`,offset:.7},{transform:`translate(0,-8px) rotate(${ang+2}deg) scale(1.06)`,offset:.88},{transform:'none'}],{duration:D,delay:-el,easing:'steps(14)',fill:'backwards'})})}
function zoomK(){const W=document.querySelector('#gm .gwin');if(!W)return 1;return (W.getBoundingClientRect().width/W.offsetWidth)||1}
function trail(x,y,kind){if(calm())return;const cols=ECOL[kind]||ECOL.dust;for(let k=0;k<3;k++)PX.bit(x+(Math.random()-.5)*30,y+(Math.random()-.5)*20,0,kind=='fire'?-14:10,0,{s:k?2:1,cols,dur:380})}
function moveFx(el,id){const o=lastRects[id];if(!el||!o||calm())return;const n=el.getBoundingClientRect(),k=zoomK(),dx=(o.left-n.left)/k,dy=(o.top-n.top)/k;if(Math.abs(dx)+Math.abs(dy)<4)return;
 const kind=kindOf(id);el.style.position='relative';el.style.zIndex=30;
 el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:`translate(${dx*.5}px,${dy*.5-34}px) rotate(${dx>0?-8:8}deg) scale(1.1)`,offset:.5},{transform:'translate(0,6px) scale(.97)',offset:.85},{transform:'none'}],{duration:640,easing:'steps(10)'});
 const c=ctr(el);for(let t=1;t<=6;t++)setTimeout(()=>{const u=t/7;trail(c.x+dx*(1-u),c.y+dy*(1-u)-Math.sin(u*Math.PI)*34,kind)},t*80);
 setTimeout(()=>{el.style.zIndex='';burst(c.x,c.y+c.h*.4,'dust',10,false);shake(arenaEl(),3,180);sfx('pop',.35)},560)}
function buildFx(el,i){const L=fxLayer();if(!L||!el)return;const kind=zk(i)=='kr'?'sea':'fire',c=ctr(el);
 sfx('crunch',.35);floatTxt(el,'Land claimed!','land');
 if(calm())return;
 const H=g4(c.h),N=10;el.animate(Array.from({length:N+1},(_,k)=>({clipPath:`inset(${H-g4(H*k/N)}px 0 0 0)`,filter:`brightness(${1.6-.6*k/N})`,easing:'steps(1,end)'})),{duration:500,fill:'none'});
 hitStar(L,kind=='fire'?'fire':'water',c.x,c.y,56);
 frameBurst(c.x,c.y,c.w,c.h,kind)}
function arenaEl(){return $('garena')}
function charge(A,el,big){if(calm())return;const c=ctr(A),cols=ECOL[el]||ECOL.dust;for(let k=0;k<(big?20:13);k++){const x=c.x+(Math.random()-.5)*c.w;PX.bit(x,c.y+c.h/2,(c.x-x)*.6,-c.h*.6-Math.random()*20,0,{s:k%2?2:1,cols,dur:330,delay:k*12})}}
function ghosts(A,dx,dy,ms){const L=fxLayer();if(!L||!A.isConnected)return;const r=A.getBoundingClientRect(),k=zoomK(),c=ctr(A);
 for(let g=1;g<=3;g++){const d=A.cloneNode(true);d.removeAttribute('data-id');d.style.cssText=`position:absolute;left:${c.x-r.width/k/2}px;top:${c.y-r.height/k/2}px;width:${r.width/k}px;height:${r.height/k}px;margin:0;z-index:14;opacity:${.5-g*.12};pointer-events:none;filter:saturate(0) brightness(1.8)`;L.appendChild(d);
  d.animate([{transform:`translate(${-dx*.08}px,${-dy*.08}px)`},{transform:`translate(${dx*(1-g*.18)}px,${dy*(1-g*.18)}px)`}],{duration:ms+g*40,delay:g*25,easing:'steps(5)',fill:'forwards'});
  d.animate([{opacity:.5-g*.12},{opacity:0}],{duration:ms+g*60+120,delay:g*25,easing:'steps(4)',fill:'forwards'});setTimeout(()=>d.remove(),ms+g*60+200)}}
function frameBurst(x,y,w,h,kind){const L=fxLayer();if(!L||calm())return;const cols=ECOL[kind]||ECOL.fire;
 PX.frame(x,y,w,h,1.7,[cols[0],cols[1],cols[2]],400);PX.frame(x,y,w,h,2.1,[cols[1],cols[2],cols[3]],420,70);if(kind=='fire'||kind=='spark')sfx('fire',.2);else if(kind=='ice'||kind=='sea')sfx('ice',.2);
 const N=30;for(let i=0;i<N;i++){const t=i/N*2*(w+h);let px,py,nx,ny;if(t<w){px=x-w/2+t;py=y-h/2;nx=0;ny=-1}else if(t<w+h){px=x+w/2;py=y-h/2+(t-w);nx=1;ny=0}else if(t<2*w+h){px=x+w/2-(t-w-h);py=y+h/2;nx=0;ny=1}else{px=x-w/2;py=y+h/2-(t-2*w-h);nx=-1;ny=0}
  const sp=30+Math.random()*50,jx=(Math.random()-.5)*.6,wet=kind=='ice'||kind=='sea'||kind=='fire'||kind=='spark',eb=(wet||i%2==0)?elemBit(L,kind,px,py,i):null;
  if(eb){const fire=kind=='fire'||kind=='spark';eb.animate(arcKF((nx+jx*Math.abs(ny))*sp*1.2,(ny+jx*Math.abs(nx))*sp*1.2,fire?-45:70,8),{duration:520,fill:'forwards'});setTimeout(()=>eb.remove(),540);continue}
  PX.bit(px,py,(nx+jx*Math.abs(ny))*sp*1.3,(ny+jx*Math.abs(nx))*sp*1.3,12,{s:i%3?1:2,cols,dur:440})}
 if(kind=='fire'||kind=='spark')for(let q=0;q<30;q++){const e=elemBit(L,'fire',x+(Math.random()-.5)*w*.85,y+h*.38,q);const an=-Math.PI/2+(Math.random()-.5)*1.4,d=90+Math.random()*130;e.animate(arcKF(Math.cos(an)*d*.7,Math.sin(an)*d,-40,9),{duration:700,delay:Math.random()*90,fill:'forwards'});setTimeout(()=>e.remove(),820)}
 if(kind=='ice'||kind=='sea')for(let q=0;q<26;q++){const e=elemBit(L,'sea',x+(Math.random()-.5)*w*.8,y+h*.35,q);const an=-Math.PI/2+(Math.random()-.5)*2.6,d=40+Math.random()*90;e.animate(arcKF(Math.cos(an)*d,Math.sin(an)*d,130,9),{duration:620,delay:Math.random()*80,fill:'forwards'});setTimeout(()=>e.remove(),720)}
 shake(arenaEl(),5,200)}
function rc(r){const W=document.querySelector('#gm .gwin'),w=W.getBoundingClientRect(),k=(w.width/W.offsetWidth)||1,b=W.clientLeft||0,t=W.clientTop||0;return{x:(r.left-w.left)/k-b+r.width/k/2,y:(r.top-w.top)/k-t+r.height/k/2,w:r.width/k,h:r.height/k}}
function actionFx(e,tg){const L=fxLayer(),A=arenaEl();if(!L||!A)return 0;const cd=(window.CARDS||[]).find(c=>c.n==e.name)||{};const ac=ctr(A),ref=A.querySelector('.glane .gc')||A.querySelector('.glane');
 const cw=Math.min(170,(ref?ctr(ref).w:120)*1.35),ch=cw*635/440,hr=handRects[String(e.id)];
 const st=hr?rc(hr):{x:ac.x,y:ac.y-ac.h*.6,w:cw*.6,h:ch*.6};
 const d=document.createElement('div');d.className='gc';d.innerHTML=cardFace({name:e.name});d.style.cssText=`position:absolute;left:${ac.x-cw/2}px;top:${ac.y-ch/2}px;width:${cw}px;height:${ch}px;z-index:55;border:4px solid #000;box-shadow:4px 4px 0 #000a;pointer-events:none;outline:none`;L.appendChild(d);
 const P='perspective(800px) ',dx=st.x-ac.x,dy=st.y-ac.y,s0=st.w/cw;
 d.animate([{transform:P+`translate(${dx}px,${dy}px) scale(${s0})`},{transform:P+`translate(${dx*.4}px,${dy*.4-30}px) scale(.95) rotateY(200deg)`,filter:'brightness(1.4)',offset:.24},{transform:P+'translate(0,-26px) scale(1.12) rotateY(360deg)',offset:.38},{transform:P+'translate(0,-46px) scale(1.22) rotateY(360deg) rotateX(18deg)',filter:'brightness(1.2)',offset:.5},{transform:P+'translate(0,4px) scale(.84) rotateY(360deg)',filter:'brightness(2.4)',offset:.55},{transform:P+'translate(0,0) scale(1.03) rotateY(360deg)',filter:'brightness(1.3)',offset:.6},{transform:P+'scale(1) rotateY(360deg)',filter:'none',offset:.72},{transform:P+'scale(1.08) rotateY(360deg) rotateZ(-104deg)',filter:'brightness(2.2)',offset:.8},{transform:P+'scale(1) rotateY(360deg) rotateZ(-90deg)',filter:'brightness(1.3)',offset:.86},{transform:P+'scale(1) rotateY(360deg) rotateZ(-90deg)'}],{duration:1400,easing:'steps(30)',fill:'forwards'});
 setTimeout(()=>{const kk=cd.c=='Kronesis'?'ice':cd.c=='Ignar'?'fire':'arcane';frameBurst(ac.x,ac.y-26,cw*1.12,ch*1.12,kk);},530);sfx('fly',.5,.95);
  setTimeout(()=>{sfx('placeC',.75,.8);sfx('hitU',.35,.7);overlay('gwhite',120,.35);shake(A,12,380);burst(ac.x,ac.y+ch*.35,'dust',16,true)},850);
 setTimeout(()=>{sfx('magic',.55);overlay('gwhite',110,.25);shake(A,5,200)},1180);
 const orb=cd.c=='Ignar'?'fire':cd.c=='Kronesis'?'water':'share',kind=cd.c=='Kronesis'?'ice':cd.c=='Ignar'?'fire':'arcane';
 const T=tg.length?tg:[0,1,2,3,4].map(n=>({x:ac.x+Math.cos(n/5*6.283)*cw*1.2,y:ac.y+Math.sin(n/5*6.283)*cw*1.2,none:1}));
 const t0=1330,fly=340;const endAt=t0+fly+(Math.max(1,tg.length)-1)*70+650;setTimeout(()=>{d.animate([{opacity:1,filter:'brightness(1)'},{opacity:.6,filter:'brightness(1.6)',offset:.3},{opacity:0,filter:'brightness(2)'}],{duration:700,easing:'steps(8)',fill:'forwards'});setTimeout(()=>d.remove(),720)},endAt);
 const cols=ECOL[kind]||ECOL.fire;
 T.forEach((t,n)=>setTimeout(()=>{const sx=ac.x,sy=ac.y,ex=t.x,ey=t.y,mx=(sx+ex)/2+(ey-sy)*.35*(n%2?-1:1),my=(sy+ey)/2-Math.abs(ex-sx)*.25-60;
  const N=16,segs=[];const pt=u=>({x:(1-u)*(1-u)*sx+2*(1-u)*u*mx+u*u*ex,y:(1-u)*(1-u)*sy+2*(1-u)*u*my+u*u*ey});
  for(let q=0;q<N;q++){const a=pt(q/N),b=pt((q+1)/N),at=Math.round(fly*q/N);PX.bit(a.x,a.y,0,0,0,{s:3,cols:['#ffffff',cols[1],cols[2]],dur:300,delay:at});PX.bit(b.x,b.y,(Math.random()-.5)*24,(Math.random()-.5)*24,16,{s:1,cols,dur:320,delay:at+20})}
  sfx('whoosh',.25,1.4);
  setTimeout(()=>{if(!t.none){burst(t.x,t.y,kind,12,false);frameBurst(t.x,t.y,ref?ctr(ref).w:80,ref?ctr(ref).h:110,kind)}},fly)},t0+n*90));
 return t0+fly+(T.length-1)*90}
const SLK=k=>['fire','ice','arcane','dust'].includes(k)?k:(k=='sea'?'ice':k=='spark'||k=='blood'?'fire':'dust');
function pxSprite(L,src,x,y,z){const im=document.createElement('img');im.src=src;im.alt='';im.style.cssText=`position:absolute;z-index:${z||60};pointer-events:none;image-rendering:pixelated;opacity:0`;L.appendChild(im);
 const go=()=>{const w=im.naturalWidth,h=im.naturalHeight;im.style.left=g4(x-w/2)+'px';im.style.top=g4(y-h/2)+'px';im.style.opacity=1;
  im.animate([{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:110,easing:'steps(8)',fill:'forwards'});
  im.animate([{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:300,easing:'steps(4)',fill:'forwards'});setTimeout(()=>im.remove(),320)};
 if(im.complete&&im.naturalWidth)go();else im.onload=go}
function pxChunks(L,x,y,cols,n,sp){PX.burst(x,y,cols,n,sp)}
function crackHit(T,el,big){const L=fxLayer();if(!L||!T)return;const kind=SLK(el),cols=ECOL[kind]||ECOL.dust,c=ctr(T);
 const k=document.createElement('i');k.className='gcrack c'+(big?3:2);k.style.zIndex=6;T.appendChild(k);
 k.animate([{clipPath:'inset(45% 45% 45% 45%)',filter:'brightness(4)'},{clipPath:'inset(0 0 0 0)',filter:'brightness(4)',offset:.25},{filter:'brightness(1)',opacity:1,offset:.6},{opacity:0}],{duration:520,easing:'steps(8)',fill:'forwards'});
 setTimeout(()=>k.remove(),540);pxChunks(L,c.x,c.y-c.h*.08,cols,12,big?80:60);overlay('gwhite',90,big?.3:.15)}
function shatterCard(id,nm,kind){const L=fxLayer(),r0=lastRects[String(id)];if(!L||!r0||calm())return false;const r=rc(r0),cols=ECOL[kind]||ECOL.dust;
 const make=()=>{const d=document.createElement('div');d.className='gc';d.innerHTML=cardFace({name:nm});d.style.cssText=`position:absolute;left:${r.x-r.w/2}px;top:${r.y-r.h/2}px;width:${r.w}px;height:${r.h}px;z-index:50;pointer-events:none;outline:none`;L.appendChild(d);return d};
 const whole=make();whole.animate([{transform:'translate(0,0)',filter:'brightness(1)'},{transform:'translate(-3px,1px)',filter:'brightness(1.8)'},{transform:'translate(3px,-1px)',filter:'brightness(1)'},{transform:'translate(-2px,0)',filter:'brightness(2.2)'}],{duration:260,easing:'steps(4)',fill:'forwards'});
 setTimeout(()=>{whole.remove();
  const P=[[0,0],[100,0],[100,100],[0,100]],cx=45+Math.random()*10,cy=38+Math.random()*10,cuts=[];
  for(let q=0;q<8;q++)cuts.push((q+Math.random()*.6)/8*4);
  const at=t=>{const s=Math.floor(t)%4,f=t-Math.floor(t),a=P[s],b=P[(s+1)%4];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]};
  cuts.forEach((t0,q)=>{const t1=q<7?cuts[q+1]:cuts[0]+4,pts=[[cx,cy],at(t0)];for(let cn=Math.ceil(t0);cn<t1;cn++)pts.push(P[cn%4]);pts.push(at(t1));
   const d=make();d.style.clipPath='polygon('+pts.map(p=>p[0].toFixed(1)+'% '+p[1].toFixed(1)+'%').join(',')+')';
   const mx=pts.reduce((a,p)=>a+p[0],0)/pts.length-cx,my=pts.reduce((a,p)=>a+p[1],0)/pts.length-cy,m=Math.hypot(mx,my)||1,sp=50+Math.random()*50,rot=(Math.random()-.5)*50;
   d.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${mx/m*sp*.6}px,${my/m*sp*.6-18}px) rotate(${rot*.5}deg)`,opacity:1,offset:.4},{transform:`translate(${mx/m*sp}px,${my/m*sp+70}px) rotate(${rot}deg)`,opacity:0}],{duration:620,easing:'steps(12)',fill:'forwards'});
   setTimeout(()=>d.remove(),640)});
  pxChunks(L,r.x,r.y,cols,16,110);overlay('gwhite',120,.3);shake(arenaEl(),8,300)},260);return true}
function orbStrike(x,y,st,cont){const L=fxLayer();if(!L||calm()||rp||st<3)return;const orb=cont=='Kronesis'?'water':cont=='Ignar'?'fire':'share',kind=cont=='Kronesis'?'ice':cont=='Ignar'?'fire':'arcane',cols=ECOL[kind]||ECOL.fire,gap=160;
 for(let k=0;k<st;k++)setTimeout(()=>{const sz=40,ox=Math.round(((k-(st-1)/2)*26)/4)*4,o=document.createElement('img');o.src='res/'+orb+'_l.png';o.alt='';
  o.style.cssText=`position:absolute;left:${Math.round((x+ox-sz/2)/4)*4}px;top:${Math.round((y-sz/2)/4)*4}px;width:${sz}px;height:${sz}px;z-index:57;pointer-events:none;image-rendering:pixelated;filter:drop-shadow(4px 4px 0 #000)`;L.appendChild(o);
  o.animate(snapMove(0,-260,0,0,6,u=>({opacity:u<.15?u/.15:1})),{duration:150,fill:'forwards'});
  setTimeout(()=>{{const h=sfx('orb',.42+k*.04,1+k*.09),pv=orbStrike.h;if(pv&&pv.g){try{pv.g.gain.setTargetAtTime(0,pv.g.context.currentTime,.03)}catch(e){}}orbStrike.h=h}pxChunks(L,x+ox,y,cols,6+k,30+k*6);shake(arenaEl(),2+k,120);
   o.animate([{filter:'brightness(3) drop-shadow(4px 4px 0 #000)',easing:'steps(1,end)'},{filter:'brightness(1) drop-shadow(4px 4px 0 #000)',opacity:1,offset:.4,easing:'steps(1,end)'},{opacity:0}],{duration:360,fill:'forwards'});setTimeout(()=>o.remove(),380);
   if(k==st-1)setTimeout(()=>{sfx('orbfin',.35+st*.06,1+(st-3)*.05);overlay('gwhite',120,.12+st*.04);frameBurst(x,y,120,170,kind);if(st>=5)pxChunks(L,x,y,cols,18,120)},60)},150)},k*gap)}
function slash3(el){const L=fxLayer(),A=arenaEl();if(!L||!A)return;const kind=SLK(el),cols=ECOL[kind]||ECOL.dust,ac=ctr(A);
 [['b1',-18,0],['b2',18,60],['b3',0,120]].forEach(([nm,oy,dl],n)=>setTimeout(()=>{pxSprite(L,`arena/sl_${kind}_${nm}.png?v=8`,ac.x,ac.y+oy,60);pxChunks(L,ac.x,ac.y+oy,cols,10,90);
  sfx('tab',.45,1.2-n*.15);shake(A,6+n*3,220);if(n==2)overlay('gwhite',140,.35)},dl))}
function slash(p,el,big){const L=fxLayer();if(!L)return;const kind=SLK(el),cols=ECOL[kind]||ECOL.dust;
 pxSprite(L,`arena/sl_${kind}_s1.png?v=8`,p.x,p.y,22);if(big)setTimeout(()=>pxSprite(L,`arena/sl_${kind}_s2.png?v=8`,p.x,p.y,22),70);
 pxChunks(L,p.x,p.y,cols,10,big?70:50);overlay('gwhite',120,big?.35:.18)}
function splat(el,amt,col,k){const L=fxLayer();if(!L||!el||!el.isConnected)return;const c=ctr(el);const d=document.createElement('div');d.className='gsplat '+(col||'');d.textContent=amt;
 d.style.left=(c.x+((k||0)%3-1)*14)+'px';d.style.top=(c.y-(k||0)%2*10)+'px';L.appendChild(d);
 d.animate([{transform:'scale(.4)',opacity:0},{transform:'scale(1.15)',opacity:1,offset:.1},{transform:'scale(1)',opacity:1,offset:.2},{transform:'translateY(-6px)',opacity:1,offset:.85},{transform:'translateY(-8px)',opacity:0}],{duration:1100,easing:'steps(10)',fill:'forwards'});setTimeout(()=>d.remove(),1150)}
function slotFx(i,slotName,name){const box=$('gmain');const el=box&&box.querySelector(`.gslot[data-slot="${slotName}"][data-side="${i}"]`);const L=fxLayer();if(!el||!L)return;
 const d=G.defs()[name]||{},kind=d.cont=='Ignar'?'fire':d.cont=='Kronesis'?'ice':'arcane',cols=ECOL[kind],c=ctr(el);
 floatTxt(el,slotName=='ring'?'Ring equipped':'Perma Action','land');sfx(slotName=='ring'?'magic':'open',.4);
 if(calm())return;
 if(slotName=='ring'){el.animate([{transform:'translateY(-20px)',opacity:0},{transform:'translateY(-20px)',opacity:1,offset:.25},{transform:'translateY(0)',opacity:1}],{duration:240,easing:'steps(4)'});
  setTimeout(()=>{const G2=['#fff1a8','#e8c030','#a07818'];PX.ring(c.x,c.y,10,46,G2[1],240,0,1);for(let k=0;k<6;k++)PX.bit(c.x+(k-2.5)*8,c.y-c.h/2,(k-2.5)*6,-22-Math.random()*10,30,{s:k%2?1:2,cols:G2,dur:380});shake(el,2,200)},240)}
 else{el.animate([{transform:'scale(1.35)',opacity:0},{transform:'scale(1.35)',opacity:1,offset:.2},{transform:'scale(1)'}],{duration:220,easing:'steps(3)'});
  setTimeout(()=>{if(!el.isConnected)return;const c2=ctr(el);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sy])=>{const q=document.createElement('i');q.style.cssText=`position:absolute;width:6px;height:6px;border:0 solid ${cols[1]};z-index:61;pointer-events:none;left:${c2.x+sx*(c2.w/2+2)-(sx<0?0:6)}px;top:${c2.y+sy*(c2.h/2+2)-(sy<0?0:6)}px`;q.style[sx<0?'borderLeftWidth':'borderRightWidth']='2px';q.style[sy<0?'borderTopWidth':'borderBottomWidth']='2px';L.appendChild(q);
   q.animate([{transform:`translate(${sx*10}px,${sy*10}px)`},{transform:'translate(0,0)',offset:.4},{transform:'translate(0,0)',opacity:1,offset:.8},{opacity:0}],{duration:520,easing:'steps(5)',fill:'forwards'});setTimeout(()=>q.remove(),540)});
   burst(c2.x,c2.y+c2.h/2,'dust',8,false);shake(el.closest('.ghead')||el,2,200)},220)}}
function hpDrain(face,i,amt){const bar=face.querySelector('.ghp i'),num=face.querySelector('.ghp b'),box=face.querySelector('.ghp');if(!bar||!box)return;
 const pl=S.p[i],m=pl.mhp||18,now=Math.max(0,pl.hp),was=Math.min(m,now+amt),pw=was/m*100,pn=now/m*100;
 if(calm()){return}
 const ig=box.classList.contains('el-Ignar'),kr=box.classList.contains('el-Kronesis');const g=document.createElement('span');g.style.cssText=`position:absolute;top:0;bottom:0;left:${pn}%;width:${pw-pn}%;z-index:0;background:${ig?'linear-gradient(#ffd24a 0 3px,#e0440c 3px 11px,#8a1a06 11px)':kr?'linear-gradient(#ffffff 0 3px,#9fe0ff 3px 11px,#4aa0e8 11px)':'linear-gradient(#ff8a5a 0 40%,#c41a0a 40%)'}`;box.insertBefore(g,box.firstChild);bar.style.zIndex=1;
 bar.animate([{width:pw+'%'},{width:pn+'%'}],{duration:360,easing:'steps(9)'});
 g.animate([{width:(pw-pn)+'%',opacity:1,filter:'brightness(1.6)'},{width:(pw-pn)+'%',opacity:1,filter:'none',offset:.12},{width:(pw-pn)+'%',offset:.4},{width:'0%',opacity:.6}],{duration:1100,easing:'steps(14)',fill:'forwards'});setTimeout(()=>g.remove(),1150);
 box.animate([{filter:'brightness(1)'},{filter:'brightness(1.8)',easing:'steps(1,end)'},{filter:'brightness(1)'}],{duration:300});
 if(num){let v=was;const t=setInterval(()=>{v--;if(v<=now){v=now;clearInterval(t)}num.textContent=v+'/'+m},Math.max(60,500/Math.max(1,amt)))}}

const g4=v=>Math.round(v/4)*4;
function arcKF(tx,ty,g,n){return Array.from({length:n+1},(_,k)=>{const u=k/n;return{transform:`translate(${g4(tx*u)}px,${g4(ty*u+g*u*u)}px)`,opacity:u<.65?1:1-(u-.65)/.35,easing:'steps(1,end)'}})}
function sprBit(L,src,x,y,w,h,z){const im=document.createElement('img');im.src=src;im.alt='';im.style.cssText=`position:absolute;left:${g4(x-w/2)}px;top:${g4(y-h/2)}px;width:${w}px;height:${h}px;z-index:${z||57};pointer-events:none;image-rendering:pixelated`;L.appendChild(im);return im}
function elemBit(L,kind,x,y,i){if(kind=='fire'||kind=='spark')return i%3==0?sprBit(L,'arena/flame.png',x,y,20,28):i%3==1?sprBit(L,'arena/emberbig.png',x,y,20,20):sprBit(L,'arena/ember.png',x,y,12,12);if(kind=='ice'||kind=='sea')return i%3==0?sprBit(L,'arena/bubble.png',x,y,20,20):sprBit(L,'arena/drop.png',x,y,12,20);return null}
function hitStar(L,kind,x,y,sz){return;const k=kind=='spark'?'fire':(kind=='sea'||kind=='ice')?'water':kind;const s2=sz||44;const im=sprBit(L,`arena/hit_${['fire','water','arcane','dust'].includes(k)?k:'dust'}.png`,x,y,s2,s2,61);
 im.animate([{transform:'scale(1)',opacity:1,easing:'steps(1,end)'},{transform:'scale(1.5)',opacity:1,offset:.4,easing:'steps(1,end)'},{transform:'scale(2)',opacity:0}],{duration:220,fill:'forwards'});setTimeout(()=>im.remove(),240)}
function burnAway(L,src,r){const box=document.createElement('div');box.style.cssText=`position:absolute;left:${g4(r.x-r.w/2)}px;top:${g4(r.y-r.h/2)}px;width:${g4(r.w)}px;height:${g4(r.h)}px;z-index:56;pointer-events:none`;L.appendChild(box);
 const cl=src.cloneNode(true);cl.style.cssText='position:absolute;inset:0;margin:0;outline:none';box.appendChild(cl);
 const W=g4(r.w),H=g4(r.h),N=16,D=600,cw=2,cols=Math.ceil(W/cw)+1;
 const band=(c)=>{const e=document.createElement('i');e.style.cssText=`position:absolute;inset:0;background:${c};pointer-events:none`;box.appendChild(e);return e};
 const bD=band('#6e0808'),bR=band('#c81810'),bO=band('#f54818'),bY=band('#ffaa46');
 const fl=document.createElement('i');fl.style.cssText=`position:absolute;inset:0;background:url(arena/aura_fire.png) repeat-x 0 0/96px 192px;image-rendering:pixelated;pointer-events:none`;box.appendChild(fl);
 const X=x=>Math.min(W,x*cw);
 const edge=(e,a)=>e.map((y,x)=>`${X(x)}px ${y+a}px,${X(x+1)}px ${y+a}px`);
 const back=(e,a)=>e.map((y,x)=>`${X(x+1)}px ${y+a}px,${X(x)}px ${y+a}px`).reverse();
 const poly=(e,a,b)=>`polygon(${edge(e,a).concat(back(e,b)).join(',')})`;
 const sm=a=>a.map((v,x)=>4*Math.round(((a[x-1]??v)+v*2+(a[x+1]??v))/16));
 const K=[[],[],[],[],[],[]];let jag=Array.from({length:cols},()=>2*Math.floor(Math.random()*3));
 for(let k=0;k<=N;k++){const base=H-g4(H*k/N)+12;jag=jag.map(v=>Math.max(0,Math.min(4,v+2*(Math.floor(Math.random()*3)-1))));const jj=jag;const e=jj.map(v=>Math.min(H,Math.max(-28,base-v)));
  const mn=Math.min(...e),top=mn-36;
  K[0].push({clipPath:`polygon(0px -40px,${W}px -40px,${back(e,0).join(',')})`,filter:`brightness(${1-.35*k/N})`,easing:'steps(1,end)'});
  K[1].push({clipPath:poly(e,0,2),easing:'steps(1,end)'});K[2].push({clipPath:poly(e,2,4),easing:'steps(1,end)'});K[3].push({clipPath:poly(e,4,6),easing:'steps(1,end)'});K[5].push({clipPath:poly(e,6,6),easing:'steps(1,end)'});
  K[4].push({backgroundPosition:`0 ${top-(k%4)*48}px`,clipPath:`polygon(0px ${top}px,${W}px ${top}px,${back(e.map(y=>Math.min(y+4,top+48)),0).join(',')})`,opacity:k>N-3?(N-k)/3:1,easing:'steps(1,end)'})}
 cl.animate(K[0],{duration:D,fill:'forwards'});bY.animate(K[1],{duration:D,fill:'forwards'});bO.animate(K[2],{duration:D,fill:'forwards'});bR.animate(K[3],{duration:D,fill:'forwards'});bD.animate(K[5],{duration:D,fill:'forwards'});fl.animate(K[4],{duration:D,fill:'forwards'});
 for(let k=0;k<N;k+=2)setTimeout(()=>{const yy=r.y+r.h/2-H*k/N-12;const e=elemBit(L,'fire',r.x+(Math.random()-.5)*r.w*.8,yy,k%4?2:0);if(!e)return;e.animate(arcKF((Math.random()-.5)*30,-40-Math.random()*40,-20,6),{duration:520,fill:'forwards'});setTimeout(()=>e.remove(),540)},k*D/N);
 setTimeout(()=>box.remove(),D+40)}
function waterWash(L,src,r){const box=document.createElement('div');box.style.cssText=`position:absolute;left:${g4(r.x-r.w/2)}px;top:${g4(r.y-r.h/2)}px;width:${g4(r.w)}px;height:${g4(r.h)}px;z-index:56;pointer-events:none`;L.appendChild(box);
 const cl=src.cloneNode(true);cl.style.cssText='position:absolute;inset:0;margin:0;outline:none';box.appendChild(cl);hitStar(L,'water',r.x,r.y,52);
 const wv=document.createElement('i');wv.style.cssText=`position:absolute;left:-8px;right:-8px;height:48px;background:url(arena/cut_wave.png) repeat-x 0 0/96px 192px;image-rendering:pixelated;pointer-events:none`;box.appendChild(wv);
 const H=g4(r.h),N=10;wv.animate(Array.from({length:4},(_,k)=>({backgroundPosition:`${-k*8}px ${-k*48}px`,easing:'steps(1,end)'})),{duration:320,iterations:3});
 cl.animate(Array.from({length:N+1},(_,k)=>({clipPath:`inset(0 0 ${g4(H*k/N)}px 0)`,filter:`brightness(${1-.3*k/N}) saturate(${1-.5*k/N})`,easing:'steps(1,end)'})),{duration:760,fill:'forwards'});
 wv.animate(Array.from({length:N+1},(_,k)=>({top:(H-g4(H*k/N)-24)+'px',opacity:k==N?0:1,easing:'steps(1,end)'})),{duration:760,fill:'forwards'});
 for(let k=0;k<N;k++)setTimeout(()=>{const yy=r.y+r.h/2-H*k/N;for(let q=0;q<5;q++){const e=sprBit(L,'arena/bubble.png',r.x+(Math.random()-.5)*r.w*.8,yy,q?12:20,q?12:20);e.animate(arcKF((Math.random()-.5)*16,-50-Math.random()*40,-10,7),{duration:560,fill:'forwards'});setTimeout(()=>e.remove(),580)}},k*76);
 setTimeout(()=>{for(let q=0;q<30;q++){const e=sprBit(L,q%4?'arena/drop.png':'arena/bubble.png',r.x+(Math.random()-.5)*r.w*.6,r.y-r.h/2+8,12,20);const an=-Math.PI/2+(Math.random()-.5)*2.2,d=40+Math.random()*60;e.animate(arcKF(Math.cos(an)*d,Math.sin(an)*d,120,8),{duration:560,fill:'forwards'});setTimeout(()=>e.remove(),580)}},720);
 setTimeout(()=>box.remove(),820)}
function mdBreak(L,src,r,fire,mine){const W=g4(r.w),H=g4(r.h),x0=g4(r.x-r.w/2),y0=g4(r.y-r.h/2),C=4,Rw=6,ec=fire?'#ffd24a':'#e8f8ff',e2=fire?'#ff8a1a':'#4aa0e8',dk=fire?'#2a0800':'#061630';
 const P=[];for(let j=0;j<=Rw;j++){P.push([]);for(let i=0;i<=C;i++){const bx=i==0||i==C,by=j==0||j==Rw;P[j].push([g4(i*W/C+(bx?0:(Math.random()-.5)*W/C*.55)),g4(j*H/Rw+(by?0:(Math.random()-.5)*H/Rw*.55))])}}
 const T=[];for(let j=0;j<Rw;j++)for(let i=0;i<C;i++){const a=P[j][i],b=P[j][i+1],c=P[j+1][i+1],d=P[j+1][i];if(Math.random()<.5)T.push([a,b,c],[a,c,d]);else T.push([a,b,d],[b,c,d])}
 const cxm=W/2,cym=H/2;T.forEach(t=>{t.c=[(t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3];t.d=Math.hypot(t.c[0]-cxm,t.c[1]-cym)});T.sort((a,b)=>a.d-b.d);
 const wrap=document.createElement('div');wrap.style.cssText=`position:absolute;left:${x0}px;top:${y0}px;width:${W}px;height:${H}px;z-index:56;pointer-events:none`;L.appendChild(wrap);
 const base=src.cloneNode(true);base.style.cssText='position:absolute;inset:0;margin:0;outline:none';wrap.appendChild(base);
 const CR=PX.cracks(W,H);wrap.appendChild(CR.el);
 const PRE=320;
 // cracks spread out from the middle while the card shakes and glows
 T.forEach((t,n)=>{setTimeout(()=>{CR.tri(t,ec)},Math.round(n/T.length*PRE*.8))});
 wrap.animate(Array.from({length:9},(_,k)=>({transform:k==8?'none':`translate(${(k%2?1:-1)*(k<4?4:8)}px,${(k%3-1)*4}px)`,boxShadow:`0 0 0 4px ${k%2?ec:e2},0 0 0 8px ${dk}`,easing:'steps(1,end)'})),{duration:PRE,fill:'forwards'});
 base.animate([{filter:'brightness(1)'},{filter:'brightness(1.5)',offset:.5},{filter:'brightness(2.2)'}],{duration:PRE,easing:'steps(4)',fill:'forwards'});
 sfx('crunch',mine?.3:.5,mine?1.1:1.35);
 setTimeout(()=>{wrap.remove();if(mine){sfx('crunch2',.4,.8);sfx(fire?'fire':'ice',.3)}else{sfx('orbfin',.7,1);sfx('crunch2',.65,.85);sfx(fire?'fire':'ice',.6);setTimeout(()=>sfx('placeA',.35,1.25),150)}try{overlay('gwhite',110,.35)}catch(_){}shake(arenaEl(),12,420);
  // light pillar and shockwave rings
  PX.pillar(r.x,y0-160,y0+H+80,W*.7,['#ffffff',ec],360);
  [[0,ec],[90,e2],[180,'#ffffff']].forEach(([dl,col],n)=>PX.ring(r.x,r.y,16,200,col,430,dl,n?1:3));PX.spikes(r.x,r.y,18,30,190,['#ffffff',ec,e2],340);
  // glass shards blast outward, glinting and flipping
  T.forEach((t,n)=>{const dx=t.c[0]-cxm,dy=t.c[1]-cym,len=Math.hypot(dx,dy)||1,sp=110+Math.random()*150+(1-t.d/(W*.8))*60;
   const sh=document.createElement('div');sh.style.cssText=`position:absolute;left:${x0}px;top:${y0}px;width:${W}px;height:${H}px;z-index:56;pointer-events:none;clip-path:${PX.stair(t)};transform-origin:${t.c[0]}px ${t.c[1]}px`;
   const cl=src.cloneNode(true);cl.style.cssText='position:absolute;inset:0;margin:0;outline:none';sh.appendChild(cl);L.appendChild(sh);
   const tx=dx/len*sp,ty=dy/len*sp*.85,fl=Math.random()<.5,kf=[];
   for(let q=0;q<=12;q++){const u=q/12,e=1-Math.pow(1-u,2.2);kf.push({transform:`translate(${g4(tx*e)}px,${g4(ty*e+70*u*u)}px) scaleX(${fl&&q%4>=2?-1:1})`,opacity:u<.6?1:1-(u-.6)/.4,filter:q%3==0?'brightness(2.2)':'brightness(1.1)',easing:'steps(1,end)'})}
   sh.animate(kf,{duration:700+Math.random()*200,fill:'forwards'});setTimeout(()=>sh.remove(),950)});
  for(let q=0;q<16;q++){const e=elemBit(L,fire?'fire':'sea',r.x+(Math.random()-.5)*r.w*.5,r.y+(Math.random()-.5)*r.h*.5,q);if(!e)continue;const an=Math.random()*Math.PI*2,d=80+Math.random()*120;e.animate(arcKF(Math.cos(an)*d,Math.sin(an)*d*.7-(fire?60:10),fire?-50:140,9),{duration:760,fill:'forwards'});setTimeout(()=>e.remove(),800)}
  const cs=fire?['#ffffff','#ffd24a','#ff8a1a','#e0440c']:['#ffffff','#e8f8ff','#9fe0ff','#4aa0e8'];
  PX.burst(r.x,r.y,cs,34,200,40)
 },PRE)}
function elemBreak(L,src,r,fire){const W=g4(r.w),H=g4(r.h),x0=g4(r.x-r.w/2),y0=g4(r.y-r.h/2),cols=3,rows=4,edge=fire?'#ff8a1a':'#9fe0ff',dark=fire?'#2a0800':'#061630';
 const fl=src.cloneNode(true);fl.style.cssText=`position:absolute;left:${x0}px;top:${y0}px;width:${W}px;height:${H}px;margin:0;outline:none;z-index:56;pointer-events:none`;L.appendChild(fl);
 fl.animate([{filter:'brightness(1)'},{filter:'brightness(2.4)',offset:.5,easing:'steps(1,end)'},{filter:'brightness(1)'}],{duration:140});setTimeout(()=>fl.remove(),130);
 setTimeout(()=>{for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){const tw=g4(W/cols),th=g4(H/rows),box=document.createElement('div');box.style.cssText=`position:absolute;left:${x0+a*tw}px;top:${y0+b*th}px;width:${tw}px;height:${th}px;overflow:hidden;z-index:56;pointer-events:none;box-shadow:inset 0 0 0 2px ${edge},0 0 0 2px ${dark}`;
   const cl=src.cloneNode(true);cl.style.cssText=`position:absolute;left:${-a*tw}px;top:${-b*th}px;width:${W}px;height:${H}px;margin:0;outline:none`;box.appendChild(cl);L.appendChild(box);
   const dx=(a-(cols-1)/2)*(36+Math.random()*34),dy=(b-(rows-1)/2)*26-34-Math.random()*22,rot=Math.round((Math.random()-.5)*2)*90;
   const kf=arcKF(dx,dy,130,9);kf.forEach((f,n)=>{f.transform+=` rotate(${n>(kf.length-1)/2?rot:0}deg)`;if(n>=kf.length-3)f.opacity=n==kf.length-1?0:.6});
   box.animate(kf,{duration:600+Math.random()*120,fill:'forwards'});setTimeout(()=>box.remove(),780)}
  for(let q=0;q<18;q++){const e=elemBit(L,fire?'fire':'sea',r.x+(Math.random()-.5)*r.w*.7,r.y+(Math.random()-.5)*r.h*.6,q);if(!e)continue;const an=Math.random()*Math.PI*2,d=40+Math.random()*80;e.animate(arcKF(Math.cos(an)*d,Math.sin(an)*d*.7-(fire?50:10),fire?-40:120,8),{duration:620,fill:'forwards'});setTimeout(()=>e.remove(),660)}
  const cs=fire?['#ffd24a','#ff8a1a','#e0440c','#8a1a06']:['#e8f8ff','#9fe0ff','#4aa0e8','#2b6fd0'];
  for(let k=0;k<12;k++){const d=document.createElement('i');d.className='gshard';const w=4+Math.floor(Math.random()*2)*4;d.style.cssText=`left:${g4(r.x-w/2+(Math.random()-.5)*r.w*.6)}px;top:${g4(r.y-w/2+(Math.random()-.5)*r.h*.6)}px;width:${w}px;height:${w}px;background:${cs[k%4]};box-shadow:2px 2px 0 #0008;z-index:57`;L.appendChild(d);
   const a=Math.random()*Math.PI*2,rr=40+Math.random()*60;d.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${Math.cos(a)*rr}px,${Math.sin(a)*rr+30}px)`,opacity:0}],{duration:650+Math.random()*200,easing:'steps(6)',fill:'forwards'});setTimeout(()=>d.remove(),900)}},120)}
function iceShatter(L,src,r){const W=g4(r.w),H=g4(r.h),x0=g4(r.x-r.w/2),y0=g4(r.y-r.h/2),cols=3,rows=4;hitStar(L,'ice',r.x,r.y,56);
 for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){const tw=g4(W/cols),th=g4(H/rows),box=document.createElement('div');box.style.cssText=`position:absolute;left:${x0+a*tw}px;top:${y0+b*th}px;width:${tw}px;height:${th}px;overflow:hidden;z-index:56;pointer-events:none`;
  const cl=src.cloneNode(true);cl.style.cssText=`position:absolute;left:${-a*tw}px;top:${-b*th}px;width:${W}px;height:${H}px;margin:0;outline:none;filter:brightness(1.25) saturate(.6)`;box.appendChild(cl);
  const ic=document.createElement('i');ic.style.cssText=`position:absolute;inset:0;background:url(arena/icepat.png) 0 0/32px 32px;image-rendering:pixelated;opacity:.55`;box.appendChild(ic);L.appendChild(box);
  const dx=(a-(cols-1)/2)*(40+Math.random()*30),dy=(b-(rows-1)/2)*30-30-Math.random()*20;
  box.animate(arcKF(dx,dy,120,9),{duration:620,delay:60,fill:'forwards'});setTimeout(()=>box.remove(),720)}
 for(let q=0;q<16;q++){const e=elemBit(L,'ice',r.x+(Math.random()-.5)*r.w*.6,r.y+(Math.random()-.5)*r.h*.5,q);if(!e)continue;const an=Math.random()*Math.PI*2,d=50+Math.random()*80;e.animate(arcKF(Math.cos(an)*d,Math.sin(an)*d*.7-30,110,8),{duration:600,fill:'forwards'});setTimeout(()=>e.remove(),620)}}
function shatter(el,kind){if(!el||calm())return;const c=ctr(el),cols=ECOL[kind]||ECOL.dust;for(let k=0;k<18;k++){const a=Math.random()*Math.PI*2,r=50+Math.random()*70;PX.bit(c.x+(Math.random()-.5)*c.w*.6,c.y+(Math.random()-.5)*c.h*.6,Math.cos(a)*r,Math.sin(a)*r,50,{s:2+k%2,cols,dur:620+Math.random()*200})}burst(c.x,c.y,kind,10,true)}
function overlay(cls,ms,peak){const W=document.querySelector('#gm .gwin');if(!W||calm())return;const o=document.createElement('div');o.className=cls;W.appendChild(o);
 o.animate([{opacity:0},{opacity:peak,offset:.15},{opacity:0}],{duration:ms,easing:'steps(5)',fill:'forwards'});setTimeout(()=>o.remove(),ms+20)}
function kindOf(id){const r=G.byId(S,id);const card=r&&r[1];const d=card&&G.defs()[card.name]||{};return d.cont=='Ignar'?((card.tags||[]).includes('spark')?'spark':'fire'):d.cont=='Kronesis'?'ice':'arcane'}
function fxLayer(){const w=document.querySelector('#gm .gwin');if(!w)return null;let L=$('gfx');if(!L){L=document.createElement('div');L.id='gfx';w.appendChild(L)}return L}
function ctr(el){const W=document.querySelector('#gm .gwin'),w=W.getBoundingClientRect(),r=el.getBoundingClientRect(),k=(w.width/W.offsetWidth)||1,b=W.clientLeft||0,t=W.clientTop||0;
 return{x:(r.left-w.left)/k-b+r.width/k/2,y:(r.top-w.top)/k-t+r.height/k/2,w:r.width/k,h:r.height/k}}
function spot(side,lane,id){const m=$('gmain');if(!m)return null;return (id!=null&&m.querySelector(`[data-id="${id}"]`))||(lane>=0?m.querySelector(`.glane[data-side="${side}"][data-lane="${lane}"]`):m.querySelector(`.gface[data-face="${side}"]`))}
function burst(x,y,el,n,big){if(calm())return;const cols=ECOL[el]||ECOL.dust;PX.burst(x,y,cols,n,big?84:52,el=='dust'?24:14);if(el!='dust')PX.ring(x,y,8,big?80:52,cols[1],320,0,2)}
function shake(el,amt,ms){if(!el||calm())return;const a=Math.max(2,Math.round(amt/2)*2),b=Math.round(a/2);el.animate([{transform:'translate(0,0)'},{transform:`translate(${-a}px,${b}px)`},{transform:`translate(${a}px,${-b}px)`},{transform:`translate(${-b}px,0)`},{transform:'translate(0,0)'}],{duration:ms||260,easing:'steps(4)'})}
function flash(el,col){if(!el)return;el.animate([{filter:'brightness(2.6)'},{filter:'none'}],{duration:300,easing:'steps(3)'})}
function bolt(L,a,b,el){PX.bolt(a,b,ECOL.spark)}
function shoot(a,b,el,big,ms){if(calm())return;const cols=ECOL[el]||ECOL.dust;if(el=='spark'){PX.bolt(a,b,ECOL.spark);return}PX.shot(a,b,cols,big,ms,el)}
// placing a card: a glowing frame grows out from the card's edges and sparks fly off all four sides
function placeFx(el,id){const L=fxLayer();if(!L||!el.isConnected)return;const c=ctr(el.closest('.glane')||el);const card=G.byId(S,id)[1];const d=card&&G.defs()[card.name]||{};
 const kind=d.cont=='Ignar'?((card.tags||[]).includes('spark')?'spark':'fire'):d.cont=='Kronesis'?(/Pale|Unicuda|Shrimp|Jelly|Angler|Narwhal|crab|Mermada|Kronch/i.test(card&&card.name||'')?'sea':'ice'):'arcane';
 const cols=ECOL[kind];PX.frame(c.x,c.y,c.w,c.h,1.22,[cols[1],cols[3],cols[3]],500);
 if(calm())return;const n=22;
 for(let k=0;k<n;k++){const u=k/n,per=2*(c.w+c.h),t=u*per;let x,y,dx,dy;
  if(t<c.w){x=c.x-c.w/2+t;y=c.y-c.h/2;dx=0;dy=-1}else if(t<c.w+c.h){x=c.x+c.w/2;y=c.y-c.h/2+(t-c.w);dx=1;dy=0}
  else if(t<2*c.w+c.h){x=c.x+c.w/2-(t-c.w-c.h);y=c.y+c.h/2;dx=0;dy=1}else{x=c.x-c.w/2;y=c.y+c.h/2-(t-2*c.w-c.h);dx=-1;dy=0}
  const r=14+Math.random()*18;PX.bit(x,y,dx*r,dy*r,0,{s:k%3?1:2,cols,dur:440+Math.random()*160})}}
function floatTxt(el,txt,cls,k){const box=$('gmain');if(!box||!el||!el.isConnected)return;const R=box.getBoundingClientRect(),r=el.getBoundingClientRect();const f=document.createElement('div');f.className='gfloat '+(cls||'');{const m=/^−(\d+)( Health)?$/.exec(txt);if(m&&m[2]&&!calm())return;if(m){const o=pxNum('−'+m[1],/fire|spark/.test(lastEl)?'#e03a1c':/ice|sea/.test(lastEl)?'#6cb8f0':'#e8c030',1);o.style.imageRendering='pixelated';f.appendChild(o);f.dataset.w=o.width*2}else f.textContent=txt}
 f.style.left=(r.left-R.left+box.scrollLeft+r.width/2-(+f.dataset.w||30))+'px';f.style.top=(r.top-R.top+box.scrollTop+r.height/3+(k||0)*4)+'px';box.appendChild(f);setTimeout(()=>f.remove(),1200)}
let rollOK=0,rollT=0;const rollDone=new WeakSet();
function rollOpen(e){clearTimeout(rollT);rollT=0;if(!S||rp)return;rollOK=seen.log+1;if(e&&e.k)rollDone.add(e);else S.ev.forEach(q=>{if(q.k=='roll')rollDone.add(q)});flushLog();if(!e||!e.k||e.o)render()}
function talFx(e){const L=fxLayer(),A=spot(e.i,e.al,e.id),W=document.querySelector('#gm .gwin');if(!L||!A||!W)return;const a=ctr(A),t=document.createElement('b');t.className='gdiet y';t.innerHTML='<img src="ox/sm_flame.png" alt="" style="width:16px;height:16px;image-rendering:pixelated">Talisman: attack again!';L.appendChild(t);const tw=t.offsetWidth/2+8;t.style.left=g4(Math.max(tw,Math.min(W.clientWidth-tw,a.x)))+'px';t.style.top=g4(a.y-a.h/2-30)+'px';
 sfx('orb',.6,1);setTimeout(()=>sfx('orb',.6,1.26),90);if(!calm()){A.animate([{filter:'brightness(2.2)'},{filter:'none'}],{duration:300,easing:'steps(5)'});const cols=ECOL.fire;PX.burst(a.x,a.y,cols,14,60);t.animate([{transform:'translate(-50%,8px)',opacity:0},{transform:'translate(-50%,-4px)',opacity:1,offset:.6},{transform:'translate(-50%,0)',opacity:1}],{duration:180,easing:'steps(5)'})}
 setTimeout(()=>{if(!calm())t.animate([{opacity:1},{opacity:0}],{duration:180,easing:'steps(4)',fill:'forwards'});setTimeout(()=>t.remove(),calm()?0:190)},calm()?700:850)}
function rollFx(e,n){n=n||0;if(cutBusy&&n<30){cutHold=Math.max(cutHold,Date.now()+2400);setTimeout(()=>rollFx(e,n+1),120);return}
 const L=fxLayer(),A=spot(e.i,e.al,e.id),B=arenaEl();if(!L||!A||!B){rollOpen(e);return}const a=ctr(A),b=ctr(B),z=a.w>100?96:48,up=e.i==0,still=calm();
 const side=a.x+a.w/2+z*1.5<b.x+b.w/2?1:-1,x1=g4(a.x+side*(a.w/2+z*.72)),y1=g4(a.y+z*.1),x0=g4(b.x+side*b.w*.36),y0=g4(up?b.y+b.h/2-z*.4:b.y-b.h/2+z*.4);
 const d=document.createElement('i'),h=document.createElement('i'),face=(11+e.n)*-z;d.className='gdie';h.className='gdiesh';d.style.cssText=`width:${z}px;height:${z}px;background-size:${z*18}px ${z}px;`;h.style.cssText=`width:${g4(z*.66)}px;height:${g4(z*.2)}px;`;L.appendChild(h);L.appendChild(d);
 const put=(x,y,hop,f)=>{d.style.transform=`translate(${g4(x-z/2)}px,${g4(y-z/2-hop)}px)`;d.style.backgroundPosition=f+'px 0';h.style.transform=`translate(${g4(x-z*.33)}px,${g4(y+z*.34)}px)`;h.style.opacity=.5-Math.min(.35,hop/260)};
 const T=still?1:900,hops=[[0,.42,z*1.5],[.42,.7,z*.62],[.7,.88,z*.26],[.88,1,z*.08]],t0=performance.now();let hit=0;if(!still)sfx('dice',.7);
 const land=()=>{rollOpen(e);put(x1,y1,0,face);const t=document.createElement('b');t.className='gdiet '+(e.ok==1?'y':e.ok==2?'o':'n');t.textContent=e.t;const W=document.querySelector('#gm .gwin');L.appendChild(t);const tw=t.offsetWidth/2+8,tx=Math.max(tw,Math.min(W.clientWidth-tw,x1));t.style.left=g4(tx)+'px';t.style.top=g4(y1+z*.56)+'px';
  // the number slams in with a burst, same as when a Guardian gets hit
  const kr=zk(e.i)=='kr',b=pxNum(String(e.n),e.ok?(kr?'#6cb8f0':'#e03a1c'):'#cfc4ae',z>60?3:2);b.style.cssText+=`;position:absolute;left:${g4(x1)}px;top:${g4(y1-z*(z>60?1.12:1.3))}px;z-index:9070;pointer-events:none;image-rendering:pixelated;transform:translate(-50%,-50%)`;W.appendChild(b);
  if(!still){try{window.MDFX&&MDFX.play(W,x1,y1-z*.2,kr?'water':'fire',{final:false,scale:(e.ok?.62:.4)*(z>60?1:.7),power:e.ok?.35:0})}catch(_){}shake(arenaEl(),e.ok?9:5,e.ok?340:220);
   b.animate([{transform:'translate(-50%,-50%) scale(3)',opacity:0},{transform:'translate(-50%,-50%) scale(.9)',opacity:1,offset:.1},{transform:'translate(-50%,-50%) scale(1.06)',offset:.16},{transform:'translate(-50%,-50%) scale(1)',offset:.22},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],{duration:1100,easing:'steps(24)'});if(e.ok){sfx('orbfin',.5,1.15);setTimeout(()=>sfx('placeA',.3,1.3),90)}else sfx('crunch2',.4,.9)}
  if(!still){d.animate([{filter:'brightness(2.6)'},{filter:'none'}],{duration:160,easing:'steps(3)'});t.animate([{transform:'translate(-50%,8px)',opacity:0},{transform:'translate(-50%,-4px)',opacity:1,offset:.6},{transform:'translate(-50%,0)',opacity:1}],{duration:180,easing:'steps(5)'});const k=e.ok?kindOf(e.id):'dust',cols=ECOL[k]||ECOL.fire;PX.burst(x1,y1+z*.3,e.ok?cols:ECOL.dust,e.ok?16:8,e.ok?60:36);if(e.ok)PX.ring(x1,y1,z*.3,z*1.1,cols[1],320,0,2)}
  
  setTimeout(()=>{[d,h,t,b].forEach(q=>{if(!still)q.animate([{opacity:1},{opacity:0}],{duration:180,easing:'steps(4)',fill:'forwards'});setTimeout(()=>q.remove(),still?0:190)})},still?1000:1300)};
 if(still){land();return}
 const step=()=>{if(!d.isConnected)return;const u=Math.min(1,(performance.now()-t0)/T);if(u>=1){land();return}const k=hops.findIndex(q=>u<q[1]),q=hops[k],v=(u-q[0])/(q[1]-q[0]);if(k>hit){hit=k;const e2=1-Math.pow(1-u,1.7);PX.burst(x0+(x1-x0)*e2,y0+(y1-y0)*e2+z*.3,ECOL.dust,5,26)}
  const e1=1-Math.pow(1-u,1.7),sp=u<.42?42:u<.7?56:78;put(x0+(x1-x0)*e1,y0+(y1-y0)*e1,q[2]*4*v*(1-v),u>.88?face:-(Math.floor((performance.now()-t0)/sp)%12)*z);requestAnimationFrame(step)};step()}
let lastEl=null;
function fx(n0){const box=$('gmain');if(!box||!fxLayer())return;
 // kept simple on purpose: the attacker moves onto its target, then the damage numbers pop up
 let impact=0,after=0;
 S.ev.slice(n0).forEach((e,k)=>{
  if(e.k=='atk'){lastEl=e.el;lastSt=e.st||3;lastAtkId=e.id;lastAtkSide=e.i;let off=calm()?0:after;if((e.tl<0||e.tgt==null)&&S.p[e.ti]&&S.p[e.ti].hp<=0&&!calm()){const w=off;setTimeout(finalBanner,w);off+=1700;cutHold=Math.max(cutHold,Date.now()+w+1950)}if(!off&&(e.st||0)>=5&&(e.tl<0||e.tgt==null)&&e.nm){off=cutIn(e.nm,'hit',e.i)||0;if(off){off+=250;const fe=S.ev.slice(n0+k+1).find(q=>q.k=='face');if(fe)cutDamage('−'+fe.amt+' Health')}}const A=spot(e.i,e.al,e.id),T=spot(e.ti,e.tl,e.tgt);if(!A||!T)return;const a=ctr(A),b=ctr(T),big=(e.st||0)>=5,face=e.tl<0||e.tgt==null;
   const dx=face?0:b.x-a.x,dy=face?(b.y>a.y?1:-1)*Math.min(70,Math.abs(b.y-a.y)*.4):(b.y-a.y)+(b.y>a.y?-b.h*.25:b.h*.25),dur=big?980:860,hitAt=Math.round(dur*.5);
   A.style.zIndex=30;A.style.position='relative';
   if(calm()){impact=Math.max(impact,1);return}
   setTimeout(()=>{charge(A,e.el,big);sfx('air',.6,430/hitAt)},off);
   if(face&&(e.st||0)>=3){const cine=(e.st||0)>=5,L=fxLayer(),gf=box.querySelector(`.gface[data-face="${e.ti}"] .ghp`)||T;if(L&&gf){const t0=off+Math.round(dur*.3),t1=off+hitAt;setTimeout(()=>{const a2=ctr(A),b2=ctr(gf),dv=A.cloneNode(true);dv.style.cssText=`position:absolute;left:${a2.x-a2.w/2}px;top:${a2.y-a2.h/2}px;width:${a2.w}px;height:${a2.h}px;margin:0;z-index:58;pointer-events:none`;L.appendChild(dv);A.style.visibility='hidden';if(cine)cineBars(t1-t0+700);
     const kf=[];for(let q=0;q<=30;q++){const u=q/30,e3=u*u*(3-2*u)*.35+u*u*.65;kf.push({transform:`translate(${((b2.x-a2.x)*e3).toFixed(1)}px,${((b2.y-a2.y)*e3-Math.sin(Math.PI*u)*40).toFixed(1)}px) scale(${(1+(cine?2:1.2)*Math.sin(Math.PI*Math.min(1,u*1.25)/2)).toFixed(3)})`,filter:`brightness(${(1+Math.max(0,u-.7)/.3*1.4).toFixed(2)})`})}
     dv.animate(kf,{duration:t1-t0,fill:'forwards'});setTimeout(()=>{dv.remove();A.style.visibility=''},t1-t0+20)},t0)}}
   const an=placeAnim(e.id,A,face?[{transform:'none'},{transform:`translate(0,${-dy*.08}px) scale(1.1)`,filter:'brightness(1.5)',offset:.3},{transform:`translate(0,${-dy*.1}px) scale(1.12)`,filter:'brightness(1.9)',offset:.36},{transform:`translate(0,${dy}px) scale(1.12)`,filter:'none',offset:.5},{transform:`translate(0,${dy*.8}px) scale(1.04)`,offset:.66},{transform:'none'}]:[{transform:'none'},{transform:`translate(${-dx*.07}px,${-dy*.07}px) scale(1.1)`,filter:'brightness(1.6)',offset:.28},{transform:`translate(${-dx*.08}px,${-dy*.08}px) scale(1.12)`,filter:'brightness(2)',offset:.34},{transform:`translate(${dx}px,${dy}px) scale(1.14)`,filter:'none',offset:.5},{transform:`translate(${dx*.8}px,${dy*.8}px) scale(1.04)`,offset:.64},{transform:'none'}],{duration:dur,delay:off,easing:face?'cubic-bezier(.4,0,.3,1)':'steps(16)'});
   setTimeout(()=>{ghosts(A,dx,dy,Math.round(dur*.16))},off+Math.round(dur*.34));
   setTimeout(()=>{an.pause();setTimeout(()=>an.play(),big?140:90);if(face)slash3(e.el);else slash({x:a.x+dx,y:a.y+dy+(dy>0?b.h*.25:-b.h*.25)},e.el,big);shake(arenaEl(),big?9:6,big?420:300)},off+hitAt);
   setTimeout(()=>{if(!A.getAnimations().length)A.style.zIndex=''},off+dur+200);impact=Math.max(impact,off+hitAt+15);after=impact+520;cutHold=Math.max(cutHold,Date.now()+after);return}
  if(e.k=='tal'){const at=after||(impact?impact+420:60);setTimeout(()=>talFx(e),at);after=at+(calm()?500:1000);impact=Math.max(impact,after);cutHold=Math.max(cutHold,Date.now()+after+250);return}
  if(e.k=='land'){setTimeout(()=>{const el=box.querySelector(`.gland[data-land="${e.i}"]`);if(!el)return;sfx('magic',.5);if(calm())return;const c=ctr(el),kr=zk(e.i)=='kr',C=kr?ECOL.ice:ECOL.fire;PX.frame(c.x,c.y,c.w,c.h,1.28,C,460);PX.burst(c.x,c.y,C,14,60);el.animate([{filter:'brightness(2.2)'},{filter:'brightness(1.5)'},{filter:'none'}],{duration:420,easing:'steps(5)'})},impact);return}
  if(e.k=='roll'){const at=after||(impact?impact+420:60),len=calm()?1050:2300;setTimeout(()=>rollFx(e),at);after=at+len;impact=Math.max(impact,after);cutHold=Math.max(cutHold,Date.now()+after+250);return}
  if(e.k=='hit'){setTimeout(()=>{const el=spot(e.i,e.l,e.id);if(el){floatTxt(el,'−'+e.amt,'',k);hitSnd('hitU',.6);try{hitLight(el,e.amt>=150)}catch(_){}if(e.amt>0)markDmg();flash(el);shake(el,6,240);const c=ctr(el);burst(c.x,c.y,lastEl||'dust',12,e.amt>=150);if(e.amt>=200)overlay('gwhite',180,.35)}},impact);return}
  if(e.k=='face'){if(e.hit&&after>2000&&!calm()){const hb=box.querySelector(`.gface[data-face="${e.i}"] .ghp`),m=S.p[e.i].mhp||18,was=Math.min(m,Math.max(0,S.p[e.i].hp)+e.amt);if(hb){hb.querySelector('i').style.width=was/m*100+'%';hb.querySelector('b').textContent=was+'/'+m;const pn=Math.max(0,S.p[e.i].hp)/m*100;setTimeout(()=>{const q=hb.querySelector('i');if(q)q.style.width=pn+'%'},impact)}}setTimeout(()=>{const el=box.querySelector(`.gface[data-face="${e.i}"]`);if(el){hitSnd('hitG',.65);try{const fin=S.p[e.i].hp<=0;try{guardFx(el,e.i,e.amt,fin?9:lastSt,fin)}catch(_){}if(fin)finale(el,e.i)}catch(_){}floatTxt(el,'−'+e.amt+' Health','face',k);try{cutDamage('−'+e.amt+' Health')}catch(_){}if(e.amt>0)markDmg();hpDrain(el,e.i,e.amt);shake(arenaEl(),6+e.amt*2,360);if(e.i==0)overlay('ghurt',520,.55);else overlay('gwhite',160,.25)}},e.hit?impact:0);return}
  if(e.k=='frost'||e.k=='freeze'){setTimeout(()=>{const el=box.querySelector(`[data-id="${e.id}"]`);if(el)floatTxt(el,e.k=='frost'?'Frosted':'Frozen','ice',k)},impact);return}
  if(e.k=='play'&&e.kind=='A'&&!calm()&&!rp){lastSt=3;lastAtkId=null;const tg=[];for(const q of S.ev.slice(n0+k+1)){if(q.k=='play'||q.k=='atk'||q.k=='place')break;let el=null;if(q.k=='hit')el=spot(q.i,q.l,q.id);else if(q.k=='face')el=box.querySelector(`.gface[data-face="${q.i}"]`);else if(q.k=='frost'||q.k=='freeze'||q.k=='die')el=box.querySelector(`[data-id="${q.id}"]`);if(el){const c=ctr(el);if(!tg.some(t=>Math.abs(t.x-c.x)<4&&Math.abs(t.y-c.y)<4))tg.push(c)}}
   const at=actionFx(e,tg);impact=Math.max(impact,at);return}
  if(e.k=='play'){if(e.kind=='R'||e.kind=='P'){sfx('placeB',.6);setTimeout(()=>slotFx(e.i,e.kind=='R'?'ring':'perma',e.name),60);return}if(e.kind=='A')lastSt=3;if(e.kind!='C')sfx(e.kind=='A'?'magic':'tab',.45);return}
  if(e.k=='die'){cutHold=Math.max(cutHold,Date.now()+impact+140+320+900);let gh=null;const r0=lastRects[String(e.id)],L0=fxLayer();if(r0&&L0&&e.nm&&!calm()){const r=rc(r0);gh=document.createElement('div');gh.className='gc gkeep';gh.innerHTML=cardFace({name:e.nm});const sl=spot(e.i,e.lane);if(sl&&sl.classList.contains('glane')){gh.style.cssText='position:absolute;inset:0;margin:0;z-index:20;pointer-events:none;outline:none';sl.appendChild(gh)}else{gh.style.cssText=`position:absolute;left:${r.x-r.w/2}px;top:${r.y-r.h/2}px;width:${r.w}px;height:${r.h}px;z-index:20;pointer-events:none;outline:none`;L0.appendChild(gh)}}
   setTimeout(()=>{const cc=((window.CARDS||[]).find(c=>c.n==e.nm)||{}).c,el=spot(e.i,e.lane),L1=fxLayer();sfx('crunch2',.5);
    if(gh&&L1&&(cc=='Ignar'||cc=='Kronesis')){const rr=rc(gh.getBoundingClientRect());mdBreak(L1,gh,rr,cc=='Ignar',e.i==0);gh.remove();shake(arenaEl(),6,240);return}
    if(gh){gh.animate([{filter:'brightness(1)'},{filter:'brightness(2.5)',easing:'steps(1,end)'},{filter:'brightness(1)'}],{duration:120});setTimeout(()=>gh.remove(),110)}if(el)shatter(el,lastEl||'dust')},impact+140);return}
  if(e.k=='place'&&e.id!=null){const psnd=()=>sfx((e.st||0)>=5?'placeA':'placeC',.6);const el=box.querySelector(`[data-id="${e.id}"]`);let hr=handRects[String(e.id)];const big=(e.st||0)>=5&&e.nm;
   if(!hr&&el){const src=e.i==1?document.querySelector('#gm .gzone.opp .ghead'):$('ghand');const er=el.getBoundingClientRect();if(src){const q=src.getBoundingClientRect();hr={left:q.left+q.width/2-er.width*.35,top:(e.i==1?q.top-er.height*.2:q.top+10),width:er.width*.7,height:er.height*.7}}}
   if(el&&!calm()){let dur=480,land=260;const holdFor=ms=>{cutHold=Math.max(cutHold,Date.now()+ms)};
    if(hr){const r=el.getBoundingClientRect(),k=zoomK(),dx=(hr.left+hr.width/2-(r.left+r.width/2))/k,dy=(hr.top+hr.height/2-(r.top+r.height/2))/k,s0=r.width?hr.width/r.width:1,P='perspective(700px) ';
     dur=720;land=660;el.style.zIndex=60;el.style.position='relative';const gmE=$('gm');if(gmE){gmE.classList.add('gplaying');clearTimeout(gmE._pt);gmE._pt=setTimeout(()=>gmE.classList.remove('gplaying'),dur+40)}{const c0=ctr(el),kk=zk(e.i||0)=='kr'?'ice':'fire';sfx('fly',.5);setTimeout(()=>{frameBurst(c0.x,c0.y,c0.w,c0.h,kk)},land)}
     placeAnim(e.id,el,[{transform:P+`translate(${dx}px,${dy}px) scale(${s0})`},{transform:P+`translate(${dx*.6}px,${dy*.6-40}px) scale(1.2) rotateY(120deg) rotateZ(${dx>0?5:-5}deg)`,filter:'brightness(1.3)',offset:.22},{transform:P+`translate(${dx*.25}px,${dy*.25-60}px) scale(1.3) rotateY(270deg) rotateZ(${dx>0?3:-3}deg)`,filter:'brightness(1.5)',offset:.42},{transform:P+'translate(0,-50px) scale(1.3) rotateY(360deg) rotateX(14deg)',filter:'brightness(1.3)',offset:.58},{transform:P+'translate(0,-58px) scale(1.3) rotateY(360deg) rotateX(16deg)',offset:.7},{transform:P+'translate(0,-44px) scale(1.28) rotateY(360deg) rotateX(14deg)',offset:.82},{transform:P+'scale(.93) rotateY(360deg)',filter:'brightness(1.6)',offset:.92},{transform:'none',filter:'none'}],{duration:dur,easing:'steps(24)'});
     setTimeout(()=>{const e2=box.querySelector(`[data-id="${e.id}"]`);if(e2)e2.style.zIndex='';el.style.zIndex=''},dur+20)}
    else placeAnim(e.id,el,[{transform:'translateY(-70px) scale(1.5) rotate(-6deg)',opacity:0,filter:'brightness(3)'},{transform:'translateY(0) scale(1) rotate(0deg)',opacity:1,filter:'brightness(1.8)',offset:.55},{transform:'scale(.94)',offset:.7},{transform:'none',filter:'none'}],{duration:dur,easing:'steps(12)'});
    holdFor(Math.max(dur,land+220)+60);setTimeout(()=>{psnd();const e2=box.querySelector(`[data-id="${e.id}"]`)||el;placeFx(e2,e.id);try{const L=fxLayer(),c=ctr(e2);[[0,'#ffffff'],[90,zk(e.i||0)=='kr'?'#9fe0ff':'#ffd24a']].forEach(([dl,col])=>{const ring=document.createElement('i');ring.style.cssText=`position:absolute;left:0;top:0;width:0;height:0;z-index:53;pointer-events:none;box-sizing:border-box;border:0 solid ${col};opacity:0`;L.appendChild(ring);ring.animate(Array.from({length:7},(_,k)=>{const R=c.w*.55+k*14;return{left:g4(c.x-R)+'px',top:g4(c.y-R*1.35)+'px',width:g4(R*2)+'px',height:g4(R*2.7)+'px',borderWidth:(k<6?4:0)+'px',opacity:k<6?1:0,easing:'steps(1,end)'}}),{duration:320,delay:dl,fill:'both'});setTimeout(()=>ring.remove(),dl+340)})}catch(_){}shake(arenaEl(),4,220)},land);if(big){cutHold=Math.max(cutHold,Date.now()+land+300);setTimeout(()=>cutIn(e.nm,'sum',e.i),land+80)}}
   else{psnd();if(big){cutHold=Math.max(cutHold,Date.now()+400);setTimeout(()=>cutIn(e.nm,'sum',e.i),120)}}return}
  if(e.k=='move'){const el=box.querySelector(`[data-id="${e.id}"]`),r0=lastRects[String(e.id)];if(el&&r0&&!calm()){const r=el.getBoundingClientRect(),k=zoomK(),dx=(r0.left-r.left)/k,dy=(r0.top-r.top)/k;if(Math.abs(dx)+Math.abs(dy)>2){el.style.zIndex=30;el.style.position='relative';placeAnim(e.id,el,[{transform:`translate(${dx}px,${dy}px)`},{transform:`translate(${dx*.5}px,${dy*.5-14}px)`,offset:.5},{transform:'translate(0,0)'}],{duration:340,easing:'steps(10)'});setTimeout(()=>{const e2=box.querySelector(`[data-id="${e.id}"]`);if(e2)e2.style.zIndex=''},360);sfx('tab',.35)}}return}
  if(e.k=='build'){buildFx(spot(e.i,e.lane),e.i);return}
  if(e.k=='sell'){sfx('click');return}
 })}
let fxWait=0;function fxBusy(){try{if(window.MDFX&&MDFX.busy()||window.PX&&PX.busy())return true;const L=$('gfx');if(L&&L.children.length>(document.getElementById('pxfx')?3:2))return true;return document.getAnimations().some(an=>{const tm=an.effect&&an.effect.getTiming?an.effect.getTiming():null;return tm&&tm.iterations!==Infinity&&an.playState=='running'&&(an.effect.target&&an.effect.target.closest&&an.effect.target.closest('#gm'))})}catch(e){return false}}
function aiLoop(){if(S&&S.online)return;busy=true;let n=0;const step=()=>{if(rp){busy=false;return}if(S&&S.need){busy=false;render();return}if(!S||S.phase!='main'||S.act!=1||!$('gm')){busy=false;if(S)render();return}
 if(cutBusy||Date.now()<cutHold){setTimeout(step,Math.max(120,cutHold-Date.now()));return}
 if(fxBusy()){if(!fxWait)fxWait=Date.now();if(Date.now()-fxWait<6000){setTimeout(step,150);return}}fxWait=0;
 const a=G.aiNext(S);const n0=S.ev.length;run(a);render();fx(n0);n++;
 if(S.phase=='main'&&S.act==1&&n<40){const nx=(()=>{try{return G.aiNext(structuredClone(S))}catch(e){return null}})();const combo=a.t=='attack'&&nx&&nx.t=='attack';setTimeout(step,combo?550:(a.t=='end'?600:1000))}else{busy=false;render()}};
 setTimeout(step,700)}
// ---------------- hints ----------------
function nm(id){const c=S.p[0].hand.find(x=>x.id==id)||S.p[0].lanes.find(x=>x&&x.id==id)||S.p[1].lanes.find(x=>x&&x.id==id);return c?G.short(c.name):'that card'}
function hintText(a){switch(a.t){
 case 'setup':return `Place ${nm(a.card)} in lane ${a.lane+1}. It's free during setup.`;
 case 'setupDone':return 'You placed what you can. Press Done to start.';
 case 'play':{let t='Play '+nm(a.card);if(a.label)t+=' ('+a.label+')';else if(a.tgt!=null)t+=' on '+nm(a.tgt);else if(a.lane!=null)t+=' in lane '+(a.lane+1);return t+'.'}
 case 'attack':{const c=G.byId(S,a.c)[1];if(!c)return 'Attack!';const t=G.targetOf(S,0,c),p=G.pow(S,0,c,t,true);
  if(t)return `Attack ${nm(t.id)} with ${nm(a.c)}.`+(p>=G.remV(S,1,t)?' That should destroy it.':'');
  const d=G.chart(p);return `Attack their Guardian with ${nm(a.c)}.`+(d?` That's −${d} Health for them.`:'')}
 case 'move':return `Move ${nm(a.c)} to lane ${a.lane+1}.`;
 case 'sell':return `Sell ${nm(a.card)} for 1 Resource.`;
 case 'flare':return 'Click Flare Peaks: lose 1 Health to get 1 more Resource.';
 case 'land':return 'Your Landscape is glowing. Click it to use it.';
 case 'mull':return 'Nothing in your hand can be played. Try your mulligan for a new hand.';
 default:return 'Nothing great left this turn. End your turn.'}}
function getHint(){const k=[S.phase,S.turnNo,S.log.length,S.ev.length,S.p[0].hand.length,S.p[0].res].join('|');
 if(hintC.k!==k){let a=null;try{a=G.hint(S)}catch(e){a=null}hintC={k,a}}return hintC.a}
function showHint(){if(!hintOpen||!hintsOn||rp||!S||busy||S.act!=0||S.phase!='main')return;const a=getHint();if(!a)return;
 const m=$('gmain'),q=s=>m.querySelector(s),mark=e=>e&&e.classList.add('ghint');
 if(a.card!=null)mark(q(`[data-hid="${a.card}"]`)||q(`[data-id="${a.card}"]`));
 if(a.c!=null)mark(q(`[data-id="${a.c}"]`));
 if(a.t=='attack'){const c=G.byId(S,a.c)[1];const t=c&&G.targetOf(S,0,c);mark(t?q(`[data-id="${t.id}"]`):q('.gface[data-face="1"]'))}
 if(a.t=='end')mark($('gend'));if(a.t=='flare'||a.t=='land')mark(q('.gland[data-land="0"]'));if(a.t=='mull')mark($('gmull'))}
// ---------------- the hint pigeon ----------------
function layer(){let L=$('ghl');if(!L){L=document.createElement('div');L.id='ghl';document.querySelector('#gm .gwin').appendChild(L)}return L}
function pigClear(){if(pig.timer){clearInterval(pig.timer);pig.timer=null}const L=$('ghl');if(L)L.innerHTML='';hintOpen=false}
function strongHint(a){if(!a)return false;if(a.t=='attack'){const c=G.byId(S,a.c)[1];if(!c)return false;const t=G.targetOf(S,0,c),p=G.pow(S,0,c,t,true);return t?p>=G.remV(S,1,t):G.chart(p)>=2}return false}
function pigCheck(){if(!hintsOn||rp||!S||S.phase!='main'){return}
 if(S.act!=0){if($('ghl')&&!pig.timer&&$('ghl').children.length)pigClear();return}
 if(busy||pig.turn==S.turnNo)return;pig.turn=S.turnNo;pig.since++;
 const a=getHint();if(!a||a.t=='end')return;
 const go=pig.n==0||pig.since>=4||(pig.since>=2&&(strongHint(a)||Math.random()<.35));
 if(go){pig.since=0;pig.n++;setTimeout(()=>{if(S&&S.act==0&&S.phase=='main'&&!rp&&hintsOn&&!S.online)fly()},500)}}
function fly(){pigClear();const L=layer(),W=L.clientWidth,gm=$('gmain');if(!gm)return;
 const lr=L.getBoundingClientRect(),mid=gm.querySelector('.gmid'),mr=(mid||gm).getBoundingClientRect();
 const p=document.createElement('img');p.className='gpig';p.src='ox/pigeon0.png';p.alt='';
 const sc=document.createElement('img');sc.className='gscr';sc.src='ox/hint_scroll.png';sc.alt='A hint scroll';sc.title='Mermus dropped a hint!';
 L.appendChild(p);L.appendChild(sc);
 const y0=W<760?Math.max(4,Math.round(mr.top-lr.top)-64):52,dropX=Math.round(Math.min(W-120,Math.max(140,(mr.left-lr.left)+mr.width*.72))),landY=Math.round(mr.top-lr.top+mr.height/2-24);
 let x=-80,vy=0,sy=y0+44,sx=x+12,rotA=0,f=0,dropped=false,landed=false,bounce=0;const seq=[0,1,2,1];
 const tick=()=>{f++;x+=26;p.src='ox/pigeon'+seq[f%4]+'.png';p.style.left=x+'px';p.style.top=(y0+(f%2?2:0))+'px';
  if(!dropped){sx=x+12;sy=y0+44;if(x+12>=dropX){dropped=true;sfx('tab',.5);S.log.push({t:'Mermus the pigeon drops a scroll.',k:'y'});flushLog()}}
  else if(!landed){vy+=7;sy+=vy;rotA+=40;if(sy>=landY){sy=landY;if(bounce<1){vy=-vy*.35;bounce++;sfx('click',.5)}else{landed=true;rotA=-12;sc.classList.add('land');sfx('pop',.6)}}}
  sc.style.left=sx+'px';sc.style.top=sy+'px';sc.style.transform=landed?'':`rotate(${rotA}deg)`;
  if(x>W+90&&landed){clearInterval(pig.timer);pig.timer=null;p.remove()}};
 tick();pig.timer=setInterval(tick,110);
 sc.onclick=()=>openNote(sc)}
function openNote(sc){const a=getHint();const L=layer();const old=$('gnote2');if(old)old.remove();
 sfx('page');hintOpen=true;const n=document.createElement('div');n.className='gpnote';n.id='gnote2';
 n.innerHTML=`<button class="gpx" aria-label="Close">✕</button><b>A note from Mermus</b>${esc(a&&S.act==0?hintText(a):'Hmm, the ink is smudged. Maybe next time.')}<small>Turn Mermus off with the button under End turn.</small>`;
 L.appendChild(n);const x=Math.max(6,Math.min(L.clientWidth-262,parseInt(sc.style.left)-110)),y=Math.max(6,parseInt(sc.style.top)-n.offsetHeight-10);
 n.style.left=x+'px';n.style.top=y+'px';sc.remove();
 n.querySelector('.gpx').onclick=()=>{n.remove();hintOpen=false;render()};render()}
// ---------------- replays ----------------
function buildReplay(r){if(r.decks)Object.keys(r.decks).forEach(k=>{if(r.decks[k])G.DECKS[k]=r.decks[k]});const s=G.newGame(Object.assign({you:r.yk||r.you,them:r.tk||r.them,diff:r.diff,seed:r.seed},r.mo||{rg:r.rg,mode:r.mode}));s.human=1;
 const snap=(e0,who,a)=>({st:JSON.stringify(Object.assign({},s,{log:[],ev:[]})),logN:s.log.length,evN:s.ev.length,e0,who,a});
 const frames=[snap(0,null,null)];
 r.acts.forEach(([a,seed])=>{const who=s.act,e0=s.ev.length,l0=s.log.length;s.seed=seed;G.apply(s,a);const f=snap(e0,who,a);f.say=s.log.slice(l0).map(x=>x.t).join(' ');frames.push(f)});
 return{r,frames,log:s.log,ev:s.ev,k:0,timer:null,speed:2}}
function watch(r){if(!r||!r.acts)return;pigClear();rpStop();busy=false;sel=null;mode=null;
 try{rp=buildReplay(r)}catch(e){rp=null;return}
 $('gnew').style.display='';$('gtitle').textContent=`Replay: ${r.you} vs ${r.them} · ${r.diff[0].toUpperCase()+r.diff.slice(1)}`;
 board();sfx('open');rpGo(0)}
function rpGo(k,anim){if(!rp)return;k=Math.max(0,Math.min(rp.frames.length-1,k));const f=rp.frames[k];rp.k=k;
 S=JSON.parse(f.st);S.log=rp.log.slice(0,f.logN);S.ev=rp.ev.slice(0,f.evN);
 const box=$('glog');if(box){box.innerHTML='';seen.log=0}
 render();if(anim)fx(f.e0);if(k==rp.frames.length-1)rpStop()}
function rpStop(){if(rp&&rp.timer){clearInterval(rp.timer);rp.timer=null;if($('grpp'))$('grpp').textContent='▶ Play'}}
function rpPlay(){if(!rp)return;if(rp.timer){rpStop();return}if(rp.k>=rp.frames.length-1)rpGo(0);
 rp.timer=setInterval(()=>rpGo(rp.k+1,true),[1100,600,280][rp.speed-1]||600);if($('grpp'))$('grpp').textContent='❚❚ Pause'}
function rpPrompt(){const N=rp.frames.length-1;if(rp.k==N&&S.phase=='over')return `Replay over: ${S.winner==0?'you won':S.winner==1?'you lost':'a draw'}.`;
 return S.phase=='setup'?'Replay: setting up':`Replay: turn ${S.turnNo}, ${S.act==0?'your':'their'} move`}
function rpControls(){const N=rp.frames.length-1;
 $('gflags').innerHTML='';
 $('gctl').innerHTML=`<div class="grpc"><button class="gbtn" id="grp0" title="Start">⏮</button><button class="gbtn" id="grpb" title="Step back">◀</button><button class="gbtn" id="grpp">${rp.timer?'❚❚ Pause':'▶ Play'}</button><button class="gbtn" id="grpf" title="Step forward">▶</button><button class="gbtn" id="grpe" title="End">⏭</button><button class="gbtn" id="grps" title="Speed">${['Slow','Normal','Fast'][rp.speed-1]||'Normal'}</button><span class="gstep">${rp.k} / ${N}</span></div>
 <div class="grpbar" id="grpbar"><i style="width:${N?rp.k/N*100:0}%"></i></div>
 <button class="gbtn" id="grpx">Exit replay</button>`;
 $('grp0').onclick=()=>{rpStop();rpGo(0)};$('grpb').onclick=()=>{rpStop();rpGo(rp.k-1)};$('grpf').onclick=()=>{rpStop();rpGo(rp.k+1,true)};
 $('grpe').onclick=()=>{rpStop();rpGo(N)};$('grpp').onclick=rpPlay;$('grpx').onclick=setupScreen;
 $('grps').onclick=()=>{rp.speed=rp.speed%3+1;const on=!!rp.timer;rpStop();if(on)rpPlay();else rpControls()};
 $('grpbar').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();rpStop();rpGo(Math.round((e.clientX-r.left)/r.width*N))}}
// ---------------- online play with room codes ----------------
const NET={role:null,conn:null,peer:null,code:null,bc:null,gdeck:null};
const PJS='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
// ---- word filter (slurs are base64 so they are not plain text in the source) ----
const LEET={'0':'o','1':'i','!':'i','|':'i','3':'e','4':'a','@':'a','5':'s','$':'s','7':'t','+':'t','9':'g','6':'g','8':'b'};
function lnorm(s){return String(s).toLowerCase().split('').map(c=>LEET[c]||c).join('')}
function wrx(w,whole){const p=w.split('').map(c=>c+'+').join('[\\W_]*');
 return whole?new RegExp('(?<![a-z])'+p+'(?![a-z])','g'):new RegExp(p+'[a-z]*','g')}
const BADRX=[...atob('bmlnZ2VyLG5pZ2dhLG5pZ2dhaCxuaWdndWgsZmFnZ290LGZhZ290LHJldGFyZCx0cmFubnksdHJhbm5pZSx3ZXRiYWNrLGJlYW5lcixyYWdoZWFkLHRvd2VsaGVhZCxqaWdhYm9vLHBvcmNobW9ua2V5LGt5a2Usc2FuZG5pZ2dlcixjaGlua3ksZ29va3MsemlwcGVyaGVhZCxnb2xsaXdvZyxzaGVtYWxlLG5lZ3JvaWQsY29vbmFzcyxnaWdnZXIsZ2lnZ2Esa25lZWdyb3csa25lZWdybyxuaWJiYSxuaWJiZXIsbmlxcWEsbmlxcWVyLG5lZWdlcg==').split(',').map(w=>wrx(w,0)),...atob('ZmFnLGZhZ3MsY29vbixjb29ucyxzcGljLHNwaWNzLHNwaWNrLGdvb2sscGFraSxwYWtpcyxkeWtlLGR5a2VzLGtpa2Usa2lrZXMsY2hpbmssY2hpbmtzLG5pZyxuaWdzLHRhcmQscmV0YXJkcyx3b3Asd29wcyxzcG9vayxzcG9va3M=').split(',').map(w=>wrx(w,1))];
function filt(s){s=String(s||'');const n=lnorm(s);const hits=[];for(const r of BADRX){r.lastIndex=0;let m;while((m=r.exec(n))){hits.push([m.index,m.index+m[0].length]);if(!m[0].length)r.lastIndex++}}
 if(!hits.length)return s;const a=s.split('');for(const [x,y] of hits)for(let k=x;k<y;k++)if(/\S/.test(a[k]))a[k]='*';return a.join('')}
function hasBad(s){return filt(s)!==String(s||'')}
function safeName(s){s=String(s||'').slice(0,16);return hasBad(s)?'Guardian':s}
// ---- global lobby + chat over a free public relay (MQTT) ----
const LOB={cl:null,games:{},chat:[],chats:{1:[],2:[],3:[]},ch:1,unread:{},last:0,hb:null,state:'off'};
const MQJS='https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js',LT='goe-eternea-v1/',BROKERS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
function loadMq(){return new Promise((ok,no)=>{if(window.mqtt)return ok();const s=document.createElement('script');s.src=MQJS;s.onload=()=>window.mqtt?ok():no();s.onerror=no;document.head.appendChild(s)})}
function lobConnect(bi){if(LOB.cl||LOB.state=='connecting')return;LOB.state='connecting';bi=bi||0;
 loadMq().then(()=>{const cl=window.mqtt.connect(BROKERS[bi],{clientId:'goe_'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:8000,reconnectPeriod:5000});
  let up=false;const fail=setTimeout(()=>{if(!up){try{cl.end(true)}catch(e){}LOB.cl=null;LOB.state='off';if(bi+1<BROKERS.length)lobConnect(bi+1);else{LOB.state='down';lobDraw()}}},9000);
  cl.on('connect',()=>{up=true;clearTimeout(fail);LOB.state='on';cl.subscribe([LT+'lobby/+',LT+'chat',LT+'chat2',LT+'chat3']);lobDraw();if(NET.role=='host'&&NET.code&&!S)lobAnnounce()});
  cl.on('message',(t,buf)=>{let m=null;try{m=buf.length?JSON.parse(buf.toString()):null}catch(e){return}
   if(t.startsWith(LT+'lobby/')){const code=t.slice((LT+'lobby/').length);if(!m||!m.code)delete LOB.games[code];else LOB.games[code]=m;lobDraw()}
   else if(/chat[23]?$/.test(t)&&m&&m.t){const c=t.endsWith('chat2')?2:t.endsWith('chat3')?3:1;LOB.chats[c].push({n:safeName(m.n),t:filt(String(m.t).slice(0,120)),ts:m.ts||Date.now()});LOB.chats[c]=LOB.chats[c].slice(-80);if(c!=LOB.ch)LOB.unread[c]=1;chatDraw()}});
  cl.on('close',()=>{if(LOB.state=='on'){LOB.state='connecting';lobDraw()}});cl.on('reconnect',()=>{});
  LOB.cl=cl}).catch(()=>{LOB.state='down';lobDraw()})}
function lobPub(code,obj){try{LOB.cl&&LOB.cl.publish(LT+'lobby/'+code,obj?JSON.stringify(obj):'',{retain:true,qos:0})}catch(e){}}
function lobAnnounce(){if(!NET.code)return;const p=prof();lobPub(NET.code,{code:NET.code,name:safeName(p.name)||'Guardian',deck:dname(opts.you),ts:Date.now()});
 clearInterval(LOB.hb);LOB.hb=setInterval(()=>{if(NET.role=='host'&&NET.code&&!S)lobPub(NET.code,{code:NET.code,name:safeName(prof().name)||'Guardian',deck:dname(opts.you),ts:Date.now()});else lobUnannounce()},20000)}
function lobUnannounce(){clearInterval(LOB.hb);LOB.hb=null;if(NET.code)lobPub(NET.code,null)}
function lobDraw(){const b=$('globby');if(!b)return;if(LOB.state!='on'){b.innerHTML=`<p class="gnote">${LOB.state=='down'?'The match browser could not connect right now. You can still host and join with a code.':'Connecting...'}</p>`;return}
 const now=Date.now(),L=Object.values(LOB.games).filter(g=>g&&g.code&&now-(g.ts||0)<70000&&g.code!==NET.code);
 b.innerHTML=L.length?L.map(g=>`<div class="glob"><span><b>${esc(safeName(g.name))}</b> · ${esc(filt(String(g.deck||'').slice(0,30)))}</span><button class="gbtn" data-joincode="${esc(g.code)}">Join</button></div>`).join(''):'<p class="gnote">No open matches right now. Host one and it will show up here for everyone!</p>';
 b.querySelectorAll('[data-joincode]').forEach(x=>x.onclick=()=>{sfx('tab');netJoin(x.dataset.joincode)})}
function chatDraw(){const b=document.getElementById('gchatlog');if(!b)return;b.innerHTML=(LOB.chats[LOB.ch]||[]).map(c=>`<p><span class="n">${esc(c.n)}:</span> ${esc(c.t)}</p>`).join('')||'<p>No messages yet. Say hi!</p>';b.scrollTop=b.scrollHeight;document.querySelectorAll('#gchatbox .ch').forEach(x=>{const c=+x.dataset.ch;x.classList.toggle('on',c==LOB.ch);x.innerHTML='Global '+c+(LOB.unread[c]?' <span class="dot">•</span>':'')})}
function chatStat(){const e=document.getElementById('gchatst');if(e)e.textContent=LOB.state=='on'?'Online':LOB.state=='down'?'Chat is offline right now':'Connecting...'}
(function mainChat(){const go=()=>{const i=document.getElementById('gchatin'),bt=document.getElementById('gchatsend');if(!i||!bt)return;bt.onclick=chatSend;document.querySelectorAll('#gchatbox .ch').forEach(x=>x.onclick=()=>{LOB.ch=+x.dataset.ch;LOB.unread[LOB.ch]=0;chatDraw();try{sfx('tab')}catch(e){}});
 const box=document.getElementById('gchatbox'),big=document.getElementById('gchatbig');
 const fit=()=>{if(!box.classList.contains('big'))return;const v=document.getElementById('view');if(!v)return;const r=v.getBoundingClientRect();Object.assign(box.style,{left:(r.left+scrollX)+'px',top:(r.top+scrollY)+'px',width:r.width+'px',height:r.height+'px'})};
 big.onclick=()=>{const on=!box.classList.contains('big');box.classList.toggle('big',on);big.textContent=on?'✕':'⛶';big.title=on?'Close full screen':'Full screen chat';if(on)fit();else box.removeAttribute('style');const l=document.getElementById('gchatlog');if(l)l.scrollTop=l.scrollHeight};
 addEventListener('resize',fit);i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Enter')chatSend()});chatDraw();chatStat();setTimeout(lobConnect,800);setInterval(chatStat,2000)};if(document.readyState=='loading')document.addEventListener('DOMContentLoaded',go);else go()})();
function chatSend(){const i=document.getElementById('gchatin');if(!i)return;const t=i.value.trim().slice(0,120);if(!t||!LOB.cl||LOB.state!='on')return;const now=Date.now();if(now-LOB.last<1500)return;LOB.last=now;
 try{LOB.cl.publish(LT+'chat'+(LOB.ch>1?LOB.ch:''),JSON.stringify({n:safeName(prof().name)||'Guardian',t:filt(t),ts:now}))}catch(e){}i.value=''}
setInterval(()=>{if($('globby')&&LOB.state=='on')lobDraw()},15000);
// ---- in-match chat ----
NET.chat=[];NET.clast=0;
function mchatDraw(){const b=$('mchatlog');if(!b)return;b.innerHTML=NET.chat.map(c=>`<div class="${c.me?'me':''}"><b>${esc(c.n)}:</b> ${esc(c.t)}</div>`).join('')||'<div class="gnote">Chat with your opponent here.</div>';b.scrollTop=b.scrollHeight}
function mchatSend(){const i=$('mchatin');if(!i)return;const t=i.value.trim().slice(0,120);if(!t)return;const now=Date.now();if(now-NET.clast<1000)return;NET.clast=now;
 const n=safeName(prof().name)||'You';netSend({t:'chat',n,txt:filt(t)});NET.chat.push({n,t:filt(t),me:1});NET.chat=NET.chat.slice(-60);i.value='';mchatDraw()}
function mchatGot(m){NET.chat.push({n:safeName(m.n)||'Opponent',t:filt(String(m.txt||'').slice(0,120))});NET.chat=NET.chat.slice(-60);mchatDraw();sfx('tab')}

function netMsg(t){const b=$('gnetmsg');if(b){b.innerHTML=t;b.classList.add('on');try{b.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}}}
function loadPeer(){return new Promise((ok,no)=>{if(window.Peer)return ok();const tm=setTimeout(()=>no(new Error('timeout')),6000);const s=document.createElement('script');s.src=PJS;s.onload=()=>{clearTimeout(tm);window.Peer?ok():no(new Error('load'))};s.onerror=()=>{clearTimeout(tm);no(new Error('load'))};document.head.appendChild(s)})}
function newCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';for(let k=0;k<5;k++)c+=A[Math.floor(Math.random()*A.length)];return c}
function netSend(m){try{if(NET.bc)NET.bc.postMessage(Object.assign({from:NET.role},m));else if(NET.conn&&NET.conn.open)NET.conn.send(m)}catch(e){}}
function netClose(){if(NET.role=='host')lobUnannounce();try{NET.conn&&NET.conn.close()}catch(e){}try{NET.peer&&NET.peer.destroy()}catch(e){}try{NET.bc&&NET.bc.close()}catch(e){}NET.role=NET.conn=NET.peer=NET.bc=null}
function useBC(){return /[?&]bc=1/.test(location.search)}
function netWire(onData){if(NET.bc){NET.bc.onmessage=e=>{if(e.data.from!==NET.role)onData(e.data)};return}
 NET.conn.on('data',onData);NET.conn.on('close',()=>{if(NET.role){netMsg('Your friend left the match.');if(S&&S.phase!='over')say('The connection was lost.','r')}})}
function netHost(){netClose();NET.role='host';NET.code=newCode();regDecks();
 netMsg('Starting online play...');
 const ready=c=>{NET.conn=c;netWire(onHostData)};
 if(useBC()){NET.bc=new BroadcastChannel('goe-'+NET.code);netWire(onHostData);netMsg(`Your code: <b class="gcode">${NET.code}</b><br>Send it to your friend. Waiting for them to join...`);return}
 loadPeer().then(()=>{NET.peer=new window.Peer('goe-eternea-'+NET.code);NET.peer.on('open',()=>{netMsg(`Your code: <b class="gcode">${NET.code}</b><br>Send it to your friend, or they can find you in Open matches below. Waiting for them to join...`);lobConnect();lobAnnounce()});NET.peer.on('connection',c=>{c.on('open',()=>ready(c))});NET.peer.on('error',e=>netMsg('Online play couldn\x27t start here ('+esc(e.type||'error')+'). Try the GitHub site.'))})
 .catch(()=>netMsg('Online play is blocked on this page. It works on the GitHub site: guardiansofeterneahtcg.github.io'))}
function netJoin(code){NET.chat=[];code=(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!=5){netMsg('Codes are 5 letters and numbers.');return}
 netClose();NET.role='guest';NET.code=code;regDecks();netMsg('Joining '+code+'...');
 const hello=()=>netSend({t:'hello',key:opts.you,deck:G.DECKS[opts.you],prof:prof()});
 if(useBC()){NET.bc=new BroadcastChannel('goe-'+code);netWire(onGuestData);hello();return}
 loadPeer().then(()=>{NET.peer=new window.Peer();NET.peer.on('open',()=>{const c=NET.peer.connect('goe-eternea-'+code,{reliable:true});c.on('open',()=>{NET.conn=c;netWire(onGuestData);hello()})});
  NET.peer.on('error',e=>netMsg(e.type=='peer-unavailable'?'No game found with that code.':'Couldn\x27t connect ('+esc(e.type||'error')+').'))})
 .catch(()=>netMsg('Online play is blocked on this page. It works on the GitHub site: guardiansofeterneahtcg.github.io'))}
function onHostData(m){if(m&&m.t=='chat')return mchatGot(m);
 if(m.t=='hello'&&!S){const gk='Friend:'+(m.key||'deck');G.DECKS[gk]=Object.assign({},m.deck||G.DECKS.Ignar,{name:(m.deck&&m.deck.name)||m.key||'Friend'});NET.gdeck=gk;NET.gprof=m.prof||{};startOnline(gk);return}
 if(m.t=='act'&&S&&S.online&&S.act==1&&S.phase!='over'){const L=G.legal(S),nk=x=>{const y=Object.assign({},x);delete y.aim;delete y.label;return JSON.stringify(y)},j=nk(m.a),hit=L.find(x=>JSON.stringify(x)==JSON.stringify(m.a))||L.find(x=>nk(x)==j);if(!hit&&m.a.t!='end')return netSync();
  const n0=S.ev.length;run(hit||m.a);render();fx(n0);netSync()}}
function startOnline(gk){cutSeen=new Set();lastAct=null;lobUnannounce();NET.chat=[];pigClear();rpStop();rp=null;const seed=((Math.random()*4e9)>>>0)||7;const MO={rg:3,mode:'build',lhp:3,chartL:true,lk2:3,nocatch:true,nosetup:true,lc:true};
 S=G.newGame(Object.assign({you:opts.you,them:gk,diff:'normal',seed,online:1},MO));S.online=1;const hp0=prof(),gp=NET.gprof||{};S.hname=safeName(hp0.name);S.hhelm=hp0.helm;S.gname=safeName(gp.name);S.ghelm=String(gp.helm||'');rec=null;seen.log=0;sel=null;mode=null;$('gnew').style.display='';
 $('gtitle').textContent=`Online: ${dname(opts.you)} vs ${dname(gk)}`;board();sfx('open');render();netSync()}
function netSync(){if(NET.role=='host'&&S)netSend({t:'state',st:JSON.stringify(S)})}
const SWAPW=[['You','They'],['Your','Their'],['you','they'],['your','their'],['yours','theirs']];
function flipText(t){return t.replace(/\b(You|They|Your|Their|you|they|your|their)\b/g,w=>{for(const [a,b] of SWAPW){if(w==a)return b;if(w==b)return a}return w})}
function flipState(st){const v=JSON.parse(st);v.p.reverse();v.p[0].name='You';v.p[1].name='Opponent';v.act=1-v.act;v.first=1-v.first;if(v.winner===0||v.winner===1)v.winner=1-v.winner;
 v.log.forEach(e=>{e.t=flipText(e.t);if(e.k=='t')e.k='o';else if(e.k=='o')e.k='t'});
 v.ev.forEach(e=>{['i','ti'].forEach(k=>{if(e[k]===0||e[k]===1)e[k]=1-e[k]})});v.online=1;v.guest=1;return v}
function onGuestData(m){if(m&&m.t=='chat')return mchatGot(m);if(m.t!='state')return;const was=S&&S.guest;const n0=was?S.ev.length:0;S=flipState(m.st);busy=false;
 if(!was){pigClear();rpStop();rp=null;rec=null;seen.log=0;sel=null;mode=null;$('gnew').style.display='';$('gtitle').textContent='Online match';board();sfx('open')}
 render();if(was)fx(n0)}
})();

;(function(){let q=0;function gfit(){q=0;const G=document.getElementById('gm');if(!G||!G.classList.contains('on'))return;if(innerWidth>1000){if(G.classList.contains('gfit')){G.classList.remove('gfit');G.style.removeProperty('--lw')}return}const m=G.querySelector('.gmain'),L=m&&m.querySelector('.glane');if(!L)return;
 const kids=[...m.children].filter(e=>{const s=getComputedStyle(e);return s.position!='absolute'&&s.position!='fixed'&&s.display!='none'});if(!kids.length)return;
 const top=Math.min(...kids.map(e=>e.getBoundingClientRect().top)),bot=Math.max(...kids.map(e=>e.getBoundingClientRect().bottom)),ps=getComputedStyle(m);
 const r=L.getBoundingClientRect();if(!r.height)return;const fixed=bot-top+parseFloat(ps.paddingTop)+parseFloat(ps.paddingBottom)-2*r.height;
 let w=Math.floor(((m.clientHeight-fixed)/2-3)*r.width/r.height);w=Math.max(46,Math.min(w,260));const cur=parseFloat(G.style.getPropertyValue('--lw'))||0;
 if(Math.abs(w-cur)>2){G.style.setProperty('--lw',w+'px');G.classList.add('gfit');ask()}}
 function ask(){if(!q)q=requestAnimationFrame(()=>requestAnimationFrame(gfit))}
 function mark(){const G=document.getElementById('gm');if(!G)return;G.classList.toggle('gselx',!!G.querySelector('.gc.sel'))}
 document.addEventListener('click',()=>{requestAnimationFrame(()=>requestAnimationFrame(mark))},true);document.addEventListener('touchend',()=>{setTimeout(mark,60)},true);
 setInterval(()=>{if(!document.hidden)mark()},150);setInterval(()=>{if(!document.hidden)gfit()},900);addEventListener('resize',ask);addEventListener('orientationchange',ask)})();
