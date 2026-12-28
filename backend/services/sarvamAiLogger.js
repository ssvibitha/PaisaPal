import { logSarvamRequest } from '../database.js'

export class SarvamAiLogger {
  static log({ path, statusCode, durationMs, request, response }) {
    logSarvamRequest({
      path,
      statusCode,
      durationMs,
      request,
      response,
    })
  }
}
