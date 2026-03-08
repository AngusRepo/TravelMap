# SmartTravelMap - GitHub 發布指南

這是一份完整的 SmartTravelMap 旅遊規劃平台源代碼。本指南將幫助您快速將項目發布到 GitHub。

## 📋 前置要求

- GitHub 帳戶
- Git 已安裝
- Node.js 20.x 與 pnpm 10.x

## 🚀 快速開始 - 三步發布到 GitHub

### 步驟 1：創建 GitHub 倉庫

1. 訪問 [GitHub](https://github.com/new)
2. 創建新倉庫，名稱為 `smart-travel-map`
3. **不要** 初始化 README、.gitignore 或 License（我們已有）
4. 複製倉庫 URL（HTTPS 或 SSH）

### 步驟 2：初始化本地 Git 倉庫

```bash
cd /home/ubuntu/smart-travel-map

# 初始化 Git（如果還未初始化）
git init

# 添加遠程倉庫
git remote add origin https://github.com/YOUR_USERNAME/smart-travel-map.git

# 或使用 SSH
git remote add origin git@github.com:YOUR_USERNAME/smart-travel-map.git

# 驗證遠程倉庫
git remote -v
```

### 步驟 3：推送代碼到 GitHub

```bash
# 添加所有文件
git add .

# 創建初始提交
git commit -m "Initial commit: SmartTravelMap - AI-powered travel planning platform"

# 推送到 GitHub（首次推送）
git branch -M main
git push -u origin main

# 後續推送只需要
git push
```

---

## 📁 項目結構

```
smart-travel-map/
├── client/                    # React 前端應用
│   ├── src/
│   │   ├── pages/            # 頁面組件
│   │   ├── components/       # 可複用組件
│   │   ├── lib/              # 工具函數
│   │   └── styles/           # 全局樣式
│   ├── public/               # 靜態資源（PWA manifest）
│   └── index.html            # 入口 HTML
├── server/                    # Express 後端服務
│   ├── routers/              # tRPC 路由模組
│   ├── websocket.ts          # WebSocket 協作
│   ├── db.ts                 # 數據庫查詢
│   └── _core/                # 框架核心（OAuth、LLM）
├── drizzle/                  # 數據庫 Schema
├── e2e/                      # Playwright E2E 測試
├── .github/workflows/        # GitHub Actions 工作流程
├── package.json              # 依賴與腳本
└── README.md                 # 項目文檔
```

---

## 🔧 開發環境設置

### 安裝依賴

```bash
pnpm install
```

### 開發模式

```bash
# 同時運行前端和後端
pnpm dev

# 訪問 http://localhost:3000
```

### 構建生產版本

```bash
pnpm build
pnpm start
```

### 運行測試

```bash
# 單元測試
pnpm test

# E2E 測試（需要開發服務器運行）
pnpm exec playwright test

# 代碼檢查
pnpm check
```

---

## 🔐 環境變量配置

項目使用 Manus 平台的內置服務，以下環境變量會自動注入：

- `DATABASE_URL` - 數據庫連接字符串
- `JWT_SECRET` - 會話簽名密鑰
- `VITE_APP_ID` - OAuth 應用 ID
- `OAUTH_SERVER_URL` - OAuth 服務器 URL
- `BUILT_IN_FORGE_API_KEY` - LLM/存儲 API 密鑰
- `VITE_FRONTEND_FORGE_API_KEY` - 前端 API 密鑰

如果在本地開發，請在 `.env.local` 中配置這些變量。

---

## 📊 CI/CD 工作流程

項目包含 8 個自動化工作流程：

| 工作流程 | 觸發條件 | 功能 |
|---------|---------|------|
| `test.yml` | Push/PR | 運行測試、構建、安全掃描 |
| `lighthouse.yml` | Push/PR | 性能監控、Lighthouse CI |
| `coverage.yml` | Push/PR | 代碼覆蓋率報告 |
| `deploy.yml` | Push main | 自動部署到生產環境 |
| `sonarqube.yml` | Push/PR | 代碼質量分析 |
| `e2e-tests.yml` | Push/PR | 端到端測試 |
| `performance-benchmark.yml` | 每日 2 AM | 性能基準測試 |
| `license-check.yml` | Push/PR | 許可證合規檢查 |

### 啟用 GitHub Actions

1. 進入倉庫設置 → **Actions** → **General**
2. 確保 **Actions permissions** 設置為 **Allow all actions**
3. 工作流程會在下次 Push 時自動運行

---

## 🤝 與 Claude 協作開發

### 分享倉庫

1. 將倉庫 URL 分享給 Claude：`https://github.com/YOUR_USERNAME/smart-travel-map`
2. Claude 可以查看代碼、提出改進建議

### 協作工作流程

```bash
# 1. 創建功能分支
git checkout -b feature/your-feature-name

# 2. 進行開發與提交
git add .
git commit -m "feat: add your feature description"

# 3. 推送分支到 GitHub
git push origin feature/your-feature-name

# 4. 在 GitHub 上創建 Pull Request (PR)
# - 描述您的更改
# - 請求 Claude 進行代碼審查
# - 解決反饋意見

# 5. 合併到 main 分支
# 在 GitHub 上點擊 "Merge pull request"

# 6. 刪除本地分支
git branch -d feature/your-feature-name
```

### 使用 GitHub Issues 追蹤功能

1. 在倉庫中創建 Issue
2. 標籤分類（bug、feature、enhancement）
3. 分配給 Claude 或其他開發者
4. 在 PR 中引用 Issue：`Closes #123`

---

## 📚 關鍵文檔

- **[README.md](./README.md)** - 項目概述與功能說明
- **[CI-CD.md](./CI-CD.md)** - CI/CD 配置詳解
- **[MAPCODE_API_GUIDE.md](./MAPCODE_API_GUIDE.md)** - 日本 MapCode API 集成指南
- **[todo.md](./todo.md)** - 開發進度追蹤

---

## 🎯 下一步建議

1. **編寫 E2E 測試**：在 `e2e/` 目錄中添加登入、行程創建等測試
2. **實現 MapCode 集成**：使用 MAPCODE_API_GUIDE.md 中的代碼
3. **添加社群功能**：行程分享、評論、點讚
4. **性能優化**：監控 Lighthouse 分數，優化首屏加載
5. **用戶分析**：集成分析 SDK，追蹤用戶行為

---

## 🐛 故障排除

### 推送失敗

```bash
# 檢查遠程倉庫
git remote -v

# 如果 URL 錯誤，更新遠程倉庫
git remote set-url origin https://github.com/YOUR_USERNAME/smart-travel-map.git

# 重試推送
git push -u origin main
```

### 合併衝突

```bash
# 拉取最新代碼
git pull origin main

# 解決衝突後提交
git add .
git commit -m "Resolve merge conflicts"
git push origin main
```

### 本地更改被覆蓋

```bash
# 查看狀態
git status

# 保存本地更改
git stash

# 拉取最新代碼
git pull origin main

# 恢復本地更改
git stash pop
```

---

## 📞 支持

如有問題，請：

1. 查看 [GitHub Issues](https://github.com/YOUR_USERNAME/smart-travel-map/issues)
2. 檢查 [CI/CD 日誌](https://github.com/YOUR_USERNAME/smart-travel-map/actions)
3. 與 Claude 討論技術問題

---

**祝您開發愉快！🚀**
