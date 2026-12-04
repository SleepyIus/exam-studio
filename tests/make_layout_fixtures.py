"""Nonclinical geometry, vector-cell, tag and form regressions. No user material."""
from pathlib import Path
from io import BytesIO
import json,textwrap
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from PIL import Image
from pypdf import PdfReader,PdfWriter
from pypdf.generic import DictionaryObject,NameObject,ArrayObject,NumberObject,BooleanObject
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'fixtures';buf=BytesIO()
c=canvas.Canvas(buf,pagesize=(612,792),invariant=1);c.setTitle('Synthetic layout evidence')
page=0;marks={};expected=[]
def text(s,x,y,size=11,bold=False,path=None):
    if path:
        entries=marks.setdefault(page,[]);mcid=len(entries);entries.append((path,mcid));c._code.append(f'/{path[-1][0]} <</MCID {mcid}>> BDC')
    c.setFont('Helvetica-Bold' if bold else 'Helvetica',size);c.drawString(x,y,s)
    if path:c._code.append('EMC')
def newpage():
    global page
    c.showPage();page+=1
def question(n,x,y,width=220,choices=True,tag=False):
    stem=f'Choose the label for item {n}.'
    wrapped=textwrap.wrap(f'{n}. {stem}',max(18,int(width/5.5)))
    for i,line in enumerate(wrapped):text(line,x,y-i*15,path=[('H2',f'q{n}')] if tag else None)
    y-=len(wrapped)*15+10
    if choices:
        for k,s in enumerate(['A. Amber label','B. Blue label','C. Copper label','D. Dark label']):text(s,x,y-k*18,path=[('L',f'choices{n}'),('LI',str(k))] if tag else None)
    expected.append({'number':str(n),'prompt':stem,'type':'single','answer':['B'] if n!=17 else [],'options':['Amber label','Blue label','Copper label','Dark label']})
def grid(n,y,mode='single',merged=False,marked=False,wrapped=False):
    text(f'Question {n} | Matrix',40,y,12,True)
    text('Select one answer in each row.' if mode=='single' else 'Select all that apply in each row.',40,y-22)
    xs=[40,270,410,550];ys=[y-40,y-72,y-112,y-152]
    for yy in ys:c.line(xs[0],yy,xs[-1],yy)
    for i,x in enumerate(xs):
        if merged and i==2:c.line(x,ys[0],x,ys[1])
        else:c.line(x,ys[0],x,ys[-1])
    columns=['Odd','Even'] if mode=='single' else ['Positive','Odd']
    labels=['Three units' if wrapped else 'Three','Four'] if mode=='single' else ['Two','Five']
    for j,s in enumerate(['Row']+columns):text(s,xs[j]+8,ys[0]-21,bold=True,path=[('Table',f't{n}'),('TR','header'),('TH',str(j))])
    for r,label in enumerate(labels):
        parts=label.split(' ') if wrapped and r==0 else [label]
        for k,s in enumerate(parts):text(s,48,ys[r+1]-16-k*14,path=[('Table',f't{n}'),('TR',str(r)),('TD','label')])
    if marked:
        x=300;yy=ys[1]-20;c.line(x,yy-5,x+10,yy+5);c.line(x,yy+5,x+10,yy-5)
    expected.append({'number':str(n),'type':'unsupported' if merged or marked else 'matrix','mode':mode,'rows':labels,'columns':columns})

text('Unequal columns with a full-width heading',40,752,19,True)
question(1,40,704,180);question(2,40,512,180);question(3,285,704,270);question(4,285,512,270)
newpage()
text('Three columns, then full-width content',40,752,19,True)
for n,x in zip([5,6,7],[40,235,430]):question(n,x,700,145)
text('Additional questions',40,440,20,True)
question(8,40,400,510);question(9,40,170,230,False)
newpage()
for k,s in enumerate(['A. Amber label','B. Blue label','C. Copper label','D. Dark label']):text(s,40,730-k*18)
question(10,330,750,240)
newpage()
c.rect(30,550,250,210);c.rect(320,550,260,210)
question(11,40,728,230);question(12,330,728,240)
grid(13,470,wrapped=True)
newpage()
grid(14,748,'multiple');grid(15,505,merged=True);grid(16,262,marked=True)
newpage()
question(17,40,720,250,tag=True)
c.rect(350,585,220,155)
for i,s in enumerate(['Sidebar note','This note is not an answer.','Keep it separate for review.']):text(s,360,720-i*22,path=[('Note','note17')])
c.acroForm.checkbox(name='practice_response',tooltip='Existing response, not a key',x=380,y=610,checked=True,buttonStyle='check')
newpage()
question(18,40,730,250,tag=True)
image=Image.new('RGB',(30,30),'#406ca5');b=BytesIO();image.save(b,format='PNG');b.seek(0);c.drawImage(ImageReader(b),40,390,80,60)
newpage();text('Answer key',40,750,18,True)
keys=[f'{n}. B' for n in range(1,13)]+['Question 13 matrix key: Three units => Odd','Question 13 matrix key: Four => Even','Question 14 matrix key: Two => Positive','Question 14 matrix key: Five => Positive; Odd','18. B']
for i,s in enumerate(keys):text(s,40,715-i*26)
c.save();writer=PdfWriter();writer.clone_document_from_reader(PdfReader(buf))
root=DictionaryObject({NameObject('/Type'):NameObject('/StructTreeRoot')});rootref=writer._add_object(root);top=ArrayObject();nums=ArrayObject()
for p,entries in marks.items():
    pdfpage=writer.pages[p];pdfpage[NameObject('/StructParents')]=NumberObject(p);parents=ArrayObject();groups={}
    for path,mcid in entries:
        parent=rootref;prefix=()
        for role,key in path:
            prefix+=((role,key),)
            if prefix not in groups:
                obj=DictionaryObject({NameObject('/Type'):NameObject('/StructElem'),NameObject('/S'):NameObject('/'+role),NameObject('/P'):parent,NameObject('/Pg'):pdfpage.indirect_reference,NameObject('/K'):ArrayObject()});ref=writer._add_object(obj);groups[prefix]=(obj,ref)
                (top if parent==rootref else parent.get_object()['/K']).append(ref)
            obj,parent=groups[prefix]
        obj['/K'].append(NumberObject(mcid));parents.append(parent)
    nums.extend([NumberObject(p),parents])
root[NameObject('/K')]=top;root[NameObject('/ParentTree')]=writer._add_object(DictionaryObject({NameObject('/Nums'):nums}))
writer.root_object[NameObject('/StructTreeRoot')]=rootref;writer.root_object[NameObject('/MarkInfo')]=DictionaryObject({NameObject('/Marked'):BooleanObject(True)})
writer.write(out/'layout-evidence.pdf')
writer.root_object.pop('/StructTreeRoot');writer.root_object.pop('/MarkInfo')
for p in writer.pages:p.pop('/StructParents',None)
writer.write(out/'layout-untagged.pdf')
(out/'layout-expected.json').write_text(json.dumps(expected,indent=2)+'\n')
print('Created tagged and untagged eight-page layout fixtures with 18 questions.')
