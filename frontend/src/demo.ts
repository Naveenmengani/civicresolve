import {active,detect,eligible,hours,urgency,type Dashboard,type Payload,type Team,type Ticket} from './model'

const key='civicresolve:sample:v1'
const stamp=(offset=0)=>new Date(Date.now()+offset*3600000).toISOString()
const teams:Team[]=[
  {name:'Roads',keywords:'pothole,road,footpath,pavement,sidewalk'},
  {name:'Water',keywords:'water,pipe,leak,drain,sewer,flood'},
  {name:'Lighting',keywords:'streetlight,street light,lamp,wire,electric'},
  {name:'Sanitation',keywords:'rubbish,garbage,waste,bin,trash,litter'},
  {name:'Parks',keywords:'tree,park,playground,bench'},
  {name:'General',keywords:''}
]

function sample():Dashboard {
  const me={username:'anika',role:'CITIZEN' as const,department:''}
  const data:Dashboard={me,teams,people:[me,
    {username:'dev',role:'OFFICER',department:''},
    {username:'ravi',role:'OFFICER',department:'Roads'},
    {username:'leela',role:'SUPERVISOR',department:''},
    {username:'admin',role:'ADMIN',department:''}
  ],tickets:[]}
  function seed(n:number,age:number,subject:string,note:string,address:string,zone:string,department:string,
                status:Ticket['status'],fix='') {
    const at=stamp(-age), officer='dev', priority=urgency(subject+' '+note,false)
    const t:Ticket={id:'CR-'+n,version:0,subject,address,zone,department,status,owner:me.username,
      officer,created:at,priority,due:stamp(hours[priority]-age),escalated:false,rating:null,
      history:[{at,actor:me.username,action:'Submitted',note},{at,actor:'System',action:'Routed',note:department+' • '+officer}]}
    if(status!=='OPEN') t.history.push({at:stamp(-age+1),actor:officer,action:'Work started',note:'A field crew is on the way.'})
    if(fix) t.history.push({at:stamp(-age+5),actor:officer,action:'Resolved',note:fix})
    if(status==='CLOSED'){
      t.rating=5
      t.history.push({at:stamp(-age+8),actor:me.username,action:'Closed',note:'Thank you for the quick repair.'})
    }
    data.tickets.push(t)
  }
  seed(1048,3,'Streetlight outage near the library','Two lamps are out along the library entrance.','12 Library Lane','Central','Lighting','IN_PROGRESS')
  seed(1047,13,'Pothole by the bus stop','A deep pothole is forming by the kerb at the stop.','Lakeview Road','North','Roads','OPEN')
  seed(1046,28,'Water leak at the junction','Water is collecting along the crossing.','Orchid Circle','West','Water','RESOLVED','Replaced a cracked connector and tested the line.')
  seed(1045,76,'Overflowing waste bins','The collection point has been full for several days.','Market Square','East','Sanitation','IN_PROGRESS')
  seed(1044,125,'Damaged park bench','A wooden slat has come loose.','Willow Gardens','South','Parks','CLOSED','Replaced the slat and checked all fasteners.')
  return data
}

function read():Dashboard {
  const saved=localStorage.getItem(key)
  const data:Dashboard=saved?JSON.parse(saved):sample()
  let changed=!saved
  for(const t of data.tickets){
    if(active(t) && !t.escalated && Date.parse(t.due)<=Date.now()){
      t.escalated=true
      t.version++
      t.history.push({at:stamp(),actor:'System',action:'Escalated',note:'Deadline passed. Supervisor review requested.'})
      changed=true
    }
  }
  if(changed) save(data)
  return data
}
function save(data:Dashboard){
  try {localStorage.setItem(key,JSON.stringify(data))}
  catch {throw Error('Browser storage is full. Try a smaller photo or reset the demo.')}
}

export function preview():Dashboard {
  const data=read()
  if(data.me.role==='OFFICER') data.tickets=data.tickets.filter(t=>t.officer===data.me.username)
  if(data.me.role==='CITIZEN') data.tickets=data.tickets.filter(t=>t.owner===data.me.username)
  return data
}

// This adapter runs only in the fictional demo. Spring enforces access in connected mode.
export function simulate(path:string, p:Payload):string|undefined {
  const data=read(), {me,people,tickets}=data
  const str=(k:string)=>String(p[k]??'').trim()
  const actor=me.username
  if(path==='reset') {localStorage.removeItem(key);return}
  if(path==='switch') data.me=people.find(a=>a.username===p.username)!
  else if(path==='admin/departments'){
    const name=str('name')
    if(data.teams.some(t=>t.name.toLowerCase()===name.toLowerCase())) throw Error('Department already exists.')
    data.teams.push({name,keywords:str('keywords').toLowerCase()})
  } else if(path==='admin/staff'){
    if(people.some(a=>a.username===str('username')) || str('username')==='system') throw Error('Choose a different username.')
    data.people.push({username:str('username'),role:p.role==='OFFICER'?'OFFICER':'SUPERVISOR',department:str('department')})
  } else if(path==='reports'){
    const text=str('subject')+' '+str('description')
    const department=str('department')||detect(text,data.teams), priority=urgency(text,!!p.hazard)
    const load=(user:string)=>tickets.filter(t=>active(t)&&t.officer===user).length
    const officer=people.filter(a=>eligible(a,department))
      .sort((a,b)=>load(a.username)-load(b.username)||a.username.localeCompare(b.username))[0]?.username??null
    const at=stamp(), id='CR-'+crypto.randomUUID().slice(0,12).replace('-','').toUpperCase()
    tickets.unshift({id,owner:actor,version:0,subject:str('subject'),address:str('address'),zone:str('zone'),
      department,priority,created:at,due:stamp(hours[priority]),officer,status:'OPEN',escalated:false,rating:null,
      history:[{actor,action:'Submitted',note:str('description'),photo:str('photo'),at},
        {actor:'System',action:'Routed',note:department+' • '+(officer||'Awaiting assignment'),at}]})
    save(data)
    return id
  } else {
    const t=tickets.find(x=>x.id===path.split('/')[1])
    if(!t || t.version!==p.version) throw Error('This report changed. Refresh and retry.')
    let action='',note=str('note')
    switch(p.action){
      case 'start': t.status='IN_PROGRESS';action='Work started';break
      case 'resolve': t.status='RESOLVED';action='Resolved';break
      case 'reopen': t.status='OPEN';t.due=stamp(hours[t.priority]);t.escalated=false;action='Reopened';break
      case 'close': t.status='CLOSED';t.rating=Number(p.rating);action='Closed';break
      case 'assign': t.officer=str('officer');t.status='OPEN';note=t.officer;action='Assigned';break
      case 'comment': action='Comment';break
      default: throw Error('Unknown action.')
    }
    if(['resolve','reopen','comment'].includes(str('action'))&&!note) throw Error('Add a note first.')
    t.history.push({actor,action,note,photo:str('photo'),at:stamp()})
    t.version++
  }
  save(data)
}
