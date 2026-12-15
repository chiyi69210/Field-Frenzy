/* flow.js — 遊戲流程與練習關（含延遲校準）
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 流程 ===== */
function resetRun(){phReset();judged=chart.map(()=>false);makeFlips();score=combo=maxCombo=0;cnt={P:0,G:0,M:0};floats=[];lastJ=0;skyT=0;bursts=[];lastCamRec=null}
/* ===== 練習關（不放音樂，只有節拍器）：熟悉規則，並量出這台裝置與這位玩家的時間偏移 ===== */
let camChk=null,tdShownAt=0,tfShownAt=0;
const camFail=()=>$('camMsg').style.display!=='none'&&/無法/.test($('camMsg').textContent);
const tdPrimary=()=>$('tdAgain').classList.contains('primary')?$('tdAgain'):$('tdGo');
setInterval(()=>{const fail=camFail();document.body.classList.toggle('camok',!!window._camTried&&!fail&&$('camMsg').style.display==='none');
 document.querySelectorAll('.thumbBox').forEach(e=>e.style.display=fail?'none':'');
 $('tutL2').textContent=fail?'按「開始練習」開始吧！':'比讚三秒開始練習吧！'; // 鏡頭不能用就無法比讚，改提示按按鈕
 $('tfL2').textContent=fail?'按「繼續練習」繼續吧！':'比讚三秒繼續練習吧！';
 document.querySelectorAll('.tAlt:not(#tutAlt):not(#tfAlt)').forEach(e=>e.innerHTML=fail?'也可以按<b>空白鍵</b>':'也可以按<b>空白鍵</b>，或對鏡頭<b>比讚 3 秒</b>');
 if(th.acc&&performance.now()-th.lastT>THUMB_GRACE)thumbReset()},300); // 辨識停住（例如鏡頭卡住）時進度不要停在半路
async function openTutorial(){
 bgmStop();thumbReset();
 ensureAC();await AC.resume();
 if(!window._camTried){window._camTried=1;startCamera()}
 $('startOv').classList.add('hide');$('tutOv').classList.remove('hide');$('tutSkip').style.display=hasCal?'':'none';
 clearInterval(camChk);camChk=setInterval(()=>{if($('tutOv').classList.contains('hide')){clearInterval(camChk);return}
  const el=$('tutCam'),fail=$('camMsg').style.display!=='none'&&/無法/.test($('camMsg').textContent);
  if(fail){el.className='tc';el.textContent='鏡頭無法使用，練習時請按畫面下方的「抓！」按鈕或空白鍵'}
  else if(gs==='NONE'){el.className='tc';el.textContent='請把手舉到鏡頭前，張開手掌'}
  else if(frameWarn){el.className='tc';el.textContent=`⚠️ ${frameWarn}：請把整隻手（含手腕）放在畫面中間，離鏡頭約 50～70 公分`}
  else{el.className='tc ok';el.textContent='✅ 看到你的手了！試著握拳、再張開'}},300);
}
async function startTutorial(){
 if(playing)return;thumbReset();
 ['tutOv','tutFlipOv','tutDoneOv','startOv','endOv'].forEach(id=>$(id).classList.add('hide'));
 ensureAC();await AC.resume();
 tut=true;tutRecs=[];tutExtras=[];tutPh=adv()?1:0;tutBase=0;runTutPart();
}
function runTutPart(){chart=tutChart();resetRun();songDur=chart[chart.length-1]+3;t0=AC.currentTime+1.5;buildClicks();playing=true;paused=false;document.body.classList.add('playing')}
/* 進階第 1 段（只握拳）練完：先停下來，顯示翻掌說明，玩家準備好再開始第 2 段 */
function showFlipIntro(){
 playing=false;document.body.classList.remove('playing');tutBase=TUT_FO;
 tfShownAt=now();thumbReset();$('tutFlipOv').classList.remove('hide');
}
async function continueTutorial(){
 if(playing||$('tutFlipOv').classList.contains('hide'))return;thumbReset();$('tutFlipOv').classList.add('hide');
 ensureAC();await AC.resume();tutPh=2;runTutPart();
}
$('tfGo').onclick=continueTutorial;$('tfBack').onclick=()=>{tut=false;goHome()};
function finishTutorial(){
 playing=false;document.body.classList.remove('playing');
 const v=tutRecs.filter(r=>r.ph==='練習'&&r.raw!=null&&r.kind!=='翻掌'),vf=tutRecs.filter(r=>r.ph==='練習'&&r.raw!=null&&r.kind==='翻掌'),ok=v.length>=6,cnt10=TUT_N-TUT_WARM;
 if(ok){calOff=Math.max(-.2,Math.min(.4,median(v.map(r=>r.raw))));hasCal=true;try{localStorage.setItem('moleLat',calOff.toFixed(3))}catch(e){}}
 if(vf.length>=4){calOffFlip=Math.max(-.2,Math.min(.6,median(vf.map(r=>r.raw))));try{localStorage.setItem('moleLatFlip',calOffFlip.toFixed(3))}catch(e){}} // 翻掌另外校正（偵測時間點和握拳不同）
 tutRecs.sort((a,b)=>a.n-b.n||a.target-b.target).forEach(r=>{if(r.raw==null)return;r.e=r.raw-(r.kind==='翻掌'&&calOffFlip!=null?calOffFlip:calOff);r.pts=ptsOf(r.e);const d=Math.abs(r.e);r.k=d<=DIFF[diff].P?'P':d<=DIFF[diff].G?'G':'M'}); // 用最終校正值重新計算練習關
 const ms=Math.round(calOff*1000);
 // 練習完成說明：先給鼓勵的一句大字，再列出測到的數值（數字放大、紅色），補充說明用小字
 $('tdT').innerHTML=ok?'做得非常好！':'再來一次<br>你一定沒問題！';
 const row=(k,n,d,u)=>`<div class="tdRow">${k}　<span class="num">${n}</span>${d!=null?` / ${d}`:''} ${u}</div>`;
 $('tdX').innerHTML=row('握拳',v.length,cnt10,'次')+(adv()?row('翻掌',vf.length,TUT_N-TUT_FO,'次'):'')
  +(ok?row('時間調整',(ms>0?'+':ms<0?'−':'')+Math.abs(ms),null,'毫秒')+'<div class="tdHint">已依照你的動作自動調整</div>'
   :'<div class="tdHint">請把整隻手放在鏡頭畫面中間<br>或改按「抓！」按鈕</div>');
 $('tdGo').textContent=ok?'▶ 開始遊戲':'直接開始遊戲';$('tdGo').style.cssText=ok?'':'background:#4fc3f7;font-size:18px;padding:10px 24px';
 $('tdAgain').textContent=ok?'再練一次':'▶ 再練一次';$('tdAgain').style.cssText=ok?'background:#8bd;font-size:18px;padding:10px 24px':'';
 const pri=ok?$('tdGo'):$('tdAgain');$('tdGo').classList.toggle('primary',ok);$('tdAgain').classList.toggle('primary',!ok);
 pri.parentNode.insertBefore(pri,$('tdT').parentNode.nextSibling);pri.insertAdjacentElement('afterend',$('tdThumb'));
 tdShownAt=now();thumbReset();
 tut=false;$('tutDoneOv').classList.remove('hide');
}
$('tutGo').onclick=startTutorial;$('tutSkip').onclick=start;$('tdGo').onclick=start;$('tdAgain').onclick=startTutorial;
$('tutBack').onclick=()=>{$('tutOv').classList.add('hide');$('startOv').classList.remove('hide');bgmPlay()};
/* 載入音樂（下載＋解碼）在手機上要 1～2 秒，這段時間畫面還沒換，玩家再點一次、按空白鍵或比讚還沒放下，
   都會再呼叫 start()，結果同時播兩份音樂。所以載入中不接受第二次開始。 */
let starting=false;
async function start(){
 if(starting||playing)return;starting=true;
 try{await startInner()}finally{starting=false}
}
async function startInner(){
 $('status').textContent='載入中…';
 ensureAC();await AC.resume();
 await loadAudio();rec=$('rec').checked&&document.body.classList.contains('dev');recList=[];$('recbox').style.display=rec?'block':'none';$('recbox').value='';
 const base=getChart(),off=+$('off').value/1000;
 chart=base.map(t=>t+off);resetRun();songDur=buf?buf.duration:Math.max(60,chart[chart.length-1]+5);
 tut=false;recs=[];extras=[];sess={date:new Date(),diff,rate,metro,sens,mode,songId:chartKind==='embed'?song.id:null,song:chartKind==='embed'?song.title:chartKind==='custom'?'自選音樂':'備用合成音樂',bpm:60/BEAT_P};
 ['startOv','endOv','tutOv','tutFlipOv','tutDoneOv'].forEach(id=>$(id).classList.add('hide'));
 if(!window._camTried){window._camTried=1;startCamera()}
 t0=AC.currentTime+1.5;buildClicks();playMusic(t0);playing=true;paused=false;document.body.classList.add('playing');
}
function flexStats(resp){const FL=resp.filter(r=>r.flex),fm=[0,1,2,3,4].map(i=>FL.length?Math.round(avg(FL.map(r=>r.flex[i]))):null),f4=FL.length?Math.round((fm[1]+fm[2]+fm[3]+fm[4])/4):null,op=FL.filter(r=>r.flexOpen!=null).map(r=>r.flexOpen);
 return {nFlex:FL.length,flex:fm,flex4:f4,flexPct:f4==null?null:Math.round(f4/260*100),flexOpen:op.length?Math.round(avg(op)):null}}
function stats(R,X){
 R=R.slice().sort((a,b)=>a.target-b.target);R.forEach((r,i)=>r.o=i+1);const tg=R.length,resp=R.filter(r=>r.e!=null),E=resp.map(r=>r.e*1000),half=Math.ceil(tg/2);
 const r0=v=>v==null?null:Math.round(v),G=resp.filter(r=>r.grip!=null).map(r=>r.grip);
 return {R,tg,nResp:resp.length,hit:R.filter(r=>r.k==='P'||r.k==='G').length,om:R.filter(r=>r.resp==null).length,ex:X.length,
  mean:r0(avg(E)),raw:r0(avg(resp.map(r=>r.raw*1000))),sd:r0(sdv(E)),mae:r0(avg(E.map(Math.abs))),
  sd1:r0(sdv(resp.filter(r=>r.o<=half).map(r=>r.e*1000))),sd2:r0(sdv(resp.filter(r=>r.o>half).map(r=>r.e*1000))),
  ...flexStats(resp),grip:r0(avg(G)),score:tg?Math.round(R.reduce((a,r)=>a+r.pts,0)/tg):0}
}
const rankOf=sc=>sc>=85?'S':sc>=70?'A':sc>=50?'B':'C';
/* 容易模式：玩家看到的最終節拍分乘上 1.5 倍（鼓勵用，上限 100，因為畫面寫「/ 100」）。
   只改「顯示」：治療師報表保留原始分數，並另列加成後的分數，避免前後比較時混淆 */
const EASY_BONUS=1.5;
const shownScore=(raw,d)=>d==='easy'?Math.min(100,Math.round(raw*EASY_BONUS)):raw;
const starsOf=sd=>sd==null?0:sd<60?5:sd<90?4:sd<130?3:sd<180?2:1;
const tempoTxt=m=>m==null?'—':Math.abs(m)<=40?'剛剛好':m<0?(m<-120?'偏早':'稍微偏早'):(m>120?'偏晚':'稍微偏晚');
let endTimer=null,resultCv=null;
