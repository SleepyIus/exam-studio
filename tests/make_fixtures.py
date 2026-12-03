"""Synthetic, nonclinical PDF fixtures. Run with Python + ReportLab + pdfplumber."""
from pathlib import Path
import json, shutil
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
import pdfplumber

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'fixtures'
OUT.mkdir(exist_ok=True)
W,H=612,792

def header(c,title,page):
    c.setFillColor(HexColor('#174f43'));c.rect(0,H-72,W,72,fill=1,stroke=0)
    c.setFillColor(HexColor('#ffffff'));c.setFont('Helvetica-Bold',17);c.drawString(42,H-38,title)
    c.setFont('Helvetica',9);c.drawString(42,H-55,'SYNTHETIC SAMPLE | Interface practice, not nursing content')
    c.setFillColor(HexColor('#6a756c'));c.setFont('Helvetica',9);c.drawString(42,22,f'Page {page}')
    c.setFillColor(HexColor('#1d302d'))

def lines(c,text,x,y,width=510,font='Helvetica',size=11):
    c.setFont(font,size)
    for line in simpleSplit(text,font,size,width):c.drawString(x,y,line);y-=17
    return y

def q(c,n,prompt,options,x,y,width=510):
    y=lines(c,f'{n}. {prompt}',x,y,width,'Helvetica-Bold')-8
    for label,text in options:y=lines(c,f'{label}. {text}',x+13,y,width-13)-5
    return y-18

path=OUT/'sample-exam.pdf';c=canvas.Canvas(str(path),pagesize=(W,H));c.setTitle('Sample practice exam')
header(c,'Sample practice exam',1)
y=lines(c,'Use this sample to explore import review and the four supported question types.',42,695)-18
y=q(c,1,'Which file format does this tool use for an exam backup?', [('A','MP3 audio'),('B','JSON data'),('C','JPEG image'),('D','MP4 video')],42,y)
y=q(c,2,'Which actions help preserve your work? Select all that apply.', [('A','Export a backup after making corrections.'),('B','Clear browser storage before exporting.'),('C','Keep a copy of the original practice PDF.'),('D','Close the browser before saving finishes.')],42,y)
y=q(c,3,'Select two even numbers.', [('A','12'),('B','13'),('C','18'),('D','19')],42,y)
y=q(c,4,'Calculate 12 multiplied by 5. Enter a numeric answer.', [],42,y)
c.showPage();header(c,'Sample practice exam',2)
y=q(c,5,'Which screen lets you check extracted questions against the original PDF?', [('A','The results screen only'),('B','The browser settings screen'),('C','The question navigation list'),('D','The import review screen')],42,690)
y=q(c,6,'Which place would you prefer for your next study session? This preference question has no answer key.', [('A','A quiet library'),('B','A study room'),('C','A desk at home'),('D','Another comfortable place')],42,y)
c.showPage();header(c,'Sample practice exam',3)
y=lines(c,'Answer key',42,690,font='Helvetica-Bold',size=16)-15
for text in ['1. B','Rationale: Exam Studio exports a structured JSON backup.','2. A, C','Rationale: A backup and the original PDF help preserve your work.','3. A, C','Rationale: Both 12 and 18 are divisible by 2.','4. 60','Rationale: Multiplying 12 by 5 gives 60.','5. D','Rationale: Import review shows the source beside editable questions.']:
    y=lines(c,text,42,y)-10
c.save();shutil.copy(path,ROOT/'dist/sample-exam.pdf')

c=canvas.Canvas(str(OUT/'two-column.pdf'),pagesize=(W,H));header(c,'Two-column fixture',1)
y=q(c,1,'Which letter comes first?', [('A','A'),('B','B'),('C','C'),('D','D')],35,690,245)
q(c,2,'Which number is the largest?', [('A','1'),('B','2'),('C','3'),('D','4')],35,y,245)
y=q(c,3,'Select all that apply. Choose even numbers.', [('A','2'),('B','3'),('C','4'),('D','5')],325,690,245)
q(c,4,'Calculate 4 plus 6. Enter a numeric answer.',[],325,y,245)
c.showPage();header(c,'Two-column fixture',2)
lines(c,'Answer key',42,690,font='Helvetica-Bold')
for i,t in enumerate(['1. A','2. D','3. A, C','4. 10']):lines(c,t,42,650-i*30)
c.save()

c=canvas.Canvas(str(OUT/'page-break.pdf'),pagesize=(W,H));header(c,'Page boundary fixture',1)
lines(c,'1. Which option contains the continued sentence?',42,140,font='Helvetica-Bold')
lines(c,'A. This answer begins here and continues',55,105)
c.showPage();header(c,'Page boundary fixture',2)
lines(c,'on the following page without losing text.',55,690)
lines(c,'B. A short alternative.',55,660)
lines(c,'C. Another alternative.',55,630)
lines(c,'D. The final alternative.',55,600)
lines(c,'Correct answer: A',42,560)
lines(c,'Rationale: The first choice spans both pages.',42,535)
c.save()

c=canvas.Canvas(str(OUT/'inline-choices.pdf'),pagesize=(W,H));header(c,'Inline options fixture',1)
lines(c,'1. Which number is even?',42,690,font='Helvetica-Bold')
lines(c,'A. 1  B. 2  C. 3  D. 5',55,660)
lines(c,'Correct answer: B',42,625)
c.save()

c=canvas.Canvas(str(OUT/'answer-key.pdf'),pagesize=(W,H));header(c,'Separate answer key fixture',1)
lines(c,'Answer key',42,690,font='Helvetica-Bold')
for i,t in enumerate(['1. A','2. D','3. A, C','4. 10']):lines(c,t,42,650-i*30)
c.save()

# Independent extraction makes actual PDF geometry available to parser unit tests.
for file in OUT.glob('*.pdf'):
    pages=[]
    with pdfplumber.open(file) as pdf:
        for page in pdf.pages:
            items=[{'text':w['text'],'x':w['x0'],'y':w['bottom'],'w':w['x1']-w['x0'],'h':w['bottom']-w['top']} for w in page.extract_words()]
            pages.append({'width':page.width,'height':page.height,'items':items})
    file.with_suffix('.json').write_text(json.dumps(pages))
print('Generated 5 PDF fixtures and independent text-position snapshots.')
