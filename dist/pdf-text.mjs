// Use only explicit PDF /ActualText, never guessed glyph substitutions.
// Marked spans may nest. Preserve original geometry for a single-line span;
// multi-line or unclosed spans retain their original text for manual review.
export function actualTextItems(items) {
  const output=[],stack=[];
  const append=items=>(stack.at(-1)?.items||output).push(...items);
  for(const item of items){
    if(item.type==='beginMarkedContent'||item.type==='beginMarkedContentProps')stack.push({actual:item.actualText,items:[]});
    else if(item.type==='endMarkedContent'){
      const span=stack.pop();if(!span)continue;
      const text=span.items.filter(i=>typeof i.str==='string'&&i.str.trim()),first=text[0];
      const length=first&&Math.hypot(first.transform[0],first.transform[1]),u=length?[first.transform[0]/length,first.transform[1]/length]:null;
      const along=i=>(i.transform[4]-first.transform[4])*u[0]+(i.transform[5]-first.transform[5])*u[1];
      const singleLine=u&&text.every(i=>Math.abs((i.transform[4]-first.transform[4])*u[1]-(i.transform[5]-first.transform[5])*u[0])<Math.max(2,(i.height||12)*.25)&&Math.abs(i.transform[0]*u[1]-i.transform[1]*u[0])<.01&&i.transform[0]*u[0]+i.transform[1]*u[1]>0);
      if(typeof span.actual==='string'&&singleLine&&!/[\r\n]/.test(span.actual)){
        const left=Math.min(...text.map(along)),right=Math.max(...text.map(i=>along(i)+i.width));
        const replacement={...first,str:(first.str.match(/^\s*/)?.[0]||'')+span.actual+(text.at(-1).str.match(/\s*$/)?.[0]||''),transform:[...first.transform.slice(0,4),first.transform[4]+u[0]*left,first.transform[5]+u[1]*left],width:right-left,sourceIds:text.flatMap(i=>i.sourceIds||[]),replacement:true};
        append(span.items.flatMap(i=>i===first?[replacement]:i.str.trim()?[]:[i]));
      }else append(span.items);
    }else if(typeof item.str==='string')append([item]);
  }
  while(stack.length){const span=stack.pop();append(span.items);}
  return output;
}
