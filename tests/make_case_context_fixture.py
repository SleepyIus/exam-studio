"""Nonclinical complete PDF: changing case footers and genuine case updates."""
from pathlib import Path
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
DESTINATION = ROOT / 'fixtures/case-context.pdf'
document = canvas.Canvas(str(DESTINATION), pagesize=(612, 792), invariant=1)
document.setTitle('Case context - synthetic regression')


def text(y, value, size=11, x=44):
    document.setFont('Helvetica', size)
    document.drawString(x, y, value)


def question(number, prompt, y=610):
    text(y, f'Question {number} | Choose one', 13)
    text(y - 28, prompt)
    text(y - 56, 'A. Blue', x=56)
    text(y - 80, 'B. Green', x=56)


def footer(stage, number):
    document.setStrokeColorRGB(.7, .75, .8)
    document.line(44, 42, 566, 42)
    text(28, f'Unfolding case \u2022 {stage}', 8.5)
    text(28, str(number), 8.5, 566)


text(710, 'Unfolding case | Q1-Q3', 14)
text(680, 'The first observation is blue.')
question(1, 'Choose the green label.')
footer('Recognize cues', 1)
document.showPage()

question(2, 'Choose the first observation.', y=700)
footer('Analyze cues', 2)
document.showPage()

text(710, 'Chart update 2', 14)
text(680, 'The later observation is green.')
question(3, 'Choose the later observation.')
footer('Evaluate outcomes', 3)
document.showPage()

question(4, 'Choose the blue label independently.', y=700)
document.showPage()

text(710, 'Answer key with rationales', 16)
for index, (answer, rationale) in enumerate([
    ('B', 'Green is requested.'),
    ('A', 'The first observation is blue.'),
    ('B', 'The later observation is green.'),
    ('A', 'Blue is requested independently.'),
]):
    y = 660 - index * 85
    text(y, f'Question {index + 1} - Answer: {answer}', 12)
    text(y - 25, rationale)
document.save()
print(DESTINATION)
