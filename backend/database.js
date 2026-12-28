import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dataDirectory = join(dirname(fileURLToPath(import.meta.url)), 'data')
mkdirSync(dataDirectory, { recursive: true })

const database = new Database(join(dataDirectory, 'paisa-pal.sqlite'))
database.pragma('journal_mode = WAL')
database.exec(`
  CREATE TABLE IF NOT EXISTS ai_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    duration_ms INTEGER NOT NULL,
    request_json TEXT NOT NULL,
    response_json TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ai_logs_created_at ON ai_logs (created_at DESC);
`)

const insertAiLog = database.prepare(`
  INSERT INTO ai_logs (
    created_at, method, path, status_code, duration_ms, request_json, response_json
  ) VALUES (?, ?, ?, ?, ?, ?, ?)
`)

const selectAiLogs = database.prepare(`
  SELECT id, created_at, method, path, status_code, duration_ms, request_json, response_json
  FROM ai_logs
  ORDER BY id DESC
  LIMIT ?
`)

function serialize(value) {
  return JSON.stringify(value ?? null)
}

export function logSarvamRequest({ path, statusCode, durationMs, request, response }) {
  insertAiLog.run(
    new Date().toISOString(),
    'POST',
    path,
    statusCode,
    durationMs,
    serialize(request),
    serialize(response),
  )
}

export function getSarvamLogs(limit = 100) {
  return selectAiLogs.all(limit).map((log) => ({
    id: log.id,
    createdAt: log.created_at,
    method: log.method,
    path: log.path,
    statusCode: log.status_code,
    durationMs: log.duration_ms,
    request: JSON.parse(log.request_json),
    response: JSON.parse(log.response_json),
  }))
}
