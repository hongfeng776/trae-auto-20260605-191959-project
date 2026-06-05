import * as trendRepo from '../repositories/trend.repository.js'
import * as outreachRepo from '../repositories/outreach.repository.js'
import * as customerRepo from '../repositories/customer.repository.js'

export interface RiskScoreResult {
  totalScore: number
  dimensions: {
    activity: number
    payment: number
    usage: number
    support: number
  }
  trend: {
    date: string
    score: number
  }[]
}

export function getRiskScore(customerId: string): RiskScoreResult {
  const trends = trendRepo.findByCustomerId(customerId, 30)
  const customer = customerRepo.findById(customerId)

  let activity = 50
  let payment = 50
  let usage = 50
  let support = 50

  if (trends.length > 0) {
    const latestTrend = trends[trends.length - 1]
    activity = Math.round(latestTrend.activityScore)
    usage = Math.round(latestTrend.healthScore)

    const recentTrends = trends.slice(-7)
    const avgActivityChange = recentTrends.length >= 2
      ? (recentTrends[recentTrends.length - 1].activityScore - recentTrends[0].activityScore) / (recentTrends.length - 1)
      : 0
    activity = Math.max(0, Math.min(100, activity + avgActivityChange * 2))
  }

  if (customer) {
    const lastActive = new Date(customer.lastActiveDate)
    const now = new Date()
    const daysSinceActive = Math.floor((now.getTime() - lastActive.getTime()) / 86400000)
    payment = Math.max(0, Math.min(100, 100 - daysSinceActive * 2))
  }

  const outreachResult = outreachRepo.findByCustomerId(customerId, 1, 100)
  const recentOutreach = outreachResult.records.filter((r) => {
    const created = new Date(r.createdAt)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000)
    return created >= thirtyDaysAgo
  })
  const complaintCount = recentOutreach.filter((r) =>
    r.summary.includes('投诉') || r.summary.includes('不满') || r.summary.includes('退款')
  ).length
  support = Math.max(0, Math.min(100, 80 - complaintCount * 20 + recentOutreach.length * 3))

  const totalScore = Math.round(
    activity * 0.25 + payment * 0.25 + usage * 0.3 + support * 0.2
  )

  const trend = trends.map((t) => ({
    date: t.date,
    score: Math.round((t.healthScore * 0.4 + t.activityScore * 0.3 + (100 - t.riskScore) * 0.3) * 10) / 10,
  }))

  return {
    totalScore,
    dimensions: {
      activity: Math.round(activity),
      payment: Math.round(payment),
      usage: Math.round(usage),
      support: Math.round(support),
    },
    trend,
  }
}
