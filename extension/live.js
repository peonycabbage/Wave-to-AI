async function credentials(signal) {
  const response = await fetch('http://127.0.0.1:8791/session',{method:'POST',signal,redirect:'error'})
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}

const endpoint = 'https://api.sign-speak.com/v1/realtime/calls'

function gatherIce(peer, signal) {
  if (peer.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise((resolve, reject) => {
    function finish(error) {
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
    else changed()
  })
}

export function connectRealtime({ track, onStatus }) {
  const controller = new AbortController()
  const { signal } = controller
  const started = performance.now()
  const seen = new Set()
  let peer, channel, sender, turn, setupMs
  const setupTimeout = setTimeout(fail, 18000)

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
    onStatus('error', error?.message)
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
      clearTimeout(setupTimeout)
      onStatus('ready')
      return
    }
    if (event.type === 'session.ended' || (event.type === 'error' &&
      (event.fatal || event.client_event_id === turn?.startId || event.client_event_id === turn?.stopId))) {
      fail()
      return
    }
    if (!turn) return
    if (event.type === 'slr.started' && event.client_event_id === turn.startId) turn.acknowledged = true
    if (!turn.acknowledged ||
      !['slr.transcript.delta', 'slr.transcript.done'].includes(event.type) ||
      typeof event.item_id !== 'string' || seen.has(event.item_id) ||
      (turn.itemId && turn.itemId !== event.item_id)) return

    const text = typeof event.text === 'string' ? event.text.trim().slice(0, 2000) : ''
    if (event.type === 'slr.transcript.delta') {
      turn.itemId = event.item_id
      turn.onInterim(text)
    } else if (turn.stopId) {
      if (!text) { fail(); return }
      seen.add(event.item_id)
      const completed = turn
      turn = null
      clearTimeout(completed.timeout)
      completed.resolve({ text, source: 'Sign-Speak live translation', received: performance.now() })
    }
  }

  async function open() {
    const { secret, iceServers } = await credentials(signal)
    signal.throwIfAborted()
    peer = new RTCPeerConnection({ iceServers })
    peer.addEventListener('connectionstatechange', () => {
      if (peer.connectionState === 'failed') fail()
    })
    channel = peer.createDataChannel('sign-speak-events')
    channel.addEventListener('message', receive)
    channel.addEventListener('close', fail)
    channel.addEventListener('error', fail)
    // The provider requires audio before video in SDP. No microphone is opened.
    peer.addTransceiver('audio', { direction: 'inactive' })
    sender = peer.addTransceiver('video', { direction: 'sendonly' }).sender
    await peer.setLocalDescription(await peer.createOffer())
    await gatherIce(peer, signal)
    const response = await fetch(endpoint, {
      method: 'POST', signal, redirect: 'error',
      headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/sdp' },
      body: peer.localDescription.sdp,
    })
    if (response.status !== 201) throw new Error('Sign-Speak did not accept the WebRTC offer.')
    await peer.setRemoteDescription({ type: 'answer', sdp: await response.text() })
  }

  function start(onInterim) {
    if (signal.aborted || setupMs === undefined || channel?.readyState !== 'open' || turn) return null
    const utterance = { startId: crypto.randomUUID(), onInterim }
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
          utterance.timeout = setTimeout(fail, 8000)
          sending.then(async () => {
            utterance.stopId = crypto.randomUUID()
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
