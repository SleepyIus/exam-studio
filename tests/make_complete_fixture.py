from pathlib import Path
from reportlab.pdfgen import canvas
ROOT=Path(__file__).resolve().parents[1];p=ROOT/'fixtures/complete-layouts.pdf'
c=canvas.Canvas(str(p),pagesize=(612,792),invariant=1);c.setTitle('Complete layouts - synthetic regression')
def text(x,y,s,size=11):c.setFont('Helvetica',size);c.drawString(x,y,s)
text(44,750,'Synthetic practice exam',20)
text(44,705,'1 UNDERSTAND',13)
text(44,680,'A box contains two colors. Choose the green label.')
text(56,652,'A Blue');text(56,630,'B Green')
text(76,595,'SLIDE 4 SELECT ALL THAT APPLY',7);text(50,592,'2',10)
text(44,566,'Choose the two listed primary colors.')
text(56,542,'A Red');text(56,520,'B Green');text(56,498,'C Blue')
text(44,460,'3 Choose the named label.',13)
# The visible glyph intentionally differs from the PDF's explicit replacement.
# Extraction must use the authored ActualText, not infer a letter from a font.
text(44,436,'The source label is')
c._code.append('/Span << /ActualText (amber) >> BDC');text(145,436,'wrong');c._code.append('EMC')
text(56,410,'A Amber');text(56,388,'B Violet')
c.showPage();text(240,550,'STOP',34);text(120,500,'Complete the full exam before continuing.');c.showPage()
text(44,730,'ANSWER KEY With rationales',18)
text(44,690,'1 B  2 A, C  3 A')
text(44,650,'1 ANSWER B',12);text(44,628,'Green is the requested label.')
text(44,590,'2 ANSWER A, C (select all)',12);text(44,568,'Red and blue are the listed primary colors.')
text(44,530,'3 ANSWER A',12);text(44,508,'Amber is supplied by the authored replacement text.')
c.save();print(p)
