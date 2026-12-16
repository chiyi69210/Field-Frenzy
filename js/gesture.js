/* gesture.js — 模組 1：鏡頭與 MediaPipe 手勢辨識（握拳／張開／翻掌、比讚開始、結算比讚與揮手）
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 模組 1：手勢辨識（掌心向心收縮率） ===== */
/* 閾值改為「相對於你張開手時的 R」：自動取最近 5 秒的高值當作張開基準，也可按「校準」手動量測 */
const CR={low:.62,mid:.72,high:.85};let fistPend=null,palmSide=0,flipT=-9,edgeOn=false,flexPk=[0,0,0,0,0],openFlex=1e9,flexOpenAt=1e9,gripMin=1,gripRef=1,lastCamRec=null,sens='mid',gs='NONE',Rs=1,calRef=null,calUntil=0,cal=[],win=[];
try{const c=+localStorage.getItem('moleCal');if(c>.5&&c<2)calRef=c}catch(e){}
function openRef(){if(calRef)return calRef;if(win.length<10)return .95;const a=win.map(v=>v.r).filter(r=>r<1.5).sort((x,y)=>x-y);return a.length<5?.95:Math.max(.7,a[Math.floor(a.length*.85)])} // 備用（沒有 3D 資料時）；排除手斜放時異常放大的數值
/* 握拳／張開改用「3D 手指彎曲角度」判斷：不受手斜放、側面、手背朝鏡頭影響。
   基準＝最近 6 秒張開時的彎曲（取偏低的 20% 位置），超過基準＋門檻算握拳，回到基準＋門檻×0.55 以下算張開 */
let fwin=[],calF=null,frameWarn='';
try{const v=localStorage.getItem('moleCalF');if(v!==null&&isFinite(+v))calF=+v;localStorage.removeItem('moleCal')}catch(e){} // 舊版的校準值（手的輪廓）不再使用
calRef=null;
const FD={low:95,mid:75,high:60}; // 靈敏度：彎多少度算握拳
function flexBase(){if(calF!=null)return calF;if(fwin.length<15)return 35;const a=fwin.map(v=>v.f).sort((x,y)=>x-y);return Math.min(100,a[Math.floor(a.length*.2)])}
function setG(s,cls){const m=s.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u);$('gstate').innerHTML=m?`<span class="ge">${m[1]}</span><small>${m[2]}</small>`:`<small>${s}</small>`;$('gstate').className='tile '+(cls||'')}
/* 手指彎曲度：用 MediaPipe 的 3D 手部關節（世界座標，公尺）計算每個關節偏離伸直的角度。
   四指＝MCP＋PIP＋DIP 三關節總和（完整握拳約 260 度）；拇指＝MCP＋IP（約 130 度） */
const FCH=[[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20]],FNORM=[130,260,260,260,260],FNAME=['拇指','食指','中指','無名指','小指'];
function jang(a,b,c){const u=[b.x-a.x,b.y-a.y,b.z-a.z],v=[c.x-b.x,c.y-b.y,c.z-b.z],n=Math.hypot(...u)*Math.hypot(...v)||1e-9;return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/n)))*180/Math.PI}
function fingerFlex(P){return FCH.map((ch,f)=>{let s=0;for(let k=f===0?2:1;k<ch.length-1;k++)s+=jang(P[ch[k-1]],P[ch[k]],P[ch[k+1]]);return s})}
/* 結算畫面比讚：每隻手各自判斷（最多兩隻手），比出讚維持 0.2 秒就冒出一個「讚」，一直比著每 0.7 秒再冒一個 */
const thumbSt={};
/* 比讚判斷（開始練習／開始遊戲、結算畫面共用）。
   手機、平板上 MediaPipe 的 3D 關節常不準（比讚時手是側面朝鏡頭，更容易算錯），所以每根手指
   「3D 彎曲角度夠大」或「2D 指尖縮回到比第二指節更靠近手腕」任一成立就算彎起；距離都用手掌大小的比例，手離鏡頭遠近都適用 */
function thumbsUpOf(L,W,a){
 const P=L.map(p=>({x:p.x*a,y:p.y})),d=(i,j)=>Math.hypot(P[i].x-P[j].x,P[i].y-P[j].y),hs=d(0,9)||1e-6,t=P[4];
 const FX=fingerFlex(W&&W.length===21?W:L.map(p=>({x:p.x*a,y:p.y,z:(p.z||0)*a})));
 const up=(P[2].y-t.y)/hs>.3&&Math.abs(t.x-P[2].x)<Math.abs(t.y-P[2].y)*1.5&&t.y<P[3].y; // 拇指往上伸直（可以斜一點）
 const top=[5,6,7,8,12,16,20].every(i=>P[i].y>t.y+hs*.08); // 拇指尖在其他手指上面
 const curled=[[8,6],[12,10],[16,14],[20,18]].filter(([tip,pip],k)=>FX[k+1]>90||d(tip,0)<d(pip,0)*1.05).length;
 return up&&top&&curled>=3} // 其他手指至少三根彎起（排除張開手掌）
function checkThumbs(res){
 if(!document.body.classList.contains('endshow'))return;const hs=res.multiHandLandmarks||[],nw=performance.now(),a=($('cam').videoWidth||4)/($('cam').videoHeight||3),seen={};
 hs.forEach((L,i)=>{let key=(res.multiHandedness&&res.multiHandedness[i]&&res.multiHandedness[i].label)||'h';if(seen[key])key+=i;seen[key]=1;
  const st=thumbSt[key]||(thumbSt[key]={t0:0,last:0});
  if(thumbsUpOf(L,res.multiHandWorldLandmarks&&res.multiHandWorldLandmarks[i],a)){if(!st.t0)st.t0=nw;if(nw-st.t0>200&&nw-st.last>700){st.last=nw;spawnLike();phOnLike()}}else st.t0=0});
 for(const k in thumbSt)if(!seen[k])thumbSt[k].t0=0}
/* 第二隻手入鏡：只偵測 1 隻手時，玩家握拳那一刻手的特徵變弱、辨識重新找手，常會改抓到旁邊張開的另一隻手，
   於是握拳變成「張開」、還可能誤判翻掌。所以改成最多偵測 2 隻手，再「鎖定」玩家正在用的那隻：
   選離上一幀位置最近的手；剛開始（或跟丟超過 0.8 秒）才選畫面中最大的手（通常是舉到鏡頭前那隻）。
   不用左右手標籤判斷，因為翻成手背時 MediaPipe 常把左右手弄反。
   鎖定的手短暫消失時，若畫面上只剩一隻離很遠的手，先當作沒偵測到，不要立刻換手 */
const HAND_JUMP=.3,HAND_KEEP=800;
let hLock={x:0,y:0,t:0};
let lastPick=-1; // 這一幀鎖定的手（畫骨架用）
function pickHand(res){
 const hs=res.multiHandLandmarks||[],nw=performance.now(),a=($('cam').videoWidth||4)/($('cam').videoHeight||3);
 if(!hs.length)return -1;
 const ctr=L=>({x:(L[0].x+L[9].x)/2*a,y:(L[0].y+L[9].y)/2}),fresh=hLock.t&&nw-hLock.t<HAND_KEEP;
 let best=-1,bv=1e9;
 hs.forEach((L,i)=>{const c=ctr(L);let v;
  if(fresh)v=Math.hypot(c.x-hLock.x,c.y-hLock.y);
  else{let x0=9,x1=-9,y0=9,y1=-9;for(const p of L){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}v=-Math.max((x1-x0)*a,y1-y0)}
  if(v<bv){bv=v;best=i}});
 if(fresh&&bv>HAND_JUMP)return -1; // 只看到別的手：當作玩家的手暫時沒偵測到
 const c=ctr(hs[best]);hLock={x:c.x,y:c.y,t:nw};return best}
/* 在鏡頭畫面上畫手部骨架：讓玩家看得到「手有被認到」，也看得出鎖定的是哪隻手。
   鎖定的手：張開綠色、握拳橘色；另一隻手畫成淡灰色，表示沒有在判斷它。
   鏡頭畫面用 object-fit:cover 會裁邊，所以座標要換算成同樣的裁切 */
const HAND_BONES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function drawHands(res,pi){
 const cv=$('handCv'),v=$('cam');if(!cv)return;
 const W=cv.clientWidth,H=cv.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
 if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 const hs=(res&&res.multiHandLandmarks)||[];if(!hs.length||!W||!H)return;
 const vw=v.videoWidth||4,vh=v.videoHeight||3,sc=Math.max(W/vw,H/vh),ox=(W-vw*sc)/2,oy=(H-vh*sc)/2;
 const P=p=>[ox+p.x*vw*sc,oy+p.y*vh*sc],lw=Math.max(1.5,Math.min(W,H)/90);
 g.lineCap='round';g.lineJoin='round';
 hs.forEach((L,i)=>{const me=i===pi,col=!me?'rgba(200,200,200,.45)':gs==='CLOSED'?'#ffa630':'#4dff8a';
  g.strokeStyle=col;g.fillStyle=col;g.lineWidth=me?lw:lw*.7;g.beginPath();
  for(const[a,b]of HAND_BONES){const A=P(L[a]),B=P(L[b]);g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1])}g.stroke();
  if(me){g.fillStyle='#fff';for(const p of L){const q=P(p);g.beginPath();g.arc(q[0],q[1],lw*.9,0,7);g.fill()}}});
}
function onHands(res){
 checkThumbs(res);
 {const nw=performance.now();thumbFeed(!!thumbOv()&&(res.multiHandLandmarks||[]).some((H,i)=>thumbsUpOf(H,res.multiHandWorldLandmarks&&res.multiHandWorldLandmarks[i],($('cam').videoWidth||4)/($('cam').videoHeight||3))),nw)}
 const pi=lastPick=pickHand(res),L=pi<0?null:res.multiHandLandmarks[pi],g=$('gstate');
 if(!L){gs='NONE';palmSide=0;fistPend=null;frameWarn='';setG('未偵測到手');waveFeed(null,null,performance.now());return}
 const a=($('cam').videoWidth||4)/($('cam').videoHeight||3),w=L[0],m=L[9];
 const cx=(w.x+m.x)/2*a,cy=(w.y+m.y)/2;let s=0;
 for(const p of L)s+=Math.hypot(p.x*a-cx,p.y-cy);
 const R=(s/L.length)/(Math.hypot((m.x-w.x)*a,m.y-w.y)||1e-6),nw=performance.now();
 const WL=res.multiHandWorldLandmarks&&res.multiHandWorldLandmarks[pi],has3D=!!(WL&&WL.length===21),FX=fingerFlex(has3D?WL:L.map(p=>({x:p.x*a,y:p.y,z:(p.z||0)*a}))),F4=(FX[1]+FX[2]+FX[3]+FX[4])/4;
 {let x0=9,x1=-9,y0=9,y1=-9;for(const p of L){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)} // 手在畫面中的位置與大小
  frameWarn=x0<.01||x1>.99||y0<.01||y1>.99?'手超出畫面':y1-y0>.75||x1-x0>.7?'手太靠近鏡頭':Math.max(x1-x0,y1-y0)<.15?'手離鏡頭太遠':''}
 waveFeed((w.x+m.x)/2,(w.y+m.y)/2,nw);Rs=Rs*.5+R*.5;
 if(calUntil){
  if(nw<calUntil){cal.push(F4);setG('校準中 請張開手掌');return}
  calUntil=0;if(cal.length>5){cal.sort((p,q)=>p-q);calF=Math.min(100,cal[cal.length>>1]);try{localStorage.setItem('moleCalF',calF.toFixed(1))}catch(e){}}cal=[];$('calBtn').textContent='已校準✓';
 }
 win.push({t:nw,r:Rs});while(win.length&&nw-win[0].t>5000)win.shift();
 if(!frameWarn)fwin.push({t:nw,f:F4});while(fwin.length&&nw-fwin[0].t>6000)fwin.shift();
 const ref=openRef(),base=flexBase(),cT=base+FD[sens],oT=base+FD[sens]*.55;
 const fistLike=has3D?F4>cT:Rs<ref*CR[sens],openLike=has3D?F4<oT:Rs>Math.min(ref*.97,ref*CR[sens]+ref*.12);
 $('rv').textContent=Math.round(F4);$('barf').style.width=Math.max(0,Math.min(100,F4/240*100))+'%'; // 上方長條：手指彎曲角度
 $('tkC').style.left=Math.min(98,cT/240*100)+'%';$('tkO').style.left=Math.min(98,oT/240*100)+'%';
 {const ax=(L[5].x-w.x)*a,ay=L[5].y-w.y,bx=(L[17].x-w.x)*a,by=L[17].y-w.y,cz=(ax*by-ay*bx)/(Math.hypot(ax,ay)*Math.hypot(bx,by)||1e-9);
  edgeOn=Math.abs(cz)<.15; // 手掌側面朝鏡頭（可能正在翻）
  if(palmSide===0){if(Math.abs(cz)>.25&&!fistLike)palmSide=Math.sign(cz)}
  else if(cz*palmSide<-.2&&gs!=='CLOSED'&&!fistLike){palmSide=-palmSide;flipT=nw;if(adv()&&playing)action('cam',sentAC,'flip')}} // 握拳時辨識常會把手心手背弄反，所以握拳中不算翻掌
 if(gs==='CLOSED'){gripMin=Math.min(gripMin,Rs);for(let i=0;i<5;i++)flexPk[i]=Math.max(flexPk[i],FX[i])}else openFlex=Math.min(openFlex,F4); // 握拳期間取最大彎曲；張開期間取最小彎曲
 const fireFist=ac=>{gs='CLOSED';gripMin=Rs;gripRef=ref;flexPk=FX.slice();flexOpenAt=openFlex;openFlex=1e9;lastCamRec=null;fistPend=null;action('cam',ac,'fist')};
 if(fistPend&&flipT>=fistPend.t)fistPend=null; // 剛剛其實是手在翻面，不是握拳
 if(gs==='OPEN'&&fistLike&&nw-flipT>300){
  if(adv()&&edgeOn&&!fistPend)fistPend={t:nw,ac:sentAC}; // 手側面朝鏡頭：先等 0.35 秒看是不是在翻掌，確定是握拳再用當初的時間判定
  else if(!fistPend||!edgeOn||nw-fistPend.t>350)fireFist(fistPend?fistPend.ac:sentAC)}
 else if(fistPend&&!fistLike)fistPend=null;
 else if(openLike&&gs!=='OPEN'){if(gs==='CLOSED'&&lastCamRec){lastCamRec.grip=Math.round(Math.max(0,1-gripMin/gripRef)*100);lastCamRec.flex=flexPk.map(Math.round);lastCamRec.flexOpen=flexOpenAt<1e8?Math.round(flexOpenAt):null}lastCamRec=null;gs='OPEN'}
 if(frameWarn)setG(''+frameWarn,'warn');else setG(gs==='CLOSED'?'握拳':gs==='OPEN'?'張開':'請張開手掌',gs==='CLOSED'?'closed':gs==='OPEN'?'open':'');
}
$('calBtn').onclick=()=>{cal=[];calUntil=performance.now()+2000;calF=null};
/* 比讚開始：在練習說明、翻掌說明、練習完成畫面對鏡頭比讚，維持 3 秒就開始。
   原本是揮手 3 秒，但手機／平板的鏡頭幀率低，手一動影像就模糊、辨識跟丟，常常失靈；比讚是靜止不動的手勢，穩定很多。
   辨識偶爾會漏掉幾幀，所以 0.6 秒內短暫沒認到只暫停進度、不歸零；每幀最多算 0.25 秒，幀率低的裝置也一樣是約 3 秒 */
const THUMB_NEED=3000,THUMB_GRACE=600;
let th={acc:0,lastT:0,okT:0};
// 選鏡頭視窗開著時不算比讚：玩家在預覽畫面裡舉手對鏡頭，不該意外開始練習
function thumbOv(){if(!$('camOv').classList.contains('hide'))return null;return !$('tutOv').classList.contains('hide')?'tutOv':!$('tutFlipOv').classList.contains('hide')&&now()-tfShownAt>1?'tutFlipOv':!$('tutDoneOv').classList.contains('hide')&&now()-tdShownAt>1?'tutDoneOv':null}
function thumbGo(){const o=thumbOv();thumbReset();if(o==='tutOv')startTutorial();else if(o==='tutFlipOv')continueTutorial();else if(o==='tutDoneOv')tdPrimary().click()}
function thumbReset(){th.acc=0;th.okT=0;thumbUI()}
function thumbUI(){document.querySelectorAll('.thumbFill').forEach(e=>e.style.width=Math.min(100,th.acc/THUMB_NEED*100)+'%');
 document.querySelectorAll('.thumbLbl').forEach(e=>e.textContent=th.acc>0?`繼續比讚… ${Math.max(0,(THUMB_NEED-th.acc)/1000).toFixed(1)} 秒`:'比讚進度')}
function thumbFeed(ok,t){
 const dt=th.lastT?Math.min(250,t-th.lastT):0;th.lastT=t;
 if(!thumbOv()){if(th.acc||th.okT)thumbReset();return}
 if(ok){if(th.okT)th.acc+=dt;th.okT=t}
 else if(th.okT&&t-th.okT>THUMB_GRACE){thumbReset();return}
 thumbUI();if(th.acc>=THUMB_NEED)thumbGo();
}
/* 結算畫面揮手撒彩帶：手的位置先經過低通濾波（約 2 Hz，濾掉 4～12 Hz 的手抖），
   每次換方向要移動畫面的 3% 以上、且距離上次換方向 0.18 秒以上；手離開畫面 0.6 秒就歸零 */
const WAVE_AMP=.03,WAVE_FC=2,WAVE_GAP=1500,WAVE_LOST=600;
let wv={lastT:0,lost:0,lastRev:0,start:0,ax:[]};
const waveAxis=()=>({f1:null,f2:null,dir:0,ext:null,mn:null,mx:null,lastRev:0});
function waveReset(){wv.lastRev=0;wv.start=0;wv.ax=[waveAxis(),waveAxis()]}
function waveFeed(x,y,t){
 if(!document.body.classList.contains('endshow')){if(wv.lastRev)waveReset();wv.lastT=t;return}
 const dt=wv.lastT?Math.min(150,t-wv.lastT):33;wv.lastT=t;
 if(x==null){if(!wv.lost)wv.lost=t;else if(t-wv.lost>WAVE_LOST)waveReset();return}
 wv.lost=0;if(wv.ax.length<2)wv.ax=[waveAxis(),waveAxis()];
 const k=1-Math.exp(-2*Math.PI*WAVE_FC*dt/1000); // 兩級低通濾波
 [x,y].forEach((v,i)=>{const A=wv.ax[i];
  if(A.f1==null){A.f1=A.f2=A.ext=A.mn=A.mx=v;return}
  A.f1+=(v-A.f1)*k;A.f2+=(A.f1-A.f2)*k;const X=A.f2;
  if(A.dir===0){A.mn=Math.min(A.mn,X);A.mx=Math.max(A.mx,X);if(A.mx-A.mn>WAVE_AMP){A.dir=X>=(A.mn+A.mx)/2?1:-1;A.ext=X}}
  else if((X-A.ext)*A.dir>0)A.ext=X; // 同方向繼續移動：更新最遠點
  else if(Math.abs(X-A.ext)>WAVE_AMP&&t-A.lastRev>180){A.dir=-A.dir;A.ext=X;A.lastRev=t;if(!wv.start||t-wv.lastRev>WAVE_GAP){wv.start=t;wv.streak=0}wv.streak=(wv.streak||0)+1;wv.lastRev=t}}); // 往回超過門檻：換方向一次
 if(wv.streak>=2&&t-wv.lastRev<800)endWaveT=performance.now(); // 揮手中：撒彩帶
}
/* 鏡頭管線：自己控制取幀，並有「看門狗」— 偵測結果停滯超過 2.5 秒就自動重建 MediaPipe */
let HD=null,busy=false,lastRes=0,lastRebuild=0,sentAC=null,lastHandsRes=null; // lastHandsRes：最近一次的手部結果，拍大頭照時用來判斷手有沒有擋到臉
function mkHands(grace){
 try{if(HD)HD.close()}catch(e){}
 HD=new Hands({locateFile:f=>`https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`});
 HD.setOptions({maxNumHands:2,modelComplexity:0,minDetectionConfidence:.4,minTrackingConfidence:.4}); // 稍微放寬，手背朝鏡頭時比較不會跟丟
 HD.onResults(r=>{lastRes=performance.now();lastHandsRes=r;try{onHands(r)}catch(e){}try{drawHands(r,lastPick)}catch(e){}});
 busy=false;lastRes=performance.now()+grace;
}
/* 手部辨識是最耗電的部分：封面、暫停、編輯器時不跑；說明畫面與結算畫面每秒 20 次；
   遊戲中只有每個握拳／翻掌拍前 1.2 秒到後 0.8 秒用每秒 30 次（時間要準），其他時間每秒 12 次 */
function camRate(){
 if(document.hidden||shown('startOv')||shown('pauseOv')||(typeof ed!=='undefined'&&ed.on))return 0;
 if(calUntil)return 30;
 if(shown('tutOv')||shown('tutFlipOv')||shown('tutDoneOv')||document.body.classList.contains('endshow')||ending)return 20;
 if(playing&&!paused){const ts=songTime(),near=t=>{const d=(ts-t)/rate;return d>-1.2&&d<.8};return chart.some(near)||flips.some(near)?30:12}
 return 12}
let camIdle=true,camResume=0;
function camLoop(){
 requestAnimationFrame(camLoop);const r=camRate(),n=performance.now();
 if(!r){if(!camIdle)try{drawHands(null,-1)}catch(e){}camIdle=true;return}if(camIdle){camIdle=false;camResume=n} // 剛恢復：給辨識一點時間，不要誤以為卡住
 if(!frameDue(camSt,r))return;const v=$('cam');if(v.readyState<2)return;
 if(n-Math.max(lastRes,camResume)>2500&&n-lastRebuild>3000){lastRebuild=n;gs='NONE';drawHands(null,-1);setG('鏡頭重新連線中…');mkHands(5000);return}
 if(busy)return;busy=true;
 sentAC=AC&&AC.state==='running'?AC.currentTime:null; // 記下這一幀送出時的音訊時間，扣掉辨識運算的延遲
 HD.send({image:v}).then(()=>{busy=false}).catch(()=>{busy=false});
}
/* 選鏡頭：電腦常裝有 OBS、Snap Camera 等虛擬攝影機，Chrome 預設可能抓到它而不是實體 webcam。
   玩家選過的鏡頭存在 localStorage.moleCam（deviceId）；沒選過時，若預設抓到虛擬攝影機就自動改用實體鏡頭 */
const VIRT_CAM=/virtual|obs|snap ?camera|manycam|xsplit|droidcam|epoccam|nvidia broadcast|camo|vcam|mmhmm|splitcam|iriun|虛擬/i;
let camStream=null,prevStream=null,camLoopOn=false;
const camVid=id=>id?{deviceId:{exact:id},width:480,height:360}:{facingMode:'user',width:480,height:360};
async function openStream(id,fallback){
 try{return await navigator.mediaDevices.getUserMedia({video:camVid(id),audio:false})}
 catch(e){if(!id||!fallback)throw e;return navigator.mediaDevices.getUserMedia({video:camVid(''),audio:false})} // 存的鏡頭被拔掉了：改用預設
}
async function listCams(){return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput')}
const stopSt=st=>{if(st)st.getTracks().forEach(t=>t.stop())};
const stDev=st=>{const t=st&&st.getVideoTracks()[0];return t?{id:t.getSettings().deviceId,label:t.label}:{}};
async function useStream(st){stopSt(camStream);camStream=st;const v=$('cam');v.srcObject=st;await v.play()}
async function startCamera(){
 try{
  if(typeof Hands==='undefined')throw 0;
  stopSt(prevStream);prevStream=null;
  let st=await openStream(localStorage.moleCam||'',true);
  if(!localStorage.moleCam&&VIRT_CAM.test(stDev(st).label)){
   const real=(await listCams()).find(d=>d.label&&!VIRT_CAM.test(d.label));
   if(real){stopSt(st);st=await openStream(real.deviceId,false)}}
  await useStream(st);$('camMsg').style.display='none';mkHands(12000);if(!camLoopOn){camLoopOn=true;camLoop()}
 }catch(e){$('camMsg').style.display='';$('camMsg').textContent='鏡頭無法使用，請改用下方按鈕或空白鍵';setG('手動模式')}
}
/* 選鏡頭視窗：列出所有鏡頭，點一下就切換並預覽。遊戲鏡頭還沒開時，另開一個暫時的預覽串流，關視窗時停掉 */
async function renderCams(){
 const box=$('camList');let cams=[];try{cams=await listCams()}catch(e){}
 const cur=stDev(camStream||prevStream).id;box.innerHTML='';
 if(!cams.length){box.textContent='找不到鏡頭，請確認鏡頭已接上';return}
 cams.forEach((d,i)=>{const b=document.createElement('button');b.className='camb'+(d.deviceId===cur?' on':'');
  b.textContent=(d.deviceId===cur?'✓ ':'')+(d.label||'鏡頭 '+(i+1))+(VIRT_CAM.test(d.label)?'（虛擬鏡頭）':'');
  b.onclick=()=>pickCam(d.deviceId);box.appendChild(b)});
}
async function pickCam(id){
 $('camTip').textContent='切換中…';
 try{
  const st=await openStream(id,false);localStorage.moleCam=id;
  if(camStream){await useStream(st);gs='NONE';$('camMsg').style.display='none'}else{stopSt(prevStream);prevStream=st}
  $('camPrev').srcObject=st;$('camPrev').play().catch(()=>{});$('camTip').textContent='看得到自己的手就可以了';
 }catch(e){$('camTip').textContent='這個鏡頭打不開，可能正被其他程式使用，請換一個試試'}
 renderCams();
}
async function openCamSel(){
 $('camOv').classList.remove('hide');$('camList').textContent='正在尋找鏡頭…';$('camTip').textContent='';
 try{
  if(!camStream&&!prevStream)prevStream=await openStream(localStorage.moleCam||'',true); // 先取得鏡頭權限，才看得到鏡頭名稱
  $('camPrev').srcObject=camStream||prevStream;$('camPrev').play().catch(()=>{});
 }catch(e){$('camTip').textContent='無法開啟鏡頭，請確認瀏覽器已允許使用鏡頭'}
 renderCams();
}
function closeCamSel(){
 $('camOv').classList.add('hide');$('camPrev').srcObject=null;
 if(window._camTried&&!camStream)startCamera(); // 遊戲鏡頭之前開失敗：用剛選的鏡頭再試一次
 else{stopSt(prevStream);prevStream=null}
}
document.querySelectorAll('.camOpen').forEach(b=>b.onclick=openCamSel);
$('camDone').onclick=closeCamSel;
if(navigator.mediaDevices)navigator.mediaDevices.addEventListener('devicechange',()=>{if(shown('camOv'))renderCams()});
/* 靈敏度：遊戲畫面的黃色方塊和設定視窗共用，兩邊顯示要一致；存起來，玩家在設定裡選好後下次不用重選 */
function setSens(v){sens=v;try{localStorage.setItem('moleSens',v)}catch(e){}
 $('sensLbl').textContent={low:'低',mid:'中',high:'高'}[v];document.querySelectorAll('.snb').forEach(b=>b.classList.toggle('on',b.dataset.s===v))}
$('sensBtn').onclick=()=>setSens({low:'mid',mid:'high',high:'low'}[sens]);
document.querySelectorAll('.snb').forEach(b=>b.onclick=()=>setSens(b.dataset.s));
{let v=null;try{v=localStorage.getItem('moleSens')}catch(e){}setSens(FD[v]?v:'mid')}
/* 設定視窗 */
$('setBtn').onclick=()=>$('setOv').classList.remove('hide');
$('setDone').onclick=()=>$('setOv').classList.add('hide');

