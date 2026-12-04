"""Separate validation family: four columns, filled borders and rotated crop."""
from pathlib import Path
from io import BytesIO
from reportlab.pdfgen import canvas
from pypdf import PdfReader,PdfWriter
from pypdf.generic import RectangleObject
root=Path(__file__).resolve().parents[1];b=BytesIO();c=canvas.Canvas(b,pagesize=(612,792),invariant=1)
def text(s,x,y,size=10):c.setFont('Courier',size);c.drawString(x,y,s)
text('FOUR COLUMN VALIDATION',22,755,17)
for col in range(4):
 for row in range(2):
  n=col*2+row+1;x=22+col*146;y=700-row*230
  for j,s in enumerate([f'{n}. Pick label {n}.','A. Amber option','B. Blue option','C. Copper option']):text(s,x,y-j*24)
c.showPage()
def matrix(n,y,mode=True,circle=False):
 text(f'Question {n} | Matrix',45,y,12)
 text('Choose one answer for each row.' if mode else 'Classify the listed words.',45,y-25)
 xs=[45,240,380,530];ys=[y-45,y-80,y-115,y-150]
 for yy in ys:c.rect(xs[0],yy-.4,xs[-1]-xs[0],.8,stroke=0,fill=1)
 for x in xs:c.rect(x-.4,ys[-1],.8,ys[0]-ys[-1],stroke=0,fill=1)
 for j,s in enumerate(['Row','Warm','Cool']):text(s,xs[j]+8,ys[0]-22)
 text('Red',53,ys[1]-22);text('Blue',53,ys[2]-22)
 if circle:c.circle(290,ys[1]-19,5,stroke=1,fill=0)
matrix(9,730);matrix(10,495,False);matrix(11,260,True,True)
c.showPage();text('Answer key',45,740,17)
for n in range(1,9):text(f'{n}. B',45,710-n*30)
text('Question 9 matrix key: Red => Warm',45,400);text('Question 9 matrix key: Blue => Cool',45,370)
c.save();w=PdfWriter();w.clone_document_from_reader(PdfReader(b));w.pages[1].rotate(90);w.pages[1].cropbox=RectangleObject([15,20,590,775]);w.write(root/'fixtures/layout-holdout.pdf')
print('Created separate three-page validation PDF.')
