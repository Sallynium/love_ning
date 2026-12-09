# 你的關係使用說明書（本機版）

```powershell
node server.js
```

打開 http://localhost:3000

- 沒有 `.env` → 示範報告模式（不呼叫 AI，可無限測試）
- 要接 Gemini：複製 `.env.example` 為 `.env`，填入 `GEMINI_API_KEY`，重新啟動
- 限流：同 IP 每小時 3 次（只算真正呼叫 Gemini 的次數）；自訂文字上限 50 字
