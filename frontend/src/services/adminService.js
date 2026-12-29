import axios from 'axios'
import { API_BASE } from '../config/api'

export async function getAiLogs() {
  const { data } = await axios.get(`${API_BASE}/api/admin/logs`)
  return data.logs
}
