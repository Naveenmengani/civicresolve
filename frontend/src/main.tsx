import {useEffect,useRef,useState,type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {Bell, Plus, RotateCcw, X, LogOut, Users, ChevronDown, ArrowRight, Moon, Sun, CheckCircle2} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import './style.css'
import {City} from './City'
import {Reports} from './Reports'
import {Insights} from './Insights'
import {Detail} from './Detail'
import {ReportForm,SignIn,Directory,type Submit} from './Forms'
import {roles,title,time,type Dashboard} from './model'
import {demo,load,send} from './api'

function Modal({heading,close,children}:{heading:string,close:()=>void,children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    document.body.style.overflow='hidden'
    return ()=>{dialog.close();document.body.style.overflow=''}
  },[])
  return <dialog ref={ref} aria-label={heading} onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="modalBody">
      <header className="line justify-between"><h2>{heading}</h2><button className="icon controls" aria-label="Close" onClick={close}><X/></button></header>
      {children}
    </div>
  </dialog>
}

function App(){
  const [data,setData]=useState<Dashboard|null>(), [busy,setBusy]=useState(false)
  const [error,setError]=useState(''), [notice,setNotice]=useState('')
  const [page,setPage]=useState('Reports'), [zone,setZone]=useState('')
  const [panel,setPanel]=useState(location.hash.slice(1))
  const [dark,setDark]=useState(false)
  const request=useRef(0)
  async function refresh(){
    const n=++request.current
    const next=await load()
    if(n===request.current)setData(next)
  }
  useEffect(()=>{
    const pull=()=>{if(!document.hidden)refresh().catch(e=>setError(e.message))}
    pull()
    const id=window.setInterval(pull,30000)
    window.addEventListener('focus',pull)
    return ()=>{clearInterval(id);window.removeEventListener('focus',pull)}
  },[])
  useEffect(()=>{
    if(!notice)return
    const id=window.setTimeout(()=>setNotice(''),3000)
    return ()=>clearTimeout(id)
  },[notice])
  useEffect(()=>{document.documentElement.classList.toggle('dark',dark)},[dark])
  function show(value=''){
    setPanel(value);setError('');setNotice('')
    history.replaceState(null,'',location.pathname+(value.startsWith('CR-')?'#'+value:''))
  }
  function go(next:string,z=''){setPage(next);setZone(z);show()}
  const submit:Submit=async(path,payload)=>{
    if(busy)return false
    setBusy(true);setError('');setNotice('')
    try{
      const id=await send(path,payload)
      await refresh()
      if(id){go('Reports');show(id);setNotice('Report submitted')}
      else if(['reset','switch','logout'].includes(path))go('Reports')
      else if(path.startsWith('reports/')||path.startsWith('admin/'))setNotice('Changes saved')
      return true
    }catch(err){
      setError((err as Error).message)
      await refresh().catch(()=>{})
      return false
    }finally{setBusy(false)}
  }
  const citizen=data?.me.role==='CITIZEN'
  const ticket=data?.tickets.find(t=>t.id===panel)
  const activity=data?.tickets.flatMap(t=>t.history.map(e=>({...e,id:t.id,subject:t.subject})))
      .sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).slice(0,20)??[]
  const heading=ticket?.id||({new:'New report',updates:'Recent activity',admin:'Accounts & departments',reset:'Reset demo?'} as Record<string,string>)[panel]||'Report unavailable'
  const flash=error?<div className="toast fail" role="alert">{error}<button aria-label="Dismiss" onClick={()=>setError('')}><X size={17}/></button></div>:
    notice?<div className="toast" role="status"><CheckCircle2 size={18}/>{notice}</div>:null
  return <>
    <header className="sitebar"><div className="shell bar">
      <button className="brand line" onClick={()=>go('Reports')}><img src={import.meta.env.BASE_URL+'mark.svg'} alt="" width="36" height="36"/>CivicResolve</button>
      {data&&<nav className="line">
        {['Reports','Insights'].map(name=><button key={name} aria-current={page===name?'page':undefined} onClick={()=>go(name)}>{name}</button>)}
        {data.me.role==='ADMIN'&&<button onClick={()=>show('admin')} className="line"><Users size={16}/>Manage</button>}
      </nav>}
      <div className="line account">
        <button className="icon" aria-label="Toggle colour theme" onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}</button>
        {data&&<>
          <button className="icon" aria-label="Recent activity" onClick={()=>show('updates')}><Bell/></button>
          {demo?<label className="persona line">
            <span className="avatar">{data.me.username[0].toUpperCase()}</span>
            <span><b>{title(data.me.username)}</b><small>{roles[data.me.role]}</small></span>
            <ChevronDown size={16}/>
            <select aria-label="Demo role" value={data.me.username} onChange={e=>submit('switch',{username:e.target.value})}>
              {data.people.map(p=><option key={p.username} value={p.username}>{roles[p.role]} · {title(p.username)}</option>)}
            </select>
          </label>:<>
            <span>{data.me.username}<small>{roles[data.me.role]}</small></span>
            <button className="icon" aria-label="Sign out" onClick={()=>submit('logout',{})}><LogOut/></button>
          </>}
        </>}
      </div>
    </div></header>
    <main className="shell">
      {demo&&<div className="demo line justify-between">
        <span><b>Interactive demo</b><span className="desktop"> · Switch roles in the top menu.</span> Sample data stays in this browser.</span>
        <button className="line" onClick={()=>show('reset')}><RotateCcw size={14}/>Reset</button>
      </div>}
      {!panel||!data?flash:null}
      {data===undefined?<p>Opening CivicResolve…</p>:data===null?<SignIn submit={submit}/>:<>
        {page==='Reports'?<>
          <section className="hero">
            <City/>
            <div className="heroText">
              <div className="eyebrow"><span/>{roles[data.me.role]} portal</div>
              <h1>{citizen?'Your neighbourhood, your voice.':'Service dashboard'}</h1>
              <p>{citizen?'Report local issues and follow each repair from start to finish.':'Check deadlines, review updates and keep repairs moving.'}</p>
              {citizen?<button className="cta" onClick={()=>show('new')}><Plus size={19}/>New report</button>:
                <button className="cta" onClick={()=>go('Insights')}>View insights<ArrowRight size={17}/></button>}
            </div>
          </section>
          <Reports key={data.me.username} tickets={data.tickets} citizen={citizen} open={show} zone={zone} clearZone={()=>setZone('')}/>
        </>:<Insights tickets={data.tickets} filter={z=>go('Reports',z)}/>}
        {panel&&<Modal key={panel} heading={heading} close={()=>show()}>
          {flash}
          <fieldset disabled={busy}>
            {panel==='new'&&citizen?<ReportForm data={data} submit={submit}/>:
            panel==='admin'&&data.me.role==='ADMIN'?<Directory data={data} submit={submit}/>:
            panel==='reset'&&demo?<div className="stack"><p>This restores the fictional reports and clears changes in this browser.</p><button className="primary" onClick={()=>submit('reset',{})}>Restore sample reports</button></div>:
            panel==='updates'?<div>{activity.length===0&&<p>No activity yet.</p>}{activity.map((a,i)=>
              <button className="activity" key={i} onClick={()=>show(a.id)}><b>{a.action} · {a.id}</b><br/>{a.subject}<small>{a.actor} · {time(a.at)}</small></button>)}</div>:
            ticket?<Detail data={data} t={ticket} submit={submit}/>:<p>This report is unavailable in your account or browser.</p>}
          </fieldset>
        </Modal>}
      </>}
      <footer className="line justify-between"><span>CivicResolve · Report. Track. Resolve.</span><a href="https://github.com/Naveenmengani/civicresolve">Source code ↗</a></footer>
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
