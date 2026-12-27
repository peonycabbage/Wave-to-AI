import { AppError, fetchResponse, providerError } from './http.mjs'

export async function mintRealtimeSession({ key, fetcher, clientSignal }) {
  const signal = AbortSignal.any([clientSignal, AbortSignal.timeout(10000)])
  const response = await fetchResponse(fetcher, 'https://api.sign-speak.com/v1/realtime/client_secrets', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session: { modalities: ['slr'], slr: { model: 'iris.5.glance', fps: 15, interim: { rate_hz: 2 } } },
    }),
    signal,
  }, 'Sign-Speak')
  const data = await response.json().catch(() => null)
  signal.throwIfAborted()
  if (!response.ok) {
    if (data?.error?.code === 'realtime_disabled') throw new AppError(503, 'Sign-Speak real-time access is disabled for this key.')
    throw providerError(response, 'Sign-Speak', data)
  }
  const secret = data?.client_secret?.value
  if (typeof secret !== 'string' || !secret.startsWith('s8k_cs_') || secret === key ||
      !Array.isArray(data?.ice_servers)) {
    throw new AppError(502, 'Sign-Speak did not issue a real-time client credential.')
  }
  return {
    secret,
    iceServers: data.ice_servers.map(({ urls, username, credential }) => ({ urls, username, credential })),
  }
}
