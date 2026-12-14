// Shared policy and playbook for the browser and the local tools.
const playbooks = {
 error:['导出报错','定位失败步骤','确认文件格式、出错步骤和错误提示。提醒用户遮挡个人信息。','确认下一次导出成功','Could you share the file type and the step where export stopped? If there was an error message, please remove any private details before sharing it.'],
 build:['已建项目','完成首次导出','确认期望格式，先用短片测试导出。','首次成功导出','What format do you need for your first video? Try exporting a short section first and let me know where you get stuck.'],
 start:['尚未建项目','创建首个项目','先问清交付目标，用一条样例素材完成第一个项目。','创建首个项目','What would you like to make first? You can start with one short sample clip. I can help you plan the first steps.'],
 value:['已有导出','确认复用需求','了解下一次制作场景和协作需求，避免承诺价格或权益。','确认下一次使用计划','What worked well in your last export? Is there another video or a team workflow you would like to try next?'],
 expired:['试用到期','确认后续意愿','询问未解决的问题，不承诺延期。','获得继续使用或停止联系的明确答复','Was there anything you wanted to finish during the trial? Let me know if you would like help reviewing the next steps.']
}
const sample=`id,days_left,projects,exports,issue,status
Northstar,1,3,0,error,trial
Orbit,2,1,0,none,trial
Mori,5,0,0,none,trial
Pine,1,2,3,none,trial
Mango,0,1,0,none,trial
Cobalt,4,4,0,error,trial
Field,6,2,0,none,trial
Luma,3,1,1,none,paid
Nova,2,1,0,error,optout
Echo,7,3,2,none,trial`
function parse(raw){
 const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
 if(lines.shift()!==sample.split('\n')[0]||!lines.length||lines.length>1000)throw Error('请保留模板表头，填写 1–1000 行。')
 const ids=new Set()
 return lines.map((s,i)=>{
  const a=s.split(',').map(x=>x.trim()),[id,d,p,e,issue,status]=a
  const fail=t=>{throw Error('第 '+(i+2)+' 行 · '+t)}
  if(a.length!==6||!/^[a-z0-9][a-z0-9_-]{0,31}$/i.test(id))fail('检查列数和匿名编号')
  if(ids.has(id.toLowerCase()))fail('客户编号重复')
  ids.add(id.toLowerCase())
  if(![d,p,e].every(x=>/^\d{1,5}$/.test(x))||(+e||issue==='error')&&!+p)fail('请填非负整数，有导出记录或报错时项目数须大于零')
  if(!['error','none'].includes(issue)||!['trial','paid','optout'].includes(status))fail('检查 issue 和 status')
  return {id,days:+d,projects:+p,exports:+e,issue,status}
 })
}
function plan(r){
 if(r.status!=='trial')return null
 const kind=r.issue==='error'?'error':!r.days?'expired':r.exports?'value':r.projects?'build':'start'
 const score=(r.days<=2?3:0)+(r.issue==='error'?4:0)+(!r.exports?2:0)
 const [stage,goal,guide,metric,body]=playbooks[kind]
 const facts=[r.days?'剩余 '+r.days+' 天':'已到期',r.projects+' 个项目',r.exports+' 次导出',r.issue==='error'?'有导出报错':'无报错记录']
 return {...r,kind,score,stage,goal,guide,metric,facts,draft:'Hi there,\n\n'+body+'\n\nBest,\nCustomer Success'}
}
function run(raw){
 const rows=parse(raw),list=rows.map(plan).filter(Boolean).sort((a,b)=>b.score-a.score||a.days-b.days||a.id.localeCompare(b.id))
 return {rows,list}
}
if(typeof module!=='undefined')module.exports={playbooks,parse,run,sample}
