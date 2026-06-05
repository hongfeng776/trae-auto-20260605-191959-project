## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        "Vue 3 + TypeScript"
        "Vue Router"
        "Tailwind CSS"
        "ECharts"
        "Pinia 状态管理"
    end
    subgraph "后端层"
        "Express.js + TypeScript"
        "规则引擎模块"
        "REST API"
    end
    subgraph "数据层"
        "SQLite (better-sqlite3)"
        "Mock 种子数据"
    end
    "Vue 3 + TypeScript" --> "REST API"
    "REST API" --> "SQLite (better-sqlite3)"
    "规则引擎模块" --> "SQLite (better-sqlite3)"
    "规则引擎模块" --> "REST API"
```

## 2. 技术说明

- **前端**：Vue 3 + TypeScript + Tailwind CSS + Vite
- **初始化工具**：vite-init (vue-express-ts 模板)
- **状态管理**：Pinia
- **图表库**：ECharts (vue-echarts)
- **图标**：lucide-vue-next
- **后端**：Express.js + TypeScript (ESM)
- **数据库**：SQLite (better-sqlite3)，轻量零配置
- **规则引擎**：后端内置，基于条件-权重-阈值的简单规则计算

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 运营工作台主页面（客户选择+健康度总览+任务+记录+趋势图） |
| `/rules` | 规则管理页面（规则列表+编辑器） |

## 4. API 定义

### 4.1 客户相关

```typescript
interface Customer {
  id: string
  name: string
  company: string
  tier: "high_value" | "normal" | "warning" | "churn_risk"
  riskScore: number
  lastActiveDate: string
  createdAt: string
}

// GET /api/customers - 获取客户列表，支持 ?tier=xxx 筛选
// GET /api/customers/:id - 获取客户详情
```

### 4.2 风险评分

```typescript
interface RiskScore {
  customerId: string
  totalScore: number
  dimensions: {
    activity: number
    payment: number
    usage: number
    support: number
  }
  trend: { date: string; score: number }[]
}

// GET /api/customers/:id/risk-score - 获取客户风险评分
```

### 4.3 跟进任务

```typescript
interface FollowUpTask {
  id: string
  customerId: string
  title: string
  description: string
  priority: "high" | "medium" | "low"
  status: "pending" | "in_progress" | "completed"
  dueDate: string
  createdAt: string
}

// GET /api/customers/:id/tasks - 获取客户任务列表
// POST /api/customers/:id/tasks - 创建任务
// PATCH /api/tasks/:id - 更新任务状态
// DELETE /api/tasks/:id - 删除任务
```

### 4.4 触达记录

```typescript
interface OutreachRecord {
  id: string
  customerId: string
  type: "call" | "email" | "meeting" | "wechat"
  summary: string
  operator: string
  createdAt: string
}

// GET /api/customers/:id/outreach - 获取触达记录，支持 ?page=1&limit=10 分页
// POST /api/customers/:id/outreach - 新增触达记录
```

### 4.5 健康度趋势

```typescript
interface HealthTrend {
  customerId: string
  metrics: {
    date: string
    healthScore: number
    activityScore: number
    riskScore: number
  }[]
}

// GET /api/customers/:id/trend - 获取健康度趋势，支持 ?days=30 时间范围
```

### 4.6 规则管理

```typescript
interface Rule {
  id: string
  name: string
  type: "tier" | "risk_score"
  conditions: {
    field: string
    operator: "gt" | "lt" | "eq" | "gte" | "lte"
    value: number | string
  }[]
  weight: number
  threshold?: number
  enabled: boolean
  createdAt: string
  updatedAt: string
}

// GET /api/rules - 获取规则列表
// POST /api/rules - 创建规则
// PUT /api/rules/:id - 更新规则
// DELETE /api/rules/:id - 删除规则
// POST /api/rules/execute - 手动触发规则引擎计算
```

## 5. 服务端架构图

```mermaid
graph LR
    "Router" --> "Controller"
    "Controller" --> "Service"
    "Service" --> "Repository"
    "Service" --> "RuleEngine"
    "Repository" --> "SQLite"
    "RuleEngine" --> "Repository"
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "Customer" ||--o{ "FollowUpTask" : "has"
    "Customer" ||--o{ "OutreachRecord" : "has"
    "Customer" ||--o{ "HealthTrend" : "has"
    "Rule" ||--o{ "Customer" : "applies_to"

    "Customer" {
        string id PK
        string name
        string company
        string tier
        float risk_score
        string last_active_date
        string created_at
    }
    "FollowUpTask" {
        string id PK
        string customer_id FK
        string title
        string description
        string priority
        string status
        string due_date
        string created_at
    }
    "OutreachRecord" {
        string id PK
        string customer_id FK
        string type
        string summary
        string operator
        string created_at
    }
    "HealthTrend" {
        string id PK
        string customer_id FK
        string date
        float health_score
        float activity_score
        float risk_score
    }
    "Rule" {
        string id PK
        string name
        string type
        string conditions
        float weight
        float threshold
        boolean enabled
        string created_at
        string updated_at
    }
```

### 6.2 数据定义语言

```sql
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'normal',
  risk_score REAL NOT NULL DEFAULT 50.0,
  last_active_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS follow_up_tasks (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'pending',
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS outreach_records (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  type TEXT NOT NULL,
  summary TEXT NOT NULL,
  operator TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS health_trends (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  date TEXT NOT NULL,
  health_score REAL NOT NULL,
  activity_score REAL NOT NULL,
  risk_score REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS rules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  conditions TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 1.0,
  threshold REAL,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tasks_customer ON follow_up_tasks(customer_id);
CREATE INDEX IF NOT EXISTS idx_outreach_customer ON outreach_records(customer_id);
CREATE INDEX IF NOT EXISTS idx_trend_customer_date ON health_trends(customer_id, date);
```
