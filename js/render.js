/* render.js — 美術繪圖（地球輪軸／天空輪軸）與畫面效能自動降級
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 美術：Pixelshire 風向量卡通＋「地球輪軸」與「天空輪軸」 ===== */
const cv=$('cv'),cx=cv.getContext('2d'),cvC=$('coverCv'),cxC=cvC.getContext('2d');
const PI=Math.PI,TAU=PI*2,OMEGA=.1, // 地球與街景的轉速（弧度／秒）：約 63 秒轉一圈，慢一點看了比較不會暈
 STEP=.85;   // 農夫、老鼠跑一步循環幾秒：要跟地球轉速搭配，地球轉慢了腳步也要慢，不然會像在原地打滑
let songDur=176.85,skyT=0,MX=0,MY=0,TINT=[255,255,255,0],bursts=[];
/* ===== 畫面效能：最多 60 fps；偵測到裝置跟不上時自動降級（解析度 → 裝飾 → 30 fps），並記住等級 ===== */
const MOBILE=matchMedia('(pointer:coarse)').matches; // 手機、平板：預設就用較省電的設定，減少發熱
const QL=MOBILE?[{dpr:1.5,fps:30,idle:20,deco:2,name:'手機標準'},{dpr:1.25,fps:30,idle:20,deco:2,name:'手機中'},{dpr:1,fps:30,idle:15,deco:1,name:'手機低'},{dpr:1,fps:20,idle:10,deco:0,name:'手機省電'}]
 :[{dpr:2,fps:60,idle:30,deco:2,name:'高'},{dpr:1.5,fps:60,idle:30,deco:2,name:'中高'},{dpr:1,fps:60,idle:30,deco:1,name:'中'},{dpr:1,fps:30,idle:20,deco:0,name:'省電'}];
let qLv=0;try{const v=+localStorage.getItem('moleQ');if(v>0&&v<QL.length)qLv=v-1}catch(e){} // 上次降過級：先回升一級再觀察
const Q=()=>QL[qLv];
const perf={work:0,gap:0,bad:0,hold:0,last:0};
function frameDue(st,fps){const n=performance.now(),iv=1000/fps;if(st.t&&n-st.t<iv-2)return false;st.t=n;return true} // 120 Hz 螢幕上每兩次畫一次
function perfSample(work,fps){ // 量每一幀實際花的時間與間隔，連續 2 秒太慢就降一級
 const n=performance.now(),iv=1000/fps,gap=perf.last?n-perf.last:iv;perf.last=n;
 if(gap>250||document.hidden||n<perf.hold){perf.bad=0;return} // 剛切回來、剛載入或剛降級：先不算
 perf.work=perf.work*.9+work*.1;perf.gap=perf.gap*.9+gap*.1;
 if(perf.work>iv*.7||perf.gap>iv*1.4)perf.bad+=gap;else perf.bad=Math.max(0,perf.bad-gap*.5);
 if(perf.bad>2000&&qLv<QL.length-1){qLv++;perf.bad=0;perf.work=perf.gap=0;perf.hold=n+3000;try{localStorage.setItem('moleQ',qLv)}catch(e){}console.info('畫質自動調整為：'+Q().name)}
}
document.addEventListener('visibilitychange',()=>{perf.hold=performance.now()+2000});perf.hold=performance.now()+3000;
const mainSt={},confSt={},camSt={};
function fit(cn){const r={width:cn.clientWidth,height:cn.clientHeight},d=Math.min(Q().dpr,devicePixelRatio||1)*UI_S, // 用排版尺寸畫（和手機一樣的座標），解析度再乘上放大倍數，放大後才不會糊
 w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(cn.width!==w||cn.height!==h){cn.width=w;cn.height=h}cn._d=d;cn._w=r.width||390;cn._h=r.height||470}
function resize(){fit(cv);fit(cvC)}
addEventListener('resize',resize);
/* --- 時間軸關鍵影格（秒）：白天→傍晚0:50→夜晚1:23→天漸亮1:57→日出2:28→晨光(最後10秒) --- */
const SKYK=[[0,74,168,240,140,212,250,200,235,255],[40,80,165,235,150,210,245,230,240,250],[50,70,80,170,232,106,143,255,179,90],[62,35,35,100,120,60,130,220,110,100],[83,10,15,46,18,28,70,28,42,92],[105,10,15,46,18,28,70,28,42,92],[117,16,24,68,40,50,110,70,80,140],[135,43,58,122,140,90,150,230,130,130],[148,75,95,168,210,140,150,255,176,112],[160,127,176,232,240,200,170,255,217,160],[170,142,197,245,255,225,180,255,240,192],[177,142,197,245,255,225,180,255,240,192]];
const TINTK=[[0,255,255,255,0],[40,255,240,215,.08],[50,255,150,90,.28],[62,90,60,140,.45],[83,20,30,90,.62],[105,20,30,90,.62],[117,40,50,110,.55],[135,120,90,150,.38],[148,255,170,120,.28],[160,255,215,160,.14],[170,255,225,170,.1],[177,255,225,170,.1]];
const NIGHTK=[[0,0],[50,0],[62,.4],[75,1],[105,1],[125,.8],[148,.1],[160,0],[177,0]];
const SUNK=[[0,-10],[50,92],[83,165],[117,240],[148,270],[167,292],[177,302]];
const RAYK=[[0,.15],[40,.2],[50,.6],[58,0],[130,0],[148,.5],[160,.9],[170,1],[177,1]];
function K(k,t){const n=k.length;if(t<=k[0][0])return k[0].slice(1);for(let i=1;i<n;i++)if(t<=k[i][0]){const f=(t-k[i-1][0])/(k[i][0]-k[i-1][0]);return k[i].slice(1).map((v,m)=>k[i-1][m+1]+(v-k[i-1][m+1])*f)}return k[n-1].slice(1)}
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function tn(h,a){const c=hx(h),k=TINT[3],r=c[0]+(TINT[0]-c[0])*k|0,g=c[1]+(TINT[1]-c[1])*k|0,b=c[2]+(TINT[2]-c[2])*k|0;return a==null?`rgb(${r},${g},${b})`:`rgba(${r},${g},${b},${a})`}
const circ=(c,x,y,r,f,s,lw)=>{c.beginPath();c.arc(x,y,r,0,TAU);if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=lw||2;c.strokeStyle=s;c.stroke()}};
const ell=(c,x,y,rx,ry,f,s,lw)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=lw||2;c.strokeStyle=s;c.stroke()}};
const limb=(c,x0,y0,x1,y1,w,col)=>{c.lineCap='round';c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()};
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
function starPath(c,x,y,R,r){c.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,d=i%2?r:R;c[i?'lineTo':'moveTo'](x+Math.cos(a)*d,y+Math.sin(a)*d)}c.closePath()}
let sd=5;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
const STARS=Array.from({length:170},()=>({a:rn()*TAU,r:Math.sqrt(rn())*400,s:.6+rn()*1.5,p:rn()*TAU}));
const CLOUDS=Array.from({length:9},(_,i)=>({a:i/9*TAU+rn()*.3,r:.55+rn()*.9,s:.7+rn()*.6}));
const TUFTS=Array.from({length:44},()=>({a:rn()*TAU,r:.8+rn()*.12,v:rn()}));
const PROPS=Array.from({length:32},(_,i)=>({a:i/32*TAU+(rn()-.5)*.1,t:['tree','bush','flower','tree','rock','house','flower','bush','fence'][i%9],s:.85+rn()*.4,v:rn()}));
function geo(W,H,cover){const Rp=cover?W*.9:W*.62,yt=cover?H*.66:H*.46,py=yt+Rp;return{W,H,Rp,yt,px:W/2,py,csx:W/2,csy:cover?yt+H*.03:py-.7*Rp,Rs:cover?W*.5:Math.min(.75*Rp,W*.47)}}
/* --- 天空輪軸：星星、太陽、月亮、雲都固定在一個會旋轉的大圓盤上 --- */
const skyCache=new WeakMap();
function drawSkyCached(c,g,tm,ck,sunTh,d){const cv_=c.canvas,n=performance.now();let sc=skyCache.get(cv_);
 if(!sc){sc={cv:document.createElement('canvas'),t:-1e9};skyCache.set(cv_,sc)}
 if(sc.cv.width!==cv_.width||sc.cv.height!==cv_.height){sc.cv.width=cv_.width;sc.cv.height=cv_.height;sc.t=-1e9}
 if(n-sc.t>(Q().deco>1?100:200)){const x=sc.cv.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,g.W,g.H);drawSky(x,g,tm,ck,sunTh);sc.t=n}
 c.drawImage(sc.cv,0,0,g.W,g.H)}
function drawSky(c,g,tm,ck,sunTh){
 const s=K(SKYK,tm),gr=c.createLinearGradient(0,0,0,g.yt+30),rg=i=>`rgb(${s[i]|0},${s[i+1]|0},${s[i+2]|0})`;
 gr.addColorStop(0,rg(0));gr.addColorStop(.55,rg(3));gr.addColorStop(1,rg(6));c.fillStyle=gr;c.fillRect(0,0,g.W,g.H);
 const th=sunTh!=null?sunTh:K(SUNK,tm)[0],f=th*PI/180,ns=K(NIGHTK,tm)[0],ry=K(RAYK,tm)[0],sp=a=>[g.csx+g.Rs*Math.sin(a),g.csy-g.Rs*Math.cos(a)];
 for(const t of STARS){const a=t.a+f,x=g.csx+t.r*Math.sin(a),y=g.csy-t.r*Math.cos(a);if(y>g.yt||x<-4||x>g.W+4||y<-4)continue;const al=ns*(.5+.5*Math.sin(ck*2+t.p));if(al<.04)continue;c.fillStyle=`rgba(255,255,225,${al})`;circ(c,x,y,t.s,c.fillStyle);if(t.s>1.6){c.fillRect(x-4,y-.5,8,1);c.fillRect(x-.5,y-4,1,8)}}
 const [sx,sy]=sp(f),h=Math.cos(f),warm=Math.max(0,Math.min(1,1-h*1.6));
 if(ry>.02&&h>-.3){c.save();c.translate(sx,sy);c.rotate(ck*.04);for(let i=0;i<9;i++){c.rotate(TAU/9);c.fillStyle=`rgba(255,236,185,${.11*ry})`;c.beginPath();c.moveTo(0,0);c.lineTo(-34,-g.W*1.3);c.lineTo(34,-g.W*1.3);c.fill()}c.restore()}
 const sr=Math.round(255),sg=Math.round(244-104*warm),sb=Math.round(190-130*warm);
 let gl=c.createRadialGradient(sx,sy,10,sx,sy,95);gl.addColorStop(0,`rgba(${sr},${sg},${sb},.55)`);gl.addColorStop(1,`rgba(${sr},${sg},${sb},0)`);c.fillStyle=gl;c.fillRect(sx-100,sy-100,200,200);
 gl=c.createRadialGradient(sx-6,sy-6,2,sx,sy,26);gl.addColorStop(0,'#fffbe0');gl.addColorStop(1,`rgb(${sr},${sg},${sb})`);circ(c,sx,sy,26,gl);
 const [mx,my]=sp(f+PI);gl=c.createRadialGradient(mx,my,8,mx,my,60);gl.addColorStop(0,`rgba(200,220,255,${.35*ns})`);gl.addColorStop(1,'rgba(200,220,255,0)');c.fillStyle=gl;c.fillRect(mx-60,my-60,120,120);
 circ(c,mx,my,20,'#f3ecd2','#d8cfa8',2);circ(c,mx-6,my-4,4,'#ddd3ae');circ(c,mx+6,my+5,3,'#ddd3ae');circ(c,mx+4,my-8,2.5,'#ddd3ae');
 for(const cl of CLOUDS){const a=cl.a+f,r=cl.r*g.Rs*1.25,x=g.csx+r*Math.sin(a),y=g.csy-r*Math.cos(a);if(y>g.yt-5||x<-60||x>g.W+60||y<-30)continue;const k=cl.s*(g.W/390);
  c.save();c.translate(x,y);c.scale(k,k);const w=tn('#ffffff',.96),sh=tn('#cfe3f5',.96);ell(c,0,6,34,10,sh);circ(c,-16,-2,15,w);circ(c,4,-9,20,w);circ(c,22,-1,14,w);ell(c,0,4,34,9,w);c.restore()}
}
/* --- 地球輪軸：放射狀草紋與地景會隨時間旋轉 --- */
function drawProp(c,p,u){
 c.save();c.scale(u*p.s,u*p.s);const night=TINT[3]>.4;
 if(p.t==='tree'){c.fillStyle=tn('#9a6535');c.fillRect(-4,-30,8,32);c.fillStyle=tn('#7a4a25');c.fillRect(1,-30,3,32);circ(c,0,-44,22,tn('#4aae4f'),tn('#2f7a38'),2);circ(c,6,-36,16,tn('#3d9a45'));circ(c,-7,-50,13,tn('#6ccb63'))}
 else if(p.t==='bush'){circ(c,-9,-8,10,tn('#3d9a45'),tn('#2f7a38'),2);circ(c,9,-8,10,tn('#3d9a45'),tn('#2f7a38'),2);circ(c,0,-13,12,tn('#58b955'),tn('#2f7a38'),2)}
 else if(p.t==='flower'){const col=['#ff8fb3','#ffffff','#ffd23f','#c58cff'][(p.v*4)|0];for(let i=-1;i<=1;i++){limb(c,i*9,0,i*9,-14+Math.abs(i)*3,2,tn('#2f8a3a'));for(let k=0;k<5;k++)circ(c,i*9+Math.cos(k*1.26)*4,-16+Math.abs(i)*3+Math.sin(k*1.26)*4,3,tn(col));circ(c,i*9,-16+Math.abs(i)*3,2.2,tn('#ffb02e'))}}
 else if(p.t==='rock'){ell(c,0,-6,13,8,tn('#b8b3a8'),tn('#7d786d'),2);ell(c,-3,-9,6,3,tn('#d9d5ca'))}
 else if(p.t==='house'){c.fillStyle=tn('#fff0d0');c.fillRect(-24,-34,48,34);c.strokeStyle=tn('#8a6a40');c.lineWidth=2;c.strokeRect(-24,-34,48,34);c.fillStyle=tn('#d9573c');c.beginPath();c.moveTo(-30,-34);c.lineTo(0,-58);c.lineTo(30,-34);c.closePath();c.fill();c.stroke();c.fillStyle=tn('#8a5a2c');c.fillRect(-6,-20,12,20);c.fillStyle=night?'#ffd86b':tn('#8fd0ff');c.fillRect(10,-28,10,10);c.fillRect(-20,-28,10,10)}
 else{c.fillStyle=tn('#e8c98c');for(let i=-1;i<=1;i++)c.fillRect(i*16-3,-20,6,20);c.fillRect(-22,-15,44,4);c.fillRect(-22,-8,44,4)}
 c.restore()}
function drawPlanet(c,g,psi){
 const {px,py,Rp}=g,u=Rp/242;
 let gr=c.createRadialGradient(px,py,Rp*.97,px,py,Rp*1.05);gr.addColorStop(0,tn('#c8f08a',.8));gr.addColorStop(1,tn('#c8f08a',0));c.fillStyle=gr;circ(c,px,py,Rp*1.05,gr);
 gr=c.createLinearGradient(0,g.yt,0,g.yt+Rp);gr.addColorStop(0,tn('#8fe06a'));gr.addColorStop(1,tn('#3f9f45'));circ(c,px,py,Rp,gr);
 for(const f of[.8,.64,.48]){c.lineWidth=Rp*.1;c.strokeStyle=tn('#ffffff',.05);c.beginPath();c.arc(px,py,Rp*f,0,TAU);c.stroke()}
 c.lineWidth=Rp*.075;c.strokeStyle=tn('#e8c98c');c.beginPath();c.arc(px,py,Rp*.955,0,TAU);c.stroke();
 c.save();c.setLineDash([10*u,16*u]);c.lineDashOffset=-psi*Rp*.955;c.lineWidth=3*u;c.strokeStyle=tn('#f8e6bd');c.beginPath();c.arc(px,py,Rp*.955,0,TAU);c.stroke();c.restore();
 c.lineWidth=2;c.strokeStyle=tn('#2f7a38',.5);c.beginPath();c.arc(px,py,Rp,0,TAU);c.stroke();
 for(const t of TUFTS){const a=((t.a+psi+PI)%TAU+TAU)%TAU-PI;if(Math.abs(a)>1.45)continue;c.save();c.translate(px+Rp*t.r*Math.sin(a),py-Rp*t.r*Math.cos(a));c.rotate(a);c.scale(u,u);c.strokeStyle=tn('#3f9a45');c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.moveTo(-4,0);c.lineTo(-6,-8);c.moveTo(0,0);c.lineTo(0,-11);c.moveTo(4,0);c.lineTo(6,-8);c.stroke();if(t.v>.6){circ(c,0,-13,3,tn(t.v>.8?'#ffffff':'#ffd23f'));circ(c,0,-13,1.2,tn('#ff9a2e'))}c.restore()}
 for(const p of PROPS){const a=((p.a+psi+PI)%TAU+TAU)%TAU-PI;if(Math.abs(a)>1.45)continue;c.save();c.translate(px+Rp*Math.sin(a),py-Rp*Math.cos(a));c.rotate(a);drawProp(c,p,u);c.restore()}
}
/* --- 角色 --- */
function drawFarmer(c,u,rc,P){
 c.save();c.scale(u,u);c.rotate(-.1*(P.run?1:0)-1.35*(P.fall||0));
 const run=P.run?1:.2,bob=-Math.abs(Math.sin(rc))*3*run,hy=-34+bob,skin=tn('#f6d3a4'),pants=tn('#2f3a5a');
 const leg=ph=>{const s=Math.sin(rc+ph)*run,l=Math.max(0,Math.cos(rc+ph))*run,fx=-s*20,fy=-l*10,kx=-s*10-4,ky=hy+17;limb(c,0,hy,kx,ky,11,pants);limb(c,kx,ky,fx,fy-6,10,pants);limb(c,fx,fy-5,fx-7,fy-2,11,tn('#26262c'))};
 leg(PI);
 const sa=Math.sin(rc)*run;limb(c,2,-62+bob,2-sa*14,-42+bob,8,tn('#3566cc'));circ(c,2-sa*14,-40+bob,4.5,skin);
 c.fillStyle=tn('#3f70dc');c.beginPath();c.moveTo(-13,-66+bob);c.quadraticCurveTo(0,-72+bob,13,-66+bob);c.lineTo(18,-30+bob);c.quadraticCurveTo(0,-26+bob,-18,-30+bob);c.closePath();c.fill();
 c.fillStyle=tn('#5a8ff0');c.beginPath();c.moveTo(-13,-66+bob);c.lineTo(-6,-66+bob);c.lineTo(-9,-30+bob);c.lineTo(-18,-30+bob);c.closePath();c.fill();
 c.fillStyle=tn('#6b4226');c.fillRect(-16,-48+bob,32,5);c.fillStyle=tn('#ffd23f');c.fillRect(-3,-49+bob,7,7);
 circ(c,5,-80+bob,12,tn('#7b4a2a'));circ(c,-3,-78+bob,15,skin,tn('#d9a878'),1.5);circ(c,3,-76+bob,4,tn('#e9b88a'));
 ell(c,-10,-79+bob,2.3,3,'#2a1a1f');circ(c,-10.8,-80+bob,.9,'#fff');circ(c,-12,-71+bob,3.4,'rgba(255,120,140,.45)');
 c.strokeStyle='#a0522d';c.lineWidth=1.8;c.beginPath();if(P.fall>.5)c.arc(-9,-70+bob,3,PI,TAU);else c.arc(-9,-72+bob,3,.2,PI-.5);c.stroke();
 ell(c,-3,-89+bob,27,6.5,tn('#e0b13a'));ell(c,-3,-91+bob,26,6,tn('#f7d557'));ell(c,-3,-96+bob,15,11,tn('#f7d557'),tn('#d9a52c'),1.5);c.fillStyle=tn('#d94b3a');c.fillRect(-17,-95+bob,28,5);ell(c,-8,-100+bob,6,3,tn('#fff0a8'));
 leg(0);
 const hxp=-12,hyp=-50+bob;limb(c,-6,-62+bob,hxp,hyp,8,tn('#3566cc'));
 const L=P.len||80,dx=Math.sin(P.a),dy=-Math.cos(P.a),rr_=P.hold?34:16,ex=hxp+dx*L,ey=hyp+dy*L;
 limb(c,hxp-dx*14,hyp-dy*14,ex-dx*(rr_-2),ey-dy*(rr_-2),5,tn('#8a5a2c'));
 c.save();c.beginPath();c.arc(ex,ey,rr_,0,TAU);c.fillStyle=P.hold?'rgba(255,255,255,.28)':'rgba(255,255,255,.35)';c.fill();c.clip();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.2;for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(ex+k*rr_/3.2,ey-rr_);c.lineTo(ex+k*rr_/3.2,ey+rr_);c.moveTo(ex-rr_,ey+k*rr_/3.2);c.lineTo(ex+rr_,ey+k*rr_/3.2);c.stroke()}c.restore();
 circ(c,ex,ey,rr_,null,tn('#e8473d'),4);circ(c,hxp,hyp,5,skin);
 c.restore()}
function drawMole(c,u,rc,st,hold){
 if(isRice())return drawDuck(c,u,rc,st); // 稻田場景改畫鴨子（scene-rice.js）
 c.save();c.scale(u,u);const B=tn('#a8744a'),run=st==='run'?1.3:1,r2=rc*1.3*run,bob=-Math.abs(Math.sin(r2))*3;
 const leg=(x,ph)=>{const s=Math.sin(r2+ph),l=Math.max(0,Math.cos(r2+ph));limb(c,x,-12+bob,x-s*13,-3-l*7,7,tn('#8a5c36'));circ(c,x-s*13-2,-3-l*7,4,tn('#8a5c36'))};
 leg(16,PI);leg(-16,0);
 c.strokeStyle=tn('#f1a7b5');c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(24,-24+bob);c.bezierCurveTo(44,-22+bob,48+Math.sin(r2)*5,-46,66,-40+Math.sin(r2+1)*5);c.stroke();
 ell(c,0,-22+bob,27,14,B,tn('#7d5230'),2);ell(c,-2,-16+bob,19,8,tn('#e2c096'));ell(c,3,-31+bob,15,4,'rgba(255,255,255,.2)');
 leg(14,0);leg(-18,PI);
 circ(c,-22,-39+bob,8,B,tn('#7d5230'),2);circ(c,-22,-39+bob,4.5,tn('#f6a3b3'));
 ell(c,-30,-26+bob,15,13,B,tn('#7d5230'),2);ell(c,-43,-24+bob,9,6.5,tn('#cf9d70'));circ(c,-51,-25+bob,3.2,tn('#ff7f9a'));
 circ(c,-27,-19+bob,3.6,'rgba(255,120,140,.5)');
 if(st==='caught'){circ(c,-35,-30+bob,5,'#fff','#3d2437',1.5);circ(c,-35,-30+bob,2,'#3d2437');ell(c,-44,-17+bob,2.5,3,'#6b1f2f')}
 else if(st==='good'){c.strokeStyle='#3d2437';c.lineWidth=2;c.beginPath();c.moveTo(-39,-28+bob);c.lineTo(-35,-32+bob);c.lineTo(-31,-28+bob);c.stroke()}
 else{circ(c,-35,-30+bob,3.4,'#2a1a1f');circ(c,-36,-31.5+bob,1.2,'#fff')}
 c.strokeStyle='rgba(60,36,55,.6)';c.lineWidth=1;for(const k of[-3,3]){c.beginPath();c.moveTo(-47,-22+bob);c.lineTo(-58,-22+k*2.4+bob);c.stroke()}
 c.restore()}
/* --- 介面繪製 --- */
function pill(c,x,y,w,h,s,col){c.fillStyle='rgba(255,246,222,.94)';rr(c,x,y,w,h,h/2);c.fill();c.lineWidth=3;c.strokeStyle='#7a4a22';c.stroke();c.fillStyle=col||'#5a3a1c';c.font='700 15px Fredoka,"Noto Sans TC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x+w/2,y+h/2+1)}
function bigText(c,s,x,y,sz,f1,f2,a,sc){c.save();c.globalAlpha=a;c.translate(x,y);c.scale(sc,sc);c.font=`800 ${sz}px Fredoka,"Noto Sans TC",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=sz*.2;c.strokeStyle='#5a2a0a';c.strokeText(s,0,3);const g=c.createLinearGradient(0,-sz/2,0,sz/2);g.addColorStop(0,f1);g.addColorStop(1,f2);c.fillStyle=g;c.fillText(s,0,0);c.restore()}
function drawNums(c,g,j,n){
 const R=g.Rp*.82,N=8,pu=Math.exp(-beatPh*4.5),rp=Math.min(1,beatPh*1.6); // pu：每拍一開始最大、之後衰減；rp：向外擴散的波紋
 for(let i=1;i<=N;i++){const th=(-56+(i-1)*112/(N-1))*PI/180,x=g.px+R*Math.sin(th),y=g.py-R*Math.cos(th),on=i===j,k=on?1.2+.5*pu:1+(j?.1*pu:0);
  c.save();c.translate(x,y);
  if(on){ // 節奏脈衝：光暈＋擴散波紋
   const col=i===N?'255,210,63':'255,243,214';
   const dq=Q().deco;circ(c,0,0,30+20*pu,`rgba(${col},${.3+.5*pu})`);
   if(dq>0){c.globalAlpha=(1-rp)*.95;circ(c,0,0,26+46*rp,null,`rgb(${col})`,7*(1-rp)+1)}if(dq>1){c.globalAlpha=(1-rp)*.5;circ(c,0,0,26+70*rp,null,`rgb(${col})`,3*(1-rp)+.5)}c.globalAlpha=1}
  c.scale(k,k);
  if(i===N){starPath(c,0,0,33,16);c.fillStyle=on?'#ffd23f':'#ff4b3e';c.fill();c.lineWidth=3.5;c.strokeStyle='#fff3d6';c.stroke();c.fillStyle=on?'#7a2418':'#fff';c.font='800 26px Fredoka,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(N,0,2)}
  else if(i===4&&flipShown()){circ(c,0,0,22,on?'#bfe8ff':'#2f7fd0',on?'#3a8fd9':'#d8f0ff',3.5);c.fillStyle=on?'#123a66':'#fff';c.font='800 27px Fredoka,"Noto Sans TC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i,0,1);
   c.font='900 14px "Noto Sans TC",sans-serif';c.lineWidth=4;c.strokeStyle='#123a66';c.strokeText('翻掌',0,-34);c.fillStyle='#bfe8ff';c.fillText('翻掌',0,-34)}
  else{circ(c,0,0,22,on?'#fff3d6':'rgba(38,38,46,.88)',on?'#f39c1f':'rgba(255,255,255,.4)',3.5);c.fillStyle=on?'#5a3a1c':'#f3f3f3';c.font='800 27px Fredoka,"Noto Sans TC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i,0,1)}
  c.restore()}}
/* --- 打擊回饋：畫面震動、閃光、彩色粒子、分數跳動 --- */
const fx={shakeT:-9,shakeA:0,flashT:-9,flashC:'',flashA:0,vig:false,parts:[],popT:-9,cbT:-9};
const FXCOL={P:['#ffd23f','#ff9a2e','#ff6f91','#fff3d6','#5ac8fa','#8fe06a'],G:['#8fe06a','#38c76b','#c8ffd6','#fff3d6']};
function hitFx(k,x,y,small){const n=now(),m=small?.5:1;
 if(k==='P'){fx.shakeT=n;fx.shakeA=6;fx.flashT=n;fx.flashC='255,214,80';fx.flashA=.45;fx.vig=false}
 else if(k==='G'){fx.shakeT=n;fx.shakeA=4;fx.flashT=n;fx.flashC='130,235,150';fx.flashA=.3;fx.vig=false}
 else{fx.shakeT=n;fx.shakeA=6;fx.flashT=n;fx.flashC='230,60,50';fx.flashA=.55;fx.vig=true}
 fx.shakeA*=m;fx.flashA*=m;const N=Math.round((k==='P'?40:k==='G'?20:10)*m*[.25,.5,1][Q().deco]);
 for(let i=0;i<N;i++){const a=k==='M'?-PI/2+(Math.random()-.5)*2.2:Math.random()*TAU,sp=k==='M'?30+Math.random()*60:(k==='P'?160:110)+Math.random()*(k==='P'?260:170);
  fx.parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-(k==='M'?0:120),g:k==='M'?-40:520,t:n,life:k==='M'?.7:.9+Math.random()*.4,r:Math.random()*TAU,vr:(Math.random()-.5)*14,
   z:k==='M'?8+Math.random()*6:5+Math.random()*6,s:k==='M'?'dust':Math.random()<.45?'star':'rect',col:k==='M'?'rgba(225,215,195,':FXCOL[k][i%FXCOL[k].length]})}}
function drawParts(c,n){fx.parts=fx.parts.filter(p=>n-p.t<p.life);
 for(const p of fx.parts){const a=n-p.t,al=Math.max(0,1-a/p.life),x=p.x+p.vx*a,y=p.y+p.vy*a+p.g*a*a/2;
  if(p.s==='dust'){circ(c,x,y,p.z*(1+a*2.5),p.col+(.75*al)+')');continue}
  c.save();c.globalAlpha=al;c.translate(x,y);c.rotate(p.r+p.vr*a);c.fillStyle=p.col;
  if(p.s==='star'){starPath(c,0,0,p.z*1.3,p.z*.55);c.fill()}else{c.scale(Math.cos(a*12+p.r),1);c.fillRect(-p.z,-p.z*.45,p.z*2,p.z*.9)}c.restore()}}
const elastic=a=>a<.1?.3+a/.1*1.5:1+.8*Math.exp(-(a-.1)*8)*Math.cos((a-.1)*24);
/* --- 整個世界：天空輪軸 → 地球輪軸 → 角色 → 特效 → HUD --- */
/* 練習關：畫面中間的大字練習次數。放在角色後面、數拍圈圈上方；進階練習「加入翻掌」大提示出現時先藏起來，避免重疊 */
function tutCountPos(W,H){ // 上方提示文字與數拍圈圈之間的空白區正中間，字依空間大小縮放
 const g=geo(W,H,false),top=90,bot=g.yt+g.Rp*.18-28;return{y:(top+bot)/2,sz:Math.max(60,Math.min(150,W*.36,(bot-top)*.75))}}
let tutCnt={n:-1,t:-9}; // 練習次數增加時，數字彈一下
function drawTutCount(c,W,H,o){
 const N=tutLen(),nj=Math.min(N,judged.filter(Boolean).length);if(nj!==tutCnt.n){tutCnt={n:nj,t:nj>0?o.n:-9}} // 進階兩段各自計數
 const {y,sz}=tutCountPos(W,H),pp=1+.25*Math.exp(-(o.n-tutCnt.t)*9);
 c.save();c.translate(W/2,y);c.scale(pp,pp);c.textBaseline='middle';c.lineJoin='round';
 c.font=`800 ${sz}px Fredoka,"Noto Sans TC",sans-serif`;const a=String(nj),aw=c.measureText(a).width;
 c.font=`800 ${sz*.45}px Fredoka,"Noto Sans TC",sans-serif`;const b=' / '+N,bw=c.measureText(b).width,x0=-(aw+bw)/2;
 c.globalAlpha=floats.some(f=>o.n-f.t<.9)?.25:.9;c.textAlign='left'; // 評價文字（PERFECT 等）出現時先變淡，避免疊在一起看不清楚
 c.font=`800 ${sz}px Fredoka,"Noto Sans TC",sans-serif`;c.lineWidth=sz*.12;c.strokeStyle='#fff';c.strokeText(a,x0,0);c.fillStyle='#e07a1f';c.fillText(a,x0,0);
 c.font=`800 ${sz*.45}px Fredoka,"Noto Sans TC",sans-serif`;c.lineWidth=sz*.08;c.strokeText(b,x0+aw,sz*.18);c.fillStyle='#a8774a';c.fillText(b,x0+aw,sz*.18);
 c.restore()}
const COVER_CHARS=false; // 封面要不要畫老鼠和農夫：選項按鈕會擋住他們，先拿掉讓畫面乾淨；改成 true 就會回來
function renderWorld(c,W,H,d,o){
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
 const live=o.hud&&playing&&o.j>0,pu=live?Math.exp(-beatPh*5):0,strong=o.j===4||o.j===8,shk=Math.max(0,1-(o.n-fx.shakeT)/.35);
 const zoom=1+(shk>0?.04:0),sx=shk>0?(Math.random()-.5)*2*fx.shakeA*shk:0,sy=shk>0?(Math.random()-.5)*2*fx.shakeA*shk:0;
 if(zoom!==1||sx||sy){c.translate(W/2+sx,H*.62+sy);c.scale(zoom,zoom);c.translate(-W/2,-H*.62)} // 每拍輕微「咚」一下，打擊時震動
 const hop=live?(strong?10:6)*pu:0;
 const g=geo(W,H,o.cover),ck=o.ck;TINT=K(TINTK,o.tm);
 const tutBg=(tut||shown('tutOv')||shown('tutFlipOv')||shown('tutDoneOv'))&&!o.cover&&!o.ending; // 練習關（含練習說明、練習完成畫面）：不畫會轉動的天空、地球與角色，改用深綠色純色背景（淺色會讓數拍圈圈的亮燈看不清楚），讓玩家專心聽節拍
 if(tutBg){c.fillStyle='#1f4a2c';c.fillRect(0,0,W,H)}else{drawSkyCached(c,g,o.tm,ck,o.sunTh,d);(isRice()&&!o.cover?drawRicePlanet:drawPlanet)(c,g,ck*OMEGA)}
 if(tutBg&&o.hud&&playing&&o.ts>=0)drawTutCount(c,W,H,o); // 練習次數畫在畫面中間，不會擋到數拍子的圈圈
 if(o.ending){drawFinale(c,g,W,o.n,o.n-ending);return}
 const u=W/390*(o.cover?1.08:1),Rc=g.Rp*.97,on=dx=>{const a=Math.asin(Math.max(-.95,Math.min(.95,dx/Rc)));return{x:g.px+Rc*Math.sin(a),y:g.py-Rc*Math.cos(a),a}};
 const fdx=o.fdx,F=on(fdx),Mo=on(fdx-o.gap),rc=ck*TAU/STEP;
 if(tutBg){const tc=tutCountPos(W,H);MX=W/2;MY=tc.y} // 練習關不畫農夫和老鼠；打擊光圈、粒子改從練習次數的位置冒出來
 else if(!o.cover||COVER_CHARS){
 const sh=(p,w)=>{c.save();c.translate(p.x,p.y);c.rotate(p.a);ell(c,0,1,w*u,5*u,'rgba(20,40,20,.28)');c.restore()};sh(F,24);sh(Mo,30);
 const mcx=Mo.x+Math.sin(Mo.a)*20*u,mcy=Mo.y-Math.cos(Mo.a)*20*u;MX=mcx;MY=mcy;
 c.save();c.translate(Mo.x,Mo.y);c.rotate(Mo.a);c.translate(0,-hop);drawMole(c,u,rc,o.st);c.restore();
 const ca=Math.cos(F.a),sa=Math.sin(F.a),dxw=mcx-F.x,dyw=mcy-F.y,lx=(dxw*ca+dyw*sa)/u,ly=(-dxw*sa+dyw*ca)/u,hxp=-12,hyp=-50;
 let pa=o.windup?.95:.55,len=80;
 if(o.swp>0){const tA=Math.atan2(lx-hxp,-(ly-hyp)),dist=Math.min(80,Math.hypot(lx-hxp,ly-hyp)),e=o.swp;pa+=(tA-pa)*e;len+=(dist-len)*e}
  c.save();c.translate(F.x,F.y);c.rotate(F.a);c.translate(0,-hop*.8);drawFarmer(c,u,rc,{a:pa,len,hold:o.hold&&o.swp>=1,fall:o.k,run:o.k<.05});c.restore();
 if(o.k>.9)for(let i=0;i<3;i++)circ(c,F.x-30+i*14+Math.sin(ck*8+i)*3,F.y-100*u,4,'#ffe45c');
 if(o.hold)for(let i=0;i<3;i++){const a=o.n*7+i*2.09;starPath(c,mcx+Math.cos(a)*34*u,mcy-34*u+Math.sin(a)*6,6,3);c.fillStyle='#ffe45c';c.fill()}
 }
 if(!o.hud)return;
 TINT=[255,255,255,0];drawNums(c,g,o.j,o.n);
 const n=o.n;bursts=bursts.filter(b=>n-b.t<.6);
 for(const b of bursts){const a=(n-b.t)/.6;if(b.k==='M'){for(let i=0;i<3;i++)circ(c,MX-18+i*18,MY+14-a*10,9+a*10,`rgba(240,230,205,${.8*(1-a)})`)}else{c.globalAlpha=1-a;circ(c,MX,MY,20+a*110,null,b.k==='P'?'#ffe45c':'#9cf5b0',10*(1-a)+1);c.globalAlpha=1;const r=14+a*70;for(let k=0;k<8;k++){const an=k*PI/4+.3;starPath(c,MX+Math.cos(an)*r,MY+Math.sin(an)*r,9*(1-a*.5),4);c.fillStyle=b.k==='P'?'#ffe45c':'#9cf5b0';c.fill()}}}
 drawParts(c,n);
 c.setTransform(d,0,0,d,0,0); // 以下 HUD 不跟著震動
 const fa=Math.max(0,1-(n-fx.flashT)/.35);
 if(fa>0){if(fx.vig){const gr=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.7);gr.addColorStop(0,`rgba(${fx.flashC},0)`);gr.addColorStop(1,`rgba(${fx.flashC},${fx.flashA*fa})`);c.fillStyle=gr}else c.fillStyle=`rgba(${fx.flashC},${fx.flashA*fa*fa})`;c.fillRect(0,0,W,H)}
 const pp=1+.3*Math.exp(-(n-fx.popT)*9);c.save();c.translate(67,23);c.scale(pp,pp);c.translate(-67,-23);
 if(!tut)pill(c,8,8,118,30,'節拍分 '+shownScore(score,(sess&&sess.diff)||diff));c.restore(); // 練習關的次數已用大字畫在畫面中間，左上角不再重複顯示；容易模式與結算一樣顯示 ×1.5 的分數（score 本身仍是原始分數）
 if(tut&&playing&&o.ts>=0){const nj=tutBase+judged.filter(Boolean).length; // 上方小提示：暖身 → 依這一段要做的動作
  bigText(c,nj<TUT_WARM?'先聽聽看節奏':tutPh===2?'第 4 拍翻掌、第 8 拍握拳！':'第 8 拍「噠」→ 握拳！',W/2,62,21,'#fff','#ffe9a8',1,1)}{const cp=1+.35*Math.exp(-(n-fx.cbT)*9);c.save();c.translate(W-67,23);c.scale(cp,cp);c.translate(-(W-67),-23);pill(c,W-126,8,118,30,'COMBO '+combo,combo>=5?'#d9531a':null);c.restore()}
 if(playing&&o.ts<0)bigText(c,'READY',W/2,H*.2,54,'#fff','#ffe9a8',1,1);
 else if(playing&&inIntro)bigText(c,'♪ 前奏 ♪',W/2,H*.2,44,'#fff','#ffe9a8',.75+.25*Math.sin(o.n*4),1);
 floats=floats.filter(f=>n-f.t<.9);
 for(const f of floats){const a=n-f.t,pf=f.k==='P',gd=f.k==='M'?['#ff8a8a','#e0453d']:pf?['#fff27a','#ff9a2e']:['#c8ffd6','#38c76b'],al=Math.min(1,(.8-a)*3),y=H*.3-a*18;
  c.save();c.translate(W/2,y);c.rotate(pf?Math.sin(a*30)*.06*Math.exp(-a*5):f.k==='M'?Math.sin(a*40)*.08*Math.exp(-a*4):0);
  bigText(c,f.s,0,0,f.s.length>3?48:pf?66:60,gd[0],gd[1],al,elastic(a)); // 評價文字彈跳放大
  let yy=50;if(f.sub){bigText(c,f.sub,0,yy,26,'#e6f6ff','#5ac8fa',al,elastic(Math.max(0,a-.05)));yy+=38}
  if(f.cb>=3)bigText(c,`${f.cb} 連擊！`,0,yy,28,'#fff','#ffd23f',al,elastic(Math.max(0,a-.08)));c.restore()}
}
function drawScene(ts,j,u,i){
 fit(cv);const n=now(),W=cv._w,H=cv._h;
 if(playing)skyT=Math.max(0,Math.min(177,ts*176.85/songDur));
 let m_=mole.st;if(!playing||ts<0)m_='dance';
 let q=0;if(playing&&ts>=0&&chart.length&&u)q=Math.max(0,Math.min(1,(ts-(chart[i]-7*u))/(7*u)));
 const e=q*q*(3-2*q),gMax=.5*W,gMin=.235*W,base=gMax-(gMax-gMin)*e,since=n-mole.t;let gap=base;
 if(m_==='caught'||m_==='good'){gap=gMin;if(since>.7)mole={st:'dance',t:n,rel:n}}
 else if(m_==='run'){const f=Math.min(1,since/.7);gap=gMin+(base+.12*W-gMin)*f*f*(3-2*f);if(since>.9)mole={st:'dance',t:n,rel:-9}}
 if(m_==='dance'&&mole.rel>0){const f=Math.min(1,(n-mole.rel)/.5);gap=gMin+(base-gMin)*f*f*(3-2*f)}
 const fl=n-farmer.fall,k=fl<0||fl>.9?0:fl<.15?fl/.15:fl<.6?1:1-(fl-.6)/.3,hold=m_==='caught'||m_==='good',
  swp=hold?Math.min(1,(n-farmer.sw)/.12):(n-farmer.sw<.3?Math.sin(PI*(n-farmer.sw)/.3):0);
 renderWorld(cx,W,H,cv._d,{cover:false,ck:playing?Math.max(0,ts):n,tm:skyT,fdx:.23*W,gap,st:m_,swp:k>0?0:swp,hold,k,windup:playing&&j>=7,j,n,ts,hud:true});
}
