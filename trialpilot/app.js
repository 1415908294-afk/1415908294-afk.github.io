const localMode=document.documentElement.dataset.local==='true'
const $=id=>document.getElementById(id)
const paths={
 inbox:'M4 4h16l2 11v5H2v-5L4 4ZM2 14h6l2 3h4l2-3h6',
 chart:'M4 20V10m8 10V4m8 16v-7',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 1-1 1-1 2m0 3h.01',
 settings:'M4 6h6m4 0h6M4 12h11m4 0h1M4 18h1m4 0h11M14 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M9 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 down:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',upload:'M12 15V3M7 8l5-5 5 5M4 16v4h16v-4',plus:'M4 12h16M12 4v16',close:'M6 6l12 12M18 6 6 18',
 sort:'M7 20V4L3 8m14-4v16l4-4',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',next:'M9 6l6 6-6 6',arrow:'M6 9l6 6 6-6',check:'M4 12l5 5L20 6',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',flag:'M5 21V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0',
 users:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-4 8-4t8 4v2M17 4q6 4 0 8m3 4q3 1 2 5',
 calendar:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18M8 15l3 3 5-5',
 spark:'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6',
 edit:'m4 16 13-13 4 4L8 20l-5 1 1-5Zm10-10 4 4',
 copy:'M8 8h13v13H8zM4 16H3V3h13v1',
 mail:'M2 5h20v14H2ZM2 6l10 8L22 6',dot:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0m-14 0 3 3 5-6'
}
const icon=(k,s=17)=>'<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)))
$('lens').innerHTML=icon('search')
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
let timer
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2400)}
function modal(t,body){$('title').textContent=t;$('content').innerHTML=body;if(!$('modal').open)$('modal').showModal()}
$('close').onclick=()=>$('modal').close()
function download(name,body){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}))
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const tableHead=sample.split('\n')[0],rowText=r=>[r.id,r.days,r.projects,r.exports,r.issue,r.status].join(',')
const serialize=rows=>[tableHead,...rows.map(rowText)].join('\n')
const empty=()=>({rows:[],list:[]})
const key='trialpilot-v2',saved=k=>{try{return JSON.parse(localStorage.getItem(key+k))}catch{return null}}
let demo=true,data=run(sample),current=data.list[0],tab=0,byDate=false,review=false,remember=!!saved('real'),pageSize=50
const events=x=>x.logs||[]
const log=(x,label,note='')=>{x.logs=[{label,note,time:new Date().toLocaleString('zh-CN',{hour12:false})},...events(x)].slice(0,50)}
const status=x=>x.result?'已复盘':x.approved?'已审核':'待审核'
const due=x=>x.due&&x.due<=today()
const savedFields=['draft','approved','edited','result','pending','pendingStatus','pendingDate','logs','due','outcome','ai','style']
function persist(){
 const keep=demo||remember
 try{
  if(keep)localStorage.setItem(key+(demo?'demo':'real'),JSON.stringify({raw:serialize(data.rows),active:current?.id,notes:data.list.map(x=>[x.id,Object.fromEntries(savedFields.map(k=>[k,x[k]]))])}))
  localStorage.setItem(key+'last',JSON.stringify(demo||!keep?'demo':'real'))
  $('sync').innerHTML=icon(keep?'dot':'clock',15)+(keep?'本机已保存':'仅本次会话')
 }catch{$('sync').textContent='保存失败，请导出'}
}
function restore(isDemo){
 const snap=saved(isDemo?'demo':'real')
 try{
  data=snap?(snap.raw===tableHead?empty():run(snap.raw)):(isDemo?run(sample):empty())
  const notes=new Map(snap?.notes||[])
  for(const x of data.list){
   const old=notes.get(x.id)
   if(old)for(const k of savedFields)if(old[k]!==undefined)x[k]=old[k]
   if(x.due&&!/^\d{4}-\d\d-\d\d$/.test(x.due))x.due=''
  }
  current=data.list.find(x=>x.id===snap?.active)||data.list[0]
  demo=isDemo
 }catch{toast('未能恢复本机记录');data=isDemo?run(sample):empty();demo=isDemo;current=data.list[0]}
}
restore(saved('last')!=='real')
function clearFilters(){$('q').value='';$('filter').value='';$('segment').value='';pageSize=50}
function showHome(){review=false;clearFilters();tab=0;render()}
function avatar(x){return '<span class="avatar '+['violet','blue','orange','green'][x.id.charCodeAt(0)%4]+'">'+x.id.slice(0,2).toUpperCase()+'</span>'}
function tag(x){return '<span class="tag '+(x.score>=5?'hot':x.score>=3?'med':'low')+'">'+(x.score>=5?'高':x.score>=3?'中':'低')+'优先级</span>'}
function summary(){
 const list=data.list
 $('source').innerHTML=(demo?'演示空间':'我的工作区')+icon('arrow',14)
 $('mode').textContent=(localMode?'本机版 · DeepSeek 按需调用':'规则版 · 模板起草')+'　·　'+(demo?'模拟数据':'脱敏快照')+'　·　已排除 '+(data.rows.length-list.length)+' 条付费或拒联记录'
 $('pageTitle').textContent=review?'数据复盘':'试用客户跟进'
 $('analytics').classList.toggle('active',review);$('home').classList.toggle('active',!review)
 $('review').hidden=!review;$('workspace').hidden=review
 const cards=[['可跟进客户',list.length,'users','violet'],['高优先级',list.filter(x=>x.score>=5).length,'flag','orange'],['待审核草稿',list.filter(x=>!x.approved).length,'mail','blue'],['到期复访',list.filter(due).length,'calendar','green']]
 $('stats').innerHTML=cards.map(([name,value,i,color])=>'<button class="metric"><span class="'+color+'">'+icon(i,23)+'</span><div><div class="muted">'+name+'</div><b>'+value+'</b></div><em>'+icon('next')+'</em></button>').join('')
 Array.from($('stats').children).forEach((b,i)=>b.onclick=()=>{
  clearFilters();review=false;tab=0
  if(i===2)$('filter').value='待审核'
  $('segment').value=['','urgent','','due'][i]
  current=null;render();$('queue').scrollTop=0
 })
}
function visible(){
 const q=$('q').value.trim().toLowerCase(),f=$('filter').value,s=$('segment').value
 const a=data.list.filter(x=>(!f||status(x)===f)&&(x.id+' '+x.stage).toLowerCase().includes(q)&&(!s||({urgent:x.score>=5,due:due(x),error:x.issue==='error',none:!x.exports})[s]))
 return byDate?a.sort((a,b)=>(a.due||'z').localeCompare(b.due||'z')||a.days-b.days):a
}
function queue(){
 const view=visible()
 if(!view.includes(current)){current=view[0];tab=0}
 pageSize=Math.max(pageSize,view.indexOf(current)+1)
 $('count').textContent=view.length+' / '+data.list.length
 $('queue').innerHTML=view.slice(0,pageSize).map(x=>`<button class="person ${x===current?'selected':''}" aria-pressed="${x===current}">${avatar(x)}<span class="info"><b>${x.id}</b><em>${x.stage} · ${x.due?(due(x)?'需复访':esc(x.due.slice(5))+' 复访'):x.facts[0]}</em></span><span class="tail">${tag(x)}<em>${status(x)}</em></span></button>`).join('')||'<div class="empty">暂无匹配客户<button id="unfilter">'+(data.list.length?'清除筛选':'新增客户')+'</button></div>'
 if($('unfilter'))$('unfilter').onclick=()=>data.list.length?showHome():edit()
 $('queue').querySelectorAll('.person').forEach((b,i)=>b.onclick=()=>{current=view[i];tab=0;render();if(innerWidth<=840)$('detail').scrollIntoView()})
 if(view.length>pageSize){$('queue').insertAdjacentHTML('beforeend','<button id="more">继续加载</button>');$('more').onclick=()=>{pageSize+=50;queue()}}
}
function render(){
 summary()
 if(review){analytics();return}
 queue();persist()
 const x=current
 if(!x){$('detail').innerHTML='<div class="empty">这里会显示客户信息与跟进建议。<br>请调整筛选条件，或通过右上方添加客户。</div>';return}
 $('detail').innerHTML=`<div class="client row"><div class="line">${avatar(x)}<h2>${x.id}</h2>${tag(x)}<span class="badge">${status(x)}</span></div><button id="edit" class="quiet">${icon('edit')}编辑资料</button></div>
 <div class="facts">${['试用剩余','项目数量','成功导出','当前问题'].map((k,i)=>'<div><em>'+k+'</em><b class="'+((i===0&&x.days<=2||i===3&&x.issue==='error')?'red':'')+'">'+[x.days?x.days+' 天':'已到期',x.projects+' 个',x.exports+' 次',x.issue==='error'?'导出报错':'无报错'][i]+'</b></div>').join('')}</div>
 <div class="advice"><div class="row"><h3>${icon('spark',19)}跟进建议 · ${x.goal}</h3><button class="quiet" id="why">评分依据 · ${x.score} 分 ${icon('next',14)}</button></div><p>${x.guide}</p></div>
 <div class="tabs">${['英文草稿','记录跟进','历史记录 '+events(x).length].map((k,i)=>'<button class="'+(tab===i?'active':'')+'">'+k+'</button>').join('')}</div><div id="pane"></div>`
 $('edit').onclick=()=>edit(x)
 $('why').onclick=()=>modal('优先级与执行记录','<p>报错 +'+(x.issue==='error'?4:0)+'　剩余不超过 2 天 +'+(x.days<=2?3:0)+'　未成功导出 +'+(!x.exports?2:0)+'</p><p>合计 '+x.score+' 分。5 分起为高优先级，3–4 分为中优先级。分数只用于排序。</p><div class="panel">检查试用状态 → 匹配「'+x.stage+'」手册 → '+(x.ai?'核对事实与手册，采用 DeepSeek 草稿':'用规则模板起草')+' → '+status(x)+'</div><p>核验目标　'+x.metric+'</p>')
 document.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>{tab=i;render()})
 if(tab===0)compose(x)
 if(tab===1)follow(x)
 if(tab===2)$('pane').innerHTML=events(x).map(e=>'<div class="entry"><b>'+esc(e.label)+'</b>'+esc(e.note)+'<small>'+esc(e.time)+'</small></div>').join('')||'<div class="empty">暂无跟进记录。审核草稿或保存跟进后可在此查看。</div>'
}
function revoke(x){
 if(x.approved)log(x,'草稿已变更，撤销审核')
 x.approved=false;x.result='';x.outcome='';x.pending='';delete x.pendingDate;delete x.pendingStatus
}
function compose(x){
 $('pane').innerHTML=`<div class="row tools"><div class="line"><select id="tone" aria-label="草稿模板"><option value="default">标准邮件</option><option value="short">简短私信</option><option value="reply">二次跟进</option></select><button id="rewrite">${icon('edit',14)}重新起草</button></div><button id="model">${icon('spark',15)}${localMode?'DeepSeek 对照稿':'DeepSeek 本机版'}</button></div>
 <textarea id="draft" rows="7" maxlength="3500" aria-label="英文草稿"></textarea><p class="muted" id="quality"></p>
 <div class="row bottom"><button class="quiet" id="next">下一位待审核 ${icon('next')}</button><div class="line"><button id="copy">${icon('copy')}复制草稿</button><button class="primary" id="approve"></button></div></div>`
 $('model').onclick=()=>compareDraft(x)
 $('tone').value=x.style||'default'
 $('draft').value=x.draft
 const check=()=>{
  const warnings=[]
  if(/https?:|www\.|\S+@\S+/i.test(x.draft))warnings.push('链接或邮箱')
  if(/guarantee|refund|discount|free upgrade|extend your trial|\$\d/i.test(x.draft))warnings.push('费用或权益承诺')
  if(!x.draft.includes('?'))warnings.push('缺少明确提问')
  const words=x.draft.trim().split(/\s+/).filter(Boolean).length
  if(words>100)warnings.push('超过 100 词')
  $('quality').textContent=words+' 词  ·  '+(x.ai?'DeepSeek · '+x.ai.calls+' 次请求 · '+x.ai.tokens+' tokens':'规则模板')+(x.edited?' · 已编辑':'')+'　'+(warnings.length?'请复核 '+warnings.join('、'):'基础检查通过 · '+(x.approved?'已审核，未自动发送':'审核后可复制'))
  $('quality').classList.toggle('warn',!!warnings.length)
  $('approve').innerHTML=icon(x.approved?'calendar':'check')+(x.approved?'记录跟进':'审核通过')
  $('approve').disabled=!words;$('copy').disabled=!x.approved
 }
 check()
 $('draft').oninput=e=>{
  const was=x.approved
  x.draft=e.target.value;x.edited=true
  if(was){revoke(x);$('filter').value='';document.querySelector('#detail .badge').textContent='待审核';summary();queue();document.querySelectorAll('.tabs button')[2].textContent='历史记录 '+events(x).length}
  check();persist()
 }
 $('rewrite').onclick=()=>{
  if((x.edited||x.ai||x.approved)&&!confirm('重新起草将替换当前文本，并需要重新审核。继续吗？'))return
  revoke(x);x.edited=false;x.ai=null;x.style=$('tone').value
  const body=playbooks[x.kind][4]
  x.draft=x.style==='short'?'Hi! '+body.split('?')[0]+'?':x.style==='reply'?'Hi there,\n\nJust checking in about your video project. '+body+'\n\nBest,\nCustomer Success':plan(x).draft
  log(x,'重新起草',$('tone').selectedOptions[0].textContent);$('filter').value='';render()
 }
 $('approve').onclick=()=>{
  if(x.approved){tab=1;render();return}
  x.approved=true;log(x,'审核通过 · 未自动发送',x.draft)
  $('filter').value='';render();toast('已审核，可复制到你的沟通工具')
 }
 $('copy').onclick=async()=>{if(!x.approved)return;try{await navigator.clipboard.writeText(x.draft);toast('已复制，未自动发送')}catch{$('draft').select();toast('请按 Ctrl+C')}}
 $('next').onclick=()=>{
  const l=visible(),i=l.indexOf(x)
  const target=l.slice(i+1).concat(l.slice(0,i)).find(a=>!a.approved)
  if(!target)return toast('当前筛选下没有其他待审核客户')
  current=target;render();$('queue').scrollTop=$('queue').querySelector('.selected').getBoundingClientRect().top-$('queue').getBoundingClientRect().top+$('queue').scrollTop-35
 }
}
function follow(x){
 $('pane').innerHTML=`<p class="muted sub">核验目标 · ${x.metric}</p><form id="logForm"><div class="fields"><label>跟进结果<select id="result"><option>等待回复</option><option>已联系</option><option>问题已解决</option><option>需要协助</option><option>完成首次导出</option></select></label><label>下次复访（可选）<input type="date" id="due"></label></div><label>跟进备注<textarea id="outcome" rows="3" maxlength="600" placeholder="写下客户反馈与下一步，请勿填写个人信息" required></textarea></label>
 <div class="row"><em>${x.approved?'保存后将加入历史记录':'请先审核英文草稿，再记录跟进'}</em><button class="primary" id="save" ${x.approved?'':'disabled'}>保存记录</button></div></form>`
 $('due').value=x.pendingDate??x.due??''
 $('result').value=x.pendingStatus||'等待回复'
 $('outcome').value=x.pending||''
 $('outcome').oninput=e=>{x.pending=e.target.value;persist()}
 $('due').onchange=e=>{x.pendingDate=e.target.value;persist()}
 $('result').onchange=e=>{x.pendingStatus=e.target.value;persist()}
 $('logForm').onsubmit=e=>{
  e.preventDefault()
  if(!x.approved||!$('outcome').value.trim())return toast('请审核并填写跟进备注')
  x.result=$('outcome').value.trim();x.due=$('due').value;x.outcome=$('result').value
  delete x.pendingStatus;delete x.pendingDate;x.pending=''
  log(x,x.outcome,x.result+(x.due?'\n下次复访 '+x.due:''))
  clearFilters();tab=2;render();toast('跟进记录已保存')
 }
}
function applyRows(rows,selected){
 const next=rows.length?run(serialize(rows)):empty()
 const old=new Map(data.list.map(x=>[x.id.toLowerCase(),x]))
 for(const x of next.list){
  const prev=old.get(x.id.toLowerCase())
  if(!prev){log(x,'客户加入队列',x.stage);continue}
  if(rowText(prev)===rowText(x)){Object.assign(x,prev);continue}
  x.logs=events(prev);x.due=prev.due
  log(x,'快照变更，草稿重新生成',prev.facts.join(' / ')+' → '+x.facts.join(' / '))
 }
 data=next;current=next.list.find(x=>x.id===selected)||next.list[0]
 $('modal').close();showHome()
}
function edit(x){
 const r=x||{id:'',days:7,projects:0,exports:0,issue:'none',status:'trial'}
 modal(x?'编辑客户资料':'新增客户',`<p class="muted">${demo?'当前为演示空间，真实试用请切换至「我的工作区」。':'仅填写脱敏编号，避免使用个人信息。'}</p>
 <form id="editor"><div class="fields"><label>客户编号<input required id="cid" maxlength="32" placeholder="例如 Studio-05" value="${r.id}" ${x?'readonly':''}></label>${[['days','剩余天数'],['projects','项目数量'],['exports','成功导出次数']].map(([k,v])=>'<label>'+v+'<input type="number" required min="0" max="99999" id="'+k+'" value="'+r[k]+'"></label>').join('')}
 <label>导出问题<select id="issue"><option value="none">无报错</option><option value="error">导出报错</option></select></label><label>客户状态<select id="state"><option value="trial">试用中</option><option value="paid">已付费</option><option value="optout">拒绝联系</option></select></label></div>
 <p class="muted">编号仅支持字母、数字、下划线和连字符，以字母或数字开头。0 天表示已到期。</p><p id="msg"></p>
 <div class="row">${x?'<button type="button" class="danger" id="remove">删除客户</button>':''}<button class="primary">保存并分析</button></div></form>`)
 $('issue').value=r.issue
 if(x)$('remove').onclick=()=>{if(confirm('删除该客户和全部跟进历史？'))applyRows(data.rows.filter(t=>t.id!==r.id))}
 $('editor').onsubmit=e=>{
  e.preventDefault()
  try{
   const vals=['cid','days','projects','exports','issue','state'].map(k=>$(k).value.trim())
   if(!/^[a-z0-9][a-z0-9_-]{0,31}$/i.test(vals[0]))throw Error('请检查编号格式')
   const row=parse(tableHead+'\n'+vals.join(','))[0]
   const rows=x?data.rows.map(a=>a.id===x.id?row:a):[...data.rows,row]
   parse(serialize(rows))
   if(x&&rowText(x)!==rowText(row)&&!confirm(row.status==='trial'?'资料变更将重新起草，已保存的跟进历史会保留。继续吗？':'将移出队列并清除关联草稿和跟进记录，继续吗？'))return
   applyRows(rows,row.id);toast(row.status==='trial'?'客户资料已更新':'已从队列排除')
  }catch(err){$('msg').textContent=err.message}
 }
}
function importCSV(){
 modal('导入客户快照',`<p>当前为${demo?'演示空间':'我的工作区'}，请使用脱敏编号。每行依次为编号、剩余天数、项目数、导出次数、问题（error / none）、状态（trial / paid / optout）。</p>
 <button id="template">下载模板</button><input id="file" type="file" accept=".csv" aria-label="选择 CSV"><textarea id="csv" rows="6" placeholder="或粘贴含表头的 CSV"></textarea>
 <select id="merge"><option value="merge">按编号更新，保留未出现的客户</option><option value="replace">仅保留本次表格中的客户</option></select><p id="msg"></p><p class="panel" id="preview"></p><button class="primary" id="import">确认导入</button>`)
 $('template').onclick=()=>download('trial.csv',sample)
 $('csv').value=tableHead+'\n'
 let rows
 function preview(){
  $('msg').textContent='';$('import').disabled=true;rows=null
  $('preview').textContent='选择 CSV 或粘贴表格后预览。相同编号且资料未变的记录会保留审核和历史。'
  if($('csv').value.trim()===tableHead)return
  try{
   const incoming=parse($('csv').value)
   const dict=new Map(data.rows.map(x=>[x.id.toLowerCase(),x]))
   const updates=incoming.filter(r=>dict.has(r.id.toLowerCase())).length
   for(const r of incoming)dict.set(r.id.toLowerCase(),r)
   rows=$('merge').value==='merge'?[...dict.values()]:incoming
   const next=run(serialize(rows))
   const active=new Map(next.list.map(x=>[x.id.toLowerCase(),x]))
   const removed=data.list.filter(x=>!active.has(x.id.toLowerCase())).length
   const changed=data.list.filter(x=>active.has(x.id.toLowerCase())&&rowText(x)!==rowText(active.get(x.id.toLowerCase()))).length
   $('preview').textContent='新增 '+(incoming.length-updates)+' · 匹配 '+updates+' · 导入后可跟进 '+next.list.length+' 位。将重写 '+changed+' 份草稿，移除 '+removed+' 位客户及其历史。'
   $('import').disabled=false
  }catch(e){rows=null;$('msg').textContent=e.message}
 }
 $('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('csv').value=f.size>200000?'文件过大':await f.text();preview()}
 $('csv').oninput=preview;$('merge').onchange=preview
 $('import').onclick=()=>{if(rows&&confirm($('preview').textContent+' 确认执行？')){applyRows(rows,current?.id);toast('已导入并重新分析')}}
 preview()
}
function settings(){
 modal('工作区与保存',`<p>演示空间和个人工作区相互独立。演示进度保存在当前浏览器。个人记录默认仅在本次页面有效。</p>
 <div class="line"><button id="demo" ${demo?'disabled':''}>演示空间</button><button id="real" ${!demo?'disabled':''}>我的工作区</button></div>
 ${demo?'':'<p><label><input type="checkbox" id="remember">在此浏览器保存我的脱敏数据和草稿</label></p><p class="muted">仅在私人设备上启用。数据不加密，清除站点数据会丢失，其他设备无法同步。</p>'}
 <hr><p>客户状态与剩余天数来自最近一次快照，请定期更新。复访日期按设备本地日期判断。</p><button id="reset" class="danger">${demo?'重置演示进度':'清空我的工作区'}</button>`)
 if(!demo){
  $('remember').checked=remember
  $('remember').onchange=e=>{
   if(!e.target.checked){if(!confirm('删除已保存的个人记录，仅保留本次会话？')){e.target.checked=true;return}localStorage.removeItem(key+'real')}
   remember=e.target.checked;persist()
  }
 }
 function change(next){
  if(!demo&&!remember&&data.rows.length&&!confirm('个人工作区未启用保存。切换后会丢失记录，继续吗？'))return
  persist();restore(next);$('modal').close();showHome()
 }
 $('demo').onclick=()=>change(true);$('real').onclick=()=>change(false)
 $('reset').onclick=()=>{
  if(!confirm('将清空当前空间的所有编辑和历史。确认吗？'))return
  localStorage.removeItem(key+(demo?'demo':'real'))
  restore(demo);$('modal').close();showHome()
 }
}
function analytics(){
 const l=data.list,n=l.length
 const panel=(title,values)=>'<section><h2>'+title+'</h2>'+values.map(([name,count])=>'<div class="sub"><div class="row">'+name+'<b>'+count+' 人</b></div><progress value="'+count+'" max="'+(n||1)+'"></progress></div>').join('')+'</section>'
 $('review').innerHTML=panel('客户阶段',Object.values(playbooks).map(([s])=>[s,l.filter(x=>x.stage===s).length]))+
 panel('当前处理进度',['待审核','已审核','已复盘'].map(s=>[s,l.filter(x=>status(x)===s).length]))+
 panel('最近一次跟进结果',['等待回复','已联系','问题已解决','需要协助','完成首次导出'].map(s=>[s,l.filter(x=>x.outcome===s).length]))+
 '<section><h2>复访日程</h2><p class="muted sub">按复访日期排序，点击进入跟进记录。</p>'+ (l.filter(x=>x.due).sort((a,b)=>a.due.localeCompare(b.due)).map(x=>'<button class="person" data-customer="'+x.id+'">'+avatar(x)+'<span class="info">'+x.id+'</span><span class="'+(due(x)?'red':'muted')+'">'+esc(x.due)+'</span></button>').join('')||'<p class="empty">暂未安排复访</p>')+'</section><p class="muted">按当前队列的 '+n+' 位客户统计。结果由人工记录，不代表实际付费转化。</p>'
 $('review').querySelectorAll('button').forEach(b=>b.onclick=()=>{current=l.find(x=>x.id===b.dataset.customer);clearFilters();review=false;tab=1;render();$('detail').scrollIntoView()})
}
function exportReport(){
 const items=review?data.list:visible()
 modal('导出工作记录',`<p>导出${demo?'模拟数据':'个人记录'} · ${review?'全部客户':'当前筛选'} ${items.length} 人。报告包含已审核文本与历史备注，请妥善保管。CSV 仅包含可跟进客户的六列原始快照。</p><div class="line"><button id="md" class="primary">下载跟进报告 .md</button><button id="sheet">下载快照 .csv</button></div>`)
 const text=s=>String(s).replace(/^/gm,'    ')
 $('md').onclick=()=>{
  const lines=items.map(x=>['## '+x.id+' · '+status(x),x.facts.join(' / ')+' · '+x.score+' 分',x.goal+' → '+x.metric,x.ai?'DeepSeek · '+x.ai.calls+' 次请求 · '+x.ai.tokens+' tokens':'规则模板',x.approved?text(x.draft):'未审核，省略草稿','复访 '+(x.due||'未安排'),...events(x).filter(e=>!e.label.startsWith('审核通过')).map(e=>text(e.time+' '+e.label+' '+e.note))].join('\n\n'))
  download('TrialPilot-'+today()+'.md',['# TrialPilot · '+(demo?'模拟数据':'个人记录'),today(),'已审核不代表已发送。',...lines].join('\n\n'))
 }
 $('sheet').onclick=()=>download('TrialPilot-'+today()+'.csv','\uFEFF'+serialize(items))
}
$('report').onclick=exportReport
$('home').onclick=showHome
$('analytics').onclick=()=>{review=true;render()}
$('source').onclick=$('settings').onclick=settings
$('load').onclick=importCSV
$('add').onclick=()=>edit()
$('sort').onclick=()=>{byDate=!byDate;$('sort').innerHTML=icon('sort')+(byDate?'复访日期':'优先级');queue();$('queue').scrollTop=0}
$('q').oninput=$('filter').onchange=$('segment').onchange=()=>{pageSize=50;tab=0;render();$('queue').scrollTop=0}
$('help').onclick=()=>modal('操作手册',`<p>选择「我的工作区」添加匿名客户或导入 CSV。评分由报错、剩余天数与是否导出组成，优先处理报错。付费和拒联客户不进入队列。</p><p>选中客户，切换模板后点重新起草。核对后审核，复制到外部沟通工具。此处不会自动发信。记录结果和下次复访日期，在数据复盘页查看日程。每位客户保留最近 50 条历史。</p><p>演示空间本机保存，个人空间可在设置中开启保存。请勿填写真实身份、邮箱或密钥。</p>`+Object.values(playbooks).map(([k,g,t])=>'<b>'+k+' · '+g+'</b><p>'+t+'</p>').join(''))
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
    revoke(x);log(x,'采用 DeepSeek 对照稿')
    $('filter').value='';$('modal').close();render()
   }
  }catch(e){progress.textContent=e.message+'，已保留当前稿。';start.disabled=false}
 }
}

let day=today()
setInterval(()=>{if(day!==today()){day=today();summary();if(review)analytics();else if($('segment').value==='due')render();else queue()}},60000)
window.addEventListener('beforeunload',e=>{if(!demo&&!remember&&data.rows.length){e.preventDefault();e.returnValue=''}})
