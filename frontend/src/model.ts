export type Role = 'CITIZEN' | 'OFFICER' | 'SUPERVISOR' | 'ADMIN'
export type Stage = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
export type Priority = 'URGENT' | 'HIGH' | 'NORMAL'
export type Person = {username:string, role:Role, department:string}
export type Team = {name:string, keywords:string}
export type Event = {at:string, actor:string, action:string, note:string, photo?:string}
export type Ticket = {
  id:string, version:number, owner:string, subject:string, address:string, zone:string,
  department:string, officer:string|null, created:string, due:string, priority:Priority,
  status:Stage, escalated:boolean, rating:number|null, history:Event[]
}
export type Dashboard = {me:Person, people:Person[], teams:Team[], tickets:Ticket[]}
export type Payload = Record<string,string|number|boolean|undefined>
export const stages = {OPEN:'Open',IN_PROGRESS:'In progress',RESOLVED:'Resolved',CLOSED:'Closed'}
export const roles = {CITIZEN:'Citizen', OFFICER:'Officer', SUPERVISOR:'Supervisor', ADMIN:'Admin'}
export const zones = ['North','Central','South','East','West']
export const hours = {URGENT:6,HIGH:24,NORMAL:72}
export const active = (t:Ticket) => t.status === 'OPEN' || t.status === 'IN_PROGRESS'
export const eligible = (p:Person, team:string) => p.role === 'OFFICER' && (!p.department || p.department === team)
export const date = (s:string) => new Date(s).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})
export const time = (s:string) => date(s)+' · '+new Date(s).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})
export const title = (s:string) => s[0].toUpperCase()+s.slice(1).toLowerCase()
export function detect(text:string, teams:Team[]) {
  let best=0, result='General'
  for(const team of [...teams].sort((a,b)=>a.name < b.name ? -1 : 1)){
    const score=team.keywords.split(',').filter(w=>w.trim() && text.toLowerCase().includes(w.trim())).length
    if(score>best){ best=score; result=team.name }
  }
  return result
}
export function urgency(text:string,hazard:boolean):Priority {
  if(hazard || /live wire|exposed wire|sinkhole|sewage overflow/i.test(text)) return 'URGENT'
  return /leak|flood|blocked|danger|broken|outage/i.test(text)?'HIGH':'NORMAL'
}
export function deadline(t:Ticket) {
  if(t.status==='CLOSED') return 'Rated '+t.rating+'/5'
  if(t.status==='RESOLVED') return 'Awaiting review'
  const h=(Date.parse(t.due)-Date.now())/3600000
  if(t.escalated) return 'Escalated'
  if(h<=0) return 'Overdue'
  return h<1 ? 'Due in '+Math.ceil(h*60)+' min' : 'Due in '+Math.ceil(h)+'h'
}
