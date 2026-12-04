"""Nonclinical key-boundary regression fixture; ReportLab + pdfplumber."""
from pathlib import Path
import json
from reportlab.pdfgen import canvas
import pdfplumber

ROOT = Path(__file__).resolve().parents[1]
path = ROOT / 'fixtures/fidelity-exam.pdf'
c = canvas.Canvas(str(path), pagesize=(612, 792), invariant=1)
c.setTitle('Import fidelity - synthetic example')

def page(n):
    c.setFont('Helvetica-Bold', 16)
    c.drawString(44, 755, 'Import fidelity - synthetic example')
    c.setFont('Helvetica', 10)
    c.drawString(44, 23, f'Page {n}')

def line(text, y, x=44):
    c.setFont('Helvetica', 11)
    c.drawString(x, y, text)

page(1)
for i, text in enumerate([
    'Question 1 | Choose one', 'Choose the blue label.', 'A. Blue', 'B. Green', 'Answer: ______',
    'Question 2 | Select all that apply', 'Select the even numbers.', 'A. 2', 'B. 3', 'C. 4', 'Answer: ______',
    'Question 3 | Choose one', 'Choose the square.', 'A. Circle', 'B. Square', 'Answer: ______',
]): line(text, 700-i*32)
c.showPage(); page(2)
line('Scoring and answer key', 700)
line('This separate section must never join the final choice.', 670)
line('Answer key | 1-3', 630)
line('Item  Answer', 595); line('Item  Answer', 595, 320)
line('1 A', 560); line('2 A, C', 560, 320)
line('3 B', 525); line('99 1:B; 2:C; 3:A', 525, 320)
line('Reading the key', 480)
line('Item 99 intentionally has no matching question.', 450)
c.showPage(); page(3)
line('Rationales for every response', 700)
for i, text in enumerate([
    'Review 1 | Color label', 'Answer: A', 'Blue is the requested label.',
    'Review 2 | Even numbers', 'Answer: A, C', 'Both 2 and 4 are even.',
    'Review 3 | Shape', 'Answer: B', 'Square is the requested shape.',
    'Review 99 | Unmatched structured key', 'Answer: 1:B; 2:C; 3:A', 'This belongs only to item 99.',
    'Sources and clinical notes', 'Separate reference material, not a question rationale.',
]): line(text, 660-i*35)
c.save()
with pdfplumber.open(path) as doc:
    pages = []
    for p in doc.pages:
        words = p.extract_words(extra_attrs=['fontname', 'size'])
        pages.append({'width': p.width, 'height': p.height, 'items': [
            {'text': w['text'], 'x': w['x0'], 'y': w['bottom'], 'w': w['x1']-w['x0'], 'h': w['size'], 'font': w['fontname']}
            for w in words
        ]})
(ROOT / 'fixtures/fidelity-exam.json').write_text(json.dumps(pages, indent=2)+'\n')
print('Generated synthetic PDF and independent text/position fixture.')
