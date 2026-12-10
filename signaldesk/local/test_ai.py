import io,json,unittest
from unittest.mock import patch
import ai_service as a

class Tests(unittest.TestCase):
 def setUp(self):a.CONFIG.update(base_url='https://api.deepseek.com',model='deepseek-chat',key='unit-test-placeholder')
 def result(self,ids=['A']):return {'summary':'测试摘要','findings':[{'title':'问题','detail':'待验证','evidence_ids':ids}],'requirements':[{'title':'建议','scenario':'场景','solution':'方案','criteria':'可测试条件','priority':'P1','evidence_ids':ids}],'limitations':['测试材料']}
 def call(self,result):
  payload={'choices':[{'message':{'content':json.dumps(result)},'finish_reason':'stop'}],'usage':{'total_tokens':12},'model':'test'}
  with patch('urllib.request.OpenerDirector.open',return_value=io.BytesIO(json.dumps(payload).encode())):
   return a.analyze([{'id':'A','text':'测试','kind':'演示数据'}],'需求分析')
 def test_valid(self):self.assertEqual(self.call(self.result())['usage']['total_tokens'],12)
 def test_bad_citation(self):
  with self.assertRaisesRegex(ValueError,'无效证据'):self.call(self.result(['FAKE']))
 def test_missing_key(self):
  a.CONFIG['key']=''
  with self.assertRaisesRegex(ValueError,'密钥'):a.analyze([{'id':'A'}],'需求分析')
 def test_incomplete(self):
  with self.assertRaisesRegex(ValueError,'结构'):self.call({'summary':'x','limitations':[]})
 def test_config_secret_not_returned(self):
  a.configure({'base_url':'https://api.deepseek.com','model':'test','key':'private-unit-test'})
  self.assertNotIn('key',a.status());self.assertNotIn('private-unit-test',str(a.status()))
 def test_http_rejected(self):
  with self.assertRaisesRegex(ValueError,'HTTPS'):a.configure({'base_url':'http://example.com','model':'test','key':'test'})

if __name__=='__main__':unittest.main()
