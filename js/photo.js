/* photo.js — 成績圖大頭照：遊戲中存幾張候選照片，結束後用臉部辨識挑一張最好看的，戴上農夫帽放進成績圖
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。
   隱私：照片只放在這支手機的記憶體裡，只會出現在玩家自己下載的成績圖上，不上傳；離開結算畫面或開始下一場就清掉。
   效能：遊戲中只「存小圖」（每張不到 1 毫秒），不做任何分析；臉部辨識等遊戲結束才載入、才執行，不跟遊戲搶效能。 */

/* 臉部辨識用 MediaPipe Face Landmarker（跟手勢辨識同一套工具），可以算出笑容、眨眼的程度。
   第一次約下載 8 MB（辨識程式約 4 MB＋模型約 4 MB），之後瀏覽器會快取。版本固定，避免 CDN 更新後行為改變 */
const PH_LIB='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0',
 PH_MODEL='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const PH_W=480,        // 候選照片的寬度（像素）：成績圖上的大頭照直徑約 200 像素，這樣就夠清楚，又省記憶體
 PH_PLAY_MAX=12,       // 遊戲中最多留幾張：超過就隨機換掉舊的，讓整場前後都有機會被選到
 PH_PLAY_GAP=4000,     // 遊戲中兩張至少隔 4 秒（毫秒）：連續幾拍的表情差不多，不用每拍都存
 PH_LIKE_MAX=6,        // 結算畫面比讚時最多再存幾張
 PH_LIKE_GAP=1200,
 PH_DELAY=450;         // 抓到後等 0.45 秒再拍：玩家看到「完美！」才會笑出來，剛握拳那一刻表情通常很用力
let phC=[],phLastT=0,phPlayN=0,phLikeN=0,phRank=[],phCur=null,phUser=false,phOff=false,phJob=0,phFL=null,phBusy=false;

/* 抓到老鼠（完美或不錯）後拍一張。只在正式遊戲、用鏡頭手勢時拍：按鈕或空白鍵玩的人通常沒對著鏡頭 */
function phOnHit(k,src){
 if(tut||src!=='cam'||(k!=='P'&&k!=='G'))return;
 const n=performance.now();if(n-phLastT<PH_PLAY_GAP)return;phLastT=n;const job=phJob;
 setTimeout(()=>{if(job===phJob&&playing)phSnap(k==='P'?'perfect':'good')},PH_DELAY); // 這裡不是判斷拍點，用 setTimeout 沒關係
}
/* 結算畫面比讚：最自然的拍照姿勢。拍完馬上分析，比原本那張好看就換上 */
function phOnLike(){
 const n=performance.now();if(phLikeN>=PH_LIKE_MAX||n-phLastT<PH_LIKE_GAP)return;phLastT=n;
 if(phSnap('like')){phLikeN++;phAnalyze()}
}
function phSnap(why){
 const v=$('cam');if(!camStream||v.readyState<2||!v.videoWidth)return false;
 const s=Math.min(1,PH_W/v.videoWidth),c=document.createElement('canvas');c.width=Math.round(v.videoWidth*s);c.height=Math.round(v.videoHeight*s);
 c.getContext('2d').drawImage(v,0,0,c.width,c.height);
 // 記下當下手的範圍：握拳時手常擋在臉前面，之後用來排除這種照片
 const hands=((lastHandsRes&&lastHandsRes.multiHandLandmarks)||[]).map(L=>{let x0=1,x1=0,y0=1,y1=0;for(const p of L){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}return [x0,y0,x1,y1]});
 const it={c,why,hands,sc:null,f:null};
 if(why==='like')phC.push(it);
 else if(phPlayN<PH_PLAY_MAX){phC.push(it);phPlayN++}
 else{const play=phC.filter(x=>x.why!=='like'&&x.sc==null);if(!play.length)return false;phC[phC.indexOf(play[Math.floor(Math.random()*play.length)])]=it} // 已滿：隨機換掉一張
 return true}

/* 臉部辨識放在背景執行緒（Web Worker）裡跑，原因：
   1. 手勢辨識用的是舊版 MediaPipe，它佔用了全域變數 Module；新版臉部辨識載入時會讀取並清掉這個變數，兩個放在一起會互相弄壞。
      Worker 有自己獨立的環境，不會互相干擾。
   2. 分析照片時不佔用畫面的執行緒，結算的彩帶動畫不會卡。 */
let phFail=false;
function phLoad(){
 if(phFL)return phFL;
 const code=`importScripts('${PH_LIB}/vision_bundle.js');let fl=null;
const ready=(async()=>{const fs=await Vision.FilesetResolver.forVisionTasks('${PH_LIB}/wasm');
 fl=await Vision.FaceLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:'${PH_MODEL}',delegate:'CPU'},runningMode:'IMAGE',numFaces:1,outputFaceBlendshapes:true})})();
onmessage=async e=>{const {id,bmp}=e.data;try{await ready;const r=fl.detect(bmp);
 postMessage({id,r:{faceLandmarks:(r.faceLandmarks||[]).map(L=>L.map(p=>({x:p.x,y:p.y}))),faceBlendshapes:(r.faceBlendshapes||[]).map(b=>({categories:b.categories.map(c=>({categoryName:c.categoryName,score:c.score}))}))}})}
 catch(err){postMessage({id,err:String(err&&err.message||err)})}finally{try{bmp.close()}catch(_){}}};`;
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'})),w=new Worker(url),wait={};let seq=0;
 w.onmessage=e=>{const q=wait[e.data.id];if(!q)return;delete wait[e.data.id];e.data.err?q[1](new Error(e.data.err)):q[0](e.data.r)};
 w.onerror=e=>{for(const k in wait){wait[k][1](new Error('Worker 載入失敗'));delete wait[k]}};
 phFL={detect:async c=>{const bmp=await createImageBitmap(c);return new Promise((ok,no)=>{const id=++seq;wait[id]=[ok,no];w.postMessage({id,bmp},[bmp])})}};
 return phFL}

/* 分析還沒分析過的候選照片。載入失敗（網路太慢、瀏覽器太舊）就放棄，成績圖維持原本的評價圓圈，不重試以免一直耗電 */
async function phAnalyze(){
 if(phFail||phBusy||!phC.some(x=>x.sc==null))return;phBusy=true;const job=phJob;
 try{
  const FL=phLoad();
  for(const it of phC){if(job!==phJob)return;if(it.sc!=null)continue;
   phScore(it,await FL.detect(it.c))}
  if(job!==phJob)return;
  phRank=phC.filter(x=>x.sc>0).sort((a,b)=>b.sc-a.sc);
  const keep=phUser&&phRank.includes(phCur);if(!keep)phCur=phRank[0]||null; // 玩家自己換過照片：之後比讚拍到更好的也不自動換，尊重玩家的選擇
  phRefresh();
 }catch(e){phFail=true;console.info('大頭照：臉部辨識無法使用，成績圖維持原樣',e)}
 finally{phBusy=false;if(!phFail&&job===phJob&&phC.some(x=>x.sc==null))phAnalyze()} // 分析途中又比讚拍了新的：接著分析
}

/* 照片評分：笑容最重要，其次眼睛張開、清楚、臉在中間、沒被手擋住 */
function phScore(it,res){
 it.sc=-1;const L=res.faceLandmarks&&res.faceLandmarks[0];if(!L)return;
 const bs={};((res.faceBlendshapes&&res.faceBlendshapes[0]&&res.faceBlendshapes[0].categories)||[]).forEach(c=>bs[c.categoryName]=c.score);
 const W=it.c.width,H=it.c.height;let x0=1,x1=0,y0=1,y1=0;for(const p of L){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
 const fw=x1-x0,fh=y1-y0;if(fw*W<50)return; // 臉太小（離鏡頭太遠），放大後會很糊
 let occ=0;for(const[a,b,c,d]of it.hands){const ox=Math.max(0,Math.min(x1,c)-Math.max(x0,a)),oy=Math.max(0,Math.min(y1,d)-Math.max(y0,b));occ=Math.max(occ,ox*oy/(fw*fh))}
 if(occ>.3)return; // 手擋住臉三成以上：不要
 const smile=((bs.mouthSmileLeft||0)+(bs.mouthSmileRight||0))/2,blink=Math.max(bs.eyeBlinkLeft||0,bs.eyeBlinkRight||0);
 const {sharp,lum}=phPix(it.c,x0*W,y0*H,fw*W,fh*H);
 const off=Math.hypot((x0+x1)/2-.5,(y0+y1)/2-.45);
 it.sc=3+smile*3+(1-blink)*1.5+Math.min(1,sharp/120)*1.5+Math.min(1,fw/.3)-off*2-occ*4-Math.abs(Math.atan2(L[263].y*H-L[33].y*H,L[263].x*W-L[33].x*W))*1.5-(lum<60?(60-lum)/30:lum>215?(lum-215)/30:0)+(it.why==='like'?.3:it.why==='perfect'?.1:0);
 /* 記下裁切與戴帽子要用的位置（像素）：額頭上緣 10、下巴 152、臉頰兩側 234／454、兩眼外角 33／263 */
 const P=i=>({x:L[i].x*W,y:L[i].y*H});
 it.f={top:P(10),chin:P(152),l:P(234),r:P(454),el:P(33),er:P(263)};
}
/* 臉部範圍的清晰度（拉普拉斯變異數，越大越清楚）與平均亮度：縮成 64×64 灰階再算，很快 */
function phPix(c,x,y,w,h){
 const N=64,t=document.createElement('canvas');t.width=t.height=N;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(c,x,y,w,h,0,0,N,N);
 const d=g.getImageData(0,0,N,N).data,G=new Float32Array(N*N);let sum=0;for(let i=0;i<N*N;i++){G[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114;sum+=G[i]}
 let m=0,m2=0,k=0;for(let yy=1;yy<N-1;yy++)for(let xx=1;xx<N-1;xx++){const i=yy*N+xx,v=4*G[i]-G[i-1]-G[i+1]-G[i-N]-G[i+N];m+=v;m2+=v*v;k++}
 m/=k;return {sharp:m2/k-m*m,lum:sum/(N*N)}}

/* 成績圖上畫大頭照（取代評價圓圈）。照片左右鏡像，跟玩家在鏡頭畫面看到的自己一樣。沒有照片時回傳 false */
function phDraw(c,cx,cy,r){
 const it=!phOff&&phCur;if(!it||!it.f)return false;const f=it.f,W=it.c.width;
 const mx=p=>({x:W-p.x,y:p.y}),top=mx(f.top),chin=mx(f.chin),el=mx(f.el),er=mx(f.er); // 換成鏡像後的座標
 const fh=Math.hypot(chin.x-top.x,chin.y-top.y),fwd=Math.hypot(f.r.x-f.l.x,f.r.y-f.l.y),S=fh*1.8,k=2*r/S;
 const ccx=(top.x+chin.x)/2,ccy=(top.y+chin.y)/2-fh*.1; // 臉放在圓的中間偏下一點，頭頂留位置給帽子
 c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.closePath();c.fillStyle='#ffe9c4';c.fill();c.clip();
 c.translate(cx,cy);c.scale(k,k);c.translate(-ccx,-ccy);c.translate(W,0);c.scale(-1,1);c.drawImage(it.c,0,0);c.restore();
 c.beginPath();c.arc(cx,cy,r,0,TAU);c.lineWidth=6;c.strokeStyle='#7a4a22';c.stroke();
 // 戴上農夫帽：帽簷放在額頭上緣、跟著頭的傾斜角度轉，帽頂可以超出圓框，看起來像真的戴著
 const ang=Math.atan2(el.y-er.y,el.x-er.x)+(el.x<er.x?Math.PI:0),u={x:(top.x-chin.x)/fh,y:(top.y-chin.y)/fh};
 const hx=cx+(top.x-u.x*fh*.03-ccx)*k,hy=cy+(top.y-u.y*fh*.03-ccy)*k; // 帽簷壓在額頭上緣稍微往下，蓋住頭髮才像戴著，不會浮在頭上
 drawStrawHat(c,hx,hy,fwd*1.8*k,ang);
 return true}
/* 草帽：先畫整片帽簷，再畫帽頂（蓋住後半圈帽簷），最後補上前半圈帽簷，看起來有立體感 */
function drawStrawHat(c,x,y,w,ang){
 const ry=w*.15,ln='#9c6a24';c.save();c.translate(x,y);c.rotate(ang);c.lineWidth=Math.max(2,w*.018);c.lineJoin='round';
 const brim=half=>{c.beginPath();if(half)c.ellipse(0,0,w/2,ry,0,0,Math.PI);else c.ellipse(0,0,w/2,ry,0,0,TAU);c.fillStyle='#f2c35a';c.fill();c.strokeStyle=ln;c.stroke();
  c.save();c.clip();c.strokeStyle='rgba(176,122,40,.45)';c.lineWidth=Math.max(1,w*.008);for(const s of [.62,.8])
   {c.beginPath();c.ellipse(0,0,w/2*s,ry*s,0,half?0:0,half?Math.PI:TAU);c.stroke()}c.restore()};
 brim(false);
 const cw=w*.27,ch=w*.28;c.beginPath();c.moveTo(-cw,0);c.bezierCurveTo(-cw*1.02,-ch*.75,-cw*.75,-ch,0,-ch);c.bezierCurveTo(cw*.75,-ch,cw*1.02,-ch*.75,cw,0);c.closePath();
 const g=c.createLinearGradient(0,-ch,0,0);g.addColorStop(0,'#fbe08e');g.addColorStop(1,'#eab64b');c.fillStyle=g;c.fill();c.strokeStyle=ln;c.stroke();
 c.save();c.clip();c.fillStyle='#d9452b';c.fillRect(-cw*1.1,-ch*.32,cw*2.2,ch*.2); // 紅色帽帶
 c.strokeStyle='rgba(176,122,40,.35)';c.lineWidth=Math.max(1,w*.007);for(let i=1;i<4;i++){c.beginPath();c.moveTo(-cw*1.1,-ch*(.32+i*.17));c.lineTo(cw*1.1,-ch*(.32+i*.17));c.stroke()}c.restore();
 brim(true);c.restore()}

/* 結算畫面的照片按鈕：有照片才顯示；只有一張可選時不顯示「換一張」 */
function phUI(){
 const has=phRank.length>0;$('phSwap').style.display=has&&!phOff&&phRank.length>1?'':'none';
 $('phToggle').style.display=has?'':'none';$('phToggle').textContent=phOff?'🙂 放上照片':'🙈 不要照片'}
function phRefresh(){
 phUI();if(!document.body.classList.contains('ended'))return;
 resultCv=makeResultCanvas();$('endImg').src=resultCv.toDataURL('image/png');prepResultFile();
 if(!$('saveOv').classList.contains('hide'))$('saveImg').src=$('endImg').src}
$('phSwap').onclick=()=>{const top=phRank.slice(0,3);if(top.length<2)return;phUser=true;phCur=top[(top.indexOf(phCur)+1)%top.length];phRefresh()};
$('phToggle').onclick=()=>{phOff=!phOff;phRefresh()};
/* 開始新的一場、或離開結算畫面時清掉照片。phJob 讓還在跑的分析知道已經過期，不要再更新成績圖 */
function phReset(){phJob++;phC=[];phRank=[];phCur=null;phUser=false;phOff=false;phLastT=0;phPlayN=phLikeN=0;phUI()}
phUI();
