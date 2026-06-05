import initSqlJs, { type Database } from 'sql.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { v4 as uuidv4 } from 'uuid'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DB_PATH = path.resolve(__dirname, '..', 'data', 'healthops.db')
const WASM_PATH = path.resolve(__dirname, '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')

let db: Database | null = null

export function getDb(): Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.')
  }
  return db
}

export function saveDb(): void {
  if (!db) return
  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

export async function initDb(): Promise<Database> {
  if (db) return db

  const SQL = await initSqlJs({
    locateFile: () => WASM_PATH,
  })

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(fileBuffer)
    return db
  }

  db = new SQL.Database()
  createTables(db)
  seedData(db)
  saveDb()
  return db
}

function createTables(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, company TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'normal', risk_score REAL NOT NULL DEFAULT 50.0,
      last_active_date TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS follow_up_tasks (
      id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, title TEXT NOT NULL,
      description TEXT DEFAULT '', priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'pending', due_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS outreach_records (
      id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, type TEXT NOT NULL,
      summary TEXT NOT NULL, operator TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS health_trends (
      id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, date TEXT NOT NULL,
      health_score REAL NOT NULL, activity_score REAL NOT NULL, risk_score REAL NOT NULL
    );
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS rules (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL,
      conditions TEXT NOT NULL, weight REAL NOT NULL DEFAULT 1.0,
      threshold REAL, enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)
}

function seedData(db: Database): void {
  const customers = [
    { id: uuidv4(), name: '张伟', company: '华为技术有限公司', tier: 'vip', risk_score: 72.5, last_active_date: '2026-05-28' },
    { id: uuidv4(), name: '李娜', company: '阿里巴巴集团', tier: 'vip', risk_score: 45.2, last_active_date: '2026-06-03' },
    { id: uuidv4(), name: '王强', company: '腾讯科技', tier: 'normal', risk_score: 88.3, last_active_date: '2026-04-15' },
    { id: uuidv4(), name: '刘洋', company: '字节跳动', tier: 'normal', risk_score: 31.8, last_active_date: '2026-06-04' },
    { id: uuidv4(), name: '陈静', company: '京东集团', tier: 'premium', risk_score: 55.6, last_active_date: '2026-05-30' },
    { id: uuidv4(), name: '赵明', company: '美团点评', tier: 'premium', risk_score: 67.9, last_active_date: '2026-05-25' },
    { id: uuidv4(), name: '孙丽', company: '小米科技', tier: 'normal', risk_score: 22.4, last_active_date: '2026-06-02' },
    { id: uuidv4(), name: '周建国', company: '百度在线', tier: 'vip', risk_score: 78.1, last_active_date: '2026-05-20' },
    { id: uuidv4(), name: '吴秀英', company: '网易公司', tier: 'normal', risk_score: 42.7, last_active_date: '2026-05-31' },
    { id: uuidv4(), name: '郑志远', company: '拼多多', tier: 'premium', risk_score: 91.3, last_active_date: '2026-04-01' },
  ]

  const insertCustomer = db.prepare(
    'INSERT INTO customers (id, name, company, tier, risk_score, last_active_date) VALUES (?, ?, ?, ?, ?, ?)'
  )
  for (const c of customers) {
    insertCustomer.run([c.id, c.name, c.company, c.tier, c.risk_score, c.last_active_date])
  }
  insertCustomer.free()

  const taskData = [
    { cid: 0, title: '跟进续约事宜', description: '客户合同即将到期，需要尽快沟通续约', priority: 'high', status: 'pending', due_date: '2026-06-10' },
    { cid: 0, title: '安排产品培训', description: '新功能上线，安排线上培训', priority: 'medium', status: 'pending', due_date: '2026-06-15' },
    { cid: 1, title: '季度业务回顾', description: '准备Q2季度业务回顾材料', priority: 'high', status: 'in_progress', due_date: '2026-06-08' },
    { cid: 2, title: '流失预警处理', description: '客户活跃度持续下降，需紧急跟进', priority: 'urgent', status: 'pending', due_date: '2026-06-05' },
    { cid: 2, title: '客户满意度调查', description: '了解客户不满意的原因', priority: 'high', status: 'pending', due_date: '2026-06-07' },
    { cid: 2, title: '技术支持升级', description: '客户反馈技术问题未解决', priority: 'high', status: 'in_progress', due_date: '2026-06-06' },
    { cid: 3, title: '新需求收集', description: '客户提出新功能需求', priority: 'low', status: 'completed', due_date: '2026-06-01' },
    { cid: 4, title: '升级方案沟通', description: '讨论从基础版升级到高级版', priority: 'medium', status: 'pending', due_date: '2026-06-12' },
    { cid: 4, title: '发票问题处理', description: '客户反馈开票信息有误', priority: 'medium', status: 'completed', due_date: '2026-05-28' },
    { cid: 5, title: 'API接口对接', description: '协助客户完成API集成', priority: 'high', status: 'in_progress', due_date: '2026-06-09' },
    { cid: 5, title: '服务级别协议确认', description: '确认SLA条款细节', priority: 'medium', status: 'pending', due_date: '2026-06-14' },
    { cid: 6, title: '用户增长数据分析', description: '分析客户用户增长趋势', priority: 'low', status: 'completed', due_date: '2026-05-30' },
    { cid: 7, title: '大客户维护计划', description: '制定年度大客户维护方案', priority: 'high', status: 'pending', due_date: '2026-06-11' },
    { cid: 7, title: '高层会面安排', description: '安排与客户高层的战略沟通会', priority: 'urgent', status: 'pending', due_date: '2026-06-06' },
    { cid: 7, title: '定制化需求评估', description: '评估客户提出的定制开发需求', priority: 'medium', status: 'in_progress', due_date: '2026-06-13' },
    { cid: 8, title: '账号权限整理', description: '整理并更新客户账号权限配置', priority: 'low', status: 'pending', due_date: '2026-06-18' },
    { cid: 8, title: '数据迁移协助', description: '帮助客户完成历史数据迁移', priority: 'medium', status: 'pending', due_date: '2026-06-20' },
    { cid: 9, title: '紧急回访', description: '客户多次投诉，需紧急回访', priority: 'urgent', status: 'pending', due_date: '2026-06-05' },
    { cid: 9, title: '退款流程处理', description: '处理客户退款申请', priority: 'high', status: 'in_progress', due_date: '2026-06-07' },
    { cid: 9, title: '竞品分析报告', description: '分析客户转向竞品的可能性', priority: 'high', status: 'pending', due_date: '2026-06-10' },
    { cid: 9, title: '挽留方案制定', description: '制定客户挽留策略', priority: 'urgent', status: 'pending', due_date: '2026-06-06' },
    { cid: 1, title: '功能优化建议反馈', description: '汇总客户提出的优化建议', priority: 'low', status: 'pending', due_date: '2026-06-20' },
  ]

  const insertTask = db.prepare(
    'INSERT INTO follow_up_tasks (id, customer_id, title, description, priority, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )
  for (const t of taskData) {
    insertTask.run([uuidv4(), customers[t.cid].id, t.title, t.description, t.priority, t.status, t.due_date])
  }
  insertTask.free()

  const outreachData = [
    { cid: 0, type: 'phone', summary: '电话沟通续约意向，客户表示需要内部评估', operator: '李明' },
    { cid: 0, type: 'email', summary: '发送续约方案及报价邮件', operator: '李明' },
    { cid: 1, type: 'meeting', summary: '线上会议讨论Q2业务数据', operator: '王芳' },
    { cid: 1, type: 'email', summary: '发送季度报告及改进建议', operator: '王芳' },
    { cid: 1, type: 'phone', summary: '确认新功能培训时间', operator: '王芳' },
    { cid: 2, type: 'phone', summary: '客户反馈使用问题，情绪不满', operator: '张磊' },
    { cid: 2, type: 'visit', summary: '上门拜访了解客户困难', operator: '张磊' },
    { cid: 2, type: 'email', summary: '发送技术问题解决方案', operator: '张磊' },
    { cid: 2, type: 'phone', summary: '跟进问题解决进度', operator: '张磊' },
    { cid: 3, type: 'email', summary: '回复客户关于新功能的问题', operator: '陈丽' },
    { cid: 3, type: 'meeting', summary: '需求评审会议', operator: '陈丽' },
    { cid: 4, type: 'phone', summary: '沟通升级方案和价格', operator: '刘伟' },
    { cid: 4, type: 'email', summary: '发送高级版功能对比文档', operator: '刘伟' },
    { cid: 4, type: 'meeting', summary: '产品演示会议', operator: '刘伟' },
    { cid: 5, type: 'email', summary: '发送API对接文档', operator: '赵强' },
    { cid: 5, type: 'phone', summary: '协助解决API调用问题', operator: '赵强' },
    { cid: 5, type: 'meeting', summary: '技术对接进度同步会', operator: '赵强' },
    { cid: 6, type: 'email', summary: '发送用户增长分析报告', operator: '孙静' },
    { cid: 6, type: 'phone', summary: '讨论下一步增长策略', operator: '孙静' },
    { cid: 7, type: 'visit', summary: '高层战略会面', operator: '周明' },
    { cid: 7, type: 'email', summary: '发送定制化方案初稿', operator: '周明' },
    { cid: 7, type: 'phone', summary: '沟通定制化需求细节', operator: '周明' },
    { cid: 7, type: 'meeting', summary: '技术可行性评估会', operator: '周明' },
    { cid: 8, type: 'email', summary: '发送账号权限说明文档', operator: '吴丽' },
    { cid: 8, type: 'phone', summary: '确认数据迁移时间安排', operator: '吴丽' },
    { cid: 9, type: 'phone', summary: '紧急回访了解投诉详情', operator: '郑伟' },
    { cid: 9, type: 'visit', summary: '上门致歉并沟通解决方案', operator: '郑伟' },
    { cid: 9, type: 'email', summary: '发送退款流程说明', operator: '郑伟' },
    { cid: 9, type: 'phone', summary: '跟进退款进度', operator: '郑伟' },
    { cid: 9, type: 'meeting', summary: '客户挽留策略讨论会', operator: '郑伟' },
    { cid: 0, type: 'meeting', summary: '产品路线图分享会', operator: '李明' },
    { cid: 3, type: 'phone', summary: '确认功能上线时间', operator: '陈丽' },
    { cid: 5, type: 'email', summary: '发送测试环境账号信息', operator: '赵强' },
  ]

  const insertOutreach = db.prepare(
    'INSERT INTO outreach_records (id, customer_id, type, summary, operator, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  )
  for (let i = 0; i < outreachData.length; i++) {
    const o = outreachData[i]
    const daysAgo = Math.floor(Math.random() * 30)
    const date = new Date(Date.now() - daysAgo * 86400000).toISOString().replace('T', ' ').slice(0, 19)
    insertOutreach.run([uuidv4(), customers[o.cid].id, o.type, o.summary, o.operator, date])
  }
  insertOutreach.free()

  const insertTrend = db.prepare(
    'INSERT INTO health_trends (id, customer_id, date, health_score, activity_score, risk_score) VALUES (?, ?, ?, ?, ?, ?)'
  )
  for (const c of customers) {
    let baseHealth = 100 - c.risk_score
    let baseActivity = 40 + Math.random() * 40
    let baseRisk = c.risk_score
    for (let d = 29; d >= 0; d--) {
      const date = new Date(Date.now() - d * 86400000).toISOString().slice(0, 10)
      baseHealth = Math.max(10, Math.min(100, baseHealth + (Math.random() - 0.5) * 6))
      baseActivity = Math.max(5, Math.min(100, baseActivity + (Math.random() - 0.5) * 8))
      baseRisk = Math.max(0, Math.min(100, baseRisk + (Math.random() - 0.5) * 5))
      insertTrend.run([uuidv4(), c.id, date, Math.round(baseHealth * 10) / 10, Math.round(baseActivity * 10) / 10, Math.round(baseRisk * 10) / 10])
    }
  }
  insertTrend.free()

  const rules = [
    {
      id: uuidv4(), name: '高风险客户标记', type: 'tier',
      conditions: JSON.stringify([{ field: 'risk_score', operator: 'gt', value: 80 }]),
      weight: 1.0, threshold: null, enabled: 1,
    },
    {
      id: uuidv4(), name: '不活跃客户降级', type: 'tier',
      conditions: JSON.stringify([{ field: 'last_active_date', operator: 'gt', value: 21 }]),
      weight: 1.0, threshold: null, enabled: 1,
    },
    {
      id: uuidv4(), name: '风险评分计算', type: 'risk_score',
      conditions: JSON.stringify([
        { field: 'risk_score', operator: 'gt', value: 70, weight: 0.4 },
        { field: 'last_active_date', operator: 'gt', value: 14, weight: 0.3 },
      ]),
      weight: 1.0, threshold: 60, enabled: 1,
    },
    {
      id: uuidv4(), name: 'VIP客户风险预警', type: 'tier',
      conditions: JSON.stringify([
        { field: 'risk_score', operator: 'gte', value: 60 },
        { field: 'tier', operator: 'eq', value: 'vip' },
      ]),
      weight: 1.5, threshold: null, enabled: 1,
    },
    {
      id: uuidv4(), name: '低活跃度风险加分', type: 'risk_score',
      conditions: JSON.stringify([{ field: 'last_active_date', operator: 'gt', value: 30 }]),
      weight: 2.0, threshold: 50, enabled: 0,
    },
  ]

  const insertRule = db.prepare(
    'INSERT INTO rules (id, name, type, conditions, weight, threshold, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )
  for (const r of rules) {
    insertRule.run([r.id, r.name, r.type, r.conditions, r.weight, r.threshold, r.enabled])
  }
  insertRule.free()
}
