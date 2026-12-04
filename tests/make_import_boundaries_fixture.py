"""Synthetic complete PDF for bank boundaries, case updates, and supplied keys."""
from pathlib import Path
from reportlab.pdfgen import canvas
ROOT=Path(__file__).resolve().parents[1]
c=canvas.Canvas(str(ROOT/'fixtures/import-boundaries.pdf'),pagesize=(612,792),invariant=1)
c.setTitle('Import boundaries - synthetic regression')
def text(y,s,x=44,size=11):
 c.setFont('Helvetica',size);c.drawString(x,y,s)
def q(n,label,prompt,y):
 text(y,f'Question {n} | {label}',size=13);text(y-24,prompt)
def choices(y):
 text(y,'A. Blue');text(y-24,'B. Green')
q(1,'Bow-tie','Select the requested labels from each of the three response banks.',710)
for col in range(3):
 for row in range(5):text(640-row*28,f'{chr(65+row)}. Bank {col+1} label {row+1}',44+col*170)
text(450,'Answer: ____')
q(2,'Choose one','A full-width question follows all three banks. Choose the blue label.',410);choices(358)
text(300,'Answer: ____');c.showPage()
q(3,'Select TWO','',710);text(686,'Case 1 | Item 1 of 2');text(660,'Case 1 - Initial assessment')
for y in [640,610,580]:c.line(44,y,560,y)
for x in [44,160,560]:c.line(x,580,x,640)
text(622,'Observation',50);text(622,'The initial label is blue.',166)
text(592,'State',50);text(592,'Initial',166)
text(550,'Select TWO labels from this record.');choices(520);text(472,'C. Red');text(440,'Answer(s): ____');c.showPage()
q(4,'Choose one','',710);text(686,'Case 1 | Item 2 of 2');text(660,'Case 1 - Update')
for y in [640,610,580]:c.line(44,y,560,y)
for x in [44,160,560]:c.line(x,580,x,640)
text(622,'Observation',50);text(622,'The later label is green.',166)
text(592,'State',50);text(592,'Updated',166)
text(550,'Choose the later label.');choices(520);c.showPage()
q(5,'Numeric entry','Enter a whole-number percentage.',710)
text(640,'Answer: ____');q(6,'Choose one','Choose the blue label independently.',580);choices(528);c.showPage()
text(710,'Answer key with rationales',size=16)
for i,s in enumerate(['1 A > B > C','2 A','3 A, C','4 B','5 25 percent','6 A']):text(675-i*25,s)
for i,(num,key,why) in enumerate([(2,'A','Blue is requested.'),(3,'A, C','The supplied pair is blue and red.'),(4,'B','The update supplies green.')]):
 text(475-i*85,f'{num:03d}. Correct answer: {key}');text(450-i*85,why)
c.showPage()
text(710,'Question 5 | Numeric entry',size=13);text(680,'Correct response: 25 percent');text(650,'The source provides 25 percent.')
text(600,'Question 6 | Choose one',size=13);text(570,'Correct response: A');text(540,'A. Correct. Blue is requested.');text(510,'B. Incorrect. Green differs.')
text(440,'Blueprint skills and review tracker',size=14);text(410,'This planning text is outside the final rationale.')
c.save()
