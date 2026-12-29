import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'

export function judgeGate(env,now=Date.now) {
  const code=env.JUDGE_ACCESS_CODE?.trim().toUpperCase()
  const expiry=Date.parse(env.JUDGE_EXPIRES_AT)
  const key=env.JUDGE_TOKEN_SECRET
  const host=env.PUBLIC_HOST
  if (!code || code.length<8 || !key || key.length<43 || !Number.isFinite(expiry) ||
      !/^[a-z0-9.-]+$/.test(host||'') || !/^[a-p]{32}$/.test(env.EXTENSION_ID||''))
    throw Error('Incomplete judge configuration')
  const origin='chrome-extension://'+env.EXTENSION_ID
  const mac=value=>createHmac('sha256',key).update(value).digest()
  const sign=nonce=>mac(JSON.stringify([host,origin,code,expiry,nonce])).toString('base64url')
  let failures=0, reset=0
  return (req,res)=>{
    const end=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(body && JSON.stringify(body));return false}
    const h=req.headers
    if(h.host!==host || h['x-forwarded-proto']!=='https' || h.origin!==origin) return end(403)
    res.setHeader('Access-Control-Allow-Origin',origin)
    res.setHeader('Vary','Origin')
    if(req.method==='OPTIONS'){
      res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, X-Wave-Code')
      res.setHeader('Access-Control-Allow-Methods','POST')
      return end(204)
    }
    if(req.method!=='POST') return end(405)
    if(now()>=expiry) return end(401,{error:'Judge access has expired.'})
    if(req.url==='/auth'){
      // One replica: bound failed guesses globally, independent of forwarded IPs.
      if(now()>=reset){reset=now()+60000;failures=0}
      if(failures>=12) return end(429,{error:'Too many attempts. Try again in one minute.'})
      if(!timingSafeEqual(mac(code),mac((h['x-wave-code']||'').trim().toUpperCase()))){
        failures++
        return end(401,{error:'Incorrect access code.'})
      }
      const nonce=randomBytes(32).toString('base64url')
      return end(200,{token:nonce+'.'+sign(nonce)})
    }
    const match=/^Bearer ([\w-]{43})\.([\w-]{43})$/.exec(h.authorization||'')
    if(!match || !timingSafeEqual(Buffer.from(match[2]),Buffer.from(sign(match[1]))))
      return end(401,{error:'Please enter your judge code again.'})
    if(req.url==='/auth/check') return end(204)
    return true
  }
}
