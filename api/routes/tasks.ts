import { Router, type Request, type Response } from 'express'
import * as taskRepo from '../repositories/task.repository.js'

const router = Router()

router.get('/:id/tasks', (req: Request, res: Response): void => {
  try {
    const tasks = taskRepo.findByCustomerId(req.params.id)
    res.json({ success: true, data: tasks })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch tasks' })
  }
})

router.post('/:id/tasks', (req: Request, res: Response): void => {
  try {
    const { title, description, priority, status, dueDate } = req.body
    if (!title) {
      res.status(400).json({ success: false, error: 'Title is required' })
      return
    }
    const task = taskRepo.create({
      customerId: req.params.id,
      title,
      description: description || '',
      priority: priority || 'medium',
      status: status || 'pending',
      dueDate: dueDate || null,
    })
    res.status(201).json({ success: true, data: task })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create task' })
  }
})

router.patch('/tasks/:id', (req: Request, res: Response): void => {
  try {
    const { status } = req.body
    if (!status) {
      res.status(400).json({ success: false, error: 'Status is required' })
      return
    }
    taskRepo.updateStatus(req.params.id, status)
    res.json({ success: true, data: { id: req.params.id, status } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update task' })
  }
})

router.delete('/tasks/:id', (req: Request, res: Response): void => {
  try {
    taskRepo.deleteById(req.params.id)
    res.json({ success: true, data: { id: req.params.id } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete task' })
  }
})

export default router
