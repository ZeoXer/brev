# brev — 個人手沖咖啡紀錄

極簡手沖手帳風格的精品手沖咖啡 Web App，整合咖啡豆單、四步驟引導式沖煮紀錄、風味輪與感官雷達圖、PostgreSQL 持久化與跨平台本機 AI 訂閱橋接（Claude / Gemini / Codex CLI）。

## 功能特色

- **咖啡豆單**：三層疊加寫實平底豆袋（支援自由選擇豆袋顏色）、剩餘克數自動扣除、養豆天數評分趨勢圖、單次沖煮六維風味雷達圖與分段注水曲線。
- **開始沖煮**：四步驟引導流程、橫向刻度尺磨豆機轉盤（支援格數／小數／半格刻度與震動回饋）、步進式分段注水編輯、七大類圓形風味輪、揉皺紙團展開即時規格表。
- **手法與設定**：手沖手法模板目錄、個人器具庫（磨豆機固定刻度形式／濾杯）、本機 AI 訂閱橋接與 JSON 完整備份匯入匯出。

## 快速啟動（macOS / Windows）

### 1. 本機原生啟動（需先備妥 PostgreSQL）

```bash
npm install
npm run build
DATABASE_URL="postgres://user:password@localhost:5432/brev" npm start
```

### 2. 本機 AI 訂閱橋接（若主程式跑在 Docker / Berth）

在已安裝並登入 `claude`（或 `gemini` / `codex`）CLI 的本機電腦執行：

```bash
npm run bridge
```

橋接服務預設監聽 `http://127.0.0.1:47821`，辨識豆袋照片後會立即刪除暫存圖檔，不儲存照片本身。

### 3. berth 部署（Windows 正式環境）

- 專案 `brev`：`app`（本 Dockerfile）+ `postgres`（berth `create_database` 建立）→ http://app.brev.localhost，對外 https://brev.zeoxer.com（Cloudflare Access）
- 設定放 `.env`（不進 git），`run_service` 用 `env_file` 讀入：`DATABASE_URL`、`CLAUDE_CODE_OAUTH_TOKEN`（`claude setup-token` 產生，比照 WokSide）
- AI 辨識：容器裡裝了 Claude Code，伺服器用 `/api/ai/recognize-bean` 呼叫 `claude -p`；瀏覽器連不到本機 bridge（例如手機開網址）時前端會自動改走這條
- 改完程式：`berth redeploy brev app`
