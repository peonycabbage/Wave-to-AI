// Isolated content-script world. Never inspect chat history.
const sites = {
  'muse.ai': ['Muse', 'textarea[placeholder="Message" i], [contenteditable="true"]:has(> p[data-placeholder="Message" i]), [contenteditable="true"]:is([data-placeholder="Message" i],[aria-label="Message" i],[aria-placeholder="Message" i]), main [contenteditable="true"][role="textbox"]', 'button[aria-label="Send" i],button[aria-label="Send message" i],button[data-testid="send-button"]'],
  'chatgpt.com': ['ChatGPT', '#prompt-textarea', 'button[data-testid="send-button"],button[aria-label="Send prompt"]'],
  'gemini.google.com': ['Gemini', 'rich-textarea .ql-editor[contenteditable="true"],.ql-editor[aria-label*="prompt" i]', 'button.send-button,button[aria-label="Send message" i]'],
  'claude.ai': ['Claude', '[data-testid="chat-input"][contenteditable="true"],div.ProseMirror[contenteditable="true"]', 'button[aria-label="Send message" i],button[data-testid="send-message-button"]']
}
const site = sites[location.hostname]
function unique(selector) {
  const matches = [...document.querySelectorAll(selector)].filter(el => el.checkVisibility() &&
    el.getClientRects().length && !el.disabled && !el.readOnly && el.getAttribute('aria-disabled') !== 'true')
  return matches.length === 1 ? matches[0] : null
}
const editor = () => site && unique(site[1])
const read = el => (el.value ?? el.innerText).trim()
const handled = new Set()
async function insert({id, text, auto, session: expected}) {
  if (!id || handled.has(id)) return 'Already handled.'
  handled.add(id)
  const el = editor()
  if (!el) return 'Open a chat first. Your translation is below.'
  if (read(el)) return 'Draft preserved. Finish it first, then insert below.'
  el.focus()
  if (el instanceof HTMLTextAreaElement) {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, text)
    el.dispatchEvent(new InputEvent('input',{bubbles:true,data:text,inputType:'insertText'}))
  } else if (el.isContentEditable) {
    const selection = getSelection()
    selection.selectAllChildren(el)
    document.execCommand('insertText', false, text)
  }
  if (read(el) !== text) return 'Check the chat field. Nothing was sent.'
  if (!auto) return 'Review and send in ' + site[0] + '.'
  await new Promise(resolve => setTimeout(resolve, 220))
  checkRoute()
  const send = unique(site[2])
  if (expected !== session || !send || editor() !== el || read(el) !== text || document.hidden)
    return 'Review your draft and send it manually.'
  send.click()
  return 'Send requested in ' + site[0] + '.'
}
