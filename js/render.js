/* render.js — 美術繪圖（地球輪軸／天空輪軸）與畫面效能自動降級
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 美術：繪本不透明水彩（gouache）風＋「地球輪軸」與「天空輪軸」 ===== */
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
/* 天空顏色（上／中／地平線）：仿不透明水彩（gouache）的柔和霧面色，不用飽和的藍，畫面看起來比較溫和 */
const SKYK=[[0,150,196,214,196,222,214,243,234,206],[40,160,196,210,205,220,205,245,228,196],[50,120,140,170,236,176,130,246,206,160],[62,70,70,118,160,110,130,226,160,130],[83,30,38,72,44,58,96,70,80,110],[105,30,38,72,44,58,96,70,80,110],[117,40,50,90,70,84,120,110,110,140],[135,80,96,140,170,140,160,236,190,160],[148,120,150,190,222,180,160,248,214,170],[160,150,190,214,236,214,180,250,232,196],[170,156,198,216,214,226,206,248,236,206],[177,156,198,216,214,226,206,248,236,206]];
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
const PROPS=Array.from({length:32},(_,i)=>({a:i/32*TAU+(rn()-.5)*.1,t:['tree','bush','flower','cypress','sunflower','house','tree','pumpkin','fence','flower','tree','cabbage'][i%12],s:.85+rn()*.4,v:rn()}));
/* --- 水彩筆觸工具：邊緣稍微不規則的「顏料團」，取代正圓，畫出來才像手繪 --- */
const hsh=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)}; // 固定的亂數：每一幀形狀都一樣，不會閃
const BLOBS=Array.from({length:12},(_,k)=>Array.from({length:13},(_,i)=>{const a=i/13*TAU,r=1+(hsh(k*31+i)-.5)*.24;return[Math.cos(a)*r,Math.sin(a)*r]}));
function blob(c,x,y,rx,ry,k){const p=BLOBS[(k|0)%BLOBS.length],n=p.length;let[ax,ay]=p[n-1];c.moveTo(x+(ax+p[0][0])/2*rx,y+(ay+p[0][1])/2*ry);
 for(let i=0;i<n;i++){const[px_,py_]=p[i],[bx,by]=p[(i+1)%n];c.quadraticCurveTo(x+px_*rx,y+py_*ry,x+(px_+bx)/2*rx,y+(py_+by)/2*ry)}c.closePath()}
const dab=(c,x,y,rx,ry,col,k)=>{c.beginPath();blob(c,x,y,rx,ry,k);c.fillStyle=col;c.fill()};
/* 紙張顆粒：一小張雜點圖重複鋪滿，疊在畫面上，讓色塊有水彩紙的質感。只產生一次 */
let grainCv=null;const grainPat=new WeakMap();
function grainPattern(c){let p=grainPat.get(c);if(p)return p;
 if(!grainCv){const s=180;grainCv=document.createElement('canvas');grainCv.width=grainCv.height=s;const g=grainCv.getContext('2d'),im=g.createImageData(s,s);
  for(let i=0;i<s*s;i++){const v=hsh(i*1.37+.5),w=hsh(i*2.11+9);if(v>.5){im.data[i*4]=255;im.data[i*4+1]=250;im.data[i*4+2]=235}else{im.data[i*4]=70;im.data[i*4+1]=50;im.data[i*4+2]=30}im.data[i*4+3]=w<.6?0:(w-.6)*38}
  g.putImageData(im,0,0)}
 p=c.createPattern(grainCv,'repeat');grainPat.set(c,p);return p}
function paperGrain(c,W,H){if(Q().deco<1)return;c.fillStyle=grainPattern(c);c.fillRect(0,0,W,H)}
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
 if(ry>.02&&h>-.3){c.save();c.translate(sx,sy);c.rotate(ck*.04);for(let i=0;i<9;i++){c.rotate(TAU/9);c.fillStyle=`rgba(255,240,205,${.07*ry})`;c.beginPath();c.moveTo(0,0);c.lineTo(-30,-g.W*1.3);c.lineTo(30,-g.W*1.3);c.fill()}c.restore()}
 const sr=250,sg=Math.round(226-80*warm),sb=Math.round(150-90*warm);
 let gl=c.createRadialGradient(sx,sy,18,sx,sy,85);gl.addColorStop(0,`rgba(${sr},${sg},${sb},.35)`);gl.addColorStop(1,`rgba(${sr},${sg},${sb},0)`);c.fillStyle=gl;c.fillRect(sx-90,sy-90,180,180);
 dab(c,sx,sy,25,25,`rgb(${sr},${sg},${sb})`,3);dab(c,sx-7,sy-7,10,9,'rgba(255,250,228,.5)',5); // 太陽：平塗的圓，不用金屬感的漸層
 const [mx,my]=sp(f+PI);gl=c.createRadialGradient(mx,my,8,mx,my,60);gl.addColorStop(0,`rgba(220,225,240,${.3*ns})`);gl.addColorStop(1,'rgba(220,225,240,0)');c.fillStyle=gl;c.fillRect(mx-60,my-60,120,120);
 dab(c,mx,my,20,20,'#efe6c8',7);dab(c,mx-6,my-4,4,4,'#dcd0aa',1);dab(c,mx+6,my+5,3,3,'#dcd0aa',2);dab(c,mx+4,my-8,2.5,2.5,'#dcd0aa',4);
 for(const cl of CLOUDS){const a=cl.a+f,r=cl.r*g.Rs*1.25,x=g.csx+r*Math.sin(a),y=g.csy-r*Math.cos(a);if(y>g.yt-5||x<-60||x>g.W+60||y<-30)continue;const k=cl.s*(g.W/390);
  c.save();c.translate(x,y);c.scale(k,k);c.beginPath();blob(c,2,6,36,9,1);c.fillStyle=tn('#dfe3da',.95);c.fill();
  c.beginPath();blob(c,-17,-1,15,13,2);blob(c,3,-8,20,17,4);blob(c,22,0,14,12,6);blob(c,0,3,34,9,8);c.fillStyle=tn('#fbf6e9',.96);c.fill();c.restore()}
 drawHills(c,g);
}
/* 遠山：三層柔和的山丘，中間夾著幾棵絲柏和一間紅屋頂小房子。固定不動，跟天空一起快取，不會拖慢畫面 */
const HILLS=[['#b9cbbd',.24,[.7,.9,1,.8,.86,.66,.74,.55,.6]],['#a3bf95',.15,[.95,.7,.5,.62,.4,.55,.78,.7,.92]],['#8db47a',.07,[.6,.9,.7,.4,.6,.8,.5,.7,.6]]];
function hillPath(c,W,yt,h,pts){c.beginPath();c.moveTo(-9,yt+W*.4);let x0=-9,y0=yt-W*h*pts[0];c.lineTo(x0,y0);
 for(let i=1;i<pts.length;i++){const x=i/(pts.length-1)*(W+18)-9,y=yt-W*h*pts[i];c.quadraticCurveTo(x0,y0,(x0+x)/2,(y0+y)/2);x0=x;y0=y}c.lineTo(x0,y0);c.lineTo(W+9,yt+W*.4);c.closePath()}
function drawHills(c,g){const{W,yt}=g,u=W/390;
 HILLS.forEach(([col,h,pts],li)=>{
  if(li===2){ // 第三層山丘之前先畫遠景：樹的底部會被前面的山丘蓋住，看起來像長在山後
   for(const[fx,s]of[[.06,1],[.1,.8],[.86,1.1],[.9,.85],[.94,1]]){const x=fx*W;dab(c,x,yt-34*u*s,7*u*s,30*u*s,tn('#557a52'),(fx*40)|0);dab(c,x-2*u,yt-40*u*s,3.5*u*s,18*u*s,tn('#6f9468'),3)}
   const hx=.78*W,hy=yt-8*u;c.fillStyle=tn('#f1e8d2');c.fillRect(hx-11*u,hy-14*u,22*u,16*u);c.fillStyle=tn('#c8653f');c.beginPath();c.moveTo(hx-14*u,hy-13*u);c.lineTo(hx,hy-25*u);c.lineTo(hx+14*u,hy-13*u);c.closePath();c.fill();
   c.fillStyle=TINT[3]>.4?'#f2cf6a':tn('#9bb8c8');c.fillRect(hx-6*u,hy-9*u,4*u,4*u);c.fillRect(hx+2*u,hy-9*u,4*u,4*u)}
  hillPath(c,W,yt,h,pts);c.fillStyle=tn(col);c.fill();
  c.save();c.clip();c.strokeStyle=tn('#ffffff',.08);c.lineWidth=6*u;for(let i=0;i<5;i++){c.beginPath();const y=yt-W*h*.4+i*10*u;c.moveTo(-10,y+i*3);c.quadraticCurveTo(W/2,y-12*u,W+10,y+6*u);c.stroke()}c.restore()}) // 山上淡淡的橫向筆刷痕
}
/* --- 地球輪軸：放射狀草紋與地景會隨時間旋轉 --- */
/* 地上的景物：參考繪本插畫，樹冠用好幾團深淺不同的綠色疊出來，屋頂用陶土紅，花用白、黃、紫 */
function drawProp(c,p,u){
 c.save();c.scale(u*p.s,u*p.s);const night=TINT[3]>.4,k=(p.v*12)|0;
 if(p.t==='tree'){limb(c,0,2,0,-34,7,tn('#7a5638'));limb(c,0,-22,-9,-36,3.5,tn('#7a5638'));
  dab(c,0,-50,27,23,tn('#3f6b3a'),k);dab(c,-11,-54,15,13,tn('#55854a'),k+1);dab(c,10,-46,15,12,tn('#55854a'),k+2);dab(c,2,-63,13,10,tn('#6f9d56'),k+3);
  dab(c,-9,-62,8,6,tn('#8db466'),k+4);dab(c,12,-56,6,5,tn('#8db466'),k+5);for(let i=0;i<6;i++)dab(c,-16+hsh(k+i)*30,-68+hsh(k+i+7)*34,2.6,2.2,tn('#a9c77a'),i)}
 else if(p.t==='cypress'){dab(c,0,-36,10,37,tn('#35603a'),k);dab(c,-3,-44,5,24,tn('#4b7a4a'),k+1);dab(c,3,-30,3,14,tn('#2c5232'),k+2)}
 else if(p.t==='bush'){dab(c,-10,-9,12,10,tn('#4b7a45'),k);dab(c,10,-9,12,10,tn('#4b7a45'),k+1);dab(c,0,-15,13,11,tn('#62914f'),k+2);dab(c,-4,-19,6,4,tn('#8db466'),k+3);
  for(let i=0;i<4;i++)dab(c,-12+i*8,-12+hsh(k+i)*8,2.6,2.6,tn(p.v>.5?'#f4eee0':'#e88b7a'),i)}
 else if(p.t==='flower'){const iris=p.v>.55;for(let i=-1;i<=1;i++){const x=i*9,y=-15+Math.abs(i)*3;limb(c,x,0,x,y+2,2,tn('#5f8f45'));
  if(iris){dab(c,x-3,y,3.5,5,tn('#8a77c2'),i+2);dab(c,x+3,y,3.5,5,tn('#8a77c2'),i+4);dab(c,x,y-3,3,4.5,tn('#a493d6'),i+5);dab(c,x,y+1,1.6,1.6,tn('#f2c230'),1)}
  else{for(let m=0;m<6;m++)dab(c,x+Math.cos(m*1.05)*4,y+Math.sin(m*1.05)*4,2.8,2.8,tn('#f6f1e4'),m);dab(c,x,y,2.2,2.2,tn('#f2c230'),3)}}
  dab(c,-6,-3,7,3,tn('#6f9d56'),k);dab(c,7,-3,6,3,tn('#6f9d56'),k+1)}
 else if(p.t==='sunflower'){limb(c,0,0,0,-56,3.2,tn('#5f8f45'));dab(c,-9,-24,9,4,tn('#6f9d56'),k);dab(c,9,-36,9,4,tn('#6f9d56'),k+1);
  for(let m=0;m<11;m++){const a=m/11*TAU;dab(c,Math.cos(a)*10,-62+Math.sin(a)*10,5.5,3.2,tn(m%2?'#f2c230':'#e8ae2a'),m)}dab(c,0,-62,7.5,7.5,tn('#6b4423'),k);
  for(let m=0;m<5;m++)dab(c,-3+hsh(k+m)*6,-65+hsh(k+m+3)*6,1,1,tn('#c99a3a'),m)}
 else if(p.t==='house'){const slate=p.v>.6;c.fillStyle=tn('#f4ecd8');c.fillRect(-24,-34,48,34);c.fillStyle=tn('#e3d6b8');c.fillRect(14,-34,10,34);
  c.fillStyle=tn('#e8dcc0');c.fillRect(8,-66,8,16);c.fillStyle=tn('#c8653f');c.fillRect(7,-68,10,4); // 煙囪
  c.fillStyle=tn(slate?'#4f5559':'#c8553d');c.beginPath();c.moveTo(-31,-33);c.lineTo(-3,-60);c.lineTo(3,-60);c.lineTo(31,-33);c.closePath();c.fill();
  c.strokeStyle=tn(slate?'#3c4245':'#a8432f');c.lineWidth=1.4;for(let i=1;i<4;i++){c.beginPath();c.moveTo(-31+i*6.6,-33-i*6.4);c.lineTo(31-i*6.6,-33-i*6.4);c.stroke()}
  c.fillStyle=tn('#6b8f5a');c.fillRect(-5,-19,10,19);c.fillStyle=night?'#f2cf6a':tn('#8fb6cf');c.fillRect(9,-27,10,9);c.fillRect(-20,-27,10,9);
  c.strokeStyle=tn('#f4ecd8');c.lineWidth=1.2;for(const wx of[-15,14]){c.beginPath();c.moveTo(wx,-27);c.lineTo(wx,-18);c.moveTo(wx-5,-22.5);c.lineTo(wx+5,-22.5);c.stroke()}
  dab(c,-27,-4,6,5,tn('#4b7a45'),k);dab(c,27,-4,6,5,tn('#4b7a45'),k+1);dab(c,-27,-6,1.8,1.8,tn('#e88b7a'),2);dab(c,28,-7,1.8,1.8,tn('#f6f1e4'),3)}
 else if(p.t==='pumpkin'){dab(c,-14,-6,13,5,tn('#5f8f45'),k);dab(c,14,-5,11,4.5,tn('#6f9d56'),k+1);
  dab(c,-6,-11,10,11,tn('#d9762f'),k+2);dab(c,6,-11,10,11,tn('#d9762f'),k+3);dab(c,0,-12,9,12,tn('#e88a3a'),k+4);dab(c,-2,-16,3,4,tn('#f0a860'),k+5);limb(c,0,-22,2,-28,3,tn('#5f6b35'))}
 else if(p.t==='cabbage'){dab(c,0,-9,15,10,tn('#7ea650'),k);dab(c,-6,-12,9,8,tn('#a9c87a'),k+1);dab(c,6,-12,9,8,tn('#9cbf6c'),k+2);dab(c,0,-15,7,6,tn('#c8dd9a'),k+3);
  c.strokeStyle=tn('#e8f0d0',.7);c.lineWidth=1.2;c.beginPath();c.moveTo(0,-4);c.lineTo(0,-16);c.moveTo(-8,-8);c.lineTo(-3,-14);c.moveTo(8,-8);c.lineTo(3,-14);c.stroke()}
 else{c.fillStyle=tn('#6f8f6a');for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(i*16-3,0);c.lineTo(i*16-3,-19);c.lineTo(i*16,-23);c.lineTo(i*16+3,-19);c.lineTo(i*16+3,0);c.fill()}c.fillRect(-22,-15,44,3.5);c.fillRect(-22,-8,44,3.5);
  dab(c,-14,-2,5,4,tn('#62914f'),k);dab(c,14,-3,6,4,tn('#62914f'),k+1)} // 刷成淡綠色的木柵欄
 c.restore()}
/* 地球表面：一圈圈不同綠色的田地，每塊田上有橫向的筆刷痕。整片先畫成一張圖，遊戲中只旋轉這張圖，手機才跑得動 */
const MEADOW_COL=['#93b85c','#a9c46a','#86ad55','#bccb78','#9cbf62','#7ea650','#c6cf88','#8fb35a'];
const meadowTex=new Map();
function meadowTexture(Rp,d){
 const px=Math.ceil(Rp*2*d);let t=meadowTex.get(px);if(t)return t;if(meadowTex.size>1)meadowTex.clear(); // 封面和遊戲畫面大小不同：最多留兩張
 const cv_=document.createElement('canvas');cv_.width=cv_.height=px;const c=cv_.getContext('2d');c.setTransform(px/2,0,0,px/2,px/2,px/2);c.lineCap='round'; // 以下座標：圓心 (0,0)、半徑 1
 circ(c,0,0,1,'#8fb35a');let id=0;
 for(const[r0,r1,n]of[[1,.9,22],[.9,.72,15],[.72,.5,11],[.5,.27,7],[.27,0,3]])for(let i=0;i<n;i++){id++;
  const j=m=>(hsh(m%n+n*31)-.5)*.5/n*TAU,a0=i/n*TAU+j(i),a1=(i+1)/n*TAU+j(i+1),col=MEADOW_COL[(hsh(id*3)*MEADOW_COL.length)|0];
  c.beginPath();c.arc(0,0,r0,a0,a1);c.arc(0,0,r1,a1,a0,true);c.closePath();c.fillStyle=col;c.fill();
  c.save();c.clip();
  for(let r=r1+.012,m=0;r<r0;r+=.016,m++){const h=hsh(id*7+m),b=a0+(a1-a0)*hsh(id*5+m)*.3,e=a1-(a1-a0)*hsh(id*11+m)*.3; // 橫向筆刷：深淺交錯、長短不一
   c.lineWidth=.006+h*.006;c.strokeStyle=h>.5?'rgba(255,252,225,.16)':'rgba(60,90,40,.13)';c.beginPath();c.arc(0,0,r,b,e);c.stroke()}
  if(hsh(id+50)>.72){const fc=['#f6f1e4','#f2c230','#e88b7a','#a493d6'][(hsh(id+60)*4)|0]; // 有些田是花田
   for(let m=0;m<40;m++){const a=a0+(a1-a0)*hsh(id*13+m),r=r1+(r0-r1)*hsh(id*17+m);dab(c,r*Math.sin(a),-r*Math.cos(a),.006,.006,fc,m)}}
  c.restore();
  c.beginPath();c.arc(0,0,r0,a0,a1);c.arc(0,0,r1,a1,a0,true);c.closePath();c.lineWidth=.006;c.strokeStyle='rgba(70,105,50,.35)';c.stroke()} // 田與田之間的樹籬
 meadowTex.set(px,cv_);return cv_}
function drawPlanet(c,g,psi){
 const {px,py,Rp}=g,u=Rp/242;
 c.save();c.translate(px,py);c.rotate(psi);c.drawImage(meadowTexture(Rp,c.canvas.width/g.W),-Rp,-Rp,Rp*2,Rp*2);c.restore();
 if(TINT[3]>.01)circ(c,px,py,Rp,`rgba(${TINT[0]|0},${TINT[1]|0},${TINT[2]|0},${TINT[3]})`); // 日夜色調：疊一層顏色，效果等於 tn()
 c.lineWidth=Rp*.075;c.strokeStyle=tn('#e6d6a8');c.beginPath();c.arc(px,py,Rp*.955,0,TAU);c.stroke(); // 農夫和老鼠跑的泥土小路
 c.save();c.setLineDash([10*u,16*u]);c.lineDashOffset=-psi*Rp*.955;c.lineWidth=3*u;c.strokeStyle=tn('#f3ead0');c.beginPath();c.arc(px,py,Rp*.955,0,TAU);c.stroke();c.restore();
 c.lineWidth=2;c.strokeStyle=tn('#5f8f45',.45);c.beginPath();c.arc(px,py,Rp,0,TAU);c.stroke();
 for(const t of TUFTS){const a=((t.a+psi+PI)%TAU+TAU)%TAU-PI;if(Math.abs(a)>1.45)continue;c.save();c.translate(px+Rp*t.r*Math.sin(a),py-Rp*t.r*Math.cos(a));c.rotate(a);c.scale(u,u);c.strokeStyle=tn('#5f8f45');c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.moveTo(-4,0);c.lineTo(-6,-8);c.moveTo(0,0);c.lineTo(0,-11);c.moveTo(4,0);c.lineTo(6,-8);c.stroke();if(t.v>.6){dab(c,0,-13,3,3,tn(t.v>.8?'#f6f1e4':'#f2c230'),(t.v*12)|0);circ(c,0,-13,1.2,tn('#d9902a'))}c.restore()}
 for(const p of PROPS){const a=((p.a+psi+PI)%TAU+TAU)%TAU-PI;if(Math.abs(a)>1.45)continue;c.save();c.translate(px+Rp*Math.sin(a),py-Rp*Math.cos(a));c.rotate(a);drawProp(c,p,u);c.restore()}
}
/* --- 角色 --- */
/* 條紋袖子：先畫米白色手臂，再用虛線畫藍色橫條（虛線的每一段剛好是一條條紋） */
function stripeLimb(c,x0,y0,x1,y1,w,base,st){limb(c,x0,y0,x1,y1,w,base);c.save();c.lineCap='butt';c.setLineDash([2.2,2.6]);c.lineWidth=w-2;c.strokeStyle=st;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();c.restore()}
/* 草帽：帽簷＋帽頂＋編織紋＋咖啡色帽帶。側面（農夫奔跑）與正面（結局）共用 */
function strawHat(c,x,y){
 ell(c,x,y+1,28,6.5,tn('#c9954a'));ell(c,x,y-1,27,6,tn('#dcaa58'));
 c.save();c.beginPath();c.ellipse(x,y-6,15,11,0,0,TAU);c.fillStyle=tn('#e2b664');c.fill();c.clip();c.strokeStyle=tn('#b98838',.55);c.lineWidth=1;
 for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(x+i*5-12,y-18);c.lineTo(x+i*5+12,y+6);c.moveTo(x+i*5+12,y-18);c.lineTo(x+i*5-12,y+6);c.stroke()}c.restore();
 c.fillStyle=tn('#8a5a34');c.fillRect(x-14.5,y-4.5,29,4.5);c.strokeStyle=tn('#b98838',.5);c.lineWidth=1;c.beginPath();for(const k of[-20,-13,13,20]){c.moveTo(x+k,y-2);c.lineTo(x+k*1.15,y+3)}c.stroke()}
function drawFarmer(c,u,rc,P){
 c.save();c.scale(u,u);c.rotate(-.1*(P.run?1:0)-1.35*(P.fall||0));
 const run=P.run?1:.2,bob=-Math.abs(Math.sin(rc))*3*run,hy=-34+bob,skin=tn('#f3cfa6'),denim=tn('#5b84a8'),shirt=tn('#f4ecd8'),strp=tn('#7fa3c4'),hair=tn('#6b4a2e');
 const leg=ph=>{const s=Math.sin(rc+ph)*run,l=Math.max(0,Math.cos(rc+ph))*run,fx=-s*20,fy=-l*10,kx=-s*10-4,ky=hy+17;limb(c,0,hy,kx,ky,11,denim);limb(c,kx,ky,fx,fy-6,10,denim);limb(c,fx,fy-5,fx-7,fy-2,11,tn('#6b4a2e'))};
 leg(PI);
 const sa=Math.sin(rc)*run;stripeLimb(c,2,-62+bob,2-sa*14,-42+bob,8,shirt,strp);circ(c,2-sa*14,-40+bob,4.5,skin);
 const torso=()=>{c.beginPath();c.moveTo(-13,-66+bob);c.quadraticCurveTo(0,-72+bob,13,-66+bob);c.lineTo(18,-30+bob);c.quadraticCurveTo(0,-26+bob,-18,-30+bob);c.closePath()};
 torso();c.fillStyle=shirt;c.fill();c.save();c.clip();c.fillStyle=strp;for(let y=-72;y<-28;y+=5)c.fillRect(-20,y+bob,40,2.2);c.restore(); // 條紋上衣
 c.fillStyle=denim;c.beginPath();c.moveTo(-10,-55+bob);c.lineTo(10,-55+bob);c.lineTo(18,-30+bob);c.quadraticCurveTo(0,-26+bob,-18,-30+bob);c.closePath();c.fill(); // 吊帶褲
 limb(c,-9,-55+bob,-10,-67+bob,3.5,denim);limb(c,9,-55+bob,10,-67+bob,3.5,denim);circ(c,-8,-53+bob,1.6,tn('#e9c46a'));circ(c,8,-53+bob,1.6,tn('#e9c46a'));
 c.strokeStyle=tn('#44698c');c.lineWidth=1.2;c.strokeRect(-5,-49+bob,10,7);
 circ(c,5,-80+bob,12,hair);circ(c,-3,-78+bob,15,skin);circ(c,3,-76+bob,4,tn('#e9b88a'));
 dab(c,-5,-68+bob,11,6.5,hair,2);dab(c,-11,-72+bob,4,2.5,hair,5); // 鬍子
 ell(c,-10,-80+bob,2.2,2.8,'#2a1a1f');circ(c,-12.5,-75+bob,3.2,'rgba(226,120,105,.5)');
 c.strokeStyle='#e89a8a';c.lineWidth=1.8;c.beginPath();if(P.fall>.5)c.arc(-9,-68+bob,2.6,PI,TAU);else c.arc(-9,-70+bob,2.6,.2,PI-.5);c.stroke();
 strawHat(c,-3,-90+bob);
 leg(0);
 const hxp=-12,hyp=-50+bob;stripeLimb(c,-6,-62+bob,hxp,hyp,8,shirt,strp);
 const L=P.len||80,dx=Math.sin(P.a),dy=-Math.cos(P.a),rr_=P.hold?34:16,ex=hxp+dx*L,ey=hyp+dy*L;
 limb(c,hxp-dx*14,hyp-dy*14,ex-dx*(rr_-2),ey-dy*(rr_-2),5,tn('#8a6040'));
 c.save();c.beginPath();c.arc(ex,ey,rr_,0,TAU);c.fillStyle=P.hold?'rgba(255,252,240,.3)':'rgba(255,252,240,.38)';c.fill();c.clip();c.strokeStyle='rgba(255,252,240,.85)';c.lineWidth=1.2;for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(ex+k*rr_/3.2,ey-rr_);c.lineTo(ex+k*rr_/3.2,ey+rr_);c.moveTo(ex-rr_,ey+k*rr_/3.2);c.lineTo(ex+rr_,ey+k*rr_/3.2);c.stroke()}c.restore();
 circ(c,ex,ey,rr_,null,tn('#c8553d'),4);circ(c,hxp,hyp,5,skin);
 c.restore()}
function drawMole(c,u,rc,st,hold){
 if(isRice())return drawDuck(c,u,rc,st); // 稻田場景改畫鴨子（scene-rice.js）
 c.save();c.scale(u,u);const B=tn('#9b7352'),O=tn('#765238'),run=st==='run'?1.3:1,r2=rc*1.3*run,bob=-Math.abs(Math.sin(r2))*3;
 const leg=(x,ph)=>{const s=Math.sin(r2+ph),l=Math.max(0,Math.cos(r2+ph));limb(c,x,-12+bob,x-s*13,-3-l*7,7,tn('#7f5a3e'));circ(c,x-s*13-2,-3-l*7,4,tn('#7f5a3e'))};
 leg(16,PI);leg(-16,0);
 c.strokeStyle=tn('#e3a9a2');c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(24,-24+bob);c.bezierCurveTo(44,-22+bob,48+Math.sin(r2)*5,-46,66,-40+Math.sin(r2+1)*5);c.stroke();
 ell(c,0,-22+bob,27,14,B,O,1.5);ell(c,-2,-16+bob,19,8,tn('#e3c9a0'));ell(c,3,-31+bob,15,4,'rgba(255,250,235,.18)');
 leg(14,0);leg(-18,PI);
 circ(c,-22,-39+bob,8,B,O,1.5);circ(c,-22,-39+bob,4.5,tn('#eaa7a0'));
 ell(c,-30,-26+bob,15,13,B,O,1.5);ell(c,-43,-24+bob,9,6.5,tn('#c49a74'));circ(c,-51,-25+bob,3.2,tn('#d97a80'));
 circ(c,-27,-19+bob,3.6,'rgba(226,120,105,.5)');
 if(st==='caught'){circ(c,-35,-30+bob,5,'#fbf6e9','#3d2a22',1.5);circ(c,-35,-30+bob,2,'#3d2a22');ell(c,-44,-17+bob,2.5,3,'#6b2a2a')}
 else if(st==='good'){c.strokeStyle='#3d2a22';c.lineWidth=2;c.beginPath();c.moveTo(-39,-28+bob);c.lineTo(-35,-32+bob);c.lineTo(-31,-28+bob);c.stroke()}
 else{circ(c,-35,-30+bob,3.4,'#2a1a1f');circ(c,-36,-31.5+bob,1.2,'#fbf6e9')}
 c.strokeStyle='rgba(60,40,30,.55)';c.lineWidth=1;for(const k of[-3,3]){c.beginPath();c.moveTo(-47,-22+bob);c.lineTo(-58,-22+k*2.4+bob);c.stroke()}
 c.restore()}
/* --- 介面繪製 --- */
function pill(c,x,y,w,h,s,col){c.fillStyle='rgba(251,246,233,.95)';rr(c,x,y,w,h,h/2);c.fill();c.lineWidth=3;c.strokeStyle='#6e4e34';c.stroke();c.fillStyle=col||'#4a3420';c.font='700 15px Fredoka,"Noto Sans TC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x+w/2,y+h/2+1)}
function bigText(c,s,x,y,sz,f1,f2,a,sc){c.save();c.globalAlpha=a;c.translate(x,y);c.scale(sc,sc);c.font=`800 ${sz}px Fredoka,"Noto Sans TC",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=sz*.2;c.strokeStyle='#4a3420';c.strokeText(s,0,3);const g=c.createLinearGradient(0,-sz/2,0,sz/2);g.addColorStop(0,f1);g.addColorStop(1,f2);c.fillStyle=g;c.fillText(s,0,0);c.restore()}
function drawNums(c,g,j,n){
 const R=g.Rp*.82,N=8,pu=Math.exp(-beatPh*4.5),rp=Math.min(1,beatPh*1.6); // pu：每拍一開始最大、之後衰減；rp：向外擴散的波紋
 for(let i=1;i<=N;i++){const th=(-56+(i-1)*112/(N-1))*PI/180,x=g.px+R*Math.sin(th),y=g.py-R*Math.cos(th),on=i===j,k=on?1.2+.5*pu:1+(j?.1*pu:0);
  c.save();c.translate(x,y);
  if(on){ // 節奏脈衝：光暈＋擴散波紋
   const col=i===N?'242,194,48':'251,239,207';
   const dq=Q().deco;circ(c,0,0,30+20*pu,`rgba(${col},${.3+.5*pu})`);
   if(dq>0){c.globalAlpha=(1-rp)*.95;circ(c,0,0,26+46*rp,null,`rgb(${col})`,7*(1-rp)+1)}if(dq>1){c.globalAlpha=(1-rp)*.5;circ(c,0,0,26+70*rp,null,`rgb(${col})`,3*(1-rp)+.5)}c.globalAlpha=1}
  c.scale(k,k);
  if(i===N){starPath(c,0,0,33,16);c.fillStyle=on?'#f2c230':'#c8553d';c.fill();c.lineWidth=3.5;c.strokeStyle='#fbefcf';c.stroke();c.fillStyle=on?'#5a2a14':'#fbf6e9';c.font='800 26px Fredoka,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(N,0,2)}
  else if(i===4&&flipShown()){circ(c,0,0,22,on?'#d6e8f2':'#4f7fa8',on?'#4f7fa8':'#e3eef4',3.5);c.fillStyle=on?'#1f3f5c':'#fbf6e9';c.font='800 27px Fredoka,"Noto Sans TC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i,0,1);
   c.font='900 14px "Noto Sans TC",sans-serif';c.lineWidth=4;c.strokeStyle='#1f3f5c';c.strokeText('翻掌',0,-34);c.fillStyle='#d6e8f2';c.fillText('翻掌',0,-34)}
  else{circ(c,0,0,22,on?'#fbefcf':'rgba(44,72,50,.9)',on?'#d9902a':'rgba(251,246,233,.5)',3.5);c.fillStyle=on?'#4a3420':'#fbf6e9';c.font='800 27px Fredoka,"Noto Sans TC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i,0,1)}
  c.restore()}}
/* --- 打擊回饋：畫面震動、閃光、彩色粒子、分數跳動 --- */
const fx={shakeT:-9,shakeA:0,flashT:-9,flashC:'',flashA:0,vig:false,parts:[],popT:-9,cbT:-9};
const FXCOL={P:['#f2c230','#e8a03a','#e88b7a','#fbefcf','#8fb6cf','#a7c66a'],G:['#a7c66a','#6fa84f','#e3efc8','#fbefcf']}; // 彩色粒子也用繪本的柔和色
function hitFx(k,x,y,small){const n=now(),m=small?.5:1;
 if(k==='P'){fx.shakeT=n;fx.shakeA=6;fx.flashT=n;fx.flashC='250,220,130';fx.flashA=.45;fx.vig=false}
 else if(k==='G'){fx.shakeT=n;fx.shakeA=4;fx.flashT=n;fx.flashC='180,220,140';fx.flashA=.3;fx.vig=false}
 else{fx.shakeT=n;fx.shakeA=6;fx.flashT=n;fx.flashC='200,85,61';fx.flashA=.55;fx.vig=true}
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
 c.font=`800 ${sz}px Fredoka,"Noto Sans TC",sans-serif`;c.lineWidth=sz*.12;c.strokeStyle='#fff';c.strokeText(a,x0,0);c.fillStyle='#e8a03a';c.fillText(a,x0,0);
 c.font=`800 ${sz*.45}px Fredoka,"Noto Sans TC",sans-serif`;c.lineWidth=sz*.08;c.strokeText(b,x0+aw,sz*.18);c.fillStyle='#c9b48a';c.fillText(b,x0+aw,sz*.18);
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
 if(tutBg){c.fillStyle='#2c4a34';c.fillRect(0,0,W,H)}else{drawSkyCached(c,g,o.tm,ck,o.sunTh,d);(isRice()&&!o.cover?drawRicePlanet:drawPlanet)(c,g,ck*OMEGA)}
 if(tutBg&&o.hud&&playing&&o.ts>=0)drawTutCount(c,W,H,o); // 練習次數畫在畫面中間，不會擋到數拍子的圈圈
 if(o.ending){drawFinale(c,g,W,o.n,o.n-ending);paperGrain(c,W,H);return}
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
 if(o.k>.9)for(let i=0;i<3;i++)circ(c,F.x-30+i*14+Math.sin(ck*8+i)*3,F.y-100*u,4,'#f2c230');
 if(o.hold)for(let i=0;i<3;i++){const a=o.n*7+i*2.09;starPath(c,mcx+Math.cos(a)*34*u,mcy-34*u+Math.sin(a)*6,6,3);c.fillStyle='#f2c230';c.fill()}
 }
 if(!o.hud){paperGrain(c,W,H);return}
 paperGrain(c,W,H);TINT=[255,255,255,0];drawNums(c,g,o.j,o.n);
 const n=o.n;bursts=bursts.filter(b=>n-b.t<.6);
 for(const b of bursts){const a=(n-b.t)/.6;if(b.k==='M'){for(let i=0;i<3;i++)circ(c,MX-18+i*18,MY+14-a*10,9+a*10,`rgba(240,230,205,${.8*(1-a)})`)}else{c.globalAlpha=1-a;circ(c,MX,MY,20+a*110,null,b.k==='P'?'#f6d77a':'#b8dc94',10*(1-a)+1);c.globalAlpha=1;const r=14+a*70;for(let k=0;k<8;k++){const an=k*PI/4+.3;starPath(c,MX+Math.cos(an)*r,MY+Math.sin(an)*r,9*(1-a*.5),4);c.fillStyle=b.k==='P'?'#f6d77a':'#b8dc94';c.fill()}}}
 drawParts(c,n);
 c.setTransform(d,0,0,d,0,0); // 以下 HUD 不跟著震動
 const fa=Math.max(0,1-(n-fx.flashT)/.35);
 if(fa>0){if(fx.vig){const gr=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.7);gr.addColorStop(0,`rgba(${fx.flashC},0)`);gr.addColorStop(1,`rgba(${fx.flashC},${fx.flashA*fa})`);c.fillStyle=gr}else c.fillStyle=`rgba(${fx.flashC},${fx.flashA*fa*fa})`;c.fillRect(0,0,W,H)}
 const pp=1+.3*Math.exp(-(n-fx.popT)*9);c.save();c.translate(67,23);c.scale(pp,pp);c.translate(-67,-23);
 if(!tut)pill(c,8,8,118,30,'節拍分 '+shownScore(score,(sess&&sess.diff)||diff));c.restore(); // 練習關的次數已用大字畫在畫面中間，左上角不再重複顯示；容易模式與結算一樣顯示 ×1.5 的分數（score 本身仍是原始分數）
 if(tut&&playing&&o.ts>=0){const nj=tutBase+judged.filter(Boolean).length; // 上方小提示：暖身 → 依這一段要做的動作
  bigText(c,nj<TUT_WARM?'先聽聽看節奏':tutPh===2?'第 4 拍翻掌、第 8 拍握拳！':'第 8 拍「噠」→ 握拳！',W/2,62,21,'#fff','#ffe9a8',1,1)}{const cp=1+.35*Math.exp(-(n-fx.cbT)*9);c.save();c.translate(W-67,23);c.scale(cp,cp);c.translate(-(W-67),-23);pill(c,W-126,8,118,30,'COMBO '+combo,combo>=5?'#c8553d':null);c.restore()}
 if(playing&&o.ts<0)bigText(c,'READY',W/2,H*.2,54,'#fff','#ffe9a8',1,1);
 else if(playing&&inIntro)bigText(c,'♪ 前奏 ♪',W/2,H*.2,44,'#fff','#ffe9a8',.75+.25*Math.sin(o.n*4),1);
 floats=floats.filter(f=>n-f.t<.9);
 for(const f of floats){const a=n-f.t,pf=f.k==='P',gd=f.k==='M'?['#f4b2a6','#c8553d']:pf?['#fbe7a0','#e8a03a']:['#e3efc8','#6fa84f'],al=Math.min(1,(.8-a)*3),y=H*.3-a*18;
  c.save();c.translate(W/2,y);c.rotate(pf?Math.sin(a*30)*.06*Math.exp(-a*5):f.k==='M'?Math.sin(a*40)*.08*Math.exp(-a*4):0);
  bigText(c,f.s,0,0,f.s.length>3?48:pf?66:60,gd[0],gd[1],al,elastic(a)); // 評價文字彈跳放大
  let yy=50;if(f.sub){bigText(c,f.sub,0,yy,26,'#e3eef4','#7fa3c4',al,elastic(Math.max(0,a-.05)));yy+=38}
  if(f.cb>=3)bigText(c,`${f.cb} 連擊！`,0,yy,28,'#fbf6e9','#f2c230',al,elastic(Math.max(0,a-.08)));c.restore()}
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
