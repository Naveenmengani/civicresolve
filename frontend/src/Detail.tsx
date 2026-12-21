import {useState} from 'react'
import {QRCodeSVG} from 'qrcode.react'
import {Printer, Check, Undo2, MapPin} from 'lucide-react'
import {active,deadline,eligible,stages,time,title,type Dashboard,type Ticket} from './model'
import {Photo,fields,type Submit} from './Forms'

export function Detail({data,t,submit}:{data:Dashboard,t:Ticket,submit:Submit}){
  const [photo,setPhoto]=useState('')
  const [review,setReview]=useState('close')
  const officer=t.officer===data.me.username, owner=t.owner===data.me.username
  const manager=['ADMIN','SUPERVISOR'].includes(data.me.role)
  const available=data.people.filter(p=>eligible(p,t.department)&&p.username!==t.officer)
  const change=(action:string,values={})=>submit('reports/'+t.id,{action,version:t.version,...values})
  return <div className="stack">
    <div className="line wrap"><span className={'tag '+t.status}>{stages[t.status]}</span><b>{deadline(t)}</b></div>
    <h2>{t.subject}</h2>
    <p className="line"><MapPin size={17}/>{t.address} · {t.zone}</p>
    <dl className="two info">
      <div><dt>Department</dt><dd>{t.department}</dd></div>
      <div><dt>Officer</dt><dd>{t.officer||'Unassigned'}</dd></div>
      <div><dt>Priority</dt><dd>{title(t.priority)}</dd></div>
      <div><dt>Target</dt><dd>{time(t.due)}</dd></div>
    </dl>
    {manager&&active(t)&&(available.length ? <form className="line wrap controls" onSubmit={e=>change('assign',fields(e))}>
      <select name="officer" aria-label="Assign officer" required defaultValue=""><option value="" disabled>Choose officer</option>{available.map(a=><option key={a.username}>{a.username}</option>)}</select>
      <button className="secondary">{t.officer?'Reassign':'Assign'}</button>
    </form>:<p>No other eligible officer is available.</p>)}
    {officer&&t.status==='OPEN'&&<button className="primary" onClick={()=>change('start')}>Start work</button>}
    {officer&&t.status==='IN_PROGRESS'&&<form className="stack" onSubmit={e=>change('resolve',{...fields(e),photo})}>
      <label>Resolution note<textarea name="note" maxLength={1200} required placeholder="Describe the repair"/></label>
      <Photo onChange={setPhoto}/>
      <button className="primary">Mark resolved</button>
    </form>}
    {owner&&t.status==='RESOLVED'&&<form className="stack info" onSubmit={e=>change(review,fields(e))}>
      <h3>Did the repair solve the problem?</h3>
      <div className="line">
        <button type="button" className={review==='close'?'primary':'secondary'} onClick={()=>setReview('close')}><Check size={16}/>Yes</button>
        <button type="button" className={review==='reopen'?'primary':'secondary'} onClick={()=>setReview('reopen')}><Undo2 size={16}/>Still unresolved</button>
      </div>
      {review==='close'&&<label>Rating<select name="rating" aria-label="Rating" defaultValue="" required><option value="" disabled>Choose a rating</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label>}
      <label>{review==='close'?'Feedback (optional)':'What still needs work?'}<textarea name="note" maxLength={1200} required={review==='reopen'}/></label>
      <button className="primary">{review==='close'?'Rate and close':'Reopen report'}</button>
    </form>}
    <h3>Activity timeline</h3>
    <ol className="timeline">{t.history.map((entry,i)=><li key={i}>
      <b>{entry.action}</b> · {entry.actor}<small>{time(entry.at)}</small>
      {entry.note&&<p>{entry.note}</p>}
      {entry.photo&&<img src={entry.photo} alt={entry.action+' evidence'}/>}
    </li>)}</ol>
    {t.status!=='CLOSED'&&<form className="stack controls" onSubmit={async e=>{
      const form=e.currentTarget
      if(await change('comment',fields(e)))form.reset()
    }}>
      <label>Add a comment<textarea name="note" maxLength={1200} required placeholder="Visible to everyone working on this report"/></label>
      <button className="secondary">Post comment</button>
    </form>}
    <div className="line justify-between">
      <button className="secondary controls" onClick={()=>window.print()}><Printer size={17}/>Print receipt</button>
      <QRCodeSVG size={76} title="Report link" value={location.origin+location.pathname+'#'+t.id}/>
    </div>
  </div>
}
