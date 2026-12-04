// Stable row/column IDs keep edits from shifting answer associations.
export function blankMatrix(){return {mode:'single',rows:[{id:crypto.randomUUID(),text:''}],columns:[{id:crypto.randomUUID(),text:''},{id:crypto.randomUUID(),text:''}],key:{}};}
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const safeId=v=>typeof v==='string'&&v.length>0&&v.length<=100&&!['__proto__','constructor','prototype'].includes(v);
export function validMatrix(m){
 if(!record(m)||!['single','multiple'].includes(m.mode)||!Array.isArray(m.rows)||!Array.isArray(m.columns)||m.rows.length>30||m.columns.length>10)return false;
 for(const list of [m.rows,m.columns])if(new Set(list.map(x=>x?.id)).size!==list.length||list.some(x=>!record(x)||!safeId(x.id)||typeof x.text!=='string'||x.text.length>10000))return false;
 return validMatrixResponse(m,m.key);
}
export function validMatrixResponse(m,value){
 return record(value)&&Object.entries(value).every(([id,values])=>m.rows.some(r=>r.id===id)&&Array.isArray(values)&&new Set(values).size===values.length&&(m.mode!=='single'||values.length<=1)&&values.every(v=>typeof v==='string'&&m.columns.some(c=>c.id===v)));
}
export function completeMatrix(m,value){return !!m&&m.rows.length>0&&m.columns.length>=2&&validMatrixResponse(m,value)&&m.rows.every(r=>value[r.id]?.length>0);}
export function matrixIssues(m){
 if(!validMatrix(m))return ['Matrix settings or answer references are invalid.'];
 const issues=[];
 if(!m.rows.length||m.rows.some(r=>!r.text.trim()))issues.push('Add text for every matrix row.');
 if(m.columns.length<2||m.columns.some(c=>!c.text.trim()))issues.push('Add at least two named matrix columns.');
 if(Object.values(m.key).some(v=>v.length)&&!completeMatrix(m,m.key))issues.push('Complete the key for every row, or clear the matrix key to leave this question ungraded.');
 return issues;
}
export function matrixMatches(m,value){return completeMatrix(m,value)&&completeMatrix(m,m.key)&&m.rows.every(r=>value[r.id].length===m.key[r.id].length&&m.key[r.id].every(c=>value[r.id].includes(c)));}
export function removeMatrixPart(m,kind,id){
 if(kind==='row'){m.rows=m.rows.filter(r=>r.id!==id);delete m.key[id];}
 else {m.columns=m.columns.filter(c=>c.id!==id);for(const r of m.rows)if(m.key[r.id])m.key[r.id]=m.key[r.id].filter(c=>c!==id);}
}
