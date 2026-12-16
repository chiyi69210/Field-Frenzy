/* fb.js — Firebase 設定與載入
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。
   Firebase 的程式約 400 KB，不登入的玩家用不到，所以不寫在 index.html 裡，要用時才下載（fbLoad）。
   用 compat 版：可以用一般 <script> 載入，維持「沒有建置步驟、不是 ES module」的架構。
   下面的設定值本來就會公開在網頁裡，不是密碼；資料的保護靠 Firestore 安全規則（firestore.rules）。 */
const FB_VER='13.5.1',FB_CDN=`https://cdn.jsdelivr.net/npm/firebase@${FB_VER}`; // 版本固定，避免 CDN 更新後行為改變；跟手勢辨識用同一個 CDN
const FB_CONFIG={
 apiKey:'AIzaSyAs5SB1eV-4NfqEairmiLOo9fHNwzYzvac',
 authDomain:'field-frenzy-729dd.firebaseapp.com',
 projectId:'field-frenzy-729dd',
 storageBucket:'field-frenzy-729dd.firebasestorage.app',
 messagingSenderId:'1011759839292',
 appId:'1:1011759839292:web:575a75c3dfa7d43973ab39'};
/* 開發測試：在本機網址加上 ?fbemu 就改連 Firebase 模擬器（firebase emulators:start），不會動到正式資料。正式網站上不會生效 */
const FB_EMU=/[?&]fbemu\b/.test(location.search)&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let fbP=null,fbReady=null; // fbReady：載入完成後的 {auth,db}；按下 Google 登入時要「同步」開彈出視窗，所以要先載好
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('載入失敗：'+src))};document.head.appendChild(s)})}
function fbLoad(){
 if(!fbP)fbP=(async()=>{
  if(!window.firebase)await loadScript(FB_CDN+'/firebase-app-compat.js');
  await Promise.all([firebase.auth?0:loadScript(FB_CDN+'/firebase-auth-compat.js'),firebase.firestore?0:loadScript(FB_CDN+'/firebase-firestore-compat.js')]);
  if(!firebase.apps.length)firebase.initializeApp(FB_CONFIG);
  const auth=firebase.auth(),db=firebase.firestore();
  if(FB_EMU){auth.useEmulator('http://127.0.0.1:9099');db.useEmulator('127.0.0.1',8080);console.info('Firebase：使用本機模擬器')}
  return fbReady={auth,db};
 })().catch(e=>{fbP=null;throw e}); // 失敗（網路不通）就清掉，下次再試
 return fbP}
