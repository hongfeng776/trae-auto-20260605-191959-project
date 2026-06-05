import { getDb, saveDb } from '../database.js'

export interface Customer {
  id: string
  name: string
  company: string
  tier: string
  riskScore: number
  lastActiveDate: string
  createdAt: string
}

function rowToCustomer(row: any[]): Customer {
  return {
    id: row[0],
    name: row[1],
    company: row[2],
    tier: row[3],
    riskScore: row[4],
    lastActiveDate: row[5],
    createdAt: row[6],
  }
}

export function findAll(tier?: string): Customer[] {
  const db = getDb()
  let sql = 'SELECT * FROM customers'
  const params: string[] = []
  if (tier) {
    sql += ' WHERE tier = ?'
    params.push(tier)
  }
  sql += ' ORDER BY risk_score DESC'
  const results = db.exec(sql, params)
  if (!results.length) return []
  return results[0].values.map(rowToCustomer)
}

export function findById(id: string): Customer | undefined {
  const db = getDb()
  const results = db.exec('SELECT * FROM customers WHERE id = ?', [id])
  if (!results.length || !results[0].values.length) return undefined
  return rowToCustomer(results[0].values[0])
}

export function updateTier(id: string, tier: string): void {
  const db = getDb()
  db.run('UPDATE customers SET tier = ? WHERE id = ?', [tier, id])
  saveDb()
}

export function updateRiskScore(id: string, score: number): void {
  const db = getDb()
  db.run('UPDATE customers SET risk_score = ? WHERE id = ?', [score, id])
  saveDb()
}
