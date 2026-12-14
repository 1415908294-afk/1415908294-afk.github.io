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
