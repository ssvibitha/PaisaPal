import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getAiLogs() {
  const { data } = await axios.get(`${API_BASE}/api/admin/logs`)
  return data.logs
}
