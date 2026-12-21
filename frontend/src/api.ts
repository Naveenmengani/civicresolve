import type {Dashboard,Payload} from './model'

export const demo=import.meta.env.MODE==='demo'
let token=''

async function request(path:string, payload?:Payload) {
  const login=path==='login'
  const result=await fetch('/api/'+path,payload ? {
    method:'POST',
    headers:{'Content-Type':login?'application/x-www-form-urlencoded':'application/json','X-CSRF-TOKEN':token},
    body:login?new URLSearchParams({username:String(payload.username),password:String(payload.password)}):JSON.stringify(payload)
  } : {cache:'no-store'})
  const body=await result.text()
  let json
  try {json=body?JSON.parse(body):null} catch {throw Error('API unavailable. Check the Spring Boot server.')}
  if(!result.ok){
    if(result.status===401) throw Error('Sign in with a valid username and password.')
    throw Error(json?.message||(result.status===403?'Action denied. Check your session or role.':'Check your entries and retry.'))
  }
  return json
}

export async function load():Promise<Dashboard|null>{
  if(demo) return (await import('./demo')).preview()
  const session=await request('session')
  token=session.csrf
  return session.authenticated ? request('dashboard') : null
}

export async function send(path:string, payload:Payload):Promise<string|undefined>{
  if(demo) return (await import('./demo')).simulate(path,payload)
  if(path==='register'){
    await request(path,payload)
    path='login'
  }
  return (await request(path,payload))?.id
}

export async function compress(file:File){
  if(file.size>6000000 || !['image/jpeg','image/png','image/webp'].includes(file.type))
    throw Error('Choose a JPEG, PNG or WebP under 6 MB.')
  const img=await createImageBitmap(file)
  const scale=Math.min(1,960/Math.max(img.width,img.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(img.width*scale))
  canvas.height=Math.max(1,Math.round(img.height*scale))
  canvas.getContext('2d')!.drawImage(img,0,0,canvas.width,canvas.height)
  img.close()
  const result=canvas.toDataURL('image/jpeg',0.72)
  if(result.length>360000) throw Error('This image is too large after compression. Try a smaller photo.')
  return result
}
