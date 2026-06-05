import * as ruleRepo from '../repositories/rule.repository.js'
import * as customerRepo from '../repositories/customer.repository.js'

function evaluateCondition(
  condition: ruleRepo.RuleCondition,
  customer: customerRepo.Customer
): boolean {
  let fieldValue: number | string

  if (condition.field === 'last_active_date') {
    const lastActive = new Date(customer.lastActiveDate)
    const now = new Date()
    fieldValue = Math.floor((now.getTime() - lastActive.getTime()) / 86400000)
  } else if (condition.field === 'risk_score') {
    fieldValue = customer.riskScore
  } else if (condition.field === 'tier') {
    fieldValue = customer.tier
  } else {
    const key = condition.field as keyof customerRepo.Customer
    fieldValue = customer[key] as number | string
  }

  const condValue = condition.value

  switch (condition.operator) {
    case 'gt':
      return typeof fieldValue === 'number' && typeof condValue === 'number'
        ? fieldValue > condValue
        : String(fieldValue) > String(condValue)
    case 'lt':
      return typeof fieldValue === 'number' && typeof condValue === 'number'
        ? fieldValue < condValue
        : String(fieldValue) < String(condValue)
    case 'eq':
      return fieldValue == condValue
    case 'gte':
      return typeof fieldValue === 'number' && typeof condValue === 'number'
        ? fieldValue >= condValue
        : String(fieldValue) >= String(condValue)
    case 'lte':
      return typeof fieldValue === 'number' && typeof condValue === 'number'
        ? fieldValue <= condValue
        : String(fieldValue) <= String(condValue)
    default:
      return false
  }
}

export function executeRules(): { customersUpdated: number } {
  const rules = ruleRepo.findAll().filter((r) => r.enabled)
  const customers = customerRepo.findAll()
  let customersUpdated = 0

  for (const rule of rules) {
    if (rule.type === 'tier') {
      for (const customer of customers) {
        const allMatch = rule.conditions.every((cond) =>
          evaluateCondition(cond, customer)
        )
        if (allMatch && customer.tier !== 'at_risk') {
          customerRepo.updateTier(customer.id, 'at_risk')
          customersUpdated++
        }
      }
    } else if (rule.type === 'risk_score') {
      for (const customer of customers) {
        let weightedSum = 0
        let totalWeight = 0
        for (const cond of rule.conditions) {
          const condWeight = cond.weight ?? 1.0
          totalWeight += condWeight
          if (evaluateCondition(cond, customer)) {
            weightedSum += condWeight
          }
        }
        const contribution = totalWeight > 0 ? (weightedSum / totalWeight) * rule.weight * 100 : 0
        if (rule.threshold !== null && contribution >= rule.threshold) {
          const newScore = Math.min(100, customer.riskScore + contribution * 0.1)
          customerRepo.updateRiskScore(customer.id, Math.round(newScore * 10) / 10)
          customersUpdated++
        }
      }
    }
  }

  return { customersUpdated }
}
