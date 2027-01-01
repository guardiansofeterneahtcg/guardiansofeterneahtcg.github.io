// Master Duel style impact, drawn as light, then turned into pixel art in the continent colours
window.MDFX=(function(){
const TAU=Math.PI*2;let act=0,ends=[];
function rnd(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const PALS={
 fire:[[70,18,6],[200,52,14],[255,128,26],[255,200,70],[255,240,170],[255,255,255]],
 water:[[8,26,74],[30,90,190],[74,160,232],[150,215,255],[220,246,255],[255,255,255]],
 gold:[[84,40,6],[190,110,16],[240,176,40],[255,214,90],[255,242,176],[255,255,255]],
 blood:[[60,4,6],[160,14,12],[232,40,30],[255,110,90],[255,200,190],[255,255,255]]};
const DARK={gold:[40,20,4],fire:[34,8,4],water:[4,14,40],blood:[30,2,6]};
const B8=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
function glow(c,x,y,r,a,stops){const g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach(([o,k])=>g.addColorStop(o,`rgba(255,255,255,${k*a})`));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function streak(c,x,y,a,r0,L,w,alpha){const ax=Math.cos(a),ay=Math.sin(a),nx=-ay,ny=ax,bx=x+ax*r0,by=y+ay*r0,ex=x+ax*(r0+L),ey=y+ay*(r0+L);const g=c.createLinearGradient(bx,by,ex,ey);g.addColorStop(0,`rgba(255,255,255,${alpha})`);g.addColorStop(.3,`rgba(255,255,255,${alpha*.6})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(bx+nx*w,by+ny*w);c.lineTo(ex,ey);c.lineTo(bx-nx*w,by-ny*w);c.closePath();c.fill()}
function ring(c,x,y,r,th,a){const g=c.createRadialGradient(x,y,Math.max(0,r-th*2.5),x,y,r+th);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.55,`rgba(255,255,255,${a*.35})`);g.addColorStop(.8,`rgba(255,255,255,${a})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r+th,0,TAU);c.fill()}
// L = light canvas (additive white), D = dark canvas
function hit(L,D,x,y,t,seed,S,W,H,P){const R=rnd(seed);P=P==null?1:P;const sz=.45+.55*P,nN=Math.round(14+32*P),tg=.55+.45*P;
 if(t<.55){const a=(t<.08?t/.08:Math.max(0,1-(t-.25)/.3))*(.3+.7*P),r=(60+250*Math.min(1,t/.12))*S*sz;const g=D.createRadialGradient(x,y,r*.15,x,y,r);g.addColorStop(0,`rgba(0,0,0,${.15*a})`);g.addColorStop(.8,`rgba(0,0,0,${.6*a})`);g.addColorStop(1,'rgba(0,0,0,0)');D.fillStyle=g;D.beginPath();D.arc(x,y,r,0,TAU);D.fill()}
 for(let i=0;i<nN;i++){const a=i/nN*TAU+(R()-.5)*.12,Ln=(120+R()*260)*S*sz,w=(2+R()*6)*S*(.6+.4*P),dark=R()<.22,d=R()*.06,tt=t-d;if(tt<=0||tt>.7)continue;const g=Math.min(1,tt/.1),fade=tt<.3?1:Math.max(0,1-(tt-.3)/.4),len=Ln*(1-Math.pow(1-g,3))*(1+tt*.6),r0=(10+tt*120)*S;
  if(dark){const ax=Math.cos(a),ay=Math.sin(a),nx=-ay,ny=ax;D.fillStyle=`rgba(0,0,0,${.85*fade})`;D.beginPath();D.moveTo(x+ax*r0+nx*w,y+ay*r0+ny*w);D.lineTo(x+ax*(r0+len),y+ay*(r0+len));D.lineTo(x+ax*r0-nx*w,y+ay*r0-ny*w);D.fill()}
  else streak(L,x,y,a,r0,len,w*(tt<.3?1:fade),fade)}
 if(t<.5){const a=t<.05?t/.05:Math.max(0,1-(t-.05)/.45);glow(L,x,y,(40+120*Math.min(1,t/.15))*S*sz,a,[[0,1],[.3,.6],[1,0]])}
 if(P>.15&&t>.16&&t<1.15){const u=(t-.16)/.99,r=(70+330*(1-Math.pow(1-Math.min(1,u*1.4),2.4)))*S*sz,a=(u<.15?u/.15:Math.max(0,1-(u-.3)/.7))*(.4+.6*P);glow(L,x,y,r,a,[[0,.3],[.55,.4],[.86,.95],[.93,.6],[1,0]])}
 if(t>.5){const a=Math.max(0,1-(t-.5)/(1.7*tg))*(.5+.5*P);if(a>0){glow(L,x,y,(90+30*Math.sin(t*6))*2.2*S*sz,a,[[0,.95],[.25,.55],[1,0]]);const nr=Math.round(6+8*P);for(let i=0;i<nr;i++){const an=i/nr*TAU+t*.25+(i%2)*.1;streak(L,x,y,an,0,(160+((i*53)%90))*S*sz,(10+((i*31)%12))*S*.6,.5*a)}}}}
// the finishing blow: a screen-filling, slow burst
function fin(L,D,x,y,t,seed,S,W,H){const R=rnd(seed),far=Math.hypot(W,H);
 if(t<.4){const a=t<.06?t/.06:Math.max(0,1-(t-.06)/.34);glow(L,x,y,(80+500*Math.min(1,t/.2))*S,a,[[0,1],[.4,.8],[1,0]])}
 const slow=t<.35?t/.35:1+(t-.35)*.18;
 for(let i=0;i<110;i++){const a=i/110*TAU+(R()-.5)*.08,w=(4+R()*14)*S,d=R()*.2,dark=R()<.25,tt=t-d;if(tt<=0)continue;const fade=tt<2.6?1:Math.max(0,1-(tt-2.6)/.9),len=far*(.35+R()*.65)*Math.min(1,tt/.25)*(.9+.08*Math.sin(t*3+i)),r0=(30+slow*90)*S;
  if(fade<=0)continue;
  if(dark){const ax=Math.cos(a),ay=Math.sin(a),nx=-ay,ny=ax;D.fillStyle=`rgba(0,0,0,${.7*fade})`;D.beginPath();D.moveTo(x+ax*r0+nx*w,y+ay*r0+ny*w);D.lineTo(x+ax*(r0+len),y+ay*(r0+len));D.lineTo(x+ax*r0-nx*w,y+ay*r0-ny*w);D.fill()}
  else streak(L,x,y,a,r0,len,w,.85*fade)}
 for(let k=0;k<4;k++){const tt=t-.15-k*.45;if(tt<=0||tt>3)continue;const r=(60+far*.9*(1-Math.pow(1-Math.min(1,tt/3),2)))*S,a=Math.max(0,1-tt/3);ring(L,x,y,r,(26-k*4)*S,a)}
 {const a=t<.3?t/.3:Math.max(0,1-(t-2.4)/1.2);if(a>0)glow(L,x,y,(160+40*Math.sin(t*5))*S,a,[[0,1],[.35,.7],[1,0]])}
 if(t<.9){const a=Math.max(0,1-t/.9);const g=D.createRadialGradient(x,y,far*.2,x,y,far);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${.6*a})`);D.fillStyle=g;D.fillRect(0,0,W,H)}}
// turn the light into chunky pixels in the continent palette
function pixelize(L,D,out,pal,dk,w,h){const l=L.getImageData(0,0,w,h).data,d=D.getImageData(0,0,w,h).data,img=out.createImageData(w,h),o=img.data,n=pal.length;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,th=B8[(y&7)*8+(x&7)]/64;let v=l[i+3]/255*(l[i]/255),k=d[i+3]/255;
  if(v>.06+th*.5){let s=Math.min(n-1,Math.floor(v*(n+.4)+th*.9));const c=pal[Math.max(0,s)];o[i]=c[0];o[i+1]=c[1];o[i+2]=c[2];o[i+3]=255}
  else if(k>th){o[i]=dk[0];o[i+1]=dk[1];o[i+2]=dk[2];o[i+3]=255}}
 out.putImageData(img,0,0)}
function make(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function play(host,x,y,kind,opts){opts=opts||{};const W=host.clientWidth,H=host.clientHeight;if(!W||!H)return null;const P=4,w=Math.ceil(W/P),h=Math.ceil(H/P);
 const cv=make(w,h);cv.style.cssText=`position:absolute;left:0;top:0;width:${w*P}px;height:${h*P}px;image-rendering:pixelated;pointer-events:none;z-index:${opts.z||9060}`;host.appendChild(cv);
 const Lc=make(w,h),Dc=make(w,h),L=Lc.getContext('2d',{willReadFrequently:true}),D=Dc.getContext('2d',{willReadFrequently:true}),O=cv.getContext('2d');L.globalCompositeOperation='lighter';
 const Pw=opts.power==null?1:opts.power,pal=PALS[kind]||PALS.fire,dk=DARK[kind]||DARK.fire,t0=performance.now(),Dur=opts.dur||(opts.final?4:(1.25+1.05*Pw)),seed=(Math.random()*1e9)|0,S=(opts.scale||1)/P;
 const end=t0+Dur*1000;ends.push(end);let done=false,last=0,tm=0;
 const stop=()=>{if(done)return;done=true;clearTimeout(tm);clearTimeout(kill);cv.remove();const k=ends.indexOf(end);if(k>=0)ends.splice(k,1)};
 const kill=setTimeout(stop,Dur*1000+1500);
 let rq=0;const next=()=>{cancelAnimationFrame(rq);clearTimeout(tm);rq=requestAnimationFrame(step);tm=setTimeout(step,80)};
 const step=()=>{if(done)return;const now=performance.now();if(now-last<15){next();return}last=now;const t=(now-t0)/1000;if(t>Dur||!cv.isConnected){stop();return}
  try{L.clearRect(0,0,w,h);D.clearRect(0,0,w,h);(opts.draw||(opts.final?fin:hit))(L,D,x/P,y/P,t,seed,S,w,h,Pw);pixelize(L,D,O,pal,dk,w,h)}catch(e){stop();return}
  next()};
 next();return cv}
function shockwave(L,D,x,y,t,seed,S,W,H){const u=Math.min(1,t/1.1),e=1-Math.pow(1-u,2.4),a=Math.max(0,1-Math.pow(u,2.2)),r=e*S;ring(L,x,y,r,Math.max(2,9*(1-u)),a);if(u>.12)ring(L,x,y,r*.72,Math.max(1.5,5*(1-u)),a*.7);const R=rnd(seed);for(let i=0;i<22;i++){const an=i/22*TAU+R()*.15,l=(.12+R()*.2)*S;streak(L,x,y,an,r*1.02,l*(1-u),1.6,a*.8)}}
function shock(host,x,y,col,R){return play(host,x,y,{gold:'gold',red:'blood',blue:'water'}[col]||'gold',{draw:shockwave,dur:1.1,scale:R,z:9160})}
// draw a single frame, for previews
function frame(out,W,H,x,y,kind,t,opts){opts=opts||{};const P=opts.px||4,w=Math.ceil(W/P),h=Math.ceil(H/P);out.width=w;out.height=h;const Lc=make(w,h),Dc=make(w,h),L=Lc.getContext('2d',{willReadFrequently:true}),D=Dc.getContext('2d',{willReadFrequently:true});L.globalCompositeOperation='lighter';(opts.final?fin:hit)(L,D,x/P,y/P,t,opts.seed||7,(opts.scale||1)/P,w,h,opts.power==null?1:opts.power);pixelize(L,D,out.getContext('2d'),PALS[kind],DARK[kind],w,h)}
return{play,shock,frame,busy:()=>{const n=performance.now();for(let k=ends.length-1;k>=0;k--)if(ends[k]+400<n)ends.splice(k,1);return ends.length>0}}})();
