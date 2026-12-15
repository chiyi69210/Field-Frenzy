/* bgm.js — 封面背景音樂
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 封面背景音樂：The Sunny Porch 循環播放；瀏覽器要求先有一次點擊或按鍵才能出聲 ===== */
/* 封面音樂用 <audio> 播放：iPhone 的靜音開關會讓 Web Audio 沒聲音，<audio> 不受影響。
   iPhone／LINE 內建瀏覽器不能用程式調整 <audio> 音量，所以淡出只是盡量做，0.4 秒後一定停止。 */
let bgm=null,bgmWant=false,bgmFadeT=null,bgmStopT=null;
const coverOn=()=>!$('startOv').classList.contains('hide');
const BGM_VOL=.45; // 封面音樂本身的音量，再乘上「音樂」滑桿
function bgmApplyVol(){if(bgm)try{bgm.volume=BGM_VOL*volGain(VOL.music)}catch(e){}}
function bgmEl(){if(!bgm){bgm=new Audio('assets/music/the-sunny-porch.mp3');bgm.loop=true;bgm.preload='auto';bgm.setAttribute('playsinline','')}return bgm}
function bgmPlay(){
 if(!coverOn()||!$('songOv').classList.contains('hide'))return;bgmWant=true;const a=bgmEl();clearInterval(bgmFadeT);clearTimeout(bgmStopT);bgmApplyVol() // 選歌畫面在試聽時，封面音樂不要跟著響
 if(a.paused){const pr=a.play();if(pr)pr.catch(()=>{})}
}
function bgmStop(){
 bgmWant=false;if(!bgm||bgm.paused)return;const a=bgm;clearInterval(bgmFadeT);clearTimeout(bgmStopT);
 bgmFadeT=setInterval(()=>{try{a.volume=Math.max(0,a.volume-.06)}catch(e){}},40);
 bgmStopT=setTimeout(()=>{clearInterval(bgmFadeT);a.pause();a.currentTime=0;bgmApplyVol()},400);
}
// 手機上「按下」那一刻瀏覽器還不一定允許出聲（要等手指放開），所以放開、點擊時都再試一次
['pointerdown','pointerup','touchend','click','keydown'].forEach(ev=>addEventListener(ev,e=>{if(e.target.closest&&e.target.closest('#startBtn,#edBtn'))return;if(coverOn()&&(!bgm||bgm.paused))bgmPlay()},true));
addEventListener('load',bgmPlay);
document.addEventListener('visibilitychange',()=>{if(!bgm)return;if(document.hidden){if(!bgm.paused)bgm.pause()}else if(bgmWant&&coverOn())bgmPlay()}); // 切到別的 App 時暫停
/* 開場「點一下畫面開始」：瀏覽器不允許未經點擊就播放聲音，用這一下讓封面音樂響起 */
function tapEnter(e){const o=$('tapOv');if(!o||o.classList.contains('fade'))return;if(e){e.preventDefault();e.stopPropagation()}bgmPlay();o.classList.add('fade');document.body.classList.remove('tapwait');setTimeout(()=>o.classList.add('hide'),450)}
document.body.classList.add('tapwait');$('tapOv').addEventListener('pointerdown',tapEnter);addEventListener('keydown',e=>{if(!$('tapOv').classList.contains('fade'))tapEnter(e)},true);
let paused=false,cdTimer=null;
function leaveGame(){clearTimeout(endTimer);phReset();confStop();document.body.classList.remove('endshow');$('endOv').classList.remove('show');ending=0;document.body.classList.remove('ended');playing=false;paused=false;clearInterval(cdTimer);cdTimer=null;$('cd').style.display='none';$('pauseOv').classList.add('hide');document.body.classList.remove('playing')}
async function goHome(){leaveGame();tut=false;['tutOv','tutFlipOv','tutDoneOv'].forEach(id=>$(id).classList.add('hide'));await closeAC();$('endOv').classList.add('hide');$('startOv').classList.remove('hide');$('status').textContent='';$('recbox').style.display='none';lights.forEach(l=>l.classList.remove('on'));lastJ=0;floats=[];mole={st:'dance',t:-9};bgmPlay()}
const closeAC=()=>AC&&AC.state!=='closed'?AC.close().catch(()=>{}):Promise.resolve(); // 連點兩下時不會因為重複關閉而出錯
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!paused)pauseGame()}); // 切到別的 App 或分頁時自動暫停，避免背景還在播放
async function restart(){const wasTut=tut;leaveGame();await closeAC();if(wasTut)startTutorial();else start()}
async function pauseGame(){if(!playing||paused)return;paused=true;await AC.suspend();if(paused)$('pauseOv').classList.remove('hide')} // suspend 會讓 AudioContext 時間與音樂一起凍結，繼續後完全接續
function resumeGame(){ // 3-2-1 倒數後才恢復音訊時間軸
 $('pauseOv').classList.add('hide');const cd=$('cd');let n=3;cd.style.display='flex';cd.textContent=n;
 cdTimer=setInterval(async()=>{n--;if(n>0){cd.textContent=n;return}clearInterval(cdTimer);cdTimer=null;cd.style.display='none';await AC.resume();paused=false},1000)}
$('againBtn').onclick=restart;$('homeBtn').onclick=goHome;$('restartBtn').onclick=restart;$('pHomeBtn').onclick=goHome;
$('pauseBtn').onclick=pauseGame;$('resumeBtn').onclick=resumeGame;
addEventListener('keydown',e=>{if(e.code==='Escape'&&playing&&!paused)pauseGame()});
$('file').onchange=e=>{file=e.target.files[0]||null};
$('off').oninput=e=>$('offv').textContent=e.target.value;

