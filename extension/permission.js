const retry = document.getElementById('retry')
const info = document.getElementById('info')
async function requestCamera() {
  retry.hidden = true
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:true,audio:false})
    stream.getTracks().forEach(track=>track.stop())
  } catch (error) {
    info.textContent = error.name === 'NotAllowedError'
      ? 'Camera blocked. In Chrome’s site controls beside the address bar, allow Camera for Wave, then try again. Also check Windows Settings → Privacy & security → Camera.'
      : 'Check that your webcam is connected and not in use by another app.'
    retry.hidden = false
    return
  }
  info.textContent = 'Camera allowed. Return to your chat and reopen Wave if needed.'
  const granted = await chrome.runtime.sendMessage({type:'camera-granted'}).catch(()=>false)
  if (granted) window.close()
}
retry.onclick = requestCamera
requestCamera()
