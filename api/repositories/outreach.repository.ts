import { getDb, saveDb } from '../database.js'
import { v4 as uuidv4 } from 'uuid'

export interface OutreachRecord {
  id: string
  customerId: string
  type: string
  summary: string
  operator: string
  createdAt: string
}

function rowToOutreach(row: any[]): OutreachRecord {
  return {
    id: row[0],
    customerId: row[1],
    type: row[2],
    summary: row[3],
    operator: row[4] || '',
    createdAt: row[5],
  }
}

export function findByCustomerId(
  customerId: string,
  page: number,
  limit: number
): { records: OutreachRecord[]; total: number } {
  const db = getDb()
  const countResult = db.exec(
    'SELECT COUNT(*) FROM outreach_records WHERE customer_id = ?',
    [customerId]
  )
  const total = countResult.length ? (countResult[0].values[0][0] as number) : 0

  const offset = (page - 1) * limit
  const results = db.exec(
    'SELECT * FROM outreach_records WHERE customer_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [customerId, limit, offset]
  )
  const records = results.length ? results[0].values.map(rowToOutreach) : []
  return { records, total }
}

export function create(record: Omit<OutreachRecord, 'id' | 'createdAt'>): OutreachRecord {
  const db = getDb()
  const id = uuidv4()
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
  db.run(
    'INSERT INTO outreach_records (id, customer_id, type, summary, operator, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, record.customerId, record.type, record.summary, record.operator, now]
  )
  saveDb()
  return { ...record, id, createdAt: now }
}
