"""Synthetic source only: questions first, then the supplied key and explanations."""
from pathlib import Path
from reportlab.pdfgen import canvas

out = Path(__file__).resolve().parents[1] / 'fixtures' / 'cover-sheet.pdf'
c = canvas.Canvas(str(out), pagesize=(612, 792), invariant=1)
c.setTitle('Synthetic cover-sheet import regression')

def line(text, y, x=44, size=11):
    c.setFont('Helvetica', size)
    c.drawString(x, 792-y, text)

line('Practice test', 80, size=24)
line('Each small horizontal box represents 0.04 seconds.', 104)
line('Questions 1-5 use the supplied labels.', 118)
line('ANSWER SHEET', 130)
for i in range(1, 6):
    line(f'{i:02}', 150+i*24)
    c.line(70, 792-(150+i*24), 180, 792-(150+i*24))
c.showPage()
line('Mixed practice', 80, size=24)
line('01 Choose the blue label.', 120)
line('A. Blue', 145, 70)
line('B. Green', 169, 70)
line('02 Enter the requested count.', 220)
line('Answer __________ units', 245, 70)
line('Case 1 · Changing labels', 310, size=18)
line('03 Inspect this plot. Choose the label shown in its caption.', 345)
for x in range(70, 471, 8):
    c.line(x, 792-370, x, 792-420)
for y in range(370, 421, 10):
    c.line(70, 792-y, 470, 792-y)
line('0 s', 435, 70, 8)
line('1 s', 435, 200, 8)
line('2 s', 435, 330, 8)
line('Blue', 454, 70, 9)
line('A. Blue', 480, 70)
line('B. Green', 504, 70)
c.showPage()
line('Case 1 · Changing labels', 80, size=18)
line('04 Now the label is green. Choose its current color.', 120)
line('A. Blue', 145, 70)
line('B. Green', 169, 70)
line('Case 2 · Another label', 240, size=18)
line('05 Choose the white label.', 280)
line('A. White', 305, 70)
line('B. Black', 329, 70)
c.showPage()
line('Exam 1 answer key', 80, size=24)
for i, key in enumerate(['A', '2 units', 'A', 'B', 'A'], 1):
    line(f'{i:02} {key}', 100+i*24)
line('Rationales · Labels', 300, size=18)
for i, (key, reason) in enumerate([
    ('A', 'Blue was requested.'),
    ('2 units', 'The supplied count is two.'),
    ('A', 'The caption says Blue.'),
    ('B', 'The updated label is green.'),
    ('A', 'White was requested.'),
], 1):
    line(f'{i:02} {key} | Explanation', 330+(i-1)*65, size=12)
    line(reason, 350+(i-1)*65)
c.showPage()
line('Sources and scope', 80, size=24)
line('Synthetic labels only. This is not an exam question or rationale.', 120)
c.save()
print(out)
