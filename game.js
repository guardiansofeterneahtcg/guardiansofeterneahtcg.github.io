// Guardians of Eternea - playable match (rules engine + computer opponent + board UI)
(function(){
'use strict';
const G={};
// ---------------- card definitions (from cards.js) ----------------
const KIND={Creature:'C',Action:'A',Ring:'R',Perma:'P',Attachment:'T',Landscape:'L'};
const SPARKS=['Sparky','Sleeping Spark','Evolved Spark'];
function tagsFor(n){const t=[];if(/Trox/.test(n))t.push('trox');if(/Phoenix/.test(n))t.push('phoenix');if(SPARKS.includes(n))t.push('spark');
 if(/Sentinel/.test(n))t.push('sentinel');if(/^Pale /.test(n)||n=='Queen of the Pale')t.push('pale');if(/^Snowfolk/.test(n))t.push('snow');return t}
let DEF={};
function defs(){if(Object.keys(DEF).length)return DEF;(window.CARDS||[]).forEach(c=>{DEF[c.n]={name:c.n,kind:KIND[c.t]||'A',cont:c.c,stars:c.s||0,role:c.r||'',pw:c.p==null?(c.t=='Creature'?50:0):c.p,vg:c.v||0,
 tags:tagsFor(c.n),text:c.d||'',abil:c.a||'',img:c.img||'',art:c.art||'',type:c.t}});return DEF}
const DECKS={
 Ignar:{land:'Flare Peaks',list:[['Trox-Baby',2],['Phoenix-Baby',2],['Cinder',2],['Trap-Trap',2],['Frusk-Spirit',2],['Sparky',1],['Fruladin',2],['Rhoneus',2],['Forcy',1],['Trox-Teen',1],['Tunk - Sentinel',1],['Rotan',1],['Katunk - Sentinel',1],['Phoenix - Teen',1],['Sun Ring',1],['Ring Of Fury',2],['Flaming Bullet',2],['Boiling Blood',1],['Inferni Talisman',2],['Village 1/3',1],['Sparky Spark Spark',1],['Sleeping Spark',1],['Bellowdrake - Smith',1],['Baby Drake',1],['Meteor',1],['The Sky Is Falling',1],['Trox Beetle',2],['Evolved Spark',1],['Sparkified',1]]},
 Kronesis:{land:'Frostfang Peaks',list:[['Icyscrub',1],['Pale Shrimp',1],['Pale Jellyfish',1],['Pale Unicuda',2],['Pale Mimic',1],['Snowfolk Scout',1],['Frocrabula',2],['Snowfolk Iceguard',1],['Rimewall - Sentinel',1],['Unicuda',2],['Abyssal Angler',1],['Frost Narwhal',2],['Kronch Chomp',2],['Rimehorn Ram',1],['Pale Kraken',2],['Queen of the Pale',1],['Mermada',1],['Frosthold Warden',2],['Permafrost - Sentinel',1],['Megathero - Teen',1],['Ice Shard',2],['Thaw',1],['Shatter',1],['Riptide',1],['Cold Snap',1],['Blizzard',1],['Ring of Rime',2],['Pearl Bracelet',1],['Village 1/3',1],['Meteor',1],['The Sky Is Falling',1]]}
};
const short=n=>n.replace(' - Sentinel','').replace(' - Teen','-Teen').replace(' - Smith','').replace(' 1/3','').replace('The Sky Is Falling','Sky Is Falling');
G.short=short;
// ---------------- rng ----------------
function rnd(S){let t=(S.seed+=0x6D2B79F5)>>>0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const die=S=>1+Math.floor(rnd(S)*6);
// ---------------- setup ----------------
function mkPlayer(S,deckName,name){const D=defs(),dk=DECKS[deckName],deck=[];
 dk.list.forEach(([n,x])=>{for(let i=0;i<x;i++){const d=D[n];if(!d)return;deck.push(Object.assign({id:++S.uid},JSON.parse(JSON.stringify(d))))}});
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(rnd(S)*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 return{name,deckName,land:dk.land,deck,hand:[],disc:[],lanes:[null,null,null],open:1,lo:[false,true,false],lh:[0,0,0],built:0,ring:null,perma:null,hp:18,res:0,T:0,done:0,
  plays:0,sold:false,moved:false,attacked:false,flare:false,ff:false,kindle:false,firstC:false,rotan:-1,shrimpT:-1}}
G.newGame=function(o){const S={nocatch:!!o.nocatch,reshuf:!!o.reshuf,sd:o.sd||0,chartL:!!o.chartL,big:o.big,hits:!!o.hits,lk2:o.lk2||0,ovf:!!o.ovf,gl:!!o.gl,lk:o.lk||3,lhp:o.lhp||300,mode:o.mode||'',rg:o.rg||3,seed:(o.seed>>>0)||((Math.random()*4e9)>>>0),uid:0,p:[],log:[],ev:[],phase:'setup',diff:o.diff||'normal',turnNo:0,winner:null};
 const you=o.you||'Ignar',them=o.them||(you=='Ignar'?'Kronesis':'Ignar');
 S.p=[mkPlayer(S,you,'You'),mkPlayer(S,them,'Opponent')];if(o.diff=='expert'){S.boss=1;S.p[1].hp=S.p[1].mhp=23}
 S.p.forEach(P=>P.lh=[S.lhp,S.lhp,S.lhp]);S.first=rnd(S)<.5?0:1;S.act=0;if(S.mode=='build'&&o.sv=='two'){const q=S.p[1-S.first];q.open=2;q.lo[0]=true}S.sv=o.sv||'none';
 S.p.forEach(pl=>draw(S,pl,7,true));
 // computer places its free 1-star creatures right away
 S.twoSetup=!!o.online;const ai=S.p[1];if(!o.online)ai.hand.filter(c=>c.kind=='C'&&c.stars==1).sort((a,b)=>(b.pw+b.vg)-(a.pw+a.vg)).slice(0,3).forEach(c=>{const l=ai.lanes.findIndex((x,j)=>!x&&isOpen(S,1,j));if(l>=0){ai.hand.splice(ai.hand.indexOf(c),1);place(S,1,c,l)}});
 log(S,(S.first==0?'You go first':'Your opponent goes first')+'. The first player can\x27t attack on their first turn.','g');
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
function bellowFor(S,i,c){const b=S.p[i].lanes.find(x=>x&&x.name=='Bellowdrake - Smith');return b&&c.name!=b.name&&c.tags.includes(b.choice)}
function pow(S,i,c,t,att){const pl=S.p[i],o=S.p[opp(i)],L=laneOf(S,i,c);let p=c.pw+(c.bpw||0);if(S.mode=='blind'&&att&&pl.focus===L)p+=100;
 if(c.name=='Rhoneus'&&att&&!c.rho)p+=150;
 if(c.name=='Forcy'&&L>=0&&!o.lanes[L])p+=150;
 if(c.name=='Rimehorn Ram'&&att&&(L==0||L==2))p+=100;
 if(c.name=='Tunk - Sentinel'&&att&&t&&t.role=='Attacker')p+=100;
 if(pl.ring){const r=pl.ring.name;
  if(r=='Ring Of Fury'&&c.stars<=2&&c.cont=='Ignar'&&c.basePw<=150)p+=50;
  if(r=='Ring of Rime'&&att&&c.role=='Attacker'&&t&&iced(S,t))p+=50}
 if(c.name=='Unicuda'&&att&&t&&iced(S,t))p+=50;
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
function maxV(S,i,c){const pl=S.p[i];let v=c.vg+(c.bvg||0);const L=laneOf(S,i,c);
 if(c.tags.includes('snow')){[L-1,L+1].forEach(j=>{if(j>=0&&j<3&&pl.lanes[j]&&pl.lanes[j].name=='Snowfolk Iceguard')v+=50});if(onField(S,i,'Frosthold Warden'))v+=50}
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
 if(S.mode!='form')return o.lanes[L]||null;
 const here=o.lanes[a];if(here&&here.role=='Defender')return here;
 for(const j of[a-1,a+1]){const d=o.lanes[j];if(j>=0&&j<3&&d&&d.role=='Defender'&&d.blk!==S.turnNo&&!frozen(S,opp(i),d)){if(!S._peek)d.blk=S.turnNo;return d}}
 return here||null}
G.targetOf=targetOf;
function cost(S,i,card){let s=card.stars;if(card.tags.includes('phoenix')&&card.name!='Phoenix-Baby'&&S.p[i].kindle)s=Math.max(0,s-2);return s}
G.cost=cost;
// ---------------- creatures in and out ----------------
function place(S,i,card,lane){const pl=S.p[i];const c=card;c.dmg=0;c.bpw=0;c.bvg=0;c.basePw=c.pw;c.atk=0;c.playedT=pl.T;
 pl.lanes[lane]=c;if(pl.land=='Frostfang Peaks'&&!pl.firstC){c.bvg+=50;log(S,'Frostfang Peaks: '+short(c.name)+' gets +50 Vigor.','b')}pl.firstC=true;ev(S,{k:'place',id:c.id});return c}
function destroy(S,i,c,o){o=o||{};const pl=S.p[i],L=laneOf(S,i,c);if(L<0)return;pl.lanes[L]=null;pl.disc.push(c);
 ev(S,{k:'die',id:c.id,i,lane:L});
  if(c.tags.includes('pale'))pl.lanes.forEach(x=>{if(x&&has(x,'Queen of the Pale')&&(x.qb||0)<150){x.qb=(x.qb||0)+50;log(S,'Royal Brood! '+short(x.name)+' gets +50 Power.','b')}});
 if(!o.quiet)log(S,short(c.name)+(o.sac?' is sacrificed.':' is destroyed.'),o.sac?'g':'r');
 if(!o.sac&&!o.noHp&&c.role=='Attacker'&&c.stars>=3){pl.hp-=1;log(S,(i==0?'Your':'Their')+' Guardian loses 1 Health (a 3★+ Attacker fell).','r');ev(S,{k:'face',i,amt:1})}
 if(pl.perma&&pl.perma.name=='Sparkified'&&pl.perma.tgt==c.id)pl.perma.tgt=null;
 if(o.noTrig)return;
 if(c.tags.includes('spark'))pl.lanes.forEach(x=>{if(x&&x.name=='Evolved Spark'&&x.bpw<200){x.bpw=Math.min(200,x.bpw+100);log(S,'Evolved Spark gets +100 Power.','g')}});
 if(c.name=='Cinder'){const t=S.p[opp(i)].lanes[L];if(t){log(S,'Ember Burst hits '+short(t.name)+' for 50.','y');hurt(S,opp(i),t,50,{})}}
 if(c.name=='Abyssal Angler'&&o.by){const[bi,bc]=byId(S,o.by);if(bc){log(S,'Lure: the attacker gets Frozen.','b');freeze(S,bi,bc)}}
 checkDeaths(S)}
function hurt(S,i,c,amt,o){o=o||{};if(!c||laneOf(S,i,c)<0)return false;
 if(c.shield&&amt>0){c.shield=false;log(S,short(c.name)+'\x27s Shield blocks it.','g');return false}
 if(o.attack&&c.name=='Frocrabula')amt=Math.max(0,amt-50);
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
 pl.builtT=false;Object.assign(pl,{faced:false,plays:0,sold:false,moved:false,attacked:false,flare:false,ff:false});
 pl.lanes.forEach(c=>{if(c)c.atk=0});
 let n=1+(!S.nocatch&&o.hp-pl.hp>=3?1:0)+(pl.T==1&&pl.land=='Flare Peaks'?1:0);
 log(S,(i==0?'Your':'Their')+' turn '+pl.T+'. '+(i==0?'You draw ':'They draw ')+n+'.',i==0?'t':'o');
 draw(S,pl,n);pl.res=Math.min(9,pl.res+(S.rg||3)+(S.boss===i?1:0));
 if(pl.perma&&pl.perma.name=='Village 1/3'){pl.res=Math.min(9,pl.res+1);log(S,'Village: +1 Resource.','g')}
 if(pl.perma&&pl.perma.name=='Sparkified'&&!pl.lanes.some(x=>x&&x.id==pl.perma.tgt)){const ms=pl.lanes.filter(Boolean).sort((a,b)=>pow(S,i,b)-pow(S,i,a));if(ms.length){const T=ms[0];pl.perma.tgt=T.id;pl.perma.wasSpark=T.tags.includes('spark')&&!T.sparked;if(!T.tags.includes('spark')){T.tags.push('spark');T.sparked=1}log(S,'Sparkified moves to '+short(T.name)+'.','y')}}
 pl.lanes.forEach(c=>{if(!c)return;
  if(c.name=='Katunk - Sentinel'&&pl.perma&&pl.perma.name=='Village 1/3'&&c.bpw<200){c.bpw+=50;log(S,'Blazing Will: Katunk gets +50 Power.','y')}
  if(c.name=='Permafrost - Sentinel'&&pl.perma&&pl.perma.name=='Village 1/3'){const t=bestEnemy(S,i,x=>!frosted(S,opp(i),x)&&!noIce(x));if(t){log(S,'Eternal Watch:','b');frost(S,opp(i),t)}}
  if(c.name=='Phoenix - Teen'){const r=die(S);const was=c.form;c.form=r<=3?'spark':'sizzle';
   if(c.form=='spark'&&was!='spark'){const p=c.pw;c.pw=c.vg;c.vg=p;if(c.dmg>=maxV(S,i,c))c.dmg=maxV(S,i,c)-10}
   if(c.form!='spark'&&was=='spark'){const p=c.pw;c.pw=c.vg;c.vg=p}
   log(S,'Phoenix-Teen rolls a '+r+': '+(c.form=='spark'?'Spark Form (Power and Vigor swap).':'Sizzle Form (+100 Power).'),'y')}});
 checkDeaths(S);checkEnd(S)}
function endTurn(S){const i=S.act,pl=S.p[i],o=S.p[opp(i)];
 if(pl.ring&&pl.ring.name=='Sun Ring'){const ts=o.lanes.filter(x=>x&&x.dmg>0);if(ts.length){log(S,'Sun Ring burns every damaged enemy for 50.','y');ts.forEach(t=>hurt(S,opp(i),t,50,{}))}}
 pl.lanes.forEach(c=>{if(c&&c.name=='Trap-Trap'&&c.playedT!=pl.T){c.bpw-=100;log(S,'Burnout: Trap-Trap loses 100 Power.','y');if(c.pw+c.bpw<=0){destroy(S,i,c,{sac:true,quiet:true,noHp:true});log(S,'Trap-Trap burns out and is discarded.','g')}}});
 pl.done++;checkEnd(S);if(S.phase=='over')return;
 if(S.turnNo>=80){S.phase='over';S.winner=-1;log(S,'The match runs long and ends in a draw.','g');return}
 S.act=opp(i);startTurn(S)}
function checkEnd(S){const a=S.p[0].hp<=0,b=S.p[1].hp<=0;if(!a&&!b)return;S.phase='over';S.winner=a&&b?-1:a?1:0;
 log(S,S.winner==0?'Their Guardian falls. You win!':S.winner==1?'Your Guardian falls. You lose.':'Both Guardians fall. It\x27s a draw.','g')}
function bestEnemy(S,i,f){const o=opp(i);const ts=S.p[o].lanes.filter(x=>x&&(!f||f(x)));if(!ts.length)return null;return ts.sort((a,b)=>pow(S,o,b)-pow(S,o,a))[0]}
// ---------------- legal actions ----------------
G.legal=function(S){const i=S.act,pl=S.p[i],o=S.p[opp(i)],A=[];if(S.need)return [0,1,2].map(l=>({t:'focus',lane:l}));if(S.phase=='setup'){
  pl.hand.forEach(c=>{if(c.kind=='C'&&c.stars==1)pl.lanes.forEach((x,l)=>{if(!x&&isOpen(S,i,l))A.push({t:'setup',card:c.id,lane:l})})});A.push({t:'setupDone'});return A}
 if(S.phase!='main')return A;
 const mine=pl.lanes.filter(Boolean),theirs=o.lanes.filter(Boolean),targetable=theirs.filter(x=>x.name!='Forcy'),empt=[0,1,2].filter(l=>!pl.lanes[l]&&isOpen(S,i,l));if(S.mode=='build'&&pl.open<3&&pl.res>=laneCost(S,i)&&!pl.builtT)[0,1,2].forEach(l=>{if(!pl.lo[l])A.push({t:'build',lane:l})});
 if(pl.plays<2)pl.hand.forEach(c=>{if(cost(S,i,c)>pl.res)return;const P=x=>A.push(Object.assign({t:'play',card:c.id},x));const n=c.name;
  if(c.kind=='C'){
   if(n=='Trox-Teen')pl.lanes.forEach((x,l)=>{if(x&&x.name=='Trox-Baby')P({lane:l,label:'Evolve Trox-Baby'})});
   empt.forEach(l=>{if(n=='Snowfolk Scout'&&theirs.some(x=>!noIce(x))){theirs.filter(x=>!noIce(x)).forEach(t=>P({lane:l,tgt:t.id,label:'Frost '+short(t.name)}))}
    else if(n=='Bellowdrake - Smith'){P({lane:l,choice:'sentinel',label:'Boost Sentinels'});P({lane:l,choice:'spark',label:'Boost Sparks'})}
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
  }});
 if(!pl.sold){pl.hand.forEach(c=>A.push({t:'sell',card:c.id}));mine.forEach(c=>A.push({t:'sell',card:c.id,board:1}))}
 if(!pl.moved)mine.forEach(c=>empt.forEach(l=>A.push({t:'move',c:c.id,lane:l})));
if(S.mode=='build'&&!S.gl&&o.open>1)mine.forEach(c=>{if(canAttack(S,i,c)&&c.atk==0&&!targetOf(S,i,c)&&o.lo[laneOf(S,i,c)])A.push({t:'attack',c:c.id,raze:1})});
 mine.forEach(c=>{if(canAttack(S,i,c)&&c.atk==0&&!(S.mode=='ready'&&pl.faced&&!targetOf(S,i,c))){const L=laneOf(S,i,c);(S.mode=='form'&&c.role=='Attacker'?[L-1,L,L+1]:[L]).forEach(a=>{if(a>=0&&a<3)A.push({t:'attack',c:c.id,aim:a})})}});
 if(pl.land=='Flare Peaks'&&!pl.flare&&pl.res<9&&pl.hp>1)A.push({t:'flare'});
 A.push({t:'end'});return A};
// ---------------- applying actions ----------------
function take(arr,id){const k=arr.findIndex(c=>c.id==id);return k<0?null:arr.splice(k,1)[0]}
G.apply=function(S,a){const i=S.act,pl=S.p[i],o=S.p[opp(i)],oi=opp(i),who=i==0?'You':'They';
 if(a.t=='setup'){const c=take(pl.hand,a.card);place(S,i,c,a.lane);log(S,(i==0?'You place ':'They place ')+short(c.name)+' for free.',i==0?'t':'o');return}
 if(a.t=='setupDone'){if(S.twoSetup&&i==0){S.act=1;return}S.phase='main';S.act=S.first;startTurn(S);return}
 if(S.phase!='main')return;
 if(a.t=='end'){log(S,(i==0?'You end':'They end')+' the turn.',i==0?'t':'o');endTurn(S);return}
 if(a.t=='flare'){pl.flare=true;pl.hp-=1;pl.res=Math.min(9,pl.res+1);log(S,'Flare Peaks: '+(i==0?'you':'they')+' lose 1 Health for 1 Resource.','y');ev(S,{k:'face',i,amt:1});checkEnd(S);return}
 if(a.t=='sell'){pl.sold=true;let c;if(a.board){const L=pl.lanes.findIndex(x=>x&&x.id==a.card);c=pl.lanes[L];pl.lanes[L]=null;pl.disc.push(c);if(pl.perma&&pl.perma.tgt==c.id)pl.perma.tgt=null;
   if(c.role=='Attacker'&&c.stars>=3){pl.hp-=1;ev(S,{k:'face',i,amt:1})}}else{c=take(pl.hand,a.card);pl.disc.push(c)}
  pl.res=Math.min(9,pl.res+1);log(S,who+' sell '+short(c.name)+' for 1 Resource'+(a.board&&c.role=='Attacker'&&c.stars>=3?' (−1 Health)':'')+'.','g');ev(S,{k:'sell'});checkDeaths(S);checkEnd(S);return}
 if(a.t=='move'){pl.moved=true;const L=pl.lanes.findIndex(x=>x&&x.id==a.c);const c=pl.lanes[L];pl.lanes[L]=null;pl.lanes[a.lane]=c;log(S,who+' move '+short(c.name)+' to lane '+(a.lane+1)+'.',i==0?'t':'o');ev(S,{k:'move',id:c.id});checkDeaths(S);return}
 if(a.t=='build'){const cs=laneCost(S,i);pl.res-=cs;const nl=(a.lane!=null&&!pl.lo[a.lane])?a.lane:nextLane(S,i);pl.lo[nl]=true;pl.lh[nl]=S.lhp;pl.open++;pl.builtT=true;pl.built++;log(S,who+' build lane '+(nl+1)+' for '+cs+(cs==1?' Resource':' Resources')+'.',i==0?'t':'o');ev(S,{k:'place'});return}
 if(a.t=='focus'){const P=S.p[0],B=S.p[1];if(S.need.kind=='atk')P.focus=a.lane;else P.dfocus=a.lane;S.need=null;
  const af=S.act==0?P.focus:B.focus,df=S.act==0?B.dfocus:P.dfocus;
  log(S,(S.act==0?'You strike at lane '+(af+1)+'. They guard lane '+(df+1):'They strike at lane '+(af+1)+'. You guard lane '+(df+1))+'.'+(af===df?' Same lane! The guard is ready for it.':''),af===df?'b':'y');return}
 if(a.t=='attack'&&a.raze){const c=pl.lanes.find(x=>x&&x.id==a.c),L=laneOf(S,i,c),o=S.p[opp(i)];pl.attacked=true;c.atk++;const dm=S.chartL?chart(pow(S,i,c,null,true)):S.hits?(pow(S,i,c,null,true)>=(S.big||9999)?2:1):pow(S,i,c,null,true);o.lh[L]-=dm;log(S,short(c.name)+' hits '+(i==0?'their':'your')+' empty lane '+(L+1)+' for '+dm+(S.chartL?' damage ('+(S.lhp-Math.max(0,o.lh[L]))+'/'+S.lhp+').':' ('+Math.max(0,o.lh[L])+' left).'),'y');if(o.lh[L]<=0){o.lo[L]=false;o.open--;o.lh[L]=S.lhp;log(S,(i==0?'Their':'Your')+' lane '+(L+1)+' is destroyed!','r');if(S.lk2){o.hp-=S.lk2;S.ld=(S.ld||0)+1;log(S,(i==0?'Their':'Your')+' Guardian loses '+S.lk2+' Health.','r');ev(S,{k:'face',i:oi,amt:S.lk2,hit:1})}}ev(S,{k:'atk',id:c.id,i,al:L,ti:opp(i),tl:-1,el:elemOf(c),st:c.stars});checkEnd(S);return}
 if(a.t=='attack'){const c=pl.lanes.find(x=>x&&x.id==a.c);pl.attacked=true;c._aim=a.aim;doAttack(S,i,c,false);if(c)c._aim=null;checkEnd(S);return}
 if(a.t!='play')return;
 const c=take(pl.hand,a.card),cs=cost(S,i,c);pl.res-=cs;pl.plays++;const n=c.name;
 log(S,who+' play '+short(n)+(cs?' ('+cs+'★)':'')+'.',i==0?'t':'o');ev(S,{k:'play',kind:c.kind,i,name:n});
 if(c.tags.includes('phoenix')&&n!='Phoenix-Baby'&&pl.kindle){pl.kindle=false}
 const T=a.tgt!=null?byId(S,a.tgt)[1]:null;
 if(c.kind=='C'){
  let lane=a.lane;
  if(n=='Trox-Teen'&&pl.lanes[lane]&&pl.lanes[lane].name=='Trox-Baby'){const b=pl.lanes[lane];pl.lanes[lane]=null;pl.disc.push(b);place(S,i,c,lane);c.bvg+=50;log(S,'Trox-Baby grows into Trox-Teen (+50 Vigor).','y')}
  else place(S,i,c,lane);
  if(n=='Phoenix-Baby'){pl.kindle=true;log(S,'Kindle: the next Phoenix costs 2 less.','y')}
  if(n=='Icyscrub'){draw(S,pl,1);log(S,'Burrow: draw a card.','b')}
  if(n=='Pale Shrimp'){pl.shrimpT=pl.T;log(S,'Flicker: other Pale creatures get +50 Power this turn.','b')}
  if(n=='Snowfolk Scout'&&T){log(S,'Spotter:','b');frost(S,oi,T)}
  if(n=='Bellowdrake - Smith'){c.choice=a.choice||'spark';log(S,'Spark Brighter: '+(c.choice=='spark'?'Sparks':'Sentinels')+' get +50 Power and +50 Vigor.','y')}
  if(n=='Pale Mimic'&&T){c.copy=T.copy||T.name;log(S,'Copycat: Mimic copies '+short(T.name)+'.','b')}
  if(n=='Frost Narwhal'){const ts=o.lanes.filter(x=>x&&frosted(S,oi,x));if(ts.length){log(S,'Ice Breaker hits every Frosted enemy for 50.','b');ts.forEach(t=>hurt(S,oi,t,50,{}))}}
  if(n=='Megathero - Teen'){const k=o.lanes.filter(x=>x&&iced(S,x)).length;c.pw=Math.min(450,50+200*k);c.basePw=c.pw;if(k==3)c.bvg+=100;log(S,'Megathero rises with '+c.pw+' Power.','b')}
  if(pl.land=='Frostfang Peaks'&&!pl.ff){const L=laneOf(S,i,c),t=o.lanes[L];if(t&&!frosted(S,oi,t)&&!noIce(t)){pl.ff=true;log(S,'Frostfang Peaks:','b');frost(S,oi,t)}}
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
  case 'Blizzard':o.lanes.slice().forEach(x=>{if(x&&!hurt(S,oi,x,50,{}))frost(S,oi,x)});break;
 }
 checkDeaths(S);checkEnd(S)};
function doAttack(S,i,c,extra){const pl=S.p[i],oi=opp(i),o=S.p[oi];if(!c||laneOf(S,i,c)<0)return;c.atk++;
 const t=targetOf(S,i,c);
 if(c.bracelet){const ac=o.lanes[laneOf(S,i,c)];if(ac){log(S,'Pearl Bracelet:','b');frost(S,oi,ac)}}
 if(!t&&S.gl&&S.mode=='build'&&laneTgt(S,i,c)>=0){const L=laneTgt(S,i,c),dm=pow(S,i,c,null,true);o.lh[L]-=dm;log(S,short(c.name)+' hits '+(i==0?'their':'your')+' lane '+(L+1)+' for '+dm+' ('+Math.max(0,o.lh[L])+' left).','y');ev(S,{k:'atk',id:c.id,i,al:laneOf(S,i,c),ti:oi,tl:-1,el:elemOf(c),st:c.stars});
  if(o.lh[L]<=0){o.lo[L]=false;o.open--;o.lh[L]=S.lhp;o.hp-=S.lk;S.ld=(S.ld||0)+1;log(S,(i==0?'Their':'Your')+' lane '+(L+1)+' is destroyed! '+(i==0?'Their':'Your')+' Guardian loses '+S.lk+' Health.','r');ev(S,{k:'face',i:oi,amt:S.lk,hit:1})}checkEnd(S);return}
 if(!t){pl.faced=true;const p=pow(S,i,c,null,true),h=chart(p);if(c.name=='Rhoneus')c.rho=1;o.hp-=h;log(S,short(c.name)+' hits '+(i==0?'their':'your')+' Guardian with '+p+' Power: −'+h+' Health.','r');ev(S,{k:'atk',id:c.id,i,al:laneOf(S,i,c),ti:oi,tl:-1,el:elemOf(c),st:c.stars});ev(S,{k:'face',i:oi,amt:h,by:c.id,hit:1});checkEnd(S);return}
 if(!has(t,'Kronch Chomp')){const k=o.lanes.find(x=>x&&x.name=='Kronch Chomp'&&x.id!=t.id);if(k){log(S,'Chomp! Kronch bites '+short(c.name)+' for 50 first.','b');if(hurt(S,i,c,50,{}))return}}
 const p=pow(S,i,c,t,true);if(c.name=='Rhoneus')c.rho=1;
 log(S,short(c.name)+' attacks '+short(t.name)+' for '+p+'.',i==0?'t':'o');ev(S,{k:'atk',id:c.id,tgt:t.id,i,al:laneOf(S,i,c),ti:oi,tl:laneOf(S,oi,t),el:elemOf(c),st:c.stars});
 const tn=t.name,tCopy=t.copy,anyOtherPale=o.lanes.some(x=>x&&x.id!=t.id&&x.tags.includes('pale'));
 const sb=S.mode=='ready'&&!t.atk&&!frozen(S,oi,t)?Math.floor(pow(S,oi,t,null,false)*(t.role=='Defender'?1:.5)):0;
 const rv0=remV(S,oi,t),tL=laneOf(S,oi,t);
 const killed=hurt(S,oi,t,p,{attack:1,by:c.id});
 if(S.ovf&&S.gl&&S.mode=='build'&&killed&&p>rv0&&tL>=0&&o.lo[tL]&&!o.lanes[tL]){const ov=p-rv0;o.lh[tL]-=ov;log(S,'Overflow: '+ov+' spills onto lane '+(tL+1)+' ('+Math.max(0,o.lh[tL])+' left).','y');if(o.lh[tL]<=0){o.lo[tL]=false;o.open--;o.lh[tL]=S.lhp;o.hp-=S.lk;S.ld=(S.ld||0)+1;log(S,'Lane '+(tL+1)+' is destroyed! Guardian loses '+S.lk+' Health.','r');ev(S,{k:'face',i:oi,amt:S.lk,hit:1});checkEnd(S)}}
 if(sb>0&&laneOf(S,i,c)>=0){log(S,short(tn)+' strikes back for '+sb+'.','y');ev(S,{k:'atk',id:t.id,tgt:c.id,i:oi,al:laneOf(S,oi,t)<0?laneOf(S,i,c):laneOf(S,oi,t),ti:i,tl:laneOf(S,i,c),el:elemOf(t),st:t.stars});hurt(S,i,c,sb,{})}
 if(laneOf(S,i,c)>=0){
  if(tn=='Trox Beetle'){log(S,'Molten Shell burns '+short(c.name)+' for '+Math.floor(p/2)+'.','y');hurt(S,i,c,Math.floor(p/2),{})}
  if(tn=='Pale Kraken'||tCopy=='Pale Kraken'){log(S,'Thorns!','b');hurt(S,i,c,50,{})}
  if(laneOf(S,i,c)>=0&&(tn=='Pale Jellyfish'||tCopy=='Pale Jellyfish')){log(S,'Sting!','b');frost(S,i,c);if(anyOtherPale)hurt(S,i,c,50,{})}
  if(laneOf(S,i,c)>=0&&tn=='Mermada')frost(S,i,c)}
 if(killed&&laneOf(S,i,c)>=0){
  if(c.name=='Rotan'&&pl.rotan!=pl.T){pl.rotan=pl.T;pl.res=Math.min(9,pl.res+1);log(S,'Soul Steal: +1 Resource.','y')}
  if(!extra&&c.atk<2){let again=false;
   if(c.talisman){again=true;log(S,'Inferni Talisman: '+short(c.name)+' attacks again!','y')}
   else if(c.name=='Fruladin'){const r=die(S);if(r>=5){again=true;log(S,'Burning Passion: rolled a '+r+', Fruladin attacks again!','y')}else log(S,'Burning Passion: rolled a '+r+'.','g')}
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
G.aiNext=function(S){const i=S.act,A=G.legal(S),hard=S.diff=='hard'||S.diff=='expert'||S.diff=='expert1',expert=S.diff=='expert'||S.diff=='expert1',x2=0;
 if(S.mode=='build'){const rz=A.filter(a=>a.raze);if(rz.length){const pl=S.p[i],o=S.p[opp(i)];if((S.razeMode!='rare'&&o.open>=pl.open)||rnd(S)<(S.razeP||.4))return rz[0]}}
 if(S.mode=='build'&&A.some(a=>a.t=='build')){const pl=S.p[i],o=S.p[opp(i)],full=[0,1,2].every(l=>!isOpen(S,i,l)||pl.lanes[l]),hasC=pl.hand.some(c=>c.kind=='C'&&cost(S,i,c)<=pl.res-laneCost(S,i));if(o.open>pl.open||(full&&(hasC||pl.res>=5))||(pl.T>=3&&rnd(S)<.35))return{t:'build'}}
 if(S.phase!='main')return{t:'end'};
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
 if(expert&&sc.length){sc.sort((x,y)=>y[0]-x[0]);const C=sc.slice(0,5).map(x=>x[1]).concat([{t:'end'}]);let eb=null,ev2=-1e9;
  C.forEach(a=>{let tot=0;for(let r=0;r<2;r++){const s=clone(S);s.seed=(s.seed+r*104729+7)>>>0;G.apply(s,a);if(a.t!='end')rollTurn(s,i,14);if(S.xo)rollTurn(s,opp(i),14);tot+=evalS(s,i,true)}const v=tot/2;if(v>ev2){ev2=v;eb=a}});
  return eb||{t:'end'}}
 return(best&&bv>(hard?.4:1.2))?best:{t:'end'}};
// hint for the player whose turn it is: what a Hard opponent would do in their shoes (never changes S)
G.hint=function(S){if(S.need)return null;const pl=S.p[S.act];
 if(S.phase=='setup'){const c=pl.hand.filter(c=>c.kind=='C'&&c.stars==1).sort((a,b)=>(b.pw+b.vg)-(a.pw+a.vg))[0];const l=pl.lanes.findIndex((x,j)=>!x&&isOpen(S,S.act,j));return c&&l>=0?{t:'setup',card:c.id,lane:l}:{t:'setupDone'}}
 if(S.phase!='main')return null;const s=clone(S);s.diff='hard';return G.aiNext(s)};
G.DECKS=DECKS;G.defs=defs;
window.GOEGame=G;
})();
// =====================================================================
// Board UI
(function(){
'use strict';
const G=window.GOEGame,$=id=>document.getElementById(id);
const sfx=(n,v)=>{try{window.SFX&&window.SFX(n,v)}catch(e){}};
let S=null,sel=null,mode=null,busy=false,seen={log:0},opts={you:'Ignar',diff:'normal'};
let rec=null,rp=null,hintC={k:'',a:null},hintOpen=false,pig={turn:-1,since:99,n:0,timer:null};
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let hintsOn=store.get('goe-hints',true);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ORB={Ignar:'fire',Kronesis:'water',Share:'share'};
const orb=(k,big)=>`<img class="gorb" src="res/${k}${big?'_l':''}.png" alt="">`;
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
.gopt{background:linear-gradient(#00000038,#00000070),url(wood3.png) 0 0/192px 96px #4a3622!important;box-shadow:inset 1px 1px 0 #9a7a52,inset -1px -1px 0 #1e140a,0 2px 4px #0008!important}
.gopt.on{background:linear-gradient(#ffcf6a22,#00000040),url(wood3.png) 0 0/192px 96px #6a4a28!important;outline:2px solid var(--yel)}
.gopt.gnewdk{background:linear-gradient(#00000060,#00000090),url(wood3.png) 0 0/192px 96px #3a2a1a!important}.gopt:disabled{opacity:.5;cursor:default}
.gnewdk{border-style:dashed}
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
.gg img{width:34px;height:34px;image-rendering:pixelated}
.ghp{width:110px;height:14px;background:#300;border:1px solid #000;position:relative}
.ghp i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#2fbf2f,#0b7a0b)}
.ghp b{position:absolute;inset:0;font:700 11px "Alegreya Sans",sans-serif;color:#fff;text-align:center;line-height:13px;text-shadow:1px 1px 0 #000}
.gst{font:600 13px "Alegreya Sans",sans-serif;color:#e8d8b8;display:flex;align-items:center;gap:3px;padding:2px 6px;background:#0005;border:1px solid #000}
.gst img{width:18px;height:18px;image-rendering:pixelated}
.gslot{width:64px;height:40px;border:1px dashed #8a7a5a;background:#0003;font:600 10px "Alegreya Sans",sans-serif;color:#b9a888;display:grid;place-items:center;text-align:center;cursor:pointer;overflow:hidden;line-height:1.05;padding:1px}
.gslot.full{border-style:solid;border-color:#c9a24a;color:#ffd27a;background:#3a2a14}
.glanes{display:grid;grid-template-columns:repeat(3,minmax(0,150px));justify-content:center;gap:8px 28px;justify-items:center;padding:4px 0}
.glane{width:100%;max-width:150px;aspect-ratio:.72;border:2px dashed #6a5a42;background:#0002;display:grid;place-items:center;position:relative;border-radius:4px;color:#7a6a52;font:600 12px "Alegreya Sans",sans-serif}
.glane{position:relative}.gfoc{position:absolute;left:50%;transform:translateX(-50%);bottom:-2px;font:800 11px Cinzel,serif;padding:1px 5px;border:1px solid #000;white-space:nowrap;z-index:3}.gfoc.a{background:#ffb02a;color:#2a1000}.gfoc.d{background:#8fd3ff;color:#001a2a;top:-2px;bottom:auto}.gfp{min-width:0!important;padding:8px 10px!important}
.gc.spent{transform:rotate(-7deg);filter:brightness(.6) saturate(.6)}.gc.spent::after{content:'SPENT';position:absolute;left:50%;top:40%;transform:translateX(-50%) rotate(7deg);font:800 11px Cinzel,serif;background:#000c;color:#ff981f;padding:1px 5px;border:1px solid #ff981f;z-index:4}
.glh{display:block;font:700 11px Cinzel,serif;color:#e8c068;margin-top:4px}.gclosed{color:#7a6a52;font-style:italic}.glane:has(.gclosed){background:repeating-linear-gradient(45deg,#0000 0 8px,#0003 8px 16px);border-style:dotted!important;opacity:.7}
.gonline{margin:14px auto 4px;max-width:560px;padding:12px 16px 14px;background:url(stone.png) var(--stone,#4a4034);background-size:128px;image-rendering:pixelated;border:2px solid var(--edge,#1a140e);box-shadow:inset 1px 1px 0 var(--hi,#7a6a52),inset -1px -1px 0 #2a241c,0 6px 18px #000a;text-align:center}
.gonline h3{margin:0 0 4px}.gonline *{image-rendering:auto}.gonline .gnote{color:#e8d8b8;text-shadow:1px 1px 0 #000}
.gonline .gtog{justify-content:center;flex-wrap:wrap}
.gchat{height:150px;overflow:auto;background:#0008;border:1px solid #000;padding:6px 8px;font-size:13px;line-height:1.35;margin-top:6px;text-align:left}.gchat .me b{color:#9fe09f}.gchat b{color:#ffd27a}.glob{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 8px;background:#0007;border:1px solid #000;margin-top:5px}.mchat{margin-top:8px}.mchat .gchat{height:110px}#gnetmsg{margin:0}#gnetmsg.on{margin-top:10px;padding:8px 10px;background:#0009;border:1px solid #000;box-shadow:inset 0 0 0 1px #5a4a36;color:#f2e6cf;text-align:center}
.gcode{display:inline-block;font:800 30px Cinzel,serif;letter-spacing:6px;color:#ffb02a;background:#000a;border:2px solid #8a6a2a;padding:2px 12px;margin:6px 0;text-shadow:2px 2px 0 #000}
.gmid{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin:10px 0;font:600 14px "Alegreya Sans",sans-serif;color:var(--yel);text-shadow:1px 1px 0 #000;text-align:center;position:relative}
.gmid::before{content:"";position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;background:linear-gradient(90deg,#0000,#8a6a2a 12%,#e8c068 50%,#8a6a2a 88%,#0000);box-shadow:0 1px 0 #000a,0 -1px 0 #000a}
.gmid span{position:relative;padding:4px 14px;background:#231d16;border:1px solid #8a6a2a;box-shadow:inset 1px 1px 0 #5a4e3c,0 2px 6px #000a;max-width:86%}
.garena{position:relative;display:flex;flex-direction:column;gap:4px;isolation:isolate;border:1px solid #000;box-shadow:inset 0 0 40px #000c}
.gfloor{position:absolute;left:0;right:0;top:0;bottom:0;z-index:-1;background-size:720px auto;background-repeat:repeat;image-rendering:pixelated;pointer-events:none}
.gfloor.ig{background-image:linear-gradient(#0006,#0004),url(arena/ignar.jpg)}
.gfloor.kr{background-image:linear-gradient(#06142eb0,#06142e99),url(arena/kronesis.jpg)}
.gfloorw{position:absolute;left:0;right:0;bottom:0;top:calc(var(--split,50%) - 16px);z-index:-1;pointer-events:none;filter:drop-shadow(0 -2px 1px #0009)}
.gfloorw .gfloor{-webkit-mask:radial-gradient(circle 17px at 50% 0,#0000 96%,#000 100%) top/34px 17px repeat-x,linear-gradient(#000,#000) 0 16px/100% 100% no-repeat;mask:radial-gradient(circle 17px at 50% 0,#0000 96%,#000 100%) top/34px 17px repeat-x,linear-gradient(#000,#000) 0 16px/100% 100% no-repeat}
.garena .gzone{background:none!important;box-shadow:none!important;border-color:#0000!important}
.garena .gmid::before{opacity:.35}
.garena .glane{border:2px solid #fff3;background:#0004;box-shadow:inset 0 0 14px #000a}
.garena .gzone.ig .glane{border-color:#ffb02a77;box-shadow:inset 0 0 16px #ff6a1a44,0 0 10px #ff6a1a33;color:#ffcf8a}
.garena .gzone.kr .glane{border-color:#8fd3ff88;box-shadow:inset 0 0 16px #4aa8e844,0 0 10px #8fd3ff33;color:#cfeeff}
@media (min-width:760px){.garena .glanes{transform:perspective(1000px) rotateX(14deg);transform-origin:50% 60%}}
.ghand .gc{transition:transform .12s steps(3)}
.ghand .gc:hover{transform:translateY(-12px) scale(1.06);z-index:3;position:relative}
.gc.sel{animation:gselp 1s steps(4) infinite}
@keyframes gselp{50%{box-shadow:0 0 0 2px #ffe94a,0 0 18px #ffd000}}
.gbanner{position:absolute;left:0;right:0;top:42%;z-index:40;pointer-events:none;text-align:center;font:700 30px "Cinzel","Alegreya Sans",serif;letter-spacing:4px;color:#fff;text-shadow:0 2px 0 #000,0 0 18px #fff8;padding:10px 0;background:linear-gradient(90deg,#0000,#000c 20%,#000c 80%,#0000)}
.gbanner.ig{color:#ffd08a;text-shadow:0 2px 0 #000,0 0 18px #ff6a1a}.gbanner.kr{color:#d8f4ff;text-shadow:0 2px 0 #000,0 0 18px #4aa8e8}
.gvig{position:absolute;inset:0;z-index:35;pointer-events:none;box-shadow:inset 0 0 90px 30px #c41a0a}
.gwhite{position:absolute;inset:0;z-index:34;pointer-events:none;background:#fff}
.gshard{position:absolute;z-index:16;pointer-events:none}
.gzone{padding:6px;position:relative;border:1px solid #000;display:flex;flex-direction:column;gap:4px}
.gzone.opp{background:linear-gradient(#5a1c1270,#2a0e0a80);box-shadow:inset 0 0 0 1px #a0402a55,inset 0 -18px 30px -18px #000}
.gzone.me{background:linear-gradient(#0e223a80,#16344c70);box-shadow:inset 0 0 0 1px #3a7aa055,inset 0 18px 30px -18px #000}
#gfx{position:absolute;inset:0;pointer-events:none;z-index:15;overflow:hidden}
.gplace{position:absolute;display:block;border:3px solid #fff;box-sizing:border-box}
.gpart{position:absolute;display:block;image-rendering:pixelated;box-shadow:0 0 0 1px #0004}
.gring{position:absolute;display:block;width:70px;height:70px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 10px #fff8}
.gring.fire{border-color:#ffb02a;box-shadow:0 0 14px #ff6a1a}.gring.spark{border-color:#ffe94a;box-shadow:0 0 14px #ffd000}.gring.ice{border-color:#d8f4ff;box-shadow:0 0 14px #8fd3ff}.gring.sea{border-color:#7fd8ff;box-shadow:0 0 14px #2a9ad8}.gring.arcane{border-color:#c08aff;box-shadow:0 0 14px #8a4ad8}.gring.dust{border-color:#b9a888;box-shadow:none}.gring.blood{border-color:#ff5a3a;box-shadow:0 0 10px #a01010}
.gproj{position:absolute;left:0;top:0;display:block;width:30px;height:30px;border-radius:50%}
.gproj.big{width:46px;height:46px}
.gproj.fire{background:radial-gradient(circle at 60% 50%,#fffbe0 0 22%,#ffb02a 40%,#ff5a1a 62%,#c42a0a00 72%);box-shadow:0 0 16px 6px #ff6a1a99;border-radius:40% 60% 60% 40%/50%}
.gproj.ice{width:46px;height:14px;border-radius:0;background:linear-gradient(90deg,#4aa8e800,#8fd3ff 30%,#ffffff 85%);clip-path:polygon(0 50%,70% 0,100% 50%,70% 100%);box-shadow:0 0 10px #8fd3ff}
.gproj.ice.big{width:64px;height:20px}
.gproj.sea{background:radial-gradient(circle at 40% 35%,#ffffff 0 14%,#7fd8ff 30%,#2a9ad8 60%,#0d5a9a00 72%);box-shadow:0 0 12px 4px #2a9ad899}
.gproj.arcane{background:radial-gradient(circle,#ffffff 0 16%,#c08aff 38%,#8a4ad8 60%,#5a2a9a00 72%);box-shadow:0 0 14px 5px #8a4ad899}
.gvig{position:absolute;inset:0;display:block;box-shadow:inset 0 0 90px 30px #c0100099}
.gc{position:relative;width:100%;height:100%;cursor:pointer;border-radius:0;overflow:hidden;background:#111;box-shadow:0 3px 6px #000a;transition:transform .15s steps(2)}
.gc>img.full{width:100%;height:100%;object-fit:cover;image-rendering:pixelated;display:block}
.gcf{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:4px 3px;gap:2px;text-align:center;border:3px solid #6a1e10;background:linear-gradient(#8a2a14,#3a1208)}
.gcf.Kronesis{border-color:#123a5a;background:linear-gradient(#1f5f8f,#0b2238)}.gcf.Share{border-color:#555;background:linear-gradient(#7a7a84,#2e2e36)}
.gcf b{font:700 10px Cinzel,serif;color:#ffe6b0;line-height:1.05;text-shadow:1px 1px 0 #000}
.gcf img{flex:1;min-height:0;max-width:92%;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 2px 2px #000a)}
.gcf i{font:400 8.5px/1.1 "Alegreya Sans",sans-serif;color:#f0e2c8;font-style:normal;max-height:4.4em;overflow:hidden}
.gbad{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:2px 3px;background:linear-gradient(#0000,#000d 40%)}
.gbad span{font:700 12px "Alegreya Sans",sans-serif;color:#fff;text-shadow:1px 1px 0 #000;display:flex;align-items:center;gap:1px}
.gbad img{width:14px;height:14px;image-rendering:pixelated}
.gbad .hurt{color:#ff6b5a}.gbad .up{color:#7dff7d}.gbad .down{color:#9cd4ff}
.gfx{position:absolute;top:2px;left:2px;display:flex;gap:1px}
.gfx img{width:16px;height:16px;image-rendering:pixelated;filter:drop-shadow(1px 1px 0 #000)}
.gcost{position:absolute;top:2px;right:2px;font:700 12px "Alegreya Sans",sans-serif;color:#fff;background:#000b;border:1px solid #000;padding:0 3px;display:flex;align-items:center;gap:1px}
.gcost .gorb{width:14px;height:14px}
.gorb{image-rendering:pixelated;vertical-align:middle}
.gc.frost{box-shadow:0 0 0 2px #9cd4ff,0 3px 6px #000a}.gc.frozen{box-shadow:0 0 0 3px #e8f6ff,0 0 10px #9cd4ff}
.gc.sel{outline:3px solid var(--yel);outline-offset:1px;transform:translateY(-3px)}
.glane.tg,.gc.tg,.gslot.tg,.gface.tg{outline:3px solid #3f3;outline-offset:1px;animation:gpulse .8s steps(2) infinite;cursor:pointer}
@keyframes gpulse{50%{outline-color:#bfffbf}}
.gc.act{box-shadow:0 0 0 2px #ffd200,0 0 8px #ffb000}
.gc.shake{animation:gshake .35s steps(4)}
@keyframes gshake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.ghand{display:flex;justify-content:safe center;gap:6px;overflow-x:auto;padding:6px 4px 8px;min-height:130px;background:#1c1712;border:1px solid var(--edge)}
.ghand .gcard{flex:none;width:86px;height:124px}
.ghand .gc.dim{filter:brightness(.55) saturate(.6)}
.ginfo{padding:8px;border-bottom:2px solid var(--edge);min-height:120px;font:14px/1.35 "Alegreya Sans",sans-serif;color:#e8d8b8;overflow:auto;max-height:46%}
.ginfo h4{margin:0 0 2px;font:700 16px Cinzel,serif;color:var(--or);text-shadow:1px 1px 0 #000}
.ginfo .sub{color:#b9a888;font-size:12px;margin-bottom:4px}
.ginfo .bt{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
.gbtn{min-height:32px;padding:3px 10px;background:linear-gradient(#ffffff22,#0003),url(wood3.png) #5b3a20;background-size:auto,192px;image-rendering:pixelated;border:2px solid var(--edge);box-shadow:inset 1px 1px 0 #8a7a62;color:var(--or);font:700 13px "Alegreya Sans",sans-serif;text-shadow:1px 1px 0 #000;cursor:pointer}
.gbtn:hover{filter:brightness(1.2)}.gbtn:disabled{opacity:.45;cursor:default;filter:none}
.gbtn.big{min-height:40px;font-size:15px}
.gctl{display:flex;flex-wrap:wrap;gap:5px;padding:8px;border-bottom:2px solid var(--edge)}
.gflags{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px;border-bottom:2px solid var(--edge);font:600 12px "Alegreya Sans",sans-serif}
.gflags span{padding:1px 6px;background:#0005;border:1px solid #000;color:#b9a888}.gflags span.ok{color:#7dff7d}.gflags span.used{color:#777;text-decoration:line-through}
.glog{flex:1;overflow:auto;padding:6px 8px;font:13px/1.35 "Alegreya Sans",sans-serif;background:url(paper.png) #d8c49a;background-size:256px;color:#2a1a0e}
.glog p{margin:0 0 2px}.glog .t{color:#0a2fbf}.glog .o{color:#6a1e8a}.glog .r{color:#a01010}.glog .y{color:#7a4a00}.glog .b{color:#0b5a8a}.glog .g{color:#333}
.gfloat{position:absolute;z-index:5;pointer-events:none;font:700 20px "Alegreya Sans",sans-serif;color:#ff3b2b;text-shadow:1px 1px 0 #000,0 0 3px #000;animation:gfloat 1.1s steps(9) forwards}
.gfloat.face{color:#ffd200;font-size:24px}.gfloat.ice{color:#bfe8ff;font-size:16px}
@keyframes gfloat{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-38px);opacity:0}}
.gover{position:absolute;inset:0;background:#000b;display:grid;place-items:center;z-index:9}
.gover .panel{padding:18px 24px;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}
.gover h3{margin:0;font:700 28px Cinzel,serif}

.glane .gcf{padding-bottom:20px}
.gpop{position:absolute;z-index:7;background:#2b241cf2;border:2px solid var(--edge);box-shadow:inset 0 0 0 1px #6d6150,0 6px 14px #000c;padding:6px;display:flex;flex-direction:column;gap:4px;min-width:150px;max-width:220px}
.gpop .gph{display:flex;align-items:center;gap:6px}.gpop .gph b{flex:1;font:700 13px Cinzel,serif;color:var(--or);text-shadow:1px 1px 0 #000}
.gpx{width:22px;height:22px;border:1px solid var(--edge);background:#5a160c;color:#ffd27a;font:700 12px sans-serif;cursor:pointer;padding:0}
.gpop .gbtn{width:100%}.gpop .gtip{padding:0 2px;color:#e8d8b8}
.gtip{font:12px "Alegreya Sans",sans-serif;color:#b9a888;padding:4px 8px}
.ghint{outline:3px dashed #ffe14a!important;outline-offset:1px;animation:ghb .8s steps(2) infinite}
@keyframes ghb{50%{outline-color:#ff8a1a}}
#gm .gwin{position:relative}
#ghl{position:absolute;inset:0;pointer-events:none;z-index:20;overflow:hidden}
.gpig{position:absolute;width:72px;height:72px;image-rendering:pixelated}
.gscr{position:absolute;width:48px;height:48px;image-rendering:pixelated;pointer-events:auto;cursor:pointer;filter:drop-shadow(2px 2px 0 #0008)}
.gscr.land{animation:gsb 1.2s steps(2) infinite}@keyframes gsb{50%{transform:translateY(-3px)}}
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
.ghand .gcard{width:58px!important;height:82px!important}.ghand{min-height:88px!important;padding:4px;position:sticky;bottom:-6px;z-index:6;box-shadow:0 -6px 10px #0008}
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
@media(max-width:760px){.glane{max-width:92px}.gcf i{display:none}.gmid{min-height:22px;font-size:13px}.ghead{padding:3px}.gbody{flex-direction:column}.gside{width:auto;border-left:0;border-top:2px solid var(--edge);max-height:42%}.ginfo{max-height:none;min-height:0}.gslot{width:54px;height:36px}.ghand .gcard{width:70px;height:100px}.ghand{min-height:108px}.gg{min-width:0}.ghp{width:70px}}

@media(max-width:760px){
#gm .ghead::before{content:'';flex-basis:100%;order:2;height:0}
#gm .ghead .gslot{order:3;flex:1 1 0;width:auto!important;height:24px!important;font-size:10px!important;white-space:nowrap}
#gm .gg{min-width:0!important}
#gm .glanes{grid-template-columns:repeat(3,minmax(0,90px))!important;gap:4px 12px!important;padding:2px 0!important}
#gm .glane{max-width:90px!important}
#gm .gpig{width:48px;height:48px}
#gm .ginfo{max-height:none!important;font-size:12.5px!important;line-height:1.25}
#gm .gside{max-height:38%!important;overflow-y:auto}
}
.ghelms{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}.ghelm{width:44px;height:44px;padding:2px;background:#2a2219;border:1px solid #000;cursor:pointer}.ghelm img{width:36px;height:36px;image-rendering:pixelated}.ghelm.on{outline:2px solid var(--yel)}
`;
function build(){if($('gm'))return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 const d=document.createElement('div');d.id='gm';d.setAttribute('aria-hidden','true');
 d.innerHTML=`<div class="panel win gwin" role="dialog" aria-label="Play a Match"><div class="wtop"><img class="px" src="ox/ic_sword.png" alt="" style="width:40px;height:40px"><h2 class="rs" id="gtitle">Play a Match</h2><button class="gbtn" id="gnew" style="display:none">New match</button><button class="x" id="gx" aria-label="Close">✕</button></div><div class="gbody" id="gbody"></div></div>`;
 document.body.appendChild(d);
 const live=()=>S&&!rp&&S.phase!='over'&&S.phase!=null;const tryClose=()=>{if(live())ask('Leave this match? You will lose your progress.','Leave match',close);else close()};$('gx').onclick=tryClose;addEventListener('beforeunload',e=>{if(d.classList.contains('on')&&live()){e.preventDefault();e.returnValue=''}});$('gnew').onclick=()=>{if(!S||rp||S.phase=='over')setupScreen();else ask('Leave this match and start a new one?','Leave match',setupScreen)};
 
 addEventListener('keydown',e=>{if(e.key=='Escape'&&d.classList.contains('on')&&!$('gask'))tryClose();
  if(rp&&d.classList.contains('on')){if(e.key=='ArrowRight'){e.preventDefault();rpGo(rp.k+1,true)}else if(e.key=='ArrowLeft'){e.preventDefault();rpGo(rp.k-1)}else if(e.key==' '){e.preventDefault();rpPlay()}}})}
// in-page yes/no box (browser pop-ups are blocked inside some pages)
function ask(msg,yes,cb){const w=document.querySelector('#gm .gwin');const old=$('gask');if(old)old.remove();
 const d=document.createElement('div');d.id='gask';d.className='gask';
 d.innerHTML=`<div class="panel"><p>${esc(msg)}</p><div><button class="gbtn big" id="gaskn">Cancel</button><button class="gbtn big" id="gasky">${esc(yes)}</button></div></div>`;
 w.appendChild(d);sfx('open',.4);$('gaskn').onclick=()=>{d.remove();sfx('close',.4)};$('gasky').onclick=()=>{d.remove();cb()};$('gasky').focus()}
function open(){build();$('gm').classList.add('on');$('gm').setAttribute('aria-hidden','false');if(!S)setupScreen();else render()}
function close(){if(S&&S.online){netClose();S=null}pigClear();rpStop();$('gm').classList.remove('on');$('gm').setAttribute('aria-hidden','true')}
window.openMatch=open;
// ---------------- setup screen ----------------
const STARTER={Ignar:['dbcut/troxbaby.png','Fire. Big hits, sparks and sacrifice.'],Kronesis:['dbcut/mermada.png','Ice and sea. Frost, Freeze and walls.']};
function myDecks(){return store.get('goe-decks',[])}
function dkKey(d){return 'deck:'+d.id}
function dkCount(d){return d.list.reduce((a,[n,x])=>a+x,0)}
function dkCont(d){return (G.defs()[d.land]||{}).cont||'Ignar'}
function dkOk(d){const n=dkCount(d);return n>=40&&n<=54}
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
const META={Ignar:[["Trox-Baby",2],["Phoenix-Baby",2],["Cinder",2],["Trap-Trap",1],["Frusk-Spirit",1],["Sparky",2],["Fruladin",2],["Rhoneus",2],["Forcy",1],["Trox-Teen",2],["Tunk - Sentinel",2],["Rotan",2],["Katunk - Sentinel",1],["Phoenix - Teen",1],["Sun Ring",1],["Ring Of Fury",2],["Boiling Blood",1],["Village 1/3",1],["Sparky Spark Spark",2],["Sleeping Spark",1],["Bellowdrake - Smith",1],["Baby Drake",1],["Meteor",1],["The Sky Is Falling",1],["Trox Beetle",2],["Evolved Spark",1],["Sparkified",2]],Kronesis:[["Pale Shrimp",2],["Pale Jellyfish",2],["Pale Unicuda",2],["Pale Mimic",1],["Snowfolk Scout",2],["Frocrabula",2],["Snowfolk Iceguard",1],["Rimewall - Sentinel",2],["Unicuda",2],["Abyssal Angler",2],["Frost Narwhal",1],["Kronch Chomp",1],["Pale Kraken",1],["Mermada",1],["Frosthold Warden",1],["Permafrost - Sentinel",1],["Megathero - Teen",1],["Ice Shard",2],["Thaw",2],["Riptide",1],["Cold Snap",2],["Blizzard",1],["Ring of Rime",2],["Village 1/3",1],["Meteor",2],["The Sky Is Falling",1],["Queen of the Pale",1]]};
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
 const deckOpt=(k,img,t,desc,ok)=>`<button class="gopt ${opts.you==k?'on':''}" data-deck="${k}" ${ok===false?'disabled title="Needs 40 to 54 cards"':''}><img src="${img}" alt="">${esc(t)}<small>${desc}</small></button>`;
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
 <div class="gpick">${dif('easy','Easy','Plays almost at random. Uses a starter deck.')}${dif('normal','Normal','Makes solid plays. Builds its own deck.')}${dif('hard','Hard','Thinks ahead. Uses a meta deck.')}${dif('expert','Expert','Plans its whole turn with a meta deck. Starts with 23 Health and gets +1 Resource a turn.')}</div>
 <div class="gtog">Their deck:<select id="gthem" class="gsel">${them.map(([k,t])=>`<option value="${esc(k)}" ${(opts.them||'')==k?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
 <div class="gtog"><img src="ox/pigeon1.png" alt="" style="width:48px;height:48px;image-rendering:pixelated" title="Mermus">Hints from Mermus the pigeon:<button class="gbtn ${hintsOn?'on':''}" data-hint="1">On</button><button class="gbtn ${hintsOn?'':'on'}" data-hint="0">Off</button></div>
 <button class="gbtn big" id="gstart">Start the match</button>
 <div class="gonline"><h3 class="rs">Play online with a friend</h3>
 <p class="gnote" style="margin-top:0">Pick your deck above first. One of you hosts and shares the code, the other joins with it.</p>
 <div class="gtog"><button class="gbtn big" id="ghost">Host a game</button><input id="gcodein" class="gsel" maxlength="5" placeholder="CODE" style="width:90px;text-transform:uppercase;text-align:center;font:700 16px Cinzel,serif"><button class="gbtn big" id="gjoin">Join</button></div>
 <div id="gnetmsg" class="gnote"></div>
 <h3 class="rs">Open matches</h3><div id="globby"></div>
</div>
 ${replayList()}
 <p class="gnote">Kronesis cards are still drafts, so their text may change. Both Guardians start at 15 Health.</p></div>`;
 $('gbody').querySelectorAll('[data-deck]').forEach(b=>b.onclick=()=>{opts.you=b.dataset.deck;sfx('tab');setupScreen()});
 $('gbody').querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{opts.diff=b.dataset.diff;sfx('tab');setupScreen()});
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
function badd(n,k){const e=bd.list.find(x=>x[0]==n);const c=e?e[1]:0,nc=Math.max(0,Math.min(2,c+k));if(nc==c){sfx('click',.3);return}
 if(k>0&&dkCount(bd)>=54){sfx('click',.3);return}
 if(e)e[1]=nc;else bd.list.push([n,nc]);bd.list=bd.list.filter(x=>x[1]>0);sfx(k>0?'pop':'tab',.5);drawBuilder()}
function drawBuilder(){const D=G.defs(),cont=dkCont(bd),n=dkCount(bd);
 const lands=Object.values(D).filter(x=>x.type=='Landscape');
 const P=pool(cont).filter(c=>(!bd.f||c.type==bd.f)&&(!bd.q||(c.name+' '+c.text+' '+c.abil).toLowerCase().includes(bd.q.toLowerCase())));
 const rows=bd.list.slice().sort((a,b)=>{const x=D[a[0]]||{},y=D[b[0]]||{};return KORD[x.type]-KORD[y.type]||x.stars-y.stars||a[0].localeCompare(b[0])});
 const gb=$('gbody'),sc=gb.querySelector('.gdbl')?gb.querySelector('.gdbl').scrollTop:0;
 gb.innerHTML=`<div class="gdb"><div class="gdbl"><div class="gdbf">
  <input class="gsel" id="gq" placeholder="Search cards" value="${esc(bd.q)}">
  ${['','Creature','Action','Ring','Perma','Attachment'].map(t=>`<button class="gbtn ${bd.f==t?'on':''}" data-f="${t}">${t?t+'s':'All'}</button>`).join('')}</div>
  <div class="gdbg">${P.map(c=>{const k=bcount(c.name);return `<div class="gdc ${k?'in':''}" data-n="${esc(c.name)}" title="${esc(c.name+(c.text?': '+c.text:''))}"><div class="gc">${cardFace({name:c.name})}<span class="gcost">${c.stars}${orb(ORB[c.cont]||'share')}</span></div><div class="gdcb"><button class="gbtn" data-k="-1" aria-label="Remove one">−</button><b>${k}/2</b><button class="gbtn" data-k="1" aria-label="Add one">+</button></div></div>`}).join('')||'<p class="gtip">No cards match.</p>'}</div></div>
 <div class="gdbr"><label class="gdlab">Deck name<input class="gsel" id="gdn" maxlength="28" value="${esc(bd.name)}"></label>
  <div class="gdlab">Landscape<div class="gdland">${lands.map(l=>`<button class="gbtn ${bd.land==l.name?'on':''}" data-land="${esc(l.name)}">${orb(ORB[l.cont])} ${esc(l.name)}</button>`).join('')}</div></div>
  <div class="gdcnt ${n>=40&&n<=54?'ok':''}">${n} cards <small>(40 to 54, up to 2 of each)</small></div>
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
function start(){lastAct=null;pigClear();pig.turn=-1;pig.since=99;pig.n=0;rpStop();rp=null;regDecks();const seed=((Math.random()*4e9)>>>0)||7;const them=botDeck();const MO={rg:3,mode:'build',lhp:3,chartL:true,lk2:3,nocatch:true};S=G.newGame(Object.assign({you:opts.you,them,diff:opts.diff,seed},MO));S.human=1;rec={v:2,mo:MO,rg:S.rg,mode:'build',when:Date.now(),you:dname(opts.you),them:dname(them),yk:opts.you,tk:them,decks:{[opts.you]:G.DECKS[opts.you],[them]:G.DECKS[them]},diff:opts.diff,seed,acts:[]};seen.log=0;sel=null;mode=null;$('gnew').style.display='';
 $('gtitle').textContent=`${rec.you} vs ${rec.them} · ${opts.diff[0].toUpperCase()+opts.diff.slice(1)}`;
 board();sfx('open');render()}
function board(){$('gbody').innerHTML=`<div class="gmain" id="gmain"></div><div class="gside"><div class="ginfo" id="ginfo"></div><div class="gflags" id="gflags"></div><div class="gctl" id="gctl"></div><div class="glog" id="glog"></div>${S&&S.online?`<div class="mchat"><div id="mchatlog" class="gchat"></div><div class="gtog"><input id="mchatin" class="gsel" maxlength="120" placeholder="Chat..." style="flex:1;min-width:0"><button class="gbtn" id="mchatsend">Send</button></div></div>`:''}</div>`;if($('mchatsend')){$('mchatsend').onclick=mchatSend;$('mchatin').onkeydown=e=>{e.stopPropagation();if(e.key=='Enter')mchatSend()};mchatDraw()}}
// ---------------- drawing ----------------
const def=c=>G.defs()[c.name]||{};
function cardFace(c,o){o=o||{};const d=def(c);let h='';
 if(d.img)h=`<img class="full" src="dbimg/${d.img}.png" alt="${esc(c.name)}">`;
 else{const art=d.art?`dbcut/${d.art}.png`:(ICON[d.type]||ICON.Action)(d.role||d.cont);h=`<div class="gcf ${d.cont}"><b>${esc(G.short(c.name))}</b><img src="${art}" alt=""><i>${esc(d.abil?d.abil+': ':'')}${esc((d.text||'').slice(0,90))}</i></div>`}
 return h}
function creatureEl(i,c,lane){const p=G.pow(S,i,c),v=G.remV(S,i,c),mv=G.maxV(S,i,c);const fx=[];
 if(G.frosted(S,i,c))fx.push('<img src="ox/ic_ice.png" title="Frosted" alt="Frosted">');if(G.frozen(S,i,c))fx.push('<img src="ic/ice.png" title="Frozen" alt="Frozen">');
 if(c.talisman)fx.push('<img src="ox/ic_flame.png" title="Inferni Talisman" alt="">');if(c.bracelet)fx.push('<img src="ox/ic_gem.png" title="Pearl Bracelet" alt="">');
 const pc=p>c.basePw?'up':p<c.basePw?'down':'',vc=c.dmg>0?'hurt':(mv>c.vg?'up':'');
 const cls=['gc',G.frozen(S,i,c)?'frozen':G.frosted(S,i,c)?'frost':''];
 if(sel&&sel.id==c.id)cls.push('sel');if(i==S.act&&i==0&&S.phase=='main'&&G.canAttack(S,0,c)&&!c.atk)cls.push('act');if(S.mode=='ready'&&c.atk)cls.push('spent');
 return `<div class="${cls.join(' ')}" data-id="${c.id}">${cardFace(c)}<div class="gfx">${fx.join('')}</div><div class="gbad"><span class="${pc}"><img src="ox/ic_sword.png" alt="">${p}</span><span class="${vc}"><img src="ox/ic_heart.png" alt="">${v}</span></div></div>`}
function slot(pl,k,label,i){const c=pl[k];return `<div class="gslot ${c?'full':''}" data-slot="${k}" data-side="${i}" title="${c?esc(c.name+': '+(def(c).text||'')):label}">${c?esc(G.short(c.name)):label}</div>`}
function head(i){const pl=S.p[i],k=ORB[(G.defs()[pl.land]||{}).cont]||'share';const hp=Math.max(0,pl.hp);
 return `<div class="ghead"><div class="gg gface" data-face="${i}"><img src="${helmSrc(who(i).helm)}" alt="">${esc(who(i).name)}<span class="ghp"><i style="width:${Math.min(100,hp/(pl.mhp||18)*100)}%"></i><b>${hp} / ${pl.mhp||18}</b></span></div>
 <span class="gst" title="Resources">${orb(k)}${pl.res}/9</span><span class="gst" title="Cards in deck"><img src="ox/ic_chest.png" alt="">${pl.deck.length}</span>${i==1?`<span class="gst" title="Cards in hand"><img src="ic/card.png" alt="">${pl.hand.length}</span>`:''}
 ${slot(pl,'ring','Ring',i)}<div class="gslot full" title="${esc(pl.land+': '+(G.defs()[pl.land]||{}).text)}">${esc(pl.land.replace(' Peaks',''))}</div>${slot(pl,'perma','Perma',i)}</div>`}
function lanes(i){const pl=S.p[i];return `<div class="glanes">${pl.lanes.map((c,l)=>`<div class="glane" data-lane="${l}" data-side="${i}">${c?creatureEl(i,c,l):(G.isOpen(S,i,l)?(S.mode=='build'?`empty<small class="glh">Lane damage ${'●'.repeat(S.lhp-S.p[i].lh[l])}${'○'.repeat(S.p[i].lh[l])}</small>`:'empty'):'<span class="gclosed">not built</span>')}${!S.need&&S.p[i].focus===l?'<b class="gfoc a">⚔ +100</b>':''}${!S.need&&S.p[i].dfocus===l?'<b class="gfoc d">🛡 +100</b>':''}</div>`).join('')}</div>`}
function zk(i){return /Frost/.test(S.p[i].land||'')?'kr':'ig'}
function arenaSplit(){const A=$('garena');if(!A)return;const m=A.querySelector('.gmid');if(m)A.style.setProperty('--split',(m.offsetTop+m.offsetHeight/2)+'px');
 if(S&&S.phase=='main'&&S.act!==lastAct){const was=lastAct;lastAct=S.act;if(was!==null)turnBanner(S.act==0?'YOUR TURN':(S.online?'THEIR TURN':'OPPONENT\'S TURN'),zk(S.act))}}
let lastAct=null;
function turnBanner(t,k){const W=document.querySelector('#gm .gwin');if(!W||calm())return;const b=document.createElement('div');b.className='gbanner '+k;b.textContent=t;W.appendChild(b);
 b.animate([{transform:'translateX(-60%) scaleY(.2)',opacity:0},{transform:'translateX(0) scaleY(1)',opacity:1,offset:.2},{transform:'translateX(0) scaleY(1)',opacity:1,offset:.75},{transform:'translateX(60%) scaleY(.2)',opacity:0}],{duration:1300,easing:'steps(12)',fill:'forwards'});setTimeout(()=>b.remove(),1350)}
function zbg(i){const k=/Frost/.test(S.p[i].land||'')?'kr':'ig';return k=='kr'?'background:linear-gradient(#06142ecc,#06142ebb),url(bg/kr4.jpg) center/cover':'background:linear-gradient(#2a0804cc,#2a0804bb),url(bg/ig6.jpg) center/cover'}
function render(){if(!S)return;const me=S.p[0];
 const prompt=rp?rpPrompt():S.phase=='setup'?'Free setup: pick a 1★ creature from your hand, then an empty lane. Up to three.':S.phase=='over'?'':S.need?(S.need.kind=='atk'?'Secretly pick your STRIKE lane (+100 Power when attacking from it).':'They are about to attack! Secretly pick your GUARD lane (+100 Vigor there).'):S.act==0?(mode=='move'?'Pick an empty lane to move to.':mode=='build'?'Pick which lane to build.':'Your turn.'):S.online?'Your friend is taking their turn...':'Opponent is thinking...';
 $('gmain').innerHTML=`${rp?`<div class="gohand">${S.p[1].hand.map(c=>`<div class="gc" title="${esc(c.name)}">${cardFace(c)}</div>`).join('')}</div>`:''}<div class="garena" id="garena"><div class="gfloor ${zk(1)}"></div>${zk(0)!=zk(1)?`<div class="gfloorw"><div class="gfloor ${zk(0)}"></div></div>`:''}<div class="gzone opp ${zk(1)}">${head(1)}${lanes(1)}</div><div class="gmid"><span>${esc(prompt)}</span></div><div class="gzone me ${zk(0)}">${lanes(0)}${head(0)}</div></div><div class="ghand" id="ghand">${me.hand.map(c=>{const cs=G.cost(S,0,c);const dim=S.phase=='main'&&(cs>me.res||me.plays>=2);
  return `<div class="gcard"><div class="gc ${sel&&sel.id==c.id?'sel':''} ${dim?'dim':''}" data-hid="${c.id}">${cardFace(c)}<span class="gcost">${cs}${orb(ORB[def(c).cont]||'share')}</span></div></div>`}).join('')||'<span class="gtip">No cards in hand.</span>'}</div>`;
 // flags + controls
 const pl=me,my=S.act==0&&S.phase=='main';
 $('gflags').innerHTML=S.phase=='main'?`<span class="${pl.plays>=2?'used':'ok'}">Cards ${pl.plays}/2</span>${S.mode=='ready'?'':`<span class="${pl.attacked?'used':'ok'}">Attack</span>`}<span class="${pl.moved?'used':'ok'}">Move</span><span class="${pl.sold?'used':'ok'}">Sell</span>${pl.land=='Flare Peaks'?`<span class="${pl.flare?'used':'ok'}">Flare</span>`:''}`:'';
 const L=my?G.legal(S):[];
 if(rp){rpControls();info();flushLog();return}
 $('gctl').innerHTML=S.need?[0,1,2].map(l=>`<button class="gbtn big gfp" data-fl="${l}">${S.need.kind=='atk'?'⚔':'🛡'} Lane ${l+1}</button>`).join(''):S.phase=='setup'?(S.act==0?`<button class="gbtn big" id="gdone">Done, start the match</button>`:`<div class="gtip">Your friend is placing their free creatures...</div>`):S.phase=='main'?`<button class="gbtn big" id="gend" ${my?'':'disabled'}>End turn</button>${L.some(a=>a.t=='flare')?`<button class="gbtn" id="gflare" title="Flare Peaks: once per turn, lose 1 Health to gain 1 Resource">Flare: −1 Health → +1 ${orb('fire')}</button>`:''}`:`<button class="gbtn big" id="gagain">Play again</button><button class="gbtn big" id="gwatch">Watch replay</button>`;
 if(S.phase=='main'&&my&&L.some(a=>a.t=='build'))$('gctl').insertAdjacentHTML('afterbegin',`<button class="gbtn big" id="gbld">${mode=='build'?'Cancel building':'Build a lane: '+G.laneCost(S,0)+' Resources'}</button>`);
 if(S.phase!='over'&&!S.online)$('gctl').insertAdjacentHTML('beforeend',`<button class="gbtn" id="ghtog" title="Every now and then Mermus the pigeon drops a hint scroll">Mermus hints: ${hintsOn?'On':'Off'}</button>`);
 if($('ghtog'))$('ghtog').onclick=()=>{setHints(!hintsOn);if(!hintsOn)pigClear();render()};
 if($('gwatch'))$('gwatch').onclick=()=>watch(rec);
 $('gctl').querySelectorAll('[data-fl]').forEach(b=>b.onclick=()=>{const n0=S.ev.length;run({t:'focus',lane:+b.dataset.fl});sfx('tab');render();fx(n0);if(S.phase=='main'&&S.act==1&&!busy)aiLoop()});
 if($('gbld'))$('gbld').onclick=()=>{sel=null;const B=G.legal(S).filter(a=>a.t=='build');if(mode=='build'){mode=null;render();return}if(B.length==1){mode=null;doAct(B[0]);return}mode='build';sfx('tab');render()};
 if($('gdone'))$('gdone').onclick=()=>{sel=null;doAct({t:'setupDone'})};
 if($('gend'))$('gend').onclick=()=>{sel=null;mode=null;doAct({t:'end'})};
 if($('gflare'))$('gflare').onclick=()=>doAct({t:'flare'});
 if($('gagain'))$('gagain').onclick=setupScreen;
 info();highlight();showHint();pigCheck();flushLog();
 if(S.phase=='over')overScreen();
 wire()}
function overScreen(){const w=S.winner;const d=document.createElement('div');d.className='gover';
 d.innerHTML=`<div class="panel"><h3 class="rs">${w==0?'Victory!':w==1?'Defeated':'Draw'}</h3><p style="margin:0;color:#e8d8b8">${w==0?'Their Guardian has fallen.':w==1?'Your Guardian has fallen.':'Nobody wins this one.'}</p><div style="display:flex;gap:8px"><button class="gbtn big" id="gre">Rematch</button><button class="gbtn big" id="gset">Change deck or difficulty</button></div><button class="gbtn" id="grw">Watch the replay</button></div>`;
 $('gmain').appendChild(d);$('gre').onclick=start;$('gset').onclick=setupScreen;$('grw').onclick=()=>watch(rec);sfx(w==0?'magic':'close')}
function flushLog(){const box=$('glog');if(!box)return;for(;seen.log<S.log.length;seen.log++){const e=S.log[seen.log];const p=document.createElement('p');p.className=e.k;p.textContent=e.t;box.appendChild(p)}while(box.children.length>120)box.firstChild.remove();box.scrollTop=box.scrollHeight}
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
function info(){const box=$('ginfo');if(!box)return;
 if(rp){const f=rp.frames[rp.k];box.innerHTML=`<h4>Replay</h4>${esc(rp.r.you)} vs ${esc(rp.r.them)} on ${esc(rp.r.diff)}. Their hand is shown at the top. Use the buttons, or the arrow keys and space bar.${f.say?`<div class="sub" style="margin-top:6px">Last move: ${esc(f.say)}</div>`:''}`;return}
 if(!sel){box.innerHTML=S.phase=='setup'?`<h4>Setting up</h4>Place up to three 1★ creatures from your hand into your lanes for free, then press Done.`:S.phase=='main'&&S.act==0?`<h4>Your turn</h4>Pick a card in your hand to play it, or one of your creatures to attack, move or sell it. Glowing spots show where you can play.`:`<h4>${S.phase=='over'?'Match over':'Opponent\x27s turn'}</h4>Watch the chat log below.`;return}
 const [side,c]=sel.kind=='hand'?[0,S.p[0].hand.find(x=>x.id==sel.id)]:G.byId(S,sel.id);if(!c){sel=null;return info()}
 const d=def(c);const A=actsFor();const L=S.phase=='main'&&S.act==0?G.legal(S):[];
 let stats=d.type=='Creature'?(sel.kind=='hand'?`${d.pw==null?'?':c.pw} Power · ${c.vg} Vigor`:`${G.pow(S,side,c)} Power · ${G.remV(S,side,c)}/${G.maxV(S,side,c)} Vigor`):'';
 let h=`<h4>${esc(G.short(c.name))}</h4><div class="sub">${esc(d.cont)} ${esc(d.type)}${d.role?' · '+d.role:''} · ${G.cost(S,0,c)}★${stats?' · '+stats:''}</div>${d.abil?`<b>${esc(d.abil)}:</b> `:''}${esc(d.text||'No ability.')}`;
 if(sel.kind=='board'&&side==1){const t=null;h+=`<div class="gtip">Enemy creature.</div>`}
 const bt=[];
 if(sel.kind=='hand'&&S.phase=='main'&&S.act==0){
  if(A.length&&A.every(a=>a.lane==null&&a.tgt==null&&!a.ring))A.forEach((a,k)=>bt.push(`<button class="gbtn" data-a="${k}">Play${a.label?': '+esc(a.label):''}</button>`));
  else if(A.length)h+=`<div class="gtip">Pick a glowing spot to play it.</div>`;
  else h+=`<div class="gtip">${G.cost(S,0,c)>S.p[0].res?'Not enough Resources.':S.p[0].plays>=2?'You already played 2 cards this turn.':'Nothing to use it on right now.'}</div>`;
  const s=L.find(a=>a.t=='sell'&&a.card==c.id&&!a.board);if(s)bt.push(`<button class="gbtn" data-sell="hand">Sell for 1 Resource</button>`)}
 if(sel.kind=='board'&&side==0&&S.phase=='main'&&S.act==0){const at=L.find(a=>a.t=='attack'&&a.c==c.id);
  if(at){const t=G.targetOf(S,0,c);const p=G.pow(S,0,c,t,true);bt.push(`<button class="gbtn" id="gatk">Attack ${t?esc(G.short(t.name))+' ('+p+')':'their Guardian (−'+G.chart(p)+')'}</button>`);if(L.some(a=>a.t=='attack'&&a.raze&&a.c==c.id))bt.push(`<button class="gbtn" id="graze">Attack their empty lane (+${G.chart(G.pow(S,0,c,null,true))} damage)</button>`)}
  else h+=`<div class="gtip">${S.p[0].attacked?'You already attacked this turn.':S.first==0&&S.p[0].T==1?'No attacks on your first turn.':G.frozen(S,0,c)?'Frozen: it can\x27t attack this turn.':c.name=='Sleeping Spark'&&!c.woke?'It can\x27t attack until it\x27s been attacked.':''}</div>`;
  if(L.some(a=>a.t=='move'&&a.c==c.id))bt.push(`<button class="gbtn" id="gmove">${mode=='move'?'Cancel move':'Move'}</button>`);
  if(L.some(a=>a.t=='sell'&&a.card==c.id))bt.push(`<button class="gbtn" data-sell="board">Sell for 1${c.role=='Attacker'&&c.stars>=3?' (−1 Health)':''}</button>`)}
 if(sel.menu){h+=`<div class="gtip">Choose:</div>`;sel.menu.forEach((a,k)=>bt.push(`<button class="gbtn" data-m="${k}">${esc(a.label||'Play')}</button>`))}
 const tipRe=/<div class="gtip">[\s\S]*?<\/div>/g;const tips=(h.match(tipRe)||[]).filter(t=>!/>\s*<\/div>$/.test(t)&&!/Enemy creature/.test(t));
 box.innerHTML=h.replace(tipRe,'');
 const old=document.querySelector('.gpop');if(old)old.remove();
 let pop=box;
 if(bt.length||tips.length){const gm=$('gmain'),el=gm.querySelector(sel.kind=='hand'?`[data-hid="${c.id}"]`:`[data-id="${c.id}"]`);
  if(el){pop=document.createElement('div');pop.className='gpop';
   pop.innerHTML=`<div class="gph"><b>${esc(G.short(c.name))}</b><button class="gpx" aria-label="Close">✕</button></div>${tips.join('')}${bt.join('')}`;gm.appendChild(pop);
   const er=el.getBoundingClientRect(),mr=gm.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
   let x=er.left-mr.left+gm.scrollLeft+er.width/2-pw/2,y=sel.kind=='hand'?er.top-mr.top+gm.scrollTop-ph-6:er.top-mr.top+gm.scrollTop+Math.max(4,(er.height-ph)/2);
   x=Math.max(4,Math.min(x,gm.scrollWidth-pw-4));y=Math.max(gm.scrollTop+4,y);pop.style.left=x+'px';pop.style.top=y+'px';
   pop.querySelector('.gpx').onclick=()=>{sel=null;mode=null;render()}}
  else box.innerHTML+=(tips.join(''))+(bt.length?`<div class="bt">${bt.join('')}</div>`:'')}
 pop.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=A[+b.dataset.a];sel=null;doAct(a)});
 pop.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const a=sel.menu[+b.dataset.m];sel=null;doAct(a)});
 pop.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{const id=c.id,bd=b.dataset.sell=='board';sel=null;mode=null;doAct(bd?{t:'sell',card:id,board:1}:{t:'sell',card:id})});
 if($('gatk'))$('gatk').onclick=()=>{const id=c.id;sel=null;mode=null;doAct({t:'attack',c:id})};if($('graze'))$('graze').onclick=()=>{const id=c.id;sel=null;mode=null;doAct({t:'attack',c:id,raze:1})};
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
  if(hits.length>1){sel=Object.assign({},sel,{menu:hits});sfx('tab');render();return}
  if(cEl){const id=+cEl.dataset.id;mode=null;sel=sel&&sel.id==id?null:{kind:'board',id};sfx('tab');render()}});
 m.querySelectorAll('.gslot[data-slot]').forEach(e=>e.onclick=()=>{const A=actsFor().filter(a=>a.ring&&e.dataset.side=='1'&&e.dataset.slot=='ring');if(A.length){sel=null;doAct(A[0])}})}
// ---------------- running actions ----------------
function run(a){if(rec&&!rp)rec.acts.push([a,S.seed]);G.apply(S,a);if(S.phase=='over'&&rec&&!rec.saved){rec.saved=1;rec.res=S.winner;const L=store.get('goe-replays',[]);L.unshift(Object.assign({},rec,{saved:undefined}));store.set('goe-replays',L.slice(0,5))}}
function doAct(a){if(!S||busy||rp)return;if(S.guest){if(S.act!=0&&a.t!='setupDone')return;hintOpen=false;sel=null;mode=null;busy=true;netSend({t:'act',a});return}hintOpen=false;const nt=$('gnote2');if(nt)nt.remove();const n0=S.ev.length;run(a);render();fx(n0);
 if(S.online){netSync();return}
 if(S.phase=='main'&&S.act==1)aiLoop()}
// ---------------- battle effects ----------------
const ECOL={fire:['#fff1a8','#ffb02a','#ff6a1a','#c42a0a'],spark:['#fffde0','#ffe94a','#ffd000','#ffffff'],ice:['#ffffff','#d8f4ff','#8fd3ff','#4aa8e8'],sea:['#e8fbff','#7fd8ff','#2a9ad8','#0d5a9a'],arcane:['#f4d8ff','#c08aff','#8a4ad8','#5a2a9a'],dust:['#e8d8b8','#b9a888','#8a7a62','#5a4e3c'],blood:['#ffffff','#ffd0c0','#ff5a3a','#a01010']};
const calm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const _render0=render;render=function(){_render0();try{arenaSplit()}catch(e){}};
function arenaEl(){return $('garena')}
function shatter(el,kind){const L=fxLayer();if(!L||!el||calm())return;const c=ctr(el),cols=ECOL[kind]||ECOL.dust;
 for(let k=0;k<14;k++){const d=document.createElement('i');d.className='gshard';const w=8+Math.random()*16,h=8+Math.random()*16;
  d.style.cssText=`left:${c.x-w/2+(Math.random()-.5)*c.w*.6}px;top:${c.y-h/2+(Math.random()-.5)*c.h*.6}px;width:${w}px;height:${h}px;background:${cols[k%4]};clip-path:polygon(${Math.random()*50}% 0,100% ${Math.random()*60}%,${30+Math.random()*60}% 100%,0 ${30+Math.random()*60}%)`;L.appendChild(d);
  const a=Math.random()*Math.PI*2,r=40+Math.random()*60;
  d.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r+30}px) rotate(${(Math.random()-.5)*540}deg)`,opacity:0}],{duration:650+Math.random()*250,easing:'steps(8)',fill:'forwards'});setTimeout(()=>d.remove(),950)}
 burst(c.x,c.y,kind,10,true)}
function overlay(cls,ms,peak){const W=document.querySelector('#gm .gwin');if(!W||calm())return;const o=document.createElement('div');o.className=cls;W.appendChild(o);
 o.animate([{opacity:0},{opacity:peak,offset:.15},{opacity:0}],{duration:ms,easing:'steps(5)',fill:'forwards'});setTimeout(()=>o.remove(),ms+20)}
function kindOf(id){const r=G.byId(S,id);const card=r&&r[1];const d=card&&G.defs()[card.name]||{};return d.cont=='Ignar'?((card.tags||[]).includes('spark')?'spark':'fire'):d.cont=='Kronesis'?'ice':'arcane'}
function fxLayer(){const w=document.querySelector('#gm .gwin');if(!w)return null;let L=$('gfx');if(!L){L=document.createElement('div');L.id='gfx';w.appendChild(L)}return L}
function ctr(el){const W=document.querySelector('#gm .gwin'),w=W.getBoundingClientRect(),r=el.getBoundingClientRect(),k=(w.width/W.offsetWidth)||1,b=W.clientLeft||0,t=W.clientTop||0;
 return{x:(r.left-w.left)/k-b+r.width/k/2,y:(r.top-w.top)/k-t+r.height/k/2,w:r.width/k,h:r.height/k}}
function spot(side,lane,id){const m=$('gmain');if(!m)return null;return (id!=null&&m.querySelector(`[data-id="${id}"]`))||(lane>=0?m.querySelector(`.glane[data-side="${side}"][data-lane="${lane}"]`):m.querySelector(`.gface[data-face="${side}"]`))}
function burst(x,y,el,n,big){const L=fxLayer();if(!L||calm())return;const cols=ECOL[el]||ECOL.dust;
 for(let k=0;k<n;k++){const d=document.createElement('i');d.className='gpart';const a=Math.random()*Math.PI*2,r=(big?46:28)+Math.random()*(big?44:26),sz=(big?6:4)+Math.floor(Math.random()*4);
  d.style.cssText=`left:${x-sz/2}px;top:${y-sz/2}px;width:${sz}px;height:${sz}px;background:${cols[k%cols.length]}`;L.appendChild(d);
  d.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r+(el=='dust'?10:0)}px)`,opacity:0}],{duration:420+Math.random()*200,easing:'steps(6)',fill:'forwards'});setTimeout(()=>d.remove(),700)}
 const ring=document.createElement('i');ring.className='gring '+el;ring.style.cssText=`left:${x}px;top:${y}px`;L.appendChild(ring);
 ring.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:`translate(-50%,-50%) scale(${big?2.2:1.5})`,opacity:0}],{duration:380,easing:'steps(5)',fill:'forwards'});setTimeout(()=>ring.remove(),420)}
function shake(el,amt,ms){if(!el||calm())return;el.animate([{transform:'translate(0,0)'},{transform:`translate(${-amt}px,${amt/2}px)`},{transform:`translate(${amt}px,${-amt/2}px)`},{transform:`translate(${-amt/2}px,0)`},{transform:'translate(0,0)'}],{duration:ms||260,easing:'steps(4)'})}
function flash(el,col){if(!el)return;el.animate([{filter:`brightness(2.6) drop-shadow(0 0 6px ${col||'#fff'})`},{filter:'none'}],{duration:300,easing:'steps(3)'})}
function bolt(L,a,b,el){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','gbolt');svg.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible';
 let pts=[[a.x,a.y]];const n=7;for(let k=1;k<n;k++){const u=k/n;pts.push([a.x+(b.x-a.x)*u+(Math.random()-.5)*26,a.y+(b.y-a.y)*u+(Math.random()-.5)*26])}pts.push([b.x,b.y]);
 const d=pts.map((p,k)=>(k?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
 svg.innerHTML=`<path d="${d}" stroke="#ffd000" stroke-width="7" fill="none" stroke-linejoin="bevel" opacity=".55"/><path d="${d}" stroke="#fffde0" stroke-width="3" fill="none" stroke-linejoin="bevel"/>`;
 L.appendChild(svg);svg.animate([{opacity:1},{opacity:1,offset:.6},{opacity:0}],{duration:300,easing:'steps(3)',fill:'forwards'});setTimeout(()=>svg.remove(),320)}
function shoot(a,b,el,big,ms){const L=fxLayer();if(!L)return;if(el=='spark'){bolt(L,a,b,el);return}
 const p=document.createElement('i');p.className='gproj '+el+(big?' big':'');L.appendChild(p);
 const ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 p.animate([{transform:`translate(${a.x}px,${a.y}px) translate(-50%,-50%) rotate(${ang}deg) scale(.6)`},{transform:`translate(${b.x}px,${b.y}px) translate(-50%,-50%) rotate(${ang}deg) scale(1)`}],{duration:ms,easing:'steps(8)',fill:'forwards'});
 // a few trail sparks
 if(!calm())for(let k=1;k<=5;k++)setTimeout(()=>{const u=k/6,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u;const d=document.createElement('i');d.className='gpart';const c=(ECOL[el]||ECOL.dust)[k%4];
  d.style.cssText=`left:${x-3}px;top:${y-3}px;width:6px;height:6px;background:${c}`;L.appendChild(d);d.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:`translate(0,${el=='fire'?-10:8}px) scale(.4)`}],{duration:320,easing:'steps(4)',fill:'forwards'});setTimeout(()=>d.remove(),340)},ms*k/6)
 setTimeout(()=>p.remove(),ms+20)}
// placing a card: a glowing frame grows out from the card's edges and sparks fly off all four sides
function placeFx(el,id){const L=fxLayer();if(!L||!el.isConnected)return;const c=ctr(el.closest('.glane')||el);const card=G.byId(S,id)[1];const d=card&&G.defs()[card.name]||{};
 const kind=d.cont=='Ignar'?((card.tags||[]).includes('spark')?'spark':'fire'):d.cont=='Kronesis'?(/Pale|Unicuda|Shrimp|Jelly|Angler|Narwhal|crab|Mermada|Kronch/i.test(card&&card.name||'')?'sea':'ice'):'arcane';
 const cols=ECOL[kind];const fr=document.createElement('i');fr.className='gplace';
 fr.style.cssText=`left:${c.x-c.w/2}px;top:${c.y-c.h/2}px;width:${c.w}px;height:${c.h}px;border-color:${cols[1]};box-shadow:0 0 12px ${cols[2]},inset 0 0 10px ${cols[2]}`;L.appendChild(fr);
 fr.animate([{transform:'scale(1)',opacity:1},{transform:'scale(1.22)',opacity:0}],{duration:520,easing:'steps(6)',fill:'forwards'});setTimeout(()=>fr.remove(),560);
 if(calm())return;const n=22;
 for(let k=0;k<n;k++){const u=k/n,per=2*(c.w+c.h),t=u*per;let x,y,dx,dy;
  if(t<c.w){x=c.x-c.w/2+t;y=c.y-c.h/2;dx=0;dy=-1}else if(t<c.w+c.h){x=c.x+c.w/2;y=c.y-c.h/2+(t-c.w);dx=1;dy=0}
  else if(t<2*c.w+c.h){x=c.x+c.w/2-(t-c.w-c.h);y=c.y+c.h/2;dx=0;dy=1}else{x=c.x-c.w/2;y=c.y+c.h/2-(t-2*c.w-c.h);dx=-1;dy=0}
  const p=document.createElement('i');p.className='gpart';const sz=4+(k%3)*2,r=14+Math.random()*18;
  p.style.cssText=`left:${x-sz/2}px;top:${y-sz/2}px;width:${sz}px;height:${sz}px;background:${cols[k%4]}`;L.appendChild(p);
  p.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${dx*r+(Math.random()-.5)*8}px,${dy*r+(Math.random()-.5)*8}px)`,opacity:0}],{duration:440+Math.random()*160,easing:'steps(5)',fill:'forwards'});setTimeout(()=>p.remove(),640)}}
function floatTxt(el,txt,cls,k){const box=$('gmain');if(!box||!el||!el.isConnected)return;const R=box.getBoundingClientRect(),r=el.getBoundingClientRect();const f=document.createElement('div');f.className='gfloat '+(cls||'');f.textContent=txt;
 f.style.left=(r.left-R.left+box.scrollLeft+r.width/2-30)+'px';f.style.top=(r.top-R.top+box.scrollTop+r.height/3+(k||0)*4)+'px';box.appendChild(f);setTimeout(()=>f.remove(),1200)}
let lastEl=null;
function fx(n0){const box=$('gmain');if(!box||!fxLayer())return;
 // kept simple on purpose: the attacker moves onto its target, then the damage numbers pop up
 let impact=0;
 S.ev.slice(n0).forEach((e,k)=>{
  if(e.k=='atk'){lastEl=e.el;const A=spot(e.i,e.al,e.id),T=spot(e.ti,e.tl,e.tgt);if(!A||!T)return;const a=ctr(A),b=ctr(T),big=(e.st||0)>=5;
   const dx=b.x-a.x,dy=(b.y-a.y)+(b.y>a.y?-b.h*.25:b.h*.25),dur=big?720:620,hitAt=Math.round(dur*.45);
   A.style.zIndex=30;A.style.position='relative';sfx('tab',.5);
   A.animate([{transform:'none'},{transform:`translate(${dx*.12}px,${dy*.12}px) scale(1.06)`,offset:.12},{transform:`translate(${dx}px,${dy}px) scale(1.12)`,offset:.45},{transform:`translate(${dx*.86}px,${dy*.86}px) scale(1.05)`,offset:.58},{transform:'none'}],{duration:calm()?1:dur,easing:'steps(10)'});
   setTimeout(()=>{A.style.zIndex=''},dur+20);impact=Math.max(impact,hitAt);return}
  if(e.k=='hit'){setTimeout(()=>{const el=spot(e.i,e.l,e.id);if(el){floatTxt(el,'−'+e.amt,'',k);sfx('crunch',.45);flash(el);shake(el,6,240);const c=ctr(el);burst(c.x,c.y,lastEl||'dust',12,e.amt>=150);if(e.amt>=200)overlay('gwhite',180,.35)}},impact);return}
  if(e.k=='face'){setTimeout(()=>{const el=box.querySelector(`.gface[data-face="${e.i}"]`);if(el){floatTxt(el,'−'+e.amt+' Health','face',k);sfx('open',.45);shake(arenaEl(),6+e.amt*2,360);if(e.i==0)overlay('gvig',520,.55);else overlay('gwhite',160,.25)}},e.hit?impact:0);return}
  if(e.k=='frost'||e.k=='freeze'){setTimeout(()=>{const el=box.querySelector(`[data-id="${e.id}"]`);if(el)floatTxt(el,e.k=='frost'?'Frosted':'Frozen','ice',k)},impact);return}
  if(e.k=='play'){sfx(e.kind=='C'?'pop':e.kind=='A'?'magic':'tab',.45);return}
  if(e.k=='die'){setTimeout(()=>{sfx('crunch2',.5);const el=spot(e.i,e.lane);if(el)shatter(el,lastEl||'dust')},impact+140);return}
  if(e.k=='place'&&e.id!=null){const el=box.querySelector(`[data-id="${e.id}"]`);if(el&&!calm()){el.animate([{transform:'translateY(-70px) scale(1.7)',opacity:0,filter:'brightness(3)'},{transform:'translateY(0) scale(1)',opacity:1,filter:'brightness(1.8)',offset:.55},{transform:'scale(.94)',offset:.7},{transform:'none',filter:'none'}],{duration:480,easing:'steps(9)'});
   setTimeout(()=>{const c=ctr(el);burst(c.x,c.y+c.h*.35,kindOf(e.id),16,true);shake(arenaEl(),4,220)},260)}return}
  if(e.k=='sell'){sfx('click');return}
 })}
function aiLoop(){if(S&&S.online)return;busy=true;let n=0;const step=()=>{if(rp){busy=false;return}if(S&&S.need){busy=false;render();return}if(!S||S.phase!='main'||S.act!=1||!$('gm')){busy=false;if(S)render();return}
 const a=G.aiNext(S);const n0=S.ev.length;run(a);render();fx(n0);n++;
 if(S.phase=='main'&&S.act==1&&n<40)setTimeout(step,a.t=='attack'?900:650);else{busy=false;render()}};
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
 case 'flare':return 'Use Flare Peaks: lose 1 Health to get 1 more Resource.';
 default:return 'Nothing great left this turn. End your turn.'}}
function getHint(){const k=[S.phase,S.turnNo,S.log.length,S.ev.length,S.p[0].hand.length,S.p[0].res].join('|');
 if(hintC.k!==k){let a=null;try{a=G.hint(S)}catch(e){a=null}hintC={k,a}}return hintC.a}
function showHint(){if(!hintOpen||!hintsOn||rp||!S||busy||S.act!=0||S.phase!='main')return;const a=getHint();if(!a)return;
 const m=$('gmain'),q=s=>m.querySelector(s),mark=e=>e&&e.classList.add('ghint');
 if(a.card!=null)mark(q(`[data-hid="${a.card}"]`)||q(`[data-id="${a.card}"]`));
 if(a.c!=null)mark(q(`[data-id="${a.c}"]`));
 if(a.t=='attack'){const c=G.byId(S,a.c)[1];const t=c&&G.targetOf(S,0,c);mark(t?q(`[data-id="${t.id}"]`):q('.gface[data-face="1"]'))}
 if(a.t=='end')mark($('gend'));if(a.t=='flare')mark($('gflare'))}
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
function startOnline(gk){lastAct=null;lobUnannounce();NET.chat=[];pigClear();rpStop();rp=null;const seed=((Math.random()*4e9)>>>0)||7;const MO={rg:3,mode:'build',lhp:3,chartL:true,lk2:3,nocatch:true};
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
