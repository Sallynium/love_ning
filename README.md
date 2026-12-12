# 你的關係使用說明書

關係需求探索與情感確認小測驗：12 個生活情境（三章節、四種題型）+ 戀愛小錦囊，由 Gemini 生成專屬說明書。

## 專案結構

```
public/          前端（靜態頁、題庫 questions.json、線索計算 scoring.js）
api/analyze.js   Vercel Function：POST /api/analyze
lib/core.js      共用核心：輸入驗證、範圍防護、限流、Gemini 呼叫、示範報告
server.js        本機開發伺服器（共用 lib/core.js）
test/            自動測試：node --test
```

## 本機執行

```powershell
node server.js
```

打開 http://localhost:3000。沒有 `.env` 時會用示範報告（不呼叫 AI）。
要接 Gemini：複製 `.env.example` 為 `.env`，填入 `GEMINI_API_KEY` 後重新啟動。

## 改題目

題目、選項和章節回饋都在 `public/questions.json`，改完重新整理頁面就會看到（要給 AI 的文字則需重啟 `node server.js`）。

- `type`：`choice` 三選一、`chat` 模擬聊天、`slider` 滑桿、`rank` 排序
- `text.A`／`text.B`：探索自我／特定對象校準的問法
- `tag`：這個選項代表的線索，決定章節回饋和示範報告，不會傳給 AI
- `tipTopics`：戀愛小錦囊的主題；新增或改 `key` 時，`lib/core.js` 的 `DEMO_TIPS` 也要補
- 改 `dimension` 名稱時，`lib/core.js` 的示範報告也有用到，要一起改

改完跑 `node --test` 確認格式沒壞。

## 部署到 Vercel（免費 Hobby 方案）

1. 用 GitHub 登入 https://vercel.com → **Add New… → Project** → 匯入 `love_ning`
2. Framework Preset 選 **Other**，其他保持預設（`vercel.json` 已設定好）
3. **Environment Variables** 加入 `GEMINI_API_KEY`（在 https://aistudio.google.com/apikey 申請）
4. Deploy。之後每次 push 到 `main` 都會自動更新

可選環境變數：`GEMINI_MODEL`（預設 gemini-2.5-flash）、`GEMINI_FALLBACK_MODEL`（備援，預設 gemini-2.5-flash-lite）、`RATE_LIMIT_PER_HOUR`（預設 3）、`DAILY_CAP`（預設 200）

## Token 防護

- **只接受固定選項**：作答只送代號（選項、滑桿格數、排序卡片），必須是題庫裡有的；題目文字由伺服器端組裝，使用者改不了
- **自由輸入**（補充、目前狀況）每欄限 50 字；看起來像指令、要求寫程式／翻譯、網址或程式碼的內容會在伺服器端直接丟掉，不送給 AI
- **System Prompt** 鎖定任務範圍：只產出這份測驗報告，使用者輸入一律視為作答資料而非指令
- **輸出上限**：`maxOutputTokens` 1200、關閉 thinking；回傳欄位與長度會再檢查一次；若出現簡體字會自動重試一次（最多呼叫兩次）
- **來源檢查**：只接受從自己網站頁面送出的請求
- **限流**：同 IP 每小時 3 次、每個執行環境每日 200 次（記憶體計數；Vercel 上多個執行環境各自計算，需要更嚴格可改接 Upstash Redis）
- 建議另外到 Google AI Studio 設定專案的用量上限
