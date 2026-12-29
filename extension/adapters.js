// Isolated content-script world. Never inspect chat history.
const sites = {
  'muse.ai': ['Muse', 'textarea[placeholder="Message" i], [contenteditable="true"]:has(> p[data-placeholder="Message" i]), [contenteditable="true"]:is([data-placeholder="Message" i],[aria-label="Message" i],[aria-placeholder="Message" i]), main [contenteditable="true"][role="textbox"]'],
  'chatgpt.com': ['ChatGPT', [
    ':is(textarea,[contenteditable="true"],[contenteditable="plaintext-only"]):is(#prompt-textarea,#mobile-composer-prompt)',
    ':is(footer,[role="contentinfo"],form[data-type="unified-composer"]) textarea[name="prompt"]',
    'form[data-type="unified-composer"] .ProseMirror[contenteditable="true"]',
    // Signed-in home can expose only a labelled ProseMirror, without a prompt ID.
    ...['Ask ChatGPT','Ask anything'].map(label =>
      `div.ProseMirror:is([aria-label*="${label}" i],[placeholder*="${label}" i],[data-placeholder*="${label}" i])`)
  ].join(',')],
  'gemini.google.com': ['Gemini', 'rich-textarea .ql-editor[contenteditable="true"],.ql-editor[aria-label*="prompt" i]'],
  'claude.ai': ['Claude', '[data-testid="chat-input"][contenteditable="true"],div.ProseMirror[contenteditable="true"]']
}
const site = sites[location.hostname]
function unique(selector, accept = () => true) {
  const matches = [...document.querySelectorAll(selector)].filter(el => accept(el) && (el.checkVisibility?.() ?? true) &&
    el.getClientRects().length && !el.disabled && !el.readOnly && el.getAttribute('aria-disabled') !== 'true')
  return matches.length === 1 ? matches[0] : null
}
function editor() {
  if (!site) return null
  if (site[0] === 'ChatGPT') return unique(site[1], el =>
    !el.closest('[inert],[aria-hidden="true"]') && (el instanceof HTMLTextAreaElement || el.isContentEditable))
  const exact = unique(site[1])
  if (exact || site[0] !== 'Muse') return exact
  // Muse may render Message as a sibling overlay rather than a placeholder.
  return unique('input[placeholder="Message" i], textarea[aria-label="Message" i], [contenteditable="plaintext-only"][aria-label="Message" i], [contenteditable="true"].ProseMirror, [contenteditable="true"][data-lexical-editor="true"]')
}
const read = el => (el.value ?? el.innerText).trim()
const handled = new Set()
let pending
const sendSelectors = {
  'muse.ai':'button[aria-label="Send" i],button[aria-label="Send message" i],button[title="Send" i],button[title="Send message" i],button[data-testid="send-button"]',
  'chatgpt.com':'button[data-testid="send-button"],button[type="submit"][aria-label="Send message" i]',
  'gemini.google.com':'button.send-button,button[aria-label="Send message" i]',
  'claude.ai':'button[data-testid="send-button"],button[aria-label="Send message" i]'
}
function sendButton(el) {
  const selector = sendSelectors[location.hostname]
  for (let parent = el.parentElement; parent; parent = parent.parentElement) {
    const matches = [...parent.querySelectorAll(selector)].filter(b=>b.getClientRects().length && (b.checkVisibility?.() ?? true))
    if (matches.length) {
      const [b] = matches
      return matches.length === 1 && !b.disabled && b.getAttribute('aria-disabled') !== 'true' &&
        !/stop|cancel|voice|microphone/i.test(b.getAttribute('aria-label') || b.title || '') ? b : null
    }
    if (parent.tagName === 'FORM') break
  }
}
function submit(id, expected) {
  const item = pending
  if (!item || item.id !== id || expected !== item.session) return 'Nothing pending.'
  pending = null
  const {el,text} = item
  const button = sendButton(el)
  if (!button || document.hidden || el !== editor() || read(el) !== text)
    return 'Ready for review'
  button.click()
  return 'sent'
}
async function insert({id, text, session: expected, auto}, inserted) {
  if (typeof text !== 'string' || !text.trim()) return 'Nothing to send.'
  if (!id || handled.has(id)) return 'Already handled.'
  handled.add(id)
  pending = null
  const el = editor()
  if (!el) return 'Open a chat first. Your translation is below.'
  el.focus()
  const before = el.value ?? el.innerText
  const suffix = (before && !/\s$/.test(before) ? ' ' : '') + text.trim()
  text = before + suffix
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, text)
    el.dispatchEvent(new InputEvent('input',{bubbles:true,data:text,inputType:'insertText'}))
  } else if (el.isContentEditable) {
    const selection = getSelection()
    selection.selectAllChildren(el)
    selection.collapseToEnd()
    document.execCommand('insertText', false, suffix)
  }
  text = text.trim()
  if (read(el) !== text) return 'Check the chat field. Nothing was sent.'
  inserted()
  if (auto) {
    // Reactive editors often enable Send on a later render. Never click from a timer.
    if (!sendButton(el)) await new Promise(resolve=>{
      const done = () => { observer.disconnect(); clearTimeout(timer); resolve() }
      const observer = new MutationObserver(()=>{ if (sendButton(el) || read(el)!==text) done() })
      const timer = setTimeout(done,1200)
      observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-label','class']})
    })
    if (!sendButton(el)) return 'Ready for review'
    pending = {id,el,text,session:expected}
    return 'prepared'
  }
  return 'Ready for review'
}
