import csv, io, json, sqlite3, uuid, os, time
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import ai_service

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get('SIGNALDESK_DB', str(ROOT / 'workspace.sqlite3')))
STATES = ['待分析', '待验证', '开发中', '已验收']

def connect():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    c.execute('PRAGMA foreign_keys=ON')
    return c

def init():
    with connect() as c:
        c.executescript('''CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,name TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS feedback(id TEXT PRIMARY KEY,project TEXT REFERENCES projects(id),text TEXT,source TEXT,kind TEXT,impact INTEGER,review TEXT,created REAL);
        CREATE TABLE IF NOT EXISTS requirements(id TEXT PRIMARY KEY,project TEXT REFERENCES projects(id),title TEXT,scenario TEXT,solution TEXT,criteria TEXT,result TEXT,status TEXT,owner TEXT,priority TEXT,evidence TEXT,updated REAL);
        CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY,req TEXT,action TEXT,created REAL);''')
        c.execute('CREATE TABLE IF NOT EXISTS analyses(id TEXT PRIMARY KEY,project TEXT,mode TEXT,result TEXT,model TEXT,usage TEXT,created REAL)')
        if not c.execute('SELECT 1 FROM projects').fetchone():
            c.execute('INSERT INTO projects VALUES (?,?)', ('default', '我的产品研究'))

def string(d, key, limit=5000, required=True):
    v = d.get(key, '')
    if not isinstance(v, str) or len(v) > limit or (required and not v.strip()):
        raise ValueError('请检查字段：' + key)
    return v.strip()

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)

    def send(self, data, status=200):
        b = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers(); self.wfile.write(b)

    def do_GET(self):
        if self.path == '/api/ai/status':
            self.send(ai_service.status())
        elif self.path == '/api/state':
            with connect() as c:
                self.send({k:[dict(r) for r in c.execute('SELECT * FROM '+table)] for k,table in [('projects','projects'),('feedback','feedback'),('requirements','requirements'),('history','history'),('analyses','analyses')]})
        elif self.path in ['/', '/index.html', '/app.js', '/style.css']:
            super().do_GET()
        else:
            self.send({'error':'文件不存在'},404)

    def do_POST(self):
        try:
            if self.headers.get('Origin') and self.headers['Origin'] != 'http://'+self.headers.get('Host',''):
                return self.send({'error':'拒绝跨站请求'},403)
            if not self.headers.get('Content-Type','').startswith('application/json'):
                return self.send({'error':'需要JSON请求'},415)
            n = int(self.headers.get('Content-Length',0))
            if n > 2_000_000: raise ValueError('文件超过2MB')
            d = json.loads(self.rfile.read(n))
            if not isinstance(d,dict): raise ValueError('无效请求')
            if self.path == '/api/ai/config':
                ai_service.configure(d);return self.send(ai_service.status())
            if self.path == '/api/ai/analyze':
                project=string(d,'project',100);ids=d.get('ids',[])
                if not isinstance(ids,list) or not 1<=len(ids)<=30:raise ValueError('选择1—30条反馈')
                with connect() as c:
                    rows=[dict(r) for r in c.execute('SELECT * FROM feedback WHERE project=?',(project,)) if r['id'] in ids]
                if len(rows)!=len(set(ids)):raise ValueError('证据不存在或属于其他项目')
                mode=d.get('mode','需求分析');out=ai_service.analyze(rows,mode)
                aid=str(uuid.uuid4())
                with connect() as c:c.execute('INSERT INTO analyses VALUES (?,?,?,?,?,?,?)',(aid,project,mode,json.dumps(out['result'],ensure_ascii=False),out['model'],json.dumps(out['usage']),time.time()))
                return self.send({'id':aid,**out})
            with connect() as c:
                if self.path == '/api/project':
                    name = string(d,'name',80)
                    c.execute('INSERT INTO projects VALUES (?,?)',(str(uuid.uuid4()),name))
                elif self.path in ['/api/feedback','/api/import']:
                    project=string(d,'project',100)
                    if not c.execute('SELECT 1 FROM projects WHERE id=?',(project,)).fetchone(): raise ValueError('项目不存在')
                    rows=d.get('rows') if self.path.endswith('import') else [d]
                    if not isinstance(rows,list) or not 1<=len(rows)<=500: raise ValueError('单次导入1—500条')
                    added=0; skipped=0
                    for r in rows:
                        text=string(r,'text',3000); source=string(r,'source',500); kind=r.get('kind','个人测试')
                        impact=int(r.get('impact',2))
                        if kind not in ['个人测试','公开讨论','访谈记录','演示数据'] or impact not in [1,2,3]: raise ValueError('证据类型或影响程度无效')
                        normalized=''.join(text.split())
                        if any(''.join(x[0].split())==normalized for x in c.execute('SELECT text FROM feedback WHERE project=?',(project,))):
                            skipped+=1;continue
                        c.execute('INSERT INTO feedback VALUES (?,?,?,?,?,?,?,?)',(str(uuid.uuid4()),project,text,source,kind,impact,'待核对',time.time()));added+=1
                    c.commit();return self.send({'ok':True,'added':added,'skipped':skipped})
                elif self.path == '/api/review':
                    review=d.get('review')
                    if review not in ['待核对','支持立项','证据不足']: raise ValueError('审核状态无效')
                    if not c.execute('UPDATE feedback SET review=? WHERE id=?',(review,string(d,'id',100))).rowcount: raise ValueError('反馈不存在')
                elif self.path == '/api/requirement':
                    project=string(d,'project',100); title=string(d,'title',150)
                    values=[string(d,k,5000) for k in ['scenario','solution','criteria']]
                    status=d.get('status','待分析');result=string(d,'result',5000,False)
                    if status not in STATES: raise ValueError('状态无效')
                    if status=='已验收' and not result: raise ValueError('已验收必须填写验证结果')
                    evidence=d.get('evidence',[])
                    if not isinstance(evidence,list) or not evidence or len(evidence)>100: raise ValueError('至少关联一条反馈')
                    for eid in evidence:
                        if not c.execute('SELECT 1 FROM feedback WHERE id=? AND project=?',(eid,project)).fetchone():raise ValueError('证据不存在或来自其他项目')
                    rid=d.get('id') or str(uuid.uuid4())
                    old=c.execute('SELECT * FROM requirements WHERE id=?',(rid,)).fetchone()
                    if old and old['project']!=project:raise ValueError('不允许跨项目修改')
                    owner=string(d,'owner',80,False); priority=d.get('priority','P2')
                    if priority not in ['P0','P1','P2']:raise ValueError('优先级无效')
                    c.execute('INSERT OR REPLACE INTO requirements VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',(rid,project,title,*values,result,status,owner,priority,json.dumps(evidence),time.time()))
                    c.execute('INSERT INTO history(req,action,created) VALUES (?,?,?)',(rid,('创建需求' if not old else old['status']+' → '+status),time.time()))
                else: return self.send({'error':'接口不存在'},404)
            self.send({'ok':True})
        except (ValueError,TypeError,KeyError,sqlite3.IntegrityError) as e:self.send({'error':str(e)},400)
        except Exception:self.send({'error':'服务发生异常，请检查服务端日志'},500)

if __name__=='__main__':
    init()
    port=int(os.environ.get('SIGNALDESK_PORT','8766'))
    print(f'SignalDesk http://127.0.0.1:{port}',flush=True)
    ThreadingHTTPServer(('127.0.0.1',port),Handler).serve_forever()
