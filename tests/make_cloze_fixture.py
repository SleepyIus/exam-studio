"""Reproducible nonclinical PDF for cloze/drop-down imports."""
from pathlib import Path
from reportlab.pdfgen import canvas
out=Path(__file__).resolve().parents[1]/'fixtures/cloze.pdf'
c=canvas.Canvas(str(out),pagesize=(612,792),invariant=1);c.setTitle('Cloze synthetic regression')
def line(text,y,x=44,size=11):c.setFont('Helvetica',size);c.drawString(x,y,text)
def head(n,t,y=750):line(f'Question {n} | {t}',y,size=13)
def bank(n,choices,y,x=44):
 line(f'Blank {n}',y,x)
 for i,t in enumerate(choices):line(f'{chr(65+i)}. {t}',y-25*(i+1),x)
head(1,'CLOZE - one selection per blank');line('The blue label is a [1]. The triangle has [2] sides.',725)
bank(1,['color','shape','number'],690);bank(2,['two','three','four'],570)
head(2,'Drop-down',420);line('Complete this statement: Green is a [1].',395);bank(1,['color','shape'],360);c.showPage()
head(3,'Drop-down / cloze adaptation');line('Complete both statements using one choice from each bank.',722)
line('Blank 1: The first letter of blue is _____.',690);line('A. B',662);line('B. G',637)
line('Blank 2: The first letter of green is',590);line('_____',568);line('A. B',540);line('B. G',515);c.showPage()
head(4,'Two-blank cloze');line('Pick the requested words: a color [1] and a shape [2].',724)
for x,n,choices in [(44,1,['Blue','Triangle','Square']),(330,2,['Red','Triangle','Green'])]:
 line(f'Blank {n}',680,x);line('Select 1',655,x)
 for i,t in enumerate(choices):line(f'{chr(65+i)}. {t}',625-i*25,x)
head(5,'Choose one',450);line('Choose the final label.',425);line('A. Final',400);line('B. Initial',375);c.showPage()
head(6,'CLOZE - one selection per blank');line('The color is [1] and the shape is [2].',724);bank(1,['Blue','Red'],690)
head(7,'CLOZE - one selection per blank',500);line('This question has no key. Choose a color [1].',474);bank(1,['Blue','Red'],440)
head(8,'CLOZE - one selection per blank',280);line('This question has conflicting keys. Choose [1].',254);bank(1,['Blue','Red'],220);c.showPage()
line('Answer key and rationales',750,size=16)
for i,t in enumerate(['1 1:A; 2:B','2 1:A','3 Drop-down / cloze Blank 1: A; Blank 2: B','4 A / B','5 A','8 1:A']):line(t,716-i*28)
c.showPage()
for i,(n,key,why) in enumerate([(1,'1:A; 2:B','Blue is a color and a triangle has three sides.'),(2,'1:A','Green is a color.'),(3,'Blank 1: A; Blank 2: B','The requested initials are B and G.'),(4,'A / B','Blue and triangle match the requested categories.'),(8,'1:B','This source key conflicts with the quick key.')]):
 y=750-i*130;head(n,'Cloze',y);line('Correct response: '+key,y-26);line(why,y-52)
line('Source registry',75,size=12);line('This appendix must stay outside explanations.',55);c.save()
