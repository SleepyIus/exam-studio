"""Generate the nonclinical matrix setup demo, with a separate source-key page."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
ROOT=Path(__file__).resolve().parents[1]
c=canvas.Canvas(str(ROOT/'dist/matrix-sample.pdf'),pagesize=(612,792),invariant=1)
c.setTitle('Matrix practice - synthetic demo')
def line(text,y,bold=False):
    c.setFont('Helvetica-Bold' if bold else 'Helvetica',11);c.drawString(42,y,text)
def table(headers,rows,y):
    widths=[90]+[135]*(len(headers)-1);x=42
    c.setFont('Helvetica-Bold',10)
    for i,text in enumerate(headers):
        c.setFillColor(HexColor('#eef2f4'));c.rect(x,y-30,widths[i],30,fill=1,stroke=1);c.setFillColor(HexColor('#25313a'));c.drawString(x+10,y-19,text);x+=widths[i]
    for j,row in enumerate(rows):
        x=42;c.setFont('Helvetica',11)
        for i,width in enumerate(widths):
            c.rect(x,y-60-j*30,width,30,fill=0,stroke=1)
            if i==0:c.drawString(x+10,y-49-j*30,row)
            else:c.circle(x+width/2,y-45-j*30,5,stroke=1,fill=0)
            x+=width
line('MATRIX PRACTICE - SYNTHETIC DEMO',744,True)
line('These rows are preconfigured in the demo. Imported PDF tables need manual setup.',720)
line('1. Classify each number as odd or even.',670,True)
line('Select one answer in each row.',648)
table(['Number','Odd','Even'],['3','4'],625)
line('2. Select every property that applies to each number.',470,True)
line('Select all that apply in each row.',448)
table(['Number','Positive','Even','Odd'],['2','5'],425)
line('Answer key on page 2. This sample contains no clinical content.',62)
c.showPage()
line('SOURCE ANSWER KEY - SYNTHETIC DEMO',744,True)
for text,y in [('Question 1',690),('Row 3: Odd',662),('Row 4: Even',638),('Question 2',580),('Row 2: Positive, Even',552),('Row 5: Positive, Odd',528)]:line(text,y)
line('Check every matrix row and key before confirming the demo questions.',460)
c.save()
