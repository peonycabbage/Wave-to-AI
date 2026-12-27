import { connectRealtime } from './live.js'
import { createSignDetector } from './detect.js'
import { FilesetResolver, HandLandmarker } from './vision/vision_bundle.mjs'

const $ = id => document.getElementById(id)
const tab = Number(new URLSearchParams(location.search).get('tab'))
const message = data => chrome.tabs.sendMessage(tab,data,{frameId:0})
let target, current, busy = false, demoTurn = 0
function state(name, detail) {
  $('status').textContent = name
  $('status').dataset.state = name
  if (detail) $('info').textContent = detail
}
function buttons() {
  $('start').hidden = !!current
  $('end').hidden = !current
  $('start').disabled = $('demo').disabled = !target?.ready || !!current
  $('insert').disabled = busy || !target?.ready || !$('draft').value.trim()
}
async function probe() {
  const found = await message({type:'probe'}).catch(()=>null)
  if (target && found?.session !== target.session) {
    stop()
    $('auto').checked = false
    $('draft').value = ''
  }
  target = found
  $('site').textContent = found?.site || 'Wave to AI'
  if (!found?.ready) {
    if (current) stop()
    state('Unavailable',found ? 'Open a conversation with an editable message field.' : 'Open Muse, ChatGPT, Gemini or Claude and click Wave there.')
  } else if ($('status').textContent === 'Unavailable' || !current && $('status').textContent === 'Connecting') {
    state('Standby','Review and edit each translation in your chat before sending.')
  }
  buttons()
}
function stop(error) {
  const call = current
  current = null
  $('auto').disabled = false
  if (call) {
    clearTimeout(call.timer)
    call.live?.close()
    call.stream?.getTracks().forEach(track=>track.stop())
    call.tracker?.close()
  }
  $('video').srcObject = null
  $('guide').hidden = false
  $('auto').checked = false
  buttons()
  state(error ? 'Error':'Standby',error || 'Call ended. Camera off.')
}
async function deliver(text, automatic) {
  if (busy || !text || !target?.ready) return
  busy = true
  buttons()
  try {
    const result = await message({type:'insert',session:target.session,id:crypto.randomUUID(),text,auto:automatic})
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
      await deliver(result.text, !call.demo && $('auto').checked)
    }
    if (current === call) state('Ready',discard ? 'Short movement ignored. Sign again.' : null)
  } catch { if (current === call) stop('Translation interrupted. Please reconnect.') }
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
  if (current || !target?.ready) return
  const call = current = {demo}
  $('auto').disabled = demo
  if (demo) $('auto').checked = false
  $('guide').hidden = true
  document.querySelector('details').open = false
  buttons()
  state('Connecting','Allow camera access, then keep both hands in frame.')
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:600},frameRate:{ideal:15}},audio:false})
    if (current !== call) return stream.getTracks().forEach(t=>t.stop())
    call.stream = stream
    const track = stream.getVideoTracks()[0]
    track.onended = () => { if (current === call) stop('Camera disconnected.') }
    $('video').srcObject = stream
    await $('video').play()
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
        else stop(reason || 'Live unavailable. Check the local broker and free allowance.')
      }})
    }
  } catch (e) {
    if (current === call) stop(e.name === 'NotAllowedError' ? 'Camera blocked. Allow camera access for Wave and retry.' : 'Cannot start camera or tracking: '+e.message)
  }
}
$('start').onclick = () => start(false)
$('demo').onclick = () => start(true)
$('end').onclick = () => stop()
$('draft').oninput = buttons
$('insert').onclick = () => deliver($('draft').value.trim(),false)
window.addEventListener('pagehide',()=>stop())
chrome.tabs.onRemoved.addListener(id=>{ if (id === tab) window.close() })
probe()
setInterval(probe,1500)
