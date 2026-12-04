import {completeFields} from './entry-fields.mjs';
export function recognizeFields(q){
 if(q.options.length)return null;
 const t=q.prompt;
 if(/\bGTPAL\b/.test(t)&&/\b(?:update|enter|record)\b/i.test(t))return ['G','T','P','A','L'].map(id=>({id,label:id,kind:'integer',unit:''}));
 if(/\benter\b/i.test(t)&&/MM\/DD\/YYYY/.test(t))return [{id:'date',label:'Date',kind:'date',unit:''}];
 if(/\benter the frequency in minutes\b/i.test(t)&&/\bduration in (?:whole )?seconds\b/i.test(t))return [{id:'frequency',label:'Frequency',kind:'number',unit:'minutes'},{id:'duration',label:'Duration',kind:'integer',unit:'seconds'}];
 return null;
}
export function readFieldKey(fields,text){
 if(typeof text!=='string')return null;let key={};
 if(fields.length===1&&fields[0].kind==='date')key={[fields[0].id]:text.trim()};
 else if(fields.map(f=>f.id).join('')==='GTPAL'){
  if(!/^G\s*\d+\s+T\s*\d+\s+P\s*\d+\s+A\s*\d+\s+L\s*\d+$/i.test(text.trim()))return null;
  key=Object.fromEntries([...text.matchAll(/([GTPAL])\s*(\d+)/ig)].map(m=>[m[1].toUpperCase(),m[2]]));
 }else if(fields.map(f=>f.id).join(',')==='frequency,duration'){
  const m=text.trim().match(/^Frequency\s+([\d.]+)\s+minutes\s*;\s*duration\s+(\d+)\s+seconds$/i);if(!m)return null;key={frequency:m[1],duration:m[2]};
 }
 return completeFields(fields,key)?key:null;
}

export const looksLikeFieldKey=text=>/^(?:G\s*\d+\s+T\s*\d+\s+P\s*\d+\s+A\s*\d+\s+L\s*\d+|\d{1,2}\/\d{1,2}\/\d{4}|Frequency\s+[\d.]+\s+minutes\s*;\s*duration\s+\d+\s+seconds)$/i.test(text.trim());
