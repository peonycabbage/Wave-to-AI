import {connectBatch} from './batch.js'
import { connectRealtime } from './live.js'
import { createSignDetector } from './detect.js'
const supported = new Map(chrome.runtime.getManifest().content_scripts[0].matches.map(pattern => {
  const url = new URL(pattern)
  return [url.origin, url.hostname]
}))

const $ = id => document.getElementById(id)
const mode = $('mode')
// Only enable pipelines supported by this broker. Never substitute another mode.
const providers = {
  live: {name:'Live', connect:connectRealtime},
  batch: {name:'Batch', connect:connectBatch}
}
mode.value = 'live'
$('shortcuts').append(document.querySelector('#welcome .platforms').cloneNode(true))
mode.onchange = () => {
  current?.reconnect?.()
}
$('review').checked = localStorage.getItem('review') === 'true'
$('review').onchange = () => localStorage.setItem('review',String($('review').checked))
let permissionTab, resumeTab, blocked = false
let repaired, tab, interrupted = false, supportedSite, generation = 0
const message = data => chrome.tabs.sendMessage(tab,data,{frameId:0})
let target, current, busy = false
function state(name, detail) {
  $('activeMode').textContent = current?.admitted ? ' / '+current.pipeline : ''
  $('status').textContent = name === 'Ready' ? 'Ready to sign' : name
  $('status').dataset.state = name
  if (detail != null) $('info').textContent = detail
}
const demo = $('demo'), playback = $('playback'), clip = $('clip')
const feedback = demo.querySelector('[role=status]')
function clearDemo() {
  if (playback.hasAttribute('src')) {
    URL.revokeObjectURL(playback.src)
    playback.removeAttribute('src')
    playback.load()
  }
  playback.parentElement.hidden = true
  clip.value = ''
  feedback.textContent = ''
}
clip.onchange = () => {
  const file = clip.files[0]
  clearDemo()
  if (!file || current) return
  if (!['video/mp4','video/webm'].includes(file.type)) {
    feedback.textContent = 'Choose an MP4 or WebM video.'
    return
  }
  playback.parentElement.hidden = false
  playback.src = URL.createObjectURL(file)
}
playback.onerror = () => {
  clearDemo()
  feedback.textContent = 'Chrome could not play this clip. Try another MP4 or WebM.'
}
demo.ontoggle = () => { if (!demo.open) clearDemo() }
$('themes').addEventListener('close',clearDemo)
window.addEventListener('pagehide',clearDemo)

function buttons() {
  demo.hidden = !!current
  if (current && playback.hasAttribute('src')) clearDemo()
  $('welcome').hidden = !!current
  $('shortcuts').hidden = !current
  mode.disabled = !!(busy || current?.turn || current?.pending)
  $('start').textContent = blocked ? 'Allow camera in Chrome' : interrupted ? 'Restart camera' : 'Start camera'
  if (current?.preview) $('start').textContent = 'Reconnect '+current.pipeline
  $('start').hidden = !!current && !current.preview
  $('end').hidden = !current
  $('start').disabled = !supportedSite || (!!current && !current.preview)
}
async function probe() {
  const request = ++generation
  const [active] = await chrome.tabs.query({active:true,currentWindow:true})
  if (request !== generation) return
  const url = active?.pendingUrl || active?.url
  let site = url && supported.get(new URL(url).origin)
  // Chrome can withhold tab URLs even when the approved content script is active.
  if (!site && active && !url) {
    const linked = await chrome.tabs.sendMessage(active.id,{type:'probe'},{frameId:0}).catch(()=>null)
    if (request !== generation) return
    site = linked?.site
  }
  if (tab !== undefined && tab !== active?.id) {
    // Keep capture and the provider, never the previous chat destination.
    if (current) {
      current.destination = null
      current.switching = true
    }
    target = null
    $('subtitle').textContent = ''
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
    $('subtitle').textContent = ''
    target = null
    $('site').textContent = 'Wave at AI'
    state('Unavailable','Open Muse, ChatGPT, Gemini or Claude and click Wave there.')
    buttons()
    return
  }
  $('site').textContent = target?.site || site
  // Only resume a permission request initiated by Start camera.
  if (resumeTab !== undefined && resumeTab === tab && !document.hidden) {
    resumeTab = undefined
    start()
  }
  let found = await message({type:'probe'}).catch(()=>null)
  if (request !== generation) return
  if (!found && active.url && active.status === 'complete' && repaired !== tab) {
    repaired = tab
    try {
      await chrome.scripting.executeScript({target:{tabId:tab},files:['adapters.js','button.js']})
      if (request !== generation) return
      found = await message({type:'probe'})
    } catch { /* Site access may be withheld. Never retry in a loop. */ }
  }
  if (request !== generation) return
  if (target && found && found.session !== target.session) {
    // A first send may change the URL from a new chat to its thread.

    $('subtitle').textContent = ''
  }
  target = found
  if (found) { repaired = undefined; $('site').textContent = found.site }
  // A tab can bind before admission or while the previous turn finishes.
  // Never overwrite that operation's status or consume the switch prematurely.
  if (current?.switching && current.admitted && !current.turn && !current.pending && !busy) {
    if (!found?.ready) state('Camera on','Waiting for the new chat textbox.')
    else {
      current.switching = false
      state('Ready','Sign naturally, then pause for a translation.')
    }
  }
  if (current?.waiting && found?.ready) current.waiting()
  else if (current?.waiting) state('Camera on', found ?
    'Waiting for the chat textbox. Open your conversation.' :
    'Chat link missing. Allow Wave access to this site, then end and restart the call.')
  else if (!current && $('status').textContent === 'Unavailable') state('Standby','Click Start camera to sign.')
  buttons()
}
function stop(error, cameraFailure = false) {
  interrupted = cameraFailure
  const call = current
  current = null
  if (call) {
    call.waiting?.()
    clearTimeout(call.timer)
    call.translator?.close()
    call.stream?.getTracks().forEach(track=>track.stop())
    call.tracker?.close()
  }
  $('video').srcObject = null
  $('guide').hidden = false
  buttons()
  state(error ? 'Error':'Standby',error || 'Call ended. Camera off.')
}
async function deliver(call,text,received) {
  if (busy || !text || !target?.ready || target.session !== call.destination) {
    $('info').textContent = 'Chat changed or unavailable. Translation kept here.'
    return
  }
  const id = crypto.randomUUID(), session = target.session
  const auto = !$('review').checked
  const started = received ?? performance.now()
  if (auto) state('Sending','')
  busy = true
  buttons()
  try {
    const reply = await message({type:'insert',session,id,text,auto,timed:true})
    let result = reply?.result
    const inserted = reply?.inserted && Math.max(started,reply.inserted-performance.timeOrigin)
    if (inserted) performance.measure('Wave final to insertion',{start:started,end:inserted})
    if (current !== call || call.preview) return
    if (result === 'prepared') {
      result = !$('review').checked && target?.session === session && !document.hidden ?
        await message({type:'submit',session,id}) : 'Ready for review'
    }
    if (current !== call || call.preview) return
    if (inserted && result === 'sent') performance.measure('Wave insertion to send click',{start:inserted,end:performance.now()})
    if (result === 'Ready for review') return true
    $('info').textContent = result === 'sent' ? '' : result || 'Check the chat.'
  } catch { if (current === call) $('info').textContent = 'Check the chat before retrying. Translation kept here.' }
  finally { busy = false; buttons() }
}
async function finish(call,lastMovement) {
  const turn = call.turn
  call.turn = null
  call.pending = true
  const stopped = performance.now()
  state('Translating','')
  try {
    const result = await turn.finish()
    if (current !== call) return

    const boundary = result.stopped ?? result.received ?? stopped
    performance.measure('Wave movement to boundary',{start:lastMovement,end:boundary})
    if (result.stopped) performance.measure('Wave stop to final',{start:boundary,end:result.received})
    if (call.pipeline === 'Batch' && !result.text) {
      $('subtitle').textContent = ''
      state('Ready','No translation \u2014 ready to sign again')
      return
    }
    $('subtitle').textContent = result.text
    $('info').textContent = ''
    const review = result.text && await deliver(call,result.text,result.received)
    if (current === call && !call.preview) state(review ? 'Ready for review' : 'Ready',null)
  } catch { if (current === call && !call.preview) stop('Translation interrupted. Please reconnect.') }
  finally { call.pending = false; buttons() }
}
function watch(call) {
  const detector = createSignDetector()
  const video = $('video')
  function frame() {
    if (current !== call) return
    try {
      if (!call.pending && !busy && video.readyState >= 2 && video.currentTime !== call.last) {
        call.last = video.currentTime
        const now = performance.now()
        const event = detector.update(call.tracker.detectForVideo(video,now).landmarks,now,call.interim && now-call.interim >= 350)
        if (event === 'start' && !call.turn && target?.ready && !call.switching) {
          call.interim = 0
          call.turn = call.translator.start(text => {
            if (current !== call) return
            call.interim = text ? performance.now() : 0
            $('subtitle').textContent = text
          }, () => {
            if (current !== call || !call.turn) return
            detector.end()
            finish(call,detector.lastMovementTime())
          })
          if (call.turn) {
            buttons()
            call.destination = target?.session
            state('Signing','Pause briefly when you finish.')
          }
        }
        if (call.turn && event === 'end') {
          finish(call,detector.lastMovementTime())
        }
      }
      call.timer = setTimeout(frame,50)
    } catch { stop('Local tracking stopped. Check your camera and retry.') }
  }
  frame()
}
async function start() {
  if (current || !supportedSite) return
  repaired = undefined
  const call = current = {}
  $('guide').hidden = true
  $('subtitle').textContent = ''
  buttons()
  state('Connecting','Allow camera access, then keep both hands in frame.')
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:600},frameRate:{ideal:15}},audio:false})
    if (current !== call) return stream.getTracks().forEach(t=>t.stop())
    interrupted = blocked = false
    call.stream = stream
    const track = stream.getVideoTracks()[0]
    track.onended = () => { if (current === call) stop('Camera disconnected.', true) }
    $('video').srcObject = stream
    await $('video').play()
    if (current !== call) return
    if (!target?.ready) {
      state('Camera on','Waiting for a connected chat textbox.')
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
      call.admitted = true
      call.switching = !target?.ready
      if (call.switching) state('Camera on','Waiting for the new chat textbox.')
      else state('Ready','Sign naturally, then pause for a translation.')
      watch(call)
    }
    function connect() {
      clearTimeout(call.timer)
      const attempt = call.attempt = Symbol()
      call.translator?.close()
      const provider = providers[mode.value]
      if (!provider) return stop('Choose a supported translation mode.')
      call.pipeline = provider.name
      call.preview = call.admitted = false
      call.interim = 0
      buttons()
      state('Connecting','Connecting to Sign-Speak '+call.pipeline+'...')
      function onStatus(status,reason) {
        if (current !== call || call.attempt !== attempt) return
        if (status === 'connecting') state('Connecting',reason)
        else if (status === 'ready') ready()
        else {
          call.admitted = false
          call.preview = true
          call.turn = null
          clearTimeout(call.timer)
          state('Preview only',reason || 'Translation disconnected.')
          buttons()
        }
      }
      call.translator = provider.connect({stream,track,onStatus})
    }
    call.reconnect = connect
    connect()
  } catch (e) {
    if (current !== call) return
    blocked = !call.stream && e.name === 'NotAllowedError'
    stop(blocked ? 'Camera blocked. Select Allow camera in Chrome to give Wave permission.' :
      e.name === 'NotReadableError' ? 'Camera busy. Close other camera apps and try again.' :
      e.name === 'NotFoundError' ? 'No camera detected. Connect a webcam and retry.' :
      'Cannot start camera or tracking: '+e.message, !blocked && !call.stream)
  }
}
$('start').onclick = async () => {
  if (current?.preview) return current.reconnect()
  if (!blocked) return start()
  const source = tab
  const page = await chrome.tabs.create({url:chrome.runtime.getURL('permission.html'),openerTabId:source})
  permissionTab = page.id
  probe()
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if (msg.type === 'adapter-loaded' && sender.tab?.id === tab && sender.frameId === 0) {
    probe()
    return
  }
  if (msg.type !== 'camera-granted' || sender.tab?.id !== permissionTab ||
      sender.url !== chrome.runtime.getURL('permission.html')) return
  blocked = false
  resumeTab = sender.tab.openerTabId
  reply(true)
})
chrome.tabs.onRemoved.addListener(id=>{
  if (id === permissionTab) { permissionTab = undefined; probe() }
})
$('end').onclick = () => {
  stop()
  mode.value = 'live'
}
window.addEventListener('pagehide',()=>stop())
chrome.tabs.onActivated.addListener(({tabId}) => {
  if (tabId !== tab) {
    target = null
    if (current) current.destination = null
    probe()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
  else probe()
})
probe()
setInterval(probe,1500)
