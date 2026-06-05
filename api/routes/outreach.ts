import { Router, type Request, type Response } from 'express'
import * as outreachRepo from '../repositories/outreach.repository.js'

const router = Router()

router.get('/:id/outreach', (req: Request, res: Response): void => {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 10
    const result = outreachRepo.findByCustomerId(req.params.id, page, limit)
    res.json({
      success: true,
      data: result.records,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch outreach records' })
  }
})

router.post('/:id/outreach', (req: Request, res: Response): void => {
  try {
    const { type, summary, operator } = req.body
    if (!type || !summary) {
      res.status(400).json({ success: false, error: 'Type and summary are required' })
      return
    }
    const record = outreachRepo.create({
      customerId: req.params.id,
      type,
      summary,
      operator: operator || '',
    })
    res.status(201).json({ success: true, data: record })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create outreach record' })
  }
})

export default router
