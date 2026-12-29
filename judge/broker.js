export const remote=true
const origin='__ORIGIN__'
let token
const request=(path,options={})=>fetch(origin+path,{
  method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
  signal:AbortSignal.timeout(20000),...options
})
export async function broker(path,options){
  const response=await request(path,{...options,headers:{Authorization:'Bearer '+token}})
  if(response.status===401){
    await chrome.storage.local.remove('judgeToken')
    location.reload()
  }
  return response
}
export async function unlock(){
  const form=document.querySelector('#access')
  const input=form.elements.code
  const button=form.querySelector('button')
  const info=form.querySelector('[role=status]')
  await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
  token=(await chrome.storage.local.get('judgeToken')).judgeToken
  async function enter(code){
    button.disabled=true
    info.textContent='Checking access...'
    try {
      const result=code ? await request('/auth',{headers:{'X-Wave-Code':code}}) :
        await request('/auth/check',{headers:{Authorization:'Bearer '+token}})
      if(!result.ok){
        if(result.status===401) await chrome.storage.local.remove('judgeToken')
        info.textContent=result.status===429?'Try again in one minute.':result.status===401?
          (code?'Incorrect or expired code.':'Please enter your code again.'):'Access unavailable. Try again.'
        return
      }
      if(code){
        token=(await result.json()).token
        if(!/^[\w-]{43}\.[\w-]{43}$/.test(token)) throw Error()
        await chrome.storage.local.set({judgeToken:token})
      }
      form.hidden=true
      document.querySelector('main').hidden=false
      await import('./call.js')
    } catch { info.textContent='Cannot connect to Wave. Check your connection and try again.' }
    finally {button.disabled=false}
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const code=input.value.trim()
    input.value=''
    if(!button.disabled && code) enter(code)
  }
  if(token) await enter()
}
