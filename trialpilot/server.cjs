const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {generate,deepseek}=require('./agent.cjs')
const {parse}=require('./engine.js')
const routes=new Map([['/','index.html'],['/index.html','index.html'],['/app.js','app.js'],['/engine.js','engine.js'],['/style.css','style.css']])
const errors={'NO_KEY':'请通过本机启动器配置密钥','Model HTTP 401':'认证失败，请核对官方 API 密钥','Model HTTP 402':'账户余额不足','Model HTTP 429':'服务繁忙或达到限额，请稍后再试','Model HTTP 400':'模型未接受请求，请检查接口配置'}
function server(key,request=fetch){
 let busy=false
 return http.createServer(async(req,res)=>{
  const host='127.0.0.1:'+req.socket.localPort
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  function send(code,obj){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))}
  if(req.headers.host!==host)return send(403,{})
  if(req.method==='GET'&&routes.has(req.url)){
   const file=routes.get(req.url)
   const type={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(file)]
   let content=fs.readFileSync(path.join(__dirname,file),'utf8')
   if(file==='index.html')content=content.replace('<html lang="zh-CN">','<html lang="zh-CN" data-local="true">')
   res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(content)
  }
  if(req.url!=='/api/draft'||req.method!=='POST')return send(404,{})
  if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'||req.headers['x-trialpilot']!=='review')return send(403,{})
  if(busy)return send(409,{error:'请等待上一次生成完成'})
  let raw
  try{
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>1024)throw Error()}
   raw=JSON.parse(body).raw
   const rows=parse(raw)
   if(rows.length!==1||rows[0].status!=='trial'||rows[0].id!=='Trial')throw Error()
  }catch{return send(400,{error:'仅支持单条匿名试用记录'})}
  busy=true
  try{
   const client=deepseek(key,request)
   const {draft,trace}=await generate(raw,client.ask)
   send(200,{draft,trace,usage:client.usage})
  }catch(e){send(502,{error:errors[e.message]||(e.name==='TimeoutError'?'请求超时':'模型未完成，请检查网络或工具响应')})}
  finally{busy=false}
 })
}
async function verify(key,request=fetch){
 if(!key?.trim())throw Error('NO_KEY')
 const r=await request('https://api.deepseek.com/models',{
  headers:{Authorization:'Bearer '+key.trim()},redirect:'error',signal:AbortSignal.timeout(15000)
 })
 if(!r.ok)throw Error('Model HTTP '+r.status)
 const models=(await r.json()).data
 if(!Array.isArray(models)||!models.some(m=>m.id==='deepseek-flash'))throw Error('NO_FLASH')
}
module.exports={server,verify}
if(require.main===module){
 const port=8936
 const key=process.env.DEEPSEEK_API_KEY?.trim()
 if(!key){console.error('Missing DEEPSEEK_API_KEY');process.exit(1)}
 delete process.env.DEEPSEEK_API_KEY
 const app=server(key)
 app.on('error',()=>{console.error('Cannot start on port 8936. Close the old instance first.');process.exitCode=1})
 async function start(){
 if(process.argv.includes('--verify')){
  console.log('正在检查 DeepSeek 模型列表，不生成内容…')
  try{await verify(key)}
  catch(e){
   console.error(errors[e.message]||(e.message==='NO_FLASH'?'未找到 deepseek-flash，请核对可用模型。':'无法读取模型列表，请检查网络及服务状态。'))
   process.exitCode=1
   return
  }
  console.log('模型列表检查通过。请使用模拟客户测试生成。')
 }
 app.listen(port,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+port
  console.log('TrialPilot '+url+'  |  Ctrl+C to stop')
  if(process.argv.includes('--open')&&process.platform==='win32')require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url])
 })
 }
 start()
}
