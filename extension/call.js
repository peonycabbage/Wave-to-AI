import { connectRealtime } from './live.js'
import { createSignDetector } from './detect.js'
const supported = new Map(chrome.runtime.getManifest().content_scripts[0].matches.map(pattern => {
  const url = new URL(pattern)
  return [url.origin, url.hostname]
}))

const $ = id => document.getElementById(id)
let permissionTab, resumeTab, blocked = false
let tab, opening = true, supportedSite, generation = 0
const message = data => chrome.tabs.sendMessage(tab,data,{frameId:0})
let target, current, busy = false, demoTurn = 0
function state(name, detail) {
  $('status').textContent = name
  $('status').dataset.state = name
  if (detail) $('info').textContent = detail
}
function buttons() {
  $('start').textContent = blocked ? 'Allow camera in Chrome' : 'Restart camera'
  $('start').hidden = !!current
  $('end').hidden = !current
  $('start').disabled = !supportedSite || !!current
  $('demo').disabled = !target?.ready || (!!current && !current.preview)
}
async function probe() {
  const request = ++generation
  const [active] = await chrome.tabs.query({active:true,currentWindow:true})
  if (request !== generation) return
  let site = active?.url && supported.get(new URL(active.url).origin)
  // Chrome can withhold tab URLs even when the approved content script is active.
  if (!site && active && !active.url) {
    const linked = await chrome.tabs.sendMessage(active.id,{type:'probe'},{frameId:0}).catch(()=>null)
    if (request !== generation) return
    site = linked?.site
  }
  if (tab !== undefined && tab !== active?.id) {
    stop()
    opening = false
    target = null
    $('draft').value = ''
  }
  tab = active?.id
  supportedSite = site
  if (tab === permissionTab && permissionTab !== undefined) {
    state('Permission','Allow camera in the Wave setup tab. Your call stays here.')
    buttons()
    return
  }
  if (!site) {
    if (current) stop()
    $('draft').value = ''
    target = null
    $('site').textContent = 'Wave to AI'
    state('Unavailable','Open Muse, ChatGPT, Gemini or Claude and click Wave there.')
    buttons()
    return
  }
  $('site').textContent = target?.site || site
  // Request the camera first. A loading editor or stale content script must not block preview.
  if ((opening || resumeTab === tab) && !document.hidden) {
    resumeTab = undefined
    opening = false
    start(false)
  }
  const found = await message({type:'probe'}).catch(()=>null)
  if (request !== generation) return
  if (target && found && found.session !== target.session) {
    stop()
    $('draft').value = ''
  }
  target = found
  if (found) $('site').textContent = found.site
  if (current?.waiting && found?.ready) current.waiting()
  else if (current?.waiting) state('Camera on', found ?
    'Waiting for the chat textbox. Open your conversation.' :
    'Refresh the chat tab to reconnect Wave. The camera preview is local.')
  else if (!current && $('status').textContent === 'Unavailable') state('Standby','Click Restart camera to sign.')
  buttons()
}
function stop(error) {
  const call = current
  current = null
  if (call) {
    call.waiting?.()
    clearTimeout(call.timer)
    call.live?.close()
    call.stream?.getTracks().forEach(track=>track.stop())
    call.tracker?.close()
  }
  $('video').srcObject = null
  $('guide').hidden = false
  buttons()
  state(error ? 'Error':'Standby',error || 'Call ended. Camera off.')
}
async function deliver(text) {
  if (busy || !text || !target?.ready) return
  busy = true
  buttons()
  try {
    const result = await message({type:'insert',session:target.session,id:crypto.randomUUID(),text})
    $('info').textContent = result || 'Chat changed. Please check the draft.'
  } catch { $('info').textContent = 'Could not reach the chat. Copy your translation manually.' }
  finally { busy = false; buttons() }
}
async function finish(call, discard) {
  const turn = call.turn
  call.turn = null
  call.pending = true
  state('Translating')
  try {
    const result = await turn.finish()
    if (current !== call) return
    if (discard) $('draft').value = ''
    if (!discard) {
      $('draft').value = result.text
      await deliver(result.text)
    }
    if (current === call) state('Ready',discard ? 'Short movement ignored. Sign again.' : null)
  } catch { if (current === call && !call.preview) stop('Translation interrupted. Please reconnect.') }
  finally { call.pending = false }
}
function watch(call) {
  let detector = createSignDetector()
  const video = $('video')
  function frame() {
    if (current !== call) return
    try {
      if (!call.pending && !busy && video.readyState >= 2 && video.currentTime !== call.last) {
        call.last = video.currentTime
        const now = performance.now()
        const event = detector.update(call.tracker.detectForVideo(video,now).landmarks,now)
        if (event === 'start' && !call.turn) {
          call.turn = call.live.start(text => { if (current === call) $('draft').value = text })
          if (call.turn) {
            call.since = now
            state('Signing','Pause briefly when you finish.')
          }
        }
        if (call.turn && (event === 'end' || event === 'discard' || now-call.since > 20000)) {
          detector = createSignDetector()
          finish(call,event === 'discard')
        }
      }
      call.timer = setTimeout(frame,75)
    } catch { stop('Local tracking stopped. Check your camera and retry.') }
  }
  frame()
}
async function start(demo) {
  if (current || !supportedSite) return
  const call = current = {demo}
  $('guide').hidden = true
  document.querySelector('details').open = false
  buttons()
  state('Connecting','Allow camera access, then keep both hands in frame.')
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:600},frameRate:{ideal:15}},audio:false})
    if (current !== call) return stream.getTracks().forEach(t=>t.stop())
    blocked = false
    call.stream = stream
    const track = stream.getVideoTracks()[0]
    track.onended = () => { if (current === call) stop('Camera disconnected.') }
    $('video').srcObject = stream
    await $('video').play()
    if (current !== call) return
    if (!target?.ready) {
      state('Camera on','Waiting for the chat textbox. Refresh your chat tab if needed.')
      await new Promise(resolve => { call.waiting = resolve })
      call.waiting = null
      if (current !== call) return
    }
    const { FilesetResolver, HandLandmarker } = await import('./vision/vision_bundle.mjs')
    const vision = await FilesetResolver.forVisionTasks(chrome.runtime.getURL('vision'))
    const tracker = await HandLandmarker.createFromOptions(vision,{
      baseOptions:{modelAssetPath:chrome.runtime.getURL('vision/hand_landmarker.task'),delegate:'CPU'},
      runningMode:'VIDEO',numHands:2
    })
    if (current !== call) return tracker.close()
    call.tracker = tracker
    function ready() {
      state('Ready',demo ? 'Offline demo · Move your hands, then pause for an example.' : 'Sign naturally, then pause for a translation.')
      watch(call)
    }
    if (demo) {
      call.live = {close(){},start:()=>({finish:async()=>({text:['Help me plan my afternoon.','Can you make that a checklist?'][demoTurn++ % 2]})})}
      ready()
    } else {
      call.live = connectRealtime({track,onStatus(status,reason) {
        if (current !== call) return
        if (status === 'ready') ready()
        else {
          call.preview = true
          clearTimeout(call.timer)
          state('Preview only', !reason || /fetch/i.test(reason) ?
            'Camera on. Live needs the local Wave server and confirmed free Sign-Speak access. No translation is running.' : reason)
          buttons()
        }
      }})
    }
  } catch (e) {
    if (current !== call) return
    blocked = e.name === 'NotAllowedError'
    stop(blocked ? 'Camera blocked. Select Allow camera in Chrome to give Wave permission.' :
      e.name === 'NotReadableError' ? 'Camera busy. Close other camera apps and try again.' :
      e.name === 'NotFoundError' ? 'No camera detected. Connect a webcam and retry.' :
      'Cannot start camera or tracking: '+e.message)
  }
}
$('start').onclick = async () => {
  if (!blocked) return start(false)
  const source = tab
  const page = await chrome.tabs.create({url:chrome.runtime.getURL('permission.html'),openerTabId:source})
  permissionTab = page.id
  probe()
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if (msg.type !== 'camera-granted' || sender.tab?.id !== permissionTab ||
      sender.url !== chrome.runtime.getURL('permission.html')) return
  blocked = false
  resumeTab = sender.tab.openerTabId
  reply(true)
})
chrome.tabs.onRemoved.addListener(id=>{
  if (id === permissionTab) { permissionTab = undefined; probe() }
})
$('demo').onclick = () => { if (current?.preview) stop(); start(true) }
$('end').onclick = () => stop()
window.addEventListener('pagehide',()=>stop())
chrome.tabs.onActivated.addListener(({tabId}) => {
  if (tabId !== tab) probe()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
  else probe()
})
probe()
setInterval(probe,1500)
