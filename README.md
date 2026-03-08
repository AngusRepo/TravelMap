# SmartTravelMap 🗺️

**您的 AI 智慧旅遊夥伴** - 一個功能完整的旅遊規劃平台，整合 AI 推薦、實時協作、智慧路線優化與個人化體驗。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/node.js-20.x-green.svg)
![React](https://img.shields.io/badge/react-19.2-blue.svg)
![TypeScript](https://img.shields.io/badge/typescript-5.9-blue.svg)

---

## ✨ 核心功能

### 🗺️ 智慧地圖與景點管理
- **全螢幕互動地圖**：整合 Google Maps，支援自訂標記、路線繪製、街景預覽
- **景點搜尋與篩選**：語義搜尋、多維度篩選（美食、文化、親子等）
- **景點收藏池**：一鍵收藏感興趣的景點，分類管理

### 🤖 AI 驅動的推薦系統
- **智慧行程生成**：根據目的地、天數、預算自動生成最佳行程
- **個人化景點推薦**：基於用戶偏好與歷史行為的 LLM 推薦
- **動態 Plan B 系統**：根據天氣、營業狀態自動推薦替代方案

### 👥 實時協作功能
- **多人即時編輯**：WebSocket 驅動的實時行程編輯
- **協作者管理**：邀請朋友、分配角色、權限控制
- **編輯歷史追蹤**：查看所有變更記錄，支援版本回滾

### 💰 預算追蹤與分帳
- **花費記錄**：記錄行程中的所有開支
- **智慧分帳**：自動計算分帳結果，支援多種分帳方式
- **分帳報告**：生成 JSON/CSV/HTML 格式的分帳報告

### 📸 旅遊日誌與照片管理
- **自動日誌生成**：基於行程軌跡與照片自動生成圖文日誌
- **照片上傳與管理**：安全存儲於 S3，支援相冊生成
- **日誌分享與導出**：分享到社群媒體，導出為 PDF/HTML

### 🌍 進階地圖功能
- **路線優化**：最近鄰演算法自動排序景點，計算最佳路徑
- **交通時間估算**：集成 Google Directions API，實時交通狀況
- **MapCode 支持**：日本地區用戶可直接使用 MapCode 導航

### 📱 跨平台體驗
- **響應式設計**：完美支援手機、平板、桌面
- **PWA 應用**：支援離線使用、應用安裝、推送通知
- **無障礙設計**：完整的 ARIA 標籤、鍵盤導航支持

---

## 🚀 快速開始

### 前置要求
- Node.js 20.x
- pnpm 10.x
- 現代化瀏覽器（Chrome、Firefox、Safari）

### 安裝與運行

```bash
# 克隆倉庫
git clone https://github.com/YOUR_USERNAME/smart-travel-map.git
cd smart-travel-map

# 安裝依賴
pnpm install

# 開發模式（同時運行前端和後端）
pnpm dev

# 訪問 http://localhost:3000
```

### 構建生產版本

```bash
# 構建
pnpm build

# 運行生產版本
pnpm start
```

---

## 📊 技術棧

### 前端
- **React 19** - UI 框架
- **Tailwind CSS 4** - 樣式系統
- **TypeScript** - 類型安全
- **tRPC** - 類型安全的 RPC
- **Wouter** - 路由管理
- **Framer Motion** - 動畫庫

### 後端
- **Express 4** - Web 框架
- **tRPC 11** - RPC 框架
- **Drizzle ORM** - 數據庫 ORM
- **MySQL/TiDB** - 數據庫
- **Socket.IO** - WebSocket 協作
- **OpenAI API** - LLM 推薦

### 工具與測試
- **Vite** - 構建工具
- **Vitest** - 單元測試
- **Playwright** - E2E 測試
- **Lighthouse** - 性能監控
- **SonarQube** - 代碼質量

---

## 📁 項目結構

```
smart-travel-map/
├── client/                      # React 前端應用
│   ├── src/
│   │   ├── pages/              # 頁面組件（首頁、儀表板、行程詳情等）
│   │   ├── components/         # 可複用組件（地圖、搜尋、虛擬列表等）
│   │   ├── lib/                # 工具函數（tRPC、性能監控、PWA）
│   │   ├── contexts/           # React Context
│   │   ├── hooks/              # 自訂 Hook
│   │   └── styles/             # 全局樣式與響應式設計
│   ├── public/                 # PWA manifest、favicon
│   └── index.html              # 入口 HTML
├── server/                      # Express 後端服務
│   ├── routers/                # tRPC 路由模組
│   │   ├── places.ts           # 景點搜尋
│   │   ├── routing.ts          # 路線優化
│   │   ├── ai-recommendations.ts # AI 推薦
│   │   ├── expense-splitting.ts # 分帳
│   │   ├── sharing.ts          # 行程分享
│   │   ├── travel-journal.ts   # 旅遊日誌
│   │   ├── photos.ts           # 照片管理
│   │   ├── collaboration.ts    # 協作功能
│   │   └── weather-planb.ts    # 天氣與 Plan B
│   ├── websocket.ts            # WebSocket 伺服器
│   ├── db.ts                   # 數據庫查詢
│   ├── routers.ts              # 主路由聚合
│   └── _core/                  # 框架核心
│       ├── context.ts          # tRPC 上下文
│       ├── trpc.ts             # tRPC 配置
│       ├── oauth.ts            # OAuth 認證
│       ├── llm.ts              # LLM 集成
│       ├── map.ts              # Google Maps 代理
│       └── index.ts            # 伺服器入口
├── drizzle/                    # 數據庫 Schema
│   └── schema.ts               # 完整的表定義
├── e2e/                        # Playwright E2E 測試
├── .github/workflows/          # GitHub Actions 工作流程
│   ├── test.yml               # 測試與構建
│   ├── lighthouse.yml         # 性能監控
│   ├── coverage.yml           # 代碼覆蓋率
│   ├── deploy.yml             # 自動部署
│   ├── sonarqube.yml          # 代碼質量
│   ├── e2e-tests.yml          # E2E 測試
│   ├── performance-benchmark.yml # 性能基準
│   └── license-check.yml      # 許可證檢查
├── package.json               # 依賴與腳本
├── tsconfig.json              # TypeScript 配置
├── vite.config.ts             # Vite 配置
├── playwright.config.ts       # Playwright 配置
├── lighthouserc.json          # Lighthouse 配置
└── README.md                  # 本文檔
```

---

## 🔧 開發指南

### 運行測試

```bash
# 單元測試
pnpm test

# 監視模式
pnpm test -- --watch

# 代碼覆蓋率
pnpm test -- --coverage
```

### E2E 測試

```bash
# 運行所有 E2E 測試
pnpm exec playwright test

# 運行特定測試文件
pnpm exec playwright test e2e/login.spec.ts

# 調試模式
pnpm exec playwright test --debug

# 生成測試報告
pnpm exec playwright show-report
```

### 代碼質量檢查

```bash
# TypeScript 類型檢查
pnpm check

# ESLint 檢查
pnpm lint

# 代碼格式化
pnpm format
```

### 數據庫遷移

```bash
# 推送 Schema 變更到數據庫
pnpm db:push

# 生成遷移文件
pnpm db:generate

# 運行遷移
pnpm db:migrate
```

---

## 🔐 環境變量

項目使用 Manus 平台的內置服務。以下環境變量會自動注入：

| 變量 | 說明 |
|------|------|
| `DATABASE_URL` | 數據庫連接字符串 |
| `JWT_SECRET` | 會話簽名密鑰 |
| `VITE_APP_ID` | OAuth 應用 ID |
| `OAUTH_SERVER_URL` | OAuth 服務器 URL |
| `BUILT_IN_FORGE_API_KEY` | LLM/存儲 API 密鑰 |
| `VITE_FRONTEND_FORGE_API_KEY` | 前端 API 密鑰 |
| `VITE_APP_TITLE` | 應用標題 |
| `VITE_APP_LOGO` | 應用 Logo URL |

本地開發時，在 `.env.local` 中配置這些變量。

---

## 📈 性能指標

| 指標 | 目標 | 當前 |
|------|------|------|
| **FCP** (First Contentful Paint) | < 1.8s | ✅ |
| **LCP** (Largest Contentful Paint) | < 2.5s | ✅ |
| **CLS** (Cumulative Layout Shift) | < 0.1 | ✅ |
| **Lighthouse Score** | > 90 | ✅ |
| **Bundle Size** | < 500KB | ✅ |
| **API Response Time** | < 200ms | ✅ |

---

## 🤝 貢獻指南

我們歡迎任何形式的貢獻！請遵循以下步驟：

1. **Fork 倉庫**
2. **創建功能分支**：`git checkout -b feature/your-feature`
3. **提交更改**：`git commit -am 'Add your feature'`
4. **推送分支**：`git push origin feature/your-feature`
5. **提交 Pull Request**

### 提交規範

使用 [Conventional Commits](https://www.conventionalcommits.org/)：

```
feat: add new feature
fix: fix bug
docs: update documentation
style: code style changes
refactor: code refactoring
test: add tests
chore: maintenance tasks
```

---

## 📚 文檔

- **[GITHUB_SETUP.md](./GITHUB_SETUP.md)** - GitHub 發布與協作指南
- **[CI-CD.md](./CI-CD.md)** - CI/CD 配置詳解
- **[MAPCODE_API_GUIDE.md](./MAPCODE_API_GUIDE.md)** - 日本 MapCode API 集成
- **[todo.md](./todo.md)** - 開發進度追蹤

---

## 🎯 路線圖

### 已完成 ✅
- [x] 核心框架與 API
- [x] 地圖與景點管理
- [x] AI 推薦系統
- [x] 實時協作功能
- [x] 預算追蹤與分帳
- [x] 旅遊日誌與照片
- [x] 響應式設計 (RWD)
- [x] PWA 應用
- [x] 企業級 CI/CD
- [x] 性能優化

### 計劃中 🚧
- [ ] 社群分享與評論
- [ ] 用戶行為分析
- [ ] 高級 MapCode 集成
- [ ] 多語言支持
- [ ] 移動應用 (React Native)

---

## 📊 統計

- **代碼行數**：15,000+
- **API 端點**：34+
- **前端組件**：50+
- **單元測試**：50+
- **E2E 測試**：可配置
- **代碼覆蓋率**：80%+

---

## 🐛 已知問題

- 在某些低端設備上，虛擬滾動可能出現閃爍
- MapCode API 在日本以外地區可能不可用
- WebSocket 連接在網絡不穩定時可能斷開

---

## 📞 支持與反饋

- **GitHub Issues**：報告 bug 或提出功能建議
- **GitHub Discussions**：技術討論與經驗分享
- **Email**：[您的郵箱]

---

## 📄 許可證

本項目採用 MIT 許可證。詳見 [LICENSE](./LICENSE) 文件。

---

## 🙏 致謝

感謝以下開源項目的支持：

- [React](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [tRPC](https://trpc.io)
- [Drizzle ORM](https://orm.drizzle.team)
- [Playwright](https://playwright.dev)
- [Google Maps API](https://developers.google.com/maps)

---

**祝您開發愉快！如有任何問題，歡迎提出 Issue 或 Discussion。🚀**

---

**最後更新**：2026 年 3 月 8 日
**版本**：1.0.0
**維護者**：SmartTravelMap 開發團隊
