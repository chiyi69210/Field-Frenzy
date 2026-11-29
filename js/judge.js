/* judge.js — 模組 3：判定引擎、數據紀錄與計分
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 模組 3：判定引擎 ===== */
let farmer={sw:-9,fall:-9},mole={st:'dance',t:-9,i:0},floats=[];
const now=()=>performance.now()/1000;
/* 難度：判定寬容度（秒）。普通＝原設定；容易＝加大 */
const DIFF={normal:{P:.09,G:.19},easy:{P:.22,G:.45}},JTXT={P:'完美！',G:'不錯！',M:'加油！'};let diff='normal';
try{const d=localStorage.getItem('moleDiff');if(DIFF[d])diff=d}catch(e){}
function setDiff(d){diff=d;try{localStorage.setItem('moleDiff',d)}catch(e){}document.querySelectorAll('.dfb').forEach(b=>b.classList.toggle('on',b.dataset.d===d))}
document.querySelectorAll('.dfb').forEach(b=>b.onclick=()=>setDiff(b.dataset.d));setDiff(diff);
const SPD={'0.8':'慢速 0.8×','1':'正常 1×','1.5':'快速 1.5×'};
try{const r=localStorage.getItem('moleSpeed');if(SPD[r])rate=+r}catch(e){}
function setRate(r){if(playing)return;rate=+r;try{localStorage.setItem('moleSpeed',String(rate))}catch(e){}document.querySelectorAll('.spb').forEach(b=>b.classList.toggle('on',+b.dataset.s===rate))}
document.querySelectorAll('.spb').forEach(b=>b.onclick=()=>setRate(b.dataset.s));setRate(rate);
/* ===== 數據紀錄與計分 =====
   每一拍記下「動作時間 − 目標時間」（實際秒數）。節拍分與難度無關：
   每拍依校正後誤差連續給分，0 毫秒 = 100 分、約 150 毫秒 = 50 分，沒動作 = 0 分，取全部拍的平均（0–100）。 */
const SIG=.127,ptsOf=e=>e==null?0:Math.round(100*Math.exp(-e*e/(2*SIG*SIG)));
const TUT_N=12,TUT_WARM=2; // 練習關：12 組（前 2 組暖身不計），約 55 秒
/* 進階練習：一次學兩個動作太難，先只練「8 握拳」TUT_FO 組，空一組（節拍器照常）讓畫面提示「4 翻掌、8 握拳」，之後才加入翻掌 */
const TUT_FO=4;
const tutChart=()=>Array.from({length:TUT_N},(_,m)=>.5+(8*(m+(adv()&&m>=TUT_FO?1:0))+7)*BEAT_P);
let tut=false,recs=[],extras=[],tutRecs=[],tutExtras=[],sess=null,calOff=0,hasCal=false;
try{const v=localStorage.getItem('moleLat');if(v!==null&&isFinite(+v)){calOff=+v;hasCal=true}}catch(e){}
const median=a=>{if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sdv=a=>{if(a.length<2)return null;const m=avg(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/(a.length-1))};
const phaseOf=i=>tut?(i<TUT_WARM?'暖身':'練習'):'正式';
/* 進階玩法：每組第 4 拍把手掌翻面（手心↔手背），第 8 拍照樣握拳，所以每隔一組會變成「手背朝鏡頭握拳」 */
let mode='basic',flips=[],fjudged=[],calOffFlip=null;
try{if(localStorage.getItem('moleMode')==='adv')mode='adv';const v=localStorage.getItem('moleLatFlip');if(v!==null&&isFinite(+v))calOffFlip=+v}catch(e){}
const adv=()=>mode==='adv';
const RULES={basic:'跟著節拍數 1～8，<b style="color:#d9531a">第 8 拍「噠」</b>時握拳抓鼠！<br>先練習一次，再跟著音樂玩',adv:'<b style="color:#3a8fd9">第 4 拍「噠」翻手掌</b>，<b style="color:#d9531a">第 8 拍「噠」握拳</b>！<br>先練習一次，再跟著音樂玩'};
function setMode(m){mode=m;try{localStorage.setItem('moleMode',m)}catch(e){}document.querySelectorAll('.mdb').forEach(b=>b.classList.toggle('on',b.dataset.m===m));$('rules').innerHTML=RULES[m]}
const uAt=i=>(tut||chartKind==='embed')?BEAT_P:(chart.length>1?(i>0?chart[i]-chart[i-1]:chart[1]-chart[0]):4.2)/8;
function makeFlips(){flips=adv()?chart.map((t,i)=>tut&&i<TUT_FO?NaN:t-4*uAt(i)):[];fjudged=flips.map(t=>isNaN(t))} // 練習關前幾組只握拳：沒有翻掌拍（NaN，並標成已判定）
const flipShown=()=>adv()&&!(tut&&playing&&chart.length>TUT_FO&&songTime()<=chart[TUT_FO-1]+.3); // 進階練習只握拳的那幾組，輪軸上先不標「翻掌」，免得混淆
setMode(mode);document.querySelectorAll('.mdb').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
function tutOff(kind){const v=tutRecs.filter(r=>r.raw!=null&&(r.kind||'握拳')===kind).map(r=>r.raw);return v.length>=2?median(v):kind==='翻掌'&&calOffFlip!=null?calOffFlip:hasCal?calOff:0} // 練習中邊做邊調整
const curOff=(kind='握拳')=>tut?tutOff(kind):kind==='翻掌'&&calOffFlip!=null?calOffFlip:calOff;
function updScore(){if(tut)return;const o=score;score=recs.length?Math.round(recs.reduce((a,r)=>a+r.pts,0)/recs.length):0;if(score!==o)fx.popT=now()}
function result(k,whiff,e,kind){
 const n=now(),fl=kind==='翻掌';let txt=JTXT[k];
 if(tut)txt=e==null?(whiff?'還沒到喔':'沒偵測到'):Math.abs(e)<=.1?'剛好！':e<0?'早了一點':'晚了一點';
 if(k==='M'){combo=0;if(!whiff)cnt.M++;if(!fl){farmer.fall=n;mole={st:'run',t:n}}floats.push({s:txt,k:'M',t:n,sub:fl?'翻掌':null});bursts.push({k:'M',t:n});sfx('M');if(!whiff||tut)hitFx('M',MX,MY,fl)}
 else{combo++;maxCombo=Math.max(maxCombo,combo);cnt[k]++;if(!fl){farmer.sw=n;mole={st:k==='P'?'caught':'good',t:n}}
  floats.push({s:txt,k,t:n,cb:combo,sub:fl?'翻掌 🔄':null});bursts.push({k,t:n});sfx(k);hitFx(k,MX,MY,fl);fx.cbT=n}
 updScore();
}
function missBeat(i,kind='握拳'){const T=kind==='翻掌'?flips:chart,r={ph:phaseOf(i),kind,n:i+1,target:T[i],resp:null,raw:null,e:null,k:'漏',pts:0,src:null,grip:null};(tut?tutRecs:recs).push(r);result('M',false,null,kind)}
let lastAct=-9;
function action(src,atAC,want){ // want：'fist'＝鏡頭握拳、'flip'＝鏡頭翻掌；按鈕與空白鍵不分，對最近的一拍
 if(!playing||paused)return;const nw=now();if(nw-lastAct<.18)return;lastAct=nw; // 防止手勢抖動造成連續觸發
 src=src||'btn';const ts=atAC!=null&&atAC>t0-1?(atAC-t0)*rate:songTime();
 if(rec){recList.push(ts.toFixed(2));$('recbox').value=`const BEAT7_TIMESTAMPS = [${recList.join(', ')}];`;farmer.sw=nw;floats.push({s:'REC',c:'#0ff',t:nw});return}
 const C=[];if(want!=='flip')chart.forEach((t,i)=>{if(!judged[i])C.push({t,i,kind:'握拳'})});if(want!=='fist')flips.forEach((t,i)=>{if(!fjudged[i])C.push({t,i,kind:'翻掌'})});
 let B=null,bd=9;for(const q of C){const d=Math.abs(ts-curOff(q.kind)*rate-q.t);if(d<bd){bd=d;B=q}}bd/=rate; // 扣掉時間校正後比較，換算成實際秒數
 if(B&&bd<=.6){ // 離某拍不遠：這一次動作就算在那一拍上
  (B.kind==='翻掌'?fjudged:judged)[B.i]=true;const off=curOff(B.kind),raw=(ts-B.t)/rate,e=raw-off,k=bd<=DIFF[diff].P?'P':bd<=DIFF[diff].G?'G':'M';
  const r={ph:phaseOf(B.i),kind:B.kind,n:B.i+1,target:B.t,resp:ts,raw,e,k,pts:ptsOf(e),src,grip:null};(tut?tutRecs:recs).push(r);if(src==='cam'&&B.kind==='握拳')lastCamRec=r;
  result(k,false,e,B.kind);return}
 const x={ph:tut?'練習':'正式',kind:want==='flip'?'翻掌':'握拳',t:ts,src,grip:null};(tut?tutExtras:extras).push(x);if(src==='cam'&&want!=='flip')lastCamRec=x; // 多餘動作
 if(want==='flip')return; // 多餘的翻掌只記錄，不打斷遊戲
 result('M',true,null);
}
$('catchBtn').addEventListener('pointerdown',e=>{e.preventDefault();action('btn')});
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();if(!$('tutOv').classList.contains('hide')){startTutorial();return}if(!$('tutDoneOv').classList.contains('hide')){if(now()-tdShownAt>1)tdPrimary().click();return}action('key')}});

