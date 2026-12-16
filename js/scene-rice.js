/* scene-rice.js — 稻田場景：songs.json 寫了 "scene":"rice" 的歌，地球換成稻田、老鼠換成鴨子
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。
   render.js 的 drawPlanet／drawMole 與 ending.js 的 drawMoleFront 開頭會判斷 isRice()，是的話改呼叫這裡。 */
const isRice=()=>song.scene==='rice';

/* 田塊：由外到內幾圈，每圈切成幾塊。整片先畫成一張圖，遊戲中只旋轉這張圖，田塊再多也不會拖慢手機 */
const RICE_COL=['#a6cf52','#8dc24c','#bdd45c','#7fb84a','#9bca4f','#cbd863','#93c653'];
const riceRnd=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)}; // 固定的亂數：每次畫出來的田都一樣
let riceTex=null;
function riceTexture(Rp,d){
 const px=Math.ceil(Rp*2*d);if(riceTex&&riceTex.width===px)return riceTex;
 const cv_=document.createElement('canvas');cv_.width=cv_.height=px;const c=cv_.getContext('2d');c.setTransform(px/2,0,0,px/2,px/2,px/2); // 以下座標：圓心 (0,0)、半徑 1
 circ(c,0,0,1,'#8dc24c');let id=0;
 for(const[r0,r1,n]of[[.92,.74,17],[.74,.54,13],[.54,.3,9],[.3,0,5]])for(let i=0;i<n;i++){id++;
  const j=k=>(riceRnd(k%n+n*31)-.5)*.5/n*TAU,a0=i/n*TAU+j(i),a1=(i+1)/n*TAU+j(i+1);
  const cut=riceRnd(id+90)>.55&&r1>0?(r0+r1)/2:0; // 有些田再切成兩小塊，看起來才像真的田
  for(const[p,q,m]of cut?[[r0,cut,0],[cut,r1,3]]:[[r0,r1,0]]){
   c.beginPath();c.arc(0,0,p,a0,a1);c.arc(0,0,q,a1,a0,true);c.closePath();c.fillStyle=RICE_COL[(riceRnd(id*3+m)*RICE_COL.length)|0];c.fill();
   c.lineWidth=.004;c.strokeStyle='rgba(70,120,40,.16)';for(let r=q+.022;r<p-.01;r+=.022){c.beginPath();c.arc(0,0,r,a0,a1);c.stroke()} // 一排排插秧的痕跡
   c.beginPath();c.arc(0,0,p,a0,a1);c.arc(0,0,q,a1,a0,true);c.closePath();c.lineWidth=.011;c.strokeStyle='#d9dc9a';c.stroke(); // 田埂
  }}
 return riceTex=cv_}

const RICE_PROPS=Array.from({length:20},(_,i)=>({a:i/20*TAU+(riceRnd(i+7)-.5)*.08,t:['rice','rice','rice','tree','rice','rice','rice','rice','house','rice'][i%10],s:.9+riceRnd(i+40)*.25,v:riceRnd(i)})); // 畫面上同時看得到約四五叢稻穗
function drawRiceClump(c,p,u){
 c.save();c.scale(u*p.s*1.15,u*p.s*1.15);c.rotate(Math.sin(now()*1.3+p.v*9)*.035);c.lineCap='round';
 c.strokeStyle=tn('#5f9f3a');c.lineWidth=3.2;c.beginPath();for(const[x,y]of[[-17,-22],[-9,-33],[10,-32],[18,-20]]){c.moveTo(x*.2,0);c.quadraticCurveTo(x*.35,y*.8,x,y)}c.stroke();
 const E=[[-21,-36,-13,-50],[2,-46,-5,-57],[23,-37,14,-52]]; // 三串垂下來的稻穗：末端 x、y，彎曲處 x、y
 c.strokeStyle=tn('#8fae3c');c.lineWidth=2.4;c.beginPath();for(const[x,y,mx,my]of E){c.moveTo(0,0);c.quadraticCurveTo(mx*.5,my,mx,my);c.quadraticCurveTo(x,my,x,y)}c.stroke();
 c.beginPath();for(const[x,y,mx,my]of E)for(let k=0;k<6;k++){const t=k/5,q=1-t,gx=q*q*mx+2*q*t*x+t*t*x,gy=q*q*my+2*q*t*my+t*t*y+k,s=k%2?2.6:-2.6;c.moveTo(gx+s+3,gy);c.ellipse(gx+s,gy,3,4.2,0,0,TAU)}
 c.fillStyle=tn('#f2c443');c.fill();c.lineWidth=1;c.strokeStyle=tn('#b98a24');c.stroke();c.restore()}

function drawRicePlanet(c,g,psi){
 const{px,py,Rp,W,yt}=g,u=Rp/242;
 // 遠山：固定不動，顏色淡，才不會搶走鴨子和農夫
 for(const[col,h,pts]of[['#8fb3bf',.2,[.75,.95,1,.82,.9,.7,.78,.55,.5]],['#86b39a',.1,[1,.7,.45,.6,.35,.5,.8,.65,.9]]]){
  c.beginPath();c.moveTo(-9,yt+W*.3);let x0=-9,y0=yt-W*h*pts[0];c.lineTo(x0,y0);
  for(let i=1;i<9;i++){const x=i/8*(W+18)-9,y=yt-W*h*pts[i];c.quadraticCurveTo(x0,y0,(x0+x)/2,(y0+y)/2);x0=x;y0=y}
  c.lineTo(x0,y0);c.lineTo(W+9,yt+W*.3);c.closePath();c.fillStyle=tn(col);c.fill()}
 c.save();c.translate(px,py);c.rotate(psi);c.drawImage(riceTexture(Rp,c.canvas.width/W),-Rp,-Rp,Rp*2,Rp*2);c.restore();
 if(TINT[3]>.01)circ(c,px,py,Rp,`rgba(${TINT[0]|0},${TINT[1]|0},${TINT[2]|0},${TINT[3]})`); // 日夜色調：疊一層顏色，效果等於 tn()
 c.lineWidth=Rp*.07;c.strokeStyle=tn('#e3c88f');c.beginPath();c.arc(px,py,Rp*.957,0,TAU);c.stroke(); // 農夫和鴨子跑的田間小路
 c.lineWidth=2;c.strokeStyle=tn('#5d8a35',.6);c.beginPath();c.arc(px,py,Rp,0,TAU);c.stroke();
 for(const p of RICE_PROPS){const a=((p.a+psi+PI)%TAU+TAU)%TAU-PI;if(Math.abs(a)>1.2)continue;c.save();c.translate(px+Rp*Math.sin(a),py-Rp*Math.cos(a));c.rotate(a);if(p.t==='rice')drawRiceClump(c,p,u);else drawProp(c,p,u);c.restore()}
}

/* 鴨子（側面，遊戲中）：參數與 drawMole 相同，大小也相近，捕蟲網的位置才對得上 */
function drawDuck(c,u,rc,st){
 c.save();c.scale(u,u);const B=tn('#fffdf4'),D=tn('#8a7a5c'),O=tn('#ff9d2e'),OD=tn('#c86a14'),r2=rc*1.3*(st==='run'?1.3:1),bob=-Math.abs(Math.sin(r2))*3;
 const leg=(x,ph)=>{const s=Math.sin(r2+ph),l=Math.max(0,Math.cos(r2+ph)),fx=x-s*11,fy=-3-l*7;limb(c,x,-14+bob,fx,fy,4.5,O);ell(c,fx-4,fy+1,7.5,3,O,OD,1)};
 leg(7,PI);
 c.fillStyle=B;c.strokeStyle=D;c.lineWidth=2;c.lineJoin='round';c.beginPath();c.moveTo(14,-35+bob);c.quadraticCurveTo(28,-36+bob,37,-46+bob+Math.sin(r2)*2);c.quadraticCurveTo(38,-28+bob,22,-17+bob);c.closePath();c.fill();c.stroke(); // 翹尾巴
 limb(c,-19,-30+bob,-25,-46+bob,16,D);ell(c,0,-25+bob,27,15.5,B,D,2);limb(c,-18,-30+bob,-25,-46+bob,12.5,B);
 leg(-4,0);
 const fl=st==='caught'||st==='run'?Math.sin(r2*2)*.5:Math.sin(r2)*.1;c.save();c.translate(-6,-29+bob);c.rotate(fl);ell(c,11,1,15,8.5,tn('#ece3cb'),D,1.6);c.restore();
 circ(c,-28,-51+bob,13,B,D,2);circ(c,-20,-44+bob,5,B);
 if(st==='caught'){ell(c,-45,-50+bob,9,3.6,O,OD,1.5);ell(c,-43,-43+bob,7,3,O,OD,1.5)}else{ell(c,-45,-47+bob,10,4.6,O,OD,1.5);c.strokeStyle=OD;c.lineWidth=1.3;c.beginPath();c.moveTo(-54,-47+bob);c.lineTo(-37,-46+bob);c.stroke()}
 circ(c,-27,-45+bob,3.4,'rgba(255,120,140,.45)');
 if(st==='caught'){circ(c,-33,-55+bob,4.6,'#fff','#3d2437',1.5);circ(c,-33,-55+bob,1.9,'#3d2437')}
 else if(st==='good'){c.strokeStyle='#3d2437';c.lineWidth=2;c.beginPath();c.moveTo(-37,-53+bob);c.lineTo(-33,-57+bob);c.lineTo(-29,-53+bob);c.stroke()}
 else{circ(c,-33,-55+bob,3,'#2a1a1f');circ(c,-34,-56.2+bob,1.1,'#fff')}
 c.restore()}

/* 鴨子（正面揮翅膀，結局與成績圖） */
function drawDuckFront(c,t){
 const bob=-Math.abs(Math.sin(t*5+1.2))*5,B=tn('#fffdf4'),W_=tn('#ece3cb'),D=tn('#8a7a5c'),O=tn('#ff9d2e'),OD=tn('#c86a14'),w=Math.sin(t*9+.8)*.5;
 ell(c,-9,-2,9,4,O,OD,1.2);ell(c,9,-2,9,4,O,OD,1.2);
 c.save();c.translate(-15,-32+bob);c.rotate(.75+w*.6);ell(c,-13,0,15,7,W_,D,1.6);c.restore(); // 舉起來揮的翅膀
 ell(c,0,-24+bob,20,22,B,D,2);
 c.save();c.translate(16,-34+bob);c.rotate(1.25);ell(c,11,0,14,6.5,W_,D,1.6);c.restore();
 circ(c,0,-54+bob,17,B,D,2);c.strokeStyle=D;c.lineWidth=2;c.lineCap='round';c.beginPath();c.moveTo(0,-71+bob);c.quadraticCurveTo(1,-78+bob,7,-77+bob);c.moveTo(0,-71+bob);c.quadraticCurveTo(-2,-77+bob,-6,-76+bob);c.stroke();
 happyEye(c,-7,-57+bob);happyEye(c,7,-57+bob);circ(c,-11.5,-50+bob,3.4,'rgba(255,120,140,.5)');circ(c,11.5,-50+bob,3.4,'rgba(255,120,140,.5)');
 ell(c,0,-46.5+bob,6,3,tn('#e8801c'),OD,1.2);ell(c,0,-50+bob,9,3.8,O,OD,1.2);
}
