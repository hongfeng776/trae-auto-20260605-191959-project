import { Router, type Request, type Response } from 'express'
import * as customerRepo from '../repositories/customer.repository.js'
import * as riskScoreService from '../services/risk-score.service.js'

const router = Router()

router.get('/', (req: Request, res: Response): void => {
  try {
    const tier = req.query.tier as string | undefined
    const customers = customerRepo.findAll(tier)
    res.json({ success: true, data: customers })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch customers' })
  }
})

router.get('/:id', (req: Request, res: Response): void => {
  try {
    const customer = customerRepo.findById(req.params.id)
    if (!customer) {
      res.status(404).json({ success: false, error: 'Customer not found' })
      return
    }
    const riskScore = riskScoreService.getRiskScore(req.params.id)
    res.json({ success: true, data: { ...customer, riskScore } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch customer' })
  }
})

router.patch('/:id/tier', (req: Request, res: Response): void => {
  try {
    const { tier } = req.body
    if (!tier) {
      res.status(400).json({ success: false, error: 'Tier is required' })
      return
    }
    const customer = customerRepo.findById(req.params.id)
    if (!customer) {
      res.status(404).json({ success: false, error: 'Customer not found' })
      return
    }
    customerRepo.updateTier(req.params.id, tier)
    res.json({ success: true, data: { ...customer, tier } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update tier' })
  }
})

export default router
