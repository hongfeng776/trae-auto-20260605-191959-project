import { getDb, saveDb } from '../database.js'
import { v4 as uuidv4 } from 'uuid'

export interface FollowUpTask {
  id: string
  customerId: string
  title: string
  description: string
  priority: string
  status: string
  dueDate: string | null
  createdAt: string
}

function rowToTask(row: any[]): FollowUpTask {
  return {
    id: row[0],
    customerId: row[1],
    title: row[2],
    description: row[3] || '',
    priority: row[4],
    status: row[5],
    dueDate: row[6],
    createdAt: row[7],
  }
}

export function findByCustomerId(customerId: string): FollowUpTask[] {
  const db = getDb()
  const results = db.exec(
    'SELECT * FROM follow_up_tasks WHERE customer_id = ? ORDER BY created_at DESC',
    [customerId]
  )
  if (!results.length) return []
  return results[0].values.map(rowToTask)
}

export function create(task: Omit<FollowUpTask, 'id' | 'createdAt'>): FollowUpTask {
  const db = getDb()
  const id = uuidv4()
  db.run(
    'INSERT INTO follow_up_tasks (id, customer_id, title, description, priority, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, task.customerId, task.title, task.description, task.priority, task.status, task.dueDate]
  )
  saveDb()
  return { ...task, id, createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19) }
}

export function updateStatus(id: string, status: string): void {
  const db = getDb()
  db.run('UPDATE follow_up_tasks SET status = ? WHERE id = ?', [status, id])
  saveDb()
}

export function deleteById(id: string): void {
  const db = getDb()
  db.run('DELETE FROM follow_up_tasks WHERE id = ?', [id])
  saveDb()
}
