/* celebrate.js — 結算慶祝：彩帶與紙花
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 結算慶祝：兩側彩帶砲、飄落紙花與彩帶 ===== */
const CONF_COL=['#c8553d','#f2c230','#8fb6cf','#a7c66a','#e88b7a','#a493d6','#e8a03a','#fbf6e9']; // 繪本風的柔和彩帶色
let endWaveT=-1e9;
const conf={on:false,p:[],t0:0,next:[],raf:0,last:0};
function popSfx(){try{if(!AC||AC.state!=='running')return;const t=AC.currentTime,len=.12,b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
 const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=GAIN();s.buffer=b;f.type='bandpass';f.frequency.value=1800;g.gain.value=.35;s.connect(f);f.connect(g);s.start(t)}catch(e){}}
function confCannon(side){const cv_=$('confCv'),W=cv_._w||390,H=cv_._h||700,x=side<0?-10:W+10,y=H*.82;popSfx();
 const dq=Q().deco;for(let i=0;i<(dq>1?70:30);i++){const a=(side<0?-62:-118)*PI/180+(Math.random()-.5)*.7,sp=520+Math.random()*520;conf.p.push(confPiece(x,y,Math.cos(a)*sp,Math.sin(a)*sp))}
 for(let i=0;i<(dq>1?5:0);i++){const a=(side<0?-65:-115)*PI/180+(Math.random()-.5)*.5,sp=600+Math.random()*350;conf.p.push({...confPiece(x,y,Math.cos(a)*sp,Math.sin(a)*sp),rib:true,trail:[],z:5})}}
function confPiece(x,y,vx,vy){return {x,y,vx,vy,r:Math.random()*TAU,vr:(Math.random()-.5)*12,w:6+Math.random()*7,h:4+Math.random()*5,col:CONF_COL[(Math.random()*CONF_COL.length)|0],ph:Math.random()*TAU,sh:Math.random()<.3?'c':'r',age:0}}
const SPR={};
function starSprite(col){ // 帶光暈的星星，只畫一次
 if(SPR[col])return SPR[col];const S=64,cv2=document.createElement('canvas');cv2.width=cv2.height=S;const c=cv2.getContext('2d'),g=c.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
 g.addColorStop(0,'rgba(255,240,170,.8)');g.addColorStop(.45,'rgba(255,225,120,.35)');g.addColorStop(1,'rgba(255,225,120,0)');c.fillStyle=g;c.fillRect(0,0,S,S);
 starPath(c,S/2,S/2,S*.3,S*.13);c.fillStyle=col;c.fill();return SPR[col]=cv2}
function likeSprite(){ // 「👍 讚！」整張圖只畫一次（2 倍解析度）
 if(SPR.like)return SPR.like;const k=2,cv2=document.createElement('canvas');cv2.width=cv2.height=200*k;const c=cv2.getContext('2d');c.scale(k,k);c.translate(100,95);
 const g=c.createRadialGradient(0,-12,10,0,-12,70);g.addColorStop(0,'rgba(255,215,80,.55)');g.addColorStop(1,'rgba(255,215,80,0)');c.fillStyle=g;c.beginPath();c.arc(0,-12,70,0,TAU);c.fill();
 c.font='72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#000';c.fillText('👍',0,-12);
 bigText(c,'讚！',0,40,34,'#fbe7a0','#e8a03a',1,1);return SPR.like=cv2}
document.fonts&&document.fonts.ready.then(()=>{delete SPR.like}); // 字型載入後重畫一次，確保用到正確字體
function spawnLike(){ // 冒出一個「讚」：位置和其他讚錯開，旁邊噴一小圈星星
 const cv_=$('confCv'),W=cv_._w||390,H=cv_._h||700;if(!conf.on)return;const n=now();conf.hot=n;conf.likes=(conf.likes||[]).filter(l=>n-l.t<2.2);
 let best=null,bd=-1;for(let k=0;k<30;k++){const x=55+Math.random()*(W-110),y=H*.2+Math.random()*H*.62,d=Math.min(1e9,...conf.likes.map(l=>Math.hypot(l.x-x,l.y-y)));if(d>bd){bd=d;best={x,y}}if(d>120)break}
 conf.likes.push({x:best.x,y:best.y,t:n,rot:(Math.random()-.5)*.5,s:.85+Math.random()*.35});
 try{if(AC&&AC.state==='running'){const t=AC.currentTime,base=[784,880,988,1047][conf.likes.length%4];[1,1.26,1.5].forEach((m,i)=>{const o=AC.createOscillator(),g=GAIN();o.type='triangle';o.frequency.value=base*m;g.gain.setValueAtTime(0,t+i*.06);g.gain.linearRampToValueAtTime(.14,t+i*.06+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.06+.4);o.connect(g);o.start(t+i*.06);o.stop(t+i*.06+.45)})}}catch(e){}
 for(let i=0;i<[6,12,22][Q().deco];i++){const a=Math.random()*TAU,sp=150+Math.random()*320;conf.p.push({...confPiece(best.x,best.y,Math.cos(a)*sp,Math.sin(a)*sp-80),sh:'s',w:7+Math.random()*9,col:['#ffe45c','#fff7c2','#ffd23f','#ffffff','#ffb3e6','#9be7ff'][i%6]})}}
function confRain(k){const W=$('confCv')._w||390;for(let i=0;i<k;i++)conf.p.push(confPiece(Math.random()*W,-20-Math.random()*60,(Math.random()-.5)*60,60+Math.random()*80))}
function confStart(){conf.on=true;conf.p=[];conf.t0=now();conf.last=now();conf.next=[0,0.15,2.1,2.25,5,8,11];$('confCv').style.display='block';$('confCv').style.zIndex=35;if(!conf.raf)conf.raf=requestAnimationFrame(confLoop)}
function confStop(){conf.on=false;conf.p=[];$('confCv').style.display='none'}
function confLoop(){
 conf.raf=0;if(!conf.on)return;conf.raf=requestAnimationFrame(confLoop);if(!frameDue(confSt,Q().fps))return;const dq=Q().deco;
 const cv_=$('confCv');fit(cv_);const c=cv_.getContext('2d'),W=cv_._w,H=cv_._h,n=now(),dt=Math.min(.05,n-conf.last),el=n-conf.t0;conf.last=n;
 while(conf.next.length&&el>=conf.next[0]){const k=conf.next.length;conf.next.shift();if(dq>0)confCannon(k%2?-1:1)}
 if(dq>0&&el<14&&Math.random()<(dq>1?.5:.2))confRain(1);
 if(performance.now()-endWaveT<700)conf.hot=n;
 if(document.body.classList.contains('endshow'))cv_.style.zIndex=n-(conf.hot||-9)<2.5?35:19; // 比讚或揮手時，星星與彩帶暫時蓋到成績圖上面
 if(performance.now()-endWaveT<700){if(!conf.wv||n-conf.wv>.55){conf.wv=n;conf.ws=-(conf.ws||1);const W_=cv_._w,H_=cv_._h;for(let i=0;i<(dq>1?32:dq?16:10);i++){const a=(conf.ws<0?-62:-118)*PI/180+(Math.random()-.5)*.7,sp=480+Math.random()*420;conf.p.push(confPiece(conf.ws<0?-10:W_+10,H_*.85,Math.cos(a)*sp,Math.sin(a)*sp))}for(let i=0;i<(dq>1?2:0);i++){const a=(conf.ws<0?-65:-115)*PI/180,sp=600+Math.random()*300;conf.p.push({...confPiece(conf.ws<0?-10:W_+10,H_*.85,Math.cos(a)*sp,Math.sin(a)*sp),rib:true,trail:[],z:5})}}} // 揮手中：一直撒彩帶
 c.setTransform(cv_._d,0,0,cv_._d,0,0);c.clearRect(0,0,W,H);
 conf.p=conf.p.filter(p=>p.y<H+40&&p.age<12);
 for(const p of conf.p){p.age+=dt;const drag=p.rib?1.6:2.4;p.vx-=p.vx*drag*dt;p.vy+=(p.rib?260:380)*dt;p.vy-=p.vy*drag*.55*dt;
  if(p.vy>(p.rib?120:150))p.vy=p.rib?120:150; // 終端速度：慢慢飄落
  p.x+=(p.vx+Math.sin(p.age*4+p.ph)*30)*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
  if(p.rib){p.trail.unshift([p.x,p.y]);if(p.trail.length>18)p.trail.pop();c.strokeStyle=p.col;c.lineWidth=p.z;c.lineCap='round';c.beginPath();
   p.trail.forEach(([x,y],i)=>{const wx=x+Math.sin(p.age*9+i*.7)*6;i?c.lineTo(wx,y):c.moveTo(wx,y)});c.stroke();continue}
  c.save();c.translate(p.x,p.y);c.rotate(p.r);c.scale(Math.cos(p.age*9+p.ph),1);c.fillStyle=p.col;
  if(p.sh==='s'){c.restore();c.save();c.translate(p.x,p.y);c.rotate(p.r*.3);const tw=.75+.25*Math.sin(p.age*18+p.ph),sz=p.w*tw/.3;c.drawImage(starSprite(p.col),-sz/2,-sz/2,sz,sz)}
  else if(p.sh==='c'){c.beginPath();c.arc(0,0,p.h*.7,0,TAU);c.fill()}else c.fillRect(-p.w/2,-p.h/2,p.w,p.h);c.restore()}
 conf.likes=(conf.likes||[]).filter(l=>n-l.t<2.2);
 for(const l of conf.likes){const a=n-l.t,al=a<1.7?1:Math.max(0,1-(a-1.7)/.5),sc=elastic(a)*l.s*(1+.04*Math.sin(a*6)); // 停留約 2 秒後淡出
  c.save();c.globalAlpha=al;c.translate(l.x,l.y);c.rotate(l.rot);c.scale(sc,sc);c.drawImage(likeSprite(),-100,-95,200,200);c.restore()}
}
function finish(){
 playing=false;document.body.classList.remove('playing');score=stats(recs,extras).score;
 ending=now();endCk=Math.max(0,songTime());document.body.classList.add('ended');
 resultCv=makeResultCanvas();$('endImg').src=resultCv.toDataURL('image/png');prepResultFile();confStart();phAnalyze(); // 挑大頭照：分析完會自動更新成績圖
 clearTimeout(endTimer);$('endOv').classList.remove('show');
 endTimer=setTimeout(()=>{$('endOv').classList.remove('hide');endTimer=setTimeout(()=>{$('endOv').classList.add('show');$('confCv').style.zIndex=19;document.body.classList.add('endshow')},30)},2000); // 先看「謝謝你一起玩」約 2 秒，再淡入成績圖
}
