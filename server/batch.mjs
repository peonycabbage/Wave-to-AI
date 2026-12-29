import {AppError} from './http.mjs'
import {normalizeVideo} from './normalize.mjs'
import {translateSignSpeak} from './translate.mjs'

export async function batch(req,key,signal) {
  const mimeType = req.headers['content-type']?.split(';')[0]
  if (!['video/webm','video/mp4'].includes(mimeType)) throw new AppError(415,'Expected WebM or MP4 video.')
  const size = Number(req.headers['content-length'])
  if (!Number.isSafeInteger(size) || size <= 0 || size > 5*1024*1024)
    throw new AppError(413,'Batch needs a non-empty clip under 5 MiB.')
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const bytes = await normalizeVideo(Buffer.concat(chunks),mimeType,signal)
  signal.throwIfAborted()
  const {text} = await translateSignSpeak({bytes,mimeType:'video/mp4',key,fetcher:fetch,clientSignal:signal})
  return {text}
}
