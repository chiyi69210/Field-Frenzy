/* songs.js — 選歌：讀取曲目清單、封面左右換歌、選歌畫面（播放由 bgm.js 負責）
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。
   曲目清單：assets/music/songs.json，格式見 assets/music/README.md。歌曲檔只有選到、按開始時才下載，清單有幾百首也不會變慢。 */

/* 速度的說法（卡片上的「速度：慢／中／快」，依歌曲本身的 BPM，不含遊戲的速度倍率） */
const TEMPO=[{k:'slow',t:'慢',max:70},{k:'mid',t:'中',max:100},{k:'fast',t:'快',max:1e9}];
const tempoOf=s=>TEMPO.find(x=>s.bpm<x.max);
/* 歌曲難度 1～5 星：每 8 拍握一次拳，歌越快、兩次握拳的間隔越短就越難。
   清單有寫 level 就以它為準（節奏特殊、聽起來比較難跟的歌可以自己指定） */
const songLevel=s=>isFinite(s.level)&&s.level!=null?Math.min(5,Math.max(1,Math.round(s.level))):s.bpm<65?1:s.bpm<85?2:s.bpm<105?3:s.bpm<130?4:5;
const starHtml=s=>{const n=songLevel(s);return `<span class="stars" role="img" aria-label="${n} 顆星，最多 5 顆">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`};
const gripGap=s=>Math.round(960/s.bpm)/2; // 約幾秒握一次拳（正常速度，取到半秒就好，玩家不需要更細）
const fmtDur=d=>d?`${Math.floor(d/60)}:${String(Math.round(d%60)).padStart(2,'0')}`:'';
const SONG_TABS_MIN=6;       // 歌曲至少幾首才顯示星級分頁（全部、1★、2★…）：只有幾首時分頁反而多餘
let songTab='all';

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
 songRowUI();bgmChange(!save?0:isFinite(s.preview)?s.preview:s.firstBeat);
}

/* ===== 封面的歌曲欄：左右按鈕直接換歌（背景音樂跟著換），點中間打開完整清單 ===== */
function songRowUI(){
 $('songName').textContent=song.title;$('songStars').innerHTML=starHtml(song);
 document.querySelectorAll('.sAr').forEach(b=>b.style.visibility=SONGS.length>1?'':'hidden');
}
function stepSong(d){
 const n=SONGS.length,i=SONGS.indexOf(song);if(n<2)return;
 pickSong(SONGS[(i+d+n)%n]); // 最後一首再往右就回到第一首
}
$('songPrev').onclick=()=>stepSong(-1);$('songNext').onclick=()=>stepSong(1);

/* ===== 選歌畫面 ===== */
const songOpen=()=>!$('songOv').classList.contains('hide');
function openSongs(){
 $('songOv').classList.remove('hide');renderSongs();
 const cur=$('songList').querySelector('.song.on');if(cur)cur.scrollIntoView({block:'center'});
}
function closeSongs(){$('songOv').classList.add('hide')}
function renderSongs(){
 const many=SONGS.length>=SONG_TABS_MIN;$('songTabs').style.display=many?'':'none';$('songRand').style.display=SONGS.length>1?'':'none';
 if(!many)songTab='all';
 const lv=[1,2,3,4,5].filter(n=>SONGS.some(s=>songLevel(s)===n)); // 沒有歌的星級不顯示，免得點進去是空的
 $('songTabs').innerHTML=['all',...lv].map(k=>`<button class="stab${songTab===k?' on':''}" data-k="${k}"${k==='all'?'':` aria-label="${k} 顆星"`}>${k==='all'?'全部':k+'★'}</button>`).join('');
 const list=SONGS.filter(s=>songTab==='all'||songLevel(s)===songTab);
 $('songList').innerHTML=list.length?'':'<div class="songNone">這一類還沒有歌</div>';
 for(const s of list){const t=tempoOf(s),b=document.createElement('button');b.className='song'+(s===song?' on play':'');b.dataset.id=s.id;
  b.innerHTML=`<span class="sT"></span><span class="sM">難度 ${starHtml(s)}${s.dur?'　長度 '+fmtDur(s.dur):''}</span><span class="sM">速度：${t.t}（每分鐘 ${Math.round(s.bpm)} 拍）</span><span class="sM">握拳：約每 ${gripGap(s)} 秒一次，共 ${songGrips(s).length} 次</span><span class="sNote">♪</span><span class="sChk">✓</span>`;
  b.querySelector('.sT').textContent=s.title; // 歌名用 textContent：清單是外部檔案，避免特殊符號破壞畫面
  $('songList').appendChild(b)}
}
$('songTabs').onclick=e=>{const b=e.target.closest('.stab');if(!b)return;songTab=b.dataset.k==='all'?'all':+b.dataset.k;renderSongs();$('songList').scrollTop=0};
$('songList').onclick=e=>{const b=e.target.closest('.song');if(!b)return;const s=SONGS.find(x=>x.id===b.dataset.id);if(!s)return;
 pickSong(s);renderSongs()}; // 點一下＝選這首＋直接播放
$('songRand').onclick=()=>{const list=SONGS.filter(s=>(songTab==='all'||songLevel(s)===songTab)&&s!==song);if(!list.length)return;
 const s=list[Math.floor(Math.random()*list.length)];pickSong(s);renderSongs();const el=$('songList').querySelector('.song.on');if(el)el.scrollIntoView({block:'center',behavior:'smooth'})};
$('songBtn').onclick=openSongs;$('songDone').onclick=closeSongs;

loadSongs();
