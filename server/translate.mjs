import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { AppError, fetchResponse, providerError } from './http.mjs'

const endpoint = 'https://api.sign-speak.com/v1/sign/translations'

function retryDelay(response) {
  const value = response.headers.get('Retry-After')
  if (!value) return null
  const milliseconds = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now()
  return Number.isFinite(milliseconds) ? Math.max(0, milliseconds) : null
}

function statusDelay(response, floor) {
  const remaining = response.headers.get('x-ratelimit-remaining-requests')
  const reset = response.headers.get('x-ratelimit-reset-requests')?.match(/^(\d+(?:\.\d+)?)s$/)
  // Keep the existing cadence and reserve requests for submissions and cancellation.
  const windowDelay = remaining !== null && Number(remaining) <= 2 && reset ? Number(reset[1]) * 1000 : 0
  return Math.min(55000, Math.max(floor, windowDelay, retryDelay(response) ?? 0))
}

export async function translateSignSpeak({ bytes, mimeType, key, fetcher, clientSignal, pollMs = 1200, onTiming }) {
  const signal = AbortSignal.any([clientSignal, AbortSignal.timeout(55000)])
  const headers = { Authorization: 'Bearer ' + key }
  const request = (url, options) => fetchResponse(fetcher, url, { headers, signal, ...options }, 'Sign-Speak')
  async function readJob(response) {
    const data = await response.json().catch(() => null)
    signal.throwIfAborted()
    if (response.ok && data) return data
    throw providerError(response, 'Sign-Speak', data)
  }
  let jobUrl
  let pending = false
  try {
    const prepared = performance.now()
    const body = JSON.stringify({
      model: 'iris.5.glance', sign_language: 'ase', language: 'en',
      input: { data: bytes.toString('base64'), mime_type: mimeType },
    })
    onTiming?.('signPrepare', performance.now() - prepared)
    const submitted = performance.now()
    let response = await request(endpoint, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body,
    })
    let job = await readJob(response)
    const accepted = performance.now()
    onTiming?.('signSubmit', accepted - submitted)
    if (typeof job.id !== 'string' || !/^slrtx_[a-z\d_-]+$/i.test(job.id)) {
      throw new AppError(502, 'Sign-Speak returned an invalid job identifier.')
    }
    jobUrl = endpoint + '/' + job.id
    let waiting = 0, checking = 0
    while (['queued', 'in_progress'].includes(job.status)) {
      pending = true
      const beforeWait = performance.now()
      // Respect the local polling floor and any longer server-directed delay.
      // Cap the timer at the request deadline to avoid timer overflow.
      await delay(statusDelay(response, pollMs), undefined, { signal })
      const beforeCheck = performance.now()
      waiting += beforeCheck - beforeWait
      response = await request(jobUrl)
      if (response.status === 429 && retryDelay(response) !== null) {
        await response.body?.cancel()
      } else {
        job = await readJob(response)
      }
      checking += performance.now() - beforeCheck
    }
    pending = false
    if (process.env.BATCH_DIAGNOSTICS === 'yes') console.log('Batch job:',
      job.status !== 'completed' ? 'not completed' : typeof job.text !== 'string' ?
        'completed, invalid text field' : job.text.trim() ? 'completed, nonempty' : 'completed, empty')
    if (job.status !== 'completed') {
      if (job.error?.code === 'unsupported_media') throw new AppError(422, 'Sign-Speak could not read this recording format.')
      if (job.error?.code === 'quota_exceeded') throw new AppError(429, 'Sign-Speak has no available quota.')
      throw new AppError(502, 'Sign-Speak translation failed. Try another clip.')
    }
    if (typeof job.text !== 'string') throw new AppError(502,'Completed Batch job has no text field.')
    onTiming?.('signPollWait', waiting)
    onTiming?.('signPollHttp', checking)
    onTiming?.('signAfterSubmit', performance.now() - accepted)
    if (Number.isFinite(job.created_at) && Number.isFinite(job.completed_at) && job.completed_at >= job.created_at) {
      onTiming?.('signServerJob', (job.completed_at - job.created_at) * 1000)
      if (Number.isFinite(job.started_at) && job.started_at >= job.created_at && job.started_at <= job.completed_at) {
        onTiming?.('signServerQueue', (job.started_at - job.created_at) * 1000)
        onTiming?.('signServerRun', (job.completed_at - job.started_at) * 1000)
      }
    }
    return { text: job.text.trim(), source: 'Sign-Speak translation' }
  } catch (error) {
    if (signal.aborted && !clientSignal.aborted) throw new AppError(504, 'Sign-Speak took too long to respond.')
    throw error
  } finally {
    if (pending && jobUrl) {
      await fetcher(jobUrl + '/cancel', {
        headers, method: 'POST', signal: AbortSignal.timeout(3000), redirect: 'error',
      }).catch(() => {})
    }
  }
}
