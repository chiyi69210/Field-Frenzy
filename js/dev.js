/* dev.js — 開發者模式
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。 */
/* ===== 開發者模式（連點標題 7 次 → 輸入密碼） ===== */
const DEV_PIN='7777'; // ← 請改成你自己的密碼
const isDev=()=>document.body.classList.contains('dev');
function setDev(on){document.body.classList.toggle('dev',on);try{on?sessionStorage.setItem('moledev','1'):sessionStorage.removeItem('moledev')}catch(e){}
 if(!on){file=null;$('file').value='';$('rec').checked=false;$('off').value=0;$('offv').textContent='0';$('status').textContent=''}}
let tapN=0,tapTm;
$('ttl').onclick=()=>{if(isDev())return;tapN++;clearTimeout(tapTm);tapTm=setTimeout(()=>tapN=0,2500);
 if(tapN>=7){tapN=0;const p=prompt('請輸入開發者密碼');if(p===DEV_PIN)setDev(true);else if(p!==null)alert('密碼錯誤')}};
$('devOut').onclick=()=>setDev(false);
try{if(sessionStorage.getItem('moledev'))setDev(true)}catch(e){}
