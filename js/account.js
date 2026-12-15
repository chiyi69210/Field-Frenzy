/* account.js — 帳號：Google 登入／登出、第一次登入的暱稱與資料使用說明、內建瀏覽器提示
   注意：所有 js 檔都是一般 <script>（非 module），共用同一個全域範圍，載入順序見 index.html，不可任意調換。
   不登入照樣可以玩：這裡任何地方失敗（網路不通、Firebase 載入失敗），都只影響登入，不影響遊戲。
   規格：docs/account-system-spec.md §4 */

const CONSENT_VER=1,   // 資料使用說明的版本：說明內容有重大修改時加 1，玩家下次登入會再看到一次並重新同意
 NICK_MAX=12;
let acctUser=null,acctProfile=null; // acctUser：Firebase 使用者；acctProfile：users/{uid} 的資料（同意後才有）
let acctMode='consent';             // 暱稱視窗目前是「第一次登入同意」還是「改暱稱」

/* ===== 內建瀏覽器 =====
   Google 不允許在 App 內建的瀏覽器（LINE、Facebook、Instagram 等）登入，按了會出現錯誤頁，長輩會卡住。
   所以按登入時先判斷，請玩家改用手機的瀏覽器開啟。 */
function inAppKind(){
 const u=navigator.userAgent||'';
 if(/\bLine\//i.test(u))return 'line';
 if(/FBAN|FBAV|FB_IAB/.test(u))return 'fb';
 if(/Instagram/i.test(u))return 'ig';
 if(/MicroMessenger/i.test(u))return 'wechat';
 return null}
const IN_APP_NAME={line:'LINE',fb:'Facebook',ig:'Instagram',wechat:'微信'};
function openInAppOv(kind){
 $('inappName').textContent=IN_APP_NAME[kind];
 $('inappOpen').style.display=kind==='line'?'':'none'; // 只有 LINE 有「改用瀏覽器開啟」的網址參數
 $('inappHow').innerHTML=kind==='line'?'如果沒有跳過去：點右上角「⋯」→「<b>在預設瀏覽器中開啟</b>」':'點右上角「⋯」→「<b>在瀏覽器中開啟</b>」';
 $('inappCopy').textContent='📋 複製網址';$('inappOv').classList.remove('hide')}
/* LINE 官方功能：網址加上 openExternalBrowser=1，LINE 會改用手機預設瀏覽器開啟 */
$('inappOpen').onclick=()=>{const u=new URL(location.href);u.searchParams.set('openExternalBrowser','1');location.href=u.toString()};
$('inappCopy').onclick=async()=>{const u=location.origin+location.pathname;let ok=false;
 try{await navigator.clipboard.writeText(u);ok=true}catch(e){}
 if(!ok){const t=document.createElement('textarea');t.value=u;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{ok=document.execCommand('copy')}catch(e){}t.remove()} // 舊瀏覽器沒有 clipboard API
 $('inappCopy').textContent=ok?'✓ 已複製，請貼到 Safari 或 Chrome':'網址：'+u};
$('inappClose').onclick=()=>$('inappOv').classList.add('hide');

/* ===== 登入視窗 ===== */
function acctBtnUI(){
 const b=$('acctBtn');b.classList.toggle('on',!!acctProfile);
 b.textContent=acctProfile?'👤 '+acctProfile.nick:'👤 登入'}
function openLogin(){
 if(acctProfile){openAcctMenu();return}
 const k=inAppKind();if(k){openInAppOv(k);return}
 acctMsg('');$('loginOv').classList.remove('hide');loginBtnUI();
 acctWatch();fbLoad().then(loginBtnUI).catch(()=>{loginBtnUI();acctMsg('網路連不上，請確認網路後再試一次')}); // 打開視窗時才下載 Firebase
}
function loginBtnUI(){const ok=!!fbReady;$('googleBtn').disabled=!ok;$('googleBtn').textContent=ok?'用 Google 帳號登入':'準備中…'}
function acctMsg(s){$('loginMsg').textContent=s;$('loginMsg').style.display=s?'':'none'}
$('acctBtn').onclick=openLogin;
$('loginClose').onclick=()=>$('loginOv').classList.add('hide');
/* 一定要在點擊當下「同步」呼叫 signInWithPopup：中間如果先 await 別的東西，iPhone Safari 會把彈出視窗擋掉。
   不用整頁跳轉（signInWithRedirect）：遊戲在 GitHub Pages，網域跟 Firebase 登入網域不同，新版 Safari、Chrome 限制跨網域儲存，跳轉登入會失敗 */
$('googleBtn').onclick=()=>{
 if(!fbReady)return;acctMsg('');
 const pv=new firebase.auth.GoogleAuthProvider();pv.setCustomParameters({prompt:'select_account'}); // 每次都讓玩家選帳號：家人共用手機時不會登錯人
 fbReady.auth.signInWithPopup(pv).then(()=>{$('loginOv').classList.add('hide')}).catch(e=>{
  const c=e&&e.code||'';
  if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'||c==='auth/user-cancelled')return; // 玩家自己關掉：不用提示
  acctMsg(c==='auth/popup-blocked'?'瀏覽器擋住了登入視窗。請允許這個網站「彈出式視窗」後，再按一次。'
   :c==='auth/network-request-failed'?'網路連不上，請確認網路後再試一次'
   :c==='auth/unauthorized-domain'?'這個網址還沒加入 Firebase 的授權網域（請開發者處理）'
   :c==='auth/operation-not-supported-in-this-environment'||c==='auth/web-storage-unsupported'?'這個瀏覽器沒辦法登入，請改用 Safari 或 Chrome 開啟'
   :'登入沒有成功，請再試一次');
  console.warn('登入失敗',e)})};

/* ===== 登入狀態 ===== */
let acctWatching=false;
function acctWatch(){ // 只註冊一次登入狀態的監聽
 if(acctWatching)return;acctWatching=true;
 fbLoad().then(({auth})=>auth.onAuthStateChanged(onAcctUser)).catch(e=>{acctWatching=false;console.info('Firebase 無法載入，暫時不能登入',e)})}
async function onAcctUser(u){
 acctUser=u;acctProfile=null;
 try{if(u)localStorage.setItem('moleAcct','1');else localStorage.removeItem('moleAcct')}catch(e){} // 記住「這台裝置登入過」：下次打開才自動載入 Firebase
 if(!u){acctBtnUI();return}
 try{
  const ref=fbReady.db.collection('users').doc(u.uid),snap=await ref.get();if(acctUser!==u)return;
  const d=snap.exists?snap.data():null;
  if(d&&d.consentVer>=CONSENT_VER&&d.nick){acctProfile=d;acctBtnUI();
   ref.update({lastLoginAt:firebase.firestore.FieldValue.serverTimestamp()}).catch(()=>{});return}
  openNick('consent',(d&&d.nick)||(u.displayName||'').trim().slice(0,NICK_MAX)); // 第一次登入（或說明改版）：先設暱稱並同意
 }catch(e){console.warn('讀取帳號資料失敗',e);acctBtnUI()}
}

/* ===== 暱稱與資料使用說明 ===== */
function openNick(mode,nick){
 acctMode=mode;$('nickIn').value=nick||'';$('nickErr').textContent='';
 $('consentBox').style.display=mode==='consent'?'':'none';
 $('nickTitle').textContent=mode==='consent'?'使用前請先看看':'✏️ 改暱稱';
 $('nickOk').textContent=mode==='consent'?'✓ 我同意':'✓ 儲存';
 $('nickNo').textContent=mode==='consent'?'先不要，不登入直接玩':'取消';
 $('acctMenuOv').classList.add('hide');$('nickOv').classList.remove('hide')}
$('nickOk').onclick=async()=>{
 const nick=$('nickIn').value.trim().replace(/\s+/g,' ');
 if(!nick){$('nickErr').textContent='請輸入暱稱';return}
 if([...nick].length>NICK_MAX){$('nickErr').textContent=`暱稱最多 ${NICK_MAX} 個字`;return}
 if(!acctUser)return;const ts=firebase.firestore.FieldValue.serverTimestamp(),ref=fbReady.db.collection('users').doc(acctUser.uid);
 $('nickOk').disabled=true;$('nickErr').textContent='儲存中…';
 try{
  if(acctMode==='consent'){const snap=await ref.get();
   await ref.set({nick,consentVer:CONSENT_VER,consentAt:ts,lastLoginAt:ts,...(snap.exists?{}:{createdAt:ts})},{merge:true})}
  else await ref.update({nick});
  acctProfile={...(acctProfile||{}),nick,consentVer:CONSENT_VER};$('nickOv').classList.add('hide');acctBtnUI();
 }catch(e){console.warn('儲存失敗',e);$('nickErr').textContent='儲存沒有成功，請確認網路後再試一次'}
 finally{$('nickOk').disabled=false}};
$('nickNo').onclick=()=>{$('nickOv').classList.add('hide');if(acctMode==='consent'&&fbReady)fbReady.auth.signOut()}; // 不同意：登出，照樣可以玩

/* ===== 帳號選單（已登入時按封面的帳號按鈕） ===== */
function openAcctMenu(){
 $('menuNick').textContent=acctProfile.nick;$('menuMail').textContent=acctUser&&acctUser.email||'';
 $('acctMenuOv').classList.remove('hide')}
$('menuNickBtn').onclick=()=>openNick('edit',acctProfile.nick);
$('menuOut').onclick=()=>{if(!confirm('確定要登出嗎？'))return;$('acctMenuOv').classList.add('hide');if(fbReady)fbReady.auth.signOut()};
$('menuClose').onclick=()=>$('acctMenuOv').classList.add('hide');

acctBtnUI();
/* 這台裝置登入過才在開啟時載入 Firebase（顯示暱稱）；沒登入過的玩家完全不下載 */
try{if(localStorage.getItem('moleAcct')==='1')acctWatch()}catch(e){}
