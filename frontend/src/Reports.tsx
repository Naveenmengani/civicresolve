import {useState} from 'react'
import {ChevronRight, Search,Lightbulb,Droplets,TreePine,Trash2,TrafficCone,Landmark,
  CircleDot, LoaderCircle, CircleCheckBig, Archive, MapPin, Clock3, ClipboardList} from 'lucide-react'
import {active,deadline,title,stages,hours,date,type Ticket,type Stage} from './model'

const icons:Record<string,typeof Landmark>={Roads:TrafficCone,Lighting:Lightbulb,Sanitation:Trash2,Water:Droplets,Parks:TreePine}
const stageIcons={OPEN:CircleDot,IN_PROGRESS:LoaderCircle,RESOLVED:CircleCheckBig,CLOSED:Archive}

export function Reports({tickets,citizen,open,zone,clearZone}:{
  tickets:Ticket[],citizen:boolean,open:(id:string)=>void,zone:string,clearZone:()=>void
}){
  const [stage,setStage]=useState(''),[search,setSearch]=useState('')
  const [sort,setSort]=useState(citizen?'new':'priority')
  const scoped=zone?tickets.filter(t=>t.zone===zone):tickets
  const results=scoped.filter(t=>(!stage||t.status===stage||(stage==='late'&&active(t)&&t.escalated))
    &&[t.subject,t.address,t.zone,t.department,t.id,t.officer,t.owner].join(' ').toLowerCase().includes(search.toLowerCase().trim()))
    .sort((a,b)=>{
      if(sort!=='new'){
        const priority=Number(active(b))-Number(active(a)) || Number(b.escalated)-Number(a.escalated)
        if(priority) return priority
        if(sort==='priority'&&a.priority!==b.priority)return hours[a.priority]-hours[b.priority]
        return Date.parse(a.due)-Date.parse(b.due)
      }
      return Date.parse(b.created)-Date.parse(a.created)
    })
  const reset=()=>{setStage('');setSearch('');clearZone()}
  return <>
    <section className="stats" aria-label="Filter reports by status">
      {(Object.keys(stages) as Stage[]).map(s=>{
        const Icon=stageIcons[s]
        return <button className="surface stat" key={s} aria-pressed={stage===s} onClick={()=>setStage(stage===s?'':s)}>
          <span className={'symbol '+s}><Icon size={22}/></span>
          <span>{stages[s]}<strong>{scoped.filter(t=>t.status===s).length}</strong></span>
        </button>
      })}
    </section>
    <div className="line wrap justify-between tools">
      <h2>{citizen?'My reports':'Work queue'} <small>{results.length}</small></h2>
      <div className="line wrap">
        <label className="search"><Search size={17}/><input type="search" aria-label="Search reports" value={search} placeholder="Search by ID or keyword" onChange={e=>setSearch(e.target.value)}/></label>
        <select aria-label="Sort reports" value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Newest first</option><option value="priority">Priority first</option><option value="due">Due first</option></select>
      </div>
    </div>
    <div className="line filters wrap">
      {(zone||stage||search)&&<button className="plain" onClick={reset}>Clear filters {zone&&'· '+zone} ×</button>}
      {!citizen&&<button className="plain" onClick={()=>setStage(stage==='late'?'':'late')}>{stage==='late'?'Show all':'Show escalations'}</button>}
    </div>
    <div className="surface list">
      {results.map(t=>{
        const Icon=icons[t.department]||Landmark
        return <button className="ticket" key={t.id} onClick={()=>open(t.id)}>
          <span className={'symbol '+t.department.split(' ')[0]}><Icon size={21}/></span>
          <span className="summary">
            <b>{t.subject}</b>
            <small className="line wrap"><span>{t.id}</span><span className="line"><MapPin size={13}/>{t.address} · {t.zone}</span></small>
          </span>
          <span className="meta">{t.department}<small>{date(t.created)}</small></span>
          <span className="priority line"><span className={'dot '+t.priority}/>{title(t.priority)}</span>
          <span className="status"><span className={'tag '+t.status}>{stages[t.status]}</span>
            <small className={'line '+(active(t)&&(t.escalated||Date.parse(t.due)<Date.now()+3600000)?'danger':'')}>
              {active(t)&&<Clock3 size={12}/>}{deadline(t)}
            </small>
          </span>
          <ChevronRight size={18} className="chevron"/>
        </button>
      })}
      {!results.length&&<div className="empty stack"><ClipboardList size={35}/><h3>{tickets.length?'No matching reports':'No reports yet'}</h3>
        {tickets.length?<button className="plain" onClick={reset}>Clear filters</button>:<p>{citizen?'Use New report to submit your first issue.':'Assigned reports will appear here.'}</p>}</div>}
    </div>
  </>
}
