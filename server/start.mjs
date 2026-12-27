import { createServer } from 'node:http'
import { mintRealtimeSession } from './mint.mjs'
const { EXTENSION_ID, SIGN_SPEAK_API_KEY, FREE_LIVE_CONFIRMED } = process.env
const limit = process.argv.includes('--once') ? 1 : 3
let next = 0, used = 0
createServer(async (req,res) => {
  res.setHeader('Cache-Control','no-store')
  const error = (code,message) => { res.writeHead(code); res.end(JSON.stringify({error:message})) }
  if (!/^[a-p]{32}$/.test(EXTENSION_ID || '') || req.headers.origin !== 'chrome-extension://' + EXTENSION_ID ||
    req.headers.host !== '127.0.0.1:8791' || req.url !== '/session' || req.method !== 'POST')
    return error(403,'Check the extension ID in the local server settings.')
  if (!SIGN_SPEAK_API_KEY || FREE_LIVE_CONFIRMED !== 'yes') return error(403,'Live is off. Verify free quota before enabling it.')
  if (Date.now() < next || used >= limit) return error(429,'Local session limit reached. No automatic retries.')
  next = Date.now() + 30000
  used++
  const controller = new AbortController()
  res.on('close', () => controller.abort())
  try {
    const data = await mintRealtimeSession({key:SIGN_SPEAK_API_KEY,fetcher:fetch,clientSignal:controller.signal})
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify(data))
  } catch (e) { error(e.status || 502, e.status ? e.message : 'Session unavailable.') }
}).listen(8791,'127.0.0.1',()=>console.log('Wave session broker: 127.0.0.1:8791'))
