import {Download,MapPin} from 'lucide-react'
import {active,zones,type Ticket} from './model'

function exportSummary(tickets:Ticket[]){
  // Export only controlled report fields, without addresses, names or free text.
  const rows=tickets.map(t=>[t.id,t.zone,t.department,t.priority,t.status,t.created,t.due,t.escalated,t.rating].join(','))
  const content=['ID,Zone,Department,Priority,Status,Created,Target,Escalated,Rating',...rows].join('\r\n')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([content],{type:'text/csv'}))
  link.download='civicresolve-summary.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

export function Insights({tickets,filter}:{tickets:Ticket[],filter:(zone:string)=>void}){
  const teams=[...new Set(tickets.map(t=>t.department))]
  const rated=tickets.filter(t=>t.rating)
  const average=rated.length?(rated.reduce((s,t)=>s+t.rating!,0)/rated.length).toFixed(1)+' / 5':'No ratings yet'
  return <section className="stack">
    <div className="line wrap justify-between">
      <h2>Service insights</h2>
      <button className="secondary" onClick={()=>exportSummary(tickets)}><Download size={17}/>Export CSV</button>
    </div>
    <div className="panels">
      <div className="surface stack pad">
        <h3>Reports by department</h3>
        {teams.map(team=>{
          const n=tickets.filter(t=>t.department===team).length
          return <div key={team}><div className="line justify-between"><span>{team}</span><b>{n}</b></div><progress max={tickets.length} value={n}/></div>
        })}
        {!teams.length&&<p>No reports yet.</p>}
        <p>Average rating · <strong>{average}</strong></p>
        <p>Active escalations · <strong>{tickets.filter(t=>active(t)&&t.escalated).length}</strong></p>
      </div>
      <div className="surface stack pad">
        <h3 className="line"><MapPin size={18}/>Zone map</h3>
        <p>Select a zone to see its reports. This is a schematic map.</p>
        <div className="zones">
          {zones.map((z,i)=><button className={'z'+i} key={z} onClick={()=>filter(z)}>{z}<b>{tickets.filter(t=>t.zone===z).length}</b></button>)}
        </div>
      </div>
    </div>
  </section>
}
