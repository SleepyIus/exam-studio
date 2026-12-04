// Conservative reconstruction: explicit row mode, a labeled header, and complete
// delimited cells or aligned text markers. Unrecognized content is never discarded.
import {contains} from './pdf-evidence.mjs';
const norm=s=>s.replace(/\s+/g,' ').trim().toLowerCase();
const headerLabel=/^(?:row|item|finding(?: \/ (?:description|action|statement|proposed plan))?|pairing|statement|number|measurement|assessment|action|observation)$/i;
const blankCell=s=>/^(?:\[\s*\]|\(\s*\)|[○◯☐□◻▫]|[-–—])?$/.test(s.trim());
const splitPipe=s=>s.replace(/^\s*\|/,'').replace(/\|\s*$/,'').split('|').map(x=>x.trim());
const modeFor=(text,binary=false)=>{
 const single=binary||/(?:one|single)\s+(?:answer|selection|response|column)\s+(?:in |for )?(?:per |each )row|(?:select|choose)\s+(?:exactly )?one\s+(?:answer |response )?(?:in|for)\s+each\s+row|for each (?:pattern|finding), select the (?:condition|explanation) it most (?:strongly|directly) supports/i.test(text);
 const multiple=/multiple-response matrix|select all that apply (?:in|for) each row|multiple (?:answers|selections|responses) (?:in |for )?(?:per |each )row|one or more (?:answers|selections|responses|columns)(?: may be selected)? (?:in |for )?(?:per |each )row/i.test(text);
 return single!==multiple?(single?'single':'multiple'):null;
};
function visualRows(blocks,pages){
 const rows=[];
 for(const block of blocks){
  let row=rows.find(x=>x.page===block.page&&Math.abs(x.y-block.y)<2.5);
  if(!row){row={page:block.page,y:block.y,blocks:[],items:[]};rows.push(row);}row.blocks.push(block);
  const items=pages[block.page-1]?.items.filter(i=>i.text.trim()&&Math.abs(i.y-block.y)<Math.max(2.5,i.h*.25)&&i.x>=block.x-2&&i.x+i.w<=block.x+block.w+2)||[];
  for(const item of items)if(!row.items.includes(item))row.items.push(item);
 }
 for(const row of rows){row.blocks.sort((a,b)=>a.x-b.x);row.items.sort((a,b)=>a.x-b.x);row.text=row.blocks.map(x=>x.text).join(' ');}
 return rows.sort((a,b)=>a.page-b.page||a.y-b.y);
}
export function recognizeMatrix(q,coverage,pages){
 const vector=recognizeVectorMatrix(q,coverage,pages);if(vector)return vector;
 const declared=q.type==='unsupported'&&/\bmatrix\b|for each.*(?:row|finding|statement)/i.test(q.sourceType+' '+q.prompt);
 const blocks=coverage.filter(c=>c.questionId===q.id&&c.role==='question'),rows=visualRows(blocks,pages);
 let header=-1,columns,rule,anchors;
 const fail=reason=>({reason,candidate:true});
 const bank=recognizeLabeledBank(q,rows);if(bank)return bank;
 for(let i=0;i<rows.length;i++){
  const row=rows[i];
  if(row.text.includes('|')){
   const cells=splitPipe(row.text);
   if(cells.length>=3&&headerLabel.test(cells[0])){header=i;columns=cells.slice(1);rule='delimited-grid';break;}
  }
  const items=row.items;
  if(items.length>=3&&items.length<=11&&headerLabel.test(items[0].text.trim())&&items.every((x,j)=>!j||x.x>items[j-1].x+items[j-1].w+10)){
   header=i;columns=items.slice(1).map(x=>x.text.trim());anchors=items.map(x=>x.x);rule='aligned-markers';break;
  }
 }
 if(header<0)return declared?fail('Matrix column headings could not be identified reliably.'):null;
 const hasMarkers=rows.slice(header+1).some(r=>r.text.match(/\[\s*\]/g)?.length>=2);
 if(!declared&&!hasMarkers)return null;
 const wording=q.sourceType+' '+q.prompt;
 const binary=columns.length===2&&/mark whether/i.test(wording);
 const mode=modeFor(wording,binary);
 if(!mode)return fail('Matrix row-selection instructions are missing or conflicting.');
 if(columns.length>10||columns.some(c=>!c)||new Set(columns.map(norm)).size!==columns.length)return fail('Matrix columns are empty, repeated, or exceed the supported limit.');
 const matrixRows=[];let lastRow=null;
 for(const row of rows.slice(header+1)){
  let cells;
  if(rule==='delimited-grid'){
   if(!row.text.includes('|'))return fail('Text after the matrix header does not form complete rows. Check wrapping or page boundaries.');
   cells=splitPipe(row.text);
   if(cells.every(c=>/^:?-{3,}:?$/.test(c)))continue;
   if(headerLabel.test(cells[0])&&JSON.stringify(cells.slice(1).map(norm))===JSON.stringify(columns.map(norm)))continue;
  }else{
   if(row.items.length===columns.length+1&&headerLabel.test(row.items[0].text.trim())&&JSON.stringify(row.items.slice(1).map(x=>norm(x.text)))===JSON.stringify(columns.map(norm)))continue;
   cells=Array(columns.length+1).fill('');
   for(const item of row.items){
    const nearest=anchors.reduce((best,x,i)=>item.x>=x-3?i:best,0);
    cells[nearest]+=(cells[nearest]?' ':'')+item.text;
   }
   if(cells.slice(1).every(c=>!c.trim())&&matrixRows.length&&/^\d+[.)]\s/.test(matrixRows.at(-1))&&!/^\d+[.)]\s/.test(cells[0])&&row.page===lastRow.page&&row.y-lastRow.y<18){matrixRows[matrixRows.length-1]+=' '+cells[0].trim();lastRow=row;continue;}
   if(cells.slice(1).some(c=>!c.trim()))return fail('Blank or wrapped matrix rows lack explicit selectable text markers.');
  }
  if(cells.length!==columns.length+1||!cells[0]?.trim()||cells.slice(1).some(c=>!blankCell(c)))return fail('Matrix cells are incomplete, contain data, or appear pre-marked. Check the source manually.');
  matrixRows.push(cells[0].trim());lastRow=row;
 }
 if(!matrixRows.length||matrixRows.length>30||new Set(matrixRows.map(norm)).size!==matrixRows.length)return fail('Matrix rows are missing, repeated, or exceed the supported limit.');
 const stem=rows.slice(0,header).map(r=>r.text);
 if(stem.length){if(q.sourceType)stem.shift();else stem[0]=stem[0].replace(/^(?:(?:Question|Q)\s*)?\d{1,3}\s*[.):]?\s*/i,'');}
 const prompt=stem.join('\n').trim();if(!prompt)return fail('The matrix question text could not be separated from the table.');
 return {prompt,matrix:{mode,rows:matrixRows.map((text,i)=>({id:'r'+(i+1),text})),columns:columns.map((text,i)=>({id:'c'+(i+1),text})),key:{}},rule};
}

function externalVectorHeaders(t,page,ids){
 const first=t.cells.find(c=>c.row===0&&c.column===0);
 if(!/^1[.)]\s/.test(first?.text||''))return null;
 const items=page.items.filter(i=>i.eligible&&i.text.trim()&&i.sourceIds?.some(id=>ids.has(id))&&i.y<t.box[1]&&i.y>t.box[1]-48);
 const anchor=items.filter(i=>headerLabel.test(i.text.trim())&&i.x>=first.box[0]&&i.x+i.w<=first.box[0]+first.box[2]);
 if(anchor.length!==1)return null;
 const band=items.filter(i=>i.y>=anchor[0].y-2),headers=[];
 for(let c=0;c<t.columns;c++){
  const cell=t.cells.find(cell=>cell.row===0&&cell.column===c);
  const selected=band.filter(i=>i.x>=cell.box[0]-1&&i.x+i.w<=cell.box[0]+cell.box[2]+1).sort((a,b)=>a.y-b.y||a.x-b.x);
  if(!selected.length)return null;headers.push(selected.map(i=>i.text).join(' '));
 }
 // One identical empty control in every response cell corroborates this open
 // header band. Any fill/tick/image still sets marked and rejects the table.
 for(const cell of t.cells.filter(c=>c.column>0))if((page.graphics.marks||[]).filter(m=>m.emptyControl&&contains(cell.box,m.box,-1)).length!==1)return null;
 if(band.some(i=>!t.cells.filter(c=>c.row===0).some(c=>i.x>=c.box[0]-1&&i.x+i.w<=c.box[0]+c.box[2]+1)))return null;
 return {headers,sourceIds:new Set(band.flatMap(i=>i.sourceIds))};
}
function recognizeVectorMatrix(q,coverage,pages){
 const wording=q.sourceType+' '+q.prompt;if(!/matrix|(?:each|per) row|for each.*(?:finding|statement)/i.test(wording))return null;
 const blocks=coverage.filter(c=>c.questionId===q.id&&c.role==='question'),ids=new Set(blocks.flatMap(b=>b.sourceIds||[]));
 const candidates=pages.flatMap(p=>(p.tables||[]).map(t=>({...t,page:p.page}))).filter(t=>t.cells.some(c=>c.sourceIds.some(id=>ids.has(id))));
 if(!candidates.length)return null;const fail=reason=>({candidate:true,reason});
 if(candidates.length!==1)return fail('Several drawn tables overlap this question; assign its rows manually.');
 const t=candidates[0];if(!t.reliable)return fail('Drawn table has merged, missing, or overlapping cells. Its geometry is preserved for review.');
 if(t.cells.some(c=>c.sourceIds.some(id=>!ids.has(id))))return fail('The table crosses question boundaries; confirm its association manually.');
 const get=(r,c)=>t.cells.find(cell=>cell.row===r&&cell.column===c);
 const external=!headerLabel.test(get(0,0)?.text||'')?externalVectorHeaders(t,pages[t.page-1],ids):null;
 const headers=external?.headers||Array.from({length:t.columns},(_,c)=>get(0,c)?.text||'');
 if(t.columns<3||t.columns>11||!headerLabel.test(headers[0])||headers.slice(1).some(c=>!c)||new Set(headers.slice(1).map(norm)).size!==t.columns-1)return fail('Drawn matrix column headings are incomplete or ambiguous.');
 const mode=modeFor(wording+' '+blocks.map(b=>b.text).join(' '),t.columns===3&&/mark whether/i.test(wording));if(!mode)return fail('Matrix row-selection instructions are missing or conflicting.');
 const labels=[];for(let r=external?0:1;r<t.rows;r++){const label=get(r,0)?.text;if(!label)return fail('A drawn matrix row has no label.');labels.push(label);for(let c=1;c<t.columns;c++){const cell=get(r,c);if(cell.marked||!blankCell(cell.text))return fail('A drawn matrix cell contains a mark, field response, or other content. Check the source manually.');}}
 if(!labels.length||labels.length>30||new Set(labels.map(norm)).size!==labels.length)return fail('Drawn matrix rows are missing, repeated, or exceed the supported limit.');
 const stem=blocks.filter(b=>b.tableId!==t.id&&!b.sourceIds?.some(id=>external?.sourceIds.has(id))).map(b=>b.text);if(q.sourceType)stem.shift();else if(stem.length)stem[0]=stem[0].replace(/^(?:(?:Question|Q)\s*)?\d{1,3}\s*[.):]?\s*/i,'');
 const prompt=stem.join('\n').trim();if(!prompt)return fail('The question could not be separated from the drawn table.');
 return {prompt,matrix:{mode,rows:labels.map((text,i)=>({id:'r'+(i+1),text})),columns:headers.slice(1).map((text,i)=>({id:'c'+(i+1),text})),key:{}},rule:'vector-cells'};
}
export function matchMatrixKey(matrix,entries){
 if(!Array.isArray(entries))return null;
 const key={};
 for(const entry of entries){
  const rows=matrix.rows.filter(r=>norm(r.text)===norm(entry.row)),columns=entry.columns.map(label=>matrix.columns.filter(c=>norm(c.text)===norm(label)));
  if(rows.length!==1||Object.hasOwn(key,rows[0].id)||columns.some(c=>c.length!==1)||new Set(columns.map(c=>c[0].id)).size!==columns.length||(matrix.mode==='single'&&columns.length!==1))return null;
  key[rows[0].id]=columns.map(c=>c[0].id);
 }
 return matrix.rows.every(r=>key[r.id]?.length)?key:null;
}

// Printed response banks with explicit column labels, complete empty controls,
// and consecutive row numbers. The printed mode determines single vs multiple.
function recognizeLabeledBank(q,rows){
 const at=rows.findIndex(r=>/^Columns\s+A[.)]\s/.test(r.text));if(at<0)return null;
 const fail=reason=>({candidate:true,reason});
 const mode=modeFor(q.sourceType+' '+q.prompt);if(!mode)return fail('Matrix row-selection instructions are missing or conflicting.');
 const definitions=rows[at].text.replace(/^Columns\s+/,'').split(/\s+\/\s+(?=[A-H][.)]\s)/);
 const columns=definitions.map((t,i)=>t.match(new RegExp('^'+String.fromCharCode(65+i)+'[.)]\\s+(.+)$'))?.[1]);
 if(columns.length<2||columns.some(c=>!c)||new Set(columns.map(norm)).size!==columns.length)return fail('Printed matrix column labels are incomplete or repeated.');
 const groups=[];
 for(const row of rows.slice(at+1)){
  const m=row.text.match(/^(\d+)[.)]\s+(.+)/);
  if(m){if(Number(m[1])!==groups.length+1)return fail('Printed matrix rows are not consecutive.');groups.push(row.text);}
  else if(groups.length)groups[groups.length-1]+=' '+row.text;
  else return fail('Printed matrix rows could not be separated.');
 }
 if(!groups.length||groups.length>30)return fail('Printed matrix rows are missing or exceed the supported limit.');
 const tail=new RegExp('\\s*'+columns.map((_,i)=>'\\[\\s*'+String.fromCharCode(65+i)+'\\s*\\]').join('\\s*')+'\\s*$');
 if(groups.some(t=>!tail.test(t)||/\[[^\]]*\]/.test(t.replace(tail,''))))return fail('Printed matrix cells are incomplete or pre-marked.');
 const stem=rows.slice(0,at).map(r=>r.text);if(q.sourceType)stem.shift();else stem[0]=stem[0]?.replace(/^\d+\s*[.):]?\s*/,'');
 return {prompt:stem.join('\n').trim(),matrix:{mode,rows:groups.map((text,i)=>({id:'r'+(i+1),text:text.replace(tail,'').trim()})),columns:columns.map((text,i)=>({id:'c'+(i+1),text})),key:{}},rule:'labeled-response-bank'};
}

// Local row references remain inside the already matched question. A complete,
// unambiguous set is required; partial, duplicate, unknown or conflicting rows fail.
export function matchIndexedMatrixKey(matrix,text,{allowOrdinalColumns=false}={}){
 if(typeof text!=='string')return null;
 text=text.replace(/\s*\|\s*Reasoning task:.*$/i,'').trim();
 if(/^\d+[A-H](?:\s*,\s*\d+[A-H])+$/.test(text))text=text.replace(/(\d+)([A-H])/g,'$1:$2');
 const entries=[...text.matchAll(/(?:^|[;,]\s*|\s+)(?:R)?([A-H]|\d+)\s*[:=]\s*(.*?)(?=\s*(?:[;,]\s*|\s+)(?:R)?(?:[A-H]|\d+)\s*[:=]|$)/g)];
 if(entries.length!==matrix.rows.length)return null;
 let remaining=text;for(const entry of entries)remaining=remaining.replace(entry[0],'');
 if(remaining.trim())return null;
 const key={};
 for(const m of entries){
  const index=/^\d+$/.test(m[1])?Number(m[1])-1:m[1].charCodeAt(0)-65,row=matrix.rows[index];
  if(!row||Object.hasOwn(key,row.id)||!new RegExp('^'+m[1]+'[.)]\\s').test(row.text))return null;
  const raw=m[2].trim();let columns=matrix.columns.filter(c=>norm(c.text.replace(/^[A-H][.)]\s*/,''))===norm(raw));
  // "Requires follow-up" / "Follow-up" is a printed response-label prefix,
  // not a clinical synonym. It must still identify exactly one column.
  if(!columns.length)columns=matrix.columns.filter(c=>norm(c.text.replace(/^[A-H][.)]\s*/,'').replace(/^Requires\s+/i,''))===norm(raw));
  if(columns.length>1)return null;
  if(!columns.length&&/^[A-H](?:[A-H]|\s*[+,]\s*[A-H])*$/.test(raw))columns=raw.match(/[A-H]/g).map(label=>matrix.columns.find(c=>new RegExp('^'+label+'[.)]\\s').test(c.text))||(allowOrdinalColumns?matrix.columns[label.charCodeAt(0)-65]:undefined));
  if(!columns.length||columns.some(c=>!c)||new Set(columns.map(c=>c.id)).size!==columns.length||(matrix.mode==='single'&&columns.length!==1))return null;
  key[row.id]=columns.map(c=>c.id);
 }
 return key;
}
