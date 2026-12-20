import sys, json, xml.etree.ElementTree as ET
W='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
def para(p):
    runs=[]
    for r in p.iter(W+'r'):
        t=''.join(x.text or '' for x in r.iter(W+'t'))
        if not t: continue
        rp=r.find(W+'rPr'); b=i=False
        if rp is not None:
            bb=rp.find(W+'b'); ii=rp.find(W+'i')
            b=bb is not None and bb.get(W+'val') not in ('0','false')
            i=ii is not None and ii.get(W+'val') not in ('0','false')
        runs.append([t,b,i])
    return runs
out=open(sys.argv[2],'w'); n=0
for ev,el in ET.iterparse(sys.argv[1],events=('end',)):
    if el.tag==W+'tr':
        cells=[]
        for tc in el.findall(W+'tc'):
            cells.append([para(p) for p in tc.findall(W+'p')])
        out.write(json.dumps(cells,ensure_ascii=False)+'\n'); n+=1
        el.clear()
print(n)
