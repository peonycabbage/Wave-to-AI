import {broker} from './broker.js'
import {preRoll,MAX_CLIP_MS} from './recorder.js'

export function connectBatch({stream,onStatus}) {
  const controller = new AbortController()
  const {signal} = controller
  let buffer, recording, timer, failures = 0
  async function request(path,body) {
    const response = await broker('/batch'+path,{
      method:'POST',body,redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(path?8000:75000)])
    }).catch(()=>{throw Error('Cannot reach the Batch broker.')})
    if (response.status === 204 && path) return
    const result = await response.json().catch(()=>null)
    if (!response.ok || typeof result?.text !== 'string') {
      throw Object.assign(Error(result?.error || 'Invalid Batch response.'),{status:response.status})
    }
    return {text:result.text.trim(),received:performance.now()}
  }
  function close() {
    clearTimeout(timer)
    controller.abort()
    buffer?.(false)
    recording?.stop(false)
  }
  function fail(error) {
    if (signal.aborted) return
    close()
    onStatus('error',error.message)
  }
  request('/health').then(()=>{
    if (signal.aborted) return
    if (!globalThis.MediaRecorder) throw Error('Batch requires browser video recording.')
    buffer = preRoll(stream)
    onStatus('ready')
  }).catch(fail)
  return {close,start(_interim,complete) {
    recording = buffer(true)
    buffer = null
    if (!recording) {
      fail(Error('Camera recording unavailable. Check camera permissions.'))
      return null
    }
    timer = setTimeout(complete,MAX_CLIP_MS)
    let submitted
    async function finish() {
      clearTimeout(timer)
      const stopped = performance.now()
      const clip = recording
      recording = null
      try {
        clip.stop(true)
        const video = await clip.video
        signal.throwIfAborted()
        const result = await request('',video)
        failures = 0
        return {...result,stopped}
      } catch (error) {
        if (signal.aborted) throw error
        if ([401,403,429].includes(error.status) ||
            ((!error.status || error.status >= 500) && ++failures >= 3)) {
          fail(error)
          throw error
        }
        // Never retry a clip. Only a new signing event may upload again.
        return {text:'',stopped,received:performance.now()}
      } finally {
        if (!signal.aborted) buffer = preRoll(stream)
      }
    }
    return {finish:()=>submitted ??= finish()}
  }}
}
