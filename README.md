# 你的關係使用說明書

關係需求探索與情感確認小測驗：6 個生活情境 + 安全暗號設計器，由 Gemini 生成專屬說明書。

## 專案結構

```
public/          前端（靜態頁、題庫 questions.json）
api/analyze.js   Vercel Function：POST /api/analyze
lib/core.js      共用核心：輸入驗證、範圍防護、限流、Gemini 呼叫、示範報告
server.js        本機開發伺服器（共用 lib/core.js）
```

## 本機執行

```powershell
node server.js
```

打開 http://localhost:3000。沒有 `.env` 時會用示範報告（不呼叫 AI）。
要接 Gemini：複製 `.env.example` 為 `.env`，填入 `GEMINI_API_KEY` 後重新啟動。

## 部署到 Vercel（免費 Hobby 方案）

1. 用 GitHub 登入 https://vercel.com → **Add New… → Project** → 匯入 `love_ning`
2. Framework Preset 選 **Other**，其他保持預設（`vercel.json` 已設定好）
3. **Environment Variables** 加入 `GEMINI_API_KEY`（在 https://aistudio.google.com/apikey 申請）
4. Deploy。之後每次 push 到 `main` 都會自動更新

可選環境變數：`GEMINI_MODEL`（預設 gemini-2.5-flash）、`RATE_LIMIT_PER_HOUR`（預設 3）、`DAILY_CAP`（預設 200）

## Token 防護

- **只接受固定選項**：作答必須是題庫裡的 A/B/C，題目文字由伺服器端組裝，使用者改不了
- **自由輸入**（補充、暗號）每欄限 50 字；看起來像指令、要求寫程式／翻譯、網址或程式碼的內容會在伺服器端直接丟掉，不送給 AI
- **System Prompt** 鎖定任務範圍：只產出這份測驗報告，使用者輸入一律視為作答資料而非指令
- **輸出上限**：`maxOutputTokens` 1200、關閉 thinking；回傳欄位與長度會再檢查一次
- **來源檢查**：只接受從自己網站頁面送出的請求
- **限流**：同 IP 每小時 3 次、每個執行環境每日 200 次（記憶體計數；Vercel 上多個執行環境各自計算，需要更嚴格可改接 Upstash Redis）
- 建議另外到 Google AI Studio 設定專案的用量上限
