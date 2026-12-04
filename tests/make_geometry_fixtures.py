from pathlib import Path
from io import BytesIO
from reportlab.pdfgen import canvas
from pypdf import PdfReader,PdfWriter
from pypdf.generic import NameObject,NumberObject,RectangleObject
root=Path(__file__).resolve().parents[1]
writer=PdfWriter()
configs=[(0,None,1,0),(90,None,1,0),(180,None,1,0),(270,None,1,0),(0,[20,30,580,760],1,0),(90,None,1,90),(0,None,2,0)]
for index,(rotation,crop,unit,content_rotation) in enumerate(configs,1):
 b=BytesIO();size=(500,680) if index==7 else (612,792);c=canvas.Canvas(b,pagesize=size,invariant=1)
 if content_rotation==90:c.translate(540,0);c.rotate(90)
 c.setFont('Helvetica',12)
 y=450 if index==6 else 550 if index==7 else 700
 for offset,text in enumerate([f'{index}. Choose label {index}.','A. First label','B. Second label']):c.drawString(60,y-offset*28,text)
 c.save();page=PdfReader(b).pages[0]
 page.rotate(rotation)
 if crop:page.cropbox=RectangleObject(crop)
 if unit!=1:page[NameObject('/UserUnit')]=NumberObject(unit)
 writer.add_page(page)
b=BytesIO();c=canvas.Canvas(b,pagesize=(612,792),invariant=1);c.setFont('Helvetica',12);c.drawString(60,720,'Answer key')
for n in range(1,8):c.drawString(60,720-25*n,f'{n}. B')
c.save();writer.add_page(PdfReader(b).pages[0]);writer.write(root/'fixtures/geometry-pages.pdf')
print('Created geometry-pages.pdf: orthogonal rotations, crop offsets, content rotation, mixed size and UserUnit.')
