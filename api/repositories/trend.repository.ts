import { getDb } from '../database.js'

export interface HealthTrend {
  id: string
  customerId: string
  date: string
  healthScore: number
  activityScore: number
  riskScore: number
}

function rowToTrend(row: any[]): HealthTrend {
  return {
    id: row[0],
    customerId: row[1],
    date: row[2],
    healthScore: row[3],
    activityScore: row[4],
    riskScore: row[5],
  }
}

export function findByCustomerId(customerId: string, days: number): HealthTrend[] {
  const db = getDb()
  const results = db.exec(
    `SELECT * FROM health_trends WHERE customer_id = ? AND date >= date('now', '-' || ? || ' days') ORDER BY date ASC`,
    [customerId, days]
  )
  if (!results.length) return []
  return results[0].values.map(rowToTrend)
}
