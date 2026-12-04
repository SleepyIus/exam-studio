"""Nonclinical fixtures for highlighting, matrices, unlettered banks and fields."""
from pathlib import Path
from reportlab.pdfgen import canvas
out=Path(__file__).resolve().parents[1]/'fixtures/finish-layouts.pdf'
c=canvas.Canvas(str(out),pagesize=(612,792),invariant=1)
c.setTitle('Final interaction regression')
def line(text,y,x=44,size=11):
 c.setFont('Helvetica',size);c.drawString(x,y,text)
def question(n,kind,prompt,y=750):
 line(f'Question {n} | {kind}',y,size=13);line(prompt,y-28)
def options(items,y):
 for i,t in enumerate(items):line(f'{chr(65+i)}. {t}',y-25*i)
question(1,'Highlight findings','Highlight two color names.')
options(['[ ] Blue','[ ] Triangle','[ ] Red'],690)
question(2,'Highlight findings','Highlight all color names.',500)
options(['Amber','Square','Green'],440)
question(3,'Highlight 3 findings','Highlight two color names.',250)
options(['Blue','Red','Green'],190);c.showPage()
def matrix(n,y,header,columns,rows,mode,open_header=False,filled=False):
 question(n,'Matrix',{4:'Select columns for the blue and green items.',5:'Compare each measurement with its range.',6:'Choose the matching category for each item.',7:'This table contains an already filled circle.'}[n],y)
 line(mode,y-50);top=y-120;xs=[44,304,434,564];heights=[38]*len(rows)
 if not open_header:
  top=y-100;heights=[42]+heights;data=[[header]+columns]+[[f'{i+1}. {r}','',''] for i,r in enumerate(rows)]
 else:
  line(header,top+22,xs[0]+5)
  for i,t in enumerate(columns):line(t,top+22,xs[i+1]+5)
  data=[[f'{i+1}. {r}','',''] for i,r in enumerate(rows)]
 bottom=top-sum(heights)
 for x in xs:c.line(x,top,x,bottom)
 yrow=top
 for r,row in enumerate(data):
  c.line(xs[0],yrow,xs[-1],yrow)
  for col,t in enumerate(row):
   for k,part in enumerate(t.split('\n')):line(part,yrow-15-k*13,xs[col]+5,size=10)
  if open_header:
   for col in [1,2]:c.circle((xs[col]+xs[col+1])/2,yrow-19,4,stroke=1,fill=int(filled and r==0 and col==1))
  elif r:
   for col in [1,2]:line('[ ]',yrow-20,xs[col]+25)
  yrow-=heights[r]
 c.line(xs[0],bottom,xs[-1],bottom)
matrix(4,750,'Finding / action',['A. First wrapped\nheading','B. Second\nheading'],['Blue item','Green item'],'One or more columns may be selected in each row.')
matrix(5,400,'Measurement',['A. Expected','B. Requires follow-up'],['Within range','Above range'],'One column per row.');c.showPage()
matrix(6,750,'Finding',['A. First','B. Second'],['First item','Second item'],'One column per row.',True)
matrix(7,400,'Finding',['A. First','B. Second'],['First item','Second item'],'One column per row.',True,True);c.showPage()
question(8,'Bow-tie','Select the condition, two immediate actions, and two parameters to monitor.')
banks=[('Most likely condition - select 1',['Blue display','Red display']),('Immediate actions - select 2',['Read blue','Read green','Read red']),('Parameters to monitor - select 2',['Blue count','Green count','Red count'])]
y=685
for heading,choices in banks:
 line(heading,y,size=12);y-=26
 for t in choices:line('[ ] '+t,y);y-=26
 y-=25
c.showPage()
question(9,'Written response','Update the GTPAL record using the supplied practice values.')
line('Response: G___ T___ P___ A___ L___',690)
question(10,'Written response','Enter the printed practice date in MM/DD/YYYY.',510)
line('Answer: _______________',450)
question(11,'Written response','Enter the frequency in minutes and duration in whole seconds.',270)
line('Response: _______________',210);c.showPage()
line('Answer key',750,size=16)
for i,t in enumerate(['1 A,C','2 A,C','4 1:A,B; 2:B','5 1:Expected; 2:Follow-up','9 G3 T1 P1 A1 L2','10 07/27/2027','11 Frequency 3.5 minutes; duration 70 seconds']):line(t,710-i*30)
c.showPage()
line('Q8 | Supplied bank explanations',750,size=14);line('Why: These are the printed nonclinical practice selections.',720)
y=680
for heading,choices in banks:
 line(heading+' - explanation',y,size=12);y-=28
 for i,t in enumerate(choices):
  correct=i==0 if len(choices)==2 else i<2
  line(t+(': Correct: ' if correct else ': Incorrect: ')+'explicitly supplied.',y);y-=26
 y-=20
line('Source registry',230,size=13);line('8. Unrelated appendix material.',200);c.save()
