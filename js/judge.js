/* judge.js — 模組 3：判定引擎、數據紀錄與計分
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 模組 3：判定引擎 ===== */
let farmer={sw:-9,fall:-9},mole={st:'dance',t:-9,i:0},floats=[];
const now=()=>performance.now()/1000;
/* 難度：判定寬容度（秒），只決定畫面上的「完美／不錯／加油」，不影響節拍分（見 ptsOf）。
   2026-12 放寬：普通 P .09→.12、G .19→.25（小幅）；容易 P .22→.32、G .45→.55（大幅，讓病人多得到正向回饋）。
   G 要小於 action() 的 .6 秒吸附範圍，否則容易模式幾乎不會出現「加油」以外的落差判斷。
   練習關也用同一組（依玩家選的難度）判定「剛好／早了／晚了」，見 result()。 */
const DIFF={normal:{P:.12,G:.25},easy:{P:.32,G:.55}},JTXT={P:'完美！',G:'不錯！',M:'加油！'};let diff='normal';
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
/* 進階練習：一次學兩個動作太難，分兩段。第 1 段只練「8 握拳」TUT_FO 組（含暖身）；
   停下來顯示翻掌說明，第 2 段再練「4 翻掌、8 握拳」TUT_N−TUT_FO 組。兩段次數分開計，合計仍是 TUT_N 組。
   tutPh：0＝基本練習（一段）、1＝進階第 1 段、2＝進階第 2 段；tutBase＝這一段之前已練的組數（紀錄的組號接續下去） */
const TUT_FO=4;
let tutPh=0,tutBase=0;
const tutLen=()=>tutPh===1?TUT_FO:tutPh===2?TUT_N-TUT_FO:TUT_N; // 這一段要練幾組
const tutChart=()=>Array.from({length:tutLen()},(_,m)=>.5+(8*m+7)*BEAT_P);
let tut=false,recs=[],extras=[],tutRecs=[],tutExtras=[],sess=null,calOff=0,hasCal=false;
try{const v=localStorage.getItem('moleLat');if(v!==null&&isFinite(+v)){calOff=+v;hasCal=true}}catch(e){}
const median=a=>{if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sdv=a=>{if(a.length<2)return null;const m=avg(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/(a.length-1))};
const phaseOf=i=>tut?(tutBase+i<TUT_WARM?'暖身':'練習'):'正式';
const grpNo=i=>(tut?tutBase:0)+i+1; // 紀錄上的組號：進階第 2 段接著第 1 段往下編
/* 進階玩法：每組第 4 拍把手掌翻面（手心↔手背），第 8 拍照樣握拳，所以每隔一組會變成「手背朝鏡頭握拳」 */
let mode='basic',flips=[],fjudged=[],calOffFlip=null;
try{if(localStorage.getItem('moleMode')==='adv')mode='adv';const v=localStorage.getItem('moleLatFlip');if(v!==null&&isFinite(+v))calOffFlip=+v}catch(e){}
const adv=()=>mode==='adv';
const RULES={basic:'🎵 跟著音樂，依序數 1 到 8<br>數到第 8 拍「噠」時<br><b style="color:#d9531a">握緊拳頭</b>抓老鼠！<br>👉 先練習一次，再正式開始',adv:'🎵 跟著音樂，依序數 1 到 8<br>第 4 拍「噠」：<b style="color:#3a8fd9">翻手掌</b><br>第 8 拍「噠」：<b style="color:#d9531a">握緊拳頭</b><br>👉 先練習一次，再正式開始'};
function setMode(m){mode=m;try{localStorage.setItem('moleMode',m)}catch(e){}document.querySelectorAll('.mdb').forEach(b=>b.classList.toggle('on',b.dataset.m===m));$('rules').innerHTML=RULES[m]}
const uAt=i=>(tut||chartKind==='embed')?BEAT_P:(chart.length>1?(i>0?chart[i]-chart[i-1]:chart[1]-chart[0]):4.2)/8;
function makeFlips(){flips=adv()?chart.map((t,i)=>tut&&tutPh===1?NaN:t-4*uAt(i)):[];fjudged=flips.map(t=>isNaN(t))} // 進階第 1 段只握拳：沒有翻掌拍（NaN，並標成已判定）
const flipShown=()=>adv()&&!(tut&&tutPh===1); // 進階練習只握拳的那幾組，輪軸上先不標「翻掌」，免得混淆
setMode(mode);document.querySelectorAll('.mdb').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
function tutOff(kind){const v=tutRecs.filter(r=>r.raw!=null&&(r.kind||'握拳')===kind).map(r=>r.raw);return v.length>=2?median(v):kind==='翻掌'&&calOffFlip!=null?calOffFlip:hasCal?calOff:0} // 練習中邊做邊調整
const curOff=(kind='握拳')=>tut?tutOff(kind):kind==='翻掌'&&calOffFlip!=null?calOffFlip:calOff;
function updScore(){if(tut)return;const o=score;score=recs.length?Math.round(recs.reduce((a,r)=>a+r.pts,0)/recs.length):0;if(score!==o)fx.popT=now()}
function result(k,whiff,e,kind){
 const n=now(),fl=kind==='翻掌';let txt=JTXT[k];
 if(tut)txt=e==null?(whiff?'還沒到喔':'沒偵測到'):k==='P'?'剛好！':e<0?'早了一點':'晚了一點';
 if(k==='M'){combo=0;if(!whiff)cnt.M++;if(!fl){farmer.fall=n;mole={st:'run',t:n}}floats.push({s:txt,k:'M',t:n,sub:fl?'翻掌':null});bursts.push({k:'M',t:n});sfx('M');if(!whiff||tut)hitFx('M',MX,MY,fl)}
 else{combo++;maxCombo=Math.max(maxCombo,combo);cnt[k]++;if(!fl){farmer.sw=n;mole={st:k==='P'?'caught':'good',t:n}}
  floats.push({s:txt,k,t:n,cb:combo,sub:fl?'翻掌 🔄':null});bursts.push({k,t:n});sfx(k);hitFx(k,MX,MY,fl);fx.cbT=n}
 updScore();
}
function missBeat(i,kind='握拳'){const T=kind==='翻掌'?flips:chart,r={ph:phaseOf(i),kind,n:grpNo(i),target:T[i],resp:null,raw:null,e:null,k:'漏',pts:0,src:null,grip:null};(tut?tutRecs:recs).push(r);result('M',false,null,kind)}
let lastAct=-9;
function action(src,atAC,want){ // want：'fist'＝鏡頭握拳、'flip'＝鏡頭翻掌；按鈕與空白鍵不分，對最近的一拍
 if(!playing||paused)return;const nw=now();if(nw-lastAct<.18)return;lastAct=nw; // 防止手勢抖動造成連續觸發
 src=src||'btn';const ts=atAC!=null&&atAC>t0-1?(atAC-t0)*rate:songTime();
 if(rec){recList.push(ts.toFixed(2));$('recbox').value=`const BEAT7_TIMESTAMPS = [${recList.join(', ')}];`;farmer.sw=nw;floats.push({s:'REC',c:'#0ff',t:nw});return}
 const C=[];if(want!=='flip')chart.forEach((t,i)=>{if(!judged[i])C.push({t,i,kind:'握拳'})});if(want!=='fist')flips.forEach((t,i)=>{if(!fjudged[i])C.push({t,i,kind:'翻掌'})});
 let B=null,bd=9;for(const q of C){const d=Math.abs(ts-curOff(q.kind)*rate-q.t);if(d<bd){bd=d;B=q}}bd/=rate; // 扣掉時間校正後比較，換算成實際秒數
 if(B&&bd<=.6){ // 離某拍不遠：這一次動作就算在那一拍上
  (B.kind==='翻掌'?fjudged:judged)[B.i]=true;const off=curOff(B.kind),raw=(ts-B.t)/rate,e=raw-off,k=bd<=DIFF[diff].P?'P':bd<=DIFF[diff].G?'G':'M';
  const r={ph:phaseOf(B.i),kind:B.kind,n:grpNo(B.i),target:B.t,resp:ts,raw,e,k,pts:ptsOf(e),src,grip:null};(tut?tutRecs:recs).push(r);if(src==='cam'&&B.kind==='握拳')lastCamRec=r;
  result(k,false,e,B.kind);phOnHit(k,src);return} // phOnHit：抓到後拍一張大頭照候選（photo.js）
 const x={ph:tut?'練習':'正式',kind:want==='flip'?'翻掌':'握拳',t:ts,src,grip:null};(tut?tutExtras:extras).push(x);if(src==='cam'&&want!=='flip')lastCamRec=x; // 多餘動作
 if(want==='flip')return; // 多餘的翻掌只記錄，不打斷遊戲
 result('M',true,null);
}
$('catchBtn').addEventListener('pointerdown',e=>{e.preventDefault();action('btn')});
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();if(!$('tutOv').classList.contains('hide')){startTutorial();return}if(!$('tutFlipOv').classList.contains('hide')){if(now()-tfShownAt>1)continueTutorial();return}if(!$('tutDoneOv').classList.contains('hide')){if(now()-tdShownAt>1)tdPrimary().click();return}action('key')}});

