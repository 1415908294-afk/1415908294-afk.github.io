const localMode=document.documentElement.dataset.local==='true'
const $=id=>document.getElementById(id)
if(localMode)$('mode').textContent='本机服务 · 仅确认生成时调用 DeepSeek'
let raw=sample,data=run(raw),current=data.list[0],demo=true
const status=x=>x.result?'已复盘':x.approved?'已审核':'待审核'
function render(){
 const {rows,list}=data
 $('source').textContent=demo?'模拟数据':'本次导入'
 $('stats').innerHTML=[['待审核',list.filter(x=>!x.approved).length],['高优先级 · 5 分起',list.filter(x=>x.score>=5).length],['已审核（含复盘）',list.filter(x=>x.approved).length],['已复盘',list.filter(x=>x.result).length]].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')
 $('trace').textContent='✓ 校验 '+rows.length+' 条　→　排除 '+(rows.length-list.length)+' 条已付费或拒联记录　→　为 '+list.length+' 位客户匹配手册并起草'
 const view=list.filter(x=>!$('filter').value||status(x)===$('filter').value)
 if(!view.includes(current))current=view[0]
 $('queue').replaceChildren()
 for(const x of view){
  const b=document.createElement('button')
  b.className=current===x?'selected':''
  b.innerHTML='<span><b>'+x.id+'</b><em>'+x.stage+' · '+x.facts[0]+'</em></span><span><b class="'+(x.score>=5?'hot':'')+'">'+x.score+' 分</b><em>'+status(x)+'</em></span>'
  b.onclick=()=>{current=x;render();if(innerWidth<780)$('detail').scrollIntoView({behavior:'smooth'})}
  $('queue').append(b)
 }
 const x=current
 if(!x){$('detail').textContent='当前筛选下没有需要处理的客户。';return}
 $('detail').innerHTML=`<div class="row"><h2>${x.id} · ${x.goal}</h2><span class="pill">${status(x)}</span></div>
 <p>${x.facts.join('　 /　 ')}</p>
 <div class="pair"><div><small>01　优先级依据</small><h3>${x.score} 分 · ${x.score>=5?'优先处理':'常规跟进'}</h3>剩余 ≤ 2 天 +${x.days<=2?3:0}　报错 +${x.issue==='error'?4:0}　未导出 +${x.exports?0:2}</div>
 <div><small>02　操作手册 / ${x.kind.toUpperCase()}</small><h3>${x.stage}</h3>${x.guide}</div></div>
 <div class="row"><b>英文跟进草稿</b><button id="model">${localMode?'DeepSeek 生成对照稿':'如何启用 DeepSeek？'}</button></div>
 <textarea id="draft" rows="7" aria-label="英文跟进草稿"></textarea>
 <p id="quality" class="check"></p>
 <div class="actions"><button class="primary" id="approve">审核通过</button><button id="copy">复制已审核文本</button><span id="notice" role="status"></span></div>
 <details><summary>查看 Agent 的执行记录</summary>校验匿名编号 → 核对 trial 状态 → 根据导出、报错和剩余天数选择 ${x.kind} → 读取对应手册 → ${x.ai?x.ai.trace.join(" → ")+" → 采用模型草稿":"套用英文模板"}。优先级分数仅供排序。</details>
 <hr><b>复盘目标 · ${x.metric}</b><input id="outcome" maxlength="180" placeholder="跟进后填写实际结果，勿填个人信息" aria-label="复盘结果"><button id="save">记录结果</button>`
 const note=t=>$('notice').textContent=t
 $('draft').value=x.draft
 $('model').onclick=()=>compareDraft(x)
 const check=()=>{
  const warnings=[]
  if(/https?:|www\.|\S+@\S+/i.test(x.draft))warnings.push('链接或邮箱')
  if(/guarantee|refund|discount|free upgrade|extend your trial|\$\d/i.test(x.draft))warnings.push('费用或权益承诺')
  if(!x.draft.includes('?'))warnings.push('缺少明确提问')
  if(x.draft.trim().split(/\s+/).length>100)warnings.push('超过 100 词')
  $('quality').textContent=(x.ai?'DeepSeek · '+x.ai.calls+' 次请求 · '+x.ai.tokens+' tokens':'规则模板')+(x.edited?' · 已编辑':'')+' ｜ '+(warnings.length?'请复核 '+warnings.join('、'):'基础检查通过，需人工审核')
  $('quality').classList.toggle('warn',!!warnings.length)
 }
 check()
 $('outcome').value=x.pending??x.result??''
 $('outcome').oninput=e=>x.pending=e.target.value
 $('draft').oninput=e=>{x.draft=e.target.value;x.edited=true;check();if(x.approved){x.approved=false;x.previous=x.result||x.previous;x.result='';$('filter').value='';const pos=e.target.selectionStart;render();$('draft').focus();$('draft').setSelectionRange(pos,pos)}note('待审核')}
 $('approve').onclick=()=>{if(!x.draft.trim())return note('草稿不能为空');x.approved=true;$('filter').value='';render();note('已通过，未发送')}
 $('copy').onclick=async()=>{if(!x.approved)return note('请先审核');try{await navigator.clipboard.writeText(x.draft);note('已复制')}catch{$('draft').select();note('请按 Ctrl+C')}}
 $('save').onclick=()=>{if(!x.approved||!$('outcome').value.trim()){alert('请先审核并填写结果');return}x.result=$('outcome').value.trim();$('filter').value='';render()}
}
$('filter').onchange=render
$('go').onclick=()=>{
 const next=run(raw)
 next.list.forEach((x,i)=>Object.assign(x,data.list[i]))
 data=next;current=data.list.find(x=>!x.approved)||data.list[0];$('filter').value='';render()
 $('trace').textContent+='　·　已重新运行并保留编辑 '+new Date().toLocaleTimeString()
}
function modal(t,body){$('title').textContent=t;$('content').innerHTML=body;$('modal').showModal()}
$('close').onclick=()=>$('modal').close()
function download(name,body){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}))
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('help').onclick=()=>modal('操作手册',`<p>先看 Northstar，核对报错记录和优先级。修改英文草稿，审核通过后可手动复制。填写复盘结果，导出记录。演示时请使用模拟数据。</p>
 <p>有报错先处理故障，随后依次判断是否到期、是否已导出、是否建立项目。同分时先看剩余天数，再按编号排序。排除已付费和拒绝联系的客户。</p>
 <p>分数是工作规则，不能预测续费。公开版用本地规则和模板。仓库另有可选的大模型工具调用脚本。</p>`+Object.values(playbooks).map(([k,g,t])=>'<b>'+k+' · '+g+'</b><p>'+t+'</p>').join(''))
$('load').onclick=()=>{
 modal('导入脱敏客户快照',`<p>每客户一行，依次为匿名编号、剩余天数、项目数、累计导出次数、当前问题（error / none）、状态（trial / paid / optout）。0 天表示已到期。仅支持无引号的简单 CSV。</p>
 <button id="template">下载模拟 CSV</button><input id="file" type="file" accept=".csv" aria-label="选择 CSV"><textarea id="csv" rows="9" aria-label="CSV 内容"></textarea><p id="msg"></p>
 <button class="primary" id="import">替换队列并运行</button> <button id="reset">恢复模拟数据</button>`)
 $('template').onclick=()=>download('trial.csv',sample)
 $('csv').value=raw
 $('file').onchange=async e=>{const f=e.target.files[0];if(f)$('csv').value=f.size>200000?'文件过大':await f.text()}
 function replace(s,isDemo){
  try{
   const next=run(s)
   if(data.list.some(x=>x.ai||x.approved||x.pending||x.draft!==plan(x).draft)&&!confirm('替换将清除本轮修改和复盘，确认继续？'))return
   raw=s;demo=isDemo;data=next;current=next.list[0];$('filter').value='';render();$('modal').close()
  }catch(e){$('msg').textContent=e.message}
 }
 $('import').onclick=()=>replace($('csv').value,$('csv').value.trim()===sample)
 $('reset').onclick=()=>replace(sample,true)
}
$('report').onclick=()=>{
 const text=s=>String(s).replace(/^/gm,'    ')
 const lines=data.list.map(x=>['## '+x.id+' · '+status(x),x.facts.join(' / ')+' · '+x.score+' 分',x.goal+' → '+x.metric,x.ai?'DeepSeek · '+x.ai.calls+' 次请求 · '+x.ai.tokens+' tokens':'规则模板',x.approved?text(x.draft):'未审核，省略草稿',text(x.result||'尚无结果'),x.previous?text('历史结果 '+x.previous):''].join('\n\n'))
 download('TrialPilot.md',['# TrialPilot · '+(demo?'模拟数据':'导入数据'),new Date().toISOString(),'已审核不代表已发送。',...lines].join('\n\n'))
}
render()

function compareDraft(x){
 if(!localMode){
  modal('启用 DeepSeek',`<p>公开演示使用规则模板。安装 Node.js 24 后，下载项目并进入 trialpilot 目录，双击 Start-DeepSeek.cmd，在本机终端输入密钥即可打开模型版。</p><p>密钥无需粘贴到网页。模型版可以对比两份草稿，查看工具调用和用量，采用后需重新审核。</p><a href="https://github.com/1415908294-afk/1415908294-afk.github.io/tree/main/trialpilot" target="_blank" rel="noopener">查看安装说明 ↗</a>`)
  return
 }
 modal('生成英文对照稿',`<p>仅向 DeepSeek 发送以下行为摘要、单条记录的阶段统计及对应手册。不会发送客户编号、现有草稿或复盘备注。一次生成可能产生多次付费请求。</p><div class="panel">${x.facts.join(' · ')}<br>${x.guide}</div>
 <p id="progress" role="status"></p><button id="confirmAI" class="primary">确认生成</button><div id="compare" hidden><b>当前稿</b><pre id="oldText"></pre><b>DeepSeek 建议</b><pre id="suggestion"></pre><button id="useAI" class="primary">采用并重新审核</button> <button id="keep">保留当前稿</button></div>`)
 const start=$('confirmAI'),progress=$('progress')
 start.onclick=async()=>{
  start.disabled=true
  progress.textContent='正在核对事实和查阅手册…'
  const raw=sample.split('\n')[0]+'\n'+['Trial',x.days,x.projects,x.exports,x.issue,x.status].join(',')
  try{
   const res=await fetch('/api/draft',{method:'POST',headers:{'Content-Type':'application/json','X-TrialPilot':'review'},body:JSON.stringify({raw})})
   const r=await res.json()
   if(!res.ok)throw Error(r.error||'生成失败')
   if(!start.isConnected||!$('modal').open)return
   start.hidden=true
   progress.textContent=r.trace.join(' → ')+' · '+r.usage.calls+' 次请求 · '+r.usage.tokens+' tokens'
   $('oldText').textContent=x.draft
   $('suggestion').textContent=r.draft
   $('compare').hidden=false
   $('keep').onclick=()=>$('modal').close()
   $('useAI').onclick=()=>{
    x.ai={...r.usage,trace:r.trace};x.edited=false;x.draft=r.draft
    x.previous=x.result||x.previous;x.result='';x.approved=false
    $('filter').value='';$('modal').close();render()
   }
  }catch(e){progress.textContent=e.message+'，已保留当前稿。';start.disabled=false}
 }
}
