import {judgeGate} from './judge.mjs'
import {batch} from './batch.mjs'
import {checkEncoder} from './normalize.mjs'
import {AppError} from './http.mjs'
import { createServer } from 'node:http'
import { mintRealtimeSession } from './mint.mjs'
const { EXTENSION_ID, SIGN_SPEAK_API_KEY, FREE_LIVE_CONFIRMED, FREE_BATCH_CONFIRMED } = process.env
const gate = process.env.NODE_ENV==='production' || process.env.PUBLIC_HOST ? judgeGate(process.env) : null
let pending = false, retryAt = 0
createServer(async (req,res) => {
  res.setHeader('Cache-Control','no-store')
  const error = (code,message) => { res.writeHead(code); res.end(JSON.stringify({error:message})) }
  if (gate && !gate(req,res)) return
  if (!/^[a-p]{32}$/.test(EXTENSION_ID || '') || req.headers.origin !== 'chrome-extension://' + EXTENSION_ID ||
    (!gate && req.headers.host !== '127.0.0.1:8791') || req.method !== 'POST' || !['/session','/health','/batch','/batch/health'].includes(req.url))
    return error(403,'Check the extension ID in the local server settings.')
  const isBatch = req.url.startsWith('/batch')
  if (isBatch && FREE_BATCH_CONFIRMED !== 'yes') return error(403,'Batch is off. Confirm free Batch access on the broker first.')
  if (!SIGN_SPEAK_API_KEY?.trim()) return error(403,'Configure the broker API key and restart it.')
  if (!isBatch && FREE_LIVE_CONFIRMED !== 'yes') return error(403,'Live is off. Confirm free access in the broker settings and restart it.')
  if (req.url === '/health') { res.writeHead(204); return res.end() }
  if (req.url === '/batch/health') {
    try { await checkEncoder(); res.writeHead(204); return res.end() }
    catch (e) { return error(e.status,e.message) }
  }
  if (pending) return error(409,'A translation request is in progress. Wait for it to finish.')
  if (!isBatch && Date.now() < retryAt) return error(429,'Connection failed recently. Wait a few seconds before retrying.')
  pending = true
  const controller = new AbortController()
  res.on('close', () => controller.abort())
  try {
    const data = isBatch ? await batch(req,SIGN_SPEAK_API_KEY,controller.signal) : await mintRealtimeSession({key:SIGN_SPEAK_API_KEY,fetcher:fetch,clientSignal:controller.signal})
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify(data))
  } catch (e) {
    if (!isBatch) retryAt = Date.now() + (e.status === 429 ? 30000 : 3000)
    error(isBatch && e.status === 503 && /credentials|conversion is unavailable/.test(e.message) ? 403 : e.status || 502, e instanceof AppError ? e.message : e.name === 'TimeoutError' ?
      'Sign-Speak request timed out.' : 'Broker could not start Sign-Speak.')
  } finally { pending = false }
}).listen(gate ? Number(process.env.PORT || 8080) : 8791,gate ? '0.0.0.0' : '127.0.0.1',()=>console.log(gate ? 'Judge broker ready' : 'Wave session broker: 127.0.0.1:8791'))
