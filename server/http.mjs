export class AppError extends Error {
  constructor(status, message, options) { super(message, options); this.status = status }
}

export async function fetchResponse(fetcher, url, options, provider) {
  let response
  try {
    response = await fetcher(url, { ...options, redirect: 'error' })
  } catch (error) {
    if (options.signal?.aborted) throw options.signal.reason
    if (error.name === 'TimeoutError') throw error
    throw new AppError(502, provider + ' could not be reached.', { cause: error })
  }
  return response
}

export function providerError(response, provider, data) {
  if (response.status === 401 || response.status === 403) return new AppError(503, provider + ' rejected its credentials. Check the backend configuration.')
  if (response.status === 402 || data?.error?.code === 'quota_exceeded') return new AppError(429, provider + ' has no available credits or quota.')
  if (response.status === 429) return new AppError(429, provider + ' rate limit reached. Try again later.')
  if (response.status === 422) return new AppError(422, provider + ' could not read the recorded video.')
  return new AppError(502, provider + ' could not complete the request.')
}
