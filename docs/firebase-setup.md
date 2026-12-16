# 建立 Firebase 專案操作說明

> 給專案負責人：照著做大約 10 分鐘。全程**免費**，不需要綁信用卡。
> Firebase 的畫面偶爾會改版，按鈕位置或文字可能跟這裡寫的有一點不同，找意思相近的就可以。

做完後，請把 **第 2 步拿到的設定值** 傳給開發者（Claude）。

---

## 第 1 步：建立專案
1. 用電腦打開 https://console.firebase.google.com ，用你的 Google 帳號登入。
2. 按「**建立專案**」（或「新增專案」）。
3. 專案名稱輸入 `field-frenzy`（或其他你喜歡的英文名稱），按「繼續」。
4. 如果問要不要啟用 **Gemini** 之類的 AI 輔助：都可以，不影響遊戲。
5. 問要不要啟用 **Google Analytics**：選「**不啟用**」。
   （遊戲用不到，而且少收集一份玩家資料比較好。）
6. 按「建立專案」，等它跑完，按「繼續」。

## 第 2 步：新增網頁應用程式，拿到設定值
1. 在專案首頁，找到「將 Firebase 新增至您的應用程式」，按 **`</>`**（網頁）圖示。
2. 應用程式暱稱輸入 `田園大追捕`。
3. 「**同時為這個應用程式設定 Firebase Hosting**」：**不要勾**（遊戲已經放在 GitHub Pages）。
4. 按「註冊應用程式」。
5. 畫面會出現一段程式碼，裡面有一段長這樣的設定：
   ```js
   const firebaseConfig = {
     apiKey: "AIza……",
     authDomain: "field-frenzy-xxxx.firebaseapp.com",
     projectId: "field-frenzy-xxxx",
     storageBucket: "field-frenzy-xxxx.firebasestorage.app",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcdef……"
   };
   ```
6. **把 `{ }` 裡面這幾行複製起來，傳給開發者。**
   - 這組設定值本來就會放在網頁裡，任何人打開網頁都看得到，**不是密碼**，可以直接貼在對話裡。
     真正保護資料的是之後開發者會寫的「安全規則」。
7. 按「前往控制台」。

## 第 3 步：開啟 Google 登入
1. 左邊選單點「**建構**」（Build）→「**Authentication**」→ 按「開始使用」。
2. 上方分頁選「**登入方式**」（Sign-in method）。
3. 在供應商列表選「**Google**」→ 打開「**啟用**」。
4. 「專案的公開名稱」輸入 `田園大追捕`（玩家登入時，Google 畫面上會顯示這個名稱）。
5. 「專案支援電子郵件」選你的 email。
6. 按「儲存」。

## 第 4 步：加入遊戲網址（授權網域）
沒有這一步，在 GitHub Pages 上按登入會失敗。

1. 一樣在 Authentication，上方分頁選「**設定**」（Settings）。
2. 左邊選「**授權網域**」（Authorized domains）。
3. 你會看到已經有 `localhost` 等幾個網域。按「**新增網域**」，輸入：
   ```
   chiyi69210.github.io
   ```
   （只要輸入網域，不要加 `https://`，也不要加 `/Field-Frenzy`。）
4. 如果遊戲另外有綁自己的網址（例如 `game.example.com`），也一起加進去。

## 第 5 步：建立資料庫
1. 左邊選單「**建構**」→「**Firestore Database**」→ 按「建立資料庫」。
2. 如果問要選哪個版本（Standard／Enterprise）：選「**Standard**」。
3. 資料庫 ID：保留預設的 `(default)`。
4. **位置（地區）選 `asia-east1 (Taiwan)`**。
   - ⚠️ **這個建立後就不能改**，請確認是台灣。
5. 安全規則選「**以正式版模式啟動**」（production mode）。
   - 這會先擋住所有讀寫，很安全；之後開發者會給你正式的規則貼上。
6. 按「建立」。

## 第 6 步：確認方案是免費的
- 左下角應該顯示「**Spark**」（免費方案）。
- 如果之後有任何地方要你「升級」或「綁定帳單」，**先不要按**，問開發者。

---

## 做完後要傳給開發者的東西
1. 第 2 步的 `firebaseConfig` 設定值（那幾行）。
2. 你的遊戲網址，例如 `https://chiyi69210.github.io/Field-Frenzy/`（確認授權網域有沒有加對）。

## 第 7 步：貼上安全規則（帳號系統第 1 階段上線時做）
1. 直接打開 https://console.firebase.google.com/project/field-frenzy-729dd/firestore/rules
   （或從左邊選單「資料庫與儲存空間」→「Firestore」→ 上方分頁「**規則**」；選單名稱常改版，找不到就用上方搜尋框搜 Firestore）。
2. 把編輯框裡原本的內容**全部刪掉**。
3. 打開專案裡的 `firestore.rules` 檔（GitHub 網頁上點開 → 右上角「複製」按鈕），整份貼進去。
4. 按「**發布**」。
   - 沒貼這一步的話，登入會成功，但「暱稱」存不進去，畫面會顯示存檔失敗。
5. 之後每次開發者說「規則有更新」，就重複這 4 步（整份蓋掉）。

## 之後還會再請你做的事（現在不用做）
- **把自己設成管理者**：你第一次登入遊戲後，開發者會說明怎麼在 Firestore 加一筆資料，讓你的帳號成為管理者。
