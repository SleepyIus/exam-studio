"""Nonclinical ordered-response layouts and conflicting source keys."""
from pathlib import Path
from reportlab.pdfgen import canvas
out=Path(__file__).resolve().parents[1]/'fixtures/ordering.pdf'
c=canvas.Canvas(str(out),pagesize=(612,792),invariant=1);c.setTitle('Ordered-response regression')
def line(text,y,x=44,size=11):c.setFont('Helvetica',size);c.drawString(x,y,text)
def question(n,kind,prompt,choices,y=750):
 line(f'Question {n} | {kind}',y,size=13);line(prompt,y-28)
 for i,choice in enumerate(choices):line(f'{chr(65+i)}. {choice}',y-58-i*27)
question(1,'Ordered response','Place all labels in the requested sequence: red, blue, green.',['Blue','Red','Green'])
line('Sequence: ____ -> ____ -> ____',600)
question(2,'Arrange all steps','Arrange all four labels from shortest to longest.',['Four','One','Three','Two'],500)
line('Sequence: ____________________',325);c.showPage()
line('3. Place all labels in order from smallest to largest.',750,size=13)
for i,t in enumerate(['A. Three','B. One','C. Two']):line(t,715-i*27)
question(4,'Ordered response','Arrange these labels. This document supplies no key.',['Amber','Blue','Green'],580)
question(5,'Ordered response','Place all labels in alphabetical order.',['Blue','Amber','Green'],375);c.showPage()
question(6,'Ordered response','Arrange the printed numbers from smallest to largest.',['Three','One','Two'])
question(7,'Ordered response','Arrange all steps; its supplied sequence is incomplete.',['Prepare','Use','Store'],520)
question(8,'Ordered response','Place all labels in alphabetical order.',['Blue','Amber','Green'],290);c.showPage()
question(9,'Ordered response','Select two of the steps and arrange them.',['Prepare','Use','Store'])
question(10,'Choose one','Which option describes placing steps in order?',['Sequencing','Color naming'],500);c.showPage()
line('Answer key',750,size=16)
for i,t in enumerate(['1 B > A > C','2 B -> D -> C -> A','3 B-C-A','5 A > B > C','7 A > B','8 B > A > C','10 A']):line(t,716-i*28)
c.showPage()
for i,(n,raw,why) in enumerate([(1,'B -> A -> C','Red, blue and green are the requested labels.'),(2,'B > D > C > A','The counts progress from one to four.'),(3,'B, C, A','One, two and three are the requested counts.'),(5,'B > A > C','This detailed key conflicts with the quick key.')]):
 y=750-i*132;line(f'Q{n} | Source explanation',y,size=13);line('Correct response: '+raw,y-26);line(why,y-52)
c.showPage()
line('Review 6 | Ranked steps only',750,size=13)
for i,t in enumerate(['A. Step 3 - Three follows two.','B. Step 1 - One starts the sequence.','C. Step 2 - Two follows one.']):line(t,720-i*27)
line('Q8 | Rank conflict',580,size=13);line('Correct response: B > A > C',554)
for i,t in enumerate(['A. Step 1 - This rank conflicts with the sequence.','B. Step 2 - This rank conflicts too.','C. Step 3 - Green remains last.']):line(t,525-i*27)
line('Q10 | Basic question',400,size=13);line('Answer: A',372);line('Sequencing describes arranging steps.',346)
line('Source registry',230,size=14);line('2. Later unrelated numbered material must not replace question two.',202);c.save()
