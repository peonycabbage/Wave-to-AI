export const MAX_CLIP_MS = 20000

export function recordClip(stream, { onClip, onError }) {
  if (!globalThis.MediaRecorder) throw new Error('This browser does not support video recording.')
  const mimeType = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4']
    .find(type => MediaRecorder.isTypeSupported(type))
  if (!mimeType) throw new Error('This browser cannot record WebM or MP4 video.')
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1000000 })
  const chunks = []
  let keep = false
  recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data) }
  recorder.onstop = () => {
    if (keep && chunks.length) {
      const actualType = chunks[0].type || recorder.mimeType || mimeType
      onClip(new Blob(chunks, { type: actualType.split(';')[0] }))
    }
    else if (keep) onError('No video was captured. Please try again.')
    chunks.length = 0
  }
  recorder.onerror = () => { keep = false; onError('Recording failed. Please try again.') }
  recorder.start()
  return submit => {
    keep = submit
    if (recorder.state !== 'inactive') recorder.stop()
    else if (submit) onError('Recording stopped before a clip could be captured.')
  }
}

// Rotate independent, decodable clips. WebM timeslices cannot safely be
// concatenated after discarding the chunk that contains the container header.
export function preRoll(stream) {
  const clips = []
  let timer
  function rotate() {
    if (clips.length === 2) clips.shift().stop(false)
    const clip = {started:performance.now()}
    clip.video = new Promise((resolve,reject)=>{
      clip.stop = recordClip(stream,{onClip:resolve,onError:message=>reject(Error(message))})
    })
    clip.video.catch(()=>{ clip.failed = true })
    clips.push(clip)
    timer = setTimeout(rotate,450)
  }
  rotate()
  return take => {
    clearTimeout(timer)
    const selected = take && clips.find(c=>!c.failed && performance.now()-c.started<1000)
    for (const clip of clips) if (clip !== selected) clip.stop?.(false)
    clips.length = 0
    return selected
  }
}
