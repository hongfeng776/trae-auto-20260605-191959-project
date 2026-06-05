import { getDb, saveDb } from '../database.js'
import { v4 as uuidv4 } from 'uuid'

export interface RuleCondition {
  field: string
  operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte'
  value: number | string
  weight?: number
}

export interface Rule {
  id: string
  name: string
  type: string
  conditions: RuleCondition[]
  weight: number
  threshold: number | null
  enabled: boolean
  createdAt: string
  updatedAt: string
}

function rowToRule(row: any[]): Rule {
  return {
    id: row[0],
    name: row[1],
    type: row[2],
    conditions: JSON.parse(row[3]),
    weight: row[4],
    threshold: row[5],
    enabled: row[6] === 1,
    createdAt: row[7],
    updatedAt: row[8],
  }
}

export function findAll(): Rule[] {
  const db = getDb()
  const results = db.exec('SELECT * FROM rules ORDER BY created_at DESC')
  if (!results.length) return []
  return results[0].values.map(rowToRule)
}

export function findById(id: string): Rule | undefined {
  const db = getDb()
  const results = db.exec('SELECT * FROM rules WHERE id = ?', [id])
  if (!results.length || !results[0].values.length) return undefined
  return rowToRule(results[0].values[0])
}

export function create(rule: Omit<Rule, 'id' | 'createdAt' | 'updatedAt'>): Rule {
  const db = getDb()
  const id = uuidv4()
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
  db.run(
    'INSERT INTO rules (id, name, type, conditions, weight, threshold, enabled, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, rule.name, rule.type, JSON.stringify(rule.conditions), rule.weight, rule.threshold, rule.enabled ? 1 : 0, now, now]
  )
  saveDb()
  return { ...rule, id, createdAt: now, updatedAt: now }
}

export function update(id: string, rule: Partial<Omit<Rule, 'id' | 'createdAt'>>): void {
  const db = getDb()
  const existing = findById(id)
  if (!existing) throw new Error('Rule not found')
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
  const name = rule.name ?? existing.name
  const type = rule.type ?? existing.type
  const conditions = rule.conditions ? JSON.stringify(rule.conditions) : JSON.stringify(existing.conditions)
  const weight = rule.weight ?? existing.weight
  const threshold = rule.threshold !== undefined ? rule.threshold : existing.threshold
  const enabled = rule.enabled !== undefined ? (rule.enabled ? 1 : 0) : (existing.enabled ? 1 : 0)
  db.run(
    'UPDATE rules SET name = ?, type = ?, conditions = ?, weight = ?, threshold = ?, enabled = ?, updated_at = ? WHERE id = ?',
    [name, type, conditions, weight, threshold, enabled, now, id]
  )
  saveDb()
}

export function deleteById(id: string): void {
  const db = getDb()
  db.run('DELETE FROM rules WHERE id = ?', [id])
  saveDb()
}
