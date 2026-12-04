"""Reproducible nonclinical fixtures for PDF grids and a matching exam file."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
import hashlib,json
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'fixtures'
pdf=OUT/'matrix-import.pdf'
c=canvas.Canvas(str(pdf),pagesize=(612,792),invariant=1)
c.setTitle('Synthetic matrix import')
def text(t,y,x=42,bold=False):
    c.setFont('Helvetica-Bold' if bold else 'Helvetica',11);c.drawString(x,y,t)
def grid(headers,rows,y):
    xs=[42,250,380,490][:len(headers)]
    for x,label in zip(xs,headers):text(label,y,x,True)
    for j,row in enumerate(rows):
        for x,label in zip(xs,row):text(label,y-28*(j+1),x)
text('SYNTHETIC MATRIX IMPORT',748,bold=True)
text('Question 1 | Matrix',700,bold=True)
text('Classify each number. Select one answer in each row.',675)
for i,t in enumerate(['Row | Odd | Even','3 | [ ] | [ ]','4 | [ ] | [ ]']):text(t,640-i*28)
text('Question 2 | Matrix',500,bold=True)
text('Select all that apply in each row.',475)
grid(['Row','Positive','Even','Odd'],[['2','[ ]','[ ]','[ ]'],['5','[ ]','[ ]','[ ]']],440)
text('Question 3 | Matrix',290,bold=True)
text('Select one answer in each row.',265)
for i,t in enumerate(['Row | Odd | Even','3 | X | [ ]','4 | [ ] | [ ]']):text(t,230-i*28)
c.showPage()
text('Answer key',740,bold=True)
for i,t in enumerate(['Question 1 matrix key: 3 => Odd','Question 1 matrix key: 4 => Even','Question 2 matrix key: 2 => Positive; Even','Question 2 matrix key: 5 => Positive; Odd']):text(t,700-i*28)
c.save()
linked={"format":"exam-studio-exam","version":1,"title":"Linked source - synthetic QA","sourcePdf":{"name":pdf.name,"sha256":hashlib.sha256(pdf.read_bytes()).hexdigest()},"instructions":"Use the supplied source for this synthetic exercise.","contexts":[{"id":"initial","title":"Initial information","text":"This is the first-stage information."},{"id":"later","title":"Later update","text":"This information belongs only to question 2."}],"questions":[{"id":"q1","type":"matrix","prompt":"Classify each number.","matrix":{"mode":"single","columns":[{"id":"odd","text":"Odd"},{"id":"even","text":"Even"}],"rows":[{"id":"r1","text":"3"},{"id":"r2","text":"4"}]},"key":{"r1":["odd"],"r2":["even"]},"contextIds":["initial"],"source":{"pages":[1],"reference":"Synthetic matrix source, question 1"},"exhibits":[{"page":1,"title":"Question 1 source grid","rect":[0.06,0.18,0.85,0.16]}]},{"id":"q2","type":"single","prompt":"Which study location do you prefer?","choices":[{"id":"A","text":"Library"},{"id":"B","text":"Home"}],"contextIds":["initial","later"],"key":None}]}
(OUT/'linked.exam.json').write_text(json.dumps(linked,indent=2)+'\n')
bad=json.loads(json.dumps(linked));bad['sourcePdf'].pop('sha256');bad['questions'][0]['source']['pages']=[3];bad['title']='Out-of-range source - synthetic QA';(OUT/'out-of-range.exam.json').write_text(json.dumps(bad,indent=2)+'\n')
bad=json.loads((ROOT/'dist/example.exam.json').read_text());bad['questions'][0]['keyConfirmed']=True;(OUT/'invalid.exam.json').write_text(json.dumps(bad,indent=2)+'\n')
print('Created matrix PDF and three synthetic exam-file fixtures.')
