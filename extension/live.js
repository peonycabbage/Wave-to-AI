import {broker,remote} from './broker.js'
async function credentials(signal) {
  let response
  try {
    response = await broker('/session',{method:'POST',signal,redirect:'error'})
  } catch {
    throw Error(remote?'Cannot reach Wave. Check your connection and reconnect.':'Cannot reach 127.0.0.1:8791. Check the broker and Chrome local network access, then reconnect.')
  }
  const result = await response.json().catch(()=>{throw Error(remote?'Unexpected Wave response.':'Unexpected response on port 8791. Check which server is running.')})
  if (!response.ok) throw Error(result.error)
  return result
}

const endpoint = 'https://api.sign-speak.com/v1/realtime/calls'

function gatherIce(peer, signal) {
  if (peer.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise((resolve, reject) => {
    // One SDP POST, no trickle endpoint. Keep provider STUN/TURN candidates,
    // but don't wait for an unresponsive interface after candidates exist.
    const deadline = setTimeout(() => {
      if (/^a=candidate:/m.test(peer.localDescription?.sdp || '')) finish()
      else finish(Error('ICE found no network candidates. Check WebRTC permissions or network access.'))
    }, 7000)
    // Once a relay and a public route are available, don't wait for slower interfaces.
    function candidates() {
      const offer = peer.localDescription?.sdp || ''
      if (/ typ relay\b/.test(offer) && / typ srflx\b/.test(offer)) finish()
    }
    peer.addEventListener('icecandidate', candidates)
    function finish(error) {
      peer.removeEventListener('icecandidate', candidates)
      clearTimeout(deadline)
      peer.removeEventListener('icegatheringstatechange', changed)
      signal.removeEventListener('abort', aborted)
      if (error) reject(error)
      else resolve()
    }
    function changed() {
      if (peer.iceGatheringState === 'complete') finish()
    }
    function aborted() { finish(signal.reason) }
    peer.addEventListener('icegatheringstatechange', changed)
    signal.addEventListener('abort', aborted, { once: true })
    if (signal.aborted) aborted()
    else { changed(); candidates() }
  })
}

export function connectRealtime({ track, onStatus }) {
  const controller = new AbortController()
  const { signal } = controller
  const started = performance.now()
  const seen = new Set()
  let peer, channel, sender, turn, setupMs
  let stage = 'Broker connection'
  const setupTimeout = setTimeout(() => fail(Error(stage + ' timed out. Reconnect Live.')), 25000)

  function close() {
    if (signal.aborted) return
    clearTimeout(setupTimeout)
    track.removeEventListener('ended', fail)
    controller.abort()
    if (turn) {
      clearTimeout(turn.timeout)
      turn.reject(new Error('Live translation ended.'))
      turn = null
    }
    channel?.close()
    peer?.close()
  }

  function fail(error) {
    if (signal.aborted) return
    close()
    onStatus('error', error instanceof Error && error.name === 'Error' ? error.message : stage + ' failed. Reconnect Live.')
  }

  function send(type, event_id) {
    signal.throwIfAborted()
    channel.send(JSON.stringify({ type, event_id }))
  }

  function receive({ data }) {
    if (signal.aborted) return
    let event
    try { event = JSON.parse(data) } catch { return }
    if (!event || typeof event !== 'object') return
    if (event.type === 'session.admitted' && setupMs === undefined) {
      setupMs = performance.now() - started
      performance.measure('Wave Live setup',{start:started,end:performance.now()})
      clearTimeout(setupTimeout)
      stage = 'Sign-Speak data channel'
      onStatus('ready')
      return
    }
    if (event.type === 'session.ended' || (event.type === 'error' &&
      (event.fatal || event.client_event_id === turn?.startId || event.client_event_id === turn?.stopId))) {
      fail(Error(event.type === 'session.ended' ? 'Sign-Speak ended the session. Reconnect Live.' : 'Sign-Speak rejected a Live event. Reconnect Live.'))
      return
    }
    if (!turn) return
    if (event.type === 'slr.started' && event.client_event_id === turn.startId) turn.acknowledged = true
    if (!turn.acknowledged ||
      !['slr.transcript.delta', 'slr.transcript.done'].includes(event.type) ||
      typeof event.item_id !== 'string' || seen.has(event.item_id) ||
      (turn.itemId && turn.itemId !== event.item_id)) return

    const text = typeof event.text === 'string' ? event.text.trim() : ''
    if (event.type === 'slr.transcript.delta') {
      turn.itemId = event.item_id
      turn.onInterim(text)
    } else {
      seen.add(event.item_id)
      const completed = turn
      turn = null
      clearTimeout(completed.timeout)
      // A provider final can arrive before the local silence boundary.
      if (!completed.stopId) {
        sender.replaceTrack(null).catch(fail)
        completed.onFinal?.()
      }
      completed.resolve({ text, stopped:completed.stopped, source: 'Sign-Speak live translation', received: performance.now() })
    }
  }

  async function open() {
    const { secret, iceServers } = await credentials(signal)
    signal.throwIfAborted()
    stage = 'WebRTC network setup'
    onStatus('connecting','Connecting to Sign-Speak...')
    peer = new RTCPeerConnection({ iceServers })
    peer.addEventListener('connectionstatechange', () => {
      if (peer.connectionState === 'failed') fail(Error('WebRTC network connection failed. Check your network and reconnect.'))
    })
    channel = peer.createDataChannel('sign-speak-events')
    channel.addEventListener('message', receive)
    channel.addEventListener('close', fail)
    channel.addEventListener('error', fail)
    // The provider requires audio before video in SDP. No microphone is opened.
    peer.addTransceiver('audio', { direction: 'inactive' })
    sender = peer.addTransceiver('video', { direction: 'sendonly' }).sender
    stage = 'SDP offer creation'
    const offer = await peer.createOffer()
    signal.throwIfAborted()
    stage = 'Local SDP setup'
    await peer.setLocalDescription(offer)
    stage = 'ICE candidate gathering'
    onStatus('connecting','Finding a connection...')
    await gatherIce(peer, signal)
    signal.throwIfAborted()
    stage = 'Sign-Speak WebRTC exchange'
    onStatus('connecting','Connecting to Sign-Speak...')
    const response = await fetch(endpoint, {
      method: 'POST', signal, redirect: 'error',
      headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/sdp' },
      body: peer.localDescription.sdp,
    }).catch(()=>{throw Error('Cannot reach the Sign-Speak WebRTC endpoint. Check network and site access.')})
    if (response.status !== 201) throw Error('Sign-Speak rejected WebRTC (HTTP ' + response.status + ').')
    stage = 'Remote SDP setup'
    await peer.setRemoteDescription({ type: 'answer', sdp: await response.text() })
    if (signal.aborted || setupMs !== undefined) return
    stage = 'ICE connectivity'
    onStatus('connecting','Securing your connection...')
    channel.addEventListener('open', () => {
      if (signal.aborted || setupMs !== undefined) return
      stage = 'Sign-Speak admission'
      onStatus('connecting','Starting Live translation...')
    }, {once:true})
  }

  function start(onInterim, onFinal) {
    if (signal.aborted || setupMs === undefined || channel?.readyState !== 'open' || turn) return null
    const utterance = { startId: crypto.randomUUID(), onInterim, onFinal }
    const result = new Promise((resolve, reject) => Object.assign(utterance, { resolve, reject }))
    // A disconnected call can reject before the recorder stops.
    result.catch(() => {})
    turn = utterance
    const sending = sender.replaceTrack(track).then(() => send('slr.start', utterance.startId))
    sending.catch(fail)
    return {
      setupMs,
      finish() {
        if (turn === utterance && !utterance.timeout) {
          utterance.timeout = setTimeout(()=>fail(Error('Sign-Speak did not finish this translation. Reconnect Live.')), 8000)
          sending.then(async () => {
            utterance.stopId = crypto.randomUUID()
            utterance.stopped = performance.now()
            send('slr.stop', utterance.stopId)
            await sender.replaceTrack(null)
          }).catch(fail)
        }
        return result
      },
    }
  }

  track.addEventListener('ended', fail, { once: true })
  open().catch(fail)
  return { start, close }
}
