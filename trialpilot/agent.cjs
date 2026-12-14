// Local-only runner. The model sees aggregate counts and a single anonymized record.
const {DatabaseSync}=require('node:sqlite')
const {readFileSync}=require('node:fs')
const {run,sample}=require('./engine.js')
function prepare(raw){
 const {list}=run(raw)
 const db=new DatabaseSync(':memory:')
 db.exec('CREATE TABLE queue (id TEXT PRIMARY KEY,stage TEXT,score INTEGER,days INTEGER)')
 const insert=db.prepare('INSERT INTO queue VALUES(?,?,?,?)')
 for(const x of list)insert.run(x.id,x.stage,x.score,x.days)
 const summary=db.prepare('SELECT stage,count(*) AS customers,sum(score>=5) AS urgent FROM queue GROUP BY stage ORDER BY urgent DESC,stage').all()
 db.close()
 return {summary,top:list[0]}
}
async function generate(raw,ask){
 const {summary,top}=prepare(raw)
 if(!top)return {summary,message:'No eligible trial'}
 const tools={
  inspect_trial:['Inspect top eligible trial facts without identity.',{facts:top.facts,goal:top.goal}],
  read_playbook:['Retrieve the relevant playbook and outcome target.',{guide:top.guide,target:top.metric}]
 }
 const messages=[{role:'system',content:'Draft one short English customer success email for the first eligible trial. Call inspect_trial and read_playbook before drafting. No names, links, price, upgrade promises or claims that an action was taken. Return only an unsent email.'},{role:'user',content:JSON.stringify(summary)}]
 const trace=[]
 for(let step=0;step<4;step++){
  const remaining=Object.keys(tools).filter(k=>!trace.includes(k))
  const opts=remaining.length?{tools:remaining.map(name=>({type:'function',function:{name,description:tools[name][0],parameters:{type:'object',properties:{},additionalProperties:false}}})),tool_choice:'required'}:{}
  const msg=await ask({messages,...opts})
  if(!msg||msg.role!=='assistant')throw Error('Invalid assistant response')
  if(!msg.tool_calls?.length){
   if(remaining.length||typeof msg.content!=='string'||!msg.content.trim()||msg.content.length>1600)throw Error('Incomplete evidence or invalid draft')
   return {summary,id:top.id,trace,draft:msg.content,review:'Human approval required. Nothing sent.'}
  }
  messages.push(msg)
  for(const call of msg.tool_calls){
   const key=call.function.name
   if(!remaining.includes(key)||trace.includes(key)||!/^\s*\{\s*\}\s*$/.test(call.function.arguments)||!call.id)throw Error('Unexpected tool call')
   trace.push(key)
   messages.push({role:'tool',tool_call_id:call.id,content:JSON.stringify(tools[key][1])})
  }
 }
 throw Error('Step limit')
}
function deepseek(key,request=fetch){
 const usage={calls:0,tokens:0}
 async function ask(payload){
  if(!key?.trim())throw Error('NO_KEY')
  const response=await request('https://api.deepseek.com/chat/completions',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+key.trim()},
   body:JSON.stringify({...payload,model:'deepseek-flash',thinking:{type:'disabled'},max_tokens:480,stream:false})
  })
  if(!response.ok)throw Error('Model HTTP '+response.status)
  const data=await response.json()
  usage.calls++
  usage.tokens+=Number(data.usage?.total_tokens)||0
  const choice=data.choices?.[0]
  if(!['tool_calls','stop'].includes(choice?.finish_reason))throw Error('Incomplete response')
  if(JSON.stringify(choice.message||{}).includes(key.trim()))throw Error('Unexpected content')
  return choice.message
 }
 return {ask,usage}
}
async function ask(payload){
 const {MODEL_URL,MODEL_KEY,MODEL_NAME}=process.env
 if(process.env.DEEPSEEK_API_KEY)return deepseek(process.env.DEEPSEEK_API_KEY).ask(payload)
 if(!MODEL_URL||!MODEL_NAME||!MODEL_KEY)throw Error('Set MODEL_URL, MODEL_NAME and MODEL_KEY locally')
 if(new URL(MODEL_URL).protocol!=='https:')throw Error('HTTPS required')
 const r=await fetch(MODEL_URL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+MODEL_KEY},body:JSON.stringify({model:MODEL_NAME,...payload})})
 if(!r.ok)throw Error('Model HTTP '+r.status)
 return (await r.json()).choices?.[0]?.message
}
module.exports={prepare,generate,deepseek}
if(require.main===module){
 const file=process.argv.slice(2).find(s=>s.endsWith('.csv'))
 const data=file?readFileSync(file,'utf8'):sample
 if(process.argv.includes('--model'))generate(data,ask).then(console.log).catch(e=>{console.error(e.message);process.exitCode=1})
 else console.log(prepare(data))
}
