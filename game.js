// Guardians of Eternea - playable match (rules engine + computer opponent + board UI)
(function(){
'use strict';
const G={};
// ---------------- card definitions (from cards.js) ----------------
const KIND={Creature:'C',Action:'A',Ring:'R',Perma:'P',Attachment:'T',Landscape:'L'};
const SPARKS=['Sparky','Sleeping Spark','Evolved Spark'];
function tagsFor(n){const t=[];if(/Trox/.test(n))t.push('trox');if(/Phoenix/.test(n))t.push('phoenix');if(SPARKS.includes(n))t.push('spark');
 if(/Sentinel/.test(n))t.push('sentinel');if(/^Pale /.test(n))t.push('pale');if(/^Snowfolk/.test(n))t.push('snow');return t}
let DEF={};
function defs(){if(Object.keys(DEF).length)return DEF;(window.CARDS||[]).forEach(c=>{DEF[c.n]={name:c.n,kind:KIND[c.t]||'A',cont:c.c,stars:c.s||0,role:c.r||'',pw:c.p==null?(c.t=='Creature'?50:0):c.p,vg:c.v||0,
 tags:tagsFor(c.n),text:c.d||'',abil:c.a||'',img:c.img||'',art:c.art||'',type:c.t}});return DEF}
const DECKS={
 Ignar:{land:'Flare Peaks',list:[['Trox-Baby',2],['Phoenix-Baby',1],['Cinder',1],['Trap-Trap',1],['Frusk-Spirit',1],['Sparky',1],['Fruladin',2],['Rhoneus',2],['Forcy',1],['Trox-Teen',1],['Tunk - Sentinel',1],['Rotan',1],['Katunk - Sentinel',1],['Phoenix - Teen',1],['Sun Ring',1],['Ring Of Fury',2],['Flaming Bullet',1],['Boiling Blood',1],['Inferni Talisman',1],['Village 1/3',1],['Sparky Spark Spark',1],['Sleeping Spark',1],['Bellowdrake - Smith',1],['Baby Drake',1],['Meteor',1],['The Sky Is Falling',1],['Trox Beetle',2],['Evolved Spark',1],['Sparkified',1]]},
 Kronesis:{land:'Frostfang Peaks',list:[['Icyscrub',1],['Pale Shrimp',1],['Pale Jellyfish',1],['Pale Unicuda',2],['Pale Mimic',1],['Snowfolk Scout',2],['Frocrabula',2],['Snowfolk Iceguard',1],['Rimewall - Sentinel',1],['Unicuda',2],['Abyssal Angler',1],['Frost Narwhal',1],['Kronch Chomp',1],['Pale Kraken',1],['Mermada',1],['Frosthold Warden',1],['Permafrost - Sentinel',1],['Megathero - Teen',1],['Ice Shard',1],['Thaw',1],['Shatter',1],['Riptide',1],['Cold Snap',1],['Blizzard',1],['Ring of Rime',2],['Pearl Bracelet',1],['Village 1/3',1],['Meteor',1],['The Sky Is Falling',1]]}
};
const short=n=>n.replace(' - Sentinel','').replace(' - Teen','-Teen').replace(' - Smith','').replace(' 1/3','').replace('The Sky Is Falling','Sky Is Falling');
G.short=short;
// ---------------- rng ----------------
function rnd(S){let t=(S.seed+=0x6D2B79F5)>>>0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const die=S=>1+Math.floor(rnd(S)*6);
// ---------------- setup ----------------
function mkPlayer(S,deckName,name){const D=defs(),dk=DECKS[deckName],deck=[];
 dk.list.forEach(([n,x])=>{for(let i=0;i<x;i++){const d=D[n];if(!d)throw new Error('missing card '+n);deck.push(Object.assign({id:++S.uid},JSON.parse(JSON.stringify(d))))}});
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(rnd(S)*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 return{name,deckName,land:dk.land,deck,hand:[],disc:[],lanes:[null,null,null],ring:null,perma:null,hp:15,res:0,T:0,done:0,
  plays:0,sold:false,moved:false,attacked:false,flare:false,ff:false,kindle:false,firstC:false,rotan:-1,shrimpT:-1}}
G.newGame=function(o){const S={seed:(o.seed>>>0)||((Math.random()*4e9)>>>0),uid:0,p:[],log:[],ev:[],phase:'setup',diff:o.diff||'normal',turnNo:0,winner:null};
 const you=o.you||'Ignar',them=o.them||(you=='Ignar'?'Kronesis':'Ignar');
 S.p=[mkPlayer(S,you,'You'),mkPlayer(S,them,'Opponent')];
 S.first=rnd(S)<.5?0:1;S.act=0;
 S.p.forEach(pl=>draw(S,pl,7,true));
 // computer places its free 1-star creatures right away
 const ai=S.p[1];ai.hand.filter(c=>c.kind=='C'&&c.stars==1).sort((a,b)=>(b.pw+b.vg)-(a.pw+a.vg)).slice(0,3).forEach(c=>{const l=ai.lanes.indexOf(null);if(l>=0){ai.hand.splice(ai.hand.indexOf(c),1);place(S,1,c,l)}});
 log(S,(S.first==0?'You go first':'Your opponent goes first')+'. The first player can’t attack on their first turn.','g');
 return S};
// ---------------- helpers ----------------
function log(S,t,k){S.log.push({t,k:k||''})}
function ev(S,e){S.ev.push(e)}
const opp=i=>1-i;
function ownerOf(S,c){for(let i=0;i<2;i++)if(S.p[i].lanes.some(x=>x&&x.id==c.id))return i;return -1}
function laneOf(S,i,c){return S.p[i].lanes.findIndex(x=>x&&x.id==c.id)}
function byId(S,id){for(let i=0;i<2;i++){const c=S.p[i].lanes.find(x=>x&&x.id==id);if(c)return[i,c]}return[-1,null]}
G.byId=byId;
const has=(c,n)=>c&&(c.name==n||c.copy==n);
const onField=(S,i,n)=>S.p[i].lanes.some(x=>x&&x.name==n);
function draw(S,pl,n,setup){for(let k=0;k<n;k++){if(pl.deck.length)pl.hand.push(pl.deck.pop());else if(!setup){pl.hp-=2;log(S,(pl.name=='You'?'Your':'Their')+' deck is empty: −2 Health.','r')}}}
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
function pow(S,i,c,t,att){const pl=S.p[i],o=S.p[opp(i)],L=laneOf(S,i,c);let p=c.pw+(c.bpw||0);
 if(c.name=='Rhoneus'&&att&&!c.rho)p+=150;
 if(c.name=='Forcy'&&L>=0&&!o.lanes[L])p+=150;
 if(c.name=='Tunk - Sentinel'&&att&&t&&t.role=='Attacker')p+=100;
 if(pl.ring){const r=pl.ring.name;
  if(r=='Ring Of Fury'&&c.stars<=2&&c.cont=='Ignar'&&c.basePw<=150)p+=50;
  if(r=='Ring of Rime'&&att&&c.role=='Attacker'&&t&&iced(S,t))p+=50}
 if(c.name=='Unicuda'&&att&&t&&iced(S,t))p+=50;
 if(has(c,'Pale Unicuda'))p+=50*pl.lanes.filter(x=>x&&x.id!=c.id&&x.tags.includes('pale')).length;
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
const remV=(S,i,c)=>maxV(S,i,c)-c.dmg;
G.pow=pow;G.maxV=maxV;G.remV=remV;
function canAttack(S,i,c){const pl=S.p[i];if(pl.attacked)return false;if(S.first==i&&pl.T==1)return false;if(frozen(S,i,c))return false;if(c.name=='Sleeping Spark'&&!c.woke)return false;return true}
G.canAttack=canAttack;
function targetOf(S,i,c){const o=S.p[opp(i)];const m=o.lanes.find(x=>x&&x.name=='Mermada');if(m)return m;return o.lanes[laneOf(S,i,c)]||null}
G.targetOf=targetOf;
function cost(S,i,card){let s=card.stars;if(card.tags.includes('phoenix')&&card.name!='Phoenix-Baby'&&S.p[i].kindle)s=Math.max(0,s-2);return s}
G.cost=cost;
// ---------------- creatures in and out ----------------
function place(S,i,card,lane){const pl=S.p[i];const c=card;c.dmg=0;c.bpw=0;c.bvg=0;c.basePw=c.pw;c.atk=0;c.playedT=pl.T;
 pl.lanes[lane]=c;if(pl.land=='Frostfang Peaks'&&!pl.firstC){c.bvg+=50;log(S,'Frostfang Peaks: '+short(c.name)+' gets +50 Vigor.','b')}pl.firstC=true;ev(S,{k:'place',id:c.id});return c}
function destroy(S,i,c,o){o=o||{};const pl=S.p[i],L=laneOf(S,i,c);if(L<0)return;pl.lanes[L]=null;pl.disc.push(c);
 ev(S,{k:'die',id:c.id,i,lane:L});
 if(!o.quiet)log(S,short(c.name)+(o.sac?' is sacrificed.':' is destroyed.'),o.sac?'g':'r');
 if(!o.sac&&!o.noHp&&c.role=='Attacker'&&c.stars>=3){pl.hp-=1;log(S,(i==0?'Your':'Their')+' Guardian loses 1 Health (a 3★+ Attacker fell).','r');ev(S,{k:'face',i,amt:1})}
 if(pl.perma&&pl.perma.name=='Sparkified'&&pl.perma.tgt==c.id)pl.perma.tgt=null;
 if(o.noTrig)return;
 if(c.tags.includes('spark'))pl.lanes.forEach(x=>{if(x&&x.name=='Evolved Spark'&&x.bpw<200){x.bpw=Math.min(200,x.bpw+100);log(S,'Evolved Spark gets +100 Power.','g')}});
 if(c.name=='Cinder'){const t=S.p[opp(i)].lanes[L];if(t){log(S,'Ember Burst hits '+short(t.name)+' for 50.','y');hurt(S,opp(i),t,50,{})}}
 if(c.name=='Abyssal Angler'&&o.by){const[bi,bc]=byId(S,o.by);if(bc){log(S,'Lure: the attacker gets Frozen.','b');freeze(S,bi,bc)}}
 checkDeaths(S)}
function hurt(S,i,c,amt,o){o=o||{};if(!c||laneOf(S,i,c)<0)return false;
 if(c.shield&&amt>0){c.shield=false;log(S,short(c.name)+'’s Shield blocks it.','g');return false}
 if(o.attack&&c.name=='Frocrabula')amt=Math.max(0,amt-50);
 c.dmg+=amt;ev(S,{k:'hit',id:c.id,amt});
 if(remV(S,i,c)<=0){destroy(S,i,c,{by:o.by});return true}
 if(c.name=='Sparky'&&amt>0&&!c.lit){c.lit=true;c.bpw=Math.min(c.bpw+50,300-c.pw);log(S,'Lightbulb! Sparky gets +50 Power.','y')}
 if(c.name=='Sleeping Spark'&&o.attack&&!c.woke){c.woke=true;const r=remV(S,i,c),p=c.pw;c.pw=r;c.vg=p;c.dmg=0;c.bvg=0;log(S,'Sleeping Spark wakes up: '+r+' Power, '+p+' Vigor!','y')}
 return false}
function checkDeaths(S){for(let i=0;i<2;i++)S.p[i].lanes.forEach(c=>{if(c&&remV(S,i,c)<=0)destroy(S,i,c,{})})}
// ---------------- turns ----------------
function startTurn(S){const i=S.act,pl=S.p[i],o=S.p[opp(i)];pl.T++;S.turnNo++;
 Object.assign(pl,{plays:0,sold:false,moved:false,attacked:false,flare:false,ff:false});
 pl.lanes.forEach(c=>{if(c)c.atk=0});
 let n=1+(o.hp-pl.hp>=3?1:0)+(pl.T==1&&pl.land=='Flare Peaks'?1:0);
 log(S,(i==0?'Your':'Their')+' turn '+pl.T+'. '+(i==0?'You draw ':'They draw ')+n+'.',i==0?'t':'o');
 draw(S,pl,n);pl.res=Math.min(9,pl.res+3);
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
 log(S,S.winner==0?'Their Guardian falls. You win!':S.winner==1?'Your Guardian falls. You lose.':'Both Guardians fall. It’s a draw.','g')}
function bestEnemy(S,i,f){const o=opp(i);const ts=S.p[o].lanes.filter(x=>x&&(!f||f(x)));if(!ts.length)return null;return ts.sort((a,b)=>pow(S,o,b)-pow(S,o,a))[0]}
// ---------------- legal actions ----------------
G.legal=function(S){const i=S.act,pl=S.p[i],o=S.p[opp(i)],A=[];if(S.phase=='setup'){
  pl.hand.forEach(c=>{if(c.kind=='C'&&c.stars==1)pl.lanes.forEach((x,l)=>{if(!x)A.push({t:'setup',card:c.id,lane:l})})});A.push({t:'setupDone'});return A}
 if(S.phase!='main')return A;
 const mine=pl.lanes.filter(Boolean),theirs=o.lanes.filter(Boolean),targetable=theirs.filter(x=>x.name!='Forcy'),empt=[0,1,2].filter(l=>!pl.lanes[l]);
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
   case 'Riptide':targetable.forEach(t=>[0,1,2].forEach(l=>{if(!o.lanes[l])P({tgt:t.id,lane2:l,label:'Pull '+short(t.name)+' to lane '+(l+1)})}));break;
   case 'Cold Snap':case 'Blizzard':if(theirs.length)P({});break;
  }});
 if(!pl.sold){pl.hand.forEach(c=>A.push({t:'sell',card:c.id}));mine.forEach(c=>A.push({t:'sell',card:c.id,board:1}))}
 if(!pl.moved)mine.forEach(c=>empt.forEach(l=>A.push({t:'move',c:c.id,lane:l})));
 mine.forEach(c=>{if(canAttack(S,i,c)&&c.atk==0)A.push({t:'attack',c:c.id})});
 if(pl.land=='Flare Peaks'&&!pl.flare&&pl.res<9&&pl.hp>1)A.push({t:'flare'});
 A.push({t:'end'});return A};
// ---------------- applying actions ----------------
function take(arr,id){const k=arr.findIndex(c=>c.id==id);return k<0?null:arr.splice(k,1)[0]}
G.apply=function(S,a){const i=S.act,pl=S.p[i],o=S.p[opp(i)],oi=opp(i),who=i==0?'You':'They';
 if(a.t=='setup'){const c=take(pl.hand,a.card);place(S,i,c,a.lane);log(S,'You place '+short(c.name)+' for free.','t');return}
 if(a.t=='setupDone'){S.phase='main';S.act=S.first;startTurn(S);return}
 if(S.phase!='main')return;
 if(a.t=='end'){log(S,(i==0?'You end':'They end')+' the turn.',i==0?'t':'o');endTurn(S);return}
 if(a.t=='flare'){pl.flare=true;pl.hp-=1;pl.res=Math.min(9,pl.res+1);log(S,'Flare Peaks: '+(i==0?'you':'they')+' lose 1 Health for 1 Resource.','y');ev(S,{k:'face',i,amt:1});checkEnd(S);return}
 if(a.t=='sell'){pl.sold=true;let c;if(a.board){const L=pl.lanes.findIndex(x=>x&&x.id==a.card);c=pl.lanes[L];pl.lanes[L]=null;pl.disc.push(c);if(pl.perma&&pl.perma.tgt==c.id)pl.perma.tgt=null;
   if(c.role=='Attacker'&&c.stars>=3){pl.hp-=1;ev(S,{k:'face',i,amt:1})}}else{c=take(pl.hand,a.card);pl.disc.push(c)}
  pl.res=Math.min(9,pl.res+1);log(S,who+' sell '+short(c.name)+' for 1 Resource'+(a.board&&c.role=='Attacker'&&c.stars>=3?' (−1 Health)':'')+'.','g');ev(S,{k:'sell'});checkDeaths(S);checkEnd(S);return}
 if(a.t=='move'){pl.moved=true;const L=pl.lanes.findIndex(x=>x&&x.id==a.c);const c=pl.lanes[L];pl.lanes[L]=null;pl.lanes[a.lane]=c;log(S,who+' move '+short(c.name)+' to lane '+(a.lane+1)+'.',i==0?'t':'o');ev(S,{k:'move',id:c.id});checkDeaths(S);return}
 if(a.t=='attack'){const c=pl.lanes.find(x=>x&&x.id==a.c);pl.attacked=true;doAttack(S,i,c,false);checkEnd(S);return}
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
 if(!t){const p=pow(S,i,c,null,true),h=chart(p);if(c.name=='Rhoneus')c.rho=1;o.hp-=h;log(S,short(c.name)+' hits '+(i==0?'their':'your')+' Guardian with '+p+' Power: −'+h+' Health.','r');ev(S,{k:'face',i:oi,amt:h,by:c.id});checkEnd(S);return}
 if(!has(t,'Kronch Chomp')){const k=o.lanes.find(x=>x&&x.name=='Kronch Chomp'&&x.id!=t.id);if(k){log(S,'Chomp! Kronch bites '+short(c.name)+' for 50 first.','b');if(hurt(S,i,c,50,{}))return}}
 const p=pow(S,i,c,t,true);if(c.name=='Rhoneus')c.rho=1;
 log(S,short(c.name)+' attacks '+short(t.name)+' for '+p+'.',i==0?'t':'o');ev(S,{k:'atk',id:c.id,tgt:t.id});
 const tn=t.name,tCopy=t.copy,anyOtherPale=o.lanes.some(x=>x&&x.id!=t.id&&x.tags.includes('pale'));
 const killed=hurt(S,oi,t,p,{attack:1,by:c.id});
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
G.aiNext=function(S){const i=S.act,A=G.legal(S),hard=S.diff=='hard';
 if(S.phase!='main')return{t:'end'};
 if(S.diff=='easy'){
  const pl=S.p[i],plays=A.filter(a=>a.t=='play'),atk=A.filter(a=>a.t=='attack');
  if(plays.length&&rnd(S)<.75){const pref=plays.filter(a=>{const c=pl.hand.find(x=>x.id==a.card);return c&&c.kind=='C'});const pool=pref.length&&rnd(S)<.7?pref:plays;return pool[Math.floor(rnd(S)*pool.length)]}
  if(atk.length&&rnd(S)<.85){const face=atk.filter(a=>!targetOf(S,i,S.p[i].lanes.find(x=>x&&x.id==a.c)));return (face.length&&rnd(S)<.6?face:atk)[Math.floor(rnd(S)*(face.length&&rnd(S)<.6?face.length:atk.length))]||atk[0]}
  return{t:'end'}}
 const base=evalS(S,i,hard);let best=null,bv=-1e9;
 A.forEach(a=>{if(a.t=='end')return;let tot=0;const runs=(a.t=='attack'&&hard)?3:1;
  for(let r=0;r<runs;r++){const s=clone(S);s.seed=(s.seed+r*7919)>>>0;G.apply(s,a);tot+=evalS(s,i,hard)}
  let v=tot/runs-base;
  if(a.t=='sell')v-=hard?2.5:5;
  if(a.t=='move')v-=.5;
  if(S.diff=='normal')v+=(rnd(S)-.5)*6;
  if(v>bv){bv=v;best=a}});
 return(best&&bv>(hard?.4:1.2))?best:{t:'end'}};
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
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ORB={Ignar:'fire',Kronesis:'water',Share:'share'};
const orb=(k,big)=>`<img class="gorb" src="res/${k}${big?'_l':''}.png" alt="">`;
const ICON={Creature:r=>r=='Defender'?'ox/ic_shield.png':'ox/ic_sword.png',Action:c=>c=='Kronesis'?'ox/ic_ice.png':'ox/ic_flame.png',Ring:()=>'ox/ic_gem.png',Perma:()=>'ox/ic_chest.png',Attachment:()=>'ox/ic_lock.png',Landscape:()=>'ox/ic_coins.png'};
const css=`
#gm{position:fixed;inset:0;z-index:36;background:#000b;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .25s steps(3)}
#gm.on{opacity:1;pointer-events:auto}
#gm .gwin{width:min(1180px,98vw);height:min(820px,96vh)}
.gbody{flex:1;min-height:0;display:flex;background:#2b241c;border:2px solid var(--edge);box-shadow:inset 0 0 0 1px #4f4535;overflow:hidden}
.gsetup{flex:1;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:16px;align-items:center;text-align:center}
.gsetup h3{margin:0;font:700 18px Cinzel,serif}
.gpick{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.gopt{width:170px;padding:10px 8px;background:#3a3024;border:2px solid var(--edge);box-shadow:inset 1px 1px 0 #5a4e3c;color:var(--or);text-shadow:1px 1px 0 #000;font:700 16px Cinzel,serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px}
.gopt img{height:86px;image-rendering:pixelated}
.gopt small{font:400 13px "Alegreya Sans",sans-serif;color:#d8c8a8}
.gopt.on{background:#5a4528;outline:2px solid var(--yel)}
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
.glanes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;justify-items:center;padding:4px 0}
.glane{width:100%;max-width:150px;aspect-ratio:.72;border:2px dashed #6a5a42;background:#0002;display:grid;place-items:center;position:relative;border-radius:4px;color:#7a6a52;font:600 12px "Alegreya Sans",sans-serif}
.gmid{display:flex;align-items:center;justify-content:center;gap:8px;min-height:30px;font:600 14px "Alegreya Sans",sans-serif;color:var(--yel);text-shadow:1px 1px 0 #000;text-align:center}
.gc{position:relative;width:100%;height:100%;cursor:pointer;border-radius:4px;overflow:hidden;background:#111;box-shadow:0 3px 6px #000a;transition:transform .15s steps(2)}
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
.ghand{display:flex;gap:6px;overflow-x:auto;padding:6px 4px 8px;min-height:130px;background:#1c1712;border:1px solid var(--edge)}
.ghand .gcard{flex:none;width:86px;height:124px}
.ghand .gc.dim{filter:brightness(.55) saturate(.6)}
.ginfo{padding:8px;border-bottom:2px solid var(--edge);min-height:120px;font:14px/1.35 "Alegreya Sans",sans-serif;color:#e8d8b8;overflow:auto;max-height:46%}
.ginfo h4{margin:0 0 2px;font:700 16px Cinzel,serif;color:var(--or);text-shadow:1px 1px 0 #000}
.ginfo .sub{color:#b9a888;font-size:12px;margin-bottom:4px}
.ginfo .bt{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
.gbtn{min-height:32px;padding:3px 10px;background:linear-gradient(#ffffff22,#0003),url(wood.png) #5b3a20;background-size:auto,192px;image-rendering:pixelated;border:2px solid var(--edge);box-shadow:inset 1px 1px 0 #8a7a62;color:var(--or);font:700 13px "Alegreya Sans",sans-serif;text-shadow:1px 1px 0 #000;cursor:pointer}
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
@media(max-width:760px){.glane{max-width:92px}.gcf i{display:none}.gmid{min-height:22px;font-size:13px}.ghead{padding:3px}.gbody{flex-direction:column}.gside{width:auto;border-left:0;border-top:2px solid var(--edge);max-height:42%}.ginfo{max-height:none;min-height:0}.gslot{width:54px;height:36px}.ghand .gcard{width:70px;height:100px}.ghand{min-height:108px}.gg{min-width:0}.ghp{width:70px}}
`;
function build(){if($('gm'))return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 const d=document.createElement('div');d.id='gm';d.setAttribute('aria-hidden','true');
 d.innerHTML=`<div class="panel win gwin" role="dialog" aria-label="Play a Match"><div class="wtop"><img class="px" src="ox/ic_sword.png" alt="" style="width:40px;height:40px"><h2 class="rs" id="gtitle">Play a Match</h2><button class="gbtn" id="gnew" style="display:none">New match</button><button class="x" id="gx" aria-label="Close">✕</button></div><div class="gbody" id="gbody"></div></div>`;
 document.body.appendChild(d);
 $('gx').onclick=close;$('gnew').onclick=()=>{if(!S||S.phase=='over'||confirmLeave())setupScreen()};
 d.addEventListener('click',e=>{if(e.target===d)close()});
 addEventListener('keydown',e=>{if(e.key=='Escape'&&d.classList.contains('on'))close()})}
function confirmLeave(){return S&&S.phase!='over'?window.confirm('Leave this match and start over?'):true}
function open(){build();$('gm').classList.add('on');$('gm').setAttribute('aria-hidden','false');if(!S)setupScreen();else render()}
function close(){$('gm').classList.remove('on');$('gm').setAttribute('aria-hidden','true')}
window.openMatch=open;
// ---------------- setup screen ----------------
function setupScreen(){S=null;sel=null;mode=null;$('gnew').style.display='none';$('gtitle').textContent='Play a Match';
 const deckOpt=(k,img,desc)=>`<button class="gopt ${opts.you==k?'on':''}" data-deck="${k}"><img src="${img}" alt="">${k}<small>${desc}</small></button>`;
 const dif=(k,t,desc)=>`<button class="gopt ${opts.diff==k?'on':''}" data-diff="${k}">${t}<small>${desc}</small></button>`;
 $('gbody').innerHTML=`<div class="gsetup">
 <h3 class="rs">Choose your deck</h3>
 <div class="gpick">${deckOpt('Ignar','dbcut/troxbaby.png','Fire. Big hits, sparks and sacrifice.')}${deckOpt('Kronesis','dbcut/mermada.png','Ice and sea. Frost, Freeze and walls.')}</div>
 <h3 class="rs">Choose your opponent</h3>
 <div class="gpick">${dif('easy','Easy','Plays almost at random. Good for learning.')}${dif('normal','Normal','Makes solid plays, but misses tricks.')}${dif('hard','Hard','Thinks ahead about your next attack.')}</div>
 <button class="gbtn big" id="gstart">Start the match</button>
 <p class="gnote">The computer plays the other starter deck. Kronesis cards are still drafts, so their text may change. Both Guardians start at 15 Health.</p></div>`;
 $('gbody').querySelectorAll('[data-deck]').forEach(b=>b.onclick=()=>{opts.you=b.dataset.deck;sfx('tab');setupScreen()});
 $('gbody').querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{opts.diff=b.dataset.diff;sfx('tab');setupScreen()});
 $('gstart').onclick=start}
function start(){S=G.newGame({you:opts.you,diff:opts.diff});seen.log=0;sel=null;mode=null;$('gnew').style.display='';
 $('gtitle').textContent=`${opts.you} vs ${S.p[1].deckName} · ${opts.diff[0].toUpperCase()+opts.diff.slice(1)}`;
 $('gbody').innerHTML=`<div class="gmain" id="gmain"></div><div class="gside"><div class="ginfo" id="ginfo"></div><div class="gflags" id="gflags"></div><div class="gctl" id="gctl"></div><div class="glog" id="glog"></div></div>`;
 sfx('open');render()}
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
 if(sel&&sel.id==c.id)cls.push('sel');if(i==S.act&&i==0&&S.phase=='main'&&G.canAttack(S,0,c)&&!c.atk)cls.push('act');
 return `<div class="${cls.join(' ')}" data-id="${c.id}">${cardFace(c)}<div class="gfx">${fx.join('')}</div><div class="gbad"><span class="${pc}"><img src="ox/ic_sword.png" alt="">${p}</span><span class="${vc}"><img src="ox/ic_heart.png" alt="">${v}</span></div></div>`}
function slot(pl,k,label,i){const c=pl[k];return `<div class="gslot ${c?'full':''}" data-slot="${k}" data-side="${i}" title="${c?esc(c.name+': '+(def(c).text||'')):label}">${c?esc(G.short(c.name)):label}</div>`}
function head(i){const pl=S.p[i],k=ORB[pl.deckName];const hp=Math.max(0,pl.hp);
 return `<div class="ghead"><div class="gg gface" data-face="${i}"><img src="ox/ic_helm.png" alt="">${i==0?'You':'Opponent'}<span class="ghp"><i style="width:${hp/15*100}%"></i><b>${hp} / 15</b></span></div>
 <span class="gst" title="Resources">${orb(k)}${pl.res}/9</span><span class="gst" title="Cards in deck"><img src="ox/ic_chest.png" alt="">${pl.deck.length}</span>${i==1?`<span class="gst" title="Cards in hand"><img src="ic/card.png" alt="">${pl.hand.length}</span>`:''}
 ${slot(pl,'ring','Ring',i)}<div class="gslot full" title="${esc(pl.land+': '+(G.defs()[pl.land]||{}).text)}">${esc(pl.land.replace(' Peaks',''))}</div>${slot(pl,'perma','Perma',i)}</div>`}
function lanes(i){const pl=S.p[i];return `<div class="glanes">${pl.lanes.map((c,l)=>`<div class="glane" data-lane="${l}" data-side="${i}">${c?creatureEl(i,c,l):'empty'}</div>`).join('')}</div>`}
function render(){if(!S)return;const me=S.p[0];
 const prompt=S.phase=='setup'?'Free setup: pick a 1★ creature from your hand, then an empty lane. Up to three.':S.phase=='over'?'':S.act==0?(mode=='move'?'Pick an empty lane to move to.':'Your turn.'):'Opponent is thinking…';
 $('gmain').innerHTML=`${head(1)}${lanes(1)}<div class="gmid">${esc(prompt)}</div>${lanes(0)}${head(0)}<div class="ghand" id="ghand">${me.hand.map(c=>{const cs=G.cost(S,0,c);const dim=S.phase=='main'&&(cs>me.res||me.plays>=2);
  return `<div class="gcard"><div class="gc ${sel&&sel.id==c.id?'sel':''} ${dim?'dim':''}" data-hid="${c.id}">${cardFace(c)}<span class="gcost">${cs}${orb(ORB[def(c).cont]||'share')}</span></div></div>`}).join('')||'<span class="gtip">No cards in hand.</span>'}</div>`;
 // flags + controls
 const pl=me,my=S.act==0&&S.phase=='main';
 $('gflags').innerHTML=S.phase=='main'?`<span class="${pl.plays>=2?'used':'ok'}">Cards ${pl.plays}/2</span><span class="${pl.attacked?'used':'ok'}">Attack</span><span class="${pl.moved?'used':'ok'}">Move</span><span class="${pl.sold?'used':'ok'}">Sell</span>${pl.land=='Flare Peaks'?`<span class="${pl.flare?'used':'ok'}">Flare</span>`:''}`:'';
 const L=my?G.legal(S):[];
 $('gctl').innerHTML=S.phase=='setup'?`<button class="gbtn big" id="gdone">Done, start the match</button>`:S.phase=='main'?`<button class="gbtn big" id="gend" ${my?'':'disabled'}>End turn</button>${L.some(a=>a.t=='flare')?`<button class="gbtn" id="gflare" title="Flare Peaks: once per turn, lose 1 Health to gain 1 Resource">Flare: −1 Health → +1 ${orb('fire')}</button>`:''}`:`<button class="gbtn big" id="gagain">Play again</button>`;
 if($('gdone'))$('gdone').onclick=()=>{sel=null;doAct({t:'setupDone'})};
 if($('gend'))$('gend').onclick=()=>{sel=null;mode=null;doAct({t:'end'})};
 if($('gflare'))$('gflare').onclick=()=>doAct({t:'flare'});
 if($('gagain'))$('gagain').onclick=setupScreen;
 info();highlight();flushLog();
 if(S.phase=='over')overScreen();
 wire()}
function overScreen(){const w=S.winner;const d=document.createElement('div');d.className='gover';
 d.innerHTML=`<div class="panel"><h3 class="rs">${w==0?'Victory!':w==1?'Defeated':'Draw'}</h3><p style="margin:0;color:#e8d8b8">${w==0?'Their Guardian has fallen.':w==1?'Your Guardian has fallen.':'Nobody wins this one.'}</p><div style="display:flex;gap:8px"><button class="gbtn big" id="gre">Rematch</button><button class="gbtn big" id="gset">Change deck or difficulty</button></div></div>`;
 $('gmain').appendChild(d);$('gre').onclick=start;$('gset').onclick=setupScreen;sfx(w==0?'magic':'close')}
function flushLog(){const box=$('glog');if(!box)return;for(;seen.log<S.log.length;seen.log++){const e=S.log[seen.log];const p=document.createElement('p');p.className=e.k;p.textContent=e.t;box.appendChild(p)}while(box.children.length>120)box.firstChild.remove();box.scrollTop=box.scrollHeight}
// ---------------- selection + targets ----------------
function actsFor(){if(!S||S.act!=0||busy)return[];const L=G.legal(S);if(!sel)return[];
 if(S.phase=='setup')return L.filter(a=>a.t=='setup'&&a.card==sel.id);
 if(mode=='move')return L.filter(a=>a.t=='move'&&a.c==sel.id);
 if(sel.kind=='hand')return L.filter(a=>a.t=='play'&&a.card==sel.id);return[]}
function highlight(){const A=actsFor();const q=s=>$('gmain').querySelector(s);
 A.forEach(a=>{if(a.t=='setup'||a.t=='move'){const e=q(`.glane[data-side="0"][data-lane="${a.lane}"]`);e&&e.classList.add('tg');return}
  if(a.lane!=null){const own=S.p[0].lanes[a.lane];const e=own?q(`[data-id="${own.id}"]`):q(`.glane[data-side="0"][data-lane="${a.lane}"]`);e&&e.classList.add('tg')}
  else if(a.tgt!=null){const e=q(`[data-id="${a.tgt}"]`);e&&e.classList.add('tg')}
  else if(a.ring){const e=q(`.gslot[data-slot="ring"][data-side="1"]`);e&&e.classList.add('tg')}})}
function info(){const box=$('ginfo');if(!box)return;
 if(!sel){box.innerHTML=S.phase=='setup'?`<h4>Setting up</h4>Place up to three 1★ creatures from your hand into your lanes for free, then press Done.`:S.phase=='main'&&S.act==0?`<h4>Your turn</h4>Pick a card in your hand to play it, or one of your creatures to attack, move or sell it. Glowing spots show where you can play.`:`<h4>${S.phase=='over'?'Match over':'Opponent’s turn'}</h4>Watch the chat log below.`;return}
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
  if(at){const t=G.targetOf(S,0,c);const p=G.pow(S,0,c,t,true);bt.push(`<button class="gbtn" id="gatk">Attack ${t?esc(G.short(t.name))+' ('+p+')':'their Guardian (−'+G.chart(p)+')'}</button>`)}
  else h+=`<div class="gtip">${S.p[0].attacked?'You already attacked this turn.':S.first==0&&S.p[0].T==1?'No attacks on your first turn.':G.frozen(S,0,c)?'Frozen: it can’t attack this turn.':c.name=='Sleeping Spark'&&!c.woke?'It can’t attack until it’s been attacked.':''}</div>`;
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
 if($('gatk'))$('gatk').onclick=()=>{const id=c.id;sel=null;mode=null;doAct({t:'attack',c:id})};
 if($('gmove'))$('gmove').onclick=()=>{mode=mode=='move'?null:'move';render()}}
function wire(){const m=$('gmain');
 m.querySelectorAll('[data-hid]').forEach(e=>e.onclick=()=>{const id=+e.dataset.hid;mode=null;sel=sel&&sel.id==id&&!sel.menu?null:{kind:'hand',id};sfx('tab');render()});
 m.querySelectorAll('.glane').forEach(e=>e.onclick=ev=>{const side=+e.dataset.side,l=+e.dataset.lane;const cEl=ev.target.closest('[data-id]');
  const A=actsFor();
  // clicking a glowing target
  let hits=[];
  if(cEl){const id=+cEl.dataset.id;hits=A.filter(a=>a.tgt==id||(side==0&&a.lane==l&&S.p[0].lanes[l]&&S.p[0].lanes[l].id==id&&a.tgt==null))}
  else if(side==0)hits=A.filter(a=>(a.t=='setup'||a.t=='move'||a.t=='play')&&a.lane==l);
  if(hits.length==1){sel=null;mode=null;doAct(hits[0]);return}
  if(hits.length>1){sel=Object.assign({},sel,{menu:hits});sfx('tab');render();return}
  if(cEl){const id=+cEl.dataset.id;mode=null;sel=sel&&sel.id==id?null:{kind:'board',id};sfx('tab');render()}});
 m.querySelectorAll('.gslot[data-slot]').forEach(e=>e.onclick=()=>{const A=actsFor().filter(a=>a.ring&&e.dataset.side=='1'&&e.dataset.slot=='ring');if(A.length){sel=null;doAct(A[0])}})}
// ---------------- running actions ----------------
function doAct(a){if(!S||busy)return;const n0=S.ev.length;G.apply(S,a);render();fx(n0);
 if(S.phase=='main'&&S.act==1)aiLoop()}
function fx(n0){const box=$('gmain');if(!box)return;const R=box.getBoundingClientRect();
 S.ev.slice(n0).forEach((e,k)=>{let el=null,txt='',cls='';
  if(e.k=='hit'){el=box.querySelector(`[data-id="${e.id}"]`);txt='−'+e.amt;if(!el)return;sfx('close',.35)}
  else if(e.k=='face'){el=box.querySelector(`.gface[data-face="${e.i}"]`);txt='−'+e.amt+' Health';cls='face';sfx('open',.45)}
  else if(e.k=='frost'||e.k=='freeze'){el=box.querySelector(`[data-id="${e.id}"]`);txt=e.k=='frost'?'Frosted':'Frozen';cls='ice'}
  else if(e.k=='play'){sfx(e.kind=='C'?'pop':e.kind=='A'?'magic':'tab',.45);return}
  else if(e.k=='atk'){const a=box.querySelector(`[data-id="${e.id}"]`);if(a){a.classList.add('shake')}return}
  else if(e.k=='sell'){sfx('click');return}
  else if(e.k=='die'){sfx('close',.5);return}
  if(!el)return;const r=el.getBoundingClientRect();const f=document.createElement('div');f.className='gfloat '+cls;f.textContent=txt;
  f.style.left=(r.left-R.left+box.scrollLeft+r.width/2-30)+'px';f.style.top=(r.top-R.top+box.scrollTop+r.height/3+k*4)+'px';box.appendChild(f);setTimeout(()=>f.remove(),1200)})}
function aiLoop(){busy=true;let n=0;const step=()=>{if(!S||S.phase!='main'||S.act!=1||!$('gm')){busy=false;if(S)render();return}
 const a=G.aiNext(S);const n0=S.ev.length;G.apply(S,a);render();fx(n0);n++;
 if(S.phase=='main'&&S.act==1&&n<40)setTimeout(step,a.t=='attack'?900:650);else{busy=false;render()}};
 setTimeout(step,700)}
})();
