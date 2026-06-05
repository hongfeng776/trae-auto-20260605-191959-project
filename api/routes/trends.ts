import { Router, type Request, type Response } from 'express'
import * as trendRepo from '../repositories/trend.repository.js'

const router = Router()

router.get('/:id/trend', (req: Request, res: Response): void => {
  try {
    const days = parseInt(req.query.days as string) || 30
    const trends = trendRepo.findByCustomerId(req.params.id, days)
    res.json({ success: true, data: trends })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch trends' })
  }
})

export default router
