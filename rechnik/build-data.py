from pathlib import Path
import csv,json
p=Path(__file__).resolve().parent
def read(n):
 with (p/n).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f,delimiter='\t'))
data={'registry':read('register.tsv'),'ranges':read('reference.tsv'),'dictionary':read('rechnik.tsv'),'aliases':read('aliases.tsv')}
(p/'data.js').write_text('window.MCasePublicReferenceData = '+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';\n',encoding='utf-8')
print({k:len(v) for k,v in data.items()})
