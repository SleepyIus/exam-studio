"""Nonclinical linked-decision/bow-tie PDF regression source."""
from reportlab.pdfgen import canvas
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'fixtures/response-groups.pdf'
c=canvas.Canvas(str(p),pagesize=(612,792),invariant=1)
c.setTitle('Response groups - synthetic layout tests')
def line(text,y,x=44,size=11):
 c.setFont('Helvetica',size);c.drawString(x,y,text)
def heading(n,t,y=750):line(f'Question {n} | {t}',y,size=13)
def bank(title,mode,opts,y,x=44,prefix=''):
 line(f'{title} - {mode}',y,x)
 for i,t in enumerate(opts):line(f'[ ] {prefix+str(i+1) if prefix else chr(65+i)}. {t}',y-22*(i+1),x)
 return y-22*(len(opts)+2)
heading(1,'Linked decisions');line('Choose a color, then its first letter.',724)
y=bank('First decision','choose 1',['Blue','Green','Red'],695)
bank('Second decision','choose 1',['B','G'],y)
heading(2,'Linked multiple response',420);line('Choose the cool colors, then the number selected.',394)
y=bank('First decision','choose all that apply',['Blue','Green','Red'],365)
bank('Second decision','choose 1',['Two','Three'],y);c.showPage()
heading(3,'Bow-tie');line('Choose two labels in the side banks and one in the center.',722)
for x,title,n,opts in [(44,'Actions to take',2,['Read the blue label','Read the green label','Discard the red label']), (220,'Most likely condition',1,['Blue and green','Red only','No labels']), (396,'Parameters to monitor',2,['Blue label count','Green label count','Red label count'])]:
 line(title,680,x);line(f'Select {n}',660,x)
 for i,t in enumerate(opts):line(f'{chr(65+i)}. {t}',632-i*30,x,size=10)
 line('Selection: ____',515,x)
heading(4,'Choose one',450);line('Which label follows the three banks?',425);line('A. Final',400);line('B. Initial',378);c.showPage()
heading(5,'Bow-tie');line('Choose the condition, two actions, and two monitoring targets.',722)
y=bank('Likely condition','select 1',['Color sorting','Number sorting','No sorting'],690,prefix='C')
y=bank('Care components','select 2',['Read labels','Group colors','Ignore labels'],y,prefix='I')
bank('Monitoring targets','select 2',['Blue count','Green count','Blank count'],y,prefix='M');c.showPage()
heading(6,'Bow-tie');line('Match the label groups below.',722)
for x,title,n,opts in [(44,'Immediate nursing actions',2,['Read blue','Read green','Read red']), (220,'Best-supported current condition',1,['Two colors','One color','No color']), (396,'Immediate response measures',2,['Blue count','Green count','Red count'])]:
 line(title,680,x,size=9);line(f'(Select {n})',660,x)
 for i,t in enumerate(opts):line(f'{chr(65+i)}. [ ] {t}',632-i*28,x,size=10)
line('Record actions, condition, and monitoring choices separately.',500,size=10);c.showPage()
heading(7,'Linked decisions');line('This question has no supplied key.',724)
y=bank('First decision','choose 1',['Blue','Green'],695);bank('Second decision','choose 1',['First','Second'],y)
heading(8,'Bow-tie',440);line('These banks lack selection instructions.',414)
for x in [44,220,396]:
 line('A. Blue',380,x);line('B. Green',358,x)
heading(9,'Linked decisions',300);line('This question has conflicting supplied keys.',274)
y=bank('First decision','choose 1',['Blue','Green'],245);bank('Second decision','choose 1',['First','Second'],y);c.showPage()
line('Answer key with rationales',750,size=16)
for i,t in enumerate(['1 A / A','2 A,B / A','3 A,B / A / A,B','4 A','5 C: C1 | I: I1,I2 | M: M1,M2','6 Bow-tie','Immediate nursing actions: A,B | Best-supported current condition: A | Immediate','response measures: A,B','9 A / B']):line(t,718-i*28,size=10)
c.showPage()
for i,(n,t,key,why) in enumerate([(1,'Linked decisions','A / A','Blue starts with B.'),(2,'Linked multiple response','A,B / A','Two cool colors are specified.'),(3,'Bow-tie','A,B / A / A,B','The two side selections match the center label.'),(5,'Bow-tie','C: C1 | I: I1,I2 | M: M1,M2','Each named bank has its own source labels.')]):
 y=750-i*155;heading(n,t,y);line('Answer: '+key,y-28);line(why,y-55)
c.showPage();heading(6,'Bow-tie');line('Answer: Immediate nursing actions: A,B | Best-supported current condition: A | Immediate',720,size=10);line('response measures: A,B',700,size=10);line('All three named banks agree with the quick key.',675)
heading(9,'Linked decisions',550);line('Answer: B / B',522);line('This explicit key conflicts with the quick key.',495)
line('Sources and clinical notes',400,size=14);line('Appendix text must not enter the final explanation.',370);c.save()
