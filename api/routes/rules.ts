import { Router, type Request, type Response } from 'express'
import * as ruleRepo from '../repositories/rule.repository.js'
import { executeRules } from '../services/rule-engine.service.js'

const router = Router()

router.get('/', (req: Request, res: Response): void => {
  try {
    const rules = ruleRepo.findAll()
    res.json({ success: true, data: rules })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch rules' })
  }
})

router.post('/', (req: Request, res: Response): void => {
  try {
    const { name, type, conditions, weight, threshold, enabled } = req.body
    if (!name || !type || !conditions) {
      res.status(400).json({ success: false, error: 'Name, type, and conditions are required' })
      return
    }
    const rule = ruleRepo.create({
      name,
      type,
      conditions,
      weight: weight ?? 1.0,
      threshold: threshold ?? null,
      enabled: enabled ?? true,
    })
    res.status(201).json({ success: true, data: rule })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create rule' })
  }
})

router.put('/:id', (req: Request, res: Response): void => {
  try {
    const existing = ruleRepo.findById(req.params.id)
    if (!existing) {
      res.status(404).json({ success: false, error: 'Rule not found' })
      return
    }
    const { name, type, conditions, weight, threshold, enabled } = req.body
    ruleRepo.update(req.params.id, {
      name,
      type,
      conditions,
      weight,
      threshold,
      enabled,
    })
    const updated = ruleRepo.findById(req.params.id)
    res.json({ success: true, data: updated })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update rule' })
  }
})

router.delete('/:id', (req: Request, res: Response): void => {
  try {
    const existing = ruleRepo.findById(req.params.id)
    if (!existing) {
      res.status(404).json({ success: false, error: 'Rule not found' })
      return
    }
    ruleRepo.deleteById(req.params.id)
    res.json({ success: true, data: { id: req.params.id } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete rule' })
  }
})

router.post('/execute', (req: Request, res: Response): void => {
  try {
    const result = executeRules()
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to execute rules' })
  }
})

export default router
