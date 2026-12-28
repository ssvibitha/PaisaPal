import express from 'express'
import { getSarvamLogs } from '../database.js'

const router = express.Router()

router.get('/logs', (req, res) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 100, 1), 500)
    res.json({ logs: getSarvamLogs(limit) })
  } catch (error) {
    console.error('Failed to load Sarvam AI logs:', error)
    res.status(500).json({ error: 'Failed to load Sarvam AI logs.' })
  }
})

export default router
