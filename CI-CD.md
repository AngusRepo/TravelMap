# SmartTravelMap CI/CD 管道指南

## 概述

本文檔描述 SmartTravelMap 的持續集成與持續部署（CI/CD）管道。該管道自動化了測試、構建、性能檢查和部署流程。

---

## GitHub Actions 工作流程

### 1. 測試與質量檢查 (`test.yml`)

**觸發條件**：
- 推送到 `main` 或 `develop` 分支
- 拉取請求到 `main` 或 `develop` 分支

**工作內容**：
- **TypeScript 檢查**：驗證類型安全性
- **ESLint 檢查**：代碼風格驗證
- **單元測試**：運行 Vitest 測試套件
- **代碼覆蓋率**：上傳到 Codecov
- **安全審計**：檢查依賴漏洞
- **構建驗證**：確保項目能成功構建

**矩陣配置**：
- Node.js 18.x 和 20.x
- 所有測試必須通過才能進行部署

### 2. Lighthouse 性能檢查 (`lighthouse.yml`)

**觸發條件**：
- 推送到 `main` 或 `develop` 分支
- 拉取請求到 `main` 或 `develop` 分支

**性能指標**：
- **Performance**: 最少 75%
- **Accessibility**: 最少 90%
- **Best Practices**: 最少 85%
- **SEO**: 最少 85%

**核心指標**：
- **FCP** (First Contentful Paint): < 2500ms
- **LCP** (Largest Contentful Paint): < 4000ms
- **CLS** (Cumulative Layout Shift): < 0.1
- **TBT** (Total Blocking Time): < 300ms

**功能**：
- 自動評論 PR 性能結果
- Bundle 大小分析
- 性能趨勢追蹤

### 3. 代碼覆蓋率報告 (`coverage.yml`)

**觸發條件**：
- 推送到 `main` 或 `develop` 分支
- 拉取請求到 `main` 或 `develop` 分支

**覆蓋率門檻**：
- **Statements**: ≥ 70%
- **Branches**: ≥ 60%
- **Functions**: ≥ 70%
- **Lines**: ≥ 70%

**功能**：
- 上傳覆蓋率報告到 Codecov
- 自動評論 PR 覆蓋率結果
- 門檻檢查（未達標則失敗）

### 4. 自動部署 (`deploy.yml`)

**觸發條件**：
- 推送到 `main` 分支
- 手動觸發 (`workflow_dispatch`)

**部署階段**：

1. **測試與構建**
   - 運行完整測試套件
   - TypeScript 類型檢查
   - 生成生產構建

2. **部署到生產**
   - 使用 Manus API 部署
   - 環境變數配置
   - 部署狀態追蹤

3. **部署後測試**
   - 煙霧測試
   - Lighthouse 審計
   - 性能驗證

4. **監控與通知**
   - Slack 通知
   - GitHub 部署狀態
   - 失敗回滾機制

---

## 配置文件

### lighthouserc.json

定義 Lighthouse 性能預算和斷言規則。

```json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:3000"],
      "numberOfRuns": 3
    },
    "assert": {
      "preset": "lighthouse:recommended",
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.75 }]
      }
    }
  }
}
```

### .eslintrc.json

ESLint 配置，包括：
- TypeScript 支持
- React 規則
- React Hooks 規則
- Import 排序

### .prettierrc.json

Prettier 代碼格式化配置。

---

## 環境變數與秘密

### 必需的 GitHub Secrets

1. **MANUS_API_KEY**
   - Manus 平台 API 密鑰
   - 用於部署和 API 調用

2. **MANUS_PROJECT_ID**
   - Manus 項目 ID
   - 用於部署目標識別

3. **SNYK_TOKEN**
   - Snyk 安全掃描令牌
   - 用於依賴漏洞檢查

4. **SLACK_WEBHOOK**
   - Slack Webhook URL
   - 用於部署通知

### 設置方法

1. 進入 GitHub 倉庫設置
2. 選擇 "Secrets and variables" → "Actions"
3. 點擊 "New repository secret"
4. 輸入名稱和值

---

## 本地開發

### 運行測試

```bash
# 運行所有測試
pnpm test

# 運行特定測試文件
pnpm test server/phase1.test.ts

# 生成覆蓋率報告
pnpm test -- --coverage

# 監視模式
pnpm test -- --watch
```

### 代碼檢查

```bash
# TypeScript 檢查
pnpm check

# ESLint 檢查
pnpm lint

# Prettier 格式檢查
pnpm format --check

# 自動修復
pnpm format
```

### 構建驗證

```bash
# 構建項目
pnpm build

# 啟動開發服務器
pnpm dev
```

---

## 分支策略

### main 分支
- 生產環境代碼
- 受保護分支
- 需要通過所有檢查
- 自動部署到生產

### develop 分支
- 開發環境代碼
- 集成分支
- 需要通過所有檢查
- 可選部署到測試環境

### 功能分支
- 命名規則：`feature/feature-name`
- 從 `develop` 創建
- 創建 PR 到 `develop`

---

## 故障排除

### 測試失敗

1. 檢查本地測試是否通過
2. 查看 GitHub Actions 日誌
3. 檢查環境變數配置
4. 驗證依賴版本

### 性能檢查失敗

1. 檢查 Lighthouse 報告
2. 優化性能指標
3. 檢查 Bundle 大小
4. 驗證資源加載

### 部署失敗

1. 檢查構建日誌
2. 驗證環境變數
3. 檢查 API 密鑰
4. 查看部署日誌

---

## 最佳實踐

1. **定期運行本地測試**
   - 在推送前運行 `pnpm test`
   - 確保代碼質量

2. **保持分支最新**
   - 定期從 `develop` 拉取更新
   - 避免合併衝突

3. **編寫有意義的提交信息**
   - 遵循 Conventional Commits
   - 例如：`feat: add weather API integration`

4. **監控 CI/CD 管道**
   - 定期檢查工作流程狀態
   - 及時修復失敗

5. **優化性能**
   - 定期檢查 Lighthouse 報告
   - 維持高性能標準

---

## 相關資源

- [GitHub Actions 文檔](https://docs.github.com/en/actions)
- [Lighthouse CI 文檔](https://github.com/GoogleChrome/lighthouse-ci)
- [Codecov 文檔](https://docs.codecov.com/)
- [ESLint 文檔](https://eslint.org/docs/)
- [Prettier 文檔](https://prettier.io/docs/)
