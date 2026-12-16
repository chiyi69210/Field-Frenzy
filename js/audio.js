/* audio.js — 模組 2：音樂載入、備用合成音樂、音效
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 模組 2：音訊與譜面 ===== */
async function loadAudio(){
 buf=null;chartKind='synth';
 try{
  let ab;
  if(file){ab=await file.arrayBuffer();chartKind='custom'}
  else{try{if(song.id!=='porch')throw 0;const r=await fetch('mole_chase_7beat.mp3');if(!r.ok)throw 0;ab=await r.arrayBuffer();chartKind='custom'}catch(e){const r2=await fetch('assets/music/'+song.file);if(!r2.ok)throw new Error('內建音樂讀取失敗（請用 localhost 開啟，不要直接雙擊 index.html）');ab=await r2.arrayBuffer();chartKind='embed'}}
  /* 根目錄的 mole_chase_7beat.mp3 只取代預設歌（porch）；選了其他歌就照選的播 */
 buf=await AC.decodeAudioData(ab);
 }catch(e){console.warn('音樂載入失敗，改用備用合成音樂：',e);buf=null;chartKind='synth'}
}
function noiseBuf(){const b=AC.createBuffer(1,AC.sampleRate*.3,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function synthMusic(T0){ // Fallback：方波旋律 + 白噪聲鼓點，全部以 AudioContext 時間預排
 const nb=noiseBuf(),sc=[262,294,330,392,440,392,330];
 const osc=(t,f,d,type,v)=>{const o=AC.createOscillator(),g=GAIN('music');o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);o.start(t);o.stop(t+d)};
 const noise=(t,d,v)=>{const s=AC.createBufferSource(),g=GAIN('music');s.buffer=nb;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(g);s.start(t);s.stop(t+d)};
 for(const T of BEAT7_SYNTH)for(let j=0;j<8;j++){const t=T0+(T-(7-j)*.525)/rate;
  osc(t,sc[(j+(T/4.2|0))%7]*(j===7?2:1),.25,'square',.12);
  if(j%2===0)osc(t,120,.15,'sine',.4);else noise(t,.05,.15);if(j===7)noise(t,.2,.3)}
}
let musicSrc=null;
function playMusic(T0){ // 保險：開始新的一首前先停掉上一份，任何情況下都不會疊成兩份音樂
 if(musicSrc){try{musicSrc.stop()}catch(e){}musicSrc=null}
 if(buf){const s=musicSrc=AC.createBufferSource();s.buffer=buf;s.playbackRate.value=rate;s.connect(bus('music'));s.start(T0)}else synthMusic(T0);
}
function sfx(type){const t=AC.currentTime,o=AC.createOscillator(),g=GAIN();
 if(type==='P'){o.type='square';o.frequency.setValueAtTime(988,t);o.frequency.setValueAtTime(1319,t+.07)}
 else if(type==='G'){o.type='square';o.frequency.setValueAtTime(660,t)}
 else{o.type='sawtooth';o.frequency.setValueAtTime(200,t);o.frequency.exponentialRampToValueAtTime(60,t+.3)}
 g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);o.start(t);o.stop(t+.3)}

/* ===== 音量調整視窗：音樂／節拍器／音效三條滑桿，封面與暫停畫面共用 ===== */
function setVol(k,v){VOL[k]=v;try{localStorage.setItem('moleVol',JSON.stringify(VOL))}catch(e){}
 if(AC&&busAC===AC&&BUS[k]&&AC.state!=='closed'){const g=BUS[k].gain;g.cancelScheduledValues(AC.currentTime);g.setTargetAtTime(volGain(v),AC.currentTime,.03)} // 平滑變化，避免「啪」一聲
 if(k==='music'&&typeof bgmApplyVol==='function')bgmApplyVol();}
function volUI(){document.querySelectorAll('#volOv input[type=range]').forEach(r=>{const p=Math.round(VOL[r.dataset.k]*100);r.value=p;r.nextElementSibling.textContent=p+'%'})}
function volPreview(k){ // 放開滑桿時試聽一下；暫停中不能恢復 AudioContext（會讓遊戲時間往前跑），所以不試聽
 if(paused||k==='music')return;try{ensureAC();if(AC.state!=='running')AC.resume();
  if(k==='sfx')sfx('P');else{const t=AC.currentTime+.02,o=AC.createOscillator(),g=GAIN('metro');o.type='square';o.frequency.setValueAtTime(880,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+.002);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g);o.start(t);o.stop(t+.13)}}catch(e){}}
function openVol(){volUI();$('volTip').textContent=paused?'按「繼續」後就會聽到新的音量':'';$('volOv').classList.remove('hide')}
document.querySelectorAll('.volOpen').forEach(b=>b.onclick=openVol);
$('volDone').onclick=()=>$('volOv').classList.add('hide');
document.querySelectorAll('#volOv input[type=range]').forEach(r=>{
 r.oninput=()=>{setVol(r.dataset.k,+r.value/100);r.nextElementSibling.textContent=r.value+'%'};
 r.onchange=()=>volPreview(r.dataset.k)});
volUI();
