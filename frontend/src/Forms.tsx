import {useState,type FormEvent} from 'react'
import {Camera,TriangleAlert,Waypoints} from 'lucide-react'
import {active,detect,hours,roles,urgency,zones,type Dashboard,type Payload} from './model'
import {compress,demo} from './api'

export type Submit = (path:string,payload:Payload)=>Promise<boolean>
export function fields(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
}

export function Photo({onChange}:{onChange:(s:string)=>void}){
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  return <label><span className="line"><Camera size={17}/> Photo evidence (optional)</span>
    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e=>{
      const input=e.currentTarget, file=input.files?.[0]
      setError('');onChange('')
      if(!file) return
      setBusy(true)
      try {onChange(await compress(file))}
      catch(err){input.value='';setError((err as Error).message)}
      finally{setBusy(false)}
    }}/>
    {busy&&<small>Preparing image…</small>}{error&&<small role="alert">{error}</small>}
  </label>
}

export function ReportForm({data,submit}:{data:Dashboard,submit:Submit}){
  const [subject,setSubject]=useState(''),[description,setDescription]=useState('')
  const [department,setDepartment]=useState(''),[zone,setZone]=useState('Central')
  const [hazard,setHazard]=useState(false),[photo,setPhoto]=useState('')
  const text=subject+' '+description
  const team=department||detect(text,data.teams), priority=urgency(text,hazard)
  const similar=data.tickets.filter(t=>active(t)&&t.zone===zone&&t.department===team)
  return <form className="stack" onSubmit={e=>submit('reports',{...fields(e),subject,description,department,zone,hazard,photo})}>
    <p>{demo?'Use fictional details only. Changes stay in this browser. ':''}For emergencies, contact local emergency services.</p>
    <label>Subject<input required minLength={5} maxLength={100} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="e.g. Water leak outside the school"/></label>
    <label>Description<textarea required minLength={8} maxLength={1200} value={description} onChange={e=>setDescription(e.target.value)} placeholder="What happened and who is affected?"/></label>
    <label>Street or landmark<input required name="address" maxLength={140} placeholder="e.g. 18 Jasmine Lane"/></label>
    <div className="two">
      <label>Zone<select value={zone} onChange={e=>setZone(e.target.value)}>{zones.map(z=><option key={z}>{z}</option>)}</select></label>
      <label>Department<select value={department} onChange={e=>setDepartment(e.target.value)}><option value="">Auto-detect</option>{data.teams.map(t=><option key={t.name}>{t.name}</option>)}</select></label>
    </div>
    <label className="check"><input type="checkbox" checked={hazard} onChange={e=>setHazard(e.target.checked)}/> This poses a safety risk</label>
    <div className="hint line"><Waypoints size={19}/>{team} · {priority.toLowerCase()} priority · {hours[priority]}h target</div>
    {subject&&similar.length>0&&<p className="line warn"><TriangleAlert size={17}/> Check for a duplicate in {zone} — {similar.map(t=>t.id).join(', ')}</p>}
    <Photo onChange={setPhoto}/>
    <button className="primary" disabled={subject.trim().length<5||description.trim().length<8}>Submit report</button>
  </form>
}

function Credentials(){
  return <>
    <label>Username<input name="username" required pattern="[a-z][a-z0-9_]{2,29}" autoCapitalize="none" title="3–30 lowercase letters, underscores or digits starting with a letter"/></label>
    {!demo&&<label>Password<input type="password" required name="password" minLength={12} placeholder="At least 12 characters"/></label>}
  </>
}

export function SignIn({submit}:{submit:Submit}){
  const [register,setRegister]=useState(false)
  return <form className="surface stack auth" onSubmit={e=>submit(register?'register':'login',fields(e))}>
    <h1>{register?'Create citizen account':'Welcome back'}</h1>
    <p>{register?'Use a unique username to track your reports.':'Sign in to manage your reports.'}</p>
    <Credentials/>
    <button className="primary">{register?'Create account':'Sign in'}</button>
    <button type="button" className="plain" onClick={()=>setRegister(!register)}>{register?'Already registered? Sign in':'Register as a citizen'}</button>
  </form>
}

export function Directory({data,submit}:{data:Dashboard,submit:Submit}){
  const [role,setRole]=useState('OFFICER')
  return <div className="stack">
    <form className="stack" onSubmit={async e=>{
      const form=e.currentTarget
      if(await submit('admin/staff',fields(e))){form.reset();setRole('OFFICER')}
    }}>
      <h3>Add staff</h3>
      <Credentials/>
      <label>Staff role<select name="role" value={role} onChange={e=>setRole(e.target.value)}><option value="OFFICER">Officer</option><option value="SUPERVISOR">Supervisor</option></select></label>
      {role==='OFFICER'&&<label>Department<select name="department"><option value="">All departments</option>{data.teams.map(t=><option key={t.name}>{t.name}</option>)}</select></label>}
      <button className="primary">Create staff account</button>
    </form>
    <form className="stack" onSubmit={async e=>{
      const form=e.currentTarget
      if(await submit('admin/departments',fields(e))) form.reset()
    }}>
      <h3>Add department</h3>
      <label>Department name<input name="name" required pattern="[A-Za-z][A-Za-z ]{1,29}"/></label>
      <label>Routing keywords<input name="keywords" required maxLength={180} placeholder="e.g. bus, transit, station"/></label>
      <button className="primary">Create department</button>
    </form>
    <h3>Accounts</h3>
    {data.people.map(a=><p key={a.username}>{a.username} · {roles[a.role]} {a.department}</p>)}
  </div>
}
