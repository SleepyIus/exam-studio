// Conservative reconstruction: explicit row mode, a labeled header, and complete
// delimited cells or aligned text markers. Unrecognized content is never discarded.
const norm=s=>s.replace(/\s+/g,' ').trim().toLowerCase();
const headerLabel=/^(?:row|item|finding|statement|number|assessment|action|observation)$/i;
const blankCell=s=>/^(?:\[\s*\]|\(\s*\)|[○◯☐□◻▫]|[-–—])?$/.test(s.trim());
const splitPipe=s=>s.replace(/^\s*\|/,'').replace(/\|\s*$/,'').split('|').map(x=>x.trim());
const modeFor=text=>{
 const single=/(?:one|single)\s+(?:answer|selection|response)\s+(?:in |for )?(?:per |each )row|(?:select|choose)\s+(?:exactly )?one\s+(?:answer )?(?:in|for)\s+each\s+row/i.test(text);
 const multiple=/select all that apply (?:in|for) each row|multiple (?:answers|selections|responses) (?:in |for )?(?:per |each )row|one or more (?:answers|selections|responses) (?:in |for )?(?:per |each )row/i.test(text);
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
 if(q.type!=='unsupported'||!/\bmatrix\b|for each.*(?:row|finding|statement)/i.test(q.sourceType+' '+q.prompt))return null;
 const mode=modeFor(q.sourceType+' '+q.prompt);if(!mode)return {reason:'Matrix row-selection instructions are missing or conflicting.'};
 const blocks=coverage.filter(c=>c.questionId===q.id&&c.role==='question'),rows=visualRows(blocks,pages);
 let header=-1,columns,rule,anchors;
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
 if(header<0)return {reason:'Matrix column headings could not be identified reliably.'};
 if(columns.length>10||columns.some(c=>!c)||new Set(columns.map(norm)).size!==columns.length)return {reason:'Matrix columns are empty, repeated, or exceed the supported limit.'};
 const matrixRows=[];
 for(const row of rows.slice(header+1)){
  let cells;
  if(rule==='delimited-grid'){
   if(!row.text.includes('|'))return {reason:'Text after the matrix header does not form complete rows. Check wrapping or page boundaries.'};
   cells=splitPipe(row.text);
   if(cells.every(c=>/^:?-{3,}:?$/.test(c)))continue;
   if(headerLabel.test(cells[0])&&JSON.stringify(cells.slice(1).map(norm))===JSON.stringify(columns.map(norm)))continue;
  }else{
   if(row.items.length===columns.length+1&&headerLabel.test(row.items[0].text.trim())&&JSON.stringify(row.items.slice(1).map(x=>norm(x.text)))===JSON.stringify(columns.map(norm)))continue;
   cells=Array(columns.length+1).fill('');
   for(const item of row.items){
    const nearest=anchors.reduce((best,x,i)=>Math.abs(x-item.x)<Math.abs(anchors[best]-item.x)?i:best,0);
    if(nearest>0&&Math.abs(item.x-anchors[nearest])>25)return {reason:'Matrix cells do not align consistently with their headings.'};
    cells[nearest]+=(cells[nearest]?' ':'')+item.text;
   }
   if(cells.slice(1).some(c=>!c.trim()))return {reason:'Blank or wrapped matrix rows lack explicit selectable text markers.'};
  }
  if(cells.length!==columns.length+1||!cells[0]?.trim()||cells.slice(1).some(c=>!blankCell(c)))return {reason:'Matrix cells are incomplete, contain data, or appear pre-marked. Check the source manually.'};
  matrixRows.push(cells[0].trim());
 }
 if(!matrixRows.length||matrixRows.length>30||new Set(matrixRows.map(norm)).size!==matrixRows.length)return {reason:'Matrix rows are missing, repeated, or exceed the supported limit.'};
 const stem=rows.slice(0,header).map(r=>r.text);
 if(stem.length){if(q.sourceType)stem.shift();else stem[0]=stem[0].replace(/^(?:(?:Question|Q)\s*)?\d{1,3}\s*[.):]?\s*/i,'');}
 const prompt=stem.join('\n').trim();if(!prompt)return {reason:'The matrix question text could not be separated from the table.'};
 return {prompt,matrix:{mode,rows:matrixRows.map((text,i)=>({id:'r'+(i+1),text})),columns:columns.map((text,i)=>({id:'c'+(i+1),text})),key:{}},rule};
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
