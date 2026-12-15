/* songs.js — 選歌：讀取曲目清單、選歌畫面、點歌直接試聽
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。
   曲目清單：assets/music/songs.json，格式見 assets/music/README.md。歌曲檔只有選到、按開始時才下載，清單有幾百首也不會變慢。 */

/* 速度分類（依歌曲本身的 BPM，不含遊戲的速度倍率） */
const TEMPO=[{k:'slow',ic:'🐢',t:'慢',max:70},{k:'mid',ic:'🚶',t:'中',max:100},{k:'fast',ic:'🐇',t:'快',max:1e9}];
const tempoOf=s=>TEMPO.find(x=>s.bpm<x.max);
const fmtDur=d=>d?`${Math.floor(d/60)}:${String(Math.round(d%60)).padStart(2,'0')}`:'';
const PREV_LEN=15,      // 試聽長度（秒）
 SONG_TABS_MIN=6;       // 歌曲至少幾首才顯示「慢／中／快」分頁：只有幾首時分頁反而多餘
let songTab='all',prevTok=0,prev=null,prevSong=null,prevStopT=null,prevFadeT=null;

/* 清單格式檢查：欄位不對的歌直接略過並在 console 提醒，不要讓一首歌寫錯就整個選歌壞掉 */
function validSong(s){
 const ok=s&&typeof s.id==='string'&&s.id&&typeof s.title==='string'&&typeof s.file==='string'&&isFinite(s.bpm)&&s.bpm>=40&&s.bpm<=220&&isFinite(s.firstBeat)&&s.firstBeat>=0&&(s.end==null||isFinite(s.end)&&s.end>s.firstBeat);
 if(!ok)console.warn('songs.json：這首歌的欄位不完整，已略過',s);return ok}
async function loadSongs(){
 try{const r=await fetch('assets/music/songs.json',{cache:'no-cache'});if(!r.ok)throw new Error(r.status); // no-cache：新增歌曲後玩家馬上看得到，不用等瀏覽器快取過期
  const a=(await r.json()).filter(validSong),seen=new Set();
  const list=a.filter(s=>!seen.has(s.id)&&seen.add(s.id));if(list.length)SONGS=list}
 catch(e){console.warn('曲目清單讀取失敗，只能玩內建的歌：',e)}
 let id=null;try{id=localStorage.getItem('moleSong')}catch(e){}
 pickSong(SONGS.find(s=>s.id===id)||SONGS[0],false);
}
function pickSong(s,save=true){
 song=s;setSongVars(s);if(save)try{localStorage.setItem('moleSong',s.id)}catch(e){}
 $('songName').textContent=s.title;
}

/* ===== 選歌畫面 ===== */
const songOpen=()=>!$('songOv').classList.contains('hide');
function openSongs(){
 bgmStop();$('songOv').classList.remove('hide');previewSong(song);renderSongs(); // 打開就先試聽目前的歌（先開始播再畫，卡片才會顯示播放中）
 const cur=$('songList').querySelector('.song.on');if(cur)cur.scrollIntoView({block:'center'});
}
function closeSongs(){stopPreview(true);$('songOv').classList.add('hide');bgmPlay()}
function renderSongs(){
 const many=SONGS.length>=SONG_TABS_MIN;$('songTabs').style.display=many?'':'none';$('songRand').style.display=SONGS.length>1?'':'none';
 if(!many)songTab='all';
 $('songTabs').innerHTML=[{k:'all',ic:'',t:'全部'},...TEMPO].map(x=>{const n=x.k==='all'?SONGS.length:SONGS.filter(s=>tempoOf(s).k===x.k).length;
  return `<button class="stab${songTab===x.k?' on':''}" data-k="${x.k}">${x.ic} ${x.t}<small>${n}</small></button>`}).join('');
 const list=SONGS.filter(s=>songTab==='all'||tempoOf(s).k===songTab);
 $('songList').innerHTML=list.length?'':'<div class="songNone">這一類還沒有歌</div>';
 for(const s of list){const t=tempoOf(s),b=document.createElement('button');b.className='song'+(s===song?' on':'')+(s===prevSong?' play':'');b.dataset.id=s.id;
  b.innerHTML=`<span class="sT"></span><span class="sM">${t.ic} ${t.t}　${Math.round(s.bpm)} 拍／分${s.dur?'　'+fmtDur(s.dur):''}</span><span class="sNote">🎶</span><span class="sChk">✓</span>`;
  b.querySelector('.sT').textContent=s.title; // 歌名用 textContent：清單是外部檔案，避免特殊符號破壞畫面
  $('songList').appendChild(b)}
}
$('songTabs').onclick=e=>{const b=e.target.closest('.stab');if(!b)return;songTab=b.dataset.k;renderSongs();$('songList').scrollTop=0};
$('songList').onclick=e=>{const b=e.target.closest('.song');if(!b)return;const s=SONGS.find(x=>x.id===b.dataset.id);if(!s)return;
 pickSong(s);previewSong(s);renderSongs()}; // 點一下＝選這首＋直接試聽
$('songRand').onclick=()=>{const list=SONGS.filter(s=>(songTab==='all'||tempoOf(s).k===songTab)&&s!==song);if(!list.length)return;
 const s=list[Math.floor(Math.random()*list.length)];pickSong(s);previewSong(s);renderSongs();const el=$('songList').querySelector('.song.on');if(el)el.scrollIntoView({block:'center',behavior:'smooth'})};
$('songBtn').onclick=openSongs;$('songDone').onclick=closeSongs;

/* ===== 試聽 =====
   用 <audio> 播放（跟封面音樂一樣）：iPhone 的靜音開關會讓 Web Audio 沒聲音，<audio> 不受影響；而且可以邊下載邊播，點下去很快就有聲音。
   從清單的 preview 秒數開始，沒寫就從第一個數 1 的拍開始，玩家直接聽到要跟的節奏。
   iPhone／LINE 內建瀏覽器不能用程式調整 <audio> 音量，淡入淡出只在其他瀏覽器有效 */
function previewSong(s){
 stopPreview(false);if(!prev){prev=new Audio();prev.setAttribute('playsinline','');prev.preload='auto'}
 const a=prev,st=isFinite(s.preview)?s.preview:s.firstBeat,vol=.8*volGain(VOL.music),tok=++prevTok;prevSong=s;
 a.src='assets/music/'+s.file;
 const go=()=>{if(tok!==prevTok)return; // 連續點了好幾首：只播最後點的那首
  try{a.currentTime=st}catch(e){}try{a.volume=0}catch(e){}const p=a.play();if(p)p.catch(()=>{});
  clearInterval(prevFadeT);prevFadeT=setInterval(()=>{try{a.volume=Math.min(vol,a.volume+vol/12)}catch(e){}if(a.volume>=vol)clearInterval(prevFadeT)},50); // 0.6 秒淡入
  clearTimeout(prevStopT);prevStopT=setTimeout(()=>stopPreview(true),PREV_LEN*1000)};
 if(a.readyState>=1)go();else a.addEventListener('loadedmetadata',go,{once:true}); // 先拿到長度資訊才能跳到指定秒數
 a.onended=()=>{prevSong=null;if(songOpen())renderSongs()};
 a.onerror=()=>{console.warn('試聽讀取失敗：',s.file);prevSong=null;if(songOpen())renderSongs()};
}
function stopPreview(fade){
 clearTimeout(prevStopT);clearInterval(prevFadeT);const a=prev;if(!a||a.paused){prevSong=null;return}
 const done=()=>{clearInterval(prevFadeT);a.pause();prevSong=null;if(songOpen())renderSongs()};
 if(!fade){done();return}
 prevFadeT=setInterval(()=>{try{a.volume=Math.max(0,a.volume-.06)}catch(e){}},40);prevStopT=setTimeout(done,500); // 0.5 秒淡出（iPhone 上直接停）
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview(false)}); // 切到別的 App 時停止試聽

loadSongs();
