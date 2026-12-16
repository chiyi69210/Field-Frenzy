# 田園大追捕 — 專案說明（給 AI 與開發者）

## 這是什麼
手部復健節奏遊戲（直式手機畫面 9:16）。玩家跟著音樂數 1～8 拍，**第 8 拍「噠」時握拳**抓老鼠；
進階模式另外要在**第 4 拍翻掌**（手心↔手背）。用 MediaPipe Hands 從前鏡頭偵測手勢，
遊戲結束後可下載成績圖；給治療師的 Excel 報表按鈕只在開發者模式顯示。
玩家可能是復健中的病人或長輩：**操作要簡單、字要大、失敗時的提示要溫和**。

## 怎麼執行
- **一定要用 localhost 開啟**，不能直接雙擊 index.html（音樂用 fetch 讀取，file:// 會失敗並改用備用合成音樂）。
  - VS Code：安裝「Live Server」擴充套件 → 右下角 Go Live
  - 或在專案資料夾執行 `npx serve .` 或 `python -m http.server 8000`
- 鏡頭需要 localhost 或 https。手機測試請部署到 https（GitHub Pages、Netlify 等）。
- 需要網路：MediaPipe、Google Fonts、SheetJS（匯出 Excel 時才載入）都從 CDN 讀取。
- **沒有建置步驟**、沒有 npm 套件，純 HTML/CSS/JS。
- **發布（push 到 GitHub Pages）前**，要把 index.html 裡所有 `?v=` 版本號一起改成新值，否則玩家的瀏覽器會用舊的快取 CSS/JS（約 10 分鐘），新舊檔混用會出錯。

## 檔案結構
```
index.html          畫面結構（所有覆蓋層、按鈕、譜面編輯器的 HTML）
css/style.css       全部樣式
js/                 依下列順序載入（順序寫在 index.html，不可調換）
  core.js           全域變數、$()、譜面拍點表（BEAT7_EMBED 等）、目前的歌與節拍（song、BEAT_P、songGrips()）、songTime()
  gesture.js        鏡頭、MediaPipe、握拳/張開/翻掌判斷、比讚開始、結算比讚與揮手彩帶
  audio.js          載入音樂、備用合成音樂、音效 sfx()
  judge.js          難度、速度、判定 action()、計分、進階模式翻掌拍
  metronome.js      節拍器（滴/噠）與指示燈
  render.js         主畫面繪圖（地球輪軸/天空輪軸、農夫、老鼠）、效能自動降級
  scene-rice.js     稻田場景與鴨子（songs.json 有 "scene":"rice" 的歌才用，目前是「午後稻田」）
  ending.js         結局動畫
  flow.js           遊戲流程、練習關（含延遲校準）
  celebrate.js      結算彩帶、紙花
  report.js         成績圖、治療師 Excel 報表（失敗時改存 CSV）
  photo.js          成績圖大頭照：遊戲中存候選照片，結束後用臉部辨識挑一張、戴上農夫帽（照片不上傳）
  bgm.js            封面背景音樂：整首循環播放目前選的歌
  songs.js          選歌：讀取 assets/music/songs.json、封面左右換歌、歌曲難度星級、選歌畫面
  fb.js             Firebase 設定與「要用時才下載」（fbLoad）；本機網址加 ?fbemu 改連模擬器
  account.js        帳號：Google 登入／登出、第一次登入的暱稱與資料使用說明、LINE 等 App 內建瀏覽器提示
  editor.js         譜面編輯器（開發者模式）
  dev.js            開發者模式（標題連點 7 次 + 密碼，密碼在 DEV_PIN）
  main.js           啟動：resize(); frame();
firestore.rules     Firestore 安全規則（改了要請使用者貼到 Firebase 主控台發布，見 docs/firebase-setup.md 第 7 步）
docs/               帳號系統規劃（account-system-spec.md）、Firebase 設定教學（firebase-setup.md）
assets/music/
  songs.json                 曲目清單（新增歌曲的方法見 assets/music/README.md）
  songs/                     新增的歌曲檔
  morning-on-the-porch.mp3   內建預設歌 porch（約 80 BPM，譜面 = BEAT7_EMBED）
  the-sunny-porch.mp3        曲目「曬太陽」
```

## 重要架構規則
- **所有 js 檔都是一般 `<script>`，不是 ES module**，共用同一個全域範圍。
  HTML 裡的 `onclick="edClose()"` 等依賴全域函式。若要改成 module，必須一次全部改並處理這些 inline handler。
- **載入順序有意義**：檔案頂層會直接執行程式（例如綁定按鈕），只能用到前面檔案已定義的東西。
  新增檔案時放在正確位置，改完要確認 console 沒有 ReferenceError。
- 時間一律以 **AudioContext.currentTime** 為準（`songTime()`），不要改用 Date 或 setTimeout 判斷拍點。
- 設定存在 localStorage，key 前綴 `mole`（moleDiff、moleSpeed、moleMode、moleMetro、moleLat、moleLatFlip、moleCalF、moleQ、moleSong、moleSens、moleAcct、molechart:*）。
  改格式時要相容舊資料。
- **新增歌曲**：放 mp3 到 `assets/music/songs/`，在 `songs.json` 加一筆（BPM、第一個數 1 的拍），握拳點會自動算；詳見 `assets/music/README.md`。
  每首歌的 `id` 設定後不要再改（玩家選過的歌、修正過的譜面都用它辨認）。練習關也用所選歌曲的速度。
- 在專案根目錄放 `mole_chase_7beat.mp3` 會取代預設歌 porch（譜面改用 BEAT7_SPEC）；
  或在開發者模式選檔，並用譜面編輯器重新打點。

## 調整過、不要隨便改的數值（改之前先問）
這些都是實測調出來的，改了會直接影響病人能不能玩：
- 判定寬容度 `DIFF`（judge.js）：普通 P 0.12 秒 / G 0.25 秒；容易 P 0.32 / G 0.55（練習關依所選難度用同一組；只影響評價文字，不影響分數）
- 計分 `SIG=.127`：誤差 0 ms = 100 分、約 150 ms = 50 分，與難度無關
- 握拳判斷用 **3D 手指彎曲角度**，門檻 `FD`（gesture.js）：靈敏度 低 95° / 中 75° / 高 60°；張開門檻 = 握拳門檻 × 0.55
- 動作防抖：兩次動作至少間隔 0.18 秒；側面翻掌時延後 0.35 秒確認是否為握拳
- 比讚開始：練習說明／翻掌說明／練習完成畫面比讚維持 3 秒；短暫漏認 0.6 秒內不歸零（手機幀率低、易漏幀）
- 結算畫面揮手撒彩帶：低通濾波 2 Hz（濾掉 4～12 Hz 手抖）
- 練習關 12 組（前 2 組暖身不計），用中位數算出延遲校正 calOff（限制在 −0.2～0.4 秒）
- 鏡頭辨識頻率會依情況切換（0 / 12 / 20 / 30 fps）以省電，見 `camRate()`

## 帳號系統（Firebase）
- 不登入照樣能玩；沒登入過的裝置**不會下載 Firebase**（moleAcct = '1' 才在啟動時載入）。
- Google 登入只用彈出視窗（signInWithPopup），而且必須在按鈕的 click 裡「同步」呼叫，否則手機會擋彈出視窗。
- LINE／FB／IG／微信內建瀏覽器 Google 不讓登入，按登入時改顯示「請改用瀏覽器開啟」。
- 本機測試：`npx firebase emulators:start --only auth,firestore`，網址加 `?fbemu`（只在 localhost 生效）。
- 資料使用說明改了內容時，把 account.js 的 `CONSENT_VER` 加 1，所有人下次登入會重新看一次。

## 測試方式
- 開發時沒有手勢也能測：**空白鍵 = 握拳/抓**，畫面下方「抓！」按鈕也可以。
- 自動化測試可用 Playwright + Chrome 參數
  `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`（假鏡頭，不會偵測到手，但流程可跑）。
- 每次修改後至少確認：
  1. console 沒有錯誤（mole_chase_7beat.mp3 的 404 是正常的）
  2. 封面 → 開始遊戲 → 練習說明 → 空白鍵開始練習 → 練習完成 → 正式遊戲 → 結算畫面，能走完
  3. 成績圖下載可用；開發者模式下 Excel 匯出可用
- 手勢相關的修改一定要請人實際對鏡頭測試，並在手機上（iPhone Safari、LINE 內建瀏覽器）確認。

## 工作習慣
- 一次只改一件事，改完能玩再進行下一件，並用 git commit 存檔。
- **與使用者的所有對話一律使用繁體中文（台灣用語）**，包括說明、提問與回報結果。
- 介面文字一律使用繁體中文（台灣用語）。
- 程式碼註解用繁體中文，說明「為什麼」這樣做。
