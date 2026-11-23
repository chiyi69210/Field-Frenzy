/* core.js — 全域變數、譜面資料（拍點時間表）
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 全域與譜面 ===== */
const $=id=>document.getElementById(id);
const BEAT7_SPEC=[4.20,8.40,12.60,16.80,21.00,25.20,29.40,33.60,37.80,42.00,46.20,50.40,54.60,58.80,63.00,65.10,70.35,75.60,85.20,88.70,92.20,95.70]; // 規格書範例
const BEAT_P=.7495,BEAT_O=.63,BEAT_FIRST=BEAT_O+16*BEAT_P; // 內建音樂 Morning on the Porch：約 80 BPM、4/4；前奏 4 小節（0～12.6 秒）不數拍，第 17 拍（12.62 秒）開始數 1
const BEAT7_EMBED=[17.87, 23.86, 29.86, 35.86, 41.85, 47.85, 53.84, 59.84, 65.84, 71.83, 77.83, 83.82, 89.82, 95.82, 101.81, 107.81, 113.8, 119.8, 125.8, 131.79, 137.79, 143.78, 149.78, 155.78, 161.77, 167.77]; // 每 8 拍一組，數 1~8，第 8 拍握拳；共 26 次，可用譜面編輯器修正
const BEAT7_SYNTH=Array.from({length:20},(_,k)=>4.2*(k+1)); // 備用合成音樂：100 BPM
let AC,buf=null,chartKind='synth',t0=0,playing=false,chart=[],judged=[],score=0,combo=0,maxCombo=0,cnt={P:0,G:0,M:0},rec=false,recList=[],file=null;
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){} // iPhone：靜音開關打開時，節拍器和音樂照樣出聲
/* 音量：音樂、節拍器、音效三條各自的總音量（0～1，滑桿的百分比），存在 moleVol。
   每個 AudioContext 各建一組總音量節點；回首頁時 AC 會被關掉重建，所以要跟著 AC 重新建立 */
const VOL={music:1,metro:1,sfx:1};
try{const v=JSON.parse(localStorage.getItem('moleVol')||'{}');for(const k in VOL)if(isFinite(v[k])&&v[k]>=0&&v[k]<=1)VOL[k]=+v[k]}catch(e){}
const volGain=v=>v*v; // 耳朵對音量的感覺接近對數，用平方讓滑桿中段的變化比較平均
let busAC=null,BUS={};
function bus(k){if(busAC!==AC){busAC=AC;BUS={}}if(!BUS[k]){const g=AC.createGain();g.gain.value=volGain(VOL[k]);g.connect(AC.destination);BUS[k]=g}return BUS[k]}
const GAIN=(k='sfx')=>{const g=AC.createGain();g.connect(bus(k));return g};
const ensureAC=()=>{if(!AC||AC.state==='closed')AC=new (window.AudioContext||window.webkitAudioContext)();return AC};
const chartKey=()=>chartKind==='embed'?'embed:porch80x8':chartKind==='custom'?'c:'+(file?file.name+file.size:'mole'):'synth';
const defChart=()=>(chartKind==='embed'?BEAT7_EMBED:chartKind==='custom'?BEAT7_SPEC:BEAT7_SYNTH).slice();
function savedChart(){try{const s=localStorage.getItem('molechart:'+chartKey());if(s){const a=JSON.parse(s);if(Array.isArray(a)&&a.length)return a}}catch(e){}return null}
const getChart=()=>savedChart()||defChart();
let rate=1; // 遊戲速度倍率（0.8／1／1.5）
const songTime=()=>(AC.currentTime-t0)*rate; // 絕對時間軸：AudioContext.currentTime

