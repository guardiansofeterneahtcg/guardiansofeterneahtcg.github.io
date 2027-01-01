// One low-res canvas for every hit effect. 1 canvas pixel = 4 screen pixels, so nothing can land between pixels or change size.
window.PX=(function(){
const P=4,TAU=Math.PI*2;let cv=null,c=null,W=0,H=0,items=[],raf=0,tm=0,last=0;
const q=v=>Math.floor(v/P),now=()=>performance.now(),R=Math.random;
function mk(){const g=document.querySelector('#gm .gwin');if(!g)return null;const L=document.createElement('div');L.id='gfx';g.appendChild(L);return L}
function host(){const w=typeof document!='undefined'&&(document.getElementById('gfx')||mk());if(!w||!w.clientWidth)return false;
 if(!cv||!cv.isConnected||cv.parentNode!==w){if(cv)cv.remove();cv=document.createElement('canvas');cv.id='pxfx';w.appendChild(cv);W=0}
 const a=Math.ceil(w.clientWidth/P),b=Math.ceil(w.clientHeight/P);
 if(a!==W||b!==H){W=a;H=b;cv.width=W;cv.height=H;cv.style.cssText=`position:absolute;left:0;top:0;width:${W*P}px;height:${H*P}px;image-rendering:pixelated;pointer-events:none;z-index:57`;c=cv.getContext('2d')}
 return true}
function add(dur,delay,draw){if(!host())return;items.push({t0:now()+(delay||0),dur,draw});kick()}
function kick(){if(!raf){raf=requestAnimationFrame(step);clearTimeout(tm);tm=setTimeout(step,90)}}
function step(){cancelAnimationFrame(raf);clearTimeout(tm);raf=0;const t=now();
 if(t-last<30&&items.length){kick();return}last=t;                       // about 30 frames a second, on purpose
 if(!cv||!cv.isConnected){items=[];return}
 c.clearRect(0,0,W,H);items=items.filter(i=>t<i.t0+i.dur);
 for(const i of items)if(t>=i.t0){try{i.draw((t-i.t0)/i.dur)}catch(e){i.dur=0}}
 if(items.length)kick()}
const dot=(x,y,s,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),s,s)};
function line(x0,y0,x1,y1,s,col){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);c.fillStyle=col;const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy,n=0;
 while(n++<900){c.fillRect(x0,y0,s,s);if(x0==x1&&y0==y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
// flying bits: solid colour, they shrink away and never fade through half colours
function bit(x,y,dx,dy,g,o){o=o||{};const s=o.s||1,cols=o.cols;x=x/P;y=y/P;dx/=P;dy/=P;g=(g||0)/P;add(o.dur||420,o.delay,u=>{const e=1-Math.pow(1-u,1.7),px=x+dx*e,py=y+dy*e+g*u*u;if(u>.75&&((u*40)|0)%2)return;dot(px-s/2,py-s/2,u>.6?Math.max(1,s-1):s,cols[Math.min(cols.length-1,(u*cols.length)|0)])})}
function burst(x,y,cols,n,sp,g){for(let k=0;k<n;k++){const a=k/n*TAU+R()*.4,d=sp*(.5+R()*.7);bit(x,y,Math.cos(a)*d,Math.sin(a)*d,g==null?14:g,{s:k%3?1:2,cols:rotc(cols,k),dur:340+R()*200})}}
const rotc=(a,k)=>{const n=k%2;return a.slice(n)};
// eight-sided shockwave
function ring(x,y,r0,r1,col,dur,delay,th){x=q(x);y=q(y);r0/=P;r1/=P;th=th||2;add(dur||300,delay,u=>{const e=1-Math.pow(1-u,2.2),r=Math.round(r0+(r1-r0)*e),t=u<.45?th:u<.8?Math.max(1,th-1):1;for(let k=0;k<t;k++){const a=r-k;if(a<1)break;const b=Math.round(a*.414);if(u>.8){for(let m=-b;m<=b;m+=2){dot(x+m,y-a,1,col);dot(x+m,y+a,1,col);dot(x-a,y+m,1,col);dot(x+a,y+m,1,col)}for(let m=0;m<=a-b;m+=2){dot(x+b+m,y-a+m,1,col);dot(x-b-m,y-a+m,1,col);dot(x+b+m,y+a-m,1,col);dot(x-b-m,y+a-m,1,col)}}
  else{line(x-b,y-a,x+b,y-a,1,col);line(x-b,y+a,x+b,y+a,1,col);line(x-a,y-b,x-a,y+b,1,col);line(x+a,y-b,x+a,y+b,1,col);line(x+b,y-a,x+a,y-b,1,col);line(x-b,y-a,x-a,y-b,1,col);line(x+b,y+a,x+a,y+b,1,col);line(x-b,y+a,x-a,y+b,1,col)}}})}
// light spikes shooting out from a point
function spikes(x,y,n,r0,len,cols,dur,delay){x=q(x);y=q(y);const L=Array.from({length:n},(_,k)=>({a:k/n*TAU+(R()-.5)*.25,l:len*(.55+R()*.6)/P,s:k%3==0?2:1,c:cols[k%cols.length]}));add(dur||300,delay,u=>{for(const s of L){const o=r0/P+s.l*Math.pow(u,.6),i=r0/P+s.l*u*u;if(o-i<1)continue;const cx=Math.cos(s.a),cy=Math.sin(s.a);line(x+cx*i,y+cy*i,x+cx*o,y+cy*o,u>.5?1:s.s,s.c)}})}
// square card frame popping outward
function frame(x,y,w,h,m,cols,dur,delay){x=q(x);y=q(y);w/=P;h/=P;add(dur||420,delay,u=>{const k=1+(m-1)*(1-Math.pow(1-u,2)),a=Math.round(w*k/2),b=Math.round(h*k/2),t=u<.4?2:1;const f=(z,col)=>{c.fillStyle=col;c.fillRect(x-a-z,y-b-z,2*(a+z),t);c.fillRect(x-a-z,y+b+z-t,2*(a+z),t);c.fillRect(x-a-z,y-b-z,t,2*(b+z));c.fillRect(x+a+z-t,y-b-z,t,2*(b+z))};if(u>.72&&((u*50)|0)%2)return;f(1,'#000');f(0,cols[u<.35?0:u<.7?1:2]||cols[0])})}
function pillar(x,y0,y1,w,cols,dur){x=q(x);y0=q(y0);y1=q(y1);w/=P;add(dur||360,0,u=>{const a=Math.max(1,Math.round(w/2*(1-u)));c.fillStyle=cols[1];c.fillRect(x-a,y0,a*2,y1-y0);const b=Math.round(a*.55);if(b){c.fillStyle=cols[0];c.fillRect(x-b,y0,b*2,y1-y0)}})}
// hand-placed sprites: . empty, digits index the palette
const SP={ball:['...00...','..0110..','.012210.','01222210','01222210','.012210.','..0110..','...00...'],small:['.00.','0110','0110','.00.'],
 flame:['..0..','..00.','.010.','01100','01210','01221','.021.'],drop:['.0.','.0.','010','011','.1.'],star:['...0...','...0...','..010..','0012100','..010..','...0...','...0...']};
function spr(name,x,y,pal){const s=SP[name];x=Math.round(x-s[0].length/2);y=Math.round(y-s.length/2);s.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]!='.'){c.fillStyle=pal[+r[i]]||pal[0];c.fillRect(x+i,y+j,1,1)}})}
function shot(a,b,cols,big,ms,kind){const ax=a.x/P,ay=a.y/P,bx=b.x/P,by=b.y/P,pal=[cols[2],cols[1],cols[0]],L=Math.hypot(bx-ax,by-ay)||1,nx=(bx-ax)/L,ny=(by-ay)/L;let lk=-1;
 add(ms,0,u=>{const x=ax+(bx-ax)*u,y=ay+(by-ay)*u,k=(u*12)|0;if(kind=='ice'){const l=big?9:6;line(x-nx*l,y-ny*l,x,y,1,cols[2]);line(x-nx*l*.6,y-ny*l*.6,x+nx*2,y+ny*2,2,cols[1]);dot(x+nx*2,y+ny*2,2,cols[0])}else spr(big?'ball':'small',x,y,pal);
  if(k!=lk){lk=k;for(let z=0;z<2;z++)bit((x-nx*3)*P,(y-ny*3)*P,(R()-.5)*30-nx*20,(R()-.5)*30-ny*20,kind=='fire'?-26:20,{s:1,cols,dur:300})}})}
function bolt(a,b,cols){const n=8,p=[];for(let k=0;k<=n;k++){const j=k&&k<n?7:0;p.push([a.x/P+(b.x-a.x)/P*k/n+(R()-.5)*j,a.y/P+(b.y-a.y)/P*k/n+(R()-.5)*j])}add(300,0,u=>{if(u>.55&&((u*30)|0)%2)return;if(u<.7)for(let k=0;k<n;k++)line(p[k][0]-1,p[k][1]-1,p[k+1][0]-1,p[k+1][1]-1,3,cols[2]);for(let k=0;k<n;k++)line(...p[k],...p[k+1],1,cols[0])})}
// orbit in and vanish, for rings being equipped
function orbit(x,y,cols){x/=P;y/=P;for(let k=0;k<8;k++)add(600,0,u=>{const a=k/8*TAU+u*TAU*.75,r=12*(1-u)+1;dot(x+Math.cos(a)*r-1,y+Math.sin(a)*r-1,2,cols[k%4])})}
function sprite(name,x,y,dx,dy,g,pal,dur,delay){x/=P;y/=P;add(dur||560,delay,u=>{if(u>.8&&((u*40)|0)%2)return;spr(name,x+dx/P*u,y+dy/P*u+(g||0)/P*u*u,pal)})}
// a triangle turned into a staircase on the 4px grid, for card shards
function stair(t){const ys=t.map(p=>p[1]),y0=Math.floor(Math.min(...ys)/P)*P,y1=Math.ceil(Math.max(...ys)/P)*P,l=[],r=[];
 for(let y=y0;y<y1;y+=P){const m=Math.min(Math.max(y+P/2,Math.min(...ys)+.01),Math.max(...ys)-.01),xs=[];for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3];if((a[1]<=m)!=(b[1]<=m))xs.push(a[0]+(b[0]-a[0])*(m-a[1])/(b[1]-a[1]))}if(xs.length<2)continue;const a=Math.round(Math.min(...xs)/P)*P,b=Math.max(a+P,Math.round(Math.max(...xs)/P)*P);l.push([a,y],[a,y+P]);r.push([b,y],[b,y+P])}
 return l.length?'polygon('+l.concat(r.reverse()).map(p=>p[0]+'px '+p[1]+'px').join(',')+')':'none'}
// crack lines on their own little canvas so they shake with the card
function cracks(W0,H0){const k=document.createElement('canvas');k.width=Math.ceil(W0/P);k.height=Math.ceil(H0/P);k.style.cssText=`position:absolute;left:0;top:0;width:${k.width*P}px;height:${k.height*P}px;image-rendering:pixelated;pointer-events:none`;const g=k.getContext('2d');
 return{el:k,tri(t,col){const m=c;c=g;for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3];line(Math.min(k.width-1,a[0]/P),Math.min(k.height-1,a[1]/P),Math.min(k.width-1,b[0]/P),Math.min(k.height-1,b[1]/P),1,col)}c=m}}}
return{bit,burst,ring,spikes,frame,pillar,shot,bolt,orbit,sprite,stair,cracks,busy:()=>items.length>0}})();
