const test=require('node:test'),assert=require('node:assert/strict')
const {run,sample}=require('./engine.js'),{generate,prepare}=require('./agent.cjs')
const {list}=run(sample)
test('gate before ranking',()=>{assert.equal(list.length,8);assert.ok(list.every(x=>x.status==='trial'));assert.equal(list[0].score,9);assert.equal(list[0].id,'Northstar')})
test('reject duplicate, malformed, invalid status and impossible counts',()=>{
 for(const bad of ['nova,1,1,0,error,trial','<b>,1,1,0,error,trial','A,2,2,2,none,other','A,0,0,3,none,paid','A,-1,2,0,none,trial'])assert.throws(()=>run(sample+'\n'+bad))
})
test('all playbooks reachable',()=>assert.equal(new Set(list.map(x=>x.kind)).size,5))
test('SQL counts only eligible records',()=>assert.equal(prepare(sample).summary.reduce((a,x)=>a+x.customers,0),8))
test('no model call for excluded records',async()=>assert.equal((await generate(sample.split('\n')[0]+'\nTest,1,1,0,error,optout',()=>assert.fail())).message,'No eligible trial'))
const call=name=>({role:'assistant',tool_calls:[{id:name,type:'function',function:{name,arguments:'{}'}}]})
test('mock model retrieves both tools without identifiers',async()=>{
 const r=await generate(sample,async p=>{assert.doesNotMatch(JSON.stringify(p),/Northstar|Nova/);return p.tools?call(p.tools.at(-1).function.name):{role:'assistant',content:'Hello!'}})
 assert.deepEqual(r.trace,['read_playbook','inspect_trial']);assert.equal(r.draft,'Hello!')
})
test('reject invented action or unsupported draft',async()=>{
 await assert.rejects(generate(sample,async()=>call('send_mail')))
 await assert.rejects(generate(sample,async()=>({role:'assistant',content:'Hi'})))
})

const {server}=require('./server.cjs')
test('preflight uses official models endpoint and handles authentication and model errors',async()=>{
 const {verify}=require('./server.cjs')
 await verify('mock',async(url,options)=>{
  assert.equal(url,'https://api.deepseek.com/models')
  assert.equal(options.redirect,'error')
  assert.equal(options.headers.Authorization,'Bearer mock')
  return Response.json({data:[{id:'deepseek-flash'}]})
 })
 await assert.rejects(verify('mock',async()=>new Response('',{status:401})),/HTTP 401/)
 await assert.rejects(verify('mock',async()=>Response.json({data:[]})),/NO_FLASH/)
})
async function withServer(mock,check){
 const app=server('fixture-secret-not-for-use',mock)
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
 const origin='http://127.0.0.1:'+app.address().port
 const post=(record,from=origin)=>fetch(origin+'/api/draft',{method:'POST',headers:{'Content-Type':'application/json','X-TrialPilot':'review',Origin:from},body:JSON.stringify({raw:sample.split('\n')[0]+'\n'+record})})
 try{await check(post,origin)}finally{app.close()}
}
test('local server rejects wrong origins, identifiers and opt outs',async()=>{
 await withServer(()=>assert.fail(),async(post,origin)=>{
  assert.equal((await post('Trial,1,1,0,error,trial','https://example.org')).status,403)
  assert.equal((await post('Trial,1,1,0,error,optout')).status,400)
  assert.equal((await post('Orbit,1,1,0,error,trial')).status,400)
  assert.equal((await fetch(origin+'/agent.cjs')).status,404)
  const html=await (await fetch(origin)).text()
  assert.match(html,/data-local/);assert.doesNotMatch(html,/fixture-secret/)
 })
})
test('DeepSeek adapter enforces tool evidence, redaction and usage counters',async()=>{
 const mock=async(url,r)=>{
  assert.equal(url,'https://api.deepseek.com/chat/completions')
  assert.equal(r.redirect,'error')
  const p=JSON.parse(r.body)
  assert.equal(p.model,'deepseek-flash');assert.equal(p.thinking.type,'disabled')
  assert.doesNotMatch(r.body,/fixture-secret|Northstar/)
  const message=p.tools?call(p.tools[0].function.name):{role:'assistant',content:'What file type did you try?'}
  return Response.json({choices:[{finish_reason:p.tools?'tool_calls':'stop',message}],usage:{total_tokens:100}})
 }
 await withServer(mock,async post=>{
  const res=await post('Trial,1,1,0,error,trial')
  assert.equal(res.status,200)
  const data=await res.json();assert.equal(data.usage.tokens,300);assert.equal(data.trace.length,2)
 })
})
test('provider authentication failure is sanitized',async()=>{
 await withServer(async()=>new Response('fixture-secret',{status:401}),async post=>{
  const res=await post('Trial,1,1,0,error,trial')
  assert.equal(res.status,502);const s=await res.text();assert.match(s,/认证失败/);assert.doesNotMatch(s,/fixture-secret/)
 })
})
